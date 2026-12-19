// =====================================================================
//  TEXTURES — canvas-painted decals and sprites, GPU-baked skies and planets
// =====================================================================
const TX = {
  aniso: 4,
  canvas(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); fn(g, w, h, c); return c; },
  tex(c, o = {}) {
    const t = new THREE.CanvasTexture(c);
    if (o.srgb !== false) t.encoding = THREE.sRGBEncoding;
    t.anisotropy = this.aniso;
    if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(o.repeat[0], o.repeat[1]); }
    if (o.clamp) { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; }
    return t;
  },
  make(w, h, fn, o) { return this.tex(this.canvas(w, h, fn), o); },
  init() {
    // soft round glow for points, sprites and halos
    this.glow = this.make(128, 128, (g, w) => {
      const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,255,255,0.85)'); r.addColorStop(0.42, 'rgba(255,255,255,0.28)'); r.addColorStop(0.7, 'rgba(255,255,255,0.06)'); r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r; g.fillRect(0, 0, w, w);
    }, { srgb: false });
    // four-point lens flare for big lights and explosion cores
    this.flare = this.make(256, 256, (g, w) => {
      const c = w / 2, r = g.createRadialGradient(c, c, 0, c, c, c);
      r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.08, 'rgba(255,255,255,0.9)'); r.addColorStop(0.25, 'rgba(255,255,255,0.2)'); r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r; g.fillRect(0, 0, w, w);
      g.globalCompositeOperation = 'lighter';
      for (const [sx, sy] of [[1, 0.035], [0.035, 1], [0.55, 0.02]]) {
        const l = g.createRadialGradient(c, c, 0, c, c, c);
        l.addColorStop(0, 'rgba(255,255,255,0.9)'); l.addColorStop(1, 'rgba(255,255,255,0)');
        g.save(); g.translate(c, c); g.scale(sx, sy); g.fillStyle = l; g.beginPath(); g.arc(0, 0, c, 0, TAU); g.fill(); g.restore();
      }
    }, { srgb: false });
    // shockwave ring
    this.ring = this.make(256, 256, (g, w) => {
      const c = w / 2, r = g.createRadialGradient(c, c, c * 0.55, c, c, c);
      r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(0.55, 'rgba(255,255,255,0.95)'); r.addColorStop(0.7, 'rgba(255,255,255,0.4)'); r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r; g.fillRect(0, 0, w, w);
    }, { srgb: false });
    // smoke puff
    this.smoke = this.make(128, 128, (g, w) => {
      const r = new RNG(77);
      for (let i = 0; i < 26; i++) {
        const x = w / 2 + r.r(-24, 24), y = w / 2 + r.r(-24, 24), rad = r.r(14, 34), gr = g.createRadialGradient(x, y, 0, x, y, rad);
        gr.addColorStop(0, 'rgba(255,255,255,0.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w);
      }
    }, { srgb: false });
    // speaker cone: the signature face of the player's pods
    this.speaker = this.make(512, 512, (g, w) => {
      const c = w / 2;
      g.fillStyle = '#141218'; g.fillRect(0, 0, w, w);
      const cone = g.createRadialGradient(c - 40, c - 50, 10, c, c, c * 0.86);
      cone.addColorStop(0, '#5a5560'); cone.addColorStop(0.35, '#2a2730'); cone.addColorStop(0.8, '#121016'); cone.addColorStop(1, '#2c2933');
      g.fillStyle = cone; g.beginPath(); g.arc(c, c, c * 0.86, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.07)'; g.lineWidth = 2;
      for (let r = 40; r < c * 0.8; r += 13) { g.beginPath(); g.arc(c, c, r, 0, TAU); g.stroke(); }
      // surround
      g.lineWidth = 26; g.strokeStyle = '#25222a'; g.beginPath(); g.arc(c, c, c * 0.9, 0, TAU); g.stroke();
      g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.arc(c, c, c * 0.95, PI * 1.1, PI * 1.6); g.stroke();
      // chrome rim
      const rim = g.createLinearGradient(0, 0, w, w); rim.addColorStop(0, '#fafafa'); rim.addColorStop(0.45, '#7d7d85'); rim.addColorStop(0.55, '#d8d8de'); rim.addColorStop(1, '#55555c');
      g.lineWidth = 18; g.strokeStyle = rim; g.beginPath(); g.arc(c, c, c - 10, 0, TAU); g.stroke();
      // dust cap
      const cap = g.createRadialGradient(c - 22, c - 26, 4, c, c, 74);
      cap.addColorStop(0, '#d8d4de'); cap.addColorStop(0.4, '#77717f'); cap.addColorStop(1, '#1c1a20');
      g.fillStyle = cap; g.beginPath(); g.arc(c, c, 70, 0, TAU); g.fill();
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.fillStyle = '#9a9aa2'; g.beginPath(); g.arc(c + Math.cos(a) * (c - 10), c + Math.sin(a) * (c - 10), 6, 0, TAU); g.fill(); }
    });
    // vinyl record: gold rings and the turntable boss
    this.vinyl = this.vinylTex('#ffd23f', '#ff4b3e');
    this.vinylDark = this.vinylTex('#3a3a44', '#ff2a4a', true);
    // hazard stripes
    this.hazard = this.make(128, 32, (g, w, h) => {
      g.fillStyle = '#ffd23f'; g.fillRect(0, 0, w, h); g.fillStyle = '#16131c';
      for (let x = -h; x < w + h; x += 32) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 16, h); g.lineTo(x + 16 + h, 0); g.lineTo(x + h, 0); g.fill(); }
    }, { repeat: [1, 1] });
    // the Mute's emblem: crossed-out speaker
    this.emblem = this.make(256, 256, (g, w) => {
      const c = w / 2;
      g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, w, w);
      g.fillStyle = '#ff2a4a'; g.beginPath(); g.arc(c, c, c - 8, 0, TAU); g.fill();
      g.fillStyle = '#16131c'; g.beginPath(); g.arc(c, c, c - 26, 0, TAU); g.fill();
      g.fillStyle = '#ff2a4a';
      g.beginPath(); g.moveTo(64, 100); g.lineTo(96, 100); g.lineTo(136, 64); g.lineTo(136, 192); g.lineTo(96, 156); g.lineTo(64, 156); g.closePath(); g.fill();
      g.strokeStyle = '#ff2a4a'; g.lineWidth = 16; g.lineCap = 'round';
      g.beginPath(); g.moveTo(160, 100); g.lineTo(204, 156); g.moveTo(204, 100); g.lineTo(160, 156); g.stroke();
    });
    // brushed panel detail, multiplied over painted hulls
    this.panel = this.make(512, 512, (g, w) => {
      const r = new RNG(9);
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, w);
      for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${r.r(0.01, 0.035)})`; g.fillRect(r.r(0, w), r.r(0, w), r.r(20, 140), 1); }
      g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 2;
      const rect = (x, y, ww, hh) => { g.strokeRect(x + 0.5, y + 0.5, ww, hh); };
      const split = (x, y, ww, hh, d) => {
        if (d > 3 || (d > 1 && r.p(0.3))) { rect(x, y, ww, hh); if (r.p(0.5)) { g.fillStyle = 'rgba(0,0,0,0.25)'; for (const [px, py] of [[x + 6, y + 6], [x + ww - 6, y + 6], [x + 6, y + hh - 6], [x + ww - 6, y + hh - 6]]) { g.beginPath(); g.arc(px, py, 2, 0, TAU); g.fill(); } } return; }
        if (r.p(0.5)) { const k = r.r(0.3, 0.7) * ww; split(x, y, k, hh, d + 1); split(x + k, y, ww - k, hh, d + 1); }
        else { const k = r.r(0.3, 0.7) * hh; split(x, y, ww, k, d + 1); split(x, y + k, ww, hh - k, d + 1); }
      };
      split(0, 0, w, w, 0);
    }, { repeat: [1, 1] });
    this.neonSigns = ['VINYL', 'TAPES', 'BEATS', '24/7', 'DINER', 'ARCADE', 'RECORDS', 'LIVE', 'OPEN', 'BBQ', 'CYPHER', 'RADIO'].map((t, i) => this.neon(t, ['#ff5fa2', '#3ec6ff', '#ffd23f', '#2ee6a6', '#ff4b3e', '#b07bff'][i % 6]));
  },
  vinylTex(label, accent, dark) {
    return this.make(512, 512, (g, w) => {
      const c = w / 2;
      g.clearRect(0, 0, w, w);
      g.fillStyle = dark ? '#121016' : '#0d0b10'; g.beginPath(); g.arc(c, c, c - 2, 0, TAU); g.fill();
      for (let r = 70; r < c - 6; r += 3) { g.strokeStyle = `rgba(255,255,255,${0.03 + ((r * 7) % 5) * 0.012})`; g.lineWidth = 1; g.beginPath(); g.arc(c, c, r, 0, TAU); g.stroke(); }
      const sh = g.createLinearGradient(0, 0, w, w); sh.addColorStop(0.35, 'rgba(255,255,255,0)'); sh.addColorStop(0.5, 'rgba(255,255,255,0.16)'); sh.addColorStop(0.65, 'rgba(255,255,255,0)');
      g.fillStyle = sh; g.beginPath(); g.arc(c, c, c - 4, 0, TAU); g.fill();
      g.fillStyle = label; g.beginPath(); g.arc(c, c, 92, 0, TAU); g.fill();
      g.fillStyle = accent; g.beginPath(); g.arc(c, c, 92, PI * 0.15, PI * 0.85); g.closePath(); g.fill();
      g.fillStyle = '#16131c'; g.beginPath(); g.arc(c, c, 9, 0, TAU); g.fill();
      g.fillStyle = dark ? '#ffd23f' : '#16131c'; g.font = '400 30px Bungee, sans-serif'; g.textAlign = 'center'; g.fillText(dark ? 'MUTE' : 'GOLD', c, c - 34);
    });
  },
  neon(text, col) {
    const c = this.canvas(512, 160, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.fillStyle = 'rgba(10,6,20,0.85)'; g.beginPath(); g.roundRect ? g.roundRect(6, 6, w - 12, h - 12, 24) : g.rect(6, 6, w - 12, h - 12); g.fill();
      g.lineWidth = 6; g.strokeStyle = col; g.shadowColor = col; g.shadowBlur = 18; g.stroke();
      g.font = '400 92px Bungee, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      let s = 92; while (g.measureText(text).width > w - 60 && s > 40) { s -= 6; g.font = `400 ${s}px Bungee, sans-serif`; }
      g.fillStyle = '#fff'; g.shadowBlur = 26; g.fillText(text, w / 2, h / 2 + 6); g.shadowBlur = 0; g.globalAlpha = 0.6; g.fillStyle = col; g.fillText(text, w / 2, h / 2 + 6);
    });
    return this.tex(c);
  },
  decal(text, o = {}) {
    const w = o.w || 512, h = o.h || 128;
    return this.make(w, h, (g) => {
      g.clearRect(0, 0, w, h);
      g.font = `400 ${o.size || 70}px ${o.font || 'Bungee'}, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      if (o.stroke) { g.lineWidth = o.lw || 10; g.strokeStyle = o.stroke; g.lineJoin = 'round'; g.strokeText(text, w / 2, h / 2 + 4); }
      g.fillStyle = o.col || '#fff'; g.fillText(text, w / 2, h / 2 + 4);
    });
  }
};

// ---------------------------------------------------------------------
//  GLSL helpers. Simplex noise: webgl-noise by Ian McEwan, Ashima Arts (MIT)
// ---------------------------------------------------------------------
const GLSL_NOISE = `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.0-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;vec4 s1=floor(b1)*2.0+1.0;vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float fbm(vec3 p,int oct){float a=0.5,s=0.0;for(int i=0;i<8;i++){if(i>=oct)break;s+=a*snoise(p);p=p*2.02+vec3(17.1,-3.7,9.2);a*=0.5;}return s;}
`;

// ---------------------------------------------------------------------
//  Bake: render procedural shaders once into textures (fast on any GPU)
// ---------------------------------------------------------------------
const Bake = {
  quadScene: null, quadCam: null, quad: null,
  lin(hex) { return new THREE.Color(hex).convertSRGBToLinear(); },
  // equirectangular texture from a direction-based fragment function
  equirect(w, h, body, uniforms) {
    const r = R3.renderer;
    if (!this.quadScene) {
      this.quadScene = new THREE.Scene(); this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quadScene.add(this.quad);
    }
    const rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, stencilBuffer: false });
    rt.texture.generateMipmaps = true; rt.texture.minFilter = THREE.LinearMipmapLinearFilter; rt.texture.wrapS = THREE.RepeatWrapping;
    rt.texture.anisotropy = TX.aniso;
    const mat = new THREE.ShaderMaterial({
      uniforms: uniforms || {}, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}',
      fragmentShader: `varying vec2 vUv;${GLSL_NOISE}${body}
void main(){float phi=vUv.x*6.2831853;float th=(1.0-vUv.y)*3.14159265;vec3 d=vec3(-cos(phi)*sin(th),cos(th),sin(phi)*sin(th));gl_FragColor=vec4(shade(d),1.0);}`
    });
    this.quad.material = mat;
    const prev = r.getRenderTarget();
    r.setRenderTarget(rt); r.render(this.quadScene, this.quadCam); r.setRenderTarget(prev);
    mat.dispose();
    return rt;
  },
  // sky cube: gradient + nebula + sun + clouds, baked with a CubeCamera
  sky(o) {
    const r = R3.renderer, size = DEV.mobile ? 512 : 1024;
    const crt = new THREE.WebGLCubeRenderTarget(size, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    const L = h => this.lin(h);
    const u = {
      top: { value: L(o.top) }, mid: { value: L(o.mid) }, hor: { value: L(o.hor) }, bot: { value: L(o.bot || o.hor) },
      n1: { value: L(o.neb[0]) }, n2: { value: L(o.neb[1]) }, n3: { value: L(o.neb[2]) }, nebAmt: { value: o.nebAmt || 0 }, nebScale: { value: o.nebScale || 1.6 },
      sunDir: { value: new THREE.Vector3().copy(o.sunDir || new THREE.Vector3(0.3, 0.25, -1)).normalize() }, sunCol: { value: L(o.sunCol || '#ffffff') }, sunSize: { value: o.sunSize || 0 }, sunGlow: { value: o.sunGlow || 0 },
      clouds: { value: o.clouds || 0 }, cloudCol: { value: L(o.cloudCol || '#ffffff') }, cloudDark: { value: L(o.cloudDark || '#000000') },
      seed: { value: o.seed || 0 }, band: { value: o.band || 0 }, bandCol: { value: L(o.bandCol || '#ffffff') }
    };
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: u,
      vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: `varying vec3 vD;uniform vec3 top,mid,hor,bot,n1,n2,n3,sunDir,sunCol,cloudCol,cloudDark,bandCol;uniform float nebAmt,nebScale,sunSize,sunGlow,clouds,seed,band;${GLSL_NOISE}
void main(){
  vec3 d=normalize(vD);float e=d.y;
  vec3 c=e>0.0?mix(hor,mid,smoothstep(0.0,0.28,e)):mix(hor,bot,smoothstep(0.0,0.3,-e));
  if(e>0.28)c=mix(mid,top,smoothstep(0.28,1.0,e));
  vec3 q=d*nebScale+vec3(seed);
  if(nebAmt>0.0){
    vec3 w=vec3(fbm(q*1.3,4),fbm(q*1.3+5.2,4),fbm(q*1.3+9.7,4));
    float n=fbm(q+w*0.9,6);float m=smoothstep(-0.15,0.65,n);
    float n2v=fbm(q*2.4+w*1.6+3.3,5);
    vec3 nc=mix(n1,n2,smoothstep(-0.4,0.5,n2v));nc=mix(nc,n3,smoothstep(0.35,0.8,n)*0.8);
    float dust=smoothstep(0.1,0.7,fbm(q*3.1+w*2.0,5));
    c+=nc*m*m*nebAmt*(1.0-dust*0.55);
    c=mix(c,c*0.35,dust*m*0.5*nebAmt);
  }
  if(band>0.0){float b=exp(-pow(dot(d,normalize(vec3(0.35,0.9,0.25)))*3.2,2.0));float bn=fbm(d*6.0+seed,5);c+=bandCol*b*band*(0.55+0.6*bn);}
  float sd=max(dot(d,sunDir),0.0);
  c+=sunCol*(pow(sd,8.0)*0.35+pow(sd,64.0)*0.8)*sunGlow;
  c=mix(c,sunCol*2.2,smoothstep(1.0-sunSize*1.15,1.0-sunSize,sd));
  if(clouds>0.0&&e>-0.02){
    vec3 cq=vec3(d.x/(e+0.18),0.0,d.z/(e+0.18))*0.9+vec3(seed,0.0,0.0);
    float cn=fbm(cq+vec3(0.0,0.0,0.0),6);float cm=smoothstep(0.02,0.45,cn)*smoothstep(-0.02,0.08,e)*(1.0-smoothstep(0.25,0.75,e));
    float lit=pow(sd,3.0);vec3 cc=mix(cloudDark,cloudCol,clamp(lit*1.4+0.25*cn+0.15,0.0,1.0));
    c=mix(c,cc,cm*clouds);
  }
  gl_FragColor=vec4(c,1.0);
}`
    });
    const sc = new THREE.Scene(); sc.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), mat));
    const cc = new THREE.CubeCamera(0.1, 100, crt); sc.add(cc);
    cc.update(r, sc);
    mat.dispose();
    return crt;
  },
  // gas giant bands
  gasGiant(cols, seed) {
    const L = h => this.lin(h);
    return this.equirect(DEV.mobile ? 1024 : 2048, DEV.mobile ? 512 : 1024, `uniform vec3 a,b,c,e;uniform float seed;
vec3 shade(vec3 d){
  float lat=d.y;vec3 q=d*2.0+vec3(seed);
  float w=fbm(q*vec3(1.0,4.0,1.0),5)*0.18+fbm(q*6.0,4)*0.03;
  float t=lat*5.5+w*2.2+snoise(vec3(lat*22.0,seed,1.0))*0.18;
  float b1=0.5+0.5*sin(t*3.1),b2=0.5+0.5*sin(t*7.3+1.7);
  vec3 col=mix(a,b,b1);col=mix(col,c,b2*0.45);
  float storm=smoothstep(0.86,0.98,1.0-length(vec2((atan(d.z,d.x)-0.6)*0.9,(lat+0.22)*3.2)));
  col=mix(col,e,storm*(0.7+0.3*snoise(d*30.0)));
  col*=0.88+0.12*fbm(d*18.0+seed,3);
  return col;
}`, { a: { value: L(cols[0]) }, b: { value: L(cols[1]) }, c: { value: L(cols[2]) }, e: { value: L(cols[3]) }, seed: { value: seed || 0 } });
  },
  // rocky moon / planet surface
  rocky(cols, seed) {
    const L = h => this.lin(h);
    return this.equirect(DEV.mobile ? 512 : 1024, DEV.mobile ? 256 : 512, `uniform vec3 a,b,c;uniform float seed;
vec3 shade(vec3 d){
  vec3 q=d*3.0+vec3(seed);
  float n=fbm(q,6);float cr=0.0;
  for(int i=0;i<3;i++){vec3 p=d*(6.0+float(i)*7.0)+vec3(seed*float(i+1));float s=snoise(p);cr+=smoothstep(0.55,0.62,s)-smoothstep(0.62,0.75,s)*0.6;}
  vec3 col=mix(a,b,smoothstep(-0.4,0.5,n));col=mix(col,c,smoothstep(0.35,0.7,fbm(q*2.3,4))*0.5);
  col*=0.85+cr*0.25;
  return col;
}`, { a: { value: L(cols[0]) }, b: { value: L(cols[1]) }, c: { value: L(cols[2]) }, seed: { value: seed || 0 } });
  }
};

// ---------------------------------------------------------------------
//  Dynamic canvas screens for the cockpit
// ---------------------------------------------------------------------
const Screens = {
  init() {
    this.eqC = TX.canvas(256, 128, () => {}); this.eqG = this.eqC.getContext('2d'); this.eq = TX.tex(this.eqC);
    this.radC = TX.canvas(256, 256, () => {}); this.radG = this.radC.getContext('2d'); this.rad = TX.tex(this.radC);
    this.lcdC = TX.canvas(512, 96, () => {}); this.lcdG = this.lcdC.getContext('2d'); this.lcd = TX.tex(this.lcdC);
    this.lcdText = ''; this.lcdX = 0; this.frame = 0;
  },
  update() {
    if (!this.eqG) return;
    this.frame++;
    // spectrum analyser
    const g = this.eqG, w = 256, h = 128, f = AE.spectrum();
    g.fillStyle = '#050a10'; g.fillRect(0, 0, w, h);
    const n = 24, bw = w / n;
    for (let i = 0; i < n; i++) {
      let v = 0;
      if (f) { const a = Math.floor(Math.pow(i / n, 1.6) * 120) + 1, b = Math.floor(Math.pow((i + 1) / n, 1.6) * 120) + 2; for (let k = a; k < b; k++) v = Math.max(v, f[k]); v = Math.pow(Math.max(0, (v / 255 - 0.3) / 0.7), 1.4); }
      else v = 0.25 + 0.2 * Math.sin(G.time * 3 + i * 0.6) * (G.pulse || 0.3);
      const bh = Math.max(2, v * (h - 12)), segs = Math.floor(bh / 6);
      for (let s = 0; s < segs; s++) { const y = h - 6 - s * 6; g.fillStyle = s > 15 ? '#ff4b3e' : s > 11 ? '#ffd23f' : '#2ee6a6'; g.fillRect(i * bw + 2, y - 4, bw - 4, 4); }
    }
    this.eq.needsUpdate = true;
    // radar every other frame
    if (this.frame % 2 === 0) {
      const r = this.radG, c = 128;
      r.fillStyle = '#04100c'; r.fillRect(0, 0, 256, 256);
      r.strokeStyle = 'rgba(46,230,166,0.35)'; r.lineWidth = 2;
      for (const rr of [40, 80, 120]) { r.beginPath(); r.arc(c, c, rr, 0, TAU); r.stroke(); }
      r.beginPath(); r.moveTo(c, 8); r.lineTo(c, 248); r.moveTo(8, c); r.lineTo(248, c); r.stroke();
      const sw = (G.time * 2.2) % TAU, gr = r.createConicGradient ? r.createConicGradient(sw - 0.9, c, c) : null;
      if (gr) { gr.addColorStop(0, 'rgba(46,230,166,0)'); gr.addColorStop(0.14, 'rgba(46,230,166,0.35)'); gr.addColorStop(0.15, 'rgba(46,230,166,0)'); r.fillStyle = gr; r.beginPath(); r.arc(c, c, 120, 0, TAU); r.fill(); }
      if (P && Game.radarBlips) for (const b of Game.radarBlips()) { r.fillStyle = b.c; r.beginPath(); r.arc(c + b.x * 118, c + b.y * 118, b.big ? 7 : 4, 0, TAU); r.fill(); }
      r.fillStyle = '#fff'; r.beginPath(); r.moveTo(c, c - 8); r.lineTo(c + 6, c + 6); r.lineTo(c - 6, c + 6); r.fill();
      this.rad.needsUpdate = true;
    }
    // scrolling now-playing LCD
    if (this.frame % 3 === 0) {
      const l = this.lcdG; l.fillStyle = '#1b2a12'; l.fillRect(0, 0, 512, 96);
      l.font = '700 46px Chakra, monospace'; l.fillStyle = '#b6ff5a'; l.textBaseline = 'middle';
      const t = this.lcdText || 'CYPHERWING', tw = l.measureText(t).width + 80;
      this.lcdX = (this.lcdX + 4) % tw;
      l.fillText(t, 20 - this.lcdX, 50); l.fillText(t, 20 - this.lcdX + tw, 50);
      l.fillStyle = 'rgba(0,0,0,0.18)'; for (let y = 0; y < 96; y += 4) l.fillRect(0, y, 512, 2);
      this.lcd.needsUpdate = true;
    }
  }
};
