// =====================================================================
//  GAME — stages, wave scripts, combat, music hooks, scoring, saves
// =====================================================================
const Cfg = Object.assign({ music: 0.8, sfx: 0.8, quality: 'auto', shake: 1, auto: DEV.touch, invert: false, mouse: true, fps: false, ckToggle: false }, Store.get('cw-cfg') || {});
const saveCfg = () => Store.set('cw-cfg', Cfg);
const Save = {
  key: 'cw-save', d: null,
  fresh() { return { v: 1, bars: 0, unlocked: 1, best: {}, up: { shield: 0, boost: 0, bombs: 0, lock: 0, laser: 0 }, ships: ['boombox'], ship: 'boombox', paints: ['classic'], paint: 'classic', stats: { kills: 0, perfects: 0, clears: 0, play: 0 }, done: false, t: 0 }; },
  load() { const d = Store.get(this.key); if (!d || d.v !== 1) return null; return Object.assign(this.fresh(), d, { up: Object.assign(this.fresh().up, d.up || {}), stats: Object.assign(this.fresh().stats, d.stats || {}) }); },
  write() { if (!this.d || this.d.demo) return; this.d.t = Date.now(); Store.set(this.key, this.d); }
};
let P = null;
const G = {
  state: 'load', time: 0, mode: 'rail', stage: null, si: 0, pulse: 0, snare: 0, beatFlash: 0, shake: 0, flash: 0, dmgFlash: 0, hitstop: 0,
  hits: 0, hype: 0, combo: 0, comboT: 0, drop: { on: false, pending: false }, boss: null, bossBar: null, arena: null, bossLock: 0,
  script: [], si2: 0, pending: [], timers: [], dmgK: 1, diffHp: 1, diffSpd: 1, diffFire: 1, stats: {}, texts: [], cars: [], gates: [], bombs: [], cp: null, lostWing: null, lowWarned: false
};

// ---------------------------------------------------------------------
//  Stage definitions
// ---------------------------------------------------------------------
const STAGES = [
  {
    id: 'belt', no: 1, name: 'Boom Bap Belt', sub: 'An asteroid belt over a ringed giant', sid: 'boombap', seed: 7101, bossSeed: 7104, len: 8200, speed: 56, view: 1150,
    win: { x: 20, y0: -12, y1: 12 }, rail: { wig: 70, hig: 34 }, env: ENVS.belt, boss: 'dread', medals: [70, 105, 140, 175],
    sky: { top: '#04030a', mid: '#0a0920', hor: '#171334', neb: ['#3a2a8a', '#ff5fa2', '#3ec6ff'], nebAmt: 0.5, nebScale: 1.4, band: 0.35, bandCol: '#9a8cff', sunDir: new THREE.Vector3(0.6, 0.35, -0.7), sunCol: '#ffe0b0', sunGlow: 0.6, seed: 3.3 },
    fog: ['#0d0b20', 280, 1250], light: { sky: '#8a90ff', ground: '#3a2a20', hemiI: 0.7, sun: '#ffe8d0', sunI: 2.6, dir: [0.6, 0.45, -0.6], rim: '#ff7ab0', rimI: 0.7 },
    roster: { vee: 3, line: 2, drones: 2, behind: 1.4, sentinel: 0.7, gunship: 0.5, mines: 0.8, dive: 1, rockturret: 1 },
    lines: { intro: [['doc', 'Cypherwing, you are live. The Mute is jamming every station in the galaxy. Fly the Belt and get us back on air.'], ['vee', 'Vee here, on your right wing. Watch the rocks. Lasers fire on the beat.'], ['comet', 'Lil Comet on the left! Let\'s make some noise!']], boss: [['doc', 'Big signal ahead. That\'s a battleship spinning silence on two turntables.'], ['vee', 'Take out the decks first.']] }
  },
  {
    id: 'lagoon', no: 2, name: 'Lo-Fi Lagoon', sub: 'Low flight over a sunset sea', sid: 'lofi', seed: 7201, bossSeed: 7203, len: 8600, speed: 52, view: 1400, surface: true,
    win: { x: 20, y0: -21, y1: 12 }, rail: { wig: 80, hig: 0, alt: 26 }, env: ENVS.lagoon, boss: 'levi', medals: [70, 105, 140, 175],
    sky: { top: '#2a3a8a', mid: '#8a5aa8', hor: '#ff9a6a', bot: '#ff9a6a', neb: ['#000000', '#000000', '#000000'], nebAmt: 0, sunDir: new THREE.Vector3(0, 0.1, -1), sunCol: '#ffcf8a', sunSize: 0.0045, sunGlow: 1.4, clouds: 0.85, cloudCol: '#ffc8a0', cloudDark: '#6a3a6a', seed: 1.7 },
    fog: ['#f0987a', 260, 1550], light: { sky: '#ffb08a', ground: '#205a6a', hemiI: 0.9, sun: '#ffc890', sunI: 2.4, dir: [0, 0.3, -1], rim: '#8a7aff', rimI: 0.6 }, stars: 0,
    roster: { vee: 2, line: 2, drones: 1.5, behind: 1, skimmers: 2.2, sentinel: 0.7, gunship: 0.6, dive: 0.9, buoyturret: 1 },
    lines: { intro: [['doc', 'Next stop, the Lagoon. The Mute\'s fleet is skimming the water. Stay low and stay smooth.'], ['comet', 'Is it just me, or does this place sound way too quiet?'], ['vee', 'Fly under the stone arches for silver records.']], boss: [['vee', 'Something huge is moving under the water!'], ['doc', 'It\'s a mechanical manta. Break the armour plates on its wings first.']] }
  },
  {
    id: 'nebula', no: 3, name: 'Trap Nebula', sub: 'A fleet battle through neon gas', sid: 'trap', seed: 7301, bossSeed: 7303, len: 8800, speed: 62, view: 1250,
    win: { x: 20, y0: -12, y1: 12 }, rail: { wig: 90, hig: 46 }, env: ENVS.nebula, boss: 'hydra', medals: [80, 120, 160, 200],
    sky: { top: '#0a0418', mid: '#1a0a30', hor: '#2a0e3a', neb: ['#ff2a8a', '#3a1aff', '#2ee6d6'], nebAmt: 1.1, nebScale: 1.25, band: 0.2, bandCol: '#ff8ad8', sunDir: new THREE.Vector3(-0.4, 0.3, -0.8), sunCol: '#ffd0ff', sunGlow: 0.5, seed: 7.9 },
    fog: ['#1c0a2c', 260, 1300], light: { sky: '#ff8ae0', ground: '#2a1a6a', hemiI: 0.75, sun: '#ffd0f0', sunI: 2.2, dir: [-0.4, 0.5, -0.6], rim: '#2ee6d6', rimI: 1 },
    roster: { vee: 2.5, line: 1.5, drones: 2, behind: 2, sentinel: 1, gunship: 1, mines: 1, dive: 1.4 },
    lines: { intro: [['doc', 'This is the Mute\'s main fleet. It\'s a whole armada out here.'], ['comet', 'Those cruisers are huge! Can we take them?'], ['vee', 'We don\'t have to. Just punch through.']], boss: [['doc', 'Open space ahead. Something big is coiling in the gas.'], ['vee', 'All-range mode. Fly free and keep moving!']] }
  },
  {
    id: 'city', no: 4, name: 'G-Funk Boulevard', sub: 'Low and fast down a neon city at night', sid: 'gfunk', seed: 7401, bossSeed: 7403, len: 9000, speed: 58, view: 1100, surface: true,
    win: { x: 22, y0: -19, y1: 14 }, rail: { wig: 42, hig: 0, alt: 24 }, env: ENVS.city, boss: 'bouncer', medals: [80, 120, 160, 200],
    sky: { top: '#05030e', mid: '#120a2a', hor: '#3a1a4a', bot: '#140a20', neb: ['#ff5fa2', '#3ec6ff', '#000000'], nebAmt: 0.12, nebScale: 1, sunDir: new THREE.Vector3(0.4, 0.5, -0.8), sunCol: '#b0c0ff', sunGlow: 0.25, seed: 2.2 },
    fog: ['#1a0e2c', 200, 1100], light: { sky: '#8a6aff', ground: '#ff5fa2', hemiI: 0.8, sun: '#b0c0ff', sunI: 1.4, dir: [0.4, 0.6, -0.6], rim: '#ff5fa2', rimI: 1.1 }, stars: 0.6,
    roster: { vee: 2, line: 2, drones: 2, behind: 1.6, sentinel: 0.8, gunship: 0.7, dive: 1.2, streetturret: 1.2 },
    lines: { intro: [['doc', 'Welcome to the Boulevard. This city used to have the best radio in the galaxy.'], ['comet', 'The bass is back! I can feel it in my seat!'], ['vee', 'Watch out for traffic and low bridges.']], boss: [['comet', 'What is THAT? A tank... with hydraulics?!'], ['doc', 'Shoot out the wheels and it can\'t protect its grille.']] }
  },
  {
    id: 'fortress', no: 5, name: 'Sector of Silence', sub: 'The Mute\'s fortress, where sound goes to die', sid: 'drill', seed: 7501, bossSeed: 7503, len: 9200, speed: 64, view: 1000,
    win: { x: 18, y0: -15, y1: 14 }, rail: { wig: 32, hig: 12 }, env: ENVS.fortress, boss: 'mute', medals: [90, 130, 170, 210], muffle: true,
    sky: { top: '#060306', mid: '#120608', hor: '#24080c', neb: ['#6a1010', '#2a0a2a', '#ff4b3e'], nebAmt: 0.45, nebScale: 1.1, sunDir: new THREE.Vector3(0.6, 0.3, -0.7), sunCol: '#ff8a6a', sunGlow: 0.5, seed: 5.5 },
    fog: ['#1a0a0c', 220, 1000], light: { sky: '#ff8a8a', ground: '#2a1010', hemiI: 0.6, sun: '#ffd0c0', sunI: 2.2, dir: [0.5, 0.7, -0.5], rim: '#ff2a4a', rimI: 1 },
    roster: { vee: 2, line: 1.4, drones: 2, behind: 1.6, sentinel: 1.1, gunship: 0.8, mines: 1.2, dive: 1.4, wallturret: 1.4 },
    lines: { intro: [['doc', 'This is it. The Sector of Silence. The Mute has the music locked down to a whisper.'], ['vee', 'Those red towers are jammers. Shoot them to bring the sound back.'], ['mute', 'Turn back. Nobody needs a beat.']], boss: [['doc', 'The Mute is dead ahead. Break its rings and the music comes back.'], ['comet', 'Let\'s turn this thing UP!']] }
  }
];
const SEEDS = { boombap: [7101, 7104], lofi: [7201, 7203], trap: [7301, 7303], gfunk: [7401, 7403], drill: [7501, 7503] };

// ---------------------------------------------------------------------
//  Waves (rail-relative attack patterns)
// ---------------------------------------------------------------------
const WAVES = {
  vee(r) { const x0 = r.r(-10, 10), y0 = r.r(-3, 6); for (let i = 0; i < 5; i++) { const k = i - 2; Enemy.spawn('mite', { path: Paths.approach(x0 + k * 7, y0 + Math.abs(k) * 2.5, k < 0 ? -1 : 1), delay: Math.abs(k) * 0.22, seed: i }); } },
  line(r) { const dir = r.p(0.5) ? 1 : -1, y = r.r(-4, 7), ds = r.r(85, 120); for (let i = 0; i < 6; i++) Enemy.spawn('mite', { path: Paths.cross(dir, y + Math.sin(i) * 3, ds), delay: i * 0.32, seed: i }); },
  drones(r) { const n = r.p(0.5) ? 3 : 2; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 15; Enemy.spawn('drone', { path: Paths.hold(x, r.r(-2, 6), x < 0 ? -1 : 1, 4.5 + r.r(0, 2)), delay: i * 0.4, seed: r.r(0, 9) }); } },
  behind(r) { const side = r.p(0.5) ? 1 : -1; Comm.say(pick(['vee', 'comet']), pick(['Bogeys on our six!', 'Incoming from behind!', 'Check your tail!']), 3); for (let i = 0; i < 3; i++) Enemy.spawn('raider', { path: Paths.behind(side, side * (3 + i * 7), 1 + i * 3, 3), delay: i * 0.45, seed: i }); },
  sentinel(r) { Enemy.spawn('sentinel', { path: Paths.hold(r.r(-8, 8), r.r(-1, 6), r.p(0.5) ? 1 : -1, 7.5), seed: r.r(0, 9) }); },
  gunship(r) { const side = r.p(0.5) ? 1 : -1; Enemy.spawn('gunship', { path: Paths.kf([[0, -70, side * 36, 5], [4, 45, side * 26, 7], [10, 95, side * 15, 9], [13.5, 230, side * 32, 34]]), seed: 1 }); },
  dive(r) { for (let i = 0; i < 4; i++) Enemy.spawn('mite', { path: Paths.dive(r.r(-20, 20), r.r(-6, 10)), delay: i * 0.55, seed: i }); },
  mines(r, s) { for (let i = 0; i < 8; i++) Enemy.spawn('mine', { abs: true, s: s + 260 + i * 32, x: r.r(-17, 17), y: r.r(-9, 9), face: 'none' }); },
  skimmers(r) { const A = G.stage.rail.alt, side = r.p(0.5) ? 1 : -1; for (let i = 0; i < 4; i++) Enemy.spawn('raider', { path: Paths.kf([[0, 280, side * (40 + i * 8), -A + 4], [2.5, 110, side * (12 + i * 6), -A + 5], [4.5, 40, side * 4 - i * 5 * side, -A + 7], [6, -30, -side * 40, -A + 12]]), delay: i * 0.35, seed: i, chance: 0.5 }); },
  // emplacements fixed in the world
  rockturret(r, s) { for (let i = 0; i < 2; i++) { const ss = s + 320 + i * 90, x = (i ? 1 : -1) * r.r(12, 22), y = r.r(-8, 4); W.rock(ENVS.belt.big, ss, x, y - 7, 6, r, true); const e = Enemy.spawn('turret', { abs: true, s: ss, x, y: y - 1, face: 'none' }); Game.alignTurret(e, ss, 0); } },
  buoyturret(r, s) { const A = G.stage.rail.alt; for (let i = 0; i < 3; i++) { const ss = s + 300 + i * 70, x = r.r(-24, 24); const e = Enemy.spawn('turret', { abs: true, s: ss, x, y: -A + 1.5, face: 'none' }); Game.alignTurret(e, ss, 0); } },
  streetturret(r, s) { const A = G.stage.rail.alt; for (let i = 0; i < 3; i++) { const ss = s + 300 + i * 70, x = (i % 2 ? 1 : -1) * r.r(18, 32); const e = Enemy.spawn('turret', { abs: true, s: ss, x, y: -A + 0.2, face: 'none' }); Game.alignTurret(e, ss, 0); } },
  wallturret(r, s) { for (let i = 0; i < 3; i++) { const ss = s + 300 + i * 60, sx = i % 2 ? 1 : -1, e = Enemy.spawn('turret', { abs: true, s: ss, x: sx * 41.5, y: r.r(-12, 10), face: 'none' }); Game.alignTurret(e, ss, sx > 0 ? -PI / 2 : PI / 2); } },
  jammer(r, s, sx) { const ss = s + 340, e = Enemy.spawn('jammer', { abs: true, s: ss, x: sx * 30, y: -32, face: 'none', hpMul: 1 }); Game.alignTurret(e, ss, 0); e.jammer = true; e.onDeath = () => Game.jammerDown(); }
};

// ---------------------------------------------------------------------
//  Game
// ---------------------------------------------------------------------
const Game = {
  // ---- stage setup ----
  buildScript(st) {
    const r = new RNG(st.seed * 13 + 5), ev = [], add = (s, type, o) => ev.push({ s, type, o });
    st.lines.intro.forEach((l, i) => add(40 + i * 230, 'say', l));
    const ro = Object.assign({}, st.roster);
    let s = 420, n = 0;
    while (s < st.len - 650) {
      const prog = s / st.len, w = Object.assign({}, ro);
      if (prog < 0.2) { w.sentinel = 0; w.gunship = 0; w.behind *= 0.4; }
      const kind = r.w(w);
      add(s, 'wave', { kind });
      if (prog > 0.45 && r.p(0.3)) add(s + 60, 'wave', { kind: r.pick(['vee', 'line', 'dive']) });
      if (r.p(0.32)) add(s + r.r(60, 140), 'ring', { kind: 'silver', x: r.r(-12, 12), y: r.r(-5, 5) });
      s += r.r(200, 290) * (1.12 - prog * 0.3); n++;
    }
    for (const f of [0.24, 0.52, 0.8]) add(st.len * f, 'ring', { kind: 'gold', x: r.r(-15, 15), y: r.r(-7, 8) });
    add(st.len * 0.14, 'item', { kind: 'tape', x: r.r(-8, 8), y: 2 });
    add(st.len * 0.46, 'item', { kind: 'bomb', x: r.r(-8, 8), y: 0 });
    add(st.len * 0.6, 'item', { kind: 'wrench', x: r.r(-8, 8), y: 3 });
    add(st.len * 0.7, 'item', { kind: 'tape', x: r.r(-8, 8), y: -2 });
    add(st.len * 0.5, 'checkpoint', {});
    add(st.len * 0.33, 'chase', { id: 'vee' }); add(st.len * 0.68, 'chase', { id: 'comet' });
    add(st.len * 0.42, 'wave', { kind: 'sentinel' }); add(st.len * 0.42 + 40, 'say', ['vee', 'That sentinel carries a tape upgrade. Bring it down!']);
    if (st.id === 'fortress') for (const f of [0.18, 0.38, 0.62, 0.84]) add(st.len * f, 'wave', { kind: 'jammer', sx: r.p(0.5) ? 1 : -1 });
    add(st.len - 520, 'say', st.lines.boss[0]); add(st.len - 300, 'say', st.lines.boss[1]);
    add(st.len, 'boss', {});
    ev.sort((a, b) => a.s - b.s);
    return ev;
  },
  start(si, fromCp) {
    const st = STAGES[si];
    if (Save.d.demo) { delete Save.d.demo; Save.write(); }
    G.si = si; G.stage = st; G.mode = 'rail'; G.arena = null; G.bossLock = 0; G.state = 'loading';
    UI.show('sLoad'); $('ldT').textContent = `Cueing up track ${st.no}…`; $('ldGo').classList.add('hide'); $('ldBar').style.transform = 'scaleX(1)';
    Music.muffle(true);
    setTimeout(() => {
      try { this.setup(st, fromCp); } catch (e) { console.error(e); showErr(e.message); }
    }, 40);
  },
  setup(st, fromCp) {
    const cp = fromCp ? G.cp : null;
    Boss.clear(); Enemy.clear(); Shots.clear(); EShots.clear(); Pickups.clear(); FX.clear(); this.clearProps();
    if (!st._rail) { Rail.build(st); st._rail = { N: Rail.N, len: Rail.len, pos: Rail.pos, F: Rail.F, U: Rail.U, R: Rail.R, bank: Rail.bank }; }
    else Object.assign(Rail, st._rail);
    World.setup(st);
    if (P && P.obj.parent) P.obj.parent.remove(P.obj);
    Player.create();
    G.lostWing = cp ? Object.assign({}, cp.lostWing) : {};
    Wing.init();
    Object.assign(G, { timers: [], bossDone: false, hypeHinted: false, hits: cp ? cp.hits : 0, hype: 0, combo: 0, comboT: 0, drop: { on: false, pending: false }, boss: null, bossBar: null, pending: [], texts: [], bombs: [], lowWarned: false, flash: 0, dmgFlash: 0, shake: 0, jammers: 0, time: 0 });
    G.stats = cp ? Object.assign({}, cp.stats) : { kills: 0, perfects: 0, damage: 0, pickups: 0, shots: 0, hitsOn: 0, drops: 0 };
    G.script = this.buildScript(st); G.si2 = 0;
    P.s = cp ? cp.s : 0;
    if (cp) { P.laser = cp.laser; P.bombs = cp.bombs; P.ringsGold = cp.rings; P.maxHp = cp.maxHp; P.hp = P.maxHp; }
    while (G.si2 < G.script.length && G.script[G.si2].s < P.s + 5) G.si2++;
    World.built = Math.floor((P.s - 120) / 100) - 1; World.stream(P.s);
    Player.rail(0.016); P.prev.copy(P.pos); Cam.reset();
    G.dmgK = 95 / (Music.tr ? Music.tr.bpm : 95);
    Music.autoNext = false; Music.intensity = 0.4;
    Music.play(st.sid, st.seed, true);
    G.dmgK = 95 / Music.tr.bpm;
    Music.muffle(false); Music.setMute(false); Music.filterTo(st.muffle ? 900 : 20000);
    Screens.lcdText = `TRACK ${st.no} · ${st.name.toUpperCase()} · "${Music.tr.name}" · ${Music.tr.artist}`;
    if (R3.ck) { R3.ckScene.remove(R3.ck); }
    R3.ck = Models.cockpit(Save.d.paint); R3.ckScene.add(R3.ck);
    R3.compile();
    UI.show(null); UI.showHud(true);
    G.state = 'play'; Engine.start();
    UI.banner(cp ? 'CHECKPOINT' : `TRACK ${st.no}`, cp ? 'Run it back' : st.name, '#ffd23f');
    G.hintQ = (!cp && st.no === 1 && !Save.d.stats.clears) ? [[3, 'move'], [26, 'aim'], [52, 'spin'], [78, 'bomb']] : [];
  },
  clearProps() { for (const c of G.cars) c.obj.parent && c.obj.parent.remove(c.obj); G.cars = []; for (const g of G.gates) for (const d of g.doors) d.parent && d.parent.remove(d); G.gates = []; for (const b of G.bombs) b.obj.parent && b.obj.parent.remove(b.obj); G.bombs = []; Wing.clear(); },
  // ---- scenery hooks ----
  spawnRingAt(s, x, y, kind) { if (G.state === 'play' || G.state === 'loading') Pickups.spawn(kind, s, x, y); },
  spawnRigTurrets(s) { for (const sx of [-1, 1]) { const e = Enemy.spawn('turret', { abs: true, s, x: sx * 12, y: 28.6, face: 'none' }); this.alignTurret(e, s, PI, true); } },
  alignTurret(e, s, rz, flip) { Rail.basis(s, _ma); e.obj.quaternion.setFromRotationMatrix(_ma); if (rz) e.obj.quaternion.multiply(_qb.setFromAxisAngle(Z_AX, rz)); Rail.point(s, e.x, e.y, e.pos); e.obj.position.copy(e.pos); },
  spawnTraffic(s, r) {
    if (G.mode !== 'rail' || !P) return;
    const A = G.stage.rail.alt;
    for (let i = 0; i < 3; i++) {
      const obj = Models.get('car').clone(); obj.material = MAT.std; R3.scene.add(obj);
      const lane = r.pick([-24, -12, 12, 24]), dir = lane < 0 ? 1 : -1;
      G.cars.push({ obj, s: s + i * r.r(30, 60), x: lane + r.r(-2, 2), y: -A + r.r(5, 13), v: dir * r.r(20, 40), pos: V3() });
    }
  },
  spawnGate(s, geo) {
    const doors = [];
    for (const sx of [-1, 1]) { const d = new THREE.Mesh(geo, MAT.std); R3.scene.add(d); doors.push(d); }
    G.gates.push({ s, doors, off: 36, warned: false });
  },
  jammerDown() {
    G.jammers++; const f = [900, 1800, 4200, 9000, 20000][Math.min(4, G.jammers)];
    if (G.mode === 'rail') Music.filterTo(f);
    UI.banner('JAMMER DOWN', `${G.jammers} of 4 · the music is coming back`, '#3ec6ff');
    if (G.jammers === 1) Comm.say('doc', 'That\'s it! Each jammer you break turns the volume up.', 1);
  },
  // ---- the frame ----
  after(sec, fn) { G.timers.push({ t: sec, fn }); },
  update(dt) {
    if (G.hitstop > 0) { G.hitstop -= dt; dt *= 0.15; }
    G.time += dt; Save.d.stats.play += dt;
    for (let i = G.timers.length - 1; i >= 0; i--) { const tm = G.timers[i]; tm.t -= dt; if (tm.t <= 0) { G.timers.splice(i, 1); tm.fn(); if (G.state !== 'play') return; } }
    if (G.hintQ && G.hintQ.length && G.time > G.hintQ[0][0]) UI.hint(G.hintQ.shift()[1]);
    Player.update(dt);
    if (G.mode === 'rail') {
      World.stream(P.s);
      this.runScript();
      this.updateCars(dt); this.updateGates(dt);
      if (P.s >= G.stage.len && !G.boss && !G.bossDone && P.alive) this.startBoss();
    }
    Enemy.update(dt); Boss.update(dt); Wing.update(dt);
    Shots.update(dt); EShots.update(dt); Pickups.update(dt); this.updateBombs(dt);
    FX.update(dt, R3.camera);
    G.comboT -= dt; if (G.comboT <= 0) G.combo = 0;
    G.pulse *= Math.exp(-dt * 9); G.snare *= Math.exp(-dt * 10); G.flash *= Math.exp(-dt * 5); G.dmgFlash *= Math.exp(-dt * 4);
    for (let i = G.texts.length - 1; i >= 0; i--) { const t = G.texts[i]; t.t += dt; if (t.t > 1.1) G.texts.splice(i, 1); }
    if (G.hype >= 1 && !G.drop.on && !G.drop.pending && !G.hypeHinted) { G.hypeHinted = true; UI.hint('drop'); }
    Music.intensity = clamp(0.35 + Enemy.list.filter(e => !e.dead && e.active).length * 0.08 + (G.boss ? 1 : 0) + (G.drop.on ? 0.6 : 0), 0, 2);
  },
  runScript() {
    const sc = G.script;
    while (G.si2 < sc.length && sc[G.si2].s <= P.s) {
      const e = sc[G.si2++], o = e.o;
      if (e.type === 'wave') G.pending.push(e);
      else if (e.type === 'ring') Pickups.spawn(o.kind, e.s + 220, o.x, o.y);
      else if (e.type === 'item') Pickups.spawn(o.kind, e.s + 240, o.x, o.y);
      else if (e.type === 'say') Comm.say(o[0], o[1], 1);
      else if (e.type === 'chase') Wing.chase(o.id);
      else if (e.type === 'checkpoint') { G.cp = { s: e.s, hits: G.hits, laser: P.laser, bombs: P.bombs, rings: P.ringsGold, maxHp: P.maxHp, stats: Object.assign({}, G.stats), lostWing: Object.assign({}, G.lostWing), si: G.si }; UI.banner('CHECKPOINT', 'Halfway through the track', '#2ee6a6'); Sfx.play('coin', 0.5, 0.6); Player.heal(15); }
    }
  },
  spawnWave(e) {
    if (Enemy.list.filter(x => !x.dead && !x.part).length > 26) return false;
    const r = new RNG(hash3(G.stage.seed, Math.floor(e.s), 3)), f = WAVES[e.o.kind];
    if (f) f(r, e.s, e.o.sx || 1);
    return true;
  },
  startBoss() {
    const st = G.stage;
    G.pending.length = 0; Comm.q.length = 0;
    Enemy.list.forEach(e => { if (!e.part && !e.dead) e.gone = true; });
    Music.play(st.sid, st.bossSeed); Music.intensity = 1.6;
    if (st.muffle) Music.filterTo(650);
    if (BOSSES[st.boss].arena) {
      G.mode = 'arena';
      G.arena = { c: Rail.point(st.len + 420, 0, 10, V3()), R: 400, H: 160 };
      P.hd = Math.atan2(-P.fwd.x, -P.fwd.z); P.pt = Math.asin(clamp(P.fwd.y, -1, 1)) * 0.5;
      UI.banner('ALL-RANGE MODE', 'Fly free — the arena has no rails', '#3ec6ff');
      this.after(1.4, () => { if (G.boss && G.boss.pending) Boss.spawn(st.boss); });
      Comm.say('vee', 'No rails here. Bank hard and stay on its tail!', 0);
      G.bossDone = false; G.boss = { pending: true };
    } else {
      G.bossLock = 0.85;
      Boss.spawn(st.boss);
    }
  },
  updateCars(dt) {
    for (let i = G.cars.length - 1; i >= 0; i--) {
      const c = G.cars[i]; c.s += c.v * dt;
      Rail.point(c.s, c.x, c.y, c.pos); c.obj.position.copy(c.pos); Rail.basis(c.s, _ma); c.obj.quaternion.setFromRotationMatrix(_ma); if (c.v > 0) c.obj.rotateY(PI);
      if (c.s < P.s - 40) { c.obj.parent && c.obj.parent.remove(c.obj); G.cars.splice(i, 1); continue; }
      if (P.alive && Math.abs(c.s - P.s) < 3.2 && Math.abs(c.x - P.x) < 2.6 && Math.abs(c.y - P.y) < 1.8) { Player.hurt(10, 'car'); P.vy += 30; }
    }
  },
  updateGates(dt) {
    const bp = Music.beatPos(), ph = ((bp % 4) + 4) % 4, closed = ph >= 2, warn = ph >= 1.6 && ph < 2;
    for (let i = G.gates.length - 1; i >= 0; i--) {
      const g = G.gates[i], want = closed ? 18.5 : 37;
      g.off += (want - g.off) * Math.min(1, dt * (closed ? 14 : 6));
      g.doors.forEach((d, k) => { const sx = k ? 1 : -1; const f = Rail.frame(g.s, _F2); d.position.copy(f.p).addScaledVector(f.R, sx * g.off); _a1.crossVectors(f.U, f.F); _ma.makeBasis(_a1, f.U, f.F); d.quaternion.setFromRotationMatrix(_ma); if (k) d.rotateY(PI); });
      if (warn && !g.warned && Math.abs(g.s - P.s) < 300 && g.s > P.s) { g.warned = true; Sfx.play('siren', 0.1, 2); }
      if (!warn) g.warned = false;
      if (P.alive && Math.abs(g.s - P.s) < 2 && Math.abs(P.y) < 21) { const inner = g.off - 14.5; if (Math.abs(P.x) > inner - 1.2) { Player.hurt(18, 'gate'); P.vx = -Math.sign(P.x) * 40; } }
      if (g.s < P.s - 80) { for (const d of g.doors) d.parent && d.parent.remove(d); G.gates.splice(i, 1); }
    }
  },
  // ---- combat ----
  segHit(a, b, c, r) {
    _a1.subVectors(b, a); const L = _a1.lengthSq();
    let t = L > 0 ? _a2.subVectors(c, a).dot(_a1) / L : 0; t = clamp(t, 0, 1);
    _a3.copy(a).addScaledVector(_a1, t); return _a3.distanceToSquared(c) < r * r;
  },
  shotHits(b) {
    for (const e of Enemy.list) {
      if (e.dead || !e.active || (b.hitSet && b.hitSet.has(e))) continue;
      if (!this.segHit(b.prev, b.p, e.pos, e.r + 0.5)) continue;
      if (e.inv) { FX.burst(b.p, 6, COL.white, 16, 0.2, 0.5); Sfx.play('blip', 0.12, 2.2, 0, 0.05); return true; }
      const dmg = b.dmg * (G.drop.on ? 2 : 1) * (e.armor ? 1 : 1);
      Enemy.damage(e, dmg, b.p, e.armor > 0 && e.armor < 1);
      FX.burst(b.p, 5, b.c, 14, 0.25, 0.7); G.stats.hitsOn++;
      if (b.pierce > 0) { b.pierce--; (b.hitSet || (b.hitSet = new Set())).add(e); return false; }
      return true;
    }
    const h = World.shootTest(b.p, 0.6);
    if (h) { h.k.hp[h.i] -= b.dmg; FX.burst(b.p, 5, COL.orange, 12, 0.25, 0.6); if (h.k.hp[h.i] <= 0) this.rockBreak(h.k, h.i); return true; }
    return false;
  },
  rockBreak(k, i) {
    const w = k.wp, p = _a1.set(w[i * 4], w[i * 4 + 1], w[i * 4 + 2]), r = w[i * 4 + 3];
    FX.boom(p, Math.min(4, r * 0.4), { c: k.name === 'ore' ? COL.gold : COL.orange, vel: P.frameV });
    FX.debris(p, Math.min(10, 3 + r), 10 + r * 2, r * 0.25, P.frameV);
    Sfx.play('boomS', 0.35, rnd(0.9, 1.2), 0, 0.05);
    if (k.name === 'ore') { this.addHits(2); this.popText(p, '+2', '#ffd23f'); if (Math.random() < 0.5) Pickups.spawnWorld('silver', p); }
    k.kill(i);
  },
  eshotHits(b) {
    if (!P || !P.alive) return false;
    const R = b.r + P.r;
    if (b.p.distanceToSquared(P.pos) < (R + (P.spin > 0 ? 2.5 : 0)) ** 2) {
      if (P.spin > 0) { this.reflect(b); return true; }
      Player.hurt(b.dmg, 'shot'); return true;
    }
    return false;
  },
  reflect(b) {
    const tg = Enemy.nearest(b.p, 300);
    _a1.copy(tg ? tg.pos : _a2.copy(b.p).addScaledVector(P.fwd, 100)).sub(b.p).normalize();
    Shots.fire(b.p, _a1, { dmg: 18 * G.dmgK, c: COL.gold, spd: 300, inherit: P.frameV, life: 0.9, len: 4, w: 0.5 });
    FX.burst(b.p, 6, COL.gold, 18, 0.25, 0.6); Sfx.play('blip', 0.2, 1.8, 0, 0.03);
  },
  missileHit(b, tg) {
    const k = Enemy.damage(tg, b.dmg * (G.drop.on ? 2 : 1), b.p);
    FX.burst(b.p, 18, b.c, 26, 0.4, 1); FX.ring(b.p, 8, b.c, 0.3);
    Sfx.kill(b.midi || 72, 0, 0.12);
    if (k && b.vid) { const v = this.volleys[b.vid] = (this.volleys[b.vid] || 0) + 1; if (v >= 2) { const bonus = v - 1; this.addHits(bonus); this.popText(tg.pos, `${v}× MULTI KILL  +${bonus}`, '#ffd23f'); } }
  },
  volleys: {},
  onKill(e) {
    const n = e.hits || 1;
    this.addHits(n); G.stats.kills++; Save.d.stats.kills++;
    G.combo++; G.comboT = 2.2;
    this.addHype(0.035 + Math.min(0.05, G.combo * 0.004));
    this.popText(e.pos, '+' + n, n > 2 ? '#ffd23f' : '#ffffff');
    if (Music.tr) { const ev = { root: Music.tr.key + 12, q: Music.tr.prog[0][1] }; Sfx.kill(Music.chordTone(G.lastEv || ev, G.combo, 24), 0, 0.1); }
    Sfx.play('boomS', 0.5, rnd(0.85, 1.15), 0, 0.03);
    if (e.def && e.def.drop && !e.part) { if (G.mode === 'rail') Pickups.spawnWorld(e.def.drop, e.pos).world.addScaledVector(P.railF, 30); else Pickups.spawnWorld(e.def.drop, e.pos); }
    else if (!e.part && Math.random() < 0.04) Pickups.spawnWorld('silver', e.pos);
  },
  addHits(n) { G.hits += n; },
  addHype(x) { if (G.drop.on) return; G.hype = Math.min(1, G.hype + x); },
  popText(p, txt, col) { G.texts.push({ p: p.clone(), txt, col, t: 0 }); },
  // ---- weapons ----
  laserDmg() { return [0, 10, 9, 13][P.laser] * G.dmgK; },
  fireLasers(ev) {
    const guns = Player.guns(this._guns || (this._guns = [V3(), V3()]));
    const L = P.laser, col = L === 3 ? COL.cyan : COL.green, dmg = this.laserDmg();
    let dir = _a3;
    if (P.ck) {
      _a1.set(P.aim.x, P.aim.y, 0.5).unproject(R3.camera).sub(R3.camera.position).normalize();
      const tg = Enemy.onRay(R3.camera.position, _a1, 400, Math.cos(0.05));
      dir.copy(tg ? tg.pos : _a2.copy(R3.camera.position).addScaledVector(_a1, 160));
    } else {
      const tg = Enemy.onRay(P.pos, P.fwd, 320, Math.cos(0.075));
      if (tg) { dir.copy(tg.pos).addScaledVector(tg.vel.clone().sub(P.frameV), clamp(tg.pos.distanceTo(P.pos) / 420, 0, 0.6)); }
      else dir.copy(P.pos).addScaledVector(P.fwd, 160);
    }
    const use = L === 1 ? [guns[P.shots % 2]] : guns;
    for (const g of use) {
      _a1.subVectors(dir, g).normalize();
      Shots.fire(g, _a1, { dmg, c: col, inherit: P.frameV, len: L === 3 ? 10 : 8, w: L === 3 ? 0.3 : 0.24, life: 0.75 });
      FX.add.add(g.x, g.y, g.z, 0, 0, 0, 0.08, 2.4, 1, col, 1);
    }
    P.shots++; G.stats.shots += use.length;
  },
  releaseLocks() {
    if (!P.locks.length) return;
    P.volley = P.locks.filter(e => !e.dead); this.vid = (this.vid || 0) + 1;
    for (const e of P.locks) e.lockN = 0;
    P.locks = [];
  },
  bomb() {
    if (!P || !P.alive || P.bombs <= 0 || G.state !== 'play') return;
    P.bombs--;
    const obj = Models.inst('bomb'); R3.scene.add(obj);
    G.bombs.push({ obj, p: P.pos.clone().addScaledVector(P.fwd, 3), v: P.fwd.clone().multiplyScalar(95).add(P.frameV), t: 0 });
    Sfx.play('whoosh', 0.5, 0.7); UI.hintDone('bomb');
  },
  updateBombs(dt) {
    for (let i = G.bombs.length - 1; i >= 0; i--) {
      const b = G.bombs[i]; b.t += dt; b.p.addScaledVector(b.v, dt); b.obj.position.copy(b.p); b.obj.scale.setScalar(1 + Math.sin(b.t * 30) * 0.2);
      FX.add.add(b.p.x, b.p.y, b.p.z, rnd(-3, 3), rnd(-3, 3), rnd(-3, 3), 0.4, 2, 0.2, COL.pink, 1, 1, 0);
      let boom = b.t > 1.3 || b.det;
      if (!boom) for (const e of Enemy.list) if (!e.dead && e.active && e.pos.distanceTo(b.p) < e.r + 3) { boom = true; break; }
      if (boom) { this.detonate(b.p); b.obj.parent && b.obj.parent.remove(b.obj); G.bombs.splice(i, 1); }
    }
  },
  detonate(p) {
    FX.flash(p, 220, COL.pink, 0.7); FX.ring(p, 110, COL.pink, 0.8); FX.ring(p, 70, COL.white, 0.5); FX.burst(p, 120, COL.pink, 70, 0.9, 2.4);
    Sfx.play('impact', 1, 0.6); Sfx.play('boom', 0.8, 0.7); G.shake = 1; G.flash = 0.6;
    for (const e of Enemy.list) if (!e.dead && e.active && e.pos.distanceTo(p) < 50 + e.r) Enemy.damage(e, (e.part ? 90 : 180) * G.dmgK * 1.05, p);
    for (let i = EShots.list.length - 1; i >= 0; i--) if (EShots.list[i].p.distanceTo(p) < 70) { FX.burst(EShots.list[i].p, 3, COL.pink, 10, 0.3, 0.6); EShots.list.splice(i, 1); }
  },
  triggerDrop() {
    if (G.state !== 'play' || G.hype < 1 || G.drop.on || G.drop.pending) return;
    G.drop.pending = true; Music.triggerDrop(8); UI.hintDone('drop');
    UI.banner('DROP INCOMING', 'Get ready…', '#ffd23f');
  },
  // ---- music hooks ----
  onSchedule(ev) {
    if (G.state !== 'play' || !P || !P.alive) return;
    const every = G.drop.on ? 1 : 2;
    const fireWanted = Input.fire || (Cfg.auto && !P.ck && Input.dev === 'touch' && this.autoTarget());
    if (fireWanted && ev.g % every === 0 && !(P.ck && P.painting && P.locks.length >= P.st.locks)) { ev.fp = 1; Sfx.shot(P.laser === 3 ? 'laser' : 'blaster', Music.chordTone(ev, P.shots, P.laser === 3 ? 36 : 24), ev.t); }
    if (P.volley.length) { ev.fm = P.volley.shift(); ev.fmMidi = Music.chordTone(ev, this.volleyN = (this.volleyN || 0) + 1, 36); Sfx.shot('missile', 0, ev.t); }
  },
  autoTarget() { return !!Enemy.onRay(P.pos, P.fwd, 300, Math.cos(0.3)) || !!G.boss; },
  onTick(ev) {
    G.lastEv = ev;
    if (ev.kick) G.pulse = 1; if (ev.snare) G.snare = 1;
    if (G.state !== 'play') return;
    if (ev.drop) { G.drop.on = true; G.drop.pending = false; G.stats.drops++; UI.banner('THE DROP', 'Double damage · double time', '#ffd23f'); G.shake = 1; G.flash = 1; if (P.alive) { FX.ring(P.pos, 60, COL.gold, 0.8); for (const e of Enemy.list) if (!e.dead && e.active && e.pos.distanceTo(P.pos) < 140) Enemy.damage(e, 60 * G.dmgK, P.pos); } }
    if (ev.dropEnd) { G.drop.on = false; G.hype = 0; G.hypeHinted = false; }
    if (ev.beat && G.pending.length) { const w = G.pending[0]; if (this.spawnWave(w)) G.pending.shift(); }
    if (P.alive) {
      if (ev.fp) this.fireLasers(ev);
      if (ev.fm && !ev.fm.dead) { const g = Player.guns(this._guns || (this._guns = [V3(), V3()]))[P.shots++ % 2]; Shots.missile(g, ev.fm, { dmg: 42 * G.dmgK, dir: P.fwd, inherit: P.frameV, midi: ev.fmMidi, c: [COL.yel, COL.pink, COL.cyan, COL.mint][(this.volleyN || 0) % 4] }).vid = this.vid; }
      // lock-on painting in the cockpit view
      if (P.ck && Input.fire) { P.painting = true; if (P.locks.length < P.st.locks && (ev.g % 2 === 0)) this.paint(ev); }
      else if (P.painting && !Input.fire) { P.painting = false; this.releaseLocks(); }
      if (G.drop.on && ev.kick) { FX.ring(P.pos, 20, COL.gold, 0.3); }
    }
    for (const e of Enemy.list) if (!e.dead && !e.part && e.active) EFire.onTick(e, ev);
    Boss.onTick(ev);
    if (ev.down) for (const b of G.bombs) if (b.t > 0.35) b.det = true;
  },
  paint(ev) {
    _a1.set(P.aim.x, P.aim.y, 0.5).unproject(R3.camera).sub(R3.camera.position).normalize();
    const e = Enemy.onRay(R3.camera.position, _a1, 420, Math.cos(0.11), x => x.lockN > 0 || x.inv);
    if (!e) return;
    e.lockN = P.locks.length + 1; P.locks.push(e);
    Sfx.shot('laser', Music.chordTone(ev, P.locks.length + 2, 36), ev.t);
    FX.ring(e.pos, 6 + e.r, COL.yel, 0.25);
    UI.hintDone('lock');
  },
  radarBlips() {
    const out = []; if (!P) return out;
    const f = P.fwd, rt = P.right, R = G.mode === 'arena' ? 450 : 320;
    const push = (p, c, big) => { _a1.subVectors(p, P.pos); const x = _a1.dot(rt) / R, y = -_a1.dot(f) / R; if (x * x + y * y < 1) out.push({ x, y, c, big }); };
    for (const e of Enemy.list) if (!e.dead && e.active) push(e.pos, e.part ? '#ffd23f' : '#ff4b3e', e.part);
    for (const w of Wing.list) push(w.pos, '#2ee6a6');
    return out;
  },
  // ---- endings ----
  dead() {
    G.state = 'dead'; UI.showHud(false);
    $('deadT').textContent = G.cp && G.cp.si === G.si ? 'Back to the checkpoint with your hits from then.' : 'Back to the start of the track.';
    UI.show('sDead'); Save.write();
  },
  retry() { const cp = G.cp && G.cp.si === G.si; this.start(G.si, cp); },
  stageClear() {
    if (G.state !== 'play') return;
    const st = G.stage, d = Save.d;
    G.state = 'clear'; G.bossDone = true; Engine.stop();
    const wings = Wing.list.filter(w => w.state === 'form' || w.state === 'chased').length, wb = wings * 10;
    G.hits += wb;
    const med = st.medals.filter(m => G.hits >= m).length, MED = ['No medal', 'Bronze record', 'Silver record', 'Gold record', 'Platinum record'];
    const earned = G.hits * 3 + med * 120;
    d.bars += earned; d.stats.clears++;
    const prev = d.best[st.id] || { hits: 0, medal: 0 };
    d.best[st.id] = { hits: Math.max(prev.hits, G.hits), medal: Math.max(prev.medal, med) };
    if (d.unlocked < STAGES.length && st.no >= d.unlocked) d.unlocked = st.no + 1;
    const last = st.no === STAGES.length;
    if (last) d.done = true;
    Save.write(); G.cp = null;
    UI.showHud(false);
    $('clTag').textContent = `track ${st.no} complete`; $('clT').textContent = st.name.toUpperCase();
    const acc = G.stats.shots ? Math.round(100 * Math.min(1, G.stats.hitsOn / G.stats.shots)) : 0;
    $('clStats').innerHTML = [['Hits', G.hits], ['Wingmate bonus', '+' + wb], ['Accuracy', acc + '%'], ['Perfect spins', G.stats.perfects], ['Bars earned', fmt(earned)]].map(([k, v]) => `<div><b>${v}</b><span>${k}</span></div>`).join('');
    const nextNeed = st.medals[med];
    const more = nextNeed ? nextNeed - G.hits : 0;
    $('clMed').innerHTML = `<b>${MED[med]}</b>${nextNeed ? ` · ${more} more hit${more === 1 ? '' : 's'} for a ${MED[med + 1].toLowerCase()}` : ' · top of the charts'}`;
    G.clearNext = last ? 'ending' : 'tracks';
    UI.show('sClear'); Sfx.horn(0, 0.3);
    Music.muffle(true);
  },
  quit() { Save.write(); this.toMenu(); },
  toMenu() {
    Boss.clear(); Enemy.clear(); Shots.clear(); EShots.clear(); Pickups.clear(); FX.clear(); this.clearProps();
    if (P && P.obj.parent) P.obj.parent.remove(P.obj); P = null;
    G.state = 'menu'; G.mode = 'rail'; UI.showHud(false); HUD.clear(); Engine.stop();
    Music.muffle(false); Music.setMute(false); Music.filterTo(20000); Music.autoNext = true;
    Showroom.enter();
  }
};
// smooth music low-pass used by the Sector of Silence and the Mute
Music.filterTo = function (f) {
  this.filterF = f;
  if (!AE.ctx) return;
  const t = AE.ctx.currentTime;
  if (!this.muffleOn && !this.muted) AE.mLP.frequency.setTargetAtTime(f, t, 0.35);
};
const _muffle = Music.muffle.bind(Music);
Music.muffle = function (on) { _muffle(on); if (!on && AE.ctx && this.filterF && this.filterF < 20000 && !this.muted) AE.mLP.frequency.setTargetAtTime(this.filterF, AE.ctx.currentTime, 0.12); };

// ---------------------------------------------------------------------
//  Radio chatter
// ---------------------------------------------------------------------
const PILOTS = {
  doc: { name: 'Doc Bass', col: '#b07bff', draw(g, s, t) { g.fillStyle = '#3a2a5a'; g.fillRect(0, 0, s, s); g.fillStyle = '#c89a7a'; g.beginPath(); g.ellipse(s / 2, s * 0.58, s * 0.28, s * 0.32, 0, 0, TAU); g.fill(); g.fillStyle = '#16131c'; g.fillRect(s * 0.18, s * 0.45, s * 0.64, s * 0.14); g.fillStyle = '#3ec6ff'; g.fillRect(s * 0.22, s * 0.47, s * 0.24, s * 0.09); g.fillRect(s * 0.54, s * 0.47, s * 0.24, s * 0.09); g.strokeStyle = '#ffd23f'; g.lineWidth = s * 0.07; g.beginPath(); g.arc(s / 2, s * 0.5, s * 0.36, PI * 1.05, PI * 1.95); g.stroke(); g.fillStyle = '#ffd23f'; g.fillRect(s * 0.08, s * 0.42, s * 0.12, s * 0.24); g.fillRect(s * 0.8, s * 0.42, s * 0.12, s * 0.24); g.fillStyle = '#16131c'; g.fillRect(s * 0.4, s * 0.76 + Math.sin(t * 20) * s * 0.02, s * 0.2, s * 0.04); } },
  vee: { name: 'Vee', col: '#2ee6a6', draw(g, s, t) { g.fillStyle = '#0e3a30'; g.fillRect(0, 0, s, s); g.fillStyle = '#d8d8e0'; g.fillRect(s * 0.14, s * 0.26, s * 0.72, s * 0.56); g.fillStyle = '#16131c'; for (const x of [0.33, 0.67]) { g.beginPath(); g.arc(s * x, s * 0.52, s * 0.15, 0, TAU); g.fill(); g.fillStyle = '#2ee6a6'; g.beginPath(); g.arc(s * x, s * 0.52, s * (0.06 + 0.02 * Math.sin(t * 9)), 0, TAU); g.fill(); g.fillStyle = '#16131c'; } g.strokeStyle = '#d8d8e0'; g.lineWidth = s * 0.05; g.beginPath(); g.arc(s / 2, s * 0.26, s * 0.2, PI, 0); g.stroke(); g.fillStyle = '#ff5fa2'; g.fillRect(s * 0.2, s * 0.72, s * 0.6, s * 0.05); } },
  comet: { name: 'Lil Comet', col: '#ff5fa2', draw(g, s, t) { g.fillStyle = '#2a1030'; g.fillRect(0, 0, s, s); g.fillStyle = '#ff8a3c'; g.beginPath(); g.moveTo(s * 0.5, s * 0.02); g.quadraticCurveTo(s * 0.9, s * 0.3, s * 0.78, s * 0.5); g.lineTo(s * 0.22, s * 0.5); g.quadraticCurveTo(s * 0.1, s * 0.3, s * 0.5, s * 0.02); g.fill(); g.fillStyle = '#f2f0f6'; g.beginPath(); g.arc(s / 2, s * 0.6, s * 0.3, 0, TAU); g.fill(); g.fillStyle = '#7d3cff'; g.beginPath(); g.roundRect ? g.roundRect(s * 0.26, s * 0.5, s * 0.48, s * 0.18, s * 0.08) : g.rect(s * 0.26, s * 0.5, s * 0.48, s * 0.18); g.fill(); g.fillStyle = '#ffd23f'; g.fillRect(s * 0.32, s * 0.55, s * 0.08, s * 0.06); g.fillRect(s * 0.58, s * 0.55, s * 0.08, s * 0.06); } },
  mute: { name: 'The Mute', col: '#ff2a4a', draw(g, s, t) { g.fillStyle = '#100608'; g.fillRect(0, 0, s, s); for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.12})`; g.fillRect(0, Math.random() * s, s, 2); } g.fillStyle = '#ff2a4a'; g.beginPath(); g.ellipse(s / 2, s / 2, s * 0.36, s * (0.2 + 0.05 * Math.sin(t * 3)), 0, 0, TAU); g.fill(); g.fillStyle = '#050407'; g.beginPath(); g.arc(s / 2, s / 2, s * 0.1, 0, TAU); g.fill(); } }
};
const Comm = {
  q: [], cur: null, t: 0,
  say(who, text, pri) {
    if (G.state !== 'play' && G.state !== 'loading') return;
    if (this.cur && this.cur.text === text) return;
    if (this.q.some(x => x.text === text)) return;
    if (pri === 0) this.q.unshift({ who, text }); else if (this.q.length < 3) this.q.push({ who, text });
  },
  update(dt) {
    const box = $('comm');
    if (this.cur) {
      this.t -= dt;
      PILOTS[this.cur.who].draw(this.g, 96, G.time);
      if (this.t <= 0) { this.cur = null; box.classList.add('hide'); }
    }
    if (!this.cur && this.q.length && G.state === 'play') {
      this.cur = this.q.shift(); const p = PILOTS[this.cur.who];
      this.t = 2.2 + this.cur.text.length * 0.045;
      $('commN').textContent = p.name; $('commN').style.color = p.col; $('commT').textContent = this.cur.text;
      box.style.setProperty('--cc', p.col); box.classList.remove('hide');
      Sfx.play('static', 0.12, 1.4, 0, 0.2);
    }
  },
  clear() { this.q.length = 0; this.cur = null; const b = $('comm'); if (b) b.classList.add('hide'); }
};
