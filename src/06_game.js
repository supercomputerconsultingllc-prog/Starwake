// =====================================================================
//  GAME — state, flow, combat rules, progression, missions, saving
// =====================================================================
const SHIPS = {
  boombox: { name: 'The Boombox', desc: 'Balanced street cruiser. Its speakers bump with every kick.', cost: 0, hp: 100, sh: 50, speed: 430, handling: 7, dmg: 1, r: 20 },
  lowrider: { name: 'The Lowrider', desc: 'Fast and slick, with an extra dash charge. Hops on every shot.', cost: 3000, hp: 82, sh: 45, speed: 525, handling: 8.5, dmg: 1, charges: 1, r: 19 },
  bus: { name: 'The Tour Bus', desc: 'Heavy armor. Every weapon fires one extra projectile.', cost: 5000, hp: 170, sh: 70, speed: 370, handling: 5.2, dmg: 1, armor: 0.12, r: 24 },
  mic: { name: 'The Golden Mic', desc: 'Glass cannon: +30% damage and +10% crit chance.', cost: 8000, hp: 76, sh: 40, speed: 485, handling: 8, dmg: 1.3, crit: 0.1, r: 18 }
};
const UPGRADES = {
  hull: { name: 'Hull plating', desc: '+22 max hull', max: 8, base: 160, icon: 'heart' },
  shield: { name: 'Shield emitter', desc: '+16 shield and faster recharge', max: 8, base: 180, icon: 'shield' },
  engine: { name: 'Thrusters', desc: '+5.5% speed and handling', max: 8, base: 170, icon: 'rocket' },
  dash: { name: 'Dash coils', desc: 'Faster dash recharge; extra charge at levels 2 and 5', max: 6, base: 220, icon: 'boost' },
  magnet: { name: 'Loot magnet', desc: '+22% pickup range', max: 6, base: 120, icon: 'magnet' },
  amp: { name: 'Amplifier', desc: '+8% damage on everything', max: 10, base: 240, icon: 'speaker' },
  hype: { name: 'Hype engine', desc: '+10% hype gain and longer drops', max: 6, base: 260, icon: 'drop' }
};
const PERKS = [
  { id: 'heavy', name: 'Heavy bars', desc: '+18% damage', icon: 'fire', rar: 0, max: 8 },
  { id: 'multi', name: 'Double track', desc: '+1 projectile on every shot', icon: 'split', rar: 2, max: 2 },
  { id: 'pierce', name: 'Piercing verse', desc: 'Shots pierce one more enemy', icon: 'pierce', rar: 1, max: 3 },
  { id: 'ricochet', name: 'Ricochet rhymes', desc: 'Shots bounce to one more enemy', icon: 'arrow', rar: 1, max: 3 },
  { id: 'crit', name: 'Punchlines', desc: '+8% crit chance and harder crits', icon: 'star', rar: 0, max: 5 },
  { id: 'thick', name: 'Thick skin', desc: '+25 max hull and a full repair', icon: 'heart', rar: 0, max: 6 },
  { id: 'field', name: 'Force field', desc: '+20 shield and faster regen', icon: 'shield', rar: 0, max: 5 },
  { id: 'magnet', name: 'Magnet drip', desc: '+35% pickup range', icon: 'magnet', rar: 0, max: 3 },
  { id: 'hypeman', name: 'Hype man', desc: '+25% hype gain', icon: 'mic', rar: 0, max: 4 },
  { id: 'encore', name: 'Encore', desc: 'Dash recharges 15% faster', icon: 'boost', rar: 0, max: 3 },
  { id: 'speed', name: 'Smooth flow', desc: '+10% move speed', icon: 'rocket', rar: 0, max: 3 },
  { id: 'ear', name: 'Golden ear', desc: 'Wider perfect-dash timing and stronger perfect blasts', icon: 'eye', rar: 1, max: 3 },
  { id: 'chain', name: 'Gold chain', desc: '+25% bars from loot', icon: 'chain', rar: 0, max: 4 },
  { id: 'vamp', name: 'Sample clearance', desc: 'Kills restore 2% hull', icon: 'plus', rar: 1, max: 3 },
  { id: 'dancers', name: 'Backup dancers', desc: 'A drone orbits you and fires on the beat', icon: 'drone', rar: 2, max: 3 },
  { id: 'bass', name: 'Bass drop', desc: 'Kills explode and hurt nearby enemies', icon: 'wave', rar: 1, max: 3 },
  { id: 'freestyle', name: 'Freestyle', desc: '12% chance for blaster bolts to split', icon: 'split', rar: 1, max: 3 },
  { id: 'armor', name: 'Bulletproof', desc: 'Take 8% less damage', icon: 'shield', rar: 1, max: 4 },
  { id: 'feedback', name: 'Feedback loop', desc: 'When your shield breaks, release a shockwave', icon: 'bolt', rar: 1, max: 1 },
  { id: 'extended', name: 'Extended mix', desc: 'Drops last 2 bars longer', icon: 'drop', rar: 1, max: 3 }
];
const RAR = [{ name: 'Common', col: '#fff3dc', w: 60 }, { name: 'Rare', col: '#3ec6ff', w: 30 }, { name: 'Legendary', col: '#ffd23f', w: 10 }];
const WANTED = ['Bootleg Barry', 'Static Steve', 'Lil Feedback', 'Big Hiss', 'Captain Crackle', 'Muffled Mike', 'DJ Off-Beat', 'The Pirate Prince', 'Count Distortion', 'Silent Sal', 'Knockoff Kenny', 'Dead Air Dana'];
const ADLIBS = ['SHEESH!', 'SKRRT!', 'YEAH!', "LET'S GO!", 'WOO!', 'OKAY!', 'AYY!', 'BIG TUNE!', 'BARS!', 'NO CAP!', 'TOO CLEAN!', 'ENCORE!'];
const PENTA = [0, 3, 5, 7, 10];
const UNLOCKS = { bootleg: 'trap', colossus: 'gfunk', hydra: 'drill' };

const CFG_KEY = 'cosmic-cypher-cfg';
const Cfg = Object.assign({ music: 0.8, sfx: 0.8, quality: 'auto', shake: DEV.reduced ? 0.3 : 1, auto: true, fps: false }, Store.get(CFG_KEY) || {});
const saveCfg = () => Store.set(CFG_KEY, Cfg);

const Save = {
  d: null, key: 'cosmic-cypher-save-v1',
  fresh(seed) {
    return { v: 1, seed, t: Date.now(), bars: 150, xp: 0, lvl: 1, perks: {}, up: { hull: 0, shield: 0, engine: 0, dash: 0, magnet: 0, amp: 0, hype: 0 },
      ship: 'boombox', ships: ['boombox'], paint: 'classic', paints: ['classic'], trail: 'ion', trails: ['ion'], prim: 'blaster', sec: null, wlv: { blaster: 1 },
      liberated: { '0,0': 1 }, visited: { '0,0': 1 }, stations: { '0,0': 1 }, scanned: {}, crates: {}, tapes: {}, bosses: {}, masters: 0,
      tracks: { boombap: [101, 102], lofi: [201, 202], trap: [301, 302], gfunk: [401, 402], drill: [501, 502] }, radioOn: ['boombap', 'lofi'], radio: 'boombap',
      missions: [], mid: 0, track: -1, pos: null, home: '0,0', stats: { kills: 0, deaths: 0, perfects: 0, drops: 0, play: 0, maxCombo: 0, liberated: 0, jobs: 0 }, tut: {}, intro: false, ended: false };
  },
  load() { const d = Store.get(this.key); return d && d.v === 1 && d.seed !== undefined ? d : null; },
  write() {
    if (!this.d || this.d.demo) return;
    this.d.t = Date.now();
    if (P && P.alive && (G.state === 'play' || G.state === 'station')) this.d.pos = { x: Math.round(P.x), y: Math.round(P.y) };
    Store.set(this.key, this.d);
  }
};

const G = {
  state: 'boot', time: 0, frame: 0, enemies: [], rocks: [], pb: [], eb: [], pickups: [], fx: [], rings: [], texts: [], beams: [], portals: [],
  eid: 0, boss: null, arena: null, danger: 1, zone: 0, sec: null, shake: 0, hurt: 0, hitstop: 0, drop: { on: false, pending: false },
  hype: 0, hypeFull: false, combo: 0, comboT: 0, stats: { kills: 0, perfects: 0, shots: 0 }, grav: null, spawnT: 10, streamT: 0, saveT: 25, missT: 0,
  pulse: 0, snare: 0, beatFlash: 0, near: null, lastEv: null, levels: 0, deadT: 0, libFx: [], warpT: 0, scan: null, objective: null, objT: 0, hintT: 0, lairMsgT: 0, introT: 0, zoneShown: -1, offers: {}, scanT: 0, waypoint: null, flash: 0
};

const Game = {
  // ---------------------------------------------------------------- setup
  newGame() {
    const seed = (Math.random() * 4e9) >>> 0;
    Save.d = Save.fresh(seed);
    World.init(seed);
    const h = World.info(0, 0).station; Save.d.pos = { x: h.x, y: h.y + 320 };
    this.start();
    UI.showIntro();
  },
  continueGame(d) {
    Save.d = d; World.init(d.seed);
    if (!d.pos) { const h = World.info(0, 0).station; d.pos = { x: h.x, y: h.y + 320 }; }
    this.start();
  },
  start() {
    Object.assign(G, { enemies: [], rocks: [], pb: [], eb: [], pickups: [], fx: [], rings: [], texts: [], beams: [], portals: [], boss: null, arena: null, hype: 0, hypeFull: false, combo: 0, drop: { on: false, pending: false }, levels: 0, libFx: [], spawnT: 12, near: null, zoneShown: -1 });
    World.active.clear();
    Player.create(Save.d.pos.x, Save.d.pos.y);
    G.state = 'play';
    Music.setMute(false); Music.muffle(false);
    const sid = Save.d.radioOn.includes(Save.d.radio) ? Save.d.radio : 'boombap';
    Music.play(sid, Save.d.tracks[sid][0]);
    World.stream(P.x, P.y); this.sectorCheck();
    Cam.snap();
    UI.showHud(true);
    this.refreshObjective();
  },
  computeStats() {
    const d = Save.d, sh = SHIPS[d.ship] || SHIPS.boombox, up = d.up, n = k => d.perks[k] || 0;
    const st = {
      maxHp: sh.hp + up.hull * 22 + n('thick') * 25, maxSh: sh.sh + up.shield * 16 + n('field') * 20,
      shRegen: 9 + up.shield * 2 + n('field') * 3, shDelay: Math.max(1.2, 3 - n('field') * 0.4),
      speed: sh.speed * (1 + up.engine * 0.055 + n('speed') * 0.1), handling: sh.handling * (1 + up.engine * 0.04),
      dashSpeed: 1250 * (1 + up.engine * 0.03), dashCD: Math.max(0.45, 1.15 * (1 - up.dash * 0.07) * (1 - n('encore') * 0.15)),
      charges: 1 + (up.dash >= 2 ? 1 : 0) + (up.dash >= 5 ? 1 : 0) + (sh.charges || 0),
      magnet: 185 * (1 + up.magnet * 0.22 + n('magnet') * 0.35), dmg: sh.dmg * (1 + up.amp * 0.08) * (1 + n('heavy') * 0.18),
      crit: 0.05 + n('crit') * 0.08 + (sh.crit || 0), critMul: 2 + n('crit') * 0.15,
      pierce: n('pierce'), bounce: n('ricochet'), extra: n('multi'), split: n('freestyle') * 0.12,
      hypeGain: 1 + up.hype * 0.1 + n('hypeman') * 0.25, dropBars: 8 + Math.floor(up.hype / 2) + n('extended') * 2,
      heal: n('vamp') * 0.02, bars: 1 + n('chain') * 0.25, drones: Math.min(3, n('dancers')), splash: n('bass'),
      golden: n('ear') * 0.035, armor: Math.min(0.5, (sh.armor || 0) + n('armor') * 0.08), feedback: n('feedback')
    };
    st.cruise = Math.max(1700, st.speed * 3.8);
    P.st = st; P.r = sh.r;
    P.hp = Math.min(P.hp, st.maxHp); P.sh = Math.min(P.sh, st.maxSh);
  },
  primaryDps() { const id = Save.d.prim; return WEAPONS[id].dps * Weapons.lvMul(id) * P.st.dmg; },
  weaponRange() { const id = Save.d.prim, lv = Save.d.wlv[id] || 1; return id === 'laser' ? 600 + lv * 40 : id === 'spread' ? 480 : id === 'cannon' ? 760 : 800; },
  comboMul() { return 1 + Math.min(4, Math.floor(G.combo / 5) * 0.25); },
  findTarget(x, y, range, excl) {
    let best = null, bd = range * range;
    for (const e of G.enemies) { if (e.dead || e.def.passive || e === excl) continue; const d = d2(e.x, e.y, x, y) - e.r * e.r; if (d < bd) { bd = d; best = e; } }
    return best;
  },
  enemyNear(x, y, r) { for (const e of G.enemies) if (!e.dead && !e.def.passive && d2(e.x, e.y, x, y) < r * r) return true; return false; },
  alertNear(x, y, r) { for (const e of G.enemies) if (!e.dead && !e.aggro && !e.def.passive && d2(e.x, e.y, x, y) < r * r) e.aggro = true; },
  pan(x) { return clamp((x - Cam.x) / 900, -0.8, 0.8); },
  // ---------------------------------------------------------------- music hooks
  onSchedule(ev) { // runs ahead of the audible beat: decide what fires and schedule its sound exactly on the grid
    if (G.state !== 'play' || !P || !P.alive) return;
    const id = Save.d.prim, w = WEAPONS[id], every = Math.max(1, G.drop.on ? w.every / 2 : w.every);
    if (ev.g % every === 0 && Player.wantsFire()) { ev.fp = 1; Sfx.shot(w.sfx, Music.chordTone(ev, P.shots++, id === 'laser' ? 36 : 24), ev.t); }
    const s = Save.d.sec;
    if (s === 'seekers' && ev.g % 8 === 4 && P.target && !P.cruise) { ev.fs = 1; Sfx.shot('missile', 0, ev.t); }
    if (s === 'woofer' && ev.kick && !P.cruise && this.enemyNear(P.x, P.y, 340)) { ev.fs = 1; Sfx.shot('woofer', 0, ev.t); }
  },
  onTick(ev) {
    G.lastEv = ev;
    if (ev.kick) G.pulse = 1; if (ev.snare) G.snare = 1; if (ev.beat) G.beatFlash = 1;
    if (G.state !== 'play') return;
    if (ev.drop) {
      G.drop.on = true; G.drop.pending = false; G.drop.len = Music.dropLen; G.stats.drops = (G.stats.drops || 0) + 1; Save.d.stats.drops++;
      UI.banner('THE DROP', 'Double damage · double time', '#ffd23f'); G.shake = 1; G.flash = 1;
      if (P.alive) { FX.ring(P.x, P.y, 30, 900, 0.8, '#ffd23f', 10); FX.confetti(P.x, P.y, 60); this.aoe(P.x, P.y, 700, this.primaryDps() * 3, 600); }
    }
    if (ev.dropEnd) { G.drop.on = false; G.hype = 0; G.hypeFull = false; }
    if (P.alive && !P.cruise) {
      if (ev.fp) Weapons.fireP(ev);
      if (ev.fs) Weapons.fireS(ev);
      if (ev.g % 2 === 0) Weapons.vinylTick();
      if (ev.g % 4 === 2) Weapons.droneTick();
      if (G.drop.on && ev.kick) { FX.ring(P.x, P.y, 40, 520, 0.3, '#ffd23f', 5); this.aoe(P.x, P.y, 520, this.primaryDps() * Music.spb * 0.7, 260); }
    }
    for (const e of G.enemies) {
      if (e.dead) continue;
      if (e.boss) Boss.onTick(e, ev);
      else if (!e.part) Enemy.onTick(e, ev);
      if (e.type === 'pylon' && !e.boss && e.aggro && ev.down && ev.bar % 2 === 0 && e.kids < 6) { e.kids += 2; for (let i = 0; i < 2; i++) { const m = Enemy.spawn('mite', e.x + rnd(-70, 70), e.y + rnd(-70, 70), { danger: e.danger, aggro: true, sec: e.sec }); m.mom = e; } }
    }
  },
  // ---------------------------------------------------------------- frame update
  update(dt) {
    G.frame++;
    if (G.hitstop > 0) { G.hitstop -= dt; dt *= 0.12; }
    G.time += dt; Save.d.stats.play += dt;
    Player.update(dt);
    if ((G.streamT -= dt) <= 0) { G.streamT = 0.25; World.stream(P.x, P.y); this.sectorCheck(); }
    // gravity well
    G.grav = null;
    for (const s of World.active.values()) if (s.bh && d2(s.bh.x, s.bh.y, P.x, P.y) < 2600 * 2600) G.grav = s.bh;
    if (G.grav && P.alive) {
      this.applyGrav(P, dt, P.cruise ? 0.25 : 1);
      if (d2(G.grav.x, G.grav.y, P.x, P.y) < 105 * 105 && P.inv <= 0) { this.hurtPlayer(16, null); const a = Math.atan2(P.y - G.grav.y, P.x - G.grav.x); P.vx += Math.cos(a) * 900; P.vy += Math.sin(a) * 900; }
    }
    // spatial hash
    SH.clear();
    for (const e of G.enemies) if (!e.dead) SH.add(e);
    for (const r of G.rocks) SH.add(r);
    // enemies
    for (const e of G.enemies) {
      if (e.dead) continue;
      if (e.boss) Boss.update(e, dt);
      else if (e.part) { if (e.dmgAcc > 0 && (e.dmgT -= dt) <= 0) { FX.num(e.x, e.y - e.r, e.dmgAcc, e.crit); e.dmgAcc = 0; e.crit = false; e.dmgT = 0.16; } }
      else Enemy.update(e, dt);
      if (e.orbit && e.bh) { const o = e.orbit, a = o.a0 + G.time * o.w; e.x = e.bh.x + Math.cos(a) * o.orbit; e.y = e.bh.y + Math.sin(a) * o.orbit; }
      if (e.dieT !== undefined && (e.dieT -= dt) <= 0) { e.dieT = undefined; this.kill(e, {}); }
      if (e.mom && e.dead && e.mom.kids > 0) e.mom.kids--;
    }
    // rocks
    for (const r of G.rocks) {
      r.x += r.vx * dt; r.y += r.vy * dt; r.rot += r.vr * dt; if (r.flash > 0) r.flash -= dt * 6;
      if (P.alive) { const dd = d2(r.x, r.y, P.x, P.y), rr2 = (r.r + P.r * 0.8) ** 2; if (dd < rr2) { const d = Math.sqrt(dd) || 1, nx = (P.x - r.x) / d, ny = (P.y - r.y) / d, push = r.r + P.r * 0.8 - d; P.x += nx * push; P.y += ny * push; const vn = P.vx * nx + P.vy * ny; if (vn < 0) { P.vx -= vn * nx * 1.6; P.vy -= vn * ny * 1.6; if (-vn > 380 && P.dashT <= 0) { this.hurtPlayer(6, null); Sfx.play('boomS', 0.2, 0.6); } } } }
    }
    Weapons.update(dt);
    Loot.update(dt);
    FX.update(dt);
    // compact dead enemies & rocks
    if (G.frame % 2 === 0) { let j = 0; for (let i = 0; i < G.enemies.length; i++) { const e = G.enemies[i]; if (!e.dead) G.enemies[j++] = e; else if (e.mom && e.mom.kids > 0) e.mom.kids--; } G.enemies.length = j; G.rocks = G.rocks.filter(r => !r.dead); }
    // combo & hype
    if (G.comboT > 0 && (G.comboT -= dt) <= 0) G.combo = 0;
    if (G.drop.on) G.hype = 100 * Music.dropBars / Math.max(1, G.drop.len || 8);
    G.pulse *= Math.exp(-9 * dt); G.snare *= Math.exp(-8 * dt); G.beatFlash *= Math.exp(-6 * dt); G.hurt *= Math.exp(-4 * dt); G.flash = (G.flash || 0) * Math.exp(-5 * dt);
    G.shake = Math.max(0, G.shake - dt * 1.8);
    // dead player
    if (!P.alive) { if ((G.deadT -= dt) <= 0 && G.state === 'play') { G.state = 'dead'; UI.showDead(); } }
    this.interactions(dt);
    this.lairs(dt);
    this.encounters(dt);
    if ((G.missT -= dt) <= 0) { G.missT = 0.3; Missions.update(); this.refreshObjective(); }
    let engaged = 0; for (const e of G.enemies) if (e.aggro && !e.dead && !e.def.passive && d2(e.x, e.y, P.x, P.y) < 1400 * 1400) engaged++;
    Music.intensity = G.boss || G.drop.on ? 2 : engaged > 6 ? 1.6 : engaged > 0 ? 1 : 0;
    if (G.levels > 0 && P.alive && G.state === 'play' && !G.boss && engaged < 3 && performance.now() > UI.bannerEnd + 300) { G.levels--; UI.showLevelUp(); }
    if ((G.saveT -= dt) <= 0) { G.saveT = 25; Save.write(); }
    this.hints(dt);
    if (Q.level > 0) A.stepJobs(DEV.mobile ? 3 : 5, P.x, P.y); else A.stepJobs(2, P.x, P.y);
    if (G.frame % 600 === 0) A.gcPlanets();
  },
  applyGrav(o, dt, k) {
    const g = G.grav, dx = g.x - o.x, dy = g.y - o.y, dd = dx * dx + dy * dy;
    if (dd > 2600 * 2600) return;
    const d = Math.sqrt(dd) || 1, acc = Math.min(2600, 2.6e7 / Math.max(dd, 140 * 140)) * k;
    o.vx += dx / d * acc * dt; o.vy += dy / d * acc * dt;
  },
  // ---------------------------------------------------------------- combat rules
  damage(e, dmg, crit, o = {}) {
    if (e.dead || e.rock) return;
    if (e.boss && e.shielded) { dmg *= 0.3; if (Math.random() < 0.3) FX.sparks(e.x + rnd(-40, 40), e.y + rnd(-40, 40), 2, '#9ab8ff', undefined, 0, 200); }
    e.hp -= dmg; e.flash = 1; e.dmgAcc += dmg; if (crit) e.crit = true;
    if (!e.aggro && !e.def.passive) { e.aggro = true; if (e.guard) this.alertNear(e.x, e.y, 900); }
    if (o.kb && !e.def.stat && !e.boss && !e.part && o.fromX !== undefined) { const a = Math.atan2(e.y - o.fromY, e.x - o.fromX), k = o.kb / (e.def.mass || 1); e.vx += Math.cos(a) * k; e.vy += Math.sin(a) * k; }
    if (e.hp <= 0) this.kill(e, o);
  },
  aoe(x, y, R, dmg, kb) {
    SH.q(x, y, R, TMP);
    const hits = TMP.slice();
    for (const e of hits) { if (e.dead) continue; if (d2(e.x, e.y, x, y) > (R + e.r) ** 2) continue; if (e.rock) this.hitRock(e, dmg * 0.5); else this.damage(e, dmg, false, { kb, fromX: x, fromY: y }); }
  },
  hitRock(r, dmg) {
    if (r.dead) return;
    r.hp -= dmg; r.flash = 1;
    if (r.hp > 0) return;
    r.dead = true;
    FX.explode(r.x, r.y, r.r * 0.6, r.type === 'ice' ? '#bfe9ff' : r.type === 'ore' ? '#ffd23f' : '#c9b79c');
    Sfx.play('boomS', 0.22, rnd(0.7, 1), this.pan(r.x));
    if (r.r > 34) for (let i = 0; i < rndi(2, 3); i++) { const a = rnd(TAU), nr = r.r * rnd(0.38, 0.55); G.rocks.push({ rock: true, id: ++G.eid, x: r.x + Math.cos(a) * r.r * 0.4, y: r.y + Math.sin(a) * r.r * 0.4, vx: r.vx + Math.cos(a) * rnd(30, 90), vy: r.vy + Math.sin(a) * rnd(30, 90), r: nr, hp: nr * 3.2, maxHp: nr * 3.2, rot: rnd(TAU), vr: rnd(-1, 1), type: r.type, spr: pick(A.rocks[r.type]), sec: r.sec, def: ROCKDEF, flash: 0 }); }
    const dg = G.danger;
    if (r.type === 'ore') Loot.drop(r.x, r.y, r.r * 0.6 * rewMul(dg) * P.st.bars, 3);
    else if (chance(0.3)) Loot.drop(r.x, r.y, 2 * rewMul(dg), 1);
  },
  kill(e, o = {}) {
    if (e.dead) return;
    e.dead = true;
    const col = e.boss ? '#ffd23f' : FAC_COL[e.def.fac] || '#ffd23f';
    FX.explode(e.x, e.y, e.r, col, e.r > 40);
    Sfx.play(e.r > 35 ? 'boom' : 'boomS', e.r > 35 ? 0.5 : 0.3, rnd(0.85, 1.15), this.pan(e.x), 0.025);
    G.shake = Math.max(G.shake, e.r > 40 ? 0.5 : 0.14);
    if (e.boss) return this.bossDown(e);
    if (e.part) { if (e.part === 'seg' && e.parent && !e.parent.dead) this.damage(e.parent, e.parent.maxHp * 0.045, false, {}); Loot.drop(e.x, e.y, 12 * rewMul(e.danger), 8); return; }
    if (e.def.passive) {
      if (e.ckey) Save.d.crates[e.ckey] = 1;
      const rm = rewMul(e.danger || 1);
      Loot.drop(e.x, e.y, rnd(18, 34) * rm * P.st.bars, 10 * rm, { repair: chance(0.15), hype: chance(0.08) });
      if (chance(0.07)) Loot.spawn('tape', e.x, e.y, 0);
      return;
    }
    G.stats.kills++; Save.d.stats.kills++;
    G.combo++; G.comboT = 3.2; if (G.combo > Save.d.stats.maxCombo) Save.d.stats.maxCombo = G.combo;
    if ([10, 25, 50, 75, 100, 150, 200].includes(G.combo)) { FX.adlib(P.x, P.y - 70, G.combo >= 100 ? 'LEGENDARY!' : G.combo >= 50 ? 'UNSTOPPABLE!' : G.combo >= 25 ? 'ON FIRE!' : 'SHEESH!', '#ffd23f'); Sfx.scratch(0, 2, 0.3); }
    this.addHype((e.elite ? 8 : 2.2) * P.st.hypeGain * (G.combo >= 5 ? 1.4 : 1));
    const rm = rewMul(e.danger), el = e.elite ? 3 : 1;
    if (!o.noReward) Loot.drop(e.x, e.y, e.def.bars * rm * this.comboMul() * el * P.st.bars, e.def.xp * rm * el, { repair: chance(e.elite ? 0.4 : 0.05), hype: chance(e.elite ? 0.35 : 0.025) });
    if (P.st.heal) P.hp = Math.min(P.st.maxHp, P.hp + P.st.maxHp * P.st.heal);
    if (P.st.splash && !o.splash) { const R = 100 + 25 * P.st.splash; FX.ring(e.x, e.y, 10, R, 0.25, '#ff5fa2', 3); this.aoe(e.x, e.y, R, this.primaryDps() * 0.3 * P.st.splash, 160); }
    const ev = G.lastEv; if (ev) Sfx.kill(ev.root + 24 + PENTA[G.combo % 5] + 12 * (Math.floor(G.combo / 5) % 2), Music.nextGrid(), e.r > 30 ? 0.12 : 0.08);
    if (e.mission) Missions.onKill(e);
    if (e.type === 'pylon') this.liberate(e);
    if (e.elite) { G.hitstop = 0.05; FX.adlib(e.x, e.y - 40, pick(ADLIBS), '#ffd23f'); }
    else if (chance(0.06)) FX.adlib(e.x, e.y - 30, pick(ADLIBS));
    if (!Save.d.tut.fire) this.tut('fire');
  },
  hurtPlayer(dmg, src) {
    if (!P.alive || P.inv > 0 || G.state !== 'play') return;
    const st = P.st; dmg *= (1 - st.armor) * (G.drop.on ? 0.5 : 1);
    P.cruise = false; P.cruiseT = 0;
    if (P.sh > 0) {
      const a = Math.min(P.sh, dmg); P.sh -= a; dmg -= a; Sfx.play('zap', 0.3, rnd(0.9, 1.1));
      if (P.sh <= 0 && st.feedback) { FX.ring(P.x, P.y, 20, 300, 0.4, '#3ec6ff', 6); this.aoe(P.x, P.y, 300, this.primaryDps() * 2, 500); }
    }
    if (dmg > 0) { P.hp -= dmg; Sfx.play('hurt', 0.45, rnd(0.9, 1.1)); G.hurt = Math.min(1, G.hurt + 0.5 + dmg / 40); G.shake = Math.max(G.shake, 0.35); }
    P.shT = st.shDelay; P.inv = 0.14; P.flash = 1;
    if (P.hp <= 0) this.playerDie();
  },
  playerDie() {
    P.alive = false; P.hp = 0; G.deadT = 1.8; Save.d.stats.deaths++;
    FX.explode(P.x, P.y, 46, '#ffd23f', true); FX.confetti(P.x, P.y, 30);
    Sfx.play('tapestop', 0.7); Sfx.scratch(0, 4, 0.35); Music.muffle(true);
    G.hitstop = 0.25; G.combo = 0;
    const lost = Math.floor(Save.d.bars * 0.1); Save.d.bars -= lost; G.lostBars = lost;
    if (G.drop.on || G.drop.pending) { G.drop.on = false; G.drop.pending = false; }
    G.hype = 0; G.hypeFull = false;
  },
  respawn() {
    const k = Save.d.home || '0,0', [sx, sy] = k.split(',').map(Number), s = World.info(sx, sy);
    const st = s.station || World.info(0, 0).station;
    if (G.boss) { this.endBoss(false); }
    G.enemies = G.enemies.filter(e => e.sec || e.boss || e.mission || d2(e.x, e.y, st.x, st.y) > 2600 * 2600);
    G.eb.length = 0; G.beams.length = 0;
    P.x = st.x; P.y = st.y + 300; P.vx = P.vy = 0; P.alive = true; P.hp = P.st.maxHp; P.sh = P.st.maxSh; P.inv = 2.5; P.charges = P.st.charges;
    G.state = 'play'; Music.muffle(false); Music.setMute(false); Cam.snap();
    World.stream(P.x, P.y);
    UI.showHud(true);
  },
  addHype(v) {
    if (G.drop.on || G.drop.pending) return;
    G.hype = Math.min(100, G.hype + v);
    if (G.hype >= 100 && !G.hypeFull) { G.hypeFull = true; UI.toast('Hype is full — drop the beat!', 'yellow'); Sfx.scratch(0, 2, 0.3); this.tut('drop', true); }
  },
  triggerDrop() {
    if (G.state !== 'play' || !P.alive || G.hype < 100 || G.drop.on || G.drop.pending) return;
    const t = Music.triggerDrop(P.st.dropBars);
    if (!t) return;
    G.drop.pending = true; this.tut('drop');
    FX.text(P.x, P.y - 60, 'WAIT FOR IT…', '#ffd23f', 22, { life: 1.4, max: 1.4 });
  },
  collect(p) {
    const d = Save.d;
    if (p.kind === 'bar') {
      d.bars += p.val; G.barStreak = (G.time - (G.barT || 0) < 0.6) ? (G.barStreak || 0) + 1 : 0; G.barT = G.time;
      Sfx.play('coin', 0.16 + Math.min(0.1, p.val / 100), Math.pow(2, Math.min(12, G.barStreak) / 12), 0, 0.02);
    } else if (p.kind === 'note') {
      this.addXp(p.val); const ev = G.lastEv; G.noteN = (G.noteN || 0) + 1;
      if (ev && AE.live) Sfx.kill(ev.root + 36 + PENTA[G.noteN % 5], AE.ctx.currentTime, 0.035);
    } else if (p.kind === 'repair') { P.hp = Math.min(P.st.maxHp, P.hp + P.st.maxHp * p.val); FX.text(P.x, P.y - 40, '+REPAIR', '#2ee6a6', 18); Sfx.play('blip', 0.4, 0.8); }
    else if (p.kind === 'hype') { this.addHype(25); FX.text(P.x, P.y - 40, '+HYPE', '#ffd23f', 18); Sfx.scratch(0, 2, 0.3); }
    else if (p.kind === 'tape') {
      if (p.key) d.tapes[p.key] = 1;
      if (p.mission) Missions.complete(Missions.byId(p.mission));
      this.newTrack();
    } else if (p.kind === 'master') this.masterTape(p.boss);
  },
  newTrack() {
    const d = Save.d, opts = d.radioOn.filter(s => d.tracks[s].length < 8);
    const sid = opts.length ? pick(opts) : pick(d.radioOn), seed = rndi(1000, 999999);
    d.tracks[sid].push(seed);
    const tr = makeTrack(sid, seed);
    UI.toast(`Mixtape found: "${tr.name}" by ${tr.artist} added to ${STYLES[sid].name}`, 'pink');
    Sfx.scratch(0, 4, 0.4); this.addXp(40 * rewMul(G.danger)); d.bars += 60;
    Save.write();
  },
  addXp(v) {
    const d = Save.d; d.xp += v;
    let need = xpNeed(d.lvl);
    while (d.xp >= need) { d.xp -= need; d.lvl++; G.levels++; need = xpNeed(d.lvl); FX.text(P.x, P.y - 80, 'LEVEL UP', '#2ee6a6', 30); Sfx.horn(0, 0.22); }
  },
  pickPerk(p) {
    const d = Save.d; d.perks[p.id] = (d.perks[p.id] || 0) + 1;
    this.computeStats();
    if (p.id === 'thick') P.hp = P.st.maxHp;
    Save.write();
  },
  // ---------------------------------------------------------------- world
  activateSector(s) {
    const d = Save.d, k = s.key, lib = !!d.liberated[k];
    if (s.rocks) {
      const rr = new RNG(hash3(World.seed, s.sx * 7 + 3, s.sy * 13 + 5)), R = s.rocks;
      for (let i = 0; i < R.n; i++) {
        const a = rr.r(0, TAU), dd = R.belt ? R.rad * rr.r(0.62, 1) : R.rad * Math.sqrt(rr.n()), r = 18 + Math.pow(rr.n(), 2.2) * 72;
        const type = rr.p(0.15) ? 'ore' : (s.zone === 1 || s.zone === 4) && rr.p(0.45) ? 'ice' : 'rock';
        G.rocks.push({ rock: true, id: ++G.eid, x: R.x + Math.cos(a) * dd, y: R.y + Math.sin(a) * dd, vx: rr.r(-12, 12), vy: rr.r(-12, 12), r, hp: r * 3.2, maxHp: r * 3.2, rot: rr.r(0, TAU), vr: rr.r(-0.4, 0.4), type, spr: A.rocks[type][rr.i(0, 4)], sec: k, def: ROCKDEF, flash: 0 });
      }
    }
    s.crates.forEach((c, i) => { const ck = k + ':c' + i; if (d.crates[ck]) return; const e = Enemy.spawn('crate', c.x || s.cx, c.y || s.cy, { sec: k, danger: s.danger, ckey: ck }); if (c.orbit) { e.orbit = c; e.bh = s.bh; } });
    if (s.pylon && !lib) {
      const p = Enemy.spawn('pylon', s.pylon.x, s.pylon.y, { sec: k, danger: s.danger });
      const pool = s.zone === 0 ? ['mite', 'drone'] : s.zone === 1 ? ['drone', 'mite', 'drone', 'sentinel'] : ['drone', 'sentinel', 'mite', 'sentinel'];
      for (let i = 0; i < s.guards; i++) { const a = i / s.guards * TAU; Enemy.spawn(pool[i % pool.length], p.x + Math.cos(a) * 200, p.y + Math.sin(a) * 200, { sec: k, danger: s.danger, guard: true, hx: p.x + Math.cos(a) * 200, hy: p.y + Math.sin(a) * 200, elite: chance(0.04 + s.zone * 0.03) }); }
    }
    if ((s.type === 'derelict' || s.type === 'outpost') && !d.crates[k + ':cleared']) {
      const cx = s.outpost ? s.outpost.x : s.cx, cy = s.outpost ? s.outpost.y : s.cy;
      if (s.outpost) for (let i = 0; i < s.outpost.n; i++) { const a = i / s.outpost.n * TAU; Enemy.spawn('turret', cx + Math.cos(a) * 300, cy + Math.sin(a) * 300, { sec: k, danger: s.danger, guard: true }); }
      for (let i = 0; i < s.guards; i++) Enemy.spawn(s.zone >= 2 && i === 0 ? 'gunship' : 'raider', cx + rnd(-400, 400), cy + rnd(-400, 400), { sec: k, danger: s.danger, guard: true, elite: chance(0.05 + s.zone * 0.03) });
    }
    if (s.tape && !d.tapes[k]) Loot.spawn('tape', s.tape.x, s.tape.y, 0, { sec: k, key: k, vx: 0, vy: 0 });
    if (s.worm) G.portals.push({ x: s.worm.x, y: s.worm.y, tx: s.worm.tx, ty: s.worm.ty, sec: k, r: 80 });
  },
  deactivateSector(s) {
    const k = s.key;
    G.enemies = G.enemies.filter(e => e.sec !== k || e.boss);
    G.rocks = G.rocks.filter(r => r.sec !== k);
    G.pickups = G.pickups.filter(p => p.sec !== k);
    G.portals = G.portals.filter(p => p.sec !== k);
  },
  sectorCheck() {
    const sx = secOf(P.x), sy = secOf(P.y), s = World.info(sx, sy), d = Save.d;
    if (G.sec !== s) {
      G.sec = s; G.danger = s.danger; G.zone = s.zone;
      if (!d.visited[s.key]) { d.visited[s.key] = 1; if (s.type !== 'empty') UI.toast(`Discovered ${s.name}`, 'blue'); }
      if (s.station) d.stations[s.key] = 1;
      if (G.zoneShown !== s.zone) { if (G.zoneShown >= 0) UI.banner('NOW ENTERING', ZONES[s.zone].name + ' · Danger ' + s.danger, ZONES[s.zone].col); G.zoneShown = s.zone; }
    }
  },
  liberate(p) {
    const d = Save.d, k = p.sec || skey(secOf(p.x), secOf(p.y)), s = World.info(...k.split(',').map(Number));
    if (d.liberated[k]) return;
    d.liberated[k] = 1; d.stats.liberated++;
    G.libFx.push({ key: k, t0: performance.now() });
    UI.banner('SYSTEM LIBERATED', s.name + ' has its sound back', '#2ee6a6');
    Sfx.horn(0, 0.42); Sfx.play('crowd', 0.5, 1, 0, 0.1); FX.confetti(p.x, p.y, 120); FX.ring(p.x, p.y, 40, 1400, 1.1, '#2ee6a6', 10);
    G.hitstop = 0.12; G.shake = 1;
    const dg = s.danger; d.bars += Math.round(120 * dg); this.addXp(80 * dg); this.addHype(30);
    FX.text(p.x, p.y - 90, '+' + Math.round(120 * dg) + ' BARS', '#ffd23f', 28, { life: 2, max: 2 });
    for (const e of G.enemies) if (!e.dead && !e.boss && !e.part && e.def.fac === 'static' && d2(e.x, e.y, p.x, p.y) < 2400 * 2400) e.dieT = rnd(0.15, 1.6);
    if (s.station) UI.toast(`${s.station.name} is open for business — dock for upgrades`, 'mint');
    const z = s.zone; if (z >= 1 && z <= 3) { const n = this.libCount(z), L = World.lairs[z - 1]; if (n <= 3 && !d.bosses[L.boss]) UI.toast(n >= 3 ? `The barrier around ${L.name}'s lair is down — check your map` : `${ZONES[z].name}: ${n} of 3 systems liberated`, n >= 3 ? 'red' : 'blue'); }
    this.tut('map', true); Missions.update(); Save.write();
  },
  libCount(z) { let n = 0; for (const k in Save.d.liberated) { const [x, y] = k.split(',').map(Number); if (zoneOf(Math.hypot(x, y)) === z && World.info(x, y).type === 'system') n++; } return n; },
  lairOpen(L) { return L.zone < 4 ? this.libCount(L.zone) >= 3 : Save.d.masters >= 3; },
  lairs(dt) {
    G.arena = null;
    for (const L of World.lairs) {
      const dd = Math.hypot(P.x - L.x, P.y - L.y);
      if (dd > 2200) continue;
      if (Save.d.bosses[L.boss]) continue;
      if (dd < 2200 && !A.bossS[L.boss]) A.boss(L.boss);
      const R = 1350;
      if (!this.lairOpen(L)) {
        if (dd < R + P.r && P.alive) {
          const a = Math.atan2(P.y - L.y, P.x - L.x); P.x = L.x + Math.cos(a) * (R + P.r); P.y = L.y + Math.sin(a) * (R + P.r); P.vx = Math.cos(a) * 300; P.vy = Math.sin(a) * 300; P.cruise = false;
          if ((G.lairMsgT -= dt) <= 0) { G.lairMsgT = 3; UI.toast(L.zone < 4 ? `Silence barrier: liberate 3 systems in ${ZONES[L.zone].name} (${this.libCount(L.zone)}/3)` : `Silence barrier: you need 3 master tapes (${Save.d.masters}/3)`, 'red'); Sfx.play('zap', 0.4, 0.6); }
        }
      } else if (!G.boss && dd < 950 && P.alive) this.startBoss(L);
      if (G.boss && G.boss.L === L) {
        G.arena = L;
        if (dd > R - P.r && P.alive) { const a = Math.atan2(P.y - L.y, P.x - L.x); P.x = L.x + Math.cos(a) * (R - P.r); P.y = L.y + Math.sin(a) * (R - P.r); P.vx *= -0.3; P.vy *= -0.3; }
      }
    }
  },
  startBoss(L) {
    for (const e of G.enemies) if (!e.dead && !e.def.passive && d2(e.x, e.y, L.x, L.y) < 2000 * 2000) e.dead = true;
    const b = Boss.spawn(L);
    b.x = L.x + Math.cos(Math.atan2(P.y - L.y, P.x - L.x) + PI) * 500; b.y = L.y + Math.sin(Math.atan2(P.y - L.y, P.x - L.x) + PI) * 500;
    UI.banner(L.name.toUpperCase(), L.title, '#ff4b3e'); Sfx.play('siren', 0.4); Sfx.play('impact', 0.6);
    G.shake = 0.8; P.cruise = false;
    if (L.boss === 'mute') UI.toast('This is it. Bring the beat back.', 'red');
  },
  endBoss(won) {
    const b = G.boss; if (!b) return;
    for (const p of b.parts || []) p.dead = true;
    if (!won) { b.dead = true; Music.setMute(false); }
    G.boss = null; G.arena = null;
  },
  bossDown(b) {
    const L = b.L, d = Save.d;
    this.endBoss(true); Music.setMute(false);
    G.hitstop = 0.4; G.shake = 1.2; G.flash = 1;
    for (let i = 0; i < 9; i++) setTimeout(() => { if (G.state === 'play' || G.state === 'dead') { FX.explode(b.x + rnd(-b.r, b.r), b.y + rnd(-b.r, b.r), rnd(30, 70), pick(['#ffd23f', '#ff4b3e', '#ff5fa2']), true); Sfx.play('boom', 0.4, rnd(0.7, 1)); } }, i * 180);
    UI.banner(L.name.toUpperCase() + ' DEFEATED', 'You took the stage back', '#ffd23f');
    Sfx.horn(0, 0.45); Sfx.play('crowd', 0.6); FX.confetti(b.x, b.y, 160);
    d.bosses[L.boss] = 1;
    Loot.drop(b.x, b.y, 600 * rewMul(b.danger), 400);
    Loot.spawn('master', b.x, b.y, 0, { boss: L.boss, vx: 0, vy: 0 });
    Save.write();
  },
  masterTape(boss) {
    const d = Save.d; d.masters++;
    if (boss === 'mute') { d.ended = true; Save.write(); setTimeout(() => UI.showEnding(), 1200); return; }
    const sid = UNLOCKS[boss];
    if (sid && !d.radioOn.includes(sid)) d.radioOn.push(sid);
    UI.banner('MASTER TAPE', `${STYLES[sid].name} unlocked on your radio`, STYLES[sid].col);
    Sfx.scratch(0, 4, 0.45);
    setTimeout(() => this.radio(sid), 900);
    if (d.masters >= 3) UI.toast('Three master tapes! The Sector of Silence is open — face The Mute', 'red');
    Save.write();
  },
  radio(to) {
    const d = Save.d, list = d.radioOn;
    let sid = to;
    if (!sid) { const i = list.indexOf(Music.sid); sid = list[(i + 1) % list.length]; }
    d.radio = sid;
    const tracks = d.tracks[sid];
    Music.play(sid, tracks[Math.floor(Math.random() * tracks.length)]);
  },
  // ---------------------------------------------------------------- interactions
  interactions(dt) {
    G.near = null;
    if (!P.alive) return;
    for (const s of World.active.values()) {
      const st = s.station;
      if (st && d2(st.x - 40, st.y, P.x, P.y) < 260 * 260) {
        const open = !!Save.d.liberated[s.key];
        G.near = { kind: open ? 'dock' : 'closed', label: open ? 'Dock at ' + st.name : st.name + ' is silenced', st, s };
        if (open) this.tut('dock', true);
      }
      if (s.star) for (const p of s.planets) {
        World.planetPos(p, s.star, G.time);
        if (Save.d.scanned[p.key]) continue;
        if (d2(p.x, p.y, P.x, P.y) < (p.r + 150) ** 2) {
          if (G.scan !== p) { G.scan = p; G.scanT = 0; }
          G.scanT += dt;
          if (G.scanT > 1.6) { Save.d.scanned[p.key] = 1; G.scan = null; const dg = s.danger; Save.d.bars += 25 * dg; this.addXp(25 * dg); UI.toast(`Scanned ${p.name}: +${25 * dg} bars`, 'blue'); Sfx.play('blip', 0.5, 1.5); Missions.onScan(s.key); }
        } else if (G.scan === p) G.scan = null;
      }
      if (s.pylon && !Save.d.liberated[s.key] && d2(s.pylon.x, s.pylon.y, P.x, P.y) < 1100 * 1100) this.tut('pylon', true);
    }
    for (const w of G.portals) {
      const dd = d2(w.x, w.y, P.x, P.y);
      if (dd < 70 * 70 && !G.boss) { G.warpT += dt; if (G.warpT > 0.35) { G.warpT = 0; this.warp(w); break; } }
      else if (dd < 240 * 240) G.near = G.near || { kind: 'worm', label: 'Fly into the wormhole' };
    }
    if (Input.actPressed && G.near && G.near.kind === 'dock') this.dock(G.near.st, G.near.s);
  },
  warp(w) {
    const fx = P.x, fy = P.y, tx = w.tx * SECTOR + 400, ty = w.ty * SECTOR + 300;
    P.x = tx; P.y = ty; P.vx *= 0.3; P.vy *= 0.3; P.inv = 1.5;
    G.flash = 1; Sfx.play('riser', 0.4, 2.2); Sfx.play('impact', 0.4, 1.4);
    World.stream(P.x, P.y); this.sectorCheck(); Cam.snap();
    G.portals.push({ x: tx - 400 + 220, y: ty - 300 + 140, tx: secOf(fx), ty: secOf(fy), sec: skey(secOf(tx), secOf(ty)), r: 80 });
    UI.toast(`Warped to sector ${w.tx}, ${w.ty} — ${ZONES[zoneOf(Math.hypot(w.tx, w.ty))].name}`, 'blue');
  },
  dock(st, s) {
    G.state = 'station'; P.vx = P.vy = 0; P.hp = P.st.maxHp; P.sh = P.st.maxSh; P.cruise = false;
    G.eb.length = 0; Save.d.home = s.key; Save.d.stations[s.key] = 1;
    Sfx.play('blip', 0.5, 0.7); Music.muffle(true);
    Missions.onDock(s.key);
    if (!G.offers[s.key] || G.time - G.offers[s.key].t > 240) G.offers[s.key] = { t: G.time, list: Missions.offers(s) };
    Save.write();
    UI.openStation(st, s);
  },
  launch() {
    G.state = 'play'; Music.muffle(false); P.inv = 1.2; UI.showHud(true); Save.write();
  },
  travel(key) {
    const [sx, sy] = key.split(',').map(Number), s = World.info(sx, sy);
    if (!s.station) return;
    G.enemies = G.enemies.filter(e => e.mission || e.sec); G.eb.length = 0; G.pb.length = 0;
    P.x = s.station.x; P.y = s.station.y + 300; P.vx = P.vy = 0;
    World.stream(P.x, P.y); this.sectorCheck(); Cam.snap();
    this.dock(s.station, s);
  },
  // ---------------------------------------------------------------- encounters & objective
  encounters(dt) {
    if ((G.spawnT -= dt) > 0 || !P.alive || G.boss || G.arena) return;
    const s = G.sec, z = ZONES[G.zone], lib = Save.d.liberated[s.key];
    G.spawnT = rnd(11, 20) / z.rate * (lib ? 1.7 : 1) * (s.type === 'home' ? 2.5 : 1);
    let aggro = 0; for (const e of G.enemies) if (e.aggro && !e.dead) aggro++;
    if (aggro > 8 + G.zone * 3) return;
    const h = World.info(0, 0).station; if (d2(P.x, P.y, h.x, h.y) < 2400 * 2400) return;
    const comps = [[['mite', 5]], [['drone', 2], ['mite', 3]], [['raider', 2]], [['sentinel', 1], ['mite', 4]], [['raider', 3], ['drone', 2]], [['gunship', 1], ['raider', 2]], [['sentinel', 2], ['drone', 3]]];
    const maxC = [2, 3, 5, 7, 7][G.zone], comp = comps[rndi(0, maxC - 1)];
    const a = rnd(TAU), dist = rnd(1150, 1350), cx = P.x + Math.cos(a) * dist, cy = P.y + Math.sin(a) * dist, eliteP = 0.04 + G.zone * 0.035;
    for (const [type, n] of comp) for (let i = 0; i < n + (G.zone >= 3 ? 1 : 0); i++) Enemy.spawn(type, cx + rnd(-140, 140), cy + rnd(-140, 140), { aggro: true, danger: G.danger, elite: chance(eliteP) });
  },
  refreshObjective() {
    const d = Save.d, m = Missions.tracked();
    if (m) { G.objective = { text: m.title, sub: m.prog || '', x: m.tx, y: m.ty, kind: 'job' }; return; }
    G.objective = this.mainObjective();
  },
  mainObjective() {
    const d = Save.d, psx = secOf(P.x), psy = secOf(P.y);
    if (!d.liberated['1,0']) { const s = World.info(1, 0); return { text: 'Free your first system', sub: 'Destroy the Mute pylon in ' + s.name, x: s.pylon.x, y: s.pylon.y, kind: 'lib' }; }
    for (const L of World.lairs) {
      if (d.bosses[L.boss]) continue;
      if (L.zone < 4) {
        const n = this.libCount(L.zone);
        if (n < 3) { const t = World.nearestUnliberated(psx, psy, 7, L.zone); return { text: `Liberate ${ZONES[L.zone].name} (${n}/3)`, sub: t ? 'Nearest: ' + t.name : 'Explore outward', x: t ? t.pylon.x : null, y: t ? t.pylon.y : null, kind: 'lib' }; }
        return { text: `Take down ${L.name}`, sub: L.title, x: L.x, y: L.y, kind: 'boss' };
      }
      if (d.masters < 3) return { text: 'Recover the master tapes', sub: `${d.masters}/3 collected`, x: null, y: null, kind: 'lib' };
      return { text: 'Face The Mute', sub: 'The Sector of Silence', x: L.x, y: L.y, kind: 'boss' };
    }
    return { text: 'Free roam', sub: 'Liberate the Deep Cypher', x: null, y: null, kind: 'free' };
  },
  tut(id, show) {
    const t = Save.d.tut;
    if (show) { if (!t[id] && !t['shown_' + id]) { t['shown_' + id] = 1; UI.hint(id); } return; }
    if (t[id]) return; t[id] = 1; UI.hintDone(id);
  },
  hints(dt) {
    const t = Save.d.tut;
    G.hintT += dt;
    if (!t.move && Math.hypot(P.vx, P.vy) > 200 && G.hintT > 1) this.tut('move');
    if (!t.shown_move && G.hintT > 1.5) this.tut('move', true);
    if (t.move && !t.shown_fire && G.enemies.some(e => e.aggro && !e.dead)) this.tut('fire', true);
    if (t.fire && !t.shown_dash && G.stats.kills >= 3) this.tut('dash', true);
    if (t.move && !t.shown_cruise && G.hintT > 9) this.tut('cruise', true);
  }
};
const ROCKDEF = { passive: 1, stat: 1, mass: 99, name: 'Asteroid' };
const xpNeed = l => Math.floor(40 * Math.pow(l, 1.55) + 70);

// ------------------------------------------------------------------ missions
const Missions = {
  byId(id) { return Save.d.missions.find(m => m.id === id); },
  tracked() { const l = Save.d.missions; if (!l.length) return null; const i = clamp(Save.d.track, 0, l.length - 1); return Save.d.track < 0 ? null : l[i]; },
  offers(s) {
    const out = [], r = new RNG(hash3(World.seed, s.sx * 11 + Math.floor(G.time / 240), s.sy * 7)), dg = s.danger;
    const lib = World.nearestUnliberated(s.sx, s.sy, 4);
    if (lib) out.push({ type: 'liberate', title: 'Liberate ' + lib.name, desc: 'Destroy the Mute pylon guarding this system.', tkey: lib.key, tx: lib.pylon.x, ty: lib.pylon.y, bars: 200 * lib.danger, xp: 70 * lib.danger, dg: lib.danger });
    const pickSec = (r0, r1) => { for (let k = 0; k < 20; k++) { const a = r.r(0, TAU), dd = r.r(r0, r1), sx = s.sx + Math.round(Math.cos(a) * dd), sy = s.sy + Math.round(Math.sin(a) * dd), q = World.info(sx, sy); if (q.type !== 'home' && q.type !== 'lair' && !(sx === s.sx && sy === s.sy)) return q; } return World.info(s.sx + 1, s.sy + 1); };
    const b = pickSec(1, 2.6), name = r.pick(WANTED);
    out.push({ type: 'bounty', title: 'Bounty: ' + name, desc: `${name} is pressing bootlegs near ${b.name}. Take them down.`, tx: b.cx + r.r(-900, 900), ty: b.cy + r.r(-900, 900), name, bars: 170 * b.danger, xp: 60 * b.danger, dg: b.danger });
    const t = pickSec(1, 2.2);
    out.push({ type: 'tape', title: 'Recover a lost mixtape', desc: `A tape is beaming a weak signal near ${t.name}. The Static is circling it.`, tx: t.cx + r.r(-900, 900), ty: t.cy + r.r(-900, 900), bars: 110 * t.danger, xp: 50 * t.danger, dg: t.danger });
    let dest = null;
    for (let rad = 1; rad <= 4 && !dest; rad++) for (let dx = -rad; dx <= rad && !dest; dx++) for (let dy = -rad; dy <= rad; dy++) { const q = World.info(s.sx + dx, s.sy + dy); if (q.station && q.key !== s.key && Save.d.liberated[q.key] && r.p(0.5)) { dest = q; break; } }
    if (dest) { const dist = Math.hypot(dest.sx - s.sx, dest.sy - s.sy); out.push({ type: 'delivery', title: 'Deliver a dubplate to ' + dest.station.name, desc: `Fly the fresh pressing over to ${dest.station.name} in ${dest.name} and dock there.`, tkey: dest.key, tx: dest.station.x, ty: dest.station.y, bars: Math.round(120 * dist * s.danger), xp: 40 * dist * s.danger, dg: s.danger }); }
    else { const q = pickSec(1, 3); if (q.type === 'system') out.push({ type: 'scan', title: 'Survey ' + q.name, desc: 'Fly close to every planet in the system to scan it.', tkey: q.key, tx: q.star.x, ty: q.star.y, need: q.planets.filter(p => !Save.d.scanned[p.key]).length || 1, n: 0, bars: 90 * q.danger, xp: 50 * q.danger, dg: q.danger }); }
    out.push({ type: 'defend', title: 'Hold the block at ' + s.station.name, desc: 'Static raiders are inbound. Survive three waves near the station.', tkey: s.key, tx: s.station.x, ty: s.station.y, bars: 140 * dg, xp: 80 * dg, dg, wave: 0 });
    return out;
  },
  accept(o) {
    const d = Save.d; if (d.missions.length >= 3) return false;
    const m = Object.assign({}, o, { id: ++d.mid, spawned: false, prog: '' });
    d.missions.push(m); d.track = d.missions.length - 1;
    Game.refreshObjective(); Save.write(); return true;
  },
  abandon(m) { const d = Save.d; d.missions = d.missions.filter(x => x !== m); for (const e of G.enemies) if (e.mission === m.id) e.dead = true; d.track = d.missions.length ? 0 : -1; },
  complete(m) {
    if (!m) return;
    const d = Save.d; d.missions = d.missions.filter(x => x !== m); d.stats.jobs++;
    d.bars += m.bars; Game.addXp(m.xp);
    d.track = d.missions.length ? 0 : -1;
    UI.banner('JOB DONE', `${m.title} · +${fmt(m.bars)} bars`, '#2ee6a6');
    Sfx.horn(0, 0.3); FX.confetti(P.x, P.y, 50);
    Game.refreshObjective(); Save.write();
  },
  onKill(e) { const m = this.byId(e.mission); if (!m) return; if (m.type === 'bounty' && e.wanted) this.complete(m); },
  onDock(key) { for (const m of Save.d.missions.slice()) if (m.type === 'delivery' && m.tkey === key) this.complete(m); },
  onScan(key) { for (const m of Save.d.missions.slice()) if (m.type === 'scan' && m.tkey === key) { m.n = (m.n || 0) + 1; m.prog = `${m.n}/${m.need} scanned`; if (m.n >= m.need) this.complete(m); } },
  update() {
    const d = Save.d;
    for (const m of d.missions.slice()) {
      const dd = Math.hypot(P.x - m.tx, P.y - m.ty);
      if (m.type === 'liberate' && d.liberated[m.tkey]) { this.complete(m); continue; }
      if (m.type === 'bounty') {
        const alive = G.enemies.some(e => e.mission === m.id && e.wanted && !e.dead);
        if (!alive) m.spawned = false;
        if (!m.spawned && dd < 1700) {
          m.spawned = true; const type = m.dg >= 6 ? 'gunship' : m.dg >= 3 ? pick(['sentinel', 'raider']) : 'raider';
          const e = Enemy.spawn(type, m.tx, m.ty, { danger: m.dg, elite: true, aggro: false, mission: m.id, wanted: m.name, hpx: 1.6 }); e.hx = m.tx; e.hy = m.ty;
          for (let i = 0; i < 3; i++) Enemy.spawn(m.dg >= 3 ? 'raider' : 'drone', m.tx + rnd(-200, 200), m.ty + rnd(-200, 200), { danger: m.dg, guard: true, mission: m.id, hx: m.tx, hy: m.ty });
          UI.toast(`${m.name} spotted nearby`, 'red');
        }
        m.prog = fmtDist(dd) + ' away';
      } else if (m.type === 'tape') {
        if (!m.spawned && dd < 1500) {
          m.spawned = true; Loot.spawn('tape', m.tx, m.ty, 0, { mission: m.id, vx: 0, vy: 0 });
          for (let i = 0; i < 6; i++) Enemy.spawn(i % 3 ? 'mite' : 'drone', m.tx + rnd(-260, 260), m.ty + rnd(-260, 260), { danger: m.dg, guard: true, mission: m.id, hx: m.tx, hy: m.ty });
        }
        if (m.spawned && !G.pickups.some(p => p.mission === m.id) && dd > 2500) m.spawned = false;
        m.prog = fmtDist(dd) + ' away';
      } else if (m.type === 'defend') {
        if (dd < 1600) {
          const left = G.enemies.filter(e => e.mission === m.id && !e.dead).length;
          if (left === 0) {
            if (m.wave >= 3) { this.complete(m); continue; }
            m.wave++; const n = 4 + m.wave * 2;
            for (let i = 0; i < n; i++) { const a = rnd(TAU), r = rnd(900, 1100); Enemy.spawn(i % 3 === 0 ? 'drone' : i % 5 === 0 ? 'sentinel' : 'mite', m.tx + Math.cos(a) * r, m.ty + Math.sin(a) * r, { danger: m.dg, aggro: true, mission: m.id }); }
            UI.toast(`Wave ${m.wave} of 3 incoming`, 'red');
          }
          m.prog = `Wave ${m.wave}/3 · ${left} left`;
        } else m.prog = 'Return to ' + fmtDist(dd);
      } else if (m.type === 'delivery' || m.type === 'liberate') m.prog = fmtDist(dd) + ' away';
      else if (m.type === 'scan') m.prog = `${m.n || 0}/${m.need} scanned · ${fmtDist(dd)}`;
    }
  }
};
