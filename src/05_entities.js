// =====================================================================
//  ENTITIES — the player, weapons, enemies, bosses, bullets, loot, FX
// =====================================================================
const WEAPONS = {
  blaster: { slot: 'p', name: 'Mic Check', desc: 'Plasma bolts on every 8th note. More barrels at level 3 and 5.', every: 2, dps: 50, speed: 1350, life: 0.7, col: '#ffd23f', sfx: 'blaster', cost: 0, icon: 'mic' },
  spread: { slot: 'p', name: 'Shotgun Flow', desc: 'A wide pellet blast on every beat. Knocks enemies back.', every: 4, dps: 58, speed: 1120, life: 0.42, col: '#ff7a1a', sfx: 'spread', cost: 900, icon: 'split' },
  laser: { slot: 'p', name: 'Lazer Line', desc: 'A beam on every 16th note that pierces everything in line.', every: 1, dps: 47, range: 620, col: '#3ec6ff', sfx: 'laser', cost: 1400, icon: 'pierce' },
  cannon: { slot: 'p', name: '808 Cannon', desc: 'Heavy bass shells every half note that explode on impact.', every: 8, dps: 66, speed: 780, life: 1.05, col: '#ff3d8b', sfx: 'cannon', cost: 1800, icon: 'speaker' },
  seekers: { slot: 's', name: 'Heat Seekers', desc: 'Homing missiles on every half note.', every: 8, dps: 24, speed: 640, col: '#ff4b3e', sfx: 'missile', cost: 1000, icon: 'rocket' },
  woofer: { slot: 's', name: 'Sub Woofer', desc: 'A bass shockwave around you on every kick drum.', dps: 28, radius: 230, col: '#2ee6a6', sfx: 'woofer', cost: 1500, icon: 'wave' },
  vinyl: { slot: 's', name: 'Vinyl Blades', desc: 'Records orbit your ship and shred anything they touch.', dps: 34, radius: 92, col: '#ffffff', cost: 1200, icon: 'vinyl' }
};
const ETYPES = {
  mite: { r: 13, hp: 16, spd: 300, turn: 3.6, dmg: 12, xp: 3, bars: 2, ai: 'swarm', spr: 'mite', fac: 'static', kamikaze: 1, mass: 0.5, name: 'Static mite' },
  drone: { r: 18, hp: 34, spd: 220, turn: 2.6, dmg: 10, xp: 5, bars: 4, ai: 'orbit', range: 400, spr: 'drone', fac: 'static', fire: { on: 'snare', every: 1, kind: 'aim', n: 1, spd: 360, dmg: 10, col: '#ff3d6a' }, mass: 0.8, name: 'Hush drone' },
  raider: { r: 20, hp: 52, spd: 380, turn: 2.2, dmg: 12, xp: 7, bars: 7, ai: 'strafe', spr: 'raider', fac: 'boot', fire: { on: 'beat', every: 2, kind: 'burst', n: 3, spd: 560, dmg: 8, col: '#ffb02e' }, mass: 1, name: 'Bootleg raider' },
  sentinel: { r: 30, hp: 160, spd: 115, turn: 1.5, dmg: 18, xp: 14, bars: 13, ai: 'advance', range: 330, spr: 'sentinel', fac: 'static', fire: { on: 'bar', every: 1, kind: 'fan', n: 7, arc: 0.95, spd: 300, dmg: 12, col: '#ff3d6a' }, mass: 3, name: 'Silence sentinel' },
  gunship: { r: 44, hp: 340, spd: 125, turn: 1.1, dmg: 22, xp: 24, bars: 26, ai: 'keep', range: 560, spr: 'gunship', fac: 'boot', fire: { on: 'half', every: 1, kind: 'missile', n: 2, spd: 270, dmg: 16, col: '#ff7a1a' }, mass: 6, name: 'Bootleg gunship' },
  turret: { r: 24, hp: 110, spd: 0, turn: 0, dmg: 0, xp: 8, bars: 9, ai: 'turret', spr: 'tbase', fac: 'boot', fire: { on: 'beat', every: 1, kind: 'aim', n: 1, spd: 430, dmg: 11, col: '#ffb02e' }, stat: 1, mass: 99, name: 'Turret' },
  pylon: { r: 60, hp: 620, spd: 0, turn: 0, dmg: 0, xp: 70, bars: 90, ai: 'pylon', spr: 'pylon', fac: 'static', fire: { on: 'beat', every: 2, kind: 'ring', n: 10, spd: 220, dmg: 12, col: '#ff3d6a' }, stat: 1, mass: 99, name: 'Mute pylon' },
  crate: { r: 17, hp: 36, spd: 0, turn: 0, dmg: 0, xp: 2, bars: 0, ai: 'none', spr: 'crate', passive: 1, stat: 1, mass: 99, name: 'Crate' }
};
const hpMul = d => 1 + 0.3 * (d - 1) + 0.025 * (d - 1) * (d - 1);
const dmgMul = d => 1 + 0.12 * (d - 1);
const rewMul = d => 1 + 0.3 * (d - 1);
const FAC_COL = { static: '#ff3d6a', boot: '#ff9a2e', boss: '#ffd23f', none: '#ffd23f' };
const TMP = [], TMP2 = [];
let P = null;

// ------------------------------------------------------------------ FX
const FX = {
  add(t, x, y, vx, vy, life, size, col, o) {
    if (G.fx.length >= Q.maxParticles) return null;
    const p = { t, x, y, vx, vy, life, max: life, size, col, grow: 0, drag: 0, rot: 0, vr: 0, img: null };
    if (o) Object.assign(p, o);
    G.fx.push(p); return p;
  },
  glow(x, y, size, col, life, vx = 0, vy = 0, grow = 0) { return this.add(0, x, y, vx, vy, life, size, col, { grow }); },
  sparks(x, y, n, col, ang, spread, spd) {
    for (let i = 0; i < n; i++) { const a = (ang === undefined ? rnd(TAU) : ang + rnd(-spread, spread)), s = rnd(0.35, 1) * spd; this.add(2, x, y, Math.cos(a) * s, Math.sin(a) * s, rnd(0.18, 0.42), rnd(1.5, 3), col, { drag: 3 }); }
  },
  explode(x, y, r, col, big) {
    const k = Q.level === 0 ? 0.5 : 1, n = Math.min(26, Math.round((8 + r * 0.45) * k));
    this.glow(x, y, r * 5.5, '#ffffff', 0.16);
    this.glow(x, y, r * 4, col, 0.35);
    for (let i = 0; i < n; i++) { const a = rnd(TAU), s = rnd(40, 200) * (r / 20); this.glow(x, y, rnd(r * 0.8, r * 1.8), pick(['#ffd23f', '#ff7a1a', col, '#ffffff']), rnd(0.25, 0.6), Math.cos(a) * s, Math.sin(a) * s, -0.5); }
    this.sparks(x, y, Math.round(n * 0.8), '#fff2b0', undefined, 0, 260 + r * 6);
    for (let i = 0; i < Math.round(n * 0.35); i++) { const a = rnd(TAU), s = rnd(20, 90); this.add(1, x, y, Math.cos(a) * s, Math.sin(a) * s, rnd(0.6, 1.3), rnd(r * 0.8, r * 1.6), '#2a2630', { grow: 1.2, drag: 1.5 }); }
    for (let i = 0; i < Math.round(n * 0.3); i++) { const a = rnd(TAU), s = rnd(80, 300); this.add(3, x, y, Math.cos(a) * s, Math.sin(a) * s, rnd(0.5, 1.1), rnd(4, 8), null, { img: pick(A.shards), rot: rnd(TAU), vr: rnd(-12, 12), drag: 1.2 }); }
    this.ring(x, y, r * 0.5, r * (big ? 6 : 3.4), big ? 0.6 : 0.35, col, big ? 6 : 3);
  },
  ring(x, y, r0, r1, life, col, w) { if (G.rings.length < 60) G.rings.push({ x, y, r0, r1, life, max: life, col, w }); },
  text(x, y, s, col, size, o) {
    if (G.texts.length > 44) G.texts.shift();
    G.texts.push(Object.assign({ x, y, s, col, size, life: 1.1, max: 1.1, vy: -60, font: 'Bungee', rot: 0 }, o || {}));
  },
  num(x, y, v, crit) { this.text(x + rnd(-10, 10), y, Math.round(v) + (crit ? '!' : ''), crit ? '#ffd23f' : '#ffffff', crit ? 22 : 15, { life: 0.7, max: 0.7, vy: -90 }); },
  adlib(x, y, s, col) { this.text(x, y, s, col || '#ff5fa2', 30, { font: 'Marker', life: 1.3, max: 1.3, vy: -50, rot: rnd(-0.2, 0.2) }); },
  confetti(x, y, n) {
    const cols = ['#ffd23f', '#ff4b3e', '#2b59ff', '#2ee6a6', '#ff5fa2', '#ffffff'];
    for (let i = 0; i < n; i++) { const a = rnd(TAU), s = rnd(120, 620); this.add(4, x, y, Math.cos(a) * s, Math.sin(a) * s, rnd(1.4, 2.8), rnd(4, 8), pick(cols), { rot: rnd(TAU), vr: rnd(-9, 9), drag: 1.4 }); }
  },
  update(dt) {
    const a = G.fx;
    for (let i = a.length - 1; i >= 0; i--) {
      const p = a[i]; p.life -= dt;
      if (p.life <= 0) { a[i] = a[a.length - 1]; a.pop(); continue; }
      if (p.drag) { const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      if (p.grow) p.size = Math.max(0.1, p.size * (1 + p.grow * dt));
    }
    const r = G.rings; for (let i = r.length - 1; i >= 0; i--) { r[i].life -= dt; if (r[i].life <= 0) r.splice(i, 1); }
    const t = G.texts; for (let i = t.length - 1; i >= 0; i--) { const x = t[i]; x.life -= dt; x.y += x.vy * dt; x.vy *= Math.exp(-2.5 * dt); if (x.life <= 0) t.splice(i, 1); }
  }
};

// ------------------------------------------------------------------ player
const Player = {
  create(x, y) {
    P = { x, y, vx: 0, vy: 0, r: 20, ang: -PI / 2, aim: 0, hp: 100, sh: 50, shT: 0, inv: 2, dashT: 0, charges: 2, cruise: false, cruiseT: 0, alive: true, flash: 0, spk: 0, shots: 0, firing: false, target: null, st: null, trailT: 0, hop: 0, vinylA: 0, droneA: 0, scanT: 0, scanP: null, manual: false };
    Game.computeStats(); P.hp = P.st.maxHp; P.sh = P.st.maxSh; P.charges = P.st.charges;
    return P;
  },
  wantsFire() {
    if (!P || !P.alive || P.cruise || G.state !== 'play') return false;
    if (Input.fireHeld) return true;
    return Cfg.auto && !!P.target;
  },
  update(dt) {
    const st = P.st;
    if (!P.alive) return;
    let mx = Input.mx, my = Input.my; const ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml; }
    if (Input.dashPressed) this.dash(mx, my, ml);
    if (Input.boostHeld && ml > 0.2 && !G.boss && !G.arena) { P.cruiseT += dt; if (P.cruiseT > 0.38 && !P.cruise) { P.cruise = true; Sfx.play('whoosh', 0.3, 0.7); Game.tut('cruise'); } }
    else { P.cruiseT = 0; if (P.cruise) P.cruise = false; }
    if (P.dashT > 0) P.dashT -= dt;
    else {
      const max = P.cruise ? st.cruise : st.speed;
      const tx = mx * max, ty = my * max, k = P.cruise ? 2.4 : st.handling, f = 1 - Math.exp(-k * dt);
      P.vx += (tx - P.vx) * f; P.vy += (ty - P.vy) * f;
    }
    P.x += P.vx * dt; P.y += P.vy * dt;
    // aim & facing
    P.target = Game.findTarget(P.x, P.y, Game.weaponRange());
    if (Input.aimMode === 'mouse' || Input.fireHeld) { P.aim = Input.aimAng; P.manual = true; }
    else if (P.target) { const t = P.target, tt = Math.hypot(t.x - P.x, t.y - P.y) / 1300; P.aim = Math.atan2(t.y + (t.vy || 0) * tt - P.y, t.x + (t.vx || 0) * tt - P.x); P.manual = false; }
    const sp = Math.hypot(P.vx, P.vy);
    const want = (P.manual || (P.target && Cfg.auto)) && !P.cruise ? P.aim : sp > 40 ? Math.atan2(P.vy, P.vx) : P.ang;
    P.ang += angDiff(P.ang, want) * (1 - Math.exp(-14 * dt));
    if (!P.manual && !P.target) P.aim = P.ang;
    // timers
    if (P.inv > 0) P.inv -= dt; if (P.flash > 0) P.flash -= dt * 5; P.spk *= Math.exp(-10 * dt); P.hop *= Math.exp(-7 * dt);
    if (P.charges < st.charges) P.charges = Math.min(st.charges, P.charges + dt / st.dashCD);
    if (P.shT > 0) P.shT -= dt; else if (P.sh < st.maxSh) P.sh = Math.min(st.maxSh, P.sh + st.shRegen * dt);
    P.vinylA += dt * 3.4; P.droneA += dt * 1.6;
    // trail
    P.trailT -= dt;
    if (P.trailT <= 0 && (sp > 60 || P.cruise)) {
      P.trailT = P.cruise ? 0.012 : 0.03;
      const tr = TRAILS[Save.d.trail] || TRAILS.ion, back = P.ang + PI, bx = P.x + Math.cos(back) * 24, by = P.y + Math.sin(back) * 24;
      let col = tr.col; if (col === 'rainbow') col = hsl2hex((G.time * 220) % 360, 95, 60);
      if (Save.d.trail === 'notes' && chance(0.25)) FX.add(5, bx, by, Math.cos(back) * 40 + rnd(-20, 20), Math.sin(back) * 40 + rnd(-20, 20), 0.9, 9, col, { img: chance(0.5) ? A.s.noteP : A.s.noteC });
      else FX.glow(bx + rnd(-3, 3), by + rnd(-3, 3), P.cruise ? 22 : 13, col, P.cruise ? 0.5 : 0.32, Math.cos(back) * 60, Math.sin(back) * 60, -1.2);
      if (Save.d.trail === 'gold' && chance(0.4)) FX.sparks(bx, by, 1, '#ffd23f', back, 0.6, 120);
      if (Save.d.trail === 'fire') FX.glow(bx, by, 9, '#ffd23f', 0.18, Math.cos(back) * 90, Math.sin(back) * 90);
    }
  },
  dash(mx, my, ml) {
    if (P.charges < 1 || P.cruise) return;
    const st = P.st, dir = ml > 0.15 ? Math.atan2(my, mx) : P.ang;
    P.vx = Math.cos(dir) * st.dashSpeed; P.vy = Math.sin(dir) * st.dashSpeed; P.dashT = 0.2; P.inv = Math.max(P.inv, 0.3); P.charges -= 1;
    Sfx.play('whoosh', 0.45, 1.2);
    const err = Music.beatErr(Clock.now() - Music.lat), win = 0.1 + st.golden;
    for (let i = 0; i < 6; i++) FX.add(6, P.x - Math.cos(dir) * i * 9, P.y - Math.sin(dir) * i * 9, 0, 0, 0.25 + i * 0.03, 1, null, { rot: P.ang });
    if (Math.abs(err) < win) {
      P.charges = Math.min(st.charges, P.charges + 1);
      G.stats.perfects++; Game.addHype(7 * st.hypeGain); Game.tut('perfect');
      FX.text(P.x, P.y - 50, 'PERFECT!', '#ffd23f', 26, { font: 'Bungee', life: 0.9, max: 0.9 });
      FX.ring(P.x, P.y, 20, 210, 0.35, '#ffd23f', 5);
      Sfx.scratch(0, 2, 0.4);
      const dmg = Game.primaryDps() * 1.2 * (1 + st.golden * 6);
      SH.q(P.x, P.y, 210, TMP);
      for (const e of TMP) if (!e.dead && !e.rock && !e.def.passive && d2(e.x, e.y, P.x, P.y) < (210 + e.r) ** 2) Game.damage(e, dmg, true, { kb: 500, fromX: P.x, fromY: P.y });
    } else if (Math.abs(err) < win * 2.2) FX.text(P.x, P.y - 44, err < 0 ? 'early' : 'late', '#ffffff', 14, { font: 'Chakra', life: 0.55, max: 0.55 });
  }
};

// ------------------------------------------------------------------ enemies
const Enemy = {
  spawn(type, x, y, o = {}) {
    const def = ETYPES[type], dg = o.danger || G.danger || 1, el = !!o.elite;
    const hm = hpMul(dg) * (el ? 2.6 : 1) * (o.hpx || 1);
    const e = {
      id: ++G.eid, type, def, x, y, vx: 0, vy: 0, r: def.r * (el ? 1.25 : 1), hp: def.hp * hm, maxHp: def.hp * hm, dmgM: dmgMul(dg) * (el ? 1.3 : 1),
      ang: rnd(TAU), aggro: !!o.aggro, sec: o.sec || null, elite: el, flash: 0, t: rnd(10), fireN: 0, phase: 0, side: chance(0.5) ? 1 : -1,
      hx: o.hx === undefined ? x : o.hx, hy: o.hy === undefined ? y : o.hy, wanted: o.wanted || null, mission: o.mission || null, danger: dg, guard: !!o.guard,
      ring: 0, burst: 0, burstT: 0, spd: def.spd * (1 + Math.min(0.25, dg * 0.015)), wx: x, wy: y, wT: 0, dmgAcc: 0, dmgT: 0, crit: false, gun: 0, ckey: o.ckey || null, spawnT: 0, kids: 0
    };
    e.phase = def.fire ? rndi(0, def.fire.every - 1) : 0;
    G.enemies.push(e); return e;
  },
  update(e, dt) {
    e.t += dt; if (e.flash > 0) e.flash -= dt * 7;
    if (e.dmgAcc > 0 && (e.dmgT -= dt) <= 0) { FX.num(e.x, e.y - e.r - 6, e.dmgAcc, e.crit); e.dmgAcc = 0; e.crit = false; e.dmgT = 0.16; }
    const def = e.def;
    if (def.passive || def.ai === 'none') return;
    const dx = P.x - e.x, dy = P.y - e.y, dist = Math.hypot(dx, dy) || 1, ux = dx / dist, uy = dy / dist;
    if (!e.aggro && P.alive && dist < (e.guard ? 700 : 900)) { e.aggro = true; if (e.guard) Game.alertNear(e.x, e.y, 900); }
    if (!P.alive) e.aggro = false;
    let tx = 0, ty = 0; const spd = e.spd;
    if (def.ai === 'turret' || def.ai === 'pylon') {
      e.gun += angDiff(e.gun, Math.atan2(dy, dx)) * Math.min(1, dt * 3); e.ring += dt * 0.5;
    } else if (!e.aggro) {
      const a = e.t * 0.35 + e.id, tx0 = e.hx + Math.cos(a) * 160, ty0 = e.hy + Math.sin(a * 1.3) * 160;
      const ddx = tx0 - e.x, ddy = ty0 - e.y, dd = Math.hypot(ddx, ddy) || 1; tx = ddx / dd * spd * 0.35; ty = ddy / dd * spd * 0.35;
    } else if (def.ai === 'swarm') {
      const a = Math.atan2(dy, dx) + Math.sin(e.t * 3 + e.id) * 0.45; tx = Math.cos(a) * spd; ty = Math.sin(a) * spd;
    } else if (def.ai === 'orbit') {
      const rad = clamp((dist - def.range) / 200, -1, 1); tx = (ux * rad - uy * e.side * 0.9) * spd; ty = (uy * rad + ux * e.side * 0.9) * spd;
    } else if (def.ai === 'strafe') {
      e.wT -= dt;
      if (e.wT <= 0 || d2(e.x, e.y, e.wx, e.wy) < 3600) { const a = rnd(TAU), r = rnd(180, 420); e.wx = P.x + Math.cos(a) * r; e.wy = P.y + Math.sin(a) * r; e.wT = rnd(1.2, 2.4); }
      const ddx = e.wx - e.x, ddy = e.wy - e.y, dd = Math.hypot(ddx, ddy) || 1; tx = ddx / dd * spd; ty = ddy / dd * spd;
    } else if (def.ai === 'advance') {
      if (dist > def.range) { tx = ux * spd; ty = uy * spd; } else { tx = -uy * e.side * spd * 0.4; ty = ux * e.side * spd * 0.4; }
    } else if (def.ai === 'keep') {
      const rad = clamp((dist - def.range) / 150, -1, 1); tx = (ux * rad - uy * e.side * 0.5) * spd; ty = (uy * rad + ux * e.side * 0.5) * spd;
    }
    if (!def.stat) {
      const f = Math.min(1, def.turn * dt); e.vx += (tx - e.vx) * f; e.vy += (ty - e.vy) * f;
      if (def.ai === 'swarm' && e.aggro) {
        SH.q(e.x, e.y, e.r * 2, TMP2);
        for (const o of TMP2) { if (o === e || o.rock || o.def.stat) continue; const ox = e.x - o.x, oy = e.y - o.y, od = ox * ox + oy * oy, rr2 = (e.r + o.r) ** 2; if (od < rr2 && od > 0.01) { const k = (1 - Math.sqrt(od / rr2)) * 240 * dt; e.vx += ox * k; e.vy += oy * k; } }
      }
      e.x += e.vx * dt; e.y += e.vy * dt;
      const sp = Math.hypot(e.vx, e.vy);
      const face = (e.aggro && (def.ai === 'orbit' || def.ai === 'keep' || def.ai === 'advance')) ? Math.atan2(dy, dx) : sp > 20 ? Math.atan2(e.vy, e.vx) : e.ang;
      e.ang += angDiff(e.ang, face) * Math.min(1, dt * 6);
    }
    // burst fire continuation
    if (e.burst > 0 && (e.burstT -= dt) <= 0) { e.burst--; e.burstT = 0.07; this.shoot(e, Math.atan2(dy, dx) + rnd(-0.06, 0.06), def.fire); }
    // contact
    if (P.alive && dist < e.r + P.r * 0.8) {
      if (def.stat) { const push = e.r + P.r * 0.8 - dist; P.x += ux * push; P.y += uy * push; P.vx += ux * 120; P.vy += uy * 120; }
      else if (P.inv <= 0) {
        Game.hurtPlayer(def.dmg * e.dmgM, e);
        if (def.kamikaze) Game.kill(e, { noReward: false, contact: true });
        else { e.vx -= ux * 420 / def.mass; e.vy -= uy * 420 / def.mass; P.vx += ux * 300; P.vy += uy * 300; }
      }
    }
    if (dist > 4600 && !e.boss && !e.mission && !e.guard && !e.sec) e.dead = true; // drifted far away
  },
  onTick(e, ev) {
    const f = e.def.fire;
    if (!f || !e.aggro || !P.alive) return;
    const dist2 = d2(e.x, e.y, P.x, P.y);
    if (dist2 > 1100 * 1100) return;
    let ok = false;
    if (f.on === 'snare') ok = ev.snare > 0; else if (f.on === 'beat') ok = ev.beat; else if (f.on === 'half') ok = ev.st % 8 === 0; else if (f.on === 'bar') ok = ev.down; else if (f.on === 'kick') ok = ev.kick > 0;
    if (!ok) return;
    e.fireN++;
    if ((e.fireN % f.every) !== e.phase) return;
    const a = Math.atan2(P.y - e.y, P.x - e.x);
    if (f.kind === 'aim') { const tt = Math.sqrt(dist2) / f.spd; this.shoot(e, Math.atan2(P.y + P.vy * tt * 0.5 - e.y, P.x + P.vx * tt * 0.5 - e.x), f); }
    else if (f.kind === 'burst') { e.burst = f.n; e.burstT = 0; }
    else if (f.kind === 'fan') for (let i = 0; i < f.n; i++) this.shoot(e, a + (i / (f.n - 1) - 0.5) * f.arc, f);
    else if (f.kind === 'ring') { e.ring += 0.31; for (let i = 0; i < f.n; i++) this.shoot(e, e.ring + i * TAU / f.n, f); }
    else if (f.kind === 'missile') for (let i = 0; i < f.n; i++) this.shoot(e, a + (i ? 0.7 : -0.7), f, true);
    if (e.elite && f.kind === 'aim') { this.shoot(e, a + 0.2, f); this.shoot(e, a - 0.2, f); }
  },
  shoot(e, a, f, missile) {
    if (G.eb.length > 420) return;
    const sp = f.spd * (1 + e.danger * 0.015), ox = Math.cos(a) * e.r * 0.8, oy = Math.sin(a) * e.r * 0.8;
    G.eb.push({ x: e.x + ox, y: e.y + oy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: missile ? 9 : 7, dmg: f.dmg * e.dmgM, life: missile ? 5 : 3.2, col: f.col, missile: !!missile, hp: missile ? 1 : 0, sp });
    if (missile) Sfx.play('whoosh', 0.12, 1.6, 0, 0.1);
  }
};

// ------------------------------------------------------------------ bosses
const Boss = {
  spawn(L) {
    const dg = Math.max(4, Math.round(L.ring * 1.05)), hm = hpMul(dg);
    const base = { bootleg: 5200, colossus: 9000, hydra: 7600, mute: 15000 }[L.boss] * hm / hpMul(4) * 1.1;
    const r = { bootleg: 105, colossus: 140, hydra: 58, mute: 170 }[L.boss];
    const b = Enemy.spawn('pylon', L.x + 500, L.y, { danger: dg, aggro: true });
    Object.assign(b, { def: { ...ETYPES.pylon, ai: 'boss', stat: 0, fire: null, mass: 50, dmg: 25, name: L.name }, boss: L.boss, L, r, hp: base, maxHp: base, phase: 1, cx: L.x, cy: L.y, oa: 0, deck: 0, spiral: 0, parts: [], muteBars: 0, shielded: false });
    A.boss(L.boss);
    if (L.boss === 'colossus') for (let i = 0; i < 6; i++) { const p = Enemy.spawn('sentinel', b.x, b.y, { danger: dg, aggro: true, hpx: 1.6 }); Object.assign(p, { def: { ...ETYPES.sentinel, ai: 'part', fire: null, stat: 1, mass: 99, name: 'Plate' }, part: 'plate', parent: b, slot: i, r: 34 }); b.parts.push(p); }
    if (L.boss === 'hydra') for (let i = 0; i < 14; i++) { const p = Enemy.spawn('sentinel', b.x - i * 50, b.y, { danger: dg, aggro: true, hpx: 0.9 }); Object.assign(p, { def: { ...ETYPES.sentinel, ai: 'part', fire: null, stat: 1, mass: 99, name: 'Segment' }, part: 'seg', parent: b, slot: i, r: 36 - i * 0.7 }); b.parts.push(p); }
    G.boss = b;
    return b;
  },
  update(b, dt) {
    b.t += dt; if (b.flash > 0) b.flash -= dt * 7; b.deck += dt * 2.6;
    if (b.dmgAcc > 0 && (b.dmgT -= dt) <= 0) { FX.num(b.x, b.y - b.r * 0.6, b.dmgAcc, b.crit); b.dmgAcc = 0; b.crit = false; b.dmgT = 0.16; }
    const dx = P.x - b.x, dy = P.y - b.y, dist = Math.hypot(dx, dy) || 1;
    const frac = b.hp / b.maxHp;
    if (b.phase === 1 && frac < (b.boss === 'mute' ? 0.66 : 0.5)) { b.phase = 2; this.phaseShift(b); }
    if (b.boss === 'mute' && b.phase === 2 && frac < 0.33) { b.phase = 3; this.phaseShift(b); }
    let tx, ty, spd;
    if (b.boss === 'hydra') {
      spd = b.phase > 1 ? 330 : 250;
      const a = Math.atan2(dy, dx) + Math.sin(b.t * 1.3) * 0.9;
      tx = Math.cos(a) * spd; ty = Math.sin(a) * spd;
      const f = Math.min(1, 1.6 * dt); b.vx += (tx - b.vx) * f; b.vy += (ty - b.vy) * f;
    } else {
      b.oa += dt * (b.phase > 1 ? 0.32 : 0.22);
      const keep = b.boss === 'colossus' ? 360 : 440, ox = b.cx + Math.cos(b.oa) * 360, oy = b.cy + Math.sin(b.oa) * 360;
      const wx = lerp(ox, P.x - dx / dist * keep, 0.5), wy = lerp(oy, P.y - dy / dist * keep, 0.5);
      tx = (wx - b.x) * 0.9; ty = (wy - b.y) * 0.9; const f = Math.min(1, 1.2 * dt); b.vx += (tx - b.vx) * f; b.vy += (ty - b.vy) * f;
    }
    b.x += b.vx * dt; b.y += b.vy * dt;
    b.ang += angDiff(b.ang, b.boss === 'hydra' ? Math.atan2(b.vy, b.vx) : Math.atan2(dy, dx)) * Math.min(1, dt * (b.boss === 'hydra' ? 5 : 1.5));
    // parts
    if (b.boss === 'colossus') {
      let alive = 0;
      for (const p of b.parts) { if (p.dead) continue; alive++; const a = b.t * 0.55 + p.slot * TAU / 6; p.x = b.x + Math.cos(a) * 210; p.y = b.y + Math.sin(a) * 210; p.ang = a; p.t += dt; if (p.flash > 0) p.flash -= dt * 7; }
      b.shielded = alive >= 3;
    } else if (b.boss === 'hydra') {
      let prev = b;
      for (const p of b.parts) {
        if (p.flash > 0) p.flash -= dt * 7; p.t += dt;
        const ddx = p.x - prev.x, ddy = p.y - prev.y, dd = Math.hypot(ddx, ddy) || 1, sp = (prev === b ? b.r : prev.r) + p.r - 18;
        if (dd > sp) { p.x = prev.x + ddx / dd * sp; p.y = prev.y + ddy / dd * sp; }
        p.ang = Math.atan2(prev.y - p.y, prev.x - p.x);
        if (P.alive && P.inv <= 0 && d2(p.x, p.y, P.x, P.y) < (p.r + P.r * 0.7) ** 2) Game.hurtPlayer(14 * b.dmgM, p);
        if (!p.dead) prev = p;
      }
    }
    if (P.alive && dist < b.r + P.r * 0.7) { if (P.inv <= 0) Game.hurtPlayer(24 * b.dmgM, b); P.vx += dx / dist * 500; P.vy += dy / dist * 500; }
  },
  phaseShift(b) {
    FX.ring(b.x, b.y, b.r, b.r * 5, 0.7, '#ffffff', 8); G.shake = Math.max(G.shake, 0.8); Sfx.play('impact', 0.6);
    UI.banner(b.phase === 3 ? 'LAST WORD' : 'PHASE 2', b.def.name + (b.phase === 3 ? ' is out of patience' : ' turns it up'), '#ff4b3e');
    if (b.boss === 'mute' && b.phase === 2) { b.muteBars = 8; Music.setMute(true); UI.toast('The Mute silenced the music — keep the beat from the pulse bar!', 'red'); }
  },
  beam(b, x, y, ang, len, sweep, warn, dur, col, w) { G.beams.push({ x, y, ang, len, sweep, warn, dur, t: 0, col: col || '#ff3d6a', w: w || 26, dmg: 22 * b.dmgM, hitT: 0, owner: b }); },
  onTick(b, ev) {
    if (!P.alive) return;
    const a = Math.atan2(P.y - b.y, P.x - b.x), f = { spd: 300, dmg: 12, col: '#ff3d6a' };
    const sh = (ang, spd, col, big) => { if (G.eb.length < 460) G.eb.push({ x: b.x + Math.cos(ang) * b.r * 0.7, y: b.y + Math.sin(ang) * b.r * 0.7, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, r: big ? 11 : 8, dmg: (big ? 16 : 11) * b.dmgM, life: 4, col: col || '#ff3d6a', missile: false, hp: 0, sp: spd }); };
    if (b.boss === 'bootleg') {
      const c = '#ffb02e';
      if (ev.beat && ev.g % 8 === 0) for (const s of [-1, 1]) { const px = b.x + Math.cos(b.ang + s * 1.3) * 60, py = b.y + Math.sin(b.ang + s * 1.3) * 60, aa = Math.atan2(P.y - py, P.x - px); for (const o of [-0.12, 0, 0.12]) if (G.eb.length < 460) G.eb.push({ x: px, y: py, vx: Math.cos(aa + o) * 420, vy: Math.sin(aa + o) * 420, r: 8, dmg: 11 * b.dmgM, life: 3, col: c, sp: 420 }); }
      if (ev.down && ev.bar % 2 === 0) { for (const s of [-1, 1]) this.beam(b, b.x, b.y, a + s * 0.75, 1500, -s * 0.85 / Music.spb, Music.spb, Music.spb, '#ffb02e', 30); Sfx.play('siren', 0.2, 1.4); }
      if (ev.down && ev.bar % 4 === 1 && G.enemies.filter(e => e.type === 'raider' && !e.dead).length < 4) for (let i = 0; i < 2; i++) Enemy.spawn('raider', b.x + rnd(-80, 80), b.y + rnd(-80, 80), { danger: b.danger, aggro: true });
      if (b.phase > 1 && ev.g % 2 === 0) { b.spiral += 0.37; sh(b.spiral, 250, c); sh(b.spiral + PI, 250, c); }
    } else if (b.boss === 'colossus') {
      const ringN = 24, gap = rndi(0, ringN - 1);
      const wave = () => { const off = rnd(TAU); for (let i = 0; i < ringN; i++) { const k = (i - gap + ringN) % ringN; if (k < 4) continue; sh(off + i * TAU / ringN, 230, '#ff3d6a', true); } };
      if (ev.down) wave();
      if (b.phase > 1 && ev.st === 8) wave();
      if (ev.down && ev.bar % 2 === 1) for (let i = 0; i < 4; i++) Enemy.spawn('mite', b.x + rnd(-60, 60), b.y + rnd(-60, 60), { danger: b.danger, aggro: true });
      if (b.phase > 1 && ev.snare) for (const o of [-0.15, 0, 0.15]) sh(a + o, 380);
    } else if (b.boss === 'hydra') {
      const alive = b.parts.filter(p => !p.dead);
      if (ev.st % 2 === 0 && alive.length) { const p = alive[(ev.g >> 1) % alive.length]; for (const s of [-1, 1]) { const aa = p.ang + s * PI / 2; if (G.eb.length < 460) G.eb.push({ x: p.x, y: p.y, vx: Math.cos(aa) * 240, vy: Math.sin(aa) * 240, r: 8, dmg: 10 * b.dmgM, life: 3.5, col: '#b6ff5a', sp: 240 }); if (b.phase > 1) { const ab = aa + s * 0.4; G.eb.push({ x: p.x, y: p.y, vx: Math.cos(ab) * 200, vy: Math.sin(ab) * 200, r: 8, dmg: 10 * b.dmgM, life: 3.5, col: '#b6ff5a', sp: 200 }); } } }
      if (ev.down && ev.bar % 2 === 0) { this.beam(b, b.x, b.y, a, 1400, 0, Music.spb, Music.spb * 0.6, '#d6ff5a', 34); Sfx.play('siren', 0.2, 1.2); }
      if (b.phase > 1 && ev.snare) for (const o of [-0.3, -0.1, 0.1, 0.3]) sh(a + o, 360, '#d6ff5a');
    } else if (b.boss === 'mute') {
      if (b.muteBars > 0 && ev.down) { b.muteBars--; if (!b.muteBars) { Music.setMute(false); UI.toast('The beat is back — finish it!', 'yellow'); } }
      const ph = b.phase;
      if (ev.beat && (ph !== 2 || b.muteBars === 0)) { b.spiral += 0.21; const n = ph === 3 ? 16 : 12; for (let i = 0; i < n; i++) sh(b.spiral + i * TAU / n, 210 + ph * 20); }
      if (ph >= 2 && ev.st % (ph === 3 ? 1 : 2) === 0) { b.oa2 = (b.oa2 || 0) + 0.29; for (let k = 0; k < 4; k++) sh(b.oa2 + k * PI / 2, 260, '#ff9ab0'); }
      if (ev.down && ev.bar % (ph === 3 ? 1 : 2) === 0) { for (const s of [-1, 0, 1]) this.beam(b, b.x, b.y, a + s * 0.5, 1600, s * 0.4 / Music.spb, Music.spb, Music.spb * 0.75, '#ff3d6a', 30); Sfx.play('siren', 0.2); }
      if (ev.down && ph >= 2 && G.enemies.length < 60) for (let i = 0; i < (ph === 3 ? 3 : 2); i++) Enemy.spawn(chance(0.5) ? 'mite' : 'drone', b.x + rnd(-120, 120), b.y + rnd(-120, 120), { danger: b.danger, aggro: true });
    }
  }
};

// ------------------------------------------------------------------ weapons
const Weapons = {
  lvMul(id) { return 1 + 0.24 * ((Save.d.wlv[id] || 1) - 1); },
  perShot(id, every, count) { const w = WEAPONS[id]; return w.dps * this.lvMul(id) * P.st.dmg * (G.drop.on ? 1.75 : 1) * Music.s16 * every / Math.max(1, count); },
  fireP(ev) {
    const id = Save.d.prim, w = WEAPONS[id], lv = Save.d.wlv[id] || 1, st = P.st, every = Math.max(1, G.drop.on ? w.every / 2 : w.every);
    const a = P.aim, nx = Math.cos(a), ny = Math.sin(a), px = -ny, py = nx, ox = P.x + nx * 26, oy = P.y + ny * 26;
    const extra = st.extra + (Save.d.ship === 'bus' ? 1 : 0);
    if (id === 'blaster') {
      const barrels = (lv >= 5 ? 3 : lv >= 3 ? 2 : 1) + extra, dmg = this.perShot(id, every, barrels);
      for (let i = 0; i < barrels; i++) { const off = (i - (barrels - 1) / 2), aa = a + off * 0.07; this.bullet(ox + px * off * 9, oy + py * off * 9, aa, w.speed, dmg, w.col, 'bolt', w.life); }
    } else if (id === 'spread') {
      const n = 5 + lv + extra * 2, dmg = this.perShot(id, every, n * 0.55);
      for (let i = 0; i < n; i++) this.bullet(ox, oy, a + (i / (n - 1) - 0.5) * (0.55 + lv * 0.03) + rnd(-0.03, 0.03), w.speed * rnd(0.85, 1.1), dmg, w.col, 'pellet', w.life, { kb: 140 });
      FX.glow(ox, oy, 46, w.col, 0.12);
    } else if (id === 'laser') {
      const range = w.range + lv * 40, beams = (lv >= 5 ? 2 : 1) + extra, dmg = this.perShot(id, every, beams * 0.7);
      for (let i = 0; i < beams; i++) this.laser(ox, oy, a + (i - (beams - 1) / 2) * 0.09, range, dmg, w.col);
    } else if (id === 'cannon') {
      const n = 1 + extra, dmg = this.perShot(id, every, n * 0.8);
      for (let i = 0; i < n; i++) this.bullet(ox, oy, a + (i - (n - 1) / 2) * 0.12, w.speed, dmg, w.col, 'shell', w.life, { aoe: 120 + lv * 14, kb: 260 });
      G.shake = Math.max(G.shake, 0.12);
    }
    P.spk = 1; if (Save.d.ship === 'lowrider') P.hop = 1;
    G.stats.shots++;
  },
  bullet(x, y, a, spd, dmg, col, kind, life, o) {
    if (G.pb.length > 520) return;
    const st = P.st, crit = Math.random() < st.crit;
    const b = { x, y, vx: Math.cos(a) * spd + P.vx * 0.3, vy: Math.sin(a) * spd + P.vy * 0.3, r: kind === 'shell' ? 11 : kind === 'pellet' ? 6 : 7, dmg: dmg * (crit ? st.critMul : 1), crit, col: crit ? '#ffffff' : col, kind, life, max: life, pierce: st.pierce, bounce: st.bounce, hit: null, aoe: 0, kb: 60, tg: null };
    if (o) Object.assign(b, o);
    if (st.split > 0 && kind === 'bolt' && Math.random() < st.split) { for (const s of [-0.18, 0.18]) this.bullet(x, y, a + s, spd, dmg * 0.6, col, kind, life); }
    G.pb.push(b); return b;
  },
  laser(x, y, a, range, dmg, col) {
    const ex = x + Math.cos(a) * range, ey = y + Math.sin(a) * range;
    let len = range;
    SH.q((x + ex) / 2, (y + ey) / 2, range / 2 + 40, TMP);
    for (const r of TMP) if (r.rock) { const d = segD2(r.x, r.y, x, y, ex, ey); if (d < r.r * r.r) { const t = Math.max(0, ((r.x - x) * Math.cos(a) + (r.y - y) * Math.sin(a)) - r.r * 0.6); if (t < len) len = t; } }
    const lx = x + Math.cos(a) * len, ly = y + Math.sin(a) * len;
    for (const e of TMP) {
      if (e.dead) continue;
      if (segD2(e.x, e.y, x, y, lx, ly) < (e.r + 9) ** 2) {
        if (e.rock) { Game.hitRock(e, dmg); continue; }
        const crit = Math.random() < P.st.crit; Game.damage(e, dmg * (crit ? P.st.critMul : 1), crit, { kb: 30, fromX: x, fromY: y });
      }
    }
    G.beams.push({ x, y, ang: a, len, sweep: 0, warn: 0, dur: 0.09, t: 0, col, w: 9, dmg: 0, player: true });
    FX.glow(lx, ly, 26, col, 0.1);
  },
  fireS(ev) {
    const id = Save.d.sec; if (!id) return;
    const w = WEAPONS[id], lv = Save.d.wlv[id] || 1, st = P.st;
    if (id === 'seekers') {
      const n = 2 + Math.floor(lv / 2), dmg = this.perShot(id, 8, n);
      for (let i = 0; i < n; i++) { const aa = P.ang + PI + (i - (n - 1) / 2) * 0.5; this.bullet(P.x, P.y, aa, 260, dmg, w.col, 'missile', 3, { turn: 5.2, acc: 1400, maxSp: w.speed + lv * 30, aoe: 60, kb: 80, pierce: 0 }); }
    } else if (id === 'woofer') {
      const R = w.radius + lv * 18, dmg = w.dps * this.lvMul(id) * st.dmg * Music.spb * 0.95 * (G.drop.on ? 1.75 : 1);
      FX.ring(P.x, P.y, 26, R, 0.3, w.col, 6); P.spk = 1.4;
      SH.q(P.x, P.y, R, TMP);
      for (const e of TMP) if (!e.dead && !e.rock && !e.def.passive && d2(e.x, e.y, P.x, P.y) < (R + e.r) ** 2) Game.damage(e, dmg, false, { kb: 380, fromX: P.x, fromY: P.y });
    }
  },
  vinylTick() {
    const id = 'vinyl'; if (Save.d.sec !== id) return;
    const lv = Save.d.wlv[id] || 1, n = 2 + Math.floor((lv - 1) / 2), R = WEAPONS.vinyl.radius + lv * 6, dmg = this.perShot(id, 2, n * 0.5);
    for (let i = 0; i < n; i++) {
      const a = P.vinylA + i * TAU / n, x = P.x + Math.cos(a) * R, y = P.y + Math.sin(a) * R;
      SH.q(x, y, 24, TMP);
      for (const e of TMP) if (!e.dead && d2(e.x, e.y, x, y) < (e.r + 15) ** 2) { if (e.rock) Game.hitRock(e, dmg); else { Game.damage(e, dmg, false, { kb: 120, fromX: x, fromY: y }); FX.sparks(x, y, 2, '#ffffff', undefined, 0, 220); } }
    }
  },
  droneTick() {
    const n = P.st.drones; if (!n) return;
    for (let i = 0; i < n; i++) {
      const a = P.droneA + i * TAU / n, x = P.x + Math.cos(a) * 56, y = P.y + Math.sin(a) * 56, t = Game.findTarget(x, y, 650);
      if (t) this.bullet(x, y, Math.atan2(t.y - y, t.x - x), 1200, Game.primaryDps() * 0.28 * Music.spb, '#ff5fa2', 'bolt', 0.6, { pierce: 0 });
    }
  },
  update(dt) {
    const a = G.pb;
    for (let i = a.length - 1; i >= 0; i--) {
      const b = a[i]; b.life -= dt;
      if (b.kind === 'missile') {
        if (!b.tg || b.tg.dead) b.tg = Game.findTarget(b.x, b.y, 800);
        const sp = Math.min(b.maxSp, Math.hypot(b.vx, b.vy) + b.acc * dt); let cur = Math.atan2(b.vy, b.vx);
        if (b.tg) cur += clamp(angDiff(cur, Math.atan2(b.tg.y - b.y, b.tg.x - b.x)), -b.turn * dt, b.turn * dt);
        b.vx = Math.cos(cur) * sp; b.vy = Math.sin(cur) * sp;
        if (Math.random() < 0.5) FX.glow(b.x, b.y, 10, '#ffb08a', 0.25, 0, 0, 1);
      }
      if (G.grav) Game.applyGrav(b, dt, 0.6);
      b.x += b.vx * dt; b.y += b.vy * dt;
      let dead = b.life <= 0;
      if (!dead) {
        SH.q(b.x, b.y, b.r + 10, TMP);
        for (let k = 0; k < TMP.length; k++) {
          const e = TMP[k]; if (e.dead) continue;
          const rr2 = (e.r + b.r) ** 2; if (d2(e.x, e.y, b.x, b.y) > rr2) continue;
          if (b.hit && b.hit.indexOf(e.id) >= 0) continue;
          if (e.rock) { Game.hitRock(e, b.dmg); FX.sparks(b.x, b.y, 3, '#d9c7a8', Math.atan2(-b.vy, -b.vx), 0.9, 200); dead = true; break; }
          Game.damage(e, b.dmg, b.crit, { kb: b.kb, fromX: b.x - b.vx * 0.05, fromY: b.y - b.vy * 0.05 });
          FX.sparks(b.x, b.y, 3, b.col, Math.atan2(-b.vy, -b.vx), 0.8, 240);
          if (b.bounce > 0) {
            b.bounce--; const nt = Game.findTarget(b.x, b.y, 420, e);
            if (nt) { const sp = Math.hypot(b.vx, b.vy), na = Math.atan2(nt.y - b.y, nt.x - b.x); b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp; b.life = Math.max(b.life, 0.4); }
            (b.hit || (b.hit = [])).push(e.id); continue;
          }
          if (b.pierce > 0) { b.pierce--; (b.hit || (b.hit = [])).push(e.id); continue; }
          dead = true; break;
        }
        // shoot down enemy missiles
        if (!dead) for (let k = 0; k < G.eb.length; k++) { const m = G.eb[k]; if (m.missile && m.hp > 0 && d2(m.x, m.y, b.x, b.y) < (m.r + b.r + 4) ** 2) { m.hp = 0; m.life = 0; FX.explode(m.x, m.y, 8, '#ff7a1a'); dead = b.pierce <= 0; break; } }
      }
      if (dead) {
        if (b.aoe) { FX.explode(b.x, b.y, b.aoe * 0.22, b.col); FX.ring(b.x, b.y, 10, b.aoe, 0.25, b.col, 4); Game.aoe(b.x, b.y, b.aoe, b.dmg * 0.7, b.kb); Sfx.play('boomS', 0.25, rnd(0.9, 1.2)); }
        a[i] = a[a.length - 1]; a.pop();
      }
    }
    // enemy bullets
    const e = G.eb;
    for (let i = e.length - 1; i >= 0; i--) {
      const b = e[i]; b.life -= dt;
      if (b.missile && P.alive) {
        let cur = Math.atan2(b.vy, b.vx); cur += clamp(angDiff(cur, Math.atan2(P.y - b.y, P.x - b.x)), -1.7 * dt, 1.7 * dt);
        const sp = Math.min(b.sp * 1.6, Math.hypot(b.vx, b.vy) + 90 * dt); b.vx = Math.cos(cur) * sp; b.vy = Math.sin(cur) * sp;
        if (Math.random() < 0.4) FX.glow(b.x, b.y, 9, '#ff7a1a', 0.22, 0, 0, 1);
      }
      if (G.grav) Game.applyGrav(b, dt, 0.6);
      b.x += b.vx * dt; b.y += b.vy * dt;
      let dead = b.life <= 0;
      if (!dead && P.alive && d2(b.x, b.y, P.x, P.y) < (b.r + P.r * 0.55) ** 2) {
        if (P.inv <= 0) { Game.hurtPlayer(b.dmg, null); dead = true; FX.sparks(b.x, b.y, 6, b.col, undefined, 0, 220); }
        else if (P.dashT > 0 && !b.grazed) { b.grazed = true; Game.addHype(0.6); }
      }
      if (!dead && (i & 1) === (G.frame & 1)) {
        SH.q(b.x, b.y, b.r + 4, TMP2);
        for (const r of TMP2) if (r.rock && d2(r.x, r.y, b.x, b.y) < (r.r + b.r) ** 2) { dead = true; FX.sparks(b.x, b.y, 3, b.col, undefined, 0, 140); break; }
      }
      if (dead) { e[i] = e[e.length - 1]; e.pop(); }
    }
    // beams
    for (let i = G.beams.length - 1; i >= 0; i--) {
      const bm = G.beams[i]; bm.t += dt;
      if (bm.owner && !bm.owner.dead) { bm.x = bm.owner.x; bm.y = bm.owner.y; }
      if (bm.t > bm.warn) {
        bm.ang += bm.sweep * dt;
        if (!bm.player && P.alive && (bm.hitT -= dt) <= 0 && P.inv <= 0) {
          const ex = bm.x + Math.cos(bm.ang) * bm.len, ey = bm.y + Math.sin(bm.ang) * bm.len;
          if (segD2(P.x, P.y, bm.x, bm.y, ex, ey) < (bm.w * 0.5 + P.r * 0.5) ** 2) { Game.hurtPlayer(bm.dmg, null); bm.hitT = 0.3; }
        }
      }
      if (bm.t > bm.warn + bm.dur || (bm.owner && bm.owner.dead)) G.beams.splice(i, 1);
    }
  }
};

// ------------------------------------------------------------------ pickups
const Loot = {
  spawn(kind, x, y, val, o) {
    if (G.pickups.length > 260 && (kind === 'bar' || kind === 'note')) return null;
    const a = rnd(TAU), s = rnd(60, 220);
    const p = { kind, x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, val, life: kind === 'tape' || kind === 'master' ? 1e9 : 32, r: kind === 'tape' || kind === 'master' ? 16 : 9, t: rnd(10), mag: false, sec: null, key: null };
    if (o) Object.assign(p, o);
    G.pickups.push(p); return p;
  },
  drop(x, y, bars, xp, o = {}) {
    let b = Math.round(bars);
    const packs = [[25, 'big'], [5, 'mid'], [1, 'small']]; let n = 0;
    for (const [v] of packs) while (b >= v && n < 9) { this.spawn('bar', x, y, v); b -= v; n++; }
    const notes = Math.min(6, Math.max(1, Math.ceil(xp / 6)));
    for (let i = 0; i < notes; i++) this.spawn('note', x, y, xp / notes);
    if (o.repair) this.spawn('repair', x, y, 0.25);
    if (o.hype) this.spawn('hype', x, y, 25);
  },
  update(dt) {
    const a = G.pickups, st = P.st, mag = st.magnet;
    for (let i = a.length - 1; i >= 0; i--) {
      const p = a[i]; p.t += dt; p.life -= dt;
      if (p.life <= 0) { a[i] = a[a.length - 1]; a.pop(); continue; }
      const k = Math.exp(-2.2 * dt); p.vx *= k; p.vy *= k;
      if (P.alive) {
        const dx = P.x - p.x, dy = P.y - p.y, dd = dx * dx + dy * dy;
        if (!p.mag && (dd < (p.kind === 'tape' || p.kind === 'master' ? 130 : mag) ** 2 || (p.t > 4 && dd < 820 * 820 && p.kind !== 'tape' && p.kind !== 'master'))) p.mag = true;
        if (p.mag) { const d = Math.sqrt(dd) || 1, acc = 2800; p.vx += dx / d * acc * dt; p.vy += dy / d * acc * dt; const sp = Math.hypot(p.vx, p.vy); if (sp > 1500) { p.vx *= 1500 / sp; p.vy *= 1500 / sp; } }
        if (dd < (P.r + p.r + 6) ** 2) { Game.collect(p); a[i] = a[a.length - 1]; a.pop(); continue; }
      }
      if (G.grav) Game.applyGrav(p, dt, 0.4);
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
  }
};
