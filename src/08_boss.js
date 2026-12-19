// =====================================================================
//  BOSSES — five multi-part fights, all attacking on the beat
// =====================================================================
const Boss = {
  b: null,
  spawn(id) {
    const def = BOSSES[id], b = { id, def, parts: [], t: 0, phase: 0, ds: 260, x: 0, y: 0, dying: 0, done: false, open: 0, pos: V3(), arena: !!def.arena };
    this.b = b; def.init(b);
    G.boss = b; G.bossName = def.name;
    UI.banner(def.name, def.sub, '#ff4b3e');
    Sfx.scratch(0, 4, 0.4);
    return b;
  },
  part(b, o3d, hp, o = {}) {
    const e = { type: 'part', def: { size: o.size || 2, hits: o.hits || 3 }, obj: o3d, hp: hp * G.diffHp, maxHp: 0, r: o.r || 3, pos: V3(), prev: V3(), vel: V3(), t: 0, dead: false, part: true, boss: b, active: true, meshes: [], flashT: 0, hits: o.hits || 3, inv: !!o.inv, armor: o.armor || 0, off: o.off ? new THREE.Vector3().fromArray(o.off) : null, counts: o.counts !== false, boomC: o.boomC, name: o.name };
    e.maxHp = e.hp;
    o3d.traverse(m => { if (m.isMesh) { e.meshes.push(m); m.userData.mat = m.material; } });
    Enemy.list.push(e); b.parts.push(e);
    return e;
  },
  hp(b) { let h = 0, m = 0; for (const p of b.parts) if (p.counts) { h += Math.max(0, p.hp); m += p.maxHp; } return m ? h / m : 0; },
  // face the player from ahead on the rail
  railPlace(b) {
    const f = Rail.frame(P.s + b.ds, _F2);
    b.pos.copy(f.p).addScaledVector(f.R, b.x).addScaledVector(f.U, b.y);
    _a1.copy(f.F).negate(); _a2.crossVectors(f.U, _a1); _ma.makeBasis(_a2, f.U, _a1);
    b.obj.position.copy(b.pos); b.obj.quaternion.setFromRotationMatrix(_ma);
  },
  update(dt) {
    const b = this.b; if (!b) return;
    b.t += dt;
    if (b.dying > 0) { this.dyingFx(b, dt); return; }
    b.def.update(b, dt);
    if (b.obj) b.obj.updateMatrixWorld(true);
    for (const p of b.parts) {
      if (p.dead) continue;
      p.obj.getWorldPosition(p.pos); if (p.off) p.pos.add(_a1.copy(p.off).applyQuaternion(b.obj.quaternion));
      p.vel.subVectors(p.pos, p.prev).divideScalar(Math.max(dt, 1e-3)); p.prev.copy(p.pos);
      if (p.flashT > 0) { p.flashT -= dt; if (p.flashT <= 0) for (const m of p.meshes) m.material = m.userData.mat; }
      if (p.hp < p.maxHp * 0.35 && Math.random() < dt * 6) FX.smokePuff(p.pos, 1, 3, 1, true);
    }
    // boss body ramming
    if (P && P.alive && b.obj && b.hitR && b.pos.distanceTo(P.pos) < b.hitR) Player.hurt(16, 'boss');
    if (b.def.check(b)) this.defeat(b);
  },
  onTick(ev) {
    const b = this.b; if (!b || b.dying > 0 || !P || !P.alive) return;
    b.def.tick(b, ev);
  },
  defeat(b) {
    b.dying = 3.2; b.dyT = 0;
    for (const p of b.parts) if (!p.dead) { p.dead = true; }
    for (const e of Enemy.list) if (!e.part && !e.dead) Enemy.kill(e, true);
    EShots.clear();
    Sfx.play('siren', 0.2, 1.4); Music.setMute(false); Music.muffle(false); Music.filterTo(20000);
    Comm.say('doc', b.def.win || 'Boss is breaking up! Nice flying!', 0);
    G.bossBar = null;
  },
  dyingFx(b, dt) {
    b.dying -= dt; b.dyT -= dt;
    if (b.def.dyingMove) b.def.dyingMove(b, dt);
    if (b.dyT <= 0) {
      b.dyT = 0.16;
      const R = (b.def.size || 12) * (b.S || 1) * 0.6; _a1.set(rnd(-R, R), rnd(-R, R) * 0.6, rnd(-R, R)).add(b.pos);
      FX.boom(_a1, rnd(2, 4), { vel: G.mode === 'rail' ? P.frameV : null }); Sfx.play('boom', 0.5, rnd(0.8, 1.2), 0, 0.05); G.shake = Math.max(G.shake, 0.5);
    }
    if (b.dying <= 0) {
      FX.boom(b.pos, Math.min(24, (b.def.size || 12) * 0.9), { c: COL.gold }); FX.flash(b.pos, 300, COL.white, 0.8); FX.ring(b.pos, 200, COL.gold, 1.2);
      Sfx.play('boom', 1, 0.6); Sfx.horn(0, 0.3); G.shake = 1.4; G.flash = 1;
      if (b.obj) b.obj.visible = false; if (b.extra) for (const o of b.extra) o.visible = false;
      this.b = null; G.boss = null;
      Game.addHits(b.def.bonus || 30); Game.popText(b.pos, `+${b.def.bonus || 30} BOSS BONUS`, '#ffd23f');
      Game.after(2.2, () => Game.stageClear());
    }
  },
  clear() { const b = this.b; if (b) { if (b.obj && b.obj.parent) b.obj.parent.remove(b.obj); if (b.extra) for (const o of b.extra) o.parent && o.parent.remove(o); } this.b = null; G.boss = null; G.bossBar = null; }
};
// shot helper: big glowing projectile from a point
function bossShot(p, spd, o = {}) { return EShots.aimed(p, spd * G.diffSpd, Object.assign({ dmg: 11, size: 5, r: 1.6, c: COL.ered }, o)); }
function ringShot(p, n, spd, o = {}, axisF) {
  const F = axisF || (P ? _a1.subVectors(P.pos, p).normalize() : _a1.set(0, 0, 1));
  const sx = _a2.crossVectors(F, Math.abs(F.y) > 0.9 ? X_AX : Y_UP).normalize(), sy = _a3.crossVectors(sx, F).normalize(), rot = o.rot || 0;
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + rot, v = _cv.copy(F).multiplyScalar(spd * (o.fwd === undefined ? 0.7 : o.fwd)).addScaledVector(sx, Math.cos(a) * spd * 0.45).addScaledVector(sy, Math.sin(a) * spd * 0.45);
    if (G.mode === 'rail' && P) v.add(P.frameV);
    EShots.fire(p, v, Object.assign({ dmg: 9, size: 4, r: 1.2, c: COL.ered }, o));
  }
}

const BOSSES = {
  // ---------------------------------------------------------------- 1
  dread: {
    name: 'DEAD AIR', sub: 'The Mute\'s battleship spins twin turntables of silence', size: 16, bonus: 30,
    win: 'Dead Air is going down! That ship will never kill a vibe again.',
    init(b) {
      const S = b.S = 2.2;
      b.obj = Models.bossDread(); b.obj.scale.setScalar(S); R3.scene.add(b.obj); b.ds = 320; b.hitR = 12 * S;
      const u = b.obj.userData;
      b.decks = u.decks.map(d => Boss.part(b, d.plat, 300, { r: 6.5 * S, size: 3.5 * S, hits: 6, name: 'deck' }));
      b.core = Boss.part(b, u.core, 560, { r: 4.5 * S, size: 4 * S, hits: 10, inv: true });
      b.u = u; b.sweep = 0;
    },
    update(b, dt) {
      b.ds += (86 - b.ds) * Math.min(1, dt * 0.7) - (P.spdMul - 1) * 30 * dt;
      b.x = Math.sin(b.t * 0.42) * 14; b.y = Math.sin(b.t * 0.66) * 5 + 4;
      Boss.railPlace(b);
      const u = b.u;
      u.decks.forEach((d, i) => { if (!b.decks[i].dead) { d.plat.rotation.y += dt * (2 + (G.pulse || 0) * 4); d.arm.rotation.y = -0.6 + Math.sin(b.t * 2 + i) * 0.15; } else d.g.visible = false; });
      const alive = b.decks.filter(d => !d.dead).length;
      if (!alive && b.phase === 0) { b.phase = 1; Comm.say('comet', 'Both decks are down! Hit the speaker when the shutters open!', 0); }
      const want = b.phase && b.open ? 4.3 : 1.8;
      u.shutters.forEach((s, i) => { const x = (i ? -1 : 1) * want; s.position.x += (x - s.position.x) * Math.min(1, dt * 8); });
      b.core.inv = !(b.phase && b.open);
      G.bossBar = { name: this.name, f: Boss.hp(b) };
    },
    tick(b, ev) {
      const alive = b.decks.filter(d => !d.dead);
      if (alive.length) {
        if (ev.snare) { const d = alive[(ev.bar + (ev.st >> 3)) % alive.length]; bossShot(d.pos, 60, { size: 6, r: 1.8, c: COL.pink }); }
        if (ev.down && ev.bar % 2 === 0) for (const d of alive) ringShot(d.pos, 10, 52, { rot: ev.bar * 0.3 });
        if (ev.beat && (ev.st === 4 || ev.st === 12) && Math.random() < 0.5) { _a1.copy(b.pos).addScaledVector(P.up, -3 * b.S); bossShot(_a1, 66); }
      } else {
        if (ev.down) { b.open = (ev.bar % 4) < 2 ? 1 : 0; if (b.open) Sfx.play('impact', 0.3, 1.4); }
        if (b.open && ev.beat) { for (const a of [-0.18, 0, 0.18]) EShots.aimed(b.core.pos, 58 * G.diffSpd, { spread: a, lead: false, dmg: 10, size: 4.5, r: 1.3 }); }
        if (!b.open && ev.snare) for (const sx of [-1, 1]) { _a1.copy(b.pos).addScaledVector(P.right, sx * 8 * b.S); bossShot(_a1, 62, { size: 4 }); }
        if (ev.down && ev.bar % 4 === 3) { for (let i = 0; i < 13; i++) { _a1.copy(b.pos).addScaledVector(P.right, (i - 6) * 4.5); EShots.fire(_a1, _cv.copy(P.railF).multiplyScalar(-48).add(P.frameV), { dmg: 10, size: 4, c: COL.orange }); } }
      }
    },
    check(b) { return b.core.dead; }
  },
  // ---------------------------------------------------------------- 2
  levi: {
    name: 'THE LO-FI LEVIATHAN', sub: 'A mechanical manta that swallows every song at sea', size: 18, bonus: 32,
    win: 'The Leviathan is sinking! The ocean is singing again.',
    init(b) {
      const S = b.S = 2.1;
      b.obj = Models.bossLevi(); b.obj.scale.setScalar(S); R3.scene.add(b.obj); b.ds = 320; b.hitR = 10 * S;
      const u = b.obj.userData; b.u = u;
      b.plates = u.plates.map(p => Boss.part(b, p, 150, { r: 3.4 * S, size: 3 * S, hits: 5 }));
      b.eye = Boss.part(b, u.eye, 500, { r: 2.6 * S, size: 4 * S, hits: 10, armor: 0.3 });
      b.dive = 0; b.A = Rail.frame(P.s, _F2).p.y; b.dy = -b.A - 30;
    },
    update(b, dt) {
      const water = -b.A;
      b.ds += (108 - b.ds) * Math.min(1, dt * 0.6) - (P.spdMul - 1) * 30 * dt;
      b.x = Math.sin(b.t * 0.37) * 16;
      const dv = b.dive > 0 ? 1 : 0; b.dy += ((dv ? water - 30 : water + 13 + Math.sin(b.t * 1.4) * 2) - b.dy) * Math.min(1, dt * 1.6);
      b.y = b.dy;
      if (b.dive > 0) { b.dive -= dt; if (b.dive <= 0) { _a1.copy(b.pos); _a1.y = 0.5; FX.ring(_a1, 50, COL.white, 0.9, Y_UP); FX.burst(_a1, 60, COL.white, 30, 1, 2, { vy: 25, grav: 30 }); Sfx.play('boom', 0.4, 0.7); } }
      Boss.railPlace(b);
      b.obj.rotation.z += Math.sin(b.t * 0.8) * 0.06;
      const broken = b.plates.filter(p => p.dead).length;
      b.eye.armor = broken >= 2 ? 0 : 0.3;
      if (broken >= 2 && b.phase === 0) { b.phase = 1; Comm.say('vee', 'Its armour is cracking. Aim for the eye!', 0); }
      for (const p of b.parts) p.inv = b.dive > 0 || b.y < water - 6;
      G.bossBar = { name: this.name, f: Boss.hp(b) };
    },
    tick(b, ev) {
      if (b.dive > 0) return;
      if (ev.down && ev.bar % 8 === 6) { b.dive = Music.spb * 8; _a1.copy(b.pos); _a1.y = 0.5; FX.ring(_a1, 46, COL.white, 0.8, Y_UP); FX.burst(_a1, 50, COL.white, 26, 1, 2, { vy: 20, grav: 30 }); Sfx.play('whoosh', 0.5, 0.6); return; }
      if (ev.down) for (const p of b.plates) if (!p.dead) { _a1.copy(p.pos); _a1.y += 2; EShots.fire(_a1, _cv.set(rnd(-10, 10), 40, 0).add(P.frameV).addScaledVector(P.railF, -10), { dmg: 10, size: 4.5, r: 1.3, c: COL.cyan, home: 1.6, life: 6 }); }
      if (ev.snare && b.phase) for (const a of [-0.3, -0.15, 0, 0.15, 0.3]) EShots.aimed(b.eye.pos, 56 * G.diffSpd, { spread: a, lead: false, dmg: 9, size: 4 });
      if (ev.snare && !b.phase) bossShot(b.eye.pos, 58);
      if (ev.beat && ev.st === 8 && Math.random() < 0.6) for (const sx of [-1, 1]) { _a1.copy(b.pos).addScaledVector(P.right, sx * 14 * b.S); bossShot(_a1, 60, { size: 4 }); }
    },
    check(b) { return b.eye.dead; },
    dyingMove(b, dt) { b.y -= dt * 4; Boss.railPlace(b); }
  },
  // ---------------------------------------------------------------- 3 (all-range)
  hydra: {
    name: 'TRIPLE THREAT', sub: 'A serpent of static coiled in the nebula', size: 14, arena: true, bonus: 36,
    win: 'The serpent is unravelling! You did it!',
    init(b) {
      const c = G.arena.c;
      const S = b.S = 2.2;
      b.head = Models.hydraHead(); b.head.scale.setScalar(S); R3.scene.add(b.head); b.obj = b.head;
      b.hp = Boss.part(b, b.head, 820, { r: 4.5 * S, size: 5 * S, hits: 12, armor: 0.35 });
      b.segs = []; b.extra = [];
      for (let i = 0; i < 12; i++) { const s = Models.hydraSeg(i); s.scale.setScalar(S); R3.scene.add(s); b.extra.push(s); b.segs.push(Boss.part(b, s, 70, { r: s.userData.r * S, size: 2.5 * S, hits: 3, counts: true })); }
      b.pos.copy(c).add(_a1.set(0, 40, -260)); b.v = V3(0, 0, 60); b.trail = [b.pos.clone()]; b.charge = 0;
      for (const s of b.extra) s.position.copy(b.pos);
      b.hitR = 5 * S;
    },
    update(b, dt) {
      const c = G.arena.c;
      let tgt;
      if (b.charge > 0) { b.charge -= dt; tgt = P.pos; }
      else tgt = _a1.set(c.x + Math.cos(b.t * 0.23) * 230, c.y + Math.sin(b.t * 0.41) * 70, c.z + Math.sin(b.t * 0.19) * 230);
      const want = _a2.subVectors(tgt, b.pos).normalize().multiplyScalar(b.charge > 0 ? 95 : 58);
      b.v.lerp(want, Math.min(1, dt * (b.charge > 0 ? 1.6 : 0.9)));
      b.pos.addScaledVector(b.v, dt);
      b.head.position.copy(b.pos);
      _ma.lookAt(V3(), _a3.copy(b.v).normalize(), Y_UP); _qa.setFromRotationMatrix(_ma).multiply(_qb.setFromAxisAngle(Y_UP, PI));
      b.head.quaternion.slerp(_qa, Math.min(1, dt * 5));
      // segments follow the trail
      const tr = b.trail; if (tr[tr.length - 1].distanceTo(b.pos) > 1.5) tr.push(b.pos.clone());
      if (tr.length > 400) tr.shift();
      let ti = tr.length - 1, acc = 0, prev = b.pos;
      for (let i = 0; i < b.extra.length; i++) {
        const need = 6.6 * b.S;
        while (ti > 0 && acc + tr[ti].distanceTo(prev) < need) { acc += tr[ti].distanceTo(prev); prev = tr[ti]; ti--; }
        const p = tr[Math.max(0, ti)], s = b.extra[i];
        s.position.lerp(p, Math.min(1, dt * 12)); acc = 0; prev = s.position;
        s.rotation.z += dt * (i % 2 ? 1 : -1); s.lookAt(tr[Math.min(tr.length - 1, ti + 3)]);
        s.visible = !b.segs[i].dead;
      }
      const lost = b.segs.filter(s => s.dead).length;
      b.hp.armor = lost >= 6 ? 0 : 0.35;
      if (lost >= 6 && !b.phase) { b.phase = 1; Comm.say('vee', 'Half its body is gone. The head is exposed!', 0); }
      G.bossBar = { name: this.name, f: Boss.hp(b) };
    },
    tick(b, ev) {
      _a1.subVectors(P.pos, b.pos); const d = _a1.length(); _a1.normalize();
      _a2.copy(Z_AX).applyQuaternion(b.head.quaternion);
      if (ev.snare && _a1.dot(_a2) > 0.2 && d < 300) for (const a of [-0.15, 0, 0.15]) EShots.aimed(b.pos, 54 * G.diffSpd, { spread: a, lead: false, dmg: 10, size: 4.5, r: 1.3 });
      if (ev.hat && ev.st % 4 === 2) { const alive = b.segs.filter(s => !s.dead); if (alive.length) { const s = pick(alive); if (s.pos.distanceTo(P.pos) < 240) bossShot(s.pos, 50, { size: 3.6, dmg: 8 }); } }
      if (ev.down && ev.bar % 4 === 3) { b.charge = 2.4; Sfx.play('siren', 0.15, 1.8); }
      if (ev.down && b.phase && ev.bar % 2 === 0) ringShot(b.pos, 12, 46, { rot: ev.bar });
    },
    check(b) { return b.hp.dead; },
    dyingMove(b, dt) { b.pos.addScaledVector(b.v, dt * 0.3); b.head.position.copy(b.pos); }
  },
  // ---------------------------------------------------------------- 4
  bouncer: {
    name: 'THE BOUNCER', sub: 'A hydraulic tank that jumps the whole block on the kick', size: 16, bonus: 34,
    win: 'The Bouncer just got bounced! The boulevard is ours!',
    init(b) {
      const S = b.S = 2;
      b.obj = Models.bossBouncer(); b.obj.scale.setScalar(S); R3.scene.add(b.obj); b.ds = 320; b.hitR = 11 * S;
      const u = b.obj.userData; b.u = u;
      b.wheels = u.wheels.map(w => Boss.part(b, w.hub, 170, { r: 2.6 * S, size: 3 * S, hits: 5 }));
      b.grille = Boss.part(b, u.grille, 560, { r: 3.2 * S, size: 4 * S, hits: 10, inv: true });
      b.A = Rail.frame(P.s, _F2).p.y; b.lane = 0; b.jump = 0; b.jv = 0;
    },
    update(b, dt) {
      b.ds += (84 - b.ds) * Math.min(1, dt * 0.7) - (P.spdMul - 1) * 30 * dt;
      b.x += (b.lane * 16 - b.x) * Math.min(1, dt * 2.2);
      b.jv -= 120 * dt; b.jump = Math.max(0, b.jump + b.jv * dt); if (b.jump === 0 && b.jv < 0) { if (b.jv < -30) this.slam(b); b.jv = 0; }
      b.y = -b.A + 4.2 * b.S;
      Boss.railPlace(b);
      b.u.body.position.y = b.jump + 1.2;
      b.u.wheels.forEach((w, i) => { w.hub.rotation.x += dt * 9; w.g.visible = true; if (b.wheels[i].dead) w.hub.visible = false; });
      const lost = b.wheels.filter(w => w.dead).length;
      b.grille.inv = lost < 2;
      if (lost >= 2 && !b.phase) { b.phase = 1; Comm.say('comet', 'The grille is open! Light up that big red mouth!', 0); }
      G.bossBar = { name: this.name, f: Boss.hp(b) };
    },
    slam(b) {
      G.shake = Math.max(G.shake, 0.7); Sfx.play('impact', 0.5, 0.8);
      _a1.copy(b.pos); _a1.y = 0.4; FX.ring(_a1, 40, COL.pink, 0.6, Y_UP); FX.smokePuff(_a1, 8, 6, 1.2, true);
      const n = 14, f = Rail.frame(P.s + b.ds, _F2);
      for (let i = 0; i < n; i++) { const a = i / n * PI; _a2.copy(f.R).multiplyScalar(Math.cos(a) * 46).addScaledVector(f.U, Math.sin(a) * 30).addScaledVector(f.F, -36).add(P.frameV); _a3.copy(b.pos).addScaledVector(f.U, 2); EShots.fire(_a3, _a2, { dmg: 10, size: 4.4, r: 1.3, c: COL.pink }); }
    },
    tick(b, ev) {
      if (ev.down && ev.bar % 2 === 1) { b.jv = 52; Sfx.play('whoosh', 0.3, 0.7); }
      if (ev.down && ev.bar % 2 === 0) b.lane = pick([-1, 0, 1].filter(l => l !== b.lane));
      if (ev.snare) for (const w of b.wheels) if (!w.dead && Math.random() < 0.55) bossShot(w.pos, 58, { size: 5.5, r: 1.7, c: COL.violet });
      if (b.phase && ev.hat && (ev.st & 3) !== 0 && ev.bar % 2 === 0) EShots.aimed(b.grille.pos, 72 * G.diffSpd, { dmg: 7, size: 3, c: COL.orange });
    },
    check(b) { return b.grille.dead; }
  },
  // ---------------------------------------------------------------- 5 (all-range)
  mute: {
    name: 'THE MUTE', sub: 'The silence at the end of the galaxy', size: 30, arena: true, bonus: 50,
    win: 'The Mute is breaking apart! Turn it all the way up!',
    init(b) {
      const S = b.S = 1.5;
      b.obj = Models.bossMute(); b.obj.scale.setScalar(S); R3.scene.add(b.obj); b.pos.copy(G.arena.c); b.obj.position.copy(b.pos); b.hitR = 15 * S;
      const u = b.obj.userData; b.u = u;
      b.eye = Boss.part(b, u.eye, 1100, { r: 7 * S, size: 6 * S, hits: 20, inv: true });
      b.ems = [];
      u.rings.forEach((ring, k) => {
        ring.userData.ems = [];
        for (let i = 0; i < 6; i++) {
          const a = i / 6 * TAU * 0.78 + 0.2, R = 20 + k * 6, m = new THREE.Mesh(GEO.sphLo, new THREE.MeshBasicMaterial({ color: lin('#ff2a4a'), toneMapped: false }));
          m.position.set(Math.cos(a) * R, Math.sin(a) * R, 1.6); m.scale.setScalar(1.3); ring.add(m);
          const e = Boss.part(b, m, 70, { r: 2.4 * S, size: 2.2 * S, hits: 3 }); e.ring = k; b.ems.push(e); ring.userData.ems.push(e);
        }
      });
      b.ringsLeft = 3; b.blink = 0;
      Music.filterTo(650);
    },
    update(b, dt) {
      const u = b.u;
      u.rings.forEach((r, k) => { r.rotation.z += dt * (0.25 + k * 0.12) * (k % 2 ? -1 : 1); r.rotation.x += dt * 0.07 * (k + 1); });
      // turn to face the player slowly
      _ma.lookAt(b.pos, P.pos, Y_UP); _qa.setFromRotationMatrix(_ma).multiply(_qb.setFromAxisAngle(Y_UP, PI));
      b.obj.quaternion.slerp(_qa, Math.min(1, dt * 0.8));
      // the iris opens and closes
      const open = b.blink <= 0;
      u.iris.scale.setScalar(open ? 1 : 0.15 + 0.1 * Math.sin(b.t * 20)); u.pupil.scale.setScalar(open ? 1 + (G.pulse || 0) * 0.15 : 0.01);
      b.eye.inv = !open;
      b.eye.armor = b.ringsLeft > 0 ? 0.25 : 0;
      for (let k = 0; k < 3; k++) {
        const r = u.rings[k]; if (!r.visible) continue;
        if (r.userData.ems.every(e => e.dead)) {
          r.visible = false; b.ringsLeft--;
          r.getWorldPosition(_a1); FX.boom(_a1, 8, { c: COL.ered }); FX.ring(b.pos, 90, COL.gold, 0.9); Sfx.play('boom', 0.8, 0.7);
          const f = [2200, 6000, 20000][2 - b.ringsLeft]; Music.filterTo(f);
          UI.banner(b.ringsLeft ? 'VOLUME UP' : 'FULL VOLUME', b.ringsLeft ? `${3 - b.ringsLeft} of 3 rings broken` : 'The music is back. Finish it!', '#ffd23f');
          Comm.say(b.ringsLeft ? 'doc' : 'comet', b.ringsLeft ? 'A ring is down and I can hear the bass again! Keep going!' : 'All the rings are gone! Hit the eye with everything!', 0);
        }
      }
      if (Boss.hp(b) < 0.5 && !b.phase) { b.phase = 1; Comm.say('mute', 'Silence is golden. You will learn.', 0); }
      G.bossBar = { name: this.name, f: Boss.hp(b) };
    },
    tick(b, ev) {
      if (ev.down) { b.blink = (ev.bar % 4 === 3) ? Music.spb * 4 : 0; }
      if (b.blink > 0) b.blink -= Music.s16;
      if (ev.hat && ev.st % 2 === 0) { const alive = b.ems.filter(e => !e.dead); if (alive.length && Math.random() < 0.5) bossShot(pick(alive).pos, 48, { size: 3.8, dmg: 8 }); }
      if (ev.snare && b.blink <= 0) for (const a of [-0.12, 0.12]) EShots.aimed(b.eye.pos, 52 * G.diffSpd, { spread: a, dmg: 11, size: 5.5, r: 1.6 });
      if (ev.down && b.phase) ringShot(b.eye.pos, 16, 40, { rot: ev.bar * 0.5, fwd: 0.4 });
      if (ev.down && ev.bar % 8 === 4) { const n = b.phase ? 5 : 3; for (let i = 0; i < n; i++) { const e = Enemy.spawn('mite', { rail: false, face: 'auto', seed: i }); e.pos.copy(b.pos).add(_a1.set(rnd(-30, 30), rnd(-10, 20), rnd(-30, 30))); const ph = rnd(TAU); e.path = (en, dt) => { _a1.subVectors(P.pos, en.pos).normalize().multiplyScalar(36); en.pos.addScaledVector(_a1, dt); en.pos.y += Math.sin(en.t * 3 + ph) * dt * 10; if (en.t > 14) en.gone = true; }; } }
    },
    check(b) { return b.eye.dead; }
  }
};
