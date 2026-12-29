// The world behind the title: a real voxel landscape, traced for every pixel on the graphics card.
// The mouse is the sun. Below the horizon it is night.
{
const canvas = document.getElementById('world'), gl = canvas.getContext('webgl2', { antialias: false, powerPreference: 'high-performance' });
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const N = 256, WATER = 12;

// Heights and what each column is made of
function land() {
  const at = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
  const soft = t => t * t * (3 - 2 * t);
  const noise = (x, z) => {
    const i = Math.floor(x), j = Math.floor(z), u = soft(x - i), v = soft(z - j);
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  };
  const px = new Uint8Array(N * N * 4), top = (x, z) => px[(z * N + x) * 4];
  const put = (x, z, h, kind) => { if (x >= 0 && z >= 0 && x < N && z < N) { const i = (z * N + x) * 4; if (h > px[i]) { px[i] = h; px[i + 1] = kind; } } };
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    let n = noise(x / 46, z / 46) * .55 + noise(x / 19 + 9, z / 19) * .28 + noise(x / 8, z / 8 + 5) * .12;
    const ridge = 1 - Math.abs(noise(x / 60 + 40, z / 60) * 2 - 1);
    const far = Math.min(1, Math.max(0, (z - 70) / 110));
    const bay = Math.exp(-(((x - 128) / 54) ** 2)) * Math.max(0, 1 - z / 150) * 26;
    const h = Math.round(4 + n * 26 + ridge ** 3 * far * 58 - bay);
    put(x, z, Math.max(1, h), h <= WATER + 1 ? 1 : h > 54 + at(x, z) * 5 ? 3 : h > 36 + at(z, x) * 6 ? 2 : 0);
  }
  // Spruces, a cone of leaves each
  for (let k = 0; k < 2600; k++) {
    const x = Math.floor(at(k, 1.7) * N), z = Math.floor(at(k, 9.2) * N), g = top(x, z), kind = px[(z * N + x) * 4 + 1];
    if (kind !== 0 || g < WATER + 2 || noise(x / 14 + 70, z / 14) < .47) continue;
    const tall = 7 + Math.floor(at(k, 3.3) * 5);
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
      const d = Math.abs(dx) + Math.abs(dz);
      if (d < 4) put(x + dx, z + dz, g + tall - d * 2 - (d ? 1 : 0), 4);
    }
  }
  // A bank close by, with a cabin whose windows are lit at night
  const set = (x, z, h, kind) => { const i = (z * N + x) * 4; px[i] = h; px[i + 1] = kind; };
  for (let z = 14; z < 44; z++) for (let x = 132; x < 176; x++) {
    const d = Math.hypot((x - 154) / 21, (z - 29) / 14) + (at(x >> 1, z >> 1) - .5) * .16;
    if (d < 1.12) set(x, z, d > 1 ? WATER : d > .86 ? WATER + 1 : d > .62 ? WATER + 2 : WATER + 3, d > .86 ? 1 : 0);
  }
  const g = WATER + 3;
  for (let dz = 0; dz < 8; dz++) for (let dx = 0; dx < 9; dx++) set(144 + dx, 25 + dz, g + 5 + Math.min(dx, 8 - dx), 5);
  for (const [x, z, tall] of [[158, 24, 9], [140, 33, 8], [156, 35, 11], [163, 31, 10], [149, 37, 9], [139, 26, 6]])
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) { const d = Math.abs(dx) + Math.abs(dz); if (d < 4) put(x + dx, z + dz, g + tall - d * 2 - (d ? 1 : 0), 4); }
  return px;
}

// The blocks' textures, 16 by 16 and painted here: these are not Minecraft's own files
const [TOP, SIDE, DIRT, SAND, STONE, SNOW, SNOWY, LEAVES, PLANKS, ROOF, WINDOW, WAVES] = Array(12).keys();
function paint() {
  const px = new Uint8Array(12 * 16 * 16 * 4);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = list => list[Math.floor(rnd() * list.length)];
  const put = (t, x, y, c, k = 1) => { const i = (t * 256 + (y & 15) * 16 + (x & 15)) * 4; for (let j = 0; j < 3; j++) px[i + j] = Math.min(255, c[j] * k); px[i + 3] = 255; };
  const each = f => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) f(x, y); };
  const earth = [[134, 96, 67], [121, 85, 58], [150, 108, 74], [104, 73, 50], [134, 96, 67], [121, 85, 58]], green = [[104, 152, 62], [92, 138, 54], [116, 166, 70], [82, 124, 48], [98, 146, 58]];
  const ice = [[245, 250, 252], [236, 244, 250], [250, 253, 254], [228, 238, 246]];
  const soil = t => { each((x, y) => put(t, x, y, pick(earth))); for (let k = 0; k < 5; k++) put(t, rnd() * 16 | 0, rnd() * 16 | 0, [138, 134, 130]); };
  // Short strokes of one shade, as in stone and leaves
  const strokes = (t, shades, count, long) => { for (let k = 0; k < count; k++) { const x = rnd() * 16 | 0, y = rnd() * 16 | 0, c = pick(shades), n = 1 + rnd() * long | 0; for (let i = 0; i < n; i++) put(t, x + i, y, c); } };
  const cap = (t, shades) => { soil(t); for (let x = 0; x < 16; x++) { const n = 2 + (rnd() * 3 | 0); for (let y = 0; y < n; y++) put(t, x, y, pick(shades), y === n - 1 ? .82 : 1); } };
  each((x, y) => put(TOP, x, y, pick(green)));
  cap(SIDE, green); soil(DIRT); cap(SNOWY, ice);
  each((x, y) => put(SAND, x, y, pick([[219, 207, 163], [212, 199, 153], [226, 215, 174], [203, 189, 142], [219, 207, 163]])));
  each((x, y) => put(STONE, x, y, [126, 126, 127])); strokes(STONE, [[112, 112, 113], [137, 137, 138], [118, 118, 119], [104, 104, 106]], 46, 5);
  each((x, y) => put(SNOW, x, y, pick(ice)));
  each((x, y) => put(LEAVES, x, y, pick([[58, 92, 58], [48, 78, 49], [68, 106, 67], [38, 62, 40]]))); strokes(LEAVES, [[18, 32, 22], [24, 42, 28], [78, 118, 75]], 34, 3);
  const boards = (t, a) => each((x, y) => {
    const row = y >> 2, seam = (y & 3) === 3, joint = x === [7, 15, 3, 11][row];
    put(t, x, y, a, seam ? .62 : joint ? .7 : [1, .93, 1.07, .97][(x * 3 + row * 5 + (rnd() * 2 | 0)) >> 2 & 3]);
  });
  boards(PLANKS, [162, 130, 78]); boards(ROOF, [96, 66, 40]);
  boards(WINDOW, [162, 130, 78]);
  for (let y = 2; y < 14; y++) for (let x = 2; x < 14; x++) { const bar = x === 2 || y === 2 || x === 13 || y === 13 || x === 7 || y === 7; put(WINDOW, x, y, bar ? [92, 64, 40] : x + y === 9 || x + y === 20 ? [190, 216, 226] : [128, 164, 184]); if (!bar) px[(WINDOW * 256 + y * 16 + x) * 4 + 3] = 0; }
  each((x, y) => put(WAVES, x, y, [128, 128, 128])); strokes(WAVES, [[168, 168, 168], [104, 104, 104], [150, 150, 150], [198, 198, 198]], 26, 7);
  return px;
}

const vertex = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;
const fragment = `#version 300 es
precision highp float;precision highp int;precision highp sampler2DArray;
uniform sampler2D map;uniform sampler2DArray tiles;uniform vec2 size;uniform vec3 eye,sun;uniform mat3 cam;uniform float time,zoom;out vec4 color;
const float W=${WATER}.;const int N=${N};
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec2 cell(ivec2 c){return c.x<0||c.y<0||c.x>=N||c.y>=N?vec2(0):texelFetch(map,c,0).rg*255.;}
// The first column hit: how far, its normal and material
bool march(vec3 o,vec3 d,int steps,out float t,out vec3 n,out float kind){
  ivec2 c=ivec2(floor(o.xz));vec2 s=sign(d.xz),inv=1./max(abs(d.xz),1e-5);
  vec2 next=(s*(vec2(c)-o.xz)+s*.5+.5)*inv;t=0.;n=vec3(0,1,0);kind=0.;
  for(int i=0;i<steps;i++){
    vec2 h=cell(c);float y=o.y+d.y*t,out_=min(next.x,next.y);
    if(y<h.x){kind=h.y;return true;}
    if(o.y+d.y*out_<h.x){t=(h.x-o.y)/d.y;n=vec3(0,1,0);kind=h.y;return true;}
    if(d.y>0.&&y>96.)return false;
    t=out_;
    if(next.x<next.y){next.x+=inv.x;c.x+=int(s.x);n=vec3(-s.x,0,0);}else{next.y+=inv.y;c.y+=int(s.y);n=vec3(0,0,-s.y);}
    if(c.y>=N||c.x<-60||c.x>N+60||c.y<-60)return false;
  }
  return false;}
float day(){return smoothstep(-.12,.22,sun.y);}
float dusk(){return exp(-pow((sun.y-.03)*7.,2.));}
vec3 sky(vec3 d,bool disc){
  float up=max(d.y,0.),a=day(),k=dusk(),near=max(dot(d,sun),0.);
  vec3 c=mix(vec3(.035,.05,.10),vec3(.22,.45,.86),a);
  vec3 low=mix(vec3(.07,.10,.20),vec3(.70,.84,.97),a);
  low=mix(low,vec3(1.,.50,.27),k*(.45+.55*near));
  c=mix(low,c,1.-exp(-up*4.5));
  c+=vec3(1.,.62,.35)*pow(near,7.)*.30*(k+.25*a);
  if(disc){
    vec3 r=normalize(cross(vec3(0,1,0),sun)),u=cross(sun,r);
    vec2 q=vec2(dot(d,r),dot(d,u))/max(dot(d,sun),.01);
    if(dot(d,sun)>0.){float e=max(abs(q.x),abs(q.y));c+=vec3(1.,.72,.42)*.5*exp(-max(e-.05,0.)*16.);if(e<.05)c=vec3(1.,.96,.82)*1.15;}
    vec3 g=floor(d*150.);float star=step(.9965,hash(g+7.))*(1.-a)*smoothstep(.02,.25,d.y);
    c+=star*(.45+.55*hash(g))*(.7+.3*sin(time*2.+hash(g)*40.));
    // Clouds, flat blocks high up
    if(d.y>.03){vec2 p=(eye.xz+d.xz*(110.-eye.y)/d.y+vec2(time*1.4,0))/22.;vec2 i=floor(p);
      float o=step(.62,hash(vec3(floor(i/2.),3.))*.6+hash(vec3(i,1.))*.4);
      c=mix(c,mix(vec3(.10,.13,.22),mix(vec3(1.),vec3(1.,.66,.5),k),a),o*.75*smoothstep(.03,.16,d.y));}
  }
  return c;}
// The block's texture at a spot, blurred with distance; a window's panes have no alpha
vec4 stuff(vec3 p,vec3 n,float k,float t){
  vec3 q=p-n*.01;float top=cell(ivec2(floor(q.xz))).x,first=step(top-1.,floor(q.y));
  vec2 uv=n.y>.5?fract(p.xz):vec2(fract(abs(n.x)>.5?p.z:p.x),1.-fract(q.y));float tile;
  if(k<.5)tile=n.y>.5?0.:first>.5?1.:2.;
  else if(k<1.5)tile=3.;
  else if(k<2.5)tile=4.;
  else if(k<3.5)tile=n.y>.5?5.:first>.5?6.:4.;
  else if(k<4.5)tile=7.;
  else{tile=n.y>.5||floor(q.y)>=W+8.?9.:8.;
    if(n.y<.5&&floor(q.y)==W+5.&&mod(floor(p.x*abs(n.z)+p.z*abs(n.x)),3.)<.5)tile=10.;}
  vec4 c=textureLod(tiles,vec3(uv,tile),max(0.,log2(t*32./(size.y*zoom))-.35));
  return vec4(pow(c.rgb,vec3(1.18))*1.12*(.94+.12*hash(floor(q))),c.a);}
vec3 lit(vec3 o,vec3 d,float t,vec3 n,float k,int shade){
  vec3 p=o+d*t;float a=day(),s=max(dot(n,sun),0.);
  if(shade>0&&s>0.&&sun.y>.0){float u;vec3 m;float q;if(march(p+n*.02,sun,shade,u,m,q))s=0.;}
  vec4 m4=stuff(p,n,k,t);vec3 c=m4.rgb;
  // Darker in the corners
  float hide=0.;if(n.y>.5){ivec2 i=ivec2(floor(p.xz));vec2 f=fract(p.xz);
    hide+=step(p.y+.5,cell(i+ivec2(1,0)).x)*f.x*f.x+step(p.y+.5,cell(i-ivec2(1,0)).x)*(1.-f.x)*(1.-f.x);
    hide+=step(p.y+.5,cell(i+ivec2(0,1)).x)*f.y*f.y+step(p.y+.5,cell(i-ivec2(0,1)).x)*(1.-f.y)*(1.-f.y);}
  vec3 warm=mix(vec3(1.,.95,.86),vec3(1.,.55,.28),dusk());
  vec3 around=mix(vec3(.10,.14,.27),vec3(.72,.78,.88),a)*(.74+.26*n.y+.12*abs(n.x));
  vec3 r=c*(around*(1.-.45*min(hide,1.))+warm*s*1.15*smoothstep(-.02,.12,sun.y));
  r=mix(r,vec3(1.,.72,.34),(1.-m4.a)*(1.-a*.85));
  float fog=1.-exp(-pow(t/235.,2.2));
  return mix(r,sky(normalize(vec3(d.x,max(d.y,.0),d.z)),false),fog);}
void main(){
  vec2 uv=(gl_FragCoord.xy*2.-size)/size.y;vec3 d=normalize(cam*vec3(uv,zoom)),n;float t,k;
  bool hit=march(eye,d,340,t,n,k);float tw=d.y<0.?(W-.12-eye.y)/d.y:1e9;vec3 c;
  if(tw>0.&&tw<1e8&&(!hit||tw<t)){
    vec3 p=eye+d*tw;vec2 q=floor(p.xz*2.)/2.;
    float a=sin(q.x*.9+time*1.1)+sin(q.y*1.3-time*.9)+sin((q.x+q.y)*.6+time*.7);
    vec3 m=normalize(vec3(a*.010,1.,cos(q.y*1.1+time)*.014)),r=reflect(d,m);r.y=abs(r.y);
    float u;vec3 b;float s;c=march(p+vec3(0,.02,0),r,110,u,b,s)?lit(p,r,u,b,s,0):sky(r,true);
    float f=.32+.68*pow(1.-max(dot(-d,m),0.),3.);
    vec3 deep=mix(vec3(.02,.05,.10),vec3(.07,.24,.36),day());
    c=mix(deep*(.55+.9*textureLod(tiles,vec3(p.xz+floor(time*3.)/16.*vec2(1.,0.),11.),max(0.,log2(tw*32./(size.y*zoom)))).r),c,f);
    c=mix(c,sky(normalize(vec3(d.x,0.,d.z)),false),1.-exp(-pow(tw/260.,2.4)));
  }else c=hit?lit(eye,d,t,n,k,70):sky(d,true);
  c=c/(1.+c*.12);color=vec4(pow(clamp(c,0.,1.),vec3(.94)),1);}`;

const plain = () => canvas.parentElement.classList.add('flat');
if (!gl) plain(); else {
  const shader = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); return s; };
  const program = gl.createProgram();
  const parts = [shader(gl.VERTEX_SHADER, vertex), shader(gl.FRAGMENT_SHADER, fragment)];
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.warn(parts.map(s => gl.getShaderInfoLog(s)).join('\n')); plain(); }
  else {
    gl.useProgram(program); gl.bindVertexArray(gl.createVertexArray());
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, land());
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture());
    gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA, 16, 16, 12, 0, gl.RGBA, gl.UNSIGNED_BYTE, paint());
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.NEAREST]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
    gl.uniform1i(gl.getUniformLocation(program, 'tiles'), 1);
    const u = name => gl.getUniformLocation(program, name), at = Object.fromEntries(['size', 'eye', 'sun', 'cam', 'time', 'zoom'].map(n => [n, u(n)]));
    const zoom = 1.55; let goal = [.42, .40], now = [.42, -.25], held = -1e9, share = .6, seen = true, last = 0, slow = 0, count = 0;
    const move = e => {
      const r = canvas.getBoundingClientRect(); if (e.clientY > r.bottom) return;
      goal = [((e.clientX - r.left) * 2 - r.width) / r.height, 1 - (e.clientY - r.top) / r.height * 2]; held = performance.now();
      document.getElementById('hint').classList.add('done');
    };
    addEventListener('pointermove', move, { passive: true }); addEventListener('pointerdown', move, { passive: true });
    new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) requestAnimationFrame(draw); }).observe(canvas);
    addEventListener('resize', () => still && requestAnimationFrame(draw));
    function draw(ms) {
      if (!seen) return;
      const dt = Math.min(ms - last, 100); last = ms;
      // As sharp as this graphics card draws smoothly
      if (dt > 0 && dt < 100) { slow += dt; if (++count === 30) { const f = slow / 30; if (f > 24 && share > .28) share *= .82; else if (f < 17.5 && share < 1) share = Math.min(1, share * 1.08); slow = count = 0; } }
      const d = Math.min(devicePixelRatio, 1.5) * share, w = Math.max(2, canvas.clientWidth * d | 0), h = Math.max(2, canvas.clientHeight * d | 0);
      if (Math.abs(canvas.width - w) > 1 || Math.abs(canvas.height - h) > 1) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, canvas.width, canvas.height);
      const time = still ? 12 : ms / 1000, wide = canvas.clientWidth / canvas.clientHeight;
      // Left alone, the sun goes its own slow way
      if (!still && ms - held > 9000) { const a = time / 14; goal = [Math.cos(a) * wide * .55 + wide * .2, .22 + Math.sin(a) * .42]; }
      const pace = still ? 1 : 1 - Math.exp(-dt / 260); now = now.map((v, i) => v + (goal[i] - v) * pace);
      const sway = still ? 0 : Math.sin(time / 17) * 5, eye = [128 + sway, WATER + 9.5, 7], look = [-sway * .012, .035, 1];
      const norm = v => { const l = Math.hypot(...v); return v.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      const f = norm(look), r = norm(cross([0, 1, 0], f)), up = cross(f, r);
      const sun = norm([0, 1, 2].map(i => r[i] * now[0] + up[i] * now[1] + f[i] * zoom));
      gl.uniform2f(at.size, canvas.width, canvas.height); gl.uniform3fv(at.eye, eye); gl.uniform3fv(at.sun, sun);
      gl.uniformMatrix3fv(at.cam, false, [...r, ...up, ...f]); gl.uniform1f(at.time, time); gl.uniform1f(at.zoom, zoom);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!still) requestAnimationFrame(draw);
    }
  }
}
}
