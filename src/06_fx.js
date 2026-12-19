// =====================================================================
//  FX — particles, flashes, shockwaves, debris; projectiles
// =====================================================================
function pointsMat(blend) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: TX.glow }, scale: { value: 600 } },
    vertexShader: 'attribute float size;attribute vec4 rgba;varying vec4 vC;uniform float scale;void main(){vC=rgba;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=clamp(size*scale/-mv.z,0.0,220.0);gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'uniform sampler2D map;varying vec4 vC;void main(){vec4 t=texture2D(map,gl_PointCoord);gl_FragColor=vec4(vC.rgb*t.rgb,vC.a*t.a);}',
    transparent: true, depthWrite: false, blending: blend
  });
}
class PointPool {
  constructor(cap, blend, tex) {
    this.cap = cap; this.n = 0;
    this.pos = new Float32Array(cap * 3); this.vel = new Float32Array(cap * 3); this.col = new Float32Array(cap * 4); this.size = new Float32Array(cap);
    this.life = new Float32Array(cap); this.max = new Float32Array(cap); this.s0 = new Float32Array(cap); this.s1 = new Float32Array(cap); this.a0 = new Float32Array(cap); this.drag = new Float32Array(cap); this.grav = new Float32Array(cap); this.rgb = new Float32Array(cap * 3);
    const g = this.geo = new THREE.BufferGeometry();
    this.aPos = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage);
    this.aCol = new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage);
    this.aSize = new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.aPos); g.setAttribute('rgba', this.aCol); g.setAttribute('size', this.aSize);
    g.setDrawRange(0, 0);
    this.mat = pointsMat(blend); if (tex) this.mat.uniforms.map.value = tex;
    this.obj = new THREE.Points(g, this.mat); this.obj.frustumCulled = false; this.obj.userData.keep = true; this.obj.renderOrder = 5;
  }
  add(x, y, z, vx, vy, vz, life, s0, s1, c, a, drag, grav) {
    if (this.n >= this.cap) return -1;
    const i = this.n++;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    this.vel[i * 3] = vx; this.vel[i * 3 + 1] = vy; this.vel[i * 3 + 2] = vz;
    this.life[i] = life; this.max[i] = life; this.s0[i] = s0; this.s1[i] = s1; this.a0[i] = a === undefined ? 1 : a; this.drag[i] = drag || 0; this.grav[i] = grav || 0;
    this.rgb[i * 3] = c.r; this.rgb[i * 3 + 1] = c.g; this.rgb[i * 3 + 2] = c.b;
    return i;
  }
  update(dt) {
    let i = 0;
    while (i < this.n) {
      this.life[i] -= dt;
      if (this.life[i] <= 0) { this.copy(--this.n, i); continue; }
      const k = Math.exp(-this.drag[i] * dt);
      this.vel[i * 3] *= k; this.vel[i * 3 + 1] = this.vel[i * 3 + 1] * k - this.grav[i] * dt; this.vel[i * 3 + 2] *= k;
      this.pos[i * 3] += this.vel[i * 3] * dt; this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt; this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      const t = 1 - this.life[i] / this.max[i];
      this.size[i] = this.s0[i] + (this.s1[i] - this.s0[i]) * t;
      const a = this.a0[i] * (t < 0.1 ? t / 0.1 : 1 - (t - 0.1) / 0.9);
      this.col[i * 4] = this.rgb[i * 3]; this.col[i * 4 + 1] = this.rgb[i * 3 + 1]; this.col[i * 4 + 2] = this.rgb[i * 3 + 2]; this.col[i * 4 + 3] = a;
      i++;
    }
    this.geo.setDrawRange(0, this.n);
    if (this.n) { this.aPos.needsUpdate = true; this.aCol.needsUpdate = true; this.aSize.needsUpdate = true; }
  }
  copy(from, to) {
    if (from === to) return;
    for (const [a, n] of [[this.pos, 3], [this.vel, 3], [this.rgb, 3], [this.col, 4]]) for (let k = 0; k < n; k++) a[to * n + k] = a[from * n + k];
    for (const a of [this.life, this.max, this.s0, this.s1, this.a0, this.drag, this.grav, this.size]) a[to] = a[from];
  }
  clear() { this.n = 0; this.geo.setDrawRange(0, 0); }
}

const _c = new THREE.Color(), _cv = new THREE.Vector3(), _cv2 = new THREE.Vector3();
const COL = {};
const FX = {
  init(scene) {
    this.add = new PointPool(DEV.mobile ? 2200 : 4000, THREE.AdditiveBlending);
    this.smoke = new PointPool(DEV.mobile ? 500 : 900, THREE.NormalBlending, TX.smoke);
    scene.add(this.add.obj, this.smoke.obj);
    // pooled flash sprites and shockwave rings
    this.flashes = []; this.rings = [];
    for (let i = 0; i < 24; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.flare, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false, fog: false }));
      s.visible = false; s.userData.keep = true; s.renderOrder = 6; scene.add(s); this.flashes.push({ o: s, t: 0, d: 1, s0: 1, s1: 1 });
      const r = new THREE.Mesh(GEO.plane, new THREE.MeshBasicMaterial({ map: TX.ring, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false, side: THREE.DoubleSide, fog: false }));
      r.visible = false; r.userData.keep = true; r.renderOrder = 6; scene.add(r); this.rings.push({ o: r, t: 0, d: 1, s0: 1, s1: 1, face: false });
    }
    // debris chunks
    this.deb = new THREE.InstancedMesh(rockGeo(4.2, 0, { col: '#7a7a84', col2: '#2a2a30', rough: 0.5 }), MAT.rock, 160);
    this.deb.frustumCulled = false; this.deb.userData.keep = true; this.deb.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < 160; i++) this.deb.setMatrixAt(i, ZERO_M);
    scene.add(this.deb); this.debs = []; this.debHead = 0;
    for (const [k, h] of Object.entries({ white: '#ffffff', yel: '#ffd23f', red: '#ff4b3e', pink: '#ff5fa2', mint: '#2ee6a6', cyan: '#3ec6ff', orange: '#ff8a3c', ered: '#ff2a4a', gold: '#ffcd3c', smoke: '#2a2830', violet: '#b07bff', green: '#7dff9a', blue: '#6a8aff' })) COL[k] = lin(h);
  },
  burst(p, n, c, spd, life, size, o = {}) {
    for (let i = 0; i < n; i++) {
      const u = rnd(-1, 1), a = rnd(TAU), q = Math.sqrt(1 - u * u), v = spd * rnd(0.3, 1);
      this.add.add(p.x, p.y, p.z, Math.cos(a) * q * v + (o.vx || 0), u * v + (o.vy || 0), Math.sin(a) * q * v + (o.vz || 0), life * rnd(0.6, 1.2), size * rnd(0.7, 1.3), o.s1 === undefined ? size * 0.1 : o.s1, c, o.a === undefined ? 1 : o.a, o.drag === undefined ? 2.2 : o.drag, o.grav || 0);
    }
  },
  flash(p, size, c, d) {
    const f = this.flashes.find(x => !x.o.visible) || this.flashes[0];
    f.o.position.copy(p); f.o.material.color.copy(c); f.t = 0; f.d = d || 0.35; f.s0 = size * 0.4; f.s1 = size; f.o.visible = true; f.o.scale.setScalar(f.s0);
  },
  ring(p, size, c, d, normal) {
    const r = this.rings.find(x => !x.o.visible) || this.rings[0];
    r.o.position.copy(p); r.o.material.color.copy(c); r.t = 0; r.d = d || 0.5; r.s0 = size * 0.1; r.s1 = size; r.o.visible = true; r.face = !normal;
    if (normal) r.o.quaternion.setFromUnitVectors(_cv2.set(0, 0, 1), normal);
  },
  smokePuff(p, n, size, life, dark) {
    _c.copy(dark ? COL.smoke : COL.white).multiplyScalar(dark ? 1 : 0.6);
    for (let i = 0; i < n; i++) this.smoke.add(p.x + rnd(-1, 1), p.y + rnd(-1, 1), p.z + rnd(-1, 1), rnd(-4, 4), rnd(-2, 5), rnd(-4, 4), life * rnd(0.7, 1.2), size * rnd(0.5, 0.9), size * rnd(1.4, 2.2), _c, 0.55, 1.2, -1.5);
  },
  debris(p, n, spd, scale, vel) {
    for (let i = 0; i < n; i++) {
      const idx = this.debHead; this.debHead = (this.debHead + 1) % 160;
      const d = this.debs[idx] || (this.debs[idx] = { p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), w: new THREE.Vector3(), s: 1, t: 0 });
      d.p.copy(p); d.v.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(spd * rnd(0.4, 1)); if (vel) d.v.add(vel);
      d.q.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(); d.w.set(rnd(-6, 6), rnd(-6, 6), rnd(-6, 6)); d.s = scale * rnd(0.4, 1.1); d.t = rnd(1.4, 2.4); d.on = true;
    }
  },
  // a full explosion
  boom(p, size, o = {}) {
    const c = o.c || COL.orange;
    this.flash(p, size * 9, c, 0.32 + size * 0.02);
    this.flash(p, size * 4, COL.white, 0.16);
    this.ring(p, size * 7, o.rc || c, 0.45 + size * 0.03);
    this.burst(p, Math.min(90, 14 + size * 9), c, 22 + size * 9, 0.7 + size * 0.05, 1.4 + size * 0.25, { vx: o.vel ? o.vel.x : 0, vy: o.vel ? o.vel.y : 0, vz: o.vel ? o.vel.z : 0 });
    this.burst(p, Math.min(50, 8 + size * 5), COL.yel, 40 + size * 12, 0.45, 0.8, { drag: 3.5, vx: o.vel ? o.vel.x : 0, vy: o.vel ? o.vel.y : 0, vz: o.vel ? o.vel.z : 0 });
    this.smokePuff(p, Math.min(18, 3 + size * 2), 3 + size * 1.4, 1.4 + size * 0.1, true);
    if (o.debris !== false) this.debris(p, Math.min(16, 3 + size * 2), 18 + size * 6, 0.35 + size * 0.12, o.vel);
  },
  update(dt, cam) {
    this.add.update(dt); this.smoke.update(dt);
    const sc = R3.renderer.getPixelRatio() * R3.H * 0.5 / Math.tan(cam.fov * PI / 360);
    this.add.mat.uniforms.scale.value = sc; this.smoke.mat.uniforms.scale.value = sc;
    for (const f of this.flashes) if (f.o.visible) { f.t += dt; const t = f.t / f.d; if (t >= 1) { f.o.visible = false; continue; } f.o.scale.setScalar(f.s0 + (f.s1 - f.s0) * easeOut(Math.min(1, t * 1.6))); f.o.material.opacity = 1 - t * t; }
    for (const r of this.rings) if (r.o.visible) { r.t += dt; const t = r.t / r.d; if (t >= 1) { r.o.visible = false; continue; } r.o.scale.setScalar(r.s0 + (r.s1 - r.s0) * easeOut(t)); r.o.material.opacity = (1 - t) * 0.9; if (r.face) r.o.quaternion.copy(cam.quaternion); }
    let any = false;
    for (let i = 0; i < this.debs.length; i++) {
      const d = this.debs[i]; if (!d || !d.on) continue; any = true;
      d.t -= dt; if (d.t <= 0) { d.on = false; this.deb.setMatrixAt(i, ZERO_M); continue; }
      d.p.addScaledVector(d.v, dt); d.v.multiplyScalar(Math.exp(-0.6 * dt)); if (G.stage && G.stage.surface) d.v.y -= 18 * dt;
      _q1.set(d.w.x * dt * 0.5, d.w.y * dt * 0.5, d.w.z * dt * 0.5, 1).normalize(); d.q.multiply(_q1);
      const s = d.s * Math.min(1, d.t * 2);
      _m1.compose(d.p, d.q, _sc.set(s, s, s)); this.deb.setMatrixAt(i, _m1);
      if (i % 3 === 0 && Q.level > 0) this.add.add(d.p.x, d.p.y, d.p.z, 0, 0, 0, 0.35, 0.9 * s + 0.3, 0.1, COL.orange, 0.7, 0, 0);
    }
    if (any) this.deb.instanceMatrix.needsUpdate = true;
  },
  clear() { this.add.clear(); this.smoke.clear(); for (const f of this.flashes) f.o.visible = false; for (const r of this.rings) r.o.visible = false; for (let i = 0; i < this.debs.length; i++) if (this.debs[i]) { this.debs[i].on = false; this.deb.setMatrixAt(i, ZERO_M); } this.deb.instanceMatrix.needsUpdate = true; }
};

// ---------------------------------------------------------------------
//  Player shots: lasers (instanced bolts) and homing note missiles
// ---------------------------------------------------------------------
const Shots = {
  list: [], cap: 160,
  init(scene) {
    const g = new THREE.CylinderGeometry(0.5, 0.5, 1, 6, 1); g.rotateX(PI / 2);
    this.core = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), this.cap);
    this.halo = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), this.cap);
    for (const m of [this.core, this.halo]) { m.frustumCulled = false; m.userData.keep = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < this.cap; i++) { m.setMatrixAt(i, ZERO_M); m.setColorAt(i, _c.set(1, 1, 1)); } scene.add(m); }
    // missiles: glowing note heads
    this.mis = [];
    for (let i = 0; i < 24; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.flare, color: '#ffd23f', blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); s.visible = false; s.scale.setScalar(4); s.userData.keep = true; scene.add(s); this.mis.push(s); }
  },
  fire(from, dir, o) {
    if (this.list.length >= this.cap) return;
    this.list.push({ p: from.clone(), prev: from.clone(), v: dir.clone().multiplyScalar(o.spd || 420).add(o.inherit || _cv.set(0, 0, 0)), life: o.life || 0.5, dmg: o.dmg, c: o.c || COL.green, len: o.len || 7, w: o.w || 0.32, kind: 'laser', pierce: o.pierce || 0, hitSet: null, reflect: o.reflect });
  },
  missile(from, target, o) {
    const s = this.mis.find(x => !x.visible); if (!s) return {};
    s.visible = true; s.material.color.copy(o.c || COL.yel); s.position.copy(from);
    const v = (o.dir || _cv.set(0, 0, 1)).clone().multiplyScalar(60);
    v.x += rnd(-30, 30); v.y += rnd(10, 30);
    if (o.inherit) v.add(o.inherit);
    const m = { p: from.clone(), prev: from.clone(), v, life: 3, dmg: o.dmg, kind: 'missile', target, spr: s, c: o.c || COL.yel, midi: o.midi, t: 0, inherit: o.inherit ? o.inherit.clone() : null };
    this.list.push(m); return m;
  },
  update(dt) {
    let n = 0;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const b = this.list[i];
      b.prev.copy(b.p); b.life -= dt;
      if (b.kind === 'missile') {
        b.t += dt;
        const tg = b.target;
        if (tg && !tg.dead) {
          _cv.subVectors(tg.pos, b.p); const d = _cv.length(); _cv.normalize();
          const base = b.inherit ? b.inherit : _cv2.set(0, 0, 0);
          const want = _cv.multiplyScalar(140 + b.t * 120).add(base);
          b.v.lerp(want, Math.min(1, dt * (3 + b.t * 8)));
          if (d < tg.r + 2.5) { Game.missileHit(b, tg); this.kill(i); continue; }
        } else if (b.t > 0.3) b.target = Enemy.nearest(b.p, 260);
        b.p.addScaledVector(b.v, dt);
        b.spr.position.copy(b.p); b.spr.scale.setScalar(3.2 + Math.sin(b.t * 30) * 0.6);
        FX.add.add(b.p.x, b.p.y, b.p.z, rnd(-2, 2), rnd(-2, 2), rnd(-2, 2), 0.4, 1.6, 0.2, b.c, 0.9, 1, 0);
        if (b.life <= 0) { this.kill(i); continue; }
        continue;
      }
      b.p.addScaledVector(b.v, dt);
      if (b.life <= 0 || Game.shotHits(b)) { this.list.splice(i, 1); continue; }
    }
    // draw lasers
    for (const b of this.list) {
      if (b.kind !== 'laser' || n >= this.cap) continue;
      _cv.copy(b.v).normalize(); _q1.setFromUnitVectors(_cv2.set(0, 0, 1), _cv);
      _cv2.copy(b.p).addScaledVector(_cv, -b.len * 0.5);
      _m1.compose(_cv2, _q1, _sc.set(b.w, b.w, b.len)); this.core.setMatrixAt(n, _m1); this.core.setColorAt(n, _c.copy(b.c).lerp(COL.white, 0.65));
      _m1.compose(_cv2, _q1, _sc.set(b.w * 2.3, b.w * 2.3, b.len * 1.12)); this.halo.setMatrixAt(n, _m1); this.halo.setColorAt(n, b.c);
      n++;
    }
    for (let i = n; i < (this.lastN || 0); i++) { this.core.setMatrixAt(i, ZERO_M); this.halo.setMatrixAt(i, ZERO_M); }
    this.lastN = n;
    for (const m of [this.core, this.halo]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  },
  kill(i) { const b = this.list[i]; if (b.spr) b.spr.visible = false; this.list.splice(i, 1); },
  clear() { for (const b of this.list) if (b.spr) b.spr.visible = false; this.list.length = 0; }
};

// ---------------------------------------------------------------------
//  Enemy bullets: glowing orbs (points) with optional homing
// ---------------------------------------------------------------------
const EShots = {
  list: [], cap: 360,
  init(scene) {
    this.pts = new PointPool(this.cap, THREE.AdditiveBlending, TX.glow);
    this.core = new PointPool(this.cap, THREE.AdditiveBlending, TX.glow);
    scene.add(this.pts.obj, this.core.obj);
  },
  fire(p, v, o = {}) {
    if (this.list.length >= this.cap) return null;
    const b = { p: p.clone(), v: v.clone(), r: o.r || 0.9, dmg: o.dmg || 8, life: o.life || 4, c: o.c || COL.ered, size: o.size || 3.2, home: o.home || 0, t: 0, kind: o.kind || 'orb', spin: rnd(TAU) };
    this.list.push(b); return b;
  },
  // aimed shot from p at the player, moving with the player's frame
  aimed(p, spd, o = {}) {
    if (!P || !P.alive) return null;
    _cv.subVectors(P.pos, p);
    if (o.lead !== false) _cv.addScaledVector(P.latV, Math.min(1.2, _cv.length() / spd) * 0.6);
    _cv.normalize();
    if (o.spread) _cv.applyAxisAngle(P.up, o.spread);
    if (o.spreadY) _cv.applyAxisAngle(P.right, o.spreadY);
    _cv.multiplyScalar(spd).add(P.fwdV);
    return this.fire(p, _cv, o);
  },
  update(dt) {
    this.pts.n = 0; this.core.n = 0;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const b = this.list[i]; b.t += dt; b.life -= dt;
      if (b.home && P && P.alive && b.t < 2.2) {
        _cv.subVectors(P.pos, b.p).normalize().multiplyScalar(b.v.clone().sub(P.fwdV).length()).add(P.fwdV);
        b.v.lerp(_cv, Math.min(1, dt * b.home));
      }
      b.p.addScaledVector(b.v, dt);
      if (b.life <= 0) { this.list.splice(i, 1); continue; }
      if (Game.eshotHits(b)) { this.list.splice(i, 1); continue; }
      // behind the player in rail mode: drop it
      if (G.mode === 'rail' && P && _cv.subVectors(b.p, P.pos).dot(P.railF) < -30) { this.list.splice(i, 1); continue; }
      const pulse = 1 + 0.18 * Math.sin(b.t * 18);
      this.pts.add(b.p.x, b.p.y, b.p.z, 0, 0, 0, 1, b.size * 1.9 * pulse, 0, b.c, 0.85);
      this.core.add(b.p.x, b.p.y, b.p.z, 0, 0, 0, 1, b.size * 0.75, 0, COL.white, 1);
    }
    for (const pp of [this.pts, this.core]) {
      for (let i = 0; i < pp.n; i++) { pp.size[i] = pp.s0[i]; pp.col[i * 4] = pp.rgb[i * 3]; pp.col[i * 4 + 1] = pp.rgb[i * 3 + 1]; pp.col[i * 4 + 2] = pp.rgb[i * 3 + 2]; pp.col[i * 4 + 3] = pp.a0[i]; }
      pp.geo.setDrawRange(0, pp.n); pp.aPos.needsUpdate = true; pp.aCol.needsUpdate = true; pp.aSize.needsUpdate = true;
      pp.mat.uniforms.scale.value = FX.add.mat.uniforms.scale.value;
    }
  },
  clear() { this.list.length = 0; this.pts.clear(); this.core.clear(); }
};
