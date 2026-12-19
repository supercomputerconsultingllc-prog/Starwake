// =====================================================================
//  WORLD — an endless, seeded universe of sectors, zones and lairs
// =====================================================================
const SECTOR = 3600;
const ZONES = [
  { id: 0, name: 'The Block', r1: 1.8, rate: 0.55, col: '#ff5fa2' },
  { id: 1, name: 'Uptown Belt', r1: 4.6, rate: 0.85, col: '#3ec6ff' },
  { id: 2, name: 'Static Wastes', r1: 7.6, rate: 1, col: '#ff7a1a' },
  { id: 3, name: 'The Underground', r1: 10.6, rate: 1.15, col: '#7bd93c' },
  { id: 4, name: 'Deep Cypher', r1: 1e9, rate: 1.3, col: '#ffd23f' }
];
const zoneOf = ring => { for (const z of ZONES) if (ring < z.r1) return z.id; return 4; };
const secOf = v => Math.floor((v + SECTOR / 2) / SECTOR);
const skey = (sx, sy) => sx + ',' + sy;
const STAR_COLS = ['#ffd27a', '#ffb05a', '#ff6a4a', '#9fd0ff', '#fff6e8', '#ff8ad8', '#c4ff8a'];
const SYL = ['Ka', 'Zu', 'Ro', 'Mi', 'Ve', 'Lo', 'Ny', 'Ex', 'Qua', 'Tor', 'Bex', 'Dre', 'Sol', 'Yah', 'Zay', 'Kru', 'Nim', 'Vox', 'Ju', 'Pha', 'Rin', 'Teo', 'Gal', 'Mar', 'Oz', 'Sti', 'Lux', 'Fen'];
const STREETS = ['Heights', 'Boulevard', 'Avenue', 'Gardens', 'Plaza', 'Parkway', 'Crossing', 'Projects', 'Terrace', 'Square', 'Junction', 'Hills', 'Corner', 'Row'];
const STATION_NAMES = ['The Cypher', 'Club Nebula', 'Studio Nine', 'The Record Shop', 'Crate Diggers', 'Block Party', 'The Boombox', 'Bodega 77', 'Mixtape Exchange', 'Vinyl Junction', 'Beat Lab', 'The Booth', 'The Bassment', 'Corner Store', 'Rhyme Depot', 'The Stoop', 'Sound Clash', 'Echo Chamber', 'Wax Museum', 'The Turntable', 'Breakbeat Bay', 'Sample Shack'];
const LAIRS = [
  { boss: 'bootleg', zone: 1, ring: 3.5, name: 'DJ Bootleg', title: 'The pirate king of Uptown' },
  { boss: 'colossus', zone: 2, ring: 6.4, name: 'Hush Colossus', title: 'Warden of the Static Wastes' },
  { boss: 'hydra', zone: 3, ring: 9.4, name: 'Feedback Hydra', title: 'Coil of the Underground' },
  { boss: 'mute', zone: 4, ring: 12.6, name: 'The Mute', title: 'The silence at the end of the galaxy' }
];

const World = {
  seed: 1, cache: new Map(), lairs: [], active: new Map(),
  init(seed) {
    this.seed = seed >>> 0; this.cache.clear(); this.active.clear();
    const r = new RNG(hash3(this.seed, 999, 7));
    let a0 = r.r(0, TAU);
    this.lairs = LAIRS.map((L, i) => {
      const a = a0 + i * 2.1 + r.r(-0.4, 0.4);
      let sx = Math.round(Math.cos(a) * L.ring), sy = Math.round(Math.sin(a) * L.ring);
      if (zoneOf(Math.hypot(sx, sy)) !== L.zone) { sx = Math.round(Math.cos(a) * (L.ring + 0.4)); sy = Math.round(Math.sin(a) * (L.ring + 0.4)); }
      return { ...L, idx: i, sx, sy, key: skey(sx, sy), x: sx * SECTOR, y: sy * SECTOR };
    });
  },
  lairAt(sx, sy) { for (const L of this.lairs) if (L.sx === sx && L.sy === sy) return L; return null; },
  sysName(r) { const n = r.pick(SYL) + r.pick(SYL).toLowerCase() + (r.p(0.35) ? r.pick(SYL).toLowerCase() : ''); return n + ' ' + r.pick(STREETS); },
  info(sx, sy) {
    const k = skey(sx, sy); let s = this.cache.get(k);
    if (s) return s;
    if (this.cache.size > 3000) this.cache.clear();
    const r = new RNG(hash3(this.seed, sx, sy)), ring = Math.hypot(sx, sy), zone = zoneOf(ring);
    const cx = sx * SECTOR, cy = sy * SECTOR, jx = r.r(-0.16, 0.16) * SECTOR, jy = r.r(-0.16, 0.16) * SECTOR;
    s = { sx, sy, key: k, ring, zone, danger: Math.max(1, Math.round(ring * 1.05)), cx, cy, type: 'empty', name: '', star: null, planets: [], station: null, pylon: null, rocks: null, crates: [], bh: null, worm: null, neb: null, lair: null, wrecks: [], tape: null, guards: 0, outpost: null };
    const lair = this.lairAt(sx, sy);
    if (sx === 0 && sy === 0) s.type = 'home';
    else if (lair) { s.type = 'lair'; s.lair = lair; }
    else if (sx === 1 && sy === 0) s.type = 'system';
    else s.type = r.w(zone === 0 ? { system: 42, asteroids: 22, nebula: 14, empty: 16, derelict: 6 } : { system: 34, asteroids: 17, nebula: 12, empty: 14, derelict: 8, outpost: 8, blackhole: 3.5, wormhole: 3.5 });
    if (s.type === 'home' || s.type === 'system') {
      const home = s.type === 'home';
      s.name = home ? 'Origin Square' : this.sysName(r);
      s.star = { x: home ? 0 : cx + jx, y: home ? 0 : cy + jy, r: home ? 150 : r.r(110, 175), col: home ? '#ffd27a' : r.pick(STAR_COLS) };
      const n = home ? 3 : r.i(1, 3), pw = { terran: 14, ocean: 10, desert: 14, ice: 12, lava: zone === 2 ? 22 : 9, gas: 7, gasB: 6, gasO: 6, toxic: zone === 3 ? 20 : 7, neon: 5, vinyl: 1.6 };
      for (let i = 0; i < n; i++) {
        const ptype = home && i === 0 ? 'terran' : r.w(pw), gas = ptype.startsWith('gas');
        s.planets.push({ key: k + ':' + i, idx: i, seed: hash3(this.seed, sx * 31 + i, sy * 17 - i), ptype, gas, r: gas ? r.r(165, 240) : r.r(88, 160), orbit: 560 + i * 440 + r.r(0, 110), a0: r.r(0, TAU), w: r.r(0.006, 0.016) * (r.p(0.5) ? 1 : -1), rings: gas ? r.p(0.55) : r.p(0.08), ringCol: r.pick(['#e9d6b0', '#bfe3ff', '#ffc2e0', '#d6ffc2']), name: s.name.split(' ')[0] + ' ' + ['I', 'II', 'III', 'IV'][i], x: 0, y: 0 });
      }
      const sa = r.r(0, TAU), sd = home ? 760 : r.r(720, 1120);
      if (home || r.p(0.6)) s.station = { x: s.star.x + Math.cos(sa) * sd, y: s.star.y + Math.sin(sa) * sd, name: home ? 'The Block' : r.pick(STATION_NAMES), key: k, sx, sy };
      if (!home) { const pa = sa + PI + r.r(-0.9, 0.9), pd = r.r(430, 620); s.pylon = { x: s.star.x + Math.cos(pa) * pd, y: s.star.y + Math.sin(pa) * pd }; s.guards = Math.min(7, 2 + Math.floor(s.danger / 2) + r.i(0, 1)); }
    } else if (s.type === 'asteroids') {
      s.name = r.pick(['The', 'Old', 'Broken', 'Golden']) + ' ' + r.pick(['Rubble', 'Belt', 'Gravel Pit', 'Quarry', 'Boneyard']);
      s.rocks = { x: cx + jx, y: cy + jy, n: r.i(26, 42), rad: r.r(950, 1400), belt: r.p(0.5) };
      for (let i = 0; i < r.i(0, 2); i++) s.crates.push({ x: s.rocks.x + r.r(-900, 900), y: s.rocks.y + r.r(-900, 900) });
    } else if (s.type === 'nebula') {
      s.name = r.pick(['Velvet', 'Hazy', 'Purple', 'Smoky', 'Silk']) + ' ' + r.pick(['Haze', 'Cloud', 'Veil', 'Fog']);
      s.neb = []; for (let i = 0; i < r.i(7, 11); i++) s.neb.push({ x: cx + r.r(-1500, 1500), y: cy + r.r(-1500, 1500), s: r.r(900, 1700), i: r.i(0, 3), rot: r.r(0, TAU) });
      for (let i = 0; i < r.i(2, 4); i++) s.crates.push({ x: cx + r.r(-1300, 1300), y: cy + r.r(-1300, 1300) });
      if (r.p(0.5)) s.tape = { x: cx + r.r(-1100, 1100), y: cy + r.r(-1100, 1100) };
    } else if (s.type === 'derelict') {
      s.name = 'Wreck of the ' + r.pick(['Golden Era', 'Last Verse', 'Big Payback', 'B-Side', 'Remix', 'Encore']);
      for (let i = 0; i < r.i(4, 7); i++) s.wrecks.push({ x: cx + r.r(-1000, 1000), y: cy + r.r(-1000, 1000), rot: r.r(0, TAU), s: r.r(1.4, 2.6), k: r.i(0, 2) });
      for (let i = 0; i < r.i(3, 5); i++) s.crates.push({ x: cx + r.r(-1100, 1100), y: cy + r.r(-1100, 1100) });
      s.guards = r.i(2, 4);
      if (r.p(0.22)) s.tape = { x: cx + r.r(-700, 700), y: cy + r.r(-700, 700) };
    } else if (s.type === 'outpost') {
      s.name = 'Bootlegger ' + r.pick(['Den', 'Hideout', 'Pressing Plant', 'Stash', 'Chop Shop']);
      s.outpost = { x: cx + jx, y: cy + jy, n: Math.min(6, 3 + Math.floor(s.danger / 3)) };
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; s.crates.push({ x: s.outpost.x + Math.cos(a) * 160, y: s.outpost.y + Math.sin(a) * 160 }); }
      s.guards = r.i(2, 3);
    } else if (s.type === 'blackhole') {
      s.name = r.pick(['The Drain', 'Low End Theory', 'Gravity Well', 'The Sink']);
      s.bh = { x: cx + jx * 0.5, y: cy + jy * 0.5, r: 92 };
      for (let i = 0; i < r.i(4, 6); i++) s.crates.push({ orbit: r.r(480, 900), a0: r.r(0, TAU), w: r.r(0.08, 0.16), x: 0, y: 0 });
      if (r.p(0.4)) s.tape = { x: s.bh.x + r.r(-600, 600), y: s.bh.y + r.r(-600, 600) };
    } else if (s.type === 'wormhole') {
      s.name = 'Wormhole';
      const a = r.r(0, TAU), d = r.r(3, 6);
      let tx = sx + Math.round(Math.cos(a) * d), ty = sy + Math.round(Math.sin(a) * d);
      if ((tx === 0 && ty === 0) || this.lairAt(tx, ty)) tx += 1;
      s.worm = { x: cx + jx, y: cy + jy, tx, ty };
    } else if (s.type === 'lair') {
      s.name = lair.name + "'s lair";
    } else {
      s.name = 'Deep space';
      if (r.p(0.25)) s.crates.push({ x: cx + r.r(-1200, 1200), y: cy + r.r(-1200, 1200) });
      if (r.p(0.06)) s.tape = { x: cx + r.r(-1200, 1200), y: cy + r.r(-1200, 1200) };
    }
    this.cache.set(k, s);
    return s;
  },
  planetPos(p, star, t) { const a = p.a0 + p.w * t; p.x = star.x + Math.cos(a) * p.orbit; p.y = star.y + Math.sin(a) * p.orbit; p.ang = a; return p; },
  // stream sectors around the player
  stream(px, py) {
    const psx = secOf(px), psy = secOf(py);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const k = skey(psx + dx, psy + dy);
      if (!this.active.has(k)) { const s = this.info(psx + dx, psy + dy); this.active.set(k, s); Game.activateSector(s); }
    }
    for (const [k, s] of this.active) if (Math.max(Math.abs(s.sx - psx), Math.abs(s.sy - psy)) >= 3) { this.active.delete(k); Game.deactivateSector(s); }
  },
  nearestUnliberated(sx0, sy0, maxR, zone) {
    let best = null, bd = Infinity;
    for (let r = 1; r <= maxR; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const s = this.info(sx0 + dx, sy0 + dy);
      if (s.type !== 'system' || Save.d.liberated[s.key]) continue;
      if (zone !== undefined && s.zone !== zone) continue;
      const d = dx * dx + dy * dy; if (d < bd) { bd = d; best = s; }
    }
    return best;
  }
};
