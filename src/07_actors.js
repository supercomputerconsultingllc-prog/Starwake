// =====================================================================
//  ACTORS — player flight, cameras, enemies, bosses, wingmates, pickups
// =====================================================================
const V3 = () => new THREE.Vector3();
const _F = mkFrame(), _F2 = mkFrame(), _a1 = V3(), _a2 = V3(), _a3 = V3(), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _ea = new THREE.Euler(0, 0, 0, 'YXZ'), _ma = new THREE.Matrix4();
const Y_UP = new THREE.Vector3(0, 1, 0), Z_AX = new THREE.Vector3(0, 0, 1);

// ---------------------------------------------------------------------
//  Player
// ---------------------------------------------------------------------
const Player = {
  create() {
    const d = Save.d, sh = SHIPS[d.ship] || SHIPS.boombox, up = d.up;
    const obj = Models.ship(d.ship, d.paint); obj.userData.keep = false;
    P = {
      kind: d.ship, obj, st: { hp: sh.hp + up.shield * 20, speed: sh.speed, agility: sh.agility, bombs: sh.bombs + up.bombs, boostCap: 1 + up.boost * 0.3, locks: 4 + up.lock * 2 },
      s: 0, x: 0, y: 0, vx: 0, vy: 0, spd: 0, spdMul: 1,
      pos: V3(), prev: V3(), vel: V3(), fwd: V3(), up: V3(), right: V3(), railF: V3(0, 0, -1), frameV: V3(), latV: V3(), fwdV: V3(),
      quat: new THREE.Quaternion(), quatCk: new THREE.Quaternion(), roll: 0, pitch: 0, yaw: 0, spin: 0, spinDir: 1, spinCD: 0, spinPerfect: false,
      hp: 0, maxHp: 0, inv: 0, alive: true, r: 1.5,
      boost: 1, boostLock: false, bmode: 0,
      laser: 1, bombs: 0, wing: [36, 36], wingOut: [false, false],
      aim: { x: 0, y: 0 }, ck: false, ckT: 0, locks: [], volley: [], painting: false, paintT: 0, firing: false, shots: 0,
      hd: 0, pt: 0, turnBack: 0, ringsGold: 0, bonusHp: 0, sway: V3(), swayV: V3()
    };
    P.maxHp = P.st.hp; P.hp = P.maxHp; P.bombs = P.st.bombs; P.laser = 1 + (d.up.laser || 0);
    R3.scene.add(obj);
  },
  win() { return G.stage.win; },
  update(dt) {
    const I = Input;
    P.inv = Math.max(0, P.inv - dt); P.spinCD = Math.max(0, P.spinCD - dt);
    // cockpit toggle (hold or toggle)
    const wantCk = I.aimHeld || Cfg.ckToggle;
    if (wantCk !== P.ck) { P.ck = wantCk; if (P.ck) { P.aim.x = 0; P.aim.y = 0; if (I.dev === 'mouse') I.recenterAim(); UI.hintDone('aim'); } else { P.painting = false; if (P.locks.length) Game.releaseLocks(); } }
    P.ckT = clamp(P.ckT + (P.ck ? dt : -dt) * 4.5, 0, 1);
    // boost / brake meter
    let want = I.boost ? 1 : I.brake ? -1 : 0;
    if (want && (P.boostLock || P.boost <= 0)) want = 0;
    if (want) { P.boost -= dt * 0.4 / P.st.boostCap; if (P.boost <= 0) { P.boost = 0; P.boostLock = true; } }
    else { P.boost = Math.min(1, P.boost + dt * 0.24); if (P.boost > 0.35) P.boostLock = false; }
    if (want !== P.bmode) { if (want === 1) { Sfx.play('whoosh', 0.35, 1.3); FX.ring(P.pos, 9, COL.cyan, 0.35, P.railF); } else if (want === -1) Sfx.play('tapestop', 0.12, 1.6, 0, 0.3); }
    P.bmode = want;
    P.spdMul += ((want === 1 ? 1.85 : want === -1 ? 0.45 : 1) - P.spdMul) * Math.min(1, dt * 3.5);
    if (P.spin > 0) P.spin = Math.max(0, P.spin - dt);
    if (I.spinPressed && P.spinCD <= 0 && P.alive) this.spin(I.spinPressed);
    if (G.mode === 'rail') this.rail(dt); else this.arena(dt);
    // derived vectors
    P.vel.subVectors(P.pos, P.prev).divideScalar(Math.max(dt, 1e-4)); P.prev.copy(P.pos);
    P.latV.subVectors(P.vel, P.frameV);
    P.obj.position.copy(P.pos); P.obj.quaternion.copy(P.quat);
    // engine flames + pod pulse
    const u = P.obj.userData, pk = G.pulse || 0;
    for (const f of u.flames) f.scale.setScalar(f.userData.base * (0.8 + (P.spdMul - 0.45) * 0.9 + Math.random() * 0.15));
    for (const pd of u.pods) pd.scale.set(1 + pk * 0.12, 1 + pk * 0.12, 1 - pk * 0.05);
    P.obj.visible = P.alive && P.ckT < 0.65 && !(P.inv > 0 && Math.floor(G.time * 22) % 2 && P.hp > 0);
    // wingtip vapour in hard turns and while boosting
    if (P.alive && P.obj.visible && Q.level > 0 && (Math.abs(P.roll) > 0.45 || P.spdMul > 1.3)) {
      const span = SHIPS[P.kind].span + 0.3;
      for (const sx of [-1, 1]) { if (P.wingOut[sx > 0 ? 0 : 1]) continue; _a1.set(sx * span, -0.35, -0.6).applyQuaternion(P.quat).add(P.pos); FX.add.add(_a1.x, _a1.y, _a1.z, 0, 0, 0, 0.3, 0.45, 0.1, COL.white, 0.5, 0, 0); }
    }
    Engine.update();
    // scenery collisions (rail mode)
    if (G.mode === 'rail' && P.alive) this.collide();
  },
  rail(dt) {
    const I = Input, w = this.win(), ag = P.st.agility, maxV = 34 * ag, midY = (w.y0 + w.y1) / 2, hy = (w.y1 - w.y0) / 2;
    let tvx, tvy;
    if (P.ck) {
      if (I.steer === 'mouse' && Cfg.mouse) { P.aim.x = I.mx; P.aim.y = I.my; }
      else { P.aim.x = clamp(P.aim.x + I.jx * dt * 1.5 + I.ax * dt * 1.6, -0.95, 0.95); P.aim.y = clamp(P.aim.y + I.jy * dt * 1.5 + I.ay * dt * 1.6, -0.9, 0.9); }
      const tx = P.aim.x * w.x, ty = midY + P.aim.y * hy;
      tvx = clamp((tx - P.x) * 2.4, -maxV * 0.7, maxV * 0.7); tvy = clamp((ty - P.y) * 2.4, -maxV * 0.7, maxV * 0.7);
    } else if (I.steer === 'mouse' && Cfg.mouse) {
      const tx = I.mx * w.x * 1.08, ty = midY + I.my * hy * 1.08;
      tvx = clamp((tx - P.x) * 6, -maxV, maxV); tvy = clamp((ty - P.y) * 6, -maxV, maxV);
    } else { tvx = I.jx * maxV; tvy = I.jy * maxV; }
    const k = Math.min(1, dt * 7 * ag);
    P.vx += (tvx - P.vx) * k; P.vy += (tvy - P.vy) * k;
    P.x += P.vx * dt; P.y += P.vy * dt;
    if (P.x > w.x) { P.x = w.x; P.vx = Math.min(0, P.vx); } else if (P.x < -w.x) { P.x = -w.x; P.vx = Math.max(0, P.vx); }
    if (P.y > w.y1) { P.y = w.y1; P.vy = Math.min(0, P.vy); } else if (P.y < w.y0) { P.y = w.y0; P.vy = Math.max(0, P.vy); }
    const base = G.stage.speed * P.st.speed * (G.bossLock ? G.bossLock : 1);
    P.spd = base * P.spdMul;
    if (P.alive) P.s += P.spd * dt;
    const f = Rail.frame(P.s, _F);
    P.pos.copy(f.p).addScaledVector(f.R, P.x).addScaledVector(f.U, P.y);
    P.railF.copy(f.F); P.frameV.copy(f.F).multiplyScalar(P.spd);
    // orientation
    P.yaw += (-P.vx / maxV * 0.24 - P.yaw) * Math.min(1, dt * 8);
    P.pitch += (-P.vy / maxV * 0.3 - P.pitch) * Math.min(1, dt * 8);
    P.roll += (P.vx / maxV * 0.85 - f.bank * 0.6 - P.roll) * Math.min(1, dt * 6);
    _a1.crossVectors(f.U, f.F); _ma.makeBasis(_a1, f.U, f.F); _qa.setFromRotationMatrix(_ma);
    if (P.ck) { // in the cockpit the nose follows the crosshair a little
      P.yaw += (-P.aim.x * 0.12 - P.yaw) * Math.min(1, dt * 4); P.pitch += (-P.aim.y * 0.1 - P.pitch) * Math.min(1, dt * 4);
    }
    const sp = P.spin > 0 ? P.spinDir * TAU * easeOut(1 - P.spin / 0.48) : 0;
    _ea.set(P.pitch, P.yaw, P.roll + sp); _qb.setFromEuler(_ea);
    P.quat.copy(_qa).multiply(_qb);
    _ea.set(P.pitch, P.yaw, P.roll * 0.45); _qb.setFromEuler(_ea); P.quatCk.copy(_qa).multiply(_qb);
    _ea.set(P.pitch, P.yaw, 0); _qb.setFromEuler(_ea); _qb.premultiply(_qa);
    P.fwd.copy(Z_AX).applyQuaternion(_qb); P.up.copy(Y_UP).applyQuaternion(_qb); P.right.crossVectors(P.fwd, P.up);
    P.fwdV.copy(P.frameV);
  },
  arena(dt) {
    const I = Input, A = G.arena, ag = P.st.agility;
    let jx = I.jx, jy = I.jy;
    if (P.ck) {
      if (I.steer === 'mouse' && Cfg.mouse) { P.aim.x = I.mx; P.aim.y = I.my; }
      else { P.aim.x = clamp(P.aim.x + (I.jx + I.ax) * dt * 1.5, -0.95, 0.95); P.aim.y = clamp(P.aim.y + (I.jy + I.ay) * dt * 1.5, -0.9, 0.9); }
      jx = P.aim.x * 0.7; jy = P.aim.y * 0.7;
    } else if (I.steer === 'mouse' && Cfg.mouse) {
      const dz = v => Math.abs(v) < 0.08 ? 0 : (v - Math.sign(v) * 0.08) / 0.92;
      jx = clamp(dz(I.mx) * 1.25, -1, 1); jy = clamp(dz(I.my) * 1.25, -1, 1);
    }
    // keep inside the arena: steer home when outside
    _a1.subVectors(A.c, P.pos); const dh = Math.hypot(_a1.x, _a1.z), out = dh > A.R || Math.abs(_a1.y) > A.H;
    if (out && P.turnBack <= 0) { P.turnBack = 2.2; UI.banner('TURN BACK', 'Arena edge', '#3ec6ff'); }
    if (P.turnBack > 0) {
      P.turnBack -= dt;
      const want = Math.atan2(-_a1.x, -_a1.z), d = angDiff(P.hd, want);
      jx = clamp(-d * 2.2, -1, 1);
      const wantP = clamp(Math.atan2(_a1.y, dh) * 0.8, -0.5, 0.5); jy = clamp((wantP - P.pt) * 3, -1, 1);
    }
    const yr = 1.55 * ag, pr = 1.25 * ag;
    P.hd -= jx * yr * dt; P.pt = clamp(P.pt + jy * pr * dt, -1.1, 1.1);
    P.spd = 46 * P.st.speed * P.spdMul;
    P.fwd.set(-Math.sin(P.hd) * Math.cos(P.pt), Math.sin(P.pt), -Math.cos(P.hd) * Math.cos(P.pt));
    if (P.alive) P.pos.addScaledVector(P.fwd, P.spd * dt);
    P.roll += (jx * 0.9 - P.roll) * Math.min(1, dt * 5);
    P.right.crossVectors(P.fwd, Y_UP).normalize(); P.up.crossVectors(P.right, P.fwd).normalize();
    _a1.crossVectors(P.up, P.fwd); _ma.makeBasis(_a1, P.up, P.fwd); _qa.setFromRotationMatrix(_ma);
    const sp = P.spin > 0 ? P.spinDir * TAU * easeOut(1 - P.spin / 0.48) : 0;
    _ea.set(0, 0, P.roll + sp); _qb.setFromEuler(_ea);
    P.quat.copy(_qa).multiply(_qb);
    _ea.set(0, 0, P.roll * 0.45); _qb.setFromEuler(_ea); P.quatCk.copy(_qa).multiply(_qb);
    P.frameV.set(0, 0, 0); P.fwdV.copy(P.fwd).multiplyScalar(P.spd); P.railF.copy(P.fwd);
  },
  spin(dir) {
    P.spin = 0.48; P.spinDir = dir; P.spinCD = 0.18;
    const err = Music.beatErr(Clock.now() - Music.lat), perfect = Math.abs(err) < 0.1;
    P.spinPerfect = perfect;
    Sfx.play('whoosh', 0.3, 1.6, dir * 0.3);
    if (perfect) {
      Sfx.scratch(0, 3, 0.36); FX.ring(P.pos, 26, COL.gold, 0.5); FX.burst(P.pos, 30, COL.gold, 30, 0.5, 1.2);
      Game.addHype(0.05); Game.popText(P.pos, 'PERFECT SPIN', '#ffd23f');
      // shockwave: reflect nearby bullets and chip nearby enemies
      for (let i = EShots.list.length - 1; i >= 0; i--) { const b = EShots.list[i]; if (b.p.distanceTo(P.pos) < 30) { Game.reflect(b); EShots.list.splice(i, 1); } }
      for (const e of Enemy.list) if (!e.dead && e.pos.distanceTo(P.pos) < 26) Enemy.damage(e, 25 * G.dmgK, P.pos);
      UI.hintDone('spin'); G.stats.perfects++;
    }
  },
  collide() {
    const w = SHIPS[P.kind].span * 0.85;
    const hit = World.collide(P.s, P.x, P.y, 1.2);
    if (hit) {
      if (hit.k.shoot) { Game.rockBreak(hit.k, hit.i); this.hurt(8, 'rock'); }
      else this.hurt(14, 'wall');
      const dx = hit.dx || 0.01, dy = hit.dy || 0.01, m = Math.hypot(dx, dy) || 1;
      P.vx += dx / m * 40; P.vy += dy / m * 40; P.x += dx / m * 1.2; P.y += dy / m * 1.2;
      return;
    }
    if (P.inv > 0 || P.spin > 0) return;
    for (const side of [0, 1]) {
      if (P.wingOut[side]) continue;
      const wx = P.x + (side ? -w : w) * Math.cos(P.roll), wy = P.y + (side ? w : -w) * Math.sin(P.roll);
      const h2 = World.collide(P.s, wx, wy, 0.6);
      if (h2) { if (h2.k.shoot) Game.rockBreak(h2.k, h2.i); this.wingHit(side, 14); P.inv = 0.5; P.vx += (side ? 30 : -30); Sfx.play('hurt', 0.35, 1.3); G.shake = Math.max(G.shake, 0.4); FX.burst(P.pos, 14, COL.orange, 20, 0.4, 0.8); }
    }
  },
  wingHit(side, dmg) {
    P.wing[side] -= dmg;
    if (P.wing[side] <= 0 && !P.wingOut[side]) {
      P.wingOut[side] = true; P.laser = 1;
      const pod = P.obj.userData.pods[side]; pod.visible = false;
      pod.getWorldPosition(_a1); FX.boom(_a1, 1.2, { c: COL.orange });
      Comm.say('vee', pick(['Your speaker pod just blew out! Lasers are back to basic.', 'Lost a pod! Grab a wrench to patch it up.']), 2);
    }
  },
  repair() { P.wing = [36, 36]; for (let i = 0; i < 2; i++) { P.wingOut[i] = false; P.obj.userData.pods[i].visible = true; } },
  hurt(dmg, src) {
    if (!P.alive || P.inv > 0 || G.state !== 'play') return;
    if (G.debugGod) return;
    P.hp -= dmg; P.inv = 0.75; G.dmgFlash = 1; G.shake = Math.max(G.shake, 0.55); G.hitstop = 0.04;
    G.hype = Math.max(0, G.hype - 0.06); G.combo = 0; G.stats.damage += dmg;
    Sfx.play('hurt', 0.55); FX.burst(P.pos, 16, COL.orange, 24, 0.4, 0.9);
    if (P.hp <= P.maxHp * 0.3 && !G.lowWarned) { G.lowWarned = true; Comm.say('doc', 'Shield is in the red! Fly through a gold ring to patch it.', 2); }
    if (P.hp <= 0) this.die();
  },
  heal(n) { P.hp = Math.min(P.maxHp, P.hp + n); },
  die() {
    P.alive = false; P.hp = 0; P.locks.length = 0; P.volley.length = 0; Engine.stop();
    FX.boom(P.pos, 3, { c: COL.orange }); FX.boom(P.pos, 2, { c: COL.cyan });
    Sfx.play('boom', 0.9); Sfx.play('tapestop', 0.6);
    Music.muffle(true); G.shake = 1.2;
    Game.after(1.6, () => Game.dead());
  },
  // gun muzzle world positions
  guns(out) {
    const g = P.obj.userData.guns;
    out[0].copy(g[0]).applyQuaternion(P.quat).add(P.pos); out[1].copy(g[1]).applyQuaternion(P.quat).add(P.pos);
    return out;
  }
};

// engine hum: filtered noise that rises with speed
const Engine = {
  src: null, lp: null, g: null,
  start() {
    if (!AE.live || this.src) return;
    const c = AE.ctx, b = AE.bufMono(2, (d) => { let l = 0; for (let i = 0; i < d.length; i++) { l = l * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = l * 6 + (Math.random() * 2 - 1) * 0.05; } });
    this.src = c.createBufferSource(); this.src.buffer = b; this.src.loop = true;
    this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 300; this.lp.Q.value = 2;
    this.g = c.createGain(); this.g.gain.value = 0;
    this.src.connect(this.lp); this.lp.connect(this.g); this.g.connect(AE.sfx); this.src.start();
  },
  update() {
    if (!this.src || !P) return;
    const t = AE.ctx.currentTime, k = P.alive && G.state === 'play' ? 1 : 0;
    this.lp.frequency.setTargetAtTime(160 + P.spdMul * 260 + (P.ckT > 0.5 ? -60 : 0), t, 0.15);
    this.g.gain.setTargetAtTime(k * (0.05 + (P.spdMul - 0.45) * 0.05) * (P.ckT > 0.5 ? 1.4 : 1), t, 0.2);
  },
  stop() { if (!this.src) return; try { this.g.gain.setTargetAtTime(0, AE.ctx.currentTime, 0.1); this.src.stop(AE.ctx.currentTime + 0.4); } catch (e) { /* stopped */ } this.src = null; }
};

// ---------------------------------------------------------------------
//  Camera rig: chase view, cockpit view and the blend between them
// ---------------------------------------------------------------------
const Cam = {
  pos: V3(), look: V3(), cpos: V3(), q: new THREE.Quaternion(), fov: 72, sm: V3(), init: false, shake: V3(), kick: 0,
  update(dt) {
    const cam = R3.camera;
    if (!P) return;
    // chase transform
    if (G.mode === 'rail') {
      const f = Rail.frame(P.s - 12.5, _F2);
      _a1.copy(f.p).addScaledVector(f.R, P.x * 0.6).addScaledVector(f.U, P.y * 0.6 + 3.3);
      const f2 = Rail.frame(P.s + 26, _F);
      _a2.copy(f2.p).addScaledVector(f2.R, P.x * 0.78).addScaledVector(f2.U, P.y * 0.78 + 1.0);
      if (!this.init) { this.cpos.copy(_a1); this.init = true; }
      this.cpos.lerp(_a1, 1 - Math.exp(-dt * 14));
      _a3.copy(f.U).applyAxisAngle(f.F, -(f.bank * 0.9 + P.roll * 0.14));
      _ma.lookAt(this.cpos, _a2, _a3); _qa.setFromRotationMatrix(_ma);
    } else {
      _a1.copy(P.pos).addScaledVector(P.fwd, -12).addScaledVector(P.up, 3.4);
      if (!this.init) { this.cpos.copy(_a1); this.init = true; }
      this.cpos.lerp(_a1, 1 - Math.exp(-dt * 7));
      _a2.copy(P.pos).addScaledVector(P.fwd, 18);
      _a3.copy(Y_UP).applyAxisAngle(P.fwd, -P.roll * 0.25);
      _ma.lookAt(this.cpos, _a2, _a3); _qa.setFromRotationMatrix(_ma);
    }
    // cockpit transform: in the canopy, looking down the nose
    const t = easeOut(P.ckT);
    if (t > 0) {
      _a2.set(0, 0.68, 0.3).applyQuaternion(P.quatCk).add(P.pos);
      _qb.copy(P.quatCk).multiply(_q1.setFromAxisAngle(Y_UP, PI));
      this.pos.copy(this.cpos).lerp(_a2, t); this.q.copy(_qa).slerp(_qb, t);
    } else { this.pos.copy(this.cpos); this.q.copy(_qa); }
    // shake
    const sh = G.shake * Cfg.shake;
    if (sh > 0.01) { this.shake.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(sh * 0.7); this.pos.add(this.shake); }
    G.shake = Math.max(0, G.shake - dt * 2.2);
    cam.position.copy(this.pos); cam.quaternion.copy(this.q);
    const fovT = (P.ck ? 74 : 70) + (P.spdMul - 1) * 15 + (G.drop.on ? 3 : 0) + (G.pulse || 0) * 0.6;
    this.fov += (fovT - this.fov) * Math.min(1, dt * 5);
    if (Math.abs(cam.fov - this.fov) > 0.01) { cam.fov = this.fov; cam.updateProjectionMatrix(); }
    cam.updateMatrixWorld();
    // cockpit sway
    if (R3.ck) {
      const ck = R3.ck; ck.visible = t > 0.35;
      const sx = clamp(-P.latV.dot(P.right) * 0.0012, -0.04, 0.04), sy = clamp(-P.latV.dot(P.up) * 0.0012, -0.04, 0.04);
      P.sway.x += (sx - P.sway.x) * Math.min(1, dt * 6); P.sway.y += (sy - P.sway.y) * Math.min(1, dt * 6);
      ck.position.set(P.sway.x, P.sway.y - (G.pulse || 0) * 0.004 - (1 - t) * 0.4, 0);
      ck.rotation.z = (P.spin > 0 ? 0 : -P.roll * 0.04);
      const pend = ck.userData.pend; if (pend) { const want = clamp(-P.latV.dot(P.right) * 0.012, -0.7, 0.7); pend.userData.a = (pend.userData.a || 0); pend.userData.v = (pend.userData.v || 0) + ((want - pend.userData.a) * 30 - pend.userData.v * 2.5) * dt; pend.userData.a += pend.userData.v * dt; pend.rotation.z = pend.userData.a; pend.rotation.x = Math.sin(G.time * 1.3) * 0.05; }
    }
  },
  reset() { this.init = false; }
};

// ---------------------------------------------------------------------
//  Enemies
// ---------------------------------------------------------------------
const EDEF = {
  mite: { model: 'mite', hp: 10, r: 1.7, sc: 1.9, hits: 1, fire: 'snare', shot: 'aim', spd: 60, chance: 0.4, size: 1 },
  drone: { model: 'drone', hp: 32, r: 1.9, sc: 1.75, hits: 2, fire: 'snare', shot: 'spread3', spd: 54, chance: 0.85, size: 1.4 },
  raider: { model: 'raider', hp: 22, r: 2.1, sc: 1.75, hits: 2, fire: 'beat', shot: 'aim', spd: 68, chance: 0.35, size: 1.4 },
  sentinel: { model: 'sentinel', hp: 150, r: 3.2, sc: 1.6, hits: 5, fire: 'bar', shot: 'ring8', spd: 42, size: 2.8, drop: 'tape' },
  gunship: { model: 'gunship', hp: 280, r: 6, sc: 1.4, hits: 8, fire: 'beat', shot: 'spread3', spd: 56, size: 4, drop: 'bomb', chance: 0.7 },
  turret: { model: 'turret', hp: 40, r: 2, sc: 1.7, hits: 2, fire: 'beat', shot: 'aim', spd: 56, chance: 0.6, size: 1.4 },
  mine: { model: 'mine', hp: 12, r: 1.6, sc: 1.8, hits: 1, fire: null, size: 1, prox: 9 },
  jammer: { model: 'jammer', hp: 220, r: 4, sc: 1.5, hits: 6, fire: 'bar', shot: 'ring8', spd: 40, size: 3.5, tall: true }
};
const Enemy = {
  list: [],
  spawn(type, o = {}) {
    const def = EDEF[type], obj = Models.inst(def.model), sc = (o.scale || 1) * (def.sc || 1);
    obj.scale.setScalar(sc);
    const e = Object.assign({ type, def, obj, hp: def.hp * (o.hpMul || 1) * G.diffHp, maxHp: 0, r: def.r * sc, pos: V3(), prev: V3(), vel: V3(), t: 0, dead: false, rail: true, abs: false, s: 0, ds: 0, x: 0, y: 0, delay: 0, face: 'auto', meshes: [], flashT: 0, q: new THREE.Quaternion(), fireOK: true, hits: def.hits, active: false, lockN: 0 }, o);
    e.maxHp = e.hp;
    obj.traverse(m => { if (m.isMesh) { e.meshes.push(m); m.userData.mat = m.material; } });
    obj.visible = false; R3.scene.add(obj);
    this.list.push(e);
    return e;
  },
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const e = this.list[i];
      if (e.dead) { if (e.obj.parent && !e.part) e.obj.parent.remove(e.obj); this.list.splice(i, 1); continue; }
      if (e.part) continue; // boss parts are driven by their boss
      if (e.delay > 0) { e.delay -= dt; if (G.mode === 'rail' && e.abs === false) { /* waiting */ } continue; }
      e.t += dt;
      if (!e.active) { e.active = true; e.obj.visible = true; }
      if (e.path) e.path(e, dt);
      if (e.gone) { e.dead = true; continue; }
      if (e.rail) {
        const s = e.abs ? e.s : P.s + e.ds;
        Rail.point(s, e.x, e.y, e.pos);
        if (e.abs && s < P.s - 40) { e.dead = true; continue; }
      }
      if (e.t > 0.05) e.vel.subVectors(e.pos, e.prev).divideScalar(dt); e.prev.copy(e.pos);
      this.orient(e, dt);
      e.obj.position.copy(e.pos);
      if (e.def.model === 'drone' || e.def.model === 'sentinel') { const sp = e.obj.userData.spin; if (sp) sp.rotation.z += dt * (e.def.model === 'drone' ? 4 : 1.2); }
      if (e.type === 'turret') { const hd = e.obj.userData.head; if (hd && P) { _a1.copy(P.pos); e.obj.worldToLocal(_a1); hd.rotation.y = Math.atan2(_a1.x, _a1.z); } }
      if (e.type === 'jammer') { const d = e.obj.userData.dish; if (d) d.rotation.y += dt * 1.4; }
      if (e.type === 'mine' && P && P.alive && e.pos.distanceTo(P.pos) < e.def.prox) { Player.hurt(12, 'mine'); this.kill(e, true); continue; }
      // ramming
      if (P && P.alive && e.r > 0 && e.pos.distanceToSquared(P.pos) < (e.r + P.r) * (e.r + P.r)) {
        if (P.spin > 0) this.damage(e, 40, P.pos); else { Player.hurt(e.def.size > 2 ? 18 : 10, 'ram'); this.damage(e, 30, P.pos); }
      }
      if (e.flashT > 0) { e.flashT -= dt; if (e.flashT <= 0) for (const m of e.meshes) m.material = m.userData.mat; }
      if (e.hp < e.maxHp * 0.4 && Math.random() < dt * 8) FX.smokePuff(e.pos, 1, 1.5 * e.def.size, 0.9, true);
    }
  },
  orient(e, dt) {
    if (e.face === 'none') return;
    let fwd = _a1;
    const rel = _a2.subVectors(e.vel, P ? P.frameV : _a3.set(0, 0, 0));
    if (e.face === 'player' || (e.face === 'auto' && rel.lengthSq() < 140)) { if (!P) return; fwd.subVectors(P.pos, e.pos); }
    else fwd.copy(rel);
    if (fwd.lengthSq() < 1e-4) return;
    fwd.normalize();
    _a3.copy(Y_UP); if (Math.abs(fwd.y) > 0.97) _a3.set(0, 0, 1);
    _ma.lookAt(_a2.set(0, 0, 0), fwd, _a3); _qa.setFromRotationMatrix(_ma);
    // lookAt aims -Z; models face +Z
    _qa.multiply(_qb.setFromAxisAngle(Y_UP, PI));
    // bank with lateral motion
    const bank = clamp(rel.dot(P ? P.right : X_AX) * -0.02, -0.8, 0.8);
    _qa.multiply(_qb.setFromAxisAngle(Z_AX, bank));
    e.q.slerp(_qa, Math.min(1, dt * 6)); e.obj.quaternion.copy(e.q);
  },
  damage(e, dmg, at, crit) {
    if (e.dead || e.inv) return false;
    if (e.armor) dmg *= e.armor;
    e.hp -= dmg; e.flashT = 0.06;
    for (const m of e.meshes) m.material = crit ? MAT.flashR : MAT.flash;
    if (e.onHit) e.onHit(e, dmg);
    if (e.hp <= 0) { this.kill(e); return true; }
    return false;
  },
  kill(e, silent) {
    if (e.dead) return;
    e.dead = true; e.locked = false;
    const sz = e.def.size * (e.obj.scale.x || 1);
    FX.boom(e.pos, sz, { vel: P && G.mode === 'rail' ? P.frameV : null, c: e.boomC });
    if (!silent) Game.onKill(e);
    if (e.onDeath) e.onDeath(e);
    if (e.part) e.obj.visible = false;
  },
  nearest(p, maxD, filt) {
    let best = null, bd = maxD * maxD;
    for (const e of this.list) { if (e.dead || !e.active || e.noTarget) continue; if (filt && !filt(e)) continue; const d = e.pos.distanceToSquared(p); if (d < bd) { bd = d; best = e; } }
    return best;
  },
  // the enemy closest to a ray (for auto-aim and lock-on)
  onRay(o, dir, maxD, cosMin, excl) {
    let best = null, bs = -1;
    for (const e of this.list) {
      if (e.dead || !e.active || e.noTarget || (excl && excl(e))) continue;
      _a1.subVectors(e.pos, o); const d = _a1.length(); if (d > maxD || d < 4) continue;
      const c = _a1.dot(dir) / d, slack = Math.atan(e.r / d);
      if (c < Math.cos(Math.acos(cosMin) + slack)) continue;
      const score = c - d * 0.0002; if (score > bs) { bs = score; best = e; }
    }
    return best;
  },
  clear() { for (const e of this.list) if (e.obj.parent) e.obj.parent.remove(e.obj); this.list.length = 0; }
};
const X_AX = new THREE.Vector3(1, 0, 0);

// ---- rail-relative paths ----
function crInterp(f, t, k) { // catmull-rom over keyframe column k
  let i = 0; while (i < f.length - 2 && t > f[i + 1][0]) i++;
  const a = f[Math.max(0, i - 1)], b = f[i], c = f[i + 1], d = f[Math.min(f.length - 1, i + 2)];
  const u = clamp((t - b[0]) / Math.max(1e-4, c[0] - b[0]), 0, 1), u2 = u * u, u3 = u2 * u;
  return 0.5 * ((2 * b[k]) + (-a[k] + c[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u2 + (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * u3);
}
const Paths = {
  kf(frames, wob) {
    const end = frames[frames.length - 1][0];
    return (e, dt) => {
      const t = e.t;
      if (t >= end) { e.gone = true; return; }
      e.ds = crInterp(frames, t, 1); e.x = crInterp(frames, t, 2); e.y = crInterp(frames, t, 3);
      if (wob) { e.x += Math.sin(t * 1.7 + e.seed) * wob; e.y += Math.cos(t * 1.3 + e.seed * 2) * wob * 0.6; }
      e.holding = wob && t > frames[1][0] && t < frames[frames.length - 2][0];
    };
  },
  approach(x0, y0, side, spd) {
    const s = spd || 1;
    return this.kf([[0, 300, x0 * 1.6, y0 + 25], [2.4 / s, 120, x0, y0], [4.6 / s, 35, x0 * 0.6, y0 * 0.6], [5.8 / s, -10, x0 + side * 45, y0 + 18], [6.4 / s, -40, x0 + side * 80, y0 + 30]]);
  },
  hold(x, y, side, dur) {
    return this.kf([[0, 280, side * 80, y + 50], [2.2, 75, x, y], [2.2 + dur, 70, x, y], [4.6 + dur, 150, side * 90, y + 55], [5.4 + dur, 260, side * 120, y + 80]], 3);
  },
  behind(side, x, y, dur) {
    return this.kf([[0, -45, side * 26, y - 8], [1.6, 25, side * 18, y], [3.0, 65, x, y], [3 + dur, 60, x, y], [5.4 + dur, 140, -side * 70, y + 40], [6.2 + dur, 240, -side * 110, y + 60]], 2.5);
  },
  cross(dir, y, ds) {
    return this.kf([[0, ds + 30, -dir * 110, y + 20], [2.5, ds, -dir * 30, y], [4.0, ds - 10, dir * 30, y - 4], [6.5, ds - 30, dir * 110, y + 16]]);
  },
  dive(x, y) { // kamikaze: rushes at where the player is
    return (e, dt) => {
      if (e.t === dt || e.ds === 0) { e.ds = 320; e.x = x; e.y = y; }
      e.ds -= (60 + e.t * 30) * dt;
      if (P) { e.x += (P.x - e.x) * Math.min(1, dt * 0.9); e.y += (P.y - e.y) * Math.min(1, dt * 0.9); }
      if (e.ds < -30) e.gone = true;
    };
  },
  // world-space orbit for arena mode
  orbit(c, R, h, w, ph) { return (e, dt) => { const a = ph + e.t * w; e.pos.set(c.x + Math.cos(a) * R, c.y + h + Math.sin(e.t * 1.3 + ph) * 12, c.z + Math.sin(a) * R); }; }
};

// ---------------------------------------------------------------------
//  Enemy firing on the beat
// ---------------------------------------------------------------------
const EFire = {
  can(e) {
    if (!P || !P.alive || e.dead || !e.active || e.noFire) return false;
    if (G.mode === 'rail') { const ds = e.abs ? e.s - P.s : e.ds; return ds > 22 && ds < 240; }
    return e.pos.distanceTo(P.pos) < 260;
  },
  shoot(e, kind, ev) {
    const d = e.def, spd = (d.spd || 56) * G.diffSpd, o = { dmg: d.size > 2 ? 10 : 8, c: e.shotC || COL.ered, size: d.size > 2 ? 4 : 3.2, r: d.size > 2 ? 1.2 : 0.9 };
    const p = e.muzzle ? e.muzzle(e) : e.pos;
    if (kind === 'aim') EShots.aimed(p, spd, o);
    else if (kind === 'spread3') { for (const a of [-0.14, 0, 0.14]) EShots.aimed(p, spd, Object.assign({ spread: a, lead: false }, o)); }
    else if (kind === 'ring8') {
      _a1.subVectors(P.pos, p).normalize(); const sx = _a2.crossVectors(_a1, Y_UP).normalize(), sy = _a3.crossVectors(sx, _a1).normalize();
      const n = 8, rot = (ev ? ev.bar : 0) * 0.4;
      for (let i = 0; i < n; i++) { const a = i / n * TAU + rot, v = _cv.copy(_a1).multiplyScalar(spd * 0.75).addScaledVector(sx, Math.cos(a) * spd * 0.35).addScaledVector(sy, Math.sin(a) * spd * 0.35).add(P.frameV); EShots.fire(p, v, o); }
    }
    Sfx.play('zap', 0.1, 1.6 + Math.random() * 0.3, 0, 0.05);
  },
  onTick(e, ev) {
    if (e.part || !this.can(e)) return;
    const f = e.def.fire; if (!f) return;
    let go = false;
    if (f === 'snare') go = ev.snare > 0;
    else if (f === 'beat') go = ev.beat && (e.def.every ? ((ev.st >> 2) % e.def.every === (e.seed | 0) % e.def.every) : true);
    else if (f === 'bar') go = ev.down;
    if (!go) return;
    if (e.def.chance && Math.random() > e.def.chance * G.diffFire) return;
    this.shoot(e, e.def.shot, ev);
  }
};

// ---------------------------------------------------------------------
//  Pickups: gold/silver record rings, tapes (laser), bombs, wrenches
// ---------------------------------------------------------------------
const Pickups = {
  list: [],
  spawn(kind, s, x, y, abs) {
    const model = kind === 'gold' || kind === 'silver' ? 'ring' : kind === 'tape' ? 'tape' : kind === 'bomb' ? 'bombpk' : 'wrench';
    const obj = Models.inst(model);
    if (kind === 'silver') { obj.traverse(m => { if (m.isMesh && m.material === MAT.std) m.material = MAT.silverStd || (MAT.silverStd = MAT.std.map((mm, i) => i === K.metal ? new THREE.MeshStandardMaterial({ vertexColors: false, color: 0xd8dce6, metalness: 1, roughness: 0.18 }) : mm)); }); obj.scale.setScalar(0.85); }
    R3.scene.add(obj);
    const p = { kind, obj, s, x, y, abs: abs !== false, pos: V3(), t: 0, r: kind === 'gold' || kind === 'silver' ? 3.6 : 3, world: null };
    this.list.push(p); return p;
  },
  spawnWorld(kind, pos) { const p = this.spawn(kind, 0, 0, 0); p.world = pos.clone(); return p; },
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i]; p.t += dt;
      if (p.world) p.pos.copy(p.world); else Rail.point(p.s, p.x, p.y, p.pos);
      p.obj.position.copy(p.pos);
      if (p.kind === 'gold' || p.kind === 'silver') { if (G.mode === 'rail') { Rail.basis(p.s, _ma); p.obj.quaternion.setFromRotationMatrix(_ma); } else p.obj.lookAt(P.pos); const d = p.obj.userData.disc; if (d) d.rotation.z += dt * 3; }
      else { p.obj.rotation.y += dt * 2.2; p.obj.rotation.x = Math.sin(p.t * 2) * 0.3; p.obj.scale.setScalar(1 + (G.pulse || 0) * 0.12); }
      if (P && P.alive && p.pos.distanceTo(P.pos) < p.r + 1.4) { this.collect(p); p.obj.parent && p.obj.parent.remove(p.obj); this.list.splice(i, 1); continue; }
      if (G.mode === 'rail' && (p.world ? _a1.subVectors(p.pos, P.pos).dot(P.railF) < -40 : p.s < P.s - 30)) { p.obj.parent && p.obj.parent.remove(p.obj); this.list.splice(i, 1); }
    }
  },
  collect(p) {
    const k = p.kind;
    if (k === 'gold') {
      P.ringsGold++; Player.heal(P.maxHp * 0.25); Sfx.play('coin', 0.6, 1); Sfx.kill(Music.tr ? Music.tr.key + 48 + [0, 4, 7][P.ringsGold % 3] : 72, 0, 0.12);
      FX.ring(p.pos, 14, COL.gold, 0.5); FX.burst(p.pos, 26, COL.gold, 26, 0.6, 1.1);
      if (P.ringsGold === 3) { P.maxHp += 25; P.hp = P.maxHp; UI.banner('SHIELD UP', 'Three gold records: max shield +25', '#ffd23f'); Comm.say('doc', 'Three gold records! I boosted your shield capacity.', 1); }
      else Game.popText(p.pos, `GOLD ${P.ringsGold}/3`, '#ffd23f');
    } else if (k === 'silver') { Player.heal(14); Sfx.play('coin', 0.45, 1.3); FX.ring(p.pos, 10, COL.white, 0.4); Game.popText(p.pos, '+SHIELD', '#e8e8f0'); }
    else if (k === 'tape') {
      if (P.laser < 3) { P.laser++; UI.banner(P.laser === 2 ? 'TWIN LASERS' : 'HYPER LASERS', 'Laser upgrade', '#7dff9a'); Comm.say('vee', P.laser === 2 ? 'Twin lasers! Now we are talking.' : 'Hyper lasers online. Light them up!', 2); }
      else { Game.addHits(5); Game.popText(p.pos, '+5 HITS', '#7dff9a'); }
      Sfx.play('coin', 0.5, 0.8); FX.burst(p.pos, 30, COL.green, 26, 0.6, 1.1);
    } else if (k === 'bomb') { P.bombs = Math.min(9, P.bombs + 1); Sfx.play('coin', 0.5, 0.7); Game.popText(p.pos, '+1 BASS BOMB', '#ff5fa2'); FX.burst(p.pos, 26, COL.pink, 24, 0.6, 1); }
    else if (k === 'wrench') { Player.repair(); Player.heal(20); Sfx.play('coin', 0.5, 1.15); Game.popText(p.pos, 'REPAIRED', '#2ee6a6'); FX.burst(p.pos, 26, COL.mint, 24, 0.6, 1); }
    G.stats.pickups++;
  },
  clear() { for (const p of this.list) p.obj.parent && p.obj.parent.remove(p.obj); this.list.length = 0; }
};

// ---------------------------------------------------------------------
//  Wingmates: two pilots who fly with you, shoot, and sometimes need saving
// ---------------------------------------------------------------------
const CREW = {
  vee: { name: 'Vee', paint: 'graffiti', ship: 'dart', col: '#2ee6a6', side: 1 },
  comet: { name: 'Lil Comet', paint: 'midnight', ship: 'boombox', col: '#b07bff', side: -1 }
};
const Wing = {
  list: [],
  init() {
    this.clear();
    for (const id of ['vee', 'comet']) {
      if (G.lostWing && G.lostWing[id]) continue;
      const c = CREW[id], obj = Models.ship(c.ship, c.paint); obj.scale.setScalar(0.82); R3.scene.add(obj);
      this.list.push({ id, c, obj, ds: -8 + rnd(-3, 3), x: c.side * 16, y: 5, vx: 0, vy: 0, pos: V3(), prev: V3(), q: new THREE.Quaternion(), fireT: rnd(1, 3), state: 'form', t: 0, hp: 3, wander: rnd(10) });
    }
  },
  get(id) { return this.list.find(w => w.id === id); },
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const w = this.list[i]; w.t += dt;
      if (w.state === 'gone') { w.obj.parent && w.obj.parent.remove(w.obj); this.list.splice(i, 1); continue; }
      if (G.mode === 'rail') {
        let tds = -9, tx = w.c.side * 17 + Math.sin(w.t * 0.5 + w.wander) * 4, ty = 6 + Math.cos(w.t * 0.4 + w.wander) * 3;
        if (w.state === 'chased') { tds = 55; tx = w.c.side * 10 + Math.sin(w.t * 1.6) * 12; ty = 2 + Math.sin(w.t * 2.1) * 6; }
        if (w.state === 'leave') { tds = w.ds + 60; ty = w.y + 30; if (w.t > 3) w.state = 'gone'; }
        w.ds += (tds - w.ds) * Math.min(1, dt * 1.2);
        const ax = (tx - w.x) * 2.2, ay = (ty - w.y) * 2.2;
        w.vx += (ax - w.vx) * Math.min(1, dt * 3); w.vy += (ay - w.vy) * Math.min(1, dt * 3);
        w.x += w.vx * dt; w.y += w.vy * dt;
        Rail.point(P.s + w.ds, w.x, w.y, w.pos);
        const f = Rail.frame(P.s + w.ds, _F2); _a1.crossVectors(f.U, f.F); _ma.makeBasis(_a1, f.U, f.F); _qa.setFromRotationMatrix(_ma);
        _ea.set(-w.vy * 0.012, -w.vx * 0.008, w.vx * 0.03); _qb.setFromEuler(_ea); _qa.multiply(_qb);
      } else {
        const A = G.arena, a = w.t * 0.35 + (w.c.side > 0 ? 0 : PI);
        _a1.set(A.c.x + Math.cos(a) * 150, A.c.y + 30 + Math.sin(w.t * 0.7) * 30, A.c.z + Math.sin(a) * 150);
        w.pos.lerp(_a1, Math.min(1, dt * 0.8));
        _a2.subVectors(w.pos, w.prev); if (_a2.lengthSq() > 1e-4) { _ma.lookAt(V3(), _a2.normalize(), Y_UP); _qa.setFromRotationMatrix(_ma).multiply(_qb.setFromAxisAngle(Y_UP, PI)); }
      }
      w.q.slerp(_qa, Math.min(1, dt * 6)); w.obj.quaternion.copy(w.q); w.obj.position.copy(w.pos); w.prev.copy(w.pos);
      for (const f of w.obj.userData.flames) f.scale.setScalar(f.userData.base * (0.9 + Math.random() * 0.2));
      // help out
      if (w.state !== 'leave' && (w.fireT -= dt) <= 0) {
        w.fireT = rnd(0.9, 2.2);
        _a1.copy(Z_AX).applyQuaternion(w.q);
        const tg = Enemy.onRay(w.pos, _a1, 220, Math.cos(0.35));
        if (tg) { _a2.subVectors(tg.pos, w.pos).normalize(); Shots.fire(w.pos.clone().addScaledVector(_a2, 3), _a2, { dmg: 6 * G.dmgK, c: lin(w.c.col), inherit: P.frameV, life: 0.6, ally: true }); Sfx.play('blip', 0.05, 1.5, 0, 0.1); }
      }
    }
  },
  // scripted: a wingmate gets a raider on their tail
  chase(id) {
    const w = this.get(id); if (!w || w.state !== 'form' || G.mode !== 'rail') return;
    w.state = 'chased'; w.chaseT = 0;
    const e = Enemy.spawn('raider', { hpMul: 1.4, face: 'none', seed: rnd(10), noFire: true });
    e.path = (en, dt) => { if (w.state !== 'chased') { en.ds += 70 * dt; en.y += 20 * dt; if (en.t > 12) en.gone = true; return; } en.ds = w.ds - 9; en.x = w.x - w.vx * 0.12; en.y = w.y - w.vy * 0.12; };
    e.face = 'player'; e.orientFwd = true;
    e.onDeath = () => { if (w.state === 'chased') { w.state = 'form'; Comm.say(id, id === 'vee' ? pick(['Thanks, I owe you one!', 'Clean shot. Back in formation.']) : pick(['Woo! You saved my life!', 'That was close! Thanks!']), 1); Game.addHits(3); } };
    w.chaser = e;
    Comm.say(id, id === 'vee' ? 'I have got one on my tail! Shake it off me!' : 'Help! Get this thing off me!', 0);
    Game.after(11, () => {
      if (w.state === 'chased') {
        w.state = 'leave'; w.t = 0; if (!e.dead) { e.gone = true; }
        Comm.say(id, id === 'vee' ? 'I am hit. Heading back to the studio. Good luck.' : 'I am hit! Gotta bail! Sorry!', 0);
        G.lostWing = G.lostWing || {}; G.lostWing[id] = true;
        FX.boom(w.pos, 1.4, { c: COL.orange, debris: false });
      }
    });
  },
  clear() { for (const w of this.list) w.obj.parent && w.obj.parent.remove(w.obj); this.list.length = 0; }
};
