// =====================================================================
//  COSMIC CYPHER — core helpers: math, seeded RNG, noise, storage, grid
// =====================================================================
const TAU = Math.PI * 2, PI = Math.PI;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const invLerp = (a, b, v) => clamp((v - a) / (b - a), 0, 1);
const d2 = (ax, ay, bx, by) => { const x = ax - bx, y = ay - by; return x * x + y * y; };
const hyp = Math.hypot;
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; else if (d < -PI) d += TAU; return d; };
const rnd = (a, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const rndi = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const pick = a => a[(Math.random() * a.length) | 0];
const chance = p => Math.random() < p;
const easeOut = t => 1 - (1 - t) ** 3;
const easeBack = t => { const c = 1.70158; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };
const fmt = n => { n = Math.floor(n); return n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'M' : n >= 1e5 ? Math.round(n / 1e3) + 'k' : n.toLocaleString('en-US'); };
const fmtDist = u => (u >= 1000 ? (u / 1000).toFixed(1) + 'k' : Math.round(u) + '');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = id => document.getElementById(id);

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash3(a, b, c) {
  let h = (a | 0) ^ 0x9e3779b9;
  h = Math.imul(h ^ (b | 0), 0x85ebca6b); h ^= h >>> 13;
  h = Math.imul(h ^ (c | 0), 0xc2b2ae35); h ^= h >>> 16;
  h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 15;
  return h >>> 0;
}
class RNG {
  constructor(s) { this.f = mulberry32(s >>> 0); }
  n() { return this.f(); }
  r(a, b) { return a + (b - a) * this.f(); }
  i(a, b) { return Math.floor(a + (b - a + 1) * this.f()); }
  pick(a) { return a[Math.floor(this.f() * a.length)]; }
  p(x) { return this.f() < x; }
  w(obj) { let t = 0; for (const k in obj) t += obj[k]; let r = this.f() * t; for (const k in obj) { r -= obj[k]; if (r <= 0) return k; } return Object.keys(obj)[0]; }
}

// ---- colour helpers ----
const _hexCache = new Map();
function hexRGB(h) {
  let v = _hexCache.get(h);
  if (!v) {
    const s = h.replace('#', '');
    const n = parseInt(s.length === 3 ? s.split('').map(c => c + c).join('') : s, 16);
    v = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    _hexCache.set(h, v);
  }
  return v;
}
const rgba = (h, a) => { const c = hexRGB(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
function shade(h, amt) { // amt -1..1 : darken / lighten
  const c = hexRGB(h);
  const f = amt < 0 ? x => x * (1 + amt) : x => x + (255 - x) * amt;
  return '#' + c.map(x => clamp(Math.round(f(x)), 0, 255).toString(16).padStart(2, '0')).join('');
}
function mixHex(a, b, t) {
  const A = hexRGB(a), B = hexRGB(b);
  return '#' + A.map((x, i) => clamp(Math.round(lerp(x, B[i], t)), 0, 255).toString(16).padStart(2, '0')).join('');
}
function hsl2hex(h, s, l) {
  h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
  const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return '#' + [f(0), f(8), f(4)].map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
}

// ---- 3D simplex noise (seedable) ----
const Noise = (() => {
  const grad3 = new Float32Array([1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1, 0, 1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, -1, 0, 1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1]);
  const perm = new Uint8Array(512), pm12 = new Uint8Array(512);
  const F3 = 1 / 3, G3 = 1 / 6;
  function seed(s) {
    const r = mulberry32(s), p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = p[i]; p[i] = p[j]; p[j] = t; }
    for (let i = 0; i < 512; i++) { perm[i] = p[i & 255]; pm12[i] = perm[i] % 12; }
  }
  function n3(xin, yin, zin) {
    let n0 = 0, n1 = 0, n2 = 0, n3v = 0;
    const s = (xin + yin + zin) * F3;
    const i = Math.floor(xin + s), j = Math.floor(yin + s), k = Math.floor(zin + s);
    const t = (i + j + k) * G3;
    const x0 = xin - (i - t), y0 = yin - (j - t), z0 = zin - (k - t);
    let i1, j1, k1, i2, j2, k2;
    if (x0 >= y0) {
      if (y0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
      else if (x0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1; }
      else { i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1; }
    } else {
      if (y0 < z0) { i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1; }
      else if (x0 < z0) { i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1; }
      else { i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
    }
    const x1 = x0 - i1 + G3, y1 = y0 - j1 + G3, z1 = z0 - k1 + G3;
    const x2 = x0 - i2 + 2 * G3, y2 = y0 - j2 + 2 * G3, z2 = z0 - k2 + 2 * G3;
    const x3 = x0 - 1 + 3 * G3, y3 = y0 - 1 + 3 * G3, z3 = z0 - 1 + 3 * G3;
    const ii = i & 255, jj = j & 255, kk = k & 255;
    let t0 = 0.6 - x0 * x0 - y0 * y0 - z0 * z0;
    if (t0 > 0) { const g = pm12[ii + perm[jj + perm[kk]]] * 3; t0 *= t0; n0 = t0 * t0 * (grad3[g] * x0 + grad3[g + 1] * y0 + grad3[g + 2] * z0); }
    let t1 = 0.6 - x1 * x1 - y1 * y1 - z1 * z1;
    if (t1 > 0) { const g = pm12[ii + i1 + perm[jj + j1 + perm[kk + k1]]] * 3; t1 *= t1; n1 = t1 * t1 * (grad3[g] * x1 + grad3[g + 1] * y1 + grad3[g + 2] * z1); }
    let t2 = 0.6 - x2 * x2 - y2 * y2 - z2 * z2;
    if (t2 > 0) { const g = pm12[ii + i2 + perm[jj + j2 + perm[kk + k2]]] * 3; t2 *= t2; n2 = t2 * t2 * (grad3[g] * x2 + grad3[g + 1] * y2 + grad3[g + 2] * z2); }
    let t3 = 0.6 - x3 * x3 - y3 * y3 - z3 * z3;
    if (t3 > 0) { const g = pm12[ii + 1 + perm[jj + 1 + perm[kk + 1]]] * 3; t3 *= t3; n3v = t3 * t3 * (grad3[g] * x3 + grad3[g + 1] * y3 + grad3[g + 2] * z3); }
    return 32 * (n0 + n1 + n2 + n3v);
  }
  function fbm(x, y, z, oct) {
    let a = 1, f = 1, s = 0, n = 0;
    for (let o = 0; o < oct; o++) { s += a * n3(x * f, y * f, z * f); n += a; a *= 0.5; f *= 2.03; }
    return s / n;
  }
  function ridge(x, y, z, oct) {
    let a = 1, f = 1, s = 0, n = 0;
    for (let o = 0; o < oct; o++) { const v = 1 - Math.abs(n3(x * f, y * f, z * f)); s += a * v * v; n += a; a *= 0.5; f *= 2.1; }
    return s / n;
  }
  seed(1337);
  return { seed, n3, fbm, ridge };
})();

// ---- safe storage ----
const Store = {
  get(k) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
};

// ---- device & quality ----
const DEV = (() => {
  const coarse = (() => { try { return matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } })();
  const ua = navigator.userAgent || '';
  const iPadOS = navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform || '');
  const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || iPadOS;
  let reduced = false; try { reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* ignore */ }
  return { touch: coarse || mobile, mobile, reduced, dpr: window.devicePixelRatio || 1 };
})();
const Q = { level: DEV.mobile ? 1 : 2, dpr: 1, maxParticles: DEV.mobile ? 380 : 700, spr: DEV.mobile ? 2 : 2.6, planetMax: DEV.mobile ? 512 : 768 };

// ---- uniform spatial hash for collisions ----
const SH = {
  s: 140, m: new Map(), pool: [], used: 0, big: [],
  clear() { this.m.clear(); this.used = 0; this.big.length = 0; },
  add(e) {
    if (e.r > 68) { this.big.push(e); return; }
    const k = ((Math.floor(e.x / this.s) & 0xffff) << 16) | (Math.floor(e.y / this.s) & 0xffff);
    let a = this.m.get(k);
    if (!a) { a = this.pool[this.used] || (this.pool[this.used] = []); this.used++; a.length = 0; this.m.set(k, a); }
    a.push(e);
  },
  q(x, y, r, out) {
    out.length = 0;
    const s = this.s, m = 70;
    const x0 = Math.floor((x - r - m) / s), x1 = Math.floor((x + r + m) / s);
    const y0 = Math.floor((y - r - m) / s), y1 = Math.floor((y + r + m) / s);
    for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) {
      const a = this.m.get(((cx & 0xffff) << 16) | (cy & 0xffff));
      if (a) for (let i = 0; i < a.length; i++) out.push(a[i]);
    }
    for (let i = 0; i < this.big.length; i++) out.push(this.big[i]);
    return out;
  }
};

// distance from point to segment (squared)
function segD2(px, py, ax, ay, bx, by) {
  const vx = bx - ax, vy = by - ay, wx = px - ax, wy = py - ay;
  const L = vx * vx + vy * vy || 1;
  const t = clamp((wx * vx + wy * vy) / L, 0, 1);
  return d2(px, py, ax + vx * t, ay + vy * t);
}

// ---- bold sticker-style SVG icons ----
const ICONS = {
  radio: '<rect x="3" y="8" width="18" height="12" rx="2"/><circle cx="9" cy="14" r="3"/><path d="M15 12h3M15 16h3M6 8l11-5"/>',
  map: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>',
  boost: '<path d="M4 6l7 6-7 6M12 6l7 6-7 6"/>',
  drop: '<path d="M13 2L4 14h7l-1 8 9-12h-7z" fill="currentColor"/>',
  act: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3" fill="currentColor"/>',
  gold: '<path d="M3 18l3-8h12l3 8z" fill="currentColor"/><path d="M8 10l1.5-4h5L16 10"/>',
  note: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3" fill="currentColor"/><circle cx="17" cy="16" r="3" fill="currentColor"/>',
  heart: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11z" fill="currentColor"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  gear: '<circle cx="12" cy="12" r="3.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.8.4-1 1-1 1.7M12 17h.01"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  skull: '<path d="M12 3c-4.5 0-8 3-8 7.5 0 2.5 1.2 4.2 3 5.3V19h10v-3.2c1.8-1.1 3-2.8 3-5.3C20 6 16.5 3 12 3z"/><circle cx="9" cy="11" r="1.8" fill="currentColor"/><circle cx="15" cy="11" r="1.8" fill="currentColor"/><path d="M10 19v2M14 19v2"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  rocket: '<path d="M12 3c3 2 5 6 4 11l-2 2h-4l-2-2C7 9 9 5 12 3z"/><path d="M8 14l-3 3 1 3 3-2M16 14l3 3-1 3-3-2"/><circle cx="12" cy="9" r="1.5"/>',
  wrench: '<path d="M14.5 5.5a4 4 0 0 0-5 5L3 17l4 4 6.5-6.5a4 4 0 0 0 5-5l-2.5 2.5-3-1-1-3z"/>',
  target: '<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
  ship: '<path d="M3 12l7-6h7l4 6-4 6h-7z"/><path d="M10 6v12"/>',
  spray: '<rect x="7" y="9" width="8" height="12" rx="2"/><path d="M9 9V6h4v3M13 4h2M17 3l2-1M17 6h3M17 9l2 1"/>',
  tape: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="8.5" cy="12" r="2"/><circle cx="15.5" cy="12" r="2"/><path d="M7 18l2-3h6l2 3"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8"/>',
  speaker: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="14" r="4"/><circle cx="12" cy="7" r="1.5"/>',
  magnet: '<path d="M6 4v8a6 6 0 0 0 12 0V4h-4v8a2 2 0 0 1-4 0V4z"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6"/>',
  fire: '<path d="M12 21c-4 0-7-3-7-7 0-4 4-6 4-11 3 2 5 5 5 8 1-1 2-2 2-4 2 2 3 4 3 7 0 4-3 7-7 7z"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  portal: '<circle cx="12" cy="12" r="9"/><path d="M12 7a5 5 0 1 0 5 5"/>',
  dock: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" fill="currentColor"/>',
  crown: '<path d="M3 18h18L19 7l-4 4-3-6-3 6-4-4z" fill="currentColor"/>',
  drone: '<circle cx="12" cy="12" r="4"/><path d="M4 6h5M15 6h5M4 18h5M15 18h5M8 8l2 2M16 8l-2 2M8 16l2-2M16 16l-2-2"/>',
  split: '<path d="M4 12h6l6-6M10 12l6 6M10 12h10"/>',
  pierce: '<path d="M3 12h18M15 6l6 6-6 6"/><circle cx="8" cy="12" r="3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>',
  vinyl: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 5a7 7 0 0 1 7 7"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z" fill="currentColor"/>',
  chain: '<rect x="2" y="9" width="10" height="6" rx="3"/><rect x="12" y="9" width="10" height="6" rx="3"/>',
  wave: '<path d="M2 12c2-5 4-5 6 0s4 5 6 0 4-5 6 0"/>',
  full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>'
};
const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ICONS.star}</svg>`;
