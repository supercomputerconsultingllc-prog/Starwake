// =====================================================================
//  WORLD — the rail, skies, scenery kits and the five stage environments
// =====================================================================
const Rail = {
  step: 2, N: 0, pos: null, F: null, U: null, R: null, bank: null, len: 0,
  build(st) {
    const rng = new RNG(st.seed * 7 + 3), pts = [], n = Math.ceil((st.len + 14000) / 260) + 4;
    const wig = st.rail.wig, hig = st.rail.hig || 0, alt = st.rail.alt || 0, ox = rng.r(0, 50), oy = rng.r(0, 50);
    for (let i = 0; i < n; i++) {
      const z = -i * 260, k = i < 3 ? 0 : Math.min(1, (i - 2) / 4);
      const x = Noise.fbm(ox + i * 0.11, 0.5, 2.1, 3) * wig * 2.2 * k;
      const y = alt + Noise.fbm(oy + i * 0.09, 7.3, 1.7, 3) * hig * 2.2 * k;
      pts.push(new THREE.Vector3(x, y, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    curve.arcLengthDivisions = n * 40;
    const len = curve.getLength(), N = Math.floor(len / this.step);
    this.N = N; this.len = N * this.step;
    this.pos = new Float32Array(N * 3); this.F = new Float32Array(N * 3); this.U = new Float32Array(N * 3); this.R = new Float32Array(N * 3); this.bank = new Float32Array(N);
    const p = new THREE.Vector3(), t = new THREE.Vector3(), u = new THREE.Vector3(), r = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < N; i++) {
      const a = Math.min(1, (i * this.step) / len);
      curve.getPointAt(a, p); curve.getTangentAt(a, t).normalize();
      u.copy(up).addScaledVector(t, -t.dot(up)).normalize(); r.crossVectors(t, u).normalize();
      this.pos.set([p.x, p.y, p.z], i * 3); this.F.set([t.x, t.y, t.z], i * 3); this.U.set([u.x, u.y, u.z], i * 3); this.R.set([r.x, r.y, r.z], i * 3);
    }
    // bank: lateral curvature, smoothed
    for (let i = 0; i < N; i++) {
      const a = Math.max(0, i - 12), b = Math.min(N - 1, i + 12);
      const dx = this.F[b * 3] - this.F[a * 3], dz = this.F[b * 3 + 2] - this.F[a * 3 + 2];
      this.bank[i] = clamp(-(dx * this.R[i * 3] + dz * this.R[i * 3 + 2]) * 3.2, -0.5, 0.5);
    }
  },
  // frame at distance s (extrapolates straight past the end)
  frame(s, o) {
    const N = this.N; let f = s / this.step, i = Math.floor(f), ex = 0;
    if (i < 0) { i = 0; f = 0; }
    if (i >= N - 1) { ex = s - (N - 1) * this.step; i = N - 2; f = 1; }
    f -= i; const a = i * 3, b = a + 3, P = this.pos, F = this.F, U = this.U, R = this.R;
    o.p.set(P[a] + (P[b] - P[a]) * f, P[a + 1] + (P[b + 1] - P[a + 1]) * f, P[a + 2] + (P[b + 2] - P[a + 2]) * f);
    o.F.set(F[a] + (F[b] - F[a]) * f, F[a + 1] + (F[b + 1] - F[a + 1]) * f, F[a + 2] + (F[b + 2] - F[a + 2]) * f).normalize();
    o.U.set(U[a] + (U[b] - U[a]) * f, U[a + 1] + (U[b + 1] - U[a + 1]) * f, U[a + 2] + (U[b + 2] - U[a + 2]) * f).normalize();
    o.R.set(R[a] + (R[b] - R[a]) * f, R[a + 1] + (R[b + 1] - R[a + 1]) * f, R[a + 2] + (R[b + 2] - R[a + 2]) * f).normalize();
    if (ex) o.p.addScaledVector(o.F, ex);
    o.bank = this.bank[i] + (this.bank[Math.min(N - 1, i + 1)] - this.bank[i]) * f;
    return o;
  },
  point(s, x, y, out) { const f = this.frame(s, _RF); return out.copy(f.p).addScaledVector(f.R, x).addScaledVector(f.U, y); },
  // orientation matrix for something aligned to the rail at s (+Z = forward)
  basis(s, m) { const f = this.frame(s, _RF); _x.crossVectors(f.U, f.F); return m.makeBasis(_x, f.U, f.F); }
};
const mkFrame = () => ({ p: new THREE.Vector3(), F: new THREE.Vector3(), U: new THREE.Vector3(), R: new THREE.Vector3(), bank: 0 });
const _RF = mkFrame(), _x = new THREE.Vector3(), _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _m1 = new THREE.Matrix4(), _q1 = new THREE.Quaternion();

// ---------------------------------------------------------------------
//  Ring-buffered instanced scenery with rail-space collision boxes
// ---------------------------------------------------------------------
const ZERO_M = new THREE.Matrix4().makeScale(0, 0, 0);
class Kit {
  constructor(geo, mat, cap, o = {}) {
    this.cap = cap; this.head = 0;
    if (geo) {
      this.mesh = new THREE.InstancedMesh(geo, mat, cap); this.mesh.frustumCulled = false;
      this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      for (let i = 0; i < cap; i++) this.mesh.setMatrixAt(i, ZERO_M);
      if (o.color) { for (let i = 0; i < cap; i++) this.mesh.setColorAt(i, new THREE.Color(1, 1, 1)); }
    } else this.mesh = null;
    this.s = new Float32Array(cap).fill(-1e9);
    this.solid = !!o.solid; this.shoot = !!o.shoot;
    // collision box in rail space: centre (s,x,y) + half extents
    this.c = new Float32Array(cap * 6); this.hp = new Float32Array(cap); this.wp = new Float32Array(cap * 4);
    this.dirty = true; this.name = o.name || '';
  }
  place(s, m, box, col, hp, wsph) {
    const i = this.head; this.head = (this.head + 1) % this.cap;
    if (this.mesh) { this.mesh.setMatrixAt(i, m); if (col && this.mesh.instanceColor) this.mesh.setColorAt(i, col); }
    this.s[i] = s;
    if (box) this.c.set(box, i * 6); else this.c.fill(0, i * 6, i * 6 + 6);
    this.hp[i] = hp || 0;
    if (wsph) this.wp.set(wsph, i * 4);
    this.dirty = true;
    return i;
  }
  kill(i) { if (this.mesh) this.mesh.setMatrixAt(i, ZERO_M); this.s[i] = -1e9; this.hp[i] = 0; this.c[i * 6 + 3] = 0; this.dirty = true; }
  clear() { if (this.mesh) for (let i = 0; i < this.cap; i++) this.mesh.setMatrixAt(i, ZERO_M); this.s.fill(-1e9); this.c.fill(0); this.hp.fill(0); this.dirty = true; }
  flush() { if (this.dirty && this.mesh) { this.mesh.instanceMatrix.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true; } this.dirty = false; }
}

// ---------------------------------------------------------------------
//  Custom shaders: ocean, city buildings, ground
// ---------------------------------------------------------------------
const FOG_V = '\n#include <fog_pars_vertex>\n', FOG_F = '\n#include <fog_pars_fragment>\n';
const SHADERS = {
  water(o) {
    return new THREE.ShaderMaterial({
      fog: true,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { time: { value: 0 }, deep: { value: lin(o.deep) }, shallow: { value: lin(o.shallow) }, sky: { value: lin(o.sky) }, sunDir: { value: new THREE.Vector3().fromArray(o.sunDir).normalize() }, sunCol: { value: lin(o.sunCol) }, foam: { value: lin('#fff6ea') }, pulse: { value: 0 } }]),
      vertexShader: `uniform float time;varying vec3 vW;varying vec3 vN;varying float vH;${FOG_V}
void wv(vec2 p,vec2 d,float f,float a,float s,inout float h,inout vec2 g){float ph=dot(d,p)*f+time*s;h+=a*sin(ph);g+=a*f*cos(ph)*d;}
void main(){vec4 wp=modelMatrix*vec4(position,1.0);vec2 p=wp.xz;float h=0.0;vec2 g=vec2(0.0);
wv(p,normalize(vec2(1.0,0.3)),0.021,2.1,0.9,h,g);wv(p,normalize(vec2(-0.4,1.0)),0.033,1.3,1.3,h,g);wv(p,normalize(vec2(0.7,-0.8)),0.061,0.6,1.9,h,g);wv(p,normalize(vec2(-0.9,-0.2)),0.11,0.28,2.6,h,g);
wp.y+=h;vH=h;vN=normalize(vec3(-g.x,1.0,-g.y));vW=wp.xyz;vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
      fragmentShader: `uniform float time,pulse;uniform vec3 deep,shallow,sky,sunDir,sunCol,foam;varying vec3 vW;varying vec3 vN;varying float vH;${FOG_F}
void main(){vec2 p=vW.xz;
vec3 n=normalize(vN+vec3(sin(p.x*0.37+time*2.1)*0.05+sin(p.y*0.51-time*1.7)*0.05,0.0,cos(p.x*0.29-time*1.3)*0.05+sin((p.x+p.y)*0.83+time*2.9)*0.035));
vec3 v=normalize(cameraPosition-vW);float fres=pow(1.0-max(dot(n,v),0.0),4.0);vec3 r=reflect(-v,n);float sd=max(dot(r,sunDir),0.0);
vec3 c=mix(deep,shallow,clamp(vH*0.18+0.45,0.0,1.0));c=mix(c,sky,clamp(fres*0.62+0.04,0.0,1.0));
c+=sunCol*(pow(sd,350.0)*6.0+pow(sd,24.0)*0.35);
float fm=smoothstep(2.4,3.6,vH+sin(p.x*0.4+p.y*0.3)*0.4);c=mix(c,foam,fm*0.55);
c+=shallow*pulse*0.12;
gl_FragColor=vec4(c,1.0);
#include <tonemapping_fragment>
#include <encodings_fragment>
#include <fog_fragment>
}`
    });
  },
  building() {
    if (!TX.windows) {
      // 64x64 window cells, 8x8 texels each: the GPU mipmaps it, so distant towers never shimmer
      TX.windows = TX.make(512, 512, (g) => {
        const r = new RNG(31), pal = ['#ffd08a', '#ffc070', '#ffe2b0', '#bcd6ff', '#9ac2ff', '#ff9ad0', '#8af0e0', '#fff2d8'];
        g.fillStyle = '#06080e'; g.fillRect(0, 0, 512, 512);
        for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
          const lit = r.p(0.46);
          g.fillStyle = lit ? r.pick(pal) : (r.p(0.5) ? '#0e1420' : '#121a28');
          g.fillRect(x * 8 + 1, y * 8 + 2, 6, 5);
          if (lit && r.p(0.35)) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x * 8 + 1 + r.i(0, 3), y * 8 + 2, r.i(1, 3), 5); }
        }
      }, { repeat: [1, 1], srgb: false });
    }
    return new THREE.ShaderMaterial({
      fog: true,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { pulse: { value: 0 }, time: { value: 0 }, lightDir: { value: new THREE.Vector3(-0.4, 0.8, 0.3).normalize() }, win: { value: null } }]),
      vertexShader: `varying vec3 vW;varying vec3 vN;varying vec3 vC;varying float vTop;varying float vId;${FOG_V}
void main(){vec4 lp=vec4(position,1.0);mat4 im=mat4(1.0);
#ifdef USE_INSTANCING
im=instanceMatrix;
#endif
vec4 wp=modelMatrix*im*lp;vW=wp.xyz;vN=normalize(mat3(modelMatrix)*mat3(im)*normal);
#ifdef USE_INSTANCING_COLOR
vC=instanceColor;
#else
vC=vec3(1.0,0.4,0.7);
#endif
vTop=(modelMatrix*im*vec4(0.0,1.0,0.0,1.0)).y;float bid=fract(im[3][0]*0.0137+im[3][2]*0.0191);vId=(floor(bid*64.0)+0.5)/64.0;
vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
      fragmentShader: `uniform float pulse,time;uniform vec3 lightDir;uniform sampler2D win;varying vec3 vW;varying vec3 vN;varying vec3 vC;varying float vTop;varying float vId;${FOG_F}
void main(){vec3 n=normalize(vN);vec2 uv;bool roof=n.y>0.5;
if(abs(n.x)>0.5)uv=vW.zy;else uv=vW.xy;
float dif=max(dot(n,lightDir),0.0)*0.5+0.25;vec3 c=vec3(0.035,0.035,0.06)*dif;
if(!roof){vec2 q=uv/vec2(3.2,4.4)+vec2(vId*61.0,vId*23.0);
vec3 w=texture2D(win,q/64.0).rgb;w=pow(w,vec3(2.2));
c=max(c,w*(1.15+pulse*0.1));
float edge=smoothstep(vTop-1.3,vTop-0.4,vW.y)*(1.0-smoothstep(vTop-0.4,vTop,vW.y));c+=vC*edge*(1.6+pulse*1.4);}
else{c=vec3(0.05,0.05,0.07)*dif;}
gl_FragColor=vec4(c,1.0);
#include <tonemapping_fragment>
#include <encodings_fragment>
#include <fog_fragment>
}`
    });
  },
  ground(o) {
    return new THREE.ShaderMaterial({
      fog: true,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { base: { value: lin(o.base) }, line: { value: lin(o.line) }, pulse: { value: 0 }, grid: { value: o.grid || 40 } }]),
      vertexShader: `varying vec3 vW;${FOG_V}void main(){vec4 wp=modelMatrix*vec4(position,1.0);vW=wp.xyz;vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
      fragmentShader: `uniform vec3 base,line;uniform float pulse,grid;varying vec3 vW;${FOG_F}
void main(){vec2 g=abs(fract(vW.xz/grid)-0.5);float l=smoothstep(0.465,0.49,max(g.x,g.y));
vec3 c=base+line*l*(0.35+pulse*0.4);gl_FragColor=vec4(c,1.0);
#include <tonemapping_fragment>
#include <encodings_fragment>
#include <fog_fragment>
}`
    });
  }
};

// ---------------------------------------------------------------------
//  Stage environments
// ---------------------------------------------------------------------
const World = {
  kits: [], skyGroup: null, followers: [], anim: [], built: 0, st: null, mats: [], geos: [],
  own(mesh) { this.geos.push(mesh.geometry); return mesh; },
  setup(st) {
    const sc = R3.scene;
    this.clear();
    this.st = st; this.built = -1;
    // sky: baked cube + stars + celestial objects (camera-attached)
    if (st._skyRT) { sc.background = st._skyRT.texture; } else { st._skyRT = Bake.sky(st.sky); sc.background = st._skyRT.texture; }
    if (!st._env) { const pm = new THREE.PMREMGenerator(R3.renderer); st._env = pm.fromCubemap(st._skyRT.texture).texture; pm.dispose(); }
    sc.environment = st._env;
    sc.fog = new THREE.Fog(0, st.fog[1], st.fog[2]); sc.fog.color = lin(st.fog[0]);
    this.hemi = new THREE.HemisphereLight(lin(st.light.sky), lin(st.light.ground), st.light.hemiI); sc.add(this.hemi);
    this.sun = new THREE.DirectionalLight(lin(st.light.sun), st.light.sunI); this.sun.position.fromArray(st.light.dir).multiplyScalar(100); sc.add(this.sun); sc.add(this.sun.target);
    this.rim = new THREE.DirectionalLight(lin(st.light.rim || '#6a7aff'), st.light.rimI || 0.6); this.rim.position.set(-st.light.dir[0], 0.3, -st.light.dir[2]).multiplyScalar(100); sc.add(this.rim); sc.add(this.rim.target);
    this.skyGroup = new THREE.Group(); this.skyGroup.renderOrder = -10; sc.add(this.skyGroup);
    this.cols = new Kit(null, null, 300, { solid: true, name: 'struct' }); this.kits.push(this.cols);
    this.stars(st.stars === undefined ? 1 : st.stars);
    st.env.setup.call(st.env, this, st);
  },
  clear() {
    const sc = R3.scene;
    for (const o of [...sc.children]) if (!o.userData.keep) sc.remove(o);
    const shared = new Set(Object.values(GEO));
    for (const k of this.kits) if (k.mesh) { if (!shared.has(k.mesh.geometry)) k.mesh.geometry.dispose(); k.mesh.dispose(); }
    for (const m of this.mats) { m.dispose(); }
    for (const g of this.geos) g.dispose();
    this.kits = []; this.followers = []; this.anim = []; this.mats = []; this.geos = [];
  },
  kit(geo, mat, cap, o) { const k = new Kit(geo, mat, cap, o); this.kits.push(k); R3.scene.add(k.mesh); return k; },
  col(s, x, y, hs, hx, hy) { this.cols.place(s, null, [s, x, y, hs, hx, hy]); },
  stars(amt) {
    if (!amt) return;
    const n = DEV.mobile ? 2200 : 4200, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), r = new RNG(99), c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const u = r.r(-1, 1), a = r.r(0, TAU), q = Math.sqrt(1 - u * u), R = 2600;
      pos.set([Math.cos(a) * q * R, u * R, Math.sin(a) * q * R], i * 3);
      c.setHSL(r.pick([0.6, 0.08, 0.12, 0.58, 0]), r.r(0.2, 0.7), r.r(0.6, 0.95)).multiplyScalar(r.r(0.4, 1.3) * amt);
      col.set([c.r, c.g, c.b], i * 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.PointsMaterial({ size: DEV.mobile ? 2.2 : 2.6, sizeAttenuation: false, vertexColors: true, map: TX.glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false });
    const p = this.own(new THREE.Points(g, m)); p.renderOrder = -9; this.skyGroup.add(p); this.mats.push(m);
  },
  // spawn scenery chunks up to `ahead` units past s
  stream(s) {
    const st = this.st, CH = 100, want = Math.floor((s + st.view) / CH);
    while (this.built < want) { this.built++; const k = this.built; if (k < 0) continue; st.env.chunk.call(st.env, this, k, new RNG(hash3(st.seed, k, 77)), k * CH); }
    for (const k of this.kits) k.flush();
  },
  rewind(s) { // after a checkpoint restart: rebuild scenery from s
    for (const k of this.kits) k.clear();
    for (const a of this.anim) if (a.obj && a.obj.parent && a.s !== undefined) a.obj.parent.remove(a.obj);
    this.anim = this.anim.filter(a => a.s === undefined);
    this.built = Math.floor((s - 120) / 100) - 1;
    this.stream(s);
  },
  update(dt, cam) {
    if (this.skyGroup) this.skyGroup.position.copy(cam.position);
    for (const f of this.followers) f(cam, dt);
    const pulse = G.pulse || 0;
    for (const m of this.mats) if (m.uniforms) { if (m.uniforms.time) m.uniforms.time.value = G.time; if (m.uniforms.pulse) m.uniforms.pulse.value = pulse; }
    for (let i = this.anim.length - 1; i >= 0; i--) {
      const a = this.anim[i];
      if (a.s !== undefined && a.s < P.s - 200) { if (a.obj.parent) a.obj.parent.remove(a.obj); this.anim.splice(i, 1); continue; }
      a.fn(a, dt);
    }
  },
  // place a single (non-instanced) object at rail coords, oriented with the rail
  put(obj, s, x, y, anim) {
    const f = Rail.frame(s, _RF); obj.position.copy(f.p).addScaledVector(f.R, x).addScaledVector(f.U, y);
    _x.crossVectors(f.U, f.F); _m1.makeBasis(_x, f.U, f.F); obj.quaternion.setFromRotationMatrix(_m1);
    R3.scene.add(obj);
    if (anim) this.anim.push(Object.assign({ obj, s }, typeof anim === 'function' ? { fn: anim } : anim));
    return obj;
  },
  // matrix for an instance at rail coords
  M(s, x, y, rotY, sx, sy, sz, rotX, rotZ) {
    const f = Rail.frame(s, _RF);
    _v1.copy(f.p).addScaledVector(f.R, x).addScaledVector(f.U, y);
    _x.crossVectors(f.U, f.F); _m1.makeBasis(_x, f.U, f.F); _q1.setFromRotationMatrix(_m1);
    if (rotY || rotX || rotZ) { _e.set(rotX || 0, rotY || 0, rotZ || 0); _q.setFromEuler(_e); _q1.multiply(_q); }
    return new THREE.Matrix4().compose(_v1, _q1, _sc.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz));
  },
  // test the player against solid scenery (rail space). returns kit hit info
  collide(s, x, y, r) {
    for (const k of this.kits) {
      if (!k.solid) continue;
      const c = k.c;
      for (let i = 0; i < k.cap; i++) {
        const hs = c[i * 6 + 3]; if (!hs) continue;
        const ds = Math.abs(c[i * 6] - s); if (ds > hs + r) continue;
        const dx = Math.abs(c[i * 6 + 1] - x), dy = Math.abs(c[i * 6 + 2] - y), hx = c[i * 6 + 4], hy = c[i * 6 + 5];
        if (hx < 0) { // sphere (hx = -radius)
          const R = -hx + r; if (ds * ds + dx * dx + dy * dy < R * R) return { k, i, dx: x - c[i * 6 + 1], dy: y - c[i * 6 + 2] };
        } else if (dx < hx + r && dy < hy + r) return { k, i, dx: x - c[i * 6 + 1], dy: y - c[i * 6 + 2], box: true };
      }
    }
    return null;
  },
  // world-space sphere test for shootable scenery (asteroids)
  shootTest(p, r) {
    for (const k of this.kits) {
      if (!k.shoot) continue;
      const w = k.wp;
      for (let i = 0; i < k.cap; i++) {
        if (k.hp[i] <= 0) continue;
        const R = w[i * 4 + 3] + r, dx = p.x - w[i * 4], dy = p.y - w[i * 4 + 1], dz = p.z - w[i * 4 + 2];
        if (dx * dx + dy * dy + dz * dz < R * R) return { k, i };
      }
    }
    return null;
  }
};

// helpers for chunk builders
const W = {
  rock(k, s, x, y, r, rng, solid, hp) {
    const m = World.M(s, x, y, rng.r(0, TAU), r, r * rng.r(0.75, 1.1), r * rng.r(0.8, 1.2), rng.r(0, TAU));
    const wp = _v2.setFromMatrixPosition(m);
    return k.place(s, m, solid ? [s, x, y, r * 0.85, -r * 0.85, 0] : null, null, hp || 0, [wp.x, wp.y, wp.z, r * 0.9]);
  },
  calm(s0) { return !!(G.stage && s0 > G.stage.len - 260); },
  around(rng, minR, maxR, yScale) { const a = rng.r(0, TAU), d = rng.r(minR, maxR); return [Math.cos(a) * d, Math.sin(a) * d * (yScale || 1)]; }
};

// ---------------------------------------------------------------------
//  The five environments
// ---------------------------------------------------------------------
const ENVS = {
  // ------------------------------------------------ 1: asteroid belt over a ringed gas giant
  belt: {
    setup(w, st) {
      this.rocks = [0, 1, 2].map(i => w.kit(rockGeo(i * 3.7 + 1, i === 2 ? 2 : 1, { col: ['#8a7f74', '#7a6e66', '#9a8a7a'][i], col2: '#3a332e' }), MAT.rock, 110, { solid: true, shoot: true, name: 'rock' }));
      this.big = w.kit(rockGeo(11.3, 3, { col: '#86786c', col2: '#3a322c', rough: 0.45 }), MAT.rock, 40, { solid: true, name: 'big' });
      this.ore = w.kit(rockGeo(5.1, 1, { col: '#d4b45a', col2: '#5a4a2a' }), MAT.rock, 60, { solid: true, shoot: true, name: 'ore' });
      this.rig = w.kit(Models.m_girder().geometry, MAT.std, 8, { solid: true, name: 'rig' });
      // gas giant + rings at infinity
      const gt = (this.gasRT || (this.gasRT = Bake.gasGiant(['#d9a066', '#8a4a32', '#f2d2a2', '#b8553a'], 3.1))).texture;
      const planet = w.own(new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.MeshStandardMaterial({ map: gt, roughness: 0.9, metalness: 0, fog: false })));
      planet.scale.setScalar(1300); planet.position.set(-1500, -700, -3300); planet.rotation.set(0.35, 0.4, 0.18); planet.renderOrder = -8;
      w.mats.push(planet.material);
      const rc = TX.canvas(1024, 4, (g, W2) => { const r = new RNG(4); for (let x = 0; x < W2; x++) { const t = x / W2, a = (0.25 + 0.75 * Math.abs(Noise.fbm(t * 9, 1, 2, 3))) * (t < 0.05 ? t / 0.05 : 1) * (t > 0.95 ? (1 - t) / 0.05 : 1) * (Math.abs(t - 0.55) < 0.03 ? 0.15 : 1); g.fillStyle = `rgba(${200 + r.i(0, 40)},${170 + r.i(0, 40)},${130 + r.i(0, 30)},${a})`; g.fillRect(x, 0, 1, 4); } });
      const rt = this.ringTex || (this.ringTex = TX.tex(rc)); const rg = new THREE.RingGeometry(1.35, 2.3, 128, 1), uv = rg.attributes.uv, pp = rg.attributes.position;
      for (let i = 0; i < uv.count; i++) { const r = Math.hypot(pp.getX(i), pp.getY(i)); uv.setXY(i, (r - 1.35) / 0.95, 0.5); }
      const ring = w.own(new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ map: rt, transparent: true, side: THREE.DoubleSide, fog: false, depthWrite: false, opacity: 0.85 })));
      ring.scale.setScalar(1300); ring.position.copy(planet.position); ring.rotation.set(-1.25, 0.3, 0.2); ring.renderOrder = -7;
      w.mats.push(ring.material);
      w.skyGroup.add(planet, ring);
      // distant sun flare
      const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.flare, color: '#ffe6c0', blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }));
      sun.scale.setScalar(900); sun.position.set(1800, 900, -2100); w.skyGroup.add(sun);
      // dust motes near the ship
      w.followers.push(Dust.make('#c8b8ff', 0.5));
    },
    chunk(w, k, r, s0) {
      if (k < 2) return;
      const calm = W.calm(s0);
      for (let i = 0; i < (calm ? 5 : 9); i++) { const s = s0 + r.r(0, 100), [x, y] = W.around(r, calm ? 70 : 34, 260, 0.6); W.rock(this.rocks[i % 3], s, x, y, r.r(2, 9), r, Math.abs(x) < 60 && Math.abs(y) < 45, 30); }
      if (calm) return;
      if (r.p(0.45)) { const s = s0 + r.r(0, 100), x = r.r(-17, 17), y = r.r(-10, 10); W.rock(this.rocks[r.i(0, 2)], s, x, y, r.r(2.6, 5), r, true, 30); }
      if (r.p(0.12)) { const s = s0 + r.r(0, 100); W.rock(this.ore, s, r.r(-14, 14), r.r(-8, 8), 2.4, r, true, 40); }
      if (k % 3 === 0) { const s = s0 + 50, side = r.p(0.5) ? 1 : -1, x = side * r.r(70, 170), y = r.r(-60, 40), R = r.r(28, 55); this.big.place(s, World.M(s, x, y, r.r(0, TAU), R, R * 0.8, R), [s, x, y, R * 0.85, -R * 0.85, 0]); }
      if (k > 8 && k % 22 === 11) { const s = s0 + 40; this.rig.place(s, World.M(s, 0, 0, 0, 1), [s, 0, 30, 3.5, 28, 1.6]); w.col(s, 0, -30, 3.5, 28, 1.6); for (const sx of [-1, 1]) w.col(s, sx * 26, 0, 3.5, 1.2, 30); if (Game.spawnRigTurrets) Game.spawnRigTurrets(s); }
    }
  },
  // ------------------------------------------------ 2: sunset ocean with sea stacks and arches
  lagoon: {
    setup(w, st) {
      const wm = SHADERS.water({ deep: '#062a4a', shallow: '#167a94', sky: '#ff9a6a', sunDir: [0, 0.12, -1], sunCol: '#ffcf8a' });
      w.mats.push(wm);
      const seg = DEV.mobile ? 110 : 170, water = w.own(new THREE.Mesh(new THREE.PlaneGeometry(4400, 4400, seg, seg), wm));
      water.rotation.x = -PI / 2; water.frustumCulled = false; R3.scene.add(water);
      const cell = 4400 / seg;
      w.followers.push(cam => { water.position.set(Math.round(cam.position.x / cell) * cell, 0, Math.round(cam.position.z / cell) * cell); });
      this.stacks = [0, 1, 2].map(i => w.kit(stackGeo(i * 2.3 + 0.4, { col: '#9a8270', col2: '#3e3530', top: '#4f8a3a' }), MAT.rock, 60, { solid: true, name: 'stack' }));
      this.arch = w.kit(archGeo(1.7), MAT.rock, 12, { solid: true, name: 'arch' });
      this.isle = w.kit(stackGeo(9.1, { col: '#5a6a4a', col2: '#3a4030', top: '#3f7a32' }), MAT.rock, 24, { name: 'isle' });
      this.buoy = w.kit((() => { const mb = new MB(); mb.add(GEO.cyl8, K.paint, '#e8e2d0', [0, 1.5, 0], 0, [0.6, 3, 0.6]); mb.add(GEO.cyl8, K.paint, '#ff4b3e', [0, 2, 0], 0, [0.65, 0.8, 0.65]); mb.add(GEO.sphLo, K.glow, '#ffd23f', [0, 3.3, 0], 0, 0.35); return mb.geo(false); })(), MAT.std, 60, {});
      // gulls of light: distant sun reflection sprite on the horizon
      const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.flare, color: '#ffb070', blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }));
      sun.scale.setScalar(1300); sun.position.set(0, 300, -2500); w.skyGroup.add(sun);
      w.followers.push(Dust.make('#ffd8b0', 0.35));
    },
    chunk(w, k, r, s0) {
      if (k < 1) return;
      const A = Rail.frame(s0, _RF).p.y;
      for (let i = 0; i < 4; i++) {
        const s = s0 + r.r(0, 100), side = r.p(0.5) ? 1 : -1, x = side * r.r(40, 360), h = r.r(30, 110), rad = r.r(6, 18);
        this.stacks[i % 3].place(s, World.M(s, x, -A - 4, r.r(0, TAU), rad, h, rad), [s, x, -A + h / 2, rad * 0.85, rad * 0.85, h / 2]);
      }
      if (k > 3 && !W.calm(s0) && r.p(0.3)) { const s = s0 + r.r(0, 100), x = r.r(-18, 18), h = r.r(28, 50), rad = r.r(3, 5); this.stacks[r.i(0, 2)].place(s, World.M(s, x, -A - 4, r.r(0, TAU), rad, h, rad), [s, x, -A + h / 2, rad * 0.8, rad * 0.8, h / 2]); }
      if (k % 9 === 4 && !W.calm(s0)) { const s = s0 + 50, R = 36; this.arch.place(s, World.M(s, 0, -A - 3, 0, R, R * 1.05, R), [s, 0, -A + R * 0.95, 6, 40, 7]); for (const sx of [-1, 1]) w.col(s, sx * 34, -A + 14, 6, 6, 18); if (Game.spawnRingAt) Game.spawnRingAt(s, 0, -7, 'silver'); }
      if (k % 2 === 0) { const s = s0 + r.r(0, 100), side = r.p(0.5) ? 1 : -1, x = side * r.r(500, 1100), h = r.r(60, 160), rad = r.r(80, 200); this.isle.place(s, World.M(s, x, -A - 10, r.r(0, TAU), rad, h, rad)); }
      if (r.p(0.5)) { const s = s0 + r.r(0, 100); this.buoy.place(s, World.M(s, r.r(-60, 60), -A - 0.5, 0, 1)); }
    }
  },
  // ------------------------------------------------ 3: nebula fleet battle
  nebula: {
    setup(w, st) {
      this.deb = [0, 1].map(i => w.kit(rockGeo(i * 5 + 2, 1, { col: '#6a6e7c', col2: '#2a2c34', sx: 1.4, sy: 0.5 }), MAT.rock, 90, { solid: true, shoot: true, name: 'debris' }));
      this.cruiser = w.kit(Models.m_cruiser().geometry, MAT.std, 12, { solid: true, name: 'cruiser' });
      const neb = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.flare, color: '#ff8ad8', blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, opacity: 0.8 }));
      neb.scale.setScalar(1500); neb.position.set(-1200, 500, -2400); w.skyGroup.add(neb);
      w.followers.push(Dust.make('#ff9ae0', 0.6));
    },
    chunk(w, k, r, s0) {
      if (k < 2) return;
      const calm = W.calm(s0);
      for (let i = 0; i < (calm ? 4 : 7); i++) { const s = s0 + r.r(0, 100), [x, y] = W.around(r, calm ? 70 : 30, 230, 0.7); W.rock(this.deb[i % 2], s, x, y, r.r(1.5, 6), r, Math.abs(x) < 60 && Math.abs(y) < 45, 20); }
      if (calm) return;
      if (r.p(0.3)) { const s = s0 + r.r(0, 100); W.rock(this.deb[0], s, r.r(-16, 16), r.r(-9, 9), r.r(2, 4), r, true, 20); }
      if (k % 14 === 6) { const s = s0 + 60, side = k % 28 === 6 ? 1 : -1, x = side * r.r(120, 200), y = r.r(-90, 60); this.cruiser.place(s, World.M(s, x, y, r.r(-0.3, 0.3) + (side > 0 ? 0.1 : -0.1), 1), [s, x, y, 92, 14, 10]); }
      // hull run: a cruiser right under the rail
      if (k % 30 === 18) { const s = s0 + 90; this.cruiser.place(s, World.M(s, 0, -30, 0, 1.15), [s, 0, -30, 104, 16, 8]); }
    }
  },
  // ------------------------------------------------ 4: neon city boulevard at night
  city: {
    setup(w, st) {
      const bm = SHADERS.building(); bm.uniforms.win.value = TX.windows; w.mats.push(bm);
      const bg = new THREE.BoxGeometry(1, 1, 1); bg.translate(0, 0.5, 0);
      this.bld = w.kit(bg, bm, 300, { solid: true, color: true, name: 'building' });
      this.light = w.kit(Models.m_streetlight().geometry, MAT.std, 60, {});
      this.signs = TX.neonSigns.map(t => { const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, side: THREE.DoubleSide, depthWrite: false }); w.mats.push(m); return w.kit(GEO.plane, m, 10, {}); });
      this.bridge = w.kit((() => { const mb = new MB(); mb.add(GEO.box, K.dark, '#2a2a34', [0, 0, 0], 0, [140, 4, 8]); mb.add(GEO.box, K.glow, '#ff5fa2', [0, -2.1, -4.05], 0, [138, 0.4, 0.1]); mb.add(GEO.box, K.glow, '#3ec6ff', [0, 2.1, -4.05], 0, [138, 0.3, 0.1]); return mb.geo(false); })(), MAT.std, 14, { solid: true, name: 'bridge' });
      const gm = SHADERS.ground({ base: '#07060c', line: '#3a2a6a', grid: 46 }); w.mats.push(gm);
      const ground = w.own(new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), gm)); ground.rotation.x = -PI / 2; ground.frustumCulled = false; R3.scene.add(ground);
      w.followers.push(cam => { ground.position.set(cam.position.x, -0.1, cam.position.z); });
      // road ribbon along the whole rail
      const n = Math.floor(Rail.len / 8), pos = [], uv = [], idx = [];
      for (let i = 0; i <= n; i++) { const f = Rail.frame(i * 8, _RF); for (const sx of [-1, 1]) { pos.push(f.p.x + f.R.x * 38 * sx, 0.25, f.p.z + f.R.z * 38 * sx); uv.push(sx > 0 ? 1 : 0, i * 8 / 40); } if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
      const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); rg.setIndex(idx); rg.computeVertexNormals();
      const rtex = this.roadTex || (this.roadTex = TX.make(256, 256, (g) => { g.fillStyle = '#101016'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.03})`; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); } g.fillStyle = '#ffd23f'; g.fillRect(124, 0, 3, 256); g.fillRect(130, 0, 3, 256); g.fillStyle = '#e8e8f0'; for (const x of [60, 192]) g.fillRect(x, 0, 3, 120); g.fillStyle = '#ff5fa2'; g.fillRect(0, 0, 6, 256); g.fillRect(250, 0, 6, 256); }, { repeat: [1, 1] }));
      rtex.wrapT = THREE.RepeatWrapping;
      const rmat = new THREE.MeshStandardMaterial({ map: rtex, roughness: 0.35, metalness: 0.3, emissive: '#ffffff', emissiveMap: rtex, emissiveIntensity: 0.35 }); w.mats.push(rmat);
      const road = w.own(new THREE.Mesh(rg, rmat)); road.frustumCulled = false; R3.scene.add(road);
      // the moon
      const mt = (this.moonRT || (this.moonRT = Bake.rocky(['#cfcac0', '#8a857c', '#e8e2d6'], 4.4))).texture;
      const moon = w.own(new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.MeshBasicMaterial({ map: mt, fog: false, toneMapped: false })));
      moon.scale.setScalar(220); moon.position.set(900, 1100, -2300); w.skyGroup.add(moon); w.mats.push(moon.material);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.glow, color: '#9ab0ff', blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, opacity: 0.6 }));
      halo.scale.setScalar(1300); halo.position.copy(moon.position); w.skyGroup.add(halo);
      w.followers.push(Dust.make('#ffb0e0', 0.3));
    },
    chunk(w, k, r, s0) {
      if (k < 0) return;
      const A = Rail.frame(s0, _RF).p.y, neon = ['#ff5fa2', '#3ec6ff', '#ffd23f', '#2ee6a6', '#b07bff', '#ff4b3e'];
      for (const side of [-1, 1]) {
        let s = s0;
        while (s < s0 + 100) {
          const wdt = r.r(16, 34), dep = r.r(16, 30), h = r.p(0.15) ? r.r(140, 260) : r.r(40, 130), x = side * (44 + wdt / 2 + r.r(0, 10));
          const sc = s + dep / 2, c = lin(r.pick(neon));
          this.bld.place(sc, World.M(sc, x, -A, 0, wdt, h, dep), [sc, x, -A + h / 2, dep / 2, wdt / 2, h / 2], c);
          if (r.p(0.35)) { const back = side * (x * side + wdt / 2 + r.r(25, 60) + 18); const h2 = r.r(80, 220); this.bld.place(sc, World.M(sc, back, -A, 0, r.r(20, 40), h2, r.r(20, 36)), null, lin(r.pick(neon))); }
          if (r.p(0.3) && h > 50) { const sg = r.pick(this.signs), y = -A + r.r(18, Math.min(h - 10, 60)); sg.place(sc, World.M(sc, x - side * (wdt / 2 + 0.6), y, side * PI / 2, 15, 4.7, 1)); }
          s += dep + r.r(4, 14);
        }
      }
      for (let i = 0; i < 3; i++) { const s = s0 + i * 33 + 10, side = i % 2 ? 1 : -1; this.light.place(s, World.M(s, side * 40, -A, side > 0 ? PI : 0, 1)); }
      if (k > 4 && k % 11 === 5 && !W.calm(s0)) { const s = s0 + 50, y = r.pick([-14, 2, 12]); this.bridge.place(s, World.M(s, 0, y, 0, 1), [s, 0, y, 4, 70, 2]); }
      if (k > 3 && k % 6 === 3 && Game.spawnTraffic && !W.calm(s0)) Game.spawnTraffic(s0 + r.r(0, 100), r);
    }
  },
  // ------------------------------------------------ 5: the Mute's fortress trench
  fortress: {
    setup(w, st) {
      this.wall = w.kit(Models.m_wall().geometry, MAT.std, 80, { solid: true, name: 'wall' });
      this.floor = w.kit(GEO.box, MAT.dark, 44, { color: true });
      this.gate = w.kit(Models.m_gate().geometry, MAT.std, 10, { solid: true, name: 'gate' });
      this.pipes = w.kit(GEO.cyl, MAT.metal, 50, { solid: true, color: true, name: 'pipe' });
      this.doorGeo = Models.m_door().geometry;
      const star = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.flare, color: '#ff6a5a', blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }));
      star.scale.setScalar(1000); star.position.set(1400, 700, -2600); w.skyGroup.add(star);
      w.followers.push(Dust.make('#ff9a8a', 0.4));
    },
    chunk(w, k, r, s0) {
      const fin = G.stage && s0 > G.stage.len - 520;
      if (fin) return;
      for (let i = 0; i < 2; i++) {
        const s = s0 + 25 + i * 50;
        for (const sx of [-1, 1]) this.wall.place(s, World.M(s, sx * 46, 0, sx > 0 ? PI : 0, 1), [s, sx * 46, 0, 30, 4, 35]);
        this.floor.place(s, World.M(s, 0, -34, 0, 100, 4, 50), [s, 0, -34, 25, 50, 2], lin(i % 2 ? '#2a2c34' : '#24262e'));
      }
      if (k > 3 && r.p(0.45)) { const s = s0 + r.r(10, 90), y = r.r(-16, 14); this.pipes.place(s, World.M(s, 0, y, 0, 2.4, 90, 2.4, 0, PI / 2), [s, 0, y, 2.2, 45, 2.2], lin('#b8bcc8')); }
      if (k > 3 && r.p(0.25)) { const s = s0 + r.r(10, 90), x = r.r(-20, 20); this.pipes.place(s, World.M(s, x, 0, 0, 2.4, 70, 2.4), [s, x, 0, 2.2, 2.2, 35], lin('#c8ccd6')); }
      if (k > 6 && k % 12 === 6 && Game.spawnGate) { const s = s0 + 50; this.gate.place(s, World.M(s, 0, 0, 0, 1), [s, 0, 25, 3, 40, 4]); w.col(s, 0, -25, 3, 40, 4); Game.spawnGate(s, this.doorGeo); }
    }
  }
};

// ---------------------------------------------------------------------
//  Speed dust: points near the camera that streak past for a sense of speed
// ---------------------------------------------------------------------
const Dust = {
  make(col, op) {
    const n = DEV.mobile ? 260 : 420, pos = new Float32Array(n * 3), r = new RNG(3);
    for (let i = 0; i < n; i++) pos.set([r.r(-90, 90), r.r(-60, 60), r.r(-200, 20)], i * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ color: col, size: 0.6, map: TX.glow, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const pts = World.own(new THREE.Points(g, m)); pts.frustumCulled = false; R3.scene.add(pts); World.mats.push(m);
    const last = new THREE.Vector3(), d = new THREE.Vector3(), inv = new THREE.Matrix4(), m3 = new THREE.Matrix3();
    let init = false;
    return (cam) => {
      if (!init) { last.copy(cam.position); init = true; }
      d.subVectors(cam.position, last); last.copy(cam.position);
      // move points opposite the camera's motion, in camera space, and wrap
      inv.copy(cam.matrixWorld).invert(); const dl = d.applyMatrix3(m3.setFromMatrix4(inv));
      const a = g.attributes.position.array;
      for (let i = 0; i < n; i++) {
        let x = a[i * 3] - dl.x, y = a[i * 3 + 1] - dl.y, z = a[i * 3 + 2] - dl.z;
        if (z > 20) z -= 220; else if (z < -200) z += 220;
        if (x > 90) x -= 180; else if (x < -90) x += 180;
        if (y > 60) y -= 120; else if (y < -60) y += 120;
        a[i * 3] = x; a[i * 3 + 1] = y; a[i * 3 + 2] = z;
      }
      g.attributes.position.needsUpdate = true;
      pts.position.copy(cam.position); pts.quaternion.copy(cam.quaternion);
    };
  }
};
