// =====================================================================
//  ASSETS — every sprite is painted procedurally at high resolution
// =====================================================================
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function circ(g, x, y, r) { g.beginPath(); g.arc(x, y, Math.max(0.01, r), 0, TAU); }
function poly(g, p) { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); }
function lg(g, x0, y0, x1, y1, st) { const q = g.createLinearGradient(x0, y0, x1, y1); for (const [o, c] of st) q.addColorStop(o, c); return q; }
function rg(g, x, y, r0, r1, st, fx, fy) { const q = g.createRadialGradient(fx === undefined ? x : fx, fy === undefined ? y : fy, r0, x, y, r1); for (const [o, c] of st) q.addColorStop(o, c); return q; }
function metalG(g, x0, y0, x1, y1, type) {
  return type === 'gold'
    ? lg(g, x0, y0, x1, y1, [[0, '#fff4b8'], [0.28, '#ffd23f'], [0.52, '#a86f0c'], [0.78, '#ffe07a'], [1, '#7c5005']])
    : lg(g, x0, y0, x1, y1, [[0, '#ffffff'], [0.28, '#c9d2de'], [0.52, '#626d7d'], [0.78, '#e8eef5'], [1, '#434a57']]);
}
function silhouette(c) { const s = mkCanvas(c.width, c.height), g = s.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, s.width, s.height); return s; }
function makeSpr(ww, wh, draw, flash, scale) {
  const k = scale || Q.spr, c = mkCanvas(ww * k, wh * k), g = c.getContext('2d');
  g.translate(c.width / 2, c.height / 2); g.scale(k, k); g.lineJoin = 'round'; g.lineCap = 'round';
  draw(g);
  const s = { c, hw: ww / 2, hh: wh / 2 };
  if (flash) s.fl = silhouette(c);
  return s;
}
// shade each facet of a convex polygon by its facing toward a top-left light
function facets(g, pts, base, edge) {
  const n = pts.length / 2;
  for (let i = 0; i < n; i++) {
    const x1 = pts[i * 2], y1 = pts[i * 2 + 1], x2 = pts[((i + 1) % n) * 2], y2 = pts[((i + 1) % n) * 2 + 1];
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, L = Math.hypot(mx, my) || 1;
    const dot = (-mx * 0.6 - my * 0.8) / L;
    g.fillStyle = shade(base, dot * 0.35);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(x1, y1); g.lineTo(x2, y2); g.closePath(); g.fill();
  }
  if (edge) { poly(g, pts); g.strokeStyle = edge; g.lineWidth = 0.9; g.stroke(); }
}
function muteIcon(g, x, y, s, col) {
  g.save(); g.translate(x, y); g.scale(s / 10, s / 10);
  g.fillStyle = col; poly(g, [-7, -3, -3, -3, 2, -7, 2, 7, -3, 3, -7, 3]); g.fill();
  g.strokeStyle = col; g.lineWidth = 1.8; g.beginPath(); g.moveTo(4, -3.5); g.lineTo(9, 3.5); g.moveTo(9, -3.5); g.lineTo(4, 3.5); g.stroke();
  g.restore();
}
function hazard(g, x, y, w, h, c1, c2) {
  g.save(); rr(g, x, y, w, h, Math.min(w, h) * 0.2); g.clip(); g.fillStyle = c1; g.fillRect(x, y, w, h); g.fillStyle = c2;
  for (let k = -h; k < w + h; k += 4) { g.beginPath(); g.moveTo(x + k, y); g.lineTo(x + k + 2, y); g.lineTo(x + k + 2 - h, y + h); g.lineTo(x + k - h, y + h); g.closePath(); g.fill(); }
  g.restore();
}

// ---------------- paints, trails, colours ----------------
const PAINTS = {
  classic: { name: 'Black and gold', cost: 0, c1: '#26252d', c2: '#ffd23f', c3: '#ff4b3e', metal: 'gold', glass: '#3ec6ff' },
  cherry: { name: 'Candy cherry', cost: 600, c1: '#d3122f', c2: '#f4f4f6', c3: '#ffd23f', metal: 'chrome', glass: '#9ff0ff' },
  grape: { name: 'Grape soda', cost: 800, c1: '#6a2bd9', c2: '#ffd23f', c3: '#2ee6a6', metal: 'gold', glass: '#ff9ec7' },
  money: { name: 'Money green', cost: 900, c1: '#16894a', c2: '#ffd23f', c3: '#ffffff', metal: 'gold', glass: '#c8ffe0' },
  cobalt: { name: 'Cobalt', cost: 1000, c1: '#2449d8', c2: '#ffffff', c3: '#ffd23f', metal: 'chrome', glass: '#9ff0ff' },
  sunset: { name: 'Sunset strip', cost: 1100, c1: '#ff6a1a', c2: '#ff3d8b', c3: '#ffd23f', metal: 'chrome', glass: '#ffe3a1' },
  iced: { name: 'Iced out', cost: 1400, c1: '#e3e9f5', c2: '#3ec6ff', c3: '#2b59ff', metal: 'chrome', glass: '#3ec6ff' },
  graffiti: { name: 'Graffiti bomb', cost: 2200, c1: '#ffd23f', c2: '#ff3d8b', c3: '#2b59ff', metal: 'chrome', glass: '#1b2236', graf: true },
  solid: { name: 'Solid gold', cost: 4000, c1: '#f2b51c', c2: '#1a1a1f', c3: '#ffffff', metal: 'gold', glass: '#3ec6ff' }
};
const TRAILS = {
  ion: { name: 'Ion stream', cost: 0, col: '#3ec6ff' },
  mint: { name: 'Mint smoke', cost: 600, col: '#2ee6a6' },
  gold: { name: 'Gold dust', cost: 700, col: '#ffd23f' },
  fire: { name: 'Hot flames', cost: 900, col: '#ff7a1a' },
  notes: { name: 'Music notes', cost: 1200, col: '#ff5fa2' },
  rainbow: { name: 'Rainbow', cost: 1600, col: 'rainbow' }
};
const ZONE_ART = [
  { bg: '#140c26', neb: ['#ff3d8b', '#6a2bd9'], star: '#fff2e0' },
  { bg: '#061b26', neb: ['#16b3c9', '#2449d8'], star: '#e6fbff' },
  { bg: '#200a0e', neb: ['#ff5a1f', '#b3122f'], star: '#ffe7d6' },
  { bg: '#09170d', neb: ['#7bd93c', '#127a5a'], star: '#efffe3' },
  { bg: '#0e0d14', neb: ['#ffd23f', '#8a2be2'], star: '#fff7d1' }
];

// ---------------- player ships ----------------
function grafSplash(g, P, w, h) {
  const r = new RNG(77);
  for (let i = 0; i < 16; i++) {
    g.fillStyle = rgba(r.p(0.5) ? P.c2 : P.c3, 0.85);
    const x = r.r(-w, w), y = r.r(-h, h), s = r.r(1.5, 5);
    g.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, q = s * (0.6 + r.n() * 0.7); k ? g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill();
  }
  g.strokeStyle = '#111'; g.lineWidth = 0.7;
  for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(r.r(-w, w), r.r(-h, h)); g.bezierCurveTo(r.r(-w, w), r.r(-h, h), r.r(-w, w), r.r(-h, h), r.r(-w, w), r.r(-h, h)); g.stroke(); }
}
function paintBoombox(g, P) {
  const c1 = P.c1, dk = shade(c1, -0.55), lt = shade(c1, 0.32);
  for (const y of [-8, 8]) { g.fillStyle = lg(g, 0, y - 3, 0, y + 3, [[0, '#7b8290'], [0.5, '#2b2f38'], [1, '#111']]); rr(g, -28.5, y - 3.3, 7, 6.6, 2); g.fill(); g.fillStyle = '#07070a'; rr(g, -29, y - 2, 2, 4, 1); g.fill(); }
  const body = () => rr(g, -23, -15, 42, 30, 7);
  body(); g.fillStyle = lg(g, 0, -15, 0, 15, [[0, lt], [0.42, c1], [1, dk]]); g.fill();
  if (P.graf) { g.save(); body(); g.clip(); grafSplash(g, P, 22, 15); g.restore(); }
  body(); g.lineWidth = 1.1; g.strokeStyle = shade(c1, -0.78); g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.14)'; rr(g, -20, -13.6, 36, 5.5, 2.7); g.fill();
  g.fillStyle = metalG(g, 19, -11, 19, 11, P.metal); poly(g, [18, -11, 26, -7.5, 27.6, 0, 26, 7.5, 18, 11]); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 0.7; g.stroke();
  for (const y of [-5, 5]) { g.fillStyle = rg(g, 24.4, y, 0, 2.8, [[0, '#ffffff'], [0.45, P.c3], [1, rgba(P.c3, 0)]]); circ(g, 24.4, y, 2.8); g.fill(); }
  g.fillStyle = shade(c1, -0.4); rr(g, -19.5, -10.5, 16.5, 21, 3); g.fill();
  g.fillStyle = 'rgba(0,0,0,.4)'; for (let x = -17.6; x <= -5; x += 2.15) for (let y = -8.6; y <= 8.7; y += 2.15) { circ(g, x, y, 0.62); g.fill(); }
  g.fillStyle = lg(g, 0, -7, 0, 7, [[0, shade(P.glass, 0.45)], [0.5, P.glass], [1, shade(P.glass, -0.62)]]); rr(g, -1, -7, 16.2, 14, 3); g.fill();
  g.strokeStyle = metalG(g, -1, -7, 15, 7, P.metal); g.lineWidth = 1.5; g.stroke();
  for (const x of [3.6, 10.6]) {
    g.fillStyle = '#f4f1ea'; circ(g, x, 0, 2.7); g.fill();
    g.strokeStyle = '#2a2a2a'; g.lineWidth = 0.55;
    for (let a = 0; a < 6; a++) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + Math.cos(a * PI / 3) * 2.3, Math.sin(a * PI / 3) * 2.3); g.stroke(); }
    g.fillStyle = '#222'; circ(g, x, 0, 0.85); g.fill();
  }
  g.fillStyle = 'rgba(60,30,10,.75)'; rr(g, 2, 3.5, 10.2, 1.4, 0.7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.32)'; poly(g, [0.2, -6, 6.5, -6, 2.5, 0.5, 0.2, 0.5]); g.fill();
  g.fillStyle = metalG(g, -24, -12, -20, 12, P.metal); rr(g, -24.2, -12.5, 3.4, 25, 1.6); g.fill();
  for (const y of [-15.3, 15.3]) for (let x = -19, i = 0; x <= 15.5; x += 2.75, i++) {
    g.fillStyle = metalG(g, x - 1.6, y - 1.1, x + 1.6, y + 1.1, 'gold');
    g.beginPath(); g.ellipse(x, y, i % 2 ? 1.65 : 1.5, i % 2 ? 0.85 : 1.25, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(90,50,0,.65)'; g.lineWidth = 0.35; g.stroke();
  }
  g.strokeStyle = '#cfd6e0'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(-20, -12); g.lineTo(-33, -19.5); g.stroke();
  g.fillStyle = P.c3; circ(g, -33, -19.5, 1.6); g.fill();
}
function paintSpeaker(g, P) {
  g.fillStyle = metalG(g, -10, -10, 10, 10, P.metal); circ(g, 0, 0, 10.2); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.65)'; g.lineWidth = 0.8; g.stroke();
  g.fillStyle = rg(g, 0, 0, 0.5, 8.4, [[0, '#555b6a'], [0.6, '#1c1e24'], [1, '#09090c']], -2, -2); circ(g, 0, 0, 8.4); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.09)'; g.lineWidth = 0.5; for (const r of [7.3, 6.1, 4.9]) { circ(g, 0, 0, r); g.stroke(); }
  g.fillStyle = rg(g, 0, 0, 0, 3.3, [[0, '#a7b0c2'], [0.5, '#4a5060'], [1, '#1d2026']], -0.9, -0.9); circ(g, 0, 0, 3.3); g.fill();
  g.fillStyle = '#16161a'; for (let a = 0; a < 4; a++) { circ(g, Math.cos(a * PI / 2 + PI / 4) * 9.2, Math.sin(a * PI / 2 + PI / 4) * 9.2, 0.6); g.fill(); }
}
function hoverWheel(g, x, y, r, P) {
  g.fillStyle = rg(g, x, y, r * 0.4, r * 1.55, [[0, rgba(P.c3, 0.55)], [1, rgba(P.c3, 0)]]); circ(g, x, y, r * 1.55); g.fill();
  g.fillStyle = '#111114'; circ(g, x, y, r); g.fill();
  g.strokeStyle = '#f5f3ea'; g.lineWidth = r * 0.24; circ(g, x, y, r * 0.66); g.stroke();
  g.fillStyle = metalG(g, x - r * 0.5, y - r * 0.5, x + r * 0.5, y + r * 0.5, 'chrome'); circ(g, x, y, r * 0.47); g.fill();
  g.strokeStyle = 'rgba(40,40,50,.85)'; g.lineWidth = 0.35;
  for (let a = 0; a < 8; a++) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a * PI / 4) * r * 0.45, y + Math.sin(a * PI / 4) * r * 0.45); g.stroke(); }
  g.fillStyle = P.c2; circ(g, x, y, r * 0.14); g.fill();
}
function paintLowrider(g, P) {
  const c1 = P.c1, dk = shade(c1, -0.55), lt = shade(c1, 0.38);
  for (const [x, y] of [[18.5, -13.6], [18.5, 13.6], [-19.5, -13.6], [-19.5, 13.6]]) hoverWheel(g, x, y, 6.3, P);
  const body = () => { g.beginPath(); g.moveTo(-31, -9); g.quadraticCurveTo(-35, 0, -31, 9); g.lineTo(-20, 11.2); g.quadraticCurveTo(-5, 12.6, 12, 11.2); g.lineTo(27, 9); g.quadraticCurveTo(33.5, 0, 27, -9); g.lineTo(12, -11.2); g.quadraticCurveTo(-5, -12.6, -20, -11.2); g.closePath(); };
  body(); g.fillStyle = lg(g, 0, -12, 0, 12, [[0, lt], [0.45, c1], [1, dk]]); g.fill();
  g.save(); body(); g.clip();
  const r = new RNG(5); for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,255,255,${(r.n() * 0.22).toFixed(3)})`; g.fillRect(r.r(-34, 33), r.r(-12, 12), 0.45, 0.45); }
  if (P.graf) grafSplash(g, P, 30, 11);
  g.restore();
  body(); g.strokeStyle = shade(c1, -0.78); g.lineWidth = 1; g.stroke();
  g.strokeStyle = P.c2; g.lineWidth = 0.55;
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-27, 7.6 * s); g.bezierCurveTo(-8, 9.8 * s, 10, 9.8 * s, 22, 6 * s); g.quadraticCurveTo(26.5, 4 * s, 22, 2.6 * s); g.stroke(); }
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(14, 0); g.lineTo(27, 0); g.stroke();
  const glass = lg(g, 0, -8, 0, 8, [[0, shade(P.glass, 0.4)], [0.5, P.glass], [1, shade(P.glass, -0.6)]]);
  g.fillStyle = glass; poly(g, [5.5, -8.6, 12.5, -6.6, 12.5, 6.6, 5.5, 8.6]); g.fill();
  g.fillStyle = shade(c1, -0.22); rr(g, -14, -8, 20, 16, 4); g.fill();
  g.fillStyle = 'rgba(255,255,255,.16)'; rr(g, -12, -7, 16, 3.6, 1.8); g.fill();
  g.fillStyle = glass; poly(g, [-14, -7, -18.5, -6, -18.5, 6, -14, 7]); g.fill();
  g.fillStyle = metalG(g, 0, -9, 0, 9, 'chrome'); rr(g, 28.6, -8, 3.3, 16, 1.6); g.fill(); rr(g, -35.3, -8, 3.3, 16, 1.6); g.fill();
  for (const y of [-6, 6]) { g.fillStyle = rg(g, 28, y, 0, 2.4, [[0, '#fff'], [0.5, '#fff6c0'], [1, 'rgba(255,240,180,0)']]); circ(g, 28, y, 2.4); g.fill(); }
  g.fillStyle = metalG(g, 19, -1.4, 25, 1.4, P.metal); poly(g, [19, 0, 23.5, -1.4, 25.6, 0, 23.5, 1.4]); g.fill();
  g.fillStyle = metalG(g, -30, -12, -24, -10, 'chrome'); rr(g, -31, -12.8, 7, 1.8, 0.9); g.fill(); rr(g, -31, 11, 7, 1.8, 0.9); g.fill();
}
function paintBus(g, P) {
  const c1 = P.c1, dk = shade(c1, -0.55), lt = shade(c1, 0.3);
  for (const y of [-10, 0, 10]) { g.fillStyle = lg(g, 0, y - 3, 0, y + 3, [[0, '#7b8290'], [0.5, '#2b2f38'], [1, '#111']]); rr(g, -47, y - 3.2, 7, 6.4, 2); g.fill(); }
  const body = () => rr(g, -42, -17.5, 79, 35, 7);
  body(); g.fillStyle = lg(g, 0, -17, 0, 17, [[0, lt], [0.45, c1], [1, dk]]); g.fill();
  if (P.graf) { g.save(); body(); g.clip(); grafSplash(g, P, 40, 17); g.restore(); }
  body(); g.strokeStyle = shade(c1, -0.78); g.lineWidth = 1.1; g.stroke();
  g.fillStyle = P.c2; rr(g, -40, -16.2, 74, 3.6, 1.8); g.fill(); rr(g, -40, 12.6, 74, 3.6, 1.8); g.fill();
  g.strokeStyle = P.c3; g.lineWidth = 0.6; g.beginPath(); g.moveTo(-39, -12); g.lineTo(32, -12); g.moveTo(-39, 12); g.lineTo(32, 12); g.stroke();
  g.fillStyle = shade(c1, 0.1); rr(g, -37, -10.5, 66, 21, 4); g.fill();
  g.fillStyle = lg(g, 30, 0, 37, 0, [[0, shade(P.glass, -0.4)], [0.5, P.glass], [1, shade(P.glass, 0.5)]]); rr(g, 30.5, -14.5, 6.6, 29, 3); g.fill();
  g.strokeStyle = metalG(g, 30, -14, 37, 14, P.metal); g.lineWidth = 1; g.stroke();
  for (const [x, w] of [[-34, 11], [-19, 8]]) {
    g.fillStyle = metalG(g, x, -7, x + w, 7, 'chrome'); rr(g, x, -7, w, 14, 2); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 0.5; for (let k = x + 1.6; k < x + w - 1; k += 1.6) { g.beginPath(); g.moveTo(k, -5.5); g.lineTo(k, 5.5); g.stroke(); }
  }
  g.fillStyle = lg(g, 0, -9, 0, 9, [[0, shade(P.glass, 0.3)], [1, shade(P.glass, -0.5)]]);
  for (let x = -8; x <= 18; x += 6.5) { rr(g, x, -9.6, 4.6, 3, 1); g.fill(); rr(g, x, 6.6, 4.6, 3, 1); g.fill(); }
  g.font = '5px Bungee, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 1.2; g.strokeStyle = '#111'; g.strokeText('CYPHER TOUR', 5, 0.4); g.fillStyle = P.c2; g.fillText('CYPHER TOUR', 5, 0.4);
  g.fillStyle = metalG(g, 22, -5, 28, 5, P.metal); circ(g, 25, 0, 4.6); g.fill(); g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 0.7; g.stroke();
  g.strokeStyle = '#2b2f38'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(26, -1.6); g.lineTo(33, -1.6); g.moveTo(26, 1.6); g.lineTo(33, 1.6); g.stroke();
  for (const y of [-12.5, 12.5]) { g.fillStyle = rg(g, 36, y, 0, 2.3, [[0, '#fff'], [0.5, '#fff1b0'], [1, 'rgba(255,240,180,0)']]); circ(g, 36, y, 2.3); g.fill(); }
}
function paintMic(g, P) {
  for (const s of [-1, 1]) {
    g.fillStyle = lg(g, -20, 0, -20, 18 * s, [[0, shade(P.c2, 0.2)], [1, shade(P.c2, -0.45)]]);
    poly(g, [-23, 5 * s, -7, 6 * s, -14, 18.5 * s, -27.5, 16.5 * s]); g.fill(); g.strokeStyle = shade(P.c2, -0.75); g.lineWidth = 0.7; g.stroke();
    g.strokeStyle = P.c3; g.lineWidth = 1; g.beginPath(); g.moveTo(-25.5, 15 * s); g.lineTo(-15, 16.6 * s); g.stroke();
  }
  g.fillStyle = '#2a2d36'; rr(g, -35, -4, 5, 8, 2); g.fill();
  g.fillStyle = metalG(g, 0, -8, 0, 8, P.metal); poly(g, [-31, -4.6, 4, -7.6, 4, 7.6, -31, 4.6]); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 0.7; g.stroke();
  for (const x of [-25, -19.5, -14]) { const h = 4.6 + (x + 31) / 35 * 3; g.fillStyle = 'rgba(0,0,0,.32)'; g.fillRect(x, -h, 2, h * 2); }
  g.fillStyle = P.c1; rr(g, -9, -1.3, 11, 2.6, 1.3); g.fill();
  g.fillStyle = P.c3; rr(g, 2.6, -9.8, 5, 19.6, 2); g.fill(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.stroke();
  g.fillStyle = rg(g, 17, 0, 1, 12.6, [[0, '#f4f6fa'], [0.6, P.metal === 'gold' ? '#d9a42a' : '#a9b2c0'], [1, P.metal === 'gold' ? '#6b4806' : '#4a5260']], 13, -4); circ(g, 17, 0, 12.6); g.fill();
  g.save(); circ(g, 17, 0, 12); g.clip(); g.strokeStyle = 'rgba(30,34,44,.55)'; g.lineWidth = 0.45;
  for (let k = -16; k <= 16; k += 1.8) { g.beginPath(); g.moveTo(3 + k, -14); g.lineTo(31 + k, 14); g.stroke(); g.beginPath(); g.moveTo(31 + k, -14); g.lineTo(3 + k, 14); g.stroke(); }
  g.restore();
  g.strokeStyle = metalG(g, 5, -12, 29, 12, P.metal); g.lineWidth = 1.7; circ(g, 17, 0, 12.6); g.stroke();
  g.lineWidth = 1.3; g.beginPath(); g.moveTo(17, -12.5); g.lineTo(17, 12.5); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.38)'; g.beginPath(); g.ellipse(12.5, -5, 4, 2.2, -0.6, 0, TAU); g.fill();
}

// ---------------- enemies ----------------
function paintMite(g) {
  for (let i = 0; i < 8; i++) {
    const a = i * TAU / 8;
    g.fillStyle = lg(g, 0, 0, Math.cos(a) * 16, Math.sin(a) * 16, [[0, '#3a3c48'], [1, '#ff2850']]);
    g.beginPath(); g.moveTo(Math.cos(a - 0.3) * 8, Math.sin(a - 0.3) * 8); g.lineTo(Math.cos(a) * 16, Math.sin(a) * 16); g.lineTo(Math.cos(a + 0.3) * 8, Math.sin(a + 0.3) * 8); g.closePath(); g.fill();
  }
  g.fillStyle = rg(g, 0, 0, 0.5, 10, [[0, '#5d6070'], [0.55, '#25262f'], [1, '#0d0d11']], -3, -3); circ(g, 0, 0, 10); g.fill();
  g.strokeStyle = '#ff2850'; g.lineWidth = 0.9; circ(g, 0, 0, 10); g.stroke();
  g.fillStyle = rg(g, 2, 0, 0, 5.6, [[0, '#ffffff'], [0.3, '#ff3dd6'], [1, 'rgba(255,40,80,0)']]); circ(g, 2, 0, 5.6); g.fill();
  g.fillStyle = '#1a0010'; g.beginPath(); g.ellipse(2.8, 0, 0.9, 2.7, 0, 0, TAU); g.fill();
}
function paintDrone(g) {
  for (const y of [-11, 11]) { g.fillStyle = rg(g, -11, y, 0, 4, [[0, '#ff6b8a'], [1, 'rgba(255,40,80,0)']]); circ(g, -11, y, 4); g.fill(); }
  g.fillStyle = lg(g, 0, -17, 0, 0, [[0, '#5a5e6e'], [1, '#2a2c36']]); poly(g, [21, 0, -12, -17, -6, 0]); g.fill();
  g.fillStyle = lg(g, 0, 0, 0, 17, [[0, '#23242d'], [1, '#121218']]); poly(g, [21, 0, -6, 0, -12, 17]); g.fill();
  g.strokeStyle = '#ff2850'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(-12, -17); g.lineTo(21, 0); g.lineTo(-12, 17); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(-6, 0); g.lineTo(21, 0); g.stroke();
  g.fillStyle = '#111'; circ(g, 2, 0, 5.4); g.fill(); g.strokeStyle = '#ff2850'; g.lineWidth = 0.8; g.stroke();
  muteIcon(g, 1.6, 0, 3.6, '#ff3d6a');
}
function paintSentinel(g) {
  const hex = []; for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + PI / 6; hex.push(Math.cos(a) * 30, Math.sin(a) * 30); }
  facets(g, hex, '#3b3e4c', '#0c0c10');
  const inner = []; for (let i = 0; i < 6; i++) { const a = i * TAU / 6; inner.push(Math.cos(a) * 18, Math.sin(a) * 18); }
  facets(g, inner, '#2a2c37', 'rgba(255,40,80,.8)');
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + PI / 6; g.fillStyle = '#ff2850'; circ(g, Math.cos(a) * 24, Math.sin(a) * 24, 2.2); g.fill(); }
  g.fillStyle = rg(g, 0, 0, 0, 10, [[0, '#ffffff'], [0.25, '#ff4b6e'], [0.7, '#8a0f2a'], [1, '#2a0510']]); circ(g, 0, 0, 10); g.fill();
  muteIcon(g, 0, 0, 5.5, '#fff');
}
function paintRaider(g) {
  for (const s of [-1, 1]) {
    poly(g, [-6, -4 * s, 6, -20 * s, 12, -20 * s, 4, -4 * s]); g.fillStyle = '#1d1d22'; g.fill();
    g.save(); poly(g, [-6, -4 * s, 6, -20 * s, 12, -20 * s, 4, -4 * s]); g.clip(); hazard(g, -8, s < 0 ? -21 : 14, 22, 7, '#ffcf2e', '#151515'); g.restore();
    poly(g, [-6, -4 * s, 6, -20 * s, 12, -20 * s, 4, -4 * s]); g.strokeStyle = '#ff7a1a'; g.lineWidth = 0.9; g.stroke();
  }
  for (const y of [-4.5, 4.5]) { g.fillStyle = rg(g, -20, y, 0, 3.5, [[0, '#ffd08a'], [1, 'rgba(255,122,26,0)']]); circ(g, -20, y, 3.5); g.fill(); }
  g.fillStyle = lg(g, 0, -7, 0, 7, [[0, '#ff9a3c'], [0.5, '#e0560e'], [1, '#5a1d04']]); poly(g, [23, 0, 8, -6.5, -16, -7, -20, 0, -16, 7, 8, 6.5]); g.fill();
  g.strokeStyle = '#1a0a00'; g.lineWidth = 0.9; g.stroke();
  g.fillStyle = lg(g, 0, -3, 0, 3, [[0, '#ffe59a'], [1, '#a35a00']]); g.beginPath(); g.ellipse(9, 0, 6, 3, 0, 0, TAU); g.fill();
  g.fillStyle = '#111'; rr(g, -11, -3, 8, 6, 1); g.fill(); g.fillStyle = '#ff7a1a'; circ(g, -9, 0, 1.2); g.fill(); circ(g, -5, 0, 1.2); g.fill();
}
function paintGunship(g) {
  for (const y of [-12, 0, 12]) { g.fillStyle = rg(g, -42, y, 0, 6, [[0, '#ffd08a'], [1, 'rgba(255,122,26,0)']]); circ(g, -42, y, 6); g.fill(); }
  for (const s of [-1, 1]) {
    g.fillStyle = lg(g, 0, 20 * s, 0, 34 * s, [[0, '#2b2b31'], [1, '#121215']]); rr(g, -28, s < 0 ? -36 : 20, 36, 16, 5); g.fill();
    g.strokeStyle = '#ff7a1a'; g.lineWidth = 1; g.stroke();
    for (let k = 0; k < 3; k++) { g.fillStyle = '#ff2b2b'; circ(g, 8 + 0.5, (s < 0 ? -32 : 24) + k * 4, 1.6); g.fill(); }
  }
  g.fillStyle = lg(g, 0, -22, 0, 22, [[0, '#4a4a52'], [0.45, '#2a2a30'], [1, '#111114']]); rr(g, -40, -22, 78, 44, 11); g.fill();
  g.strokeStyle = '#08080a'; g.lineWidth = 1.2; g.stroke();
  hazard(g, -34, -3.5, 40, 7, '#ff7a1a', '#151515');
  g.fillStyle = lg(g, 0, -10, 0, 10, [[0, '#5a5a62'], [1, '#1c1c20']]); rr(g, 6, -12, 24, 24, 6); g.fill();
  g.fillStyle = lg(g, 0, -5, 0, 5, [[0, '#ffe59a'], [1, '#a35a00']]); rr(g, 20, -6, 8, 12, 3); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.1)'; g.lineWidth = 0.8; for (const x of [-26, -12, 2]) { g.beginPath(); g.moveTo(x, -20); g.lineTo(x, 20); g.stroke(); }
}
function paintTurretBase(g) {
  const oct = []; for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + PI / 8; oct.push(Math.cos(a) * 24, Math.sin(a) * 24); }
  facets(g, oct, '#3a3a42', '#0b0b0e');
  hazard(g, -6, -22, 12, 5, '#ff7a1a', '#151515');
}
function paintTurretGun(g) {
  g.fillStyle = '#202025'; rr(g, 4, -4.5, 22, 3.6, 1.5); g.fill(); rr(g, 4, 0.9, 22, 3.6, 1.5); g.fill();
  g.fillStyle = rg(g, 0, 0, 1, 11, [[0, '#6a6a74'], [1, '#1a1a1f']], -3, -3); circ(g, 0, 0, 11); g.fill();
  g.strokeStyle = '#ff7a1a'; g.lineWidth = 1.2; g.stroke(); g.fillStyle = '#ff2b2b'; circ(g, 3, 0, 2.4); g.fill();
}
function paintPylon(g) {
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2 + PI / 4, x = Math.cos(a), y = Math.sin(a);
    g.strokeStyle = '#1b1c22'; g.lineWidth = 12; g.beginPath(); g.moveTo(x * 20, y * 20); g.lineTo(x * 56, y * 56); g.stroke();
    g.strokeStyle = '#3a3c48'; g.lineWidth = 6; g.stroke();
    g.fillStyle = rg(g, x * 58, y * 58, 0, 9, [[0, '#ffffff'], [0.35, '#ff3d6a'], [1, 'rgba(255,40,80,0)']]); circ(g, x * 58, y * 58, 9); g.fill();
  }
  const oct = []; for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + PI / 8; oct.push(Math.cos(a) * 36, Math.sin(a) * 36); }
  facets(g, oct, '#363846', '#0b0b0f');
  g.fillStyle = rg(g, 0, 0, 0, 24, [[0, '#ffffff'], [0.2, '#ff5a7a'], [0.6, '#b0102e'], [1, '#30050f']]); circ(g, 0, 0, 24); g.fill();
  g.strokeStyle = '#ff2850'; g.lineWidth = 1.5; circ(g, 0, 0, 24); g.stroke();
  muteIcon(g, 0, 0, 13, '#fff');
}
function paintPylonRing(g) {
  for (let i = 0; i < 12; i++) {
    const a0 = i * TAU / 12 + 0.06, a1 = (i + 1) * TAU / 12 - 0.06;
    g.strokeStyle = '#24252d'; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 76, a0, a1); g.stroke();
    g.strokeStyle = '#4a4c5a'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 79, a0, a1); g.stroke();
    const am = (a0 + a1) / 2; g.fillStyle = '#ff2850'; circ(g, Math.cos(am) * 76, Math.sin(am) * 76, 2); g.fill();
  }
}
function paintCrate(g) {
  g.fillStyle = lg(g, -16, -16, 16, 16, [[0, '#5b6070'], [1, '#22252e']]); rr(g, -16, -16, 32, 32, 5); g.fill();
  hazard(g, -16, -16, 32, 5, '#ffd23f', '#151515'); hazard(g, -16, 11, 32, 5, '#ffd23f', '#151515');
  g.strokeStyle = '#0b0b0e'; g.lineWidth = 1.2; rr(g, -16, -16, 32, 32, 5); g.stroke();
  g.fillStyle = metalG(g, -8, -4, 8, 4, 'gold'); poly(g, [-8, 4.5, -5, -4.5, 5, -4.5, 8, 4.5]); g.fill();
  g.strokeStyle = 'rgba(80,50,0,.6)'; g.lineWidth = 0.6; g.stroke();
  for (const [x, y] of [[-13, -8], [13, -8], [-13, 8], [13, 8]]) { g.fillStyle = '#9aa1b0'; circ(g, x, y, 1); g.fill(); }
}

// ---------------- bosses ----------------
function paintDreadnought(g) {
  for (const y of [-50, -20, 20, 50]) { g.fillStyle = rg(g, -118, y, 0, 18, [[0, '#ffe0a0'], [1, 'rgba(255,122,26,0)']]); circ(g, -118, y, 18); g.fill(); }
  g.fillStyle = lg(g, 0, -90, 0, 90, [[0, '#4b4b55'], [0.5, '#24242a'], [1, '#0f0f12']]);
  poly(g, [128, 0, 90, -58, 20, -88, -100, -84, -116, -40, -116, 40, -100, 84, 20, 88, 90, 58]); g.fill();
  g.strokeStyle = '#ff7a1a'; g.lineWidth = 2.5; g.stroke();
  hazard(g, -96, -10, 120, 20, '#ff7a1a', '#151515');
  g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 2; for (const x of [-70, -40, -10, 30, 60]) { g.beginPath(); g.moveTo(x, -80); g.lineTo(x, 80); g.stroke(); }
  for (const s of [-1, 1]) { g.fillStyle = '#1a1a1e'; rr(g, -78, s < 0 ? -76 : 26, 92, 50, 10); g.fill(); g.strokeStyle = '#3a3a44'; g.lineWidth = 2; g.stroke(); }
  g.fillStyle = lg(g, 70, -20, 70, 20, [[0, '#ffe59a'], [1, '#a35a00']]); rr(g, 70, -16, 34, 32, 8); g.fill();
  g.font = '16px Bungee, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 4; g.strokeStyle = '#111'; g.strokeText('BOOTLEG', 28, 0); g.fillStyle = '#ffd23f'; g.fillText('BOOTLEG', 28, 0);
}
function paintDeck(g) { // spinning vinyl on the boss
  g.fillStyle = rg(g, 0, 0, 2, 40, [[0, '#2a2a30'], [1, '#09090b']]); circ(g, 0, 0, 40); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 0.8; for (let r = 14; r < 39; r += 2.2) { circ(g, 0, 0, r); g.stroke(); }
  g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 39, -0.5, 0.1); g.fill(); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 39, 2.6, 3.2); g.fill();
  g.fillStyle = '#ff7a1a'; circ(g, 0, 0, 12); g.fill(); g.fillStyle = '#111'; circ(g, 0, 0, 2); g.fill();
  g.fillStyle = '#111'; g.font = '6px Bungee, sans-serif'; g.textAlign = 'center'; g.fillText('BOOT', 0, -4);
}
function paintColossus(g) {
  const hex = []; for (let i = 0; i < 6; i++) { const a = i * TAU / 6; hex.push(Math.cos(a) * 140, Math.sin(a) * 140); }
  facets(g, hex, '#33354a', '#09090d');
  const h2 = []; for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + PI / 6; h2.push(Math.cos(a) * 96, Math.sin(a) * 96); }
  facets(g, h2, '#262839', 'rgba(255,40,80,.9)');
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + PI / 6; g.strokeStyle = 'rgba(255,40,80,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(Math.cos(a) * 50, Math.sin(a) * 50); g.lineTo(Math.cos(a) * 92, Math.sin(a) * 92); g.stroke(); }
  g.fillStyle = rg(g, 0, 0, 0, 52, [[0, '#ffffff'], [0.2, '#ff7a9a'], [0.6, '#a00d2a'], [1, '#1d0309']]); circ(g, 0, 0, 52); g.fill();
  muteIcon(g, 0, 0, 30, '#fff');
}
function paintPlate(g) {
  g.fillStyle = lg(g, -10, -40, 10, 40, [[0, '#6a6e86'], [1, '#22242f']]);
  g.beginPath(); g.arc(-60, 0, 74, -0.55, 0.55); g.arc(-60, 0, 50, 0.6, -0.6, true); g.closePath(); g.fill();
  g.strokeStyle = '#ff2850'; g.lineWidth = 2; g.stroke();
}
function paintHydraHead(g) {
  g.fillStyle = lg(g, 0, -40, 0, 40, [[0, '#3c6d4a'], [0.5, '#1d3526'], [1, '#0b150f']]);
  poly(g, [66, -10, 40, -38, -10, -46, -46, -28, -50, 28, -10, 46, 40, 38, 66, 10]); g.fill();
  g.strokeStyle = '#7bd93c'; g.lineWidth = 2.2; g.stroke();
  for (const s of [-1, 1]) {
    g.fillStyle = '#0d1a12'; poly(g, [66, 10 * s, 88, 26 * s, 60, 26 * s, 40, 18 * s]); g.fill(); g.strokeStyle = '#7bd93c'; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = rg(g, 26, 22 * s, 0, 9, [[0, '#fff'], [0.3, '#d6ff5a'], [1, 'rgba(120,220,60,0)']]); circ(g, 26, 22 * s, 9); g.fill();
  }
  g.fillStyle = rg(g, -10, 0, 0, 26, [[0, '#3a3f4c'], [0.7, '#15171c'], [1, '#07080a']]); circ(g, -10, 0, 26); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.1)'; for (const r of [20, 14]) { circ(g, -10, 0, r); g.stroke(); }
  g.fillStyle = '#7bd93c'; circ(g, -10, 0, 7); g.fill();
}
function paintHydraSeg(g) {
  const oct = []; for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + PI / 8; oct.push(Math.cos(a) * 40, Math.sin(a) * 40); }
  facets(g, oct, '#2f4a37', '#08100b');
  g.fillStyle = rg(g, 0, 0, 0, 26, [[0, '#454b5a'], [0.7, '#17191f'], [1, '#08090b']], -6, -6); circ(g, 0, 0, 26); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 1.2; for (const r of [21, 16, 11]) { circ(g, 0, 0, r); g.stroke(); }
  g.fillStyle = rg(g, 0, 0, 0, 8, [[0, '#d6ff5a'], [1, '#2a4a12']]); circ(g, 0, 0, 8); g.fill();
}
function paintMute(g) {
  g.fillStyle = rg(g, 0, 0, 20, 170, [[0, '#1a1024'], [0.7, '#0a0610'], [1, '#000000']]); circ(g, 0, 0, 170); g.fill();
  g.strokeStyle = '#ff2850'; g.lineWidth = 4; circ(g, 0, 0, 168); g.stroke();
  for (let i = 0; i < 24; i++) { const a = i * TAU / 24; g.strokeStyle = 'rgba(255,40,80,.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(Math.cos(a) * 120, Math.sin(a) * 120); g.lineTo(Math.cos(a) * 160, Math.sin(a) * 160); g.stroke(); }
  g.fillStyle = rg(g, 0, 0, 0, 100, [[0, '#ffffff'], [0.12, '#ff9ab0'], [0.4, '#d0103a'], [0.75, '#3a0414'], [1, 'rgba(20,0,8,0)']]); circ(g, 0, 0, 100); g.fill();
}
function paintMuteRing(g) {
  for (let i = 0; i < 8; i++) {
    const a0 = i * TAU / 8 + 0.12, a1 = (i + 1) * TAU / 8 - 0.12;
    g.strokeStyle = '#1b1020'; g.lineWidth = 16; g.beginPath(); g.arc(0, 0, 232, a0, a1); g.stroke();
    g.strokeStyle = '#ff2850'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 232, a0 + 0.05, a1 - 0.05); g.stroke();
  }
}

// ---------------- pickups ----------------
function paintBar(g) {
  g.fillStyle = metalG(g, -9, -5, 9, 5, 'gold'); poly(g, [-9, 5, -6.5, -5, 6.5, -5, 9, 5]); g.fill();
  g.fillStyle = 'rgba(255,255,255,.45)'; poly(g, [-6, -4, 6, -4, 5, -1.5, -5, -1.5]); g.fill();
  g.strokeStyle = 'rgba(80,45,0,.8)'; g.lineWidth = 0.6; poly(g, [-9, 5, -6.5, -5, 6.5, -5, 9, 5]); g.stroke();
}
function paintNote(g, col) {
  g.fillStyle = rg(g, 0, 0, 0, 11, [[0, rgba(col, 0.55)], [1, rgba(col, 0)]]); circ(g, 0, 0, 11); g.fill();
  g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineWidth = 1.6;
  g.beginPath(); g.ellipse(-2.6, 4, 3.2, 2.3, -0.4, 0, TAU); g.fill();
  g.beginPath(); g.moveTo(0.3, 3.4); g.lineTo(0.3, -7); g.quadraticCurveTo(4.5, -4.5, 5, -1); g.stroke();
}
function paintRepair(g) {
  g.fillStyle = rg(g, 0, 0, 0, 14, [[0, 'rgba(46,230,166,.6)'], [1, 'rgba(46,230,166,0)']]); circ(g, 0, 0, 14); g.fill();
  g.fillStyle = '#2ee6a6'; rr(g, -8, -8, 16, 16, 4); g.fill(); g.strokeStyle = '#0b3a2a'; g.lineWidth = 1.2; g.stroke();
  g.fillStyle = '#fff'; rr(g, -1.8, -5.5, 3.6, 11, 1); g.fill(); rr(g, -5.5, -1.8, 11, 3.6, 1); g.fill();
}
function paintHype(g) {
  g.fillStyle = rg(g, 0, 0, 0, 15, [[0, 'rgba(255,210,63,.75)'], [1, 'rgba(255,210,63,0)']]); circ(g, 0, 0, 15); g.fill();
  g.fillStyle = metalG(g, -4, -9, 4, 9, 'gold'); rr(g, -3.2, -9, 6.4, 11, 3.2); g.fill();
  g.strokeStyle = '#ffe07a'; g.lineWidth = 1.4; g.beginPath(); g.arc(0, -1, 5.6, 0.1, PI - 0.1); g.stroke(); g.beginPath(); g.moveTo(0, 4.6); g.lineTo(0, 8); g.moveTo(-3, 8); g.lineTo(3, 8); g.stroke();
}
function paintTape(g, gold) {
  g.fillStyle = gold ? rg(g, 0, 0, 0, 24, [[0, 'rgba(255,210,63,.7)'], [1, 'rgba(255,210,63,0)']]) : rg(g, 0, 0, 0, 22, [[0, 'rgba(255,95,162,.55)'], [1, 'rgba(255,95,162,0)']]);
  circ(g, 0, 0, 24); g.fill();
  g.fillStyle = gold ? metalG(g, -14, -9, 14, 9, 'gold') : lg(g, 0, -9, 0, 9, [[0, '#3a3a44'], [1, '#121216']]); rr(g, -14, -9, 28, 18, 2.5); g.fill();
  g.strokeStyle = '#0a0a0a'; g.lineWidth = 0.9; g.stroke();
  g.fillStyle = gold ? '#1a1a1f' : '#fff3dc'; rr(g, -12, -7.5, 24, 10, 1.5); g.fill();
  g.fillStyle = gold ? '#ffd23f' : '#ff4b3e'; g.fillRect(-12, -5.5, 24, 1.4); g.fillStyle = gold ? '#ffd23f' : '#2b59ff'; g.fillRect(-12, -3.4, 24, 1);
  g.fillStyle = '#0e0e10'; rr(g, -7, -2, 14, 5, 2.5); g.fill();
  for (const x of [-4, 4]) { g.fillStyle = '#e8e8e8'; circ(g, x, 0.5, 1.8); g.fill(); g.fillStyle = '#111'; circ(g, x, 0.5, 0.7); g.fill(); }
  g.fillStyle = gold ? '#8a5a06' : '#2a2a30'; poly(g, [-9, 9, -7, 5, 7, 5, 9, 9]); g.fill();
}

// ---------------- environment ----------------
function paintPlinth(g) {
  g.fillStyle = 'rgba(0,0,0,.35)'; rr(g, -176, -140, 366, 300, 30); g.fill();
  g.fillStyle = lg(g, -180, -150, 180, 150, [[0, '#3c3f4a'], [0.5, '#24262e'], [1, '#15161b']]); rr(g, -184, -152, 368, 304, 28); g.fill();
  g.strokeStyle = metalG(g, -184, -152, 184, 152, 'chrome'); g.lineWidth = 3; g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.035)'; g.lineWidth = 1; for (let y = -146; y < 150; y += 3) { g.beginPath(); g.moveTo(-180, y); g.lineTo(180, y); g.stroke(); }
  g.fillStyle = rg(g, -40, 0, 100, 132, [[0, '#0b0b0e'], [1, '#1d1e24']]); circ(g, -40, 0, 132); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 2; circ(g, -40, 0, 132); g.stroke();
  g.fillStyle = '#0d0e11'; rr(g, 128, -60, 22, 170, 8); g.fill(); g.strokeStyle = 'rgba(255,255,255,.1)'; g.stroke();
  for (let y = -50; y <= 100; y += 15) { g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(152, y, 8, 1.4); }
  g.fillStyle = metalG(g, 126, 20, 152, 38, 'chrome'); rr(g, 124, 18, 30, 18, 4); g.fill();
  for (const [x, y] of [[100, 120], [140, 120]]) { g.fillStyle = metalG(g, x - 12, y - 12, x + 12, y + 12, 'chrome'); circ(g, x, y, 12); g.fill(); g.fillStyle = '#16171b'; circ(g, x, y, 8); g.fill(); g.strokeStyle = '#ffd23f'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6, y - 5); g.stroke(); }
  g.fillStyle = '#ff4b3e'; rr(g, -168, 112, 40, 26, 6); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#fff'; g.font = '9px Bungee, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PLAY', -148, 125.5);
  for (const [x, y] of [[-170, -138], [170, -138], [-170, 138], [170, 138]]) { g.fillStyle = metalG(g, x - 5, y - 5, x + 5, y + 5, 'chrome'); circ(g, x, y, 5); g.fill(); }
  g.fillStyle = metalG(g, 102, -122, 150, -74, 'chrome'); circ(g, 126, -98, 24); g.fill(); g.fillStyle = '#121317'; circ(g, 126, -98, 15); g.fill();
}
function paintPlatter(g) {
  g.fillStyle = metalG(g, -124, -124, 124, 124, 'chrome'); circ(g, 0, 0, 124); g.fill();
  g.fillStyle = 'rgba(0,0,0,.45)'; for (let i = 0; i < 90; i++) { const a = i * TAU / 90; circ(g, Math.cos(a) * 121, Math.sin(a) * 121, 1.1); g.fill(); }
  g.fillStyle = rg(g, 0, 0, 30, 116, [[0, '#26262c'], [1, '#08080a']]); circ(g, 0, 0, 116); g.fill();
  g.lineWidth = 0.7; for (let r = 44; r < 114; r += 1.6) { g.strokeStyle = `rgba(255,255,255,${(0.03 + ((r * 7) % 5) * 0.012).toFixed(3)})`; circ(g, 0, 0, r); g.stroke(); }
  g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 2; for (const r of [62, 84, 100]) { circ(g, 0, 0, r); g.stroke(); }
  g.fillStyle = 'rgba(255,255,255,.10)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 114, -0.9, -0.35); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 114, 2.25, 2.8); g.closePath(); g.fill();
  g.fillStyle = '#ff4b3e'; circ(g, 0, 0, 42); g.fill(); g.strokeStyle = '#ffd23f'; g.lineWidth = 2; circ(g, 0, 0, 37); g.stroke();
  g.fillStyle = metalG(g, -5, -5, 5, 5, 'chrome'); circ(g, 0, 0, 4.5); g.fill();
}
function paintTonearm(g) {
  g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 9; g.beginPath(); g.moveTo(130, -94); g.lineTo(46, 52); g.stroke();
  g.strokeStyle = metalG(g, 40, -100, 130, 60, 'chrome'); g.lineWidth = 6; g.beginPath(); g.moveTo(126, -98); g.quadraticCurveTo(110, -10, 42, 48); g.stroke();
  g.fillStyle = metalG(g, 136, -120, 160, -104, 'chrome'); rr(g, 132, -126, 22, 18, 5); g.fill();
  g.fillStyle = '#1a1b20'; rr(g, 28, 40, 22, 14, 3); g.fill(); g.strokeStyle = '#ffd23f'; g.lineWidth = 1.5; g.stroke();
  g.fillStyle = metalG(g, 118, -106, 134, -90, 'chrome'); circ(g, 126, -98, 8); g.fill();
}
function paintBH(g) {
  for (let i = 0; i < 140; i++) {
    const r = 90 + Math.random() * 150, a0 = Math.random() * TAU, len = 0.3 + Math.random() * 1.4, hot = 1 - (r - 90) / 150;
    g.strokeStyle = `rgba(255,${Math.round(120 + hot * 120)},${Math.round(40 + hot * 160)},${(0.05 + hot * 0.25).toFixed(3)})`;
    g.lineWidth = 1 + Math.random() * 5 * hot; g.beginPath(); g.arc(0, 0, r, a0, a0 + len); g.stroke();
  }
  g.fillStyle = rg(g, 0, 0, 82, 140, [[0, 'rgba(255,230,180,.9)'], [0.12, 'rgba(255,150,60,.55)'], [1, 'rgba(120,30,10,0)']]); circ(g, 0, 0, 140); g.fill();
}
function paintWormhole(g) {
  for (let k = 0; k < 6; k++) {
    g.strokeStyle = k % 2 ? 'rgba(62,198,255,.6)' : 'rgba(255,95,162,.6)'; g.lineWidth = 5 - k * 0.5;
    g.beginPath(); for (let t = 0; t < 1; t += 0.02) { const a = k * TAU / 6 + t * 5, r = 6 + t * 74; t ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke();
  }
  g.fillStyle = rg(g, 0, 0, 0, 80, [[0, 'rgba(255,255,255,.95)'], [0.15, 'rgba(180,140,255,.6)'], [0.6, 'rgba(60,40,160,.18)'], [1, 'rgba(20,10,60,0)']]); circ(g, 0, 0, 80); g.fill();
}
function paintRock(g, seed, type) {
  const r = new RNG(seed), n = 16, pts = [];
  for (let i = 0; i < n; i++) { const a = i / n * TAU, q = 1 + (Noise.n3(Math.cos(a) * 1.3 + seed, Math.sin(a) * 1.3, seed * 0.1) * 0.28) + r.r(-0.06, 0.06); pts.push(Math.cos(a) * 40 * q, Math.sin(a) * 40 * q); }
  const base = type === 'ice' ? '#8fb8d8' : type === 'ore' ? '#5a4a40' : '#6b6259';
  g.fillStyle = rg(g, -10, -12, 4, 52, [[0, shade(base, 0.25)], [0.6, base], [1, shade(base, -0.65)]]); poly(g, pts); g.fill();
  g.save(); poly(g, pts); g.clip();
  for (let i = 0; i < 7; i++) {
    const x = r.r(-26, 26), y = r.r(-26, 26), cr = r.r(3, 9);
    g.fillStyle = rgba(shade(base, -0.5), 0.55); circ(g, x, y, cr); g.fill();
    g.strokeStyle = rgba(shade(base, 0.35), 0.5); g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, cr, PI * 0.9, PI * 1.9); g.stroke();
  }
  if (type === 'ore') {
    for (let i = 0; i < 5; i++) {
      g.strokeStyle = 'rgba(255,210,63,.95)'; g.lineWidth = r.r(1.2, 2.6); g.beginPath(); let x = r.r(-30, 30), y = r.r(-30, 30); g.moveTo(x, y);
      for (let k = 0; k < 4; k++) { x += r.r(-12, 12); y += r.r(-12, 12); g.lineTo(x, y); } g.stroke();
    }
  }
  if (type === 'ice') { g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(r.r(-30, 30), r.r(-30, 30)); g.lineTo(r.r(-30, 30), r.r(-30, 30)); g.stroke(); } }
  g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(14, 16, 44, 0, TAU); g.arc(0, 0, 40, 0, TAU, true); g.fill();
  g.restore();
  poly(g, pts); g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 1.2; g.stroke();
}

// ---------------- planets: progressive per-pixel texture generation ----------------
const PTYPES = {
  terran: { ramp: [[0, '#0a2556'], [0.47, '#1d5fa8'], [0.5, '#e8d8a0'], [0.53, '#3f9b4b'], [0.68, '#2e6b34'], [0.8, '#7a6a55'], [0.9, '#f2f2f2'], [1, '#ffffff']], atm: '#7fc8ff', cl: 0.55 },
  ocean: { ramp: [[0, '#04203f'], [0.55, '#0e4f8c'], [0.62, '#1f8fbf'], [0.65, '#f0e3b0'], [0.7, '#4fae5b'], [1, '#2e6b34']], atm: '#6fd0ff', cl: 0.6 },
  desert: { ramp: [[0, '#6e3419'], [0.35, '#b8662d'], [0.6, '#e0a15b'], [0.8, '#f2d29b'], [1, '#fff1d0']], atm: '#ffc58a', cl: 0.08 },
  ice: { ramp: [[0, '#4d6f98'], [0.4, '#9cc3e6'], [0.65, '#e4f3ff'], [1, '#ffffff']], atm: '#bfe9ff', cl: 0.2, cracks: 1 },
  lava: { ramp: [[0, '#140906'], [0.5, '#2d1612'], [0.75, '#4a2418'], [1, '#6a3a26']], atm: '#ff6a2a', cl: 0, lava: 1 },
  gas: { ramp: [[0, '#5a3a8a'], [0.3, '#a06ad0'], [0.5, '#e3b0ff'], [0.7, '#ffd6a8'], [1, '#ff9f6a']], atm: '#d9a8ff', cl: 0, gas: 1 },
  gasB: { ramp: [[0, '#0f2a6b'], [0.35, '#2b6fd1'], [0.55, '#8fd3ff'], [0.75, '#e6fbff'], [1, '#5aa8e6']], atm: '#8fd3ff', cl: 0, gas: 1 },
  gasO: { ramp: [[0, '#5a2a12'], [0.3, '#b8642d'], [0.5, '#f1d1a0'], [0.7, '#d08a4a'], [1, '#fff0d6']], atm: '#ffcf99', cl: 0, gas: 1 },
  toxic: { ramp: [[0, '#14300e'], [0.4, '#3f7a1e'], [0.65, '#a6d834'], [1, '#e8ff8a']], atm: '#b6ff5a', cl: 0.35 },
  neon: { ramp: [[0, '#120a26'], [0.5, '#24104a'], [1, '#341866']], atm: '#ff5fa2', cl: 0, neon: 1 },
  vinyl: { ramp: [[0, '#08080a'], [1, '#1d1d22']], atm: '#ffd23f', cl: 0, vinyl: 1 }
};
class PlanetJob {
  constructor(p) {
    this.p = p; const T = this.T = PTYPES[p.ptype] || PTYPES.terran;
    const N = this.N = Math.max(96, Math.min(Q.planetMax, Math.ceil(p.r * 2 * Q.spr * 0.85))) & ~1;
    this.img = new ImageData(N, N); this.y = 0; this.done = false; this.canvas = null;
    const r = new RNG(p.seed);
    this.off = [r.r(-50, 50), r.r(-50, 50), r.r(-50, 50)];
    this.sc = r.r(2.0, 3.2); this.oct = Q.planetMax > 600 ? 6 : 5; this.band = r.r(8, 15); this.bandPh = r.r(0, TAU); this.stX = r.r(-0.4, 0.4); this.stY = r.r(-0.5, 0.5); this.stR = r.p(0.6) ? r.r(0.1, 0.2) : 0.001;
    this.cl = T.cl * r.r(0.7, 1.2); this.clT = r.r(0.02, 0.16);
    const tint = hsl2hex(r.r(0, 360), 70, 55), tk = T.vinyl || T.neon ? 0 : r.r(0.04, 0.16);
    this.lut = new Uint8Array(256 * 3);
    for (let i = 0; i < 256; i++) {
      const h = i / 255; let a = T.ramp[0], b = T.ramp[T.ramp.length - 1];
      for (let k = 0; k < T.ramp.length - 1; k++) if (h >= T.ramp[k][0] && h <= T.ramp[k + 1][0]) { a = T.ramp[k]; b = T.ramp[k + 1]; break; }
      const t = b[0] > a[0] ? (h - a[0]) / (b[0] - a[0]) : 0, c = hexRGB(mixHex(mixHex(a[1], b[1], t), tint, tk));
      this.lut[i * 3] = c[0]; this.lut[i * 3 + 1] = c[1]; this.lut[i * 3 + 2] = c[2];
    }
    const ac = hexRGB(T.atm); this.ar = ac[0]; this.ag = ac[1]; this.ab = ac[2]; this.atmK = T.gas ? 0.7 : 0.95;
    this.labelCol = hexRGB(r.pick(['#ff4b3e', '#ffd23f', '#2b59ff', '#2ee6a6']));
  }
  step(deadline) {
    while (this.y < this.N) { this.row(this.y++); if ((this.y & 3) === 0 && performance.now() > deadline) return false; }
    this.finish(); return true;
  }
  row(y) {
    const N = this.N, R = N / 2, d = this.img.data, T = this.T, lut = this.lut, o = this.off, sc = this.sc;
    const dy = (y + 0.5 - R) / R;
    for (let x = 0; x < N; x++) {
      const dx = (x + 0.5 - R) / R, q = dx * dx + dy * dy, idx = (y * N + x) * 4;
      if (q >= 1) { d[idx + 3] = 0; continue; }
      const dz = Math.sqrt(1 - q);
      let h, cr, cg, cb, emit = 0, er = 0, eg = 0, eb = 0;
      if (T.vinyl) {
        const rr0 = Math.sqrt(q);
        if (rr0 < 0.3) { cr = this.labelCol[0]; cg = this.labelCol[1]; cb = this.labelCol[2]; if (rr0 < 0.03) { cr = cg = cb = 200; } }
        else { const gv = 18 + 10 * Math.sin(rr0 * 190) + (rr0 > 0.95 ? 20 : 0); cr = cg = gv; cb = gv + 4; const sh = Math.max(0, Math.cos(Math.atan2(dy, dx) * 2 - 1)) ** 8 * 60; cr += sh; cg += sh; cb += sh; }
      } else {
        if (T.gas) {
          const w = Noise.fbm(dx * 2.2 + o[0], dy * 5 + o[1], dz * 2.2 + o[2], 4);
          h = Math.sin(dy * this.band + w * 2.6 + this.bandPh) * 0.58 + Math.sin(dy * this.band * 2.7 + w * 1.4) * 0.22;
          const sx = dx - this.stX, sy = dy - this.stY, sd = (sx * sx) / (this.stR * this.stR * 2.4) + (sy * sy) / (this.stR * this.stR);
          if (sd < 1) { const k = (1 - sd) * (1 - sd); h = h * (1 - k) + (0.75 + 0.25 * Math.sin(Math.atan2(sy, sx) * 2 + sd * 9)) * k; }
        } else { const wq = Noise.n3(dx * 1.3 + o[1], dy * 1.3 + o[2], dz * 1.3 + o[0]) * 0.45; h = Noise.fbm(dx * sc + o[0] + wq, dy * sc + o[1] - wq, dz * sc + o[2] + wq, this.oct) * 1.75; }
        const li = (h + 1) * 127.5; const k = (li < 0 ? 0 : li > 255 ? 255 : li | 0) * 3;
        cr = lut[k]; cg = lut[k + 1]; cb = lut[k + 2];
        if (T.lava) { const kk = Noise.ridge(dx * 3 + o[1], dy * 3 + o[2], dz * 3 + o[0], 3); if (kk > 0.7) { const e = (kk - 0.7) / 0.3; emit = e * e; er = 255; eg = 110 + 120 * e; eb = 30; } }
        if (T.cracks) { const kk = Noise.ridge(dx * 3.5 + o[2], dy * 3.5 + o[0], dz * 3.5 + o[1], 3); if (kk > 0.82) { const e = (kk - 0.82) / 0.18; cr *= 1 - 0.55 * e; cg *= 1 - 0.35 * e; } }
        if (T.neon) {
          const lat = Math.asin(dy), lon = Math.atan2(dx, dz);
          const fa = Math.abs((((lat * 7 / PI) % 1) + 1) % 1 - 0.5), fo = Math.abs((((lon * 9 / PI) % 1) + 1) % 1 - 0.5);
          const line = Math.max(1 - fa * 24, 1 - fo * 24, 0);
          if (line > 0) { emit = line; er = 255; eg = 70; eb = 180; }
          const city = Noise.n3(dx * 9 + o[0], dy * 9 + o[1], dz * 9 + o[2]); if (city > 0.45) { emit = Math.max(emit, (city - 0.45) * 2); er = 80; eg = 220; eb = 255; }
        }
        if (this.cl > 0) {
          const c = Noise.fbm(dx * 3.2 + o[2], dy * 3.2 + o[0], dz * 3.2 + o[1], 4);
          const cv = clamp((c - this.clT) * 3.4, 0, 1) * this.cl;
          cr += (246 - cr) * cv; cg += (248 - cg) * cv; cb += (255 - cb) * cv;
        }
      }
      const lam = dx * 0.82 + dz * 0.57;
      const L = clamp(lam * 1.15 + 0.07, 0.03, 1.12);
      cr *= L; cg *= L; cb *= L;
      const rim = Math.pow(1 - dz, 2.2) * this.atmK * clamp(lam + 0.55, 0, 1);
      cr += this.ar * rim; cg += this.ag * rim; cb += this.ab * rim;
      if (emit > 0) { const ee = emit * (1 - 0.65 * clamp(L, 0, 1)); cr += er * ee; cg += eg * ee; cb += eb * ee; }
      d[idx] = cr; d[idx + 1] = cg; d[idx + 2] = cb;
      const edge = (1 - Math.sqrt(q)) * R * 1.3; d[idx + 3] = edge >= 1 ? 255 : edge * 255;
    }
  }
  finish() {
    const N = this.N, M = Math.ceil(N * 1.26), c = mkCanvas(M, M), g = c.getContext('2d'), tmp = mkCanvas(N, N);
    tmp.getContext('2d').putImageData(this.img, 0, 0);
    const R = N / 2, cx = M / 2, col = this.p.ptype === 'vinyl' ? '#ffd23f' : PTYPES[this.p.ptype].atm;
    g.fillStyle = rg(g, cx + R * 0.06, cx, R * 0.94, M / 2, [[0, rgba(col, 0.55)], [0.35, rgba(col, 0.18)], [1, rgba(col, 0)]]);
    g.fillRect(0, 0, M, M);
    g.drawImage(tmp, cx - R, cx - R);
    this.canvas = c; this.scale = M / N; this.done = true; this.img = null;
  }
}

// ---------------- the asset registry ----------------
const A = {
  s: {}, glows: new Map(), cores: new Map(), bolts: new Map(), orbs: new Map(), suns: new Map(), labels: new Map(), puffs: new Map(), ships: new Map(), bossS: {},
  rocks: { rock: [], ore: [], ice: [] }, shards: [], stars: [], jobs: [], planets: new Map(),
  async build(progress) {
    const S = this.s, steps = [
      () => { S.mite = makeSpr(36, 36, paintMite, 1); S.drone = makeSpr(48, 40, paintDrone, 1); },
      () => { S.sentinel = makeSpr(66, 66, paintSentinel, 1); S.raider = makeSpr(50, 46, paintRaider, 1); },
      () => { S.gunship = makeSpr(96, 80, paintGunship, 1); S.tbase = makeSpr(52, 52, paintTurretBase, 1); S.tgun = makeSpr(60, 26, paintTurretGun); },
      () => { S.pylon = makeSpr(140, 140, paintPylon, 1); S.pring = makeSpr(172, 172, paintPylonRing); S.crate = makeSpr(36, 36, paintCrate, 1); },
      () => { S.bar = makeSpr(20, 12, paintBar, 0, 4); S.noteC = makeSpr(24, 24, g => paintNote(g, '#3ec6ff'), 0, 4); S.noteP = makeSpr(24, 24, g => paintNote(g, '#ff5fa2'), 0, 4); },
      () => { S.repair = makeSpr(30, 30, paintRepair, 0, 3); S.hype = makeSpr(32, 32, paintHype, 0, 3); S.tape = makeSpr(48, 48, g => paintTape(g, false), 0, 3); S.master = makeSpr(50, 50, g => paintTape(g, true), 0, 3); },
      () => { S.plinth = makeSpr(372, 308, paintPlinth, 0, Math.min(Q.spr, 2.2)); S.platter = makeSpr(250, 250, paintPlatter, 0, Math.min(Q.spr, 2.2)); S.tonearm = makeSpr(372, 308, paintTonearm, 0, Math.min(Q.spr, 2.2)); },
      () => { S.bh = makeSpr(480, 480, paintBH, 0, 1.4); S.worm = makeSpr(170, 170, paintWormhole, 0, 2); },
      () => { for (const t of ['rock', 'ore', 'ice']) for (let i = 0; i < 5; i++) this.rocks[t].push(makeSpr(96, 96, g => paintRock(g, i * 17 + t.length * 101 + 3, t), 0, 2.4)); },
      () => {
        for (let i = 0; i < 8; i++) this.shards.push(makeSpr(14, 14, g => {
          const r = new RNG(i * 9 + 1), p = []; for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + r.r(-0.3, 0.3), q = r.r(3, 6.5); p.push(Math.cos(a) * q, Math.sin(a) * q); }
          g.fillStyle = r.p(0.5) ? '#5a5e6e' : '#8a8f9e'; poly(g, p); g.fill(); g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 0.6; g.stroke();
        }, 0, 3));
      },
      () => this.makeStars(),
      () => { for (let i = 0; i < 3; i++) this.puff(0, i); },
      () => { for (let i = 0; i < 3; i++) this.puff(1, i); }
    ];
    for (let i = 0; i < steps.length; i++) { steps[i](); if (progress) progress((i + 1) / steps.length); await new Promise(r => setTimeout(r, 0)); }
  },
  makeStars() {
    const N = 512, cfg = [[340, 0.35, 0.9, 0.55], [110, 0.6, 1.5, 0.8], [36, 0.9, 2.3, 1]];
    this.stars = cfg.map(([n, s0, s1, br], li) => {
      const c = mkCanvas(N, N), g = c.getContext('2d'), r = new RNG(li * 77 + 5);
      for (let i = 0; i < n; i++) {
        const x = r.r(0, N), y = r.r(0, N), s = r.r(s0, s1) * Math.min(2, DEV.dpr), a = r.r(0.35, 1) * br;
        const col = r.p(0.18) ? r.pick(['#ffd6a8', '#a8d8ff', '#ffb3d1', '#c8ffef']) : '#ffffff';
        if (li === 2 && r.p(0.4)) { g.fillStyle = rg(g, x, y, 0, s * 4, [[0, rgba(col, a * 0.5)], [1, rgba(col, 0)]]); circ(g, x, y, s * 4); g.fill(); }
        g.fillStyle = rgba(col, a); circ(g, x, y, s * 0.5); g.fill();
        if (li === 2 && r.p(0.15)) { g.strokeStyle = rgba(col, a * 0.5); g.lineWidth = 0.6; g.beginPath(); g.moveTo(x - s * 4, y); g.lineTo(x + s * 4, y); g.moveTo(x, y - s * 4); g.lineTo(x, y + s * 4); g.stroke(); }
      }
      return c;
    });
  },
  ship(id, paintId) {
    const key = id + ':' + paintId; let s = this.ships.get(key);
    if (!s) {
      const P = PAINTS[paintId] || PAINTS.classic;
      if (id === 'boombox') s = { body: makeSpr(70, 64, g => paintBoombox(g, P), 1), spk: makeSpr(22, 22, g => paintSpeaker(g, P)) };
      else if (id === 'lowrider') s = { body: makeSpr(80, 50, g => paintLowrider(g, P), 1) };
      else if (id === 'bus') s = { body: makeSpr(98, 44, g => paintBus(g, P), 1) };
      else s = { body: makeSpr(76, 44, g => paintMic(g, P), 1) };
      this.ships.set(key, s);
    }
    return s;
  },
  boss(id) {
    let b = this.bossS[id];
    if (!b) {
      if (id === 'bootleg') b = { body: makeSpr(270, 200, paintDreadnought, 1, 2), deck: makeSpr(84, 84, paintDeck, 0, 2) };
      else if (id === 'colossus') b = { body: makeSpr(290, 290, paintColossus, 1, 1.8), plate: makeSpr(70, 100, paintPlate, 1, 2) };
      else if (id === 'hydra') b = { head: makeSpr(184, 104, paintHydraHead, 1, 2), seg: makeSpr(84, 84, paintHydraSeg, 1, 2) };
      else b = { body: makeSpr(344, 344, paintMute, 1, 1.6), ring: makeSpr(500, 500, paintMuteRing, 0, 1.2) };
      this.bossS[id] = b;
    }
    return b;
  },
  glow(col) {
    let c = this.glows.get(col);
    if (!c) { const N = 64; c = mkCanvas(N, N); const g = c.getContext('2d'); g.fillStyle = rg(g, 32, 32, 0, 32, [[0, rgba(col, 1)], [0.2, rgba(col, 0.8)], [0.5, rgba(col, 0.25)], [1, rgba(col, 0)]]); g.fillRect(0, 0, N, N); this.glows.set(col, c); }
    return c;
  },
  core(col) {
    let c = this.cores.get(col);
    if (!c) { const N = 64; c = mkCanvas(N, N); const g = c.getContext('2d'); g.fillStyle = rg(g, 32, 32, 0, 32, [[0, '#ffffff'], [0.18, rgba(col, 1)], [0.45, rgba(col, 0.35)], [1, rgba(col, 0)]]); g.fillRect(0, 0, N, N); this.cores.set(col, c); }
    return c;
  },
  bolt(col) {
    let c = this.bolts.get(col);
    if (!c) {
      c = mkCanvas(96, 32); const g = c.getContext('2d');
      g.save(); g.translate(48, 16); g.scale(1, 0.33); g.fillStyle = rg(g, 0, 0, 0, 48, [[0, rgba(col, 0.9)], [0.4, rgba(col, 0.35)], [1, rgba(col, 0)]]); circ(g, 0, 0, 48); g.fill(); g.restore();
      g.strokeStyle = '#fff'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(26, 16); g.lineTo(76, 16); g.stroke();
      this.bolts.set(col, c);
    }
    return c;
  },
  orb(col) {
    let c = this.orbs.get(col);
    if (!c) {
      const N = 64; c = mkCanvas(N, N); const g = c.getContext('2d');
      g.fillStyle = rg(g, 32, 32, 8, 32, [[0, rgba(col, 0.6)], [1, rgba(col, 0)]]); circ(g, 32, 32, 32); g.fill();
      g.fillStyle = '#12060c'; circ(g, 32, 32, 15); g.fill();
      g.fillStyle = rg(g, 32, 32, 0, 12.5, [[0, '#ffffff'], [0.4, shade(col, 0.4)], [1, col]]); circ(g, 32, 32, 12.5); g.fill();
      this.orbs.set(col, c);
    }
    return c;
  },
  sun(col) {
    let c = this.suns.get(col);
    if (!c) {
      const N = 512, R = N / 2; c = mkCanvas(N, N); const g = c.getContext('2d');
      g.fillStyle = rg(g, R, R, R * 0.4, R, [[0, rgba(col, 0.85)], [0.25, rgba(col, 0.35)], [0.6, rgba(col, 0.08)], [1, rgba(col, 0)]]); g.fillRect(0, 0, N, N);
      g.fillStyle = rg(g, R, R, 0, R * 0.46, [[0, '#ffffff'], [0.55, shade(col, 0.75)], [0.85, shade(col, 0.25)], [1, col]]); circ(g, R, R, R * 0.46); g.fill();
      const r = new RNG(col.length * 999 + hexRGB(col)[0]);
      g.save(); circ(g, R, R, R * 0.455); g.clip();
      for (let i = 0; i < 260; i++) { const a = r.r(0, TAU), q = Math.sqrt(r.n()) * R * 0.45; g.fillStyle = rgba(r.p(0.5) ? '#ffffff' : shade(col, -0.3), r.r(0.03, 0.12)); circ(g, R + Math.cos(a) * q, R + Math.sin(a) * q, r.r(2, 9)); g.fill(); }
      g.restore();
      this.suns.set(col, c);
    }
    return c;
  },
  label(text, col) {
    const key = text + col; let c = this.labels.get(key);
    if (!c) {
      const N = 200; c = mkCanvas(N, N); const g = c.getContext('2d');
      g.translate(N / 2, N / 2); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col;
      const words = text.toUpperCase().split(' '), lines = words.length > 2 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : words.length === 2 ? words : [text.toUpperCase()];
      const fs = lines.length > 1 ? 26 : 30; g.font = `${fs}px Bungee, sans-serif`;
      lines.forEach((ln, i) => { let s = fs; while (g.measureText(ln).width > 150 && s > 12) { s -= 2; g.font = `${s}px Bungee, sans-serif`; } g.fillText(ln, 0, (i - (lines.length - 1) / 2) * fs * 1.05); });
      this.labels.set(key, c);
    }
    return c;
  },
  puff(zone, i) {
    const key = zone * 10 + i; let c = this.puffs.get(key);
    if (!c) {
      const N = 192, z = ZONE_ART[zone] || ZONE_ART[0]; c = mkCanvas(N, N); const g = c.getContext('2d');
      const img = g.createImageData(N, N), d = img.data, c1 = hexRGB(z.neb[i % 2]), c2 = hexRGB(z.neb[(i + 1) % 2]), o = i * 13.7 + zone * 5.1;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const dx = x / N - 0.5, dy = y / N - 0.5, r = Math.sqrt(dx * dx + dy * dy) * 2, fall = clamp(1 - r, 0, 1);
        if (fall <= 0) continue;
        const n = Noise.fbm(dx * 3 + o, dy * 3 - o, o * 0.3, 4) * 0.5 + 0.5, m = Noise.fbm(dx * 6 - o, dy * 6 + o, 1.7, 3) * 0.5 + 0.5;
        const a = clamp((n - 0.35) * 2.2, 0, 1) * fall * fall, k = (y * N + x) * 4;
        d[k] = lerp(c1[0], c2[0], m); d[k + 1] = lerp(c1[1], c2[1], m); d[k + 2] = lerp(c1[2], c2[2], m); d[k + 3] = a * 200;
      }
      g.putImageData(img, 0, 0);
      this.puffs.set(key, c);
    }
    return c;
  },
  planet(p) { // returns finished job or null (queues generation)
    let j = this.planets.get(p.key);
    if (!j) { j = new PlanetJob(p); this.planets.set(p.key, j); this.jobs.push(j); }
    j.lastUse = performance.now();
    return j.done ? j : null;
  },
  stepJobs(ms, px, py) {
    if (!this.jobs.length) return;
    let best = 0, bd = Infinity;
    for (let i = 0; i < this.jobs.length; i++) { const p = this.jobs[i].p, dd = d2(p.x || 0, p.y || 0, px, py); if (dd < bd) { bd = dd; best = i; } }
    const j = this.jobs[best];
    if (j.step(performance.now() + ms)) this.jobs.splice(best, 1);
  },
  gcPlanets() {
    const now = performance.now();
    for (const [k, j] of this.planets) if (now - (j.lastUse || 0) > 25000) { this.planets.delete(k); const i = this.jobs.indexOf(j); if (i >= 0) this.jobs.splice(i, 1); }
  }
};
