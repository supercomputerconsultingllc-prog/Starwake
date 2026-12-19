// =====================================================================
//  RENDER — camera, parallax space, world, effects, HUD canvas, galaxy map
// =====================================================================
const cv = $('cv'), ctx = cv.getContext('2d', { alpha: false, desynchronized: true });
let W = 1, H = 1, DPR = 1, K = 1, TX = 0, TY = 0;
const SAFE = { t: 0, r: 0, b: 0, l: 0 };
function readSafe() {
  const el = $('safe'); if (!el) return;
  const s = getComputedStyle(el);
  SAFE.t = parseFloat(s.paddingTop) || 0; SAFE.r = parseFloat(s.paddingRight) || 0; SAFE.b = parseFloat(s.paddingBottom) || 0; SAFE.l = parseFloat(s.paddingLeft) || 0;
}
function resize() {
  W = Math.max(1, innerWidth); H = Math.max(1, innerHeight);
  DPR = Math.min(Q.dprCap || 2, window.devicePixelRatio || 1) * (Q.dprScale || 1);
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
  Cam.baseZoom(); Render.vig = null; Render.pats = null; readSafe();
}
const Cam = {
  x: 0, y: 0, z: 1, bz: 1, sx: 0, sy: 0,
  baseZoom() { const area = DEV.touch ? 410000 : 950000; this.bz = clamp(Math.sqrt(W * H / area), 0.56, 2); },
  snap() { if (P) { this.x = P.x; this.y = P.y; } this.z = this.bz; },
  update(dt) {
    let tx = P.x + P.vx * 0.22, ty = P.y + P.vy * 0.22;
    if (Input.aimMode === 'mouse' && G.state === 'play') { tx += Math.cos(P.aim) * 70; ty += Math.sin(P.aim) * 70; }
    const k = 1 - Math.exp(-(P.cruise ? 9 : 5.5) * dt);
    this.x += (tx - this.x) * k; this.y += (ty - this.y) * k;
    let z = this.bz; if (P.cruise) z *= 0.66; if (G.boss) z *= G.boss.boss === 'mute' ? 0.66 : 0.78; if (G.drop.on) z *= 1 + G.pulse * 0.03;
    this.z += (z - this.z) * (1 - Math.exp(-3 * dt));
    const s = G.shake * G.shake * 26 * Cfg.shake; this.sx = (Math.random() * 2 - 1) * s; this.sy = (Math.random() * 2 - 1) * s;
  }
};
function setW() { ctx.setTransform(K, 0, 0, K, TX, TY); }
function dimg(img, x, y, a, w, h) { const c = Math.cos(a) * K, s = Math.sin(a) * K; ctx.setTransform(c, s, -s, c, TX + x * K, TY + y * K); ctx.drawImage(img, -w / 2, -h / 2, w, h); }
function dS(s, x, y, a, sc) { dimg(s.c, x, y, a, s.hw * 2 * sc, s.hh * 2 * sc); }
function dG(img, x, y, size) { ctx.setTransform(K, 0, 0, K, TX, TY); ctx.drawImage(img, x - size / 2, y - size / 2, size, size); }
let VX0 = 0, VX1 = 0, VY0 = 0, VY1 = 0;
const inView = (x, y, r) => x + r > VX0 && x - r < VX1 && y + r > VY0 && y - r < VY1;
function w2s(x, y) { return [(x - Cam.x - Cam.sx) * Cam.z + W / 2, (y - Cam.y - Cam.sy) * Cam.z + H / 2]; }

const Render = {
  bg: '#140c26', vig: null, pats: null, disc: null, ft: [], fps: 60,
  frame(dt) {
    K = DPR * Cam.z; TX = cv.width / 2 - (Cam.x + Cam.sx) * K; TY = cv.height / 2 - (Cam.y + Cam.sy) * K;
    const hw = W / 2 / Cam.z, hh = H / 2 / Cam.z;
    VX0 = Cam.x - hw; VX1 = Cam.x + hw; VY0 = Cam.y - hh; VY1 = Cam.y + hh;
    this.background(dt);
    this.world();
    this.post();
  },
  zoneAt(x, y) { return zoneOf(Math.hypot(x, y) / SECTOR); },
  background(dt) {
    const art = ZONE_ART[G.zone] || ZONE_ART[0];
    this.bg = mixHex(this.bg, art.bg, Math.min(1, dt * 1.5));
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = this.bg; ctx.fillRect(0, 0, cv.width, cv.height);
    // parallax nebula
    const p = 0.16, zs = DPR * (0.55 + Cam.z * 0.25), cx = Cam.x * p, cy = Cam.y * p, cell = 1500;
    const hw = cv.width / 2 / zs, hh = cv.height / 2 / zs;
    ctx.globalCompositeOperation = 'lighter';
    if (Q.level > 0) for (let gx = Math.floor((cx - hw - 1200) / cell); gx <= Math.floor((cx + hw + 1200) / cell); gx++)
      for (let gy = Math.floor((cy - hh - 1200) / cell); gy <= Math.floor((cy + hh + 1200) / cell); gy++) {
        const h = hash3(World.seed + 5, gx, gy), n = h % 3;
        for (let i = 0; i < n; i++) {
          const hh2 = hash3(h, i, 9), px = gx * cell + (hh2 % 1000) / 1000 * cell, py = gy * cell + ((hh2 >>> 10) % 1000) / 1000 * cell, sz = 1100 + ((hh2 >>> 20) % 900);
          const z = this.zoneAt(px / p, py / p), img = A.puff(z, (hh2 >>> 3) % 3);
          ctx.globalAlpha = 0.42 + ((hh2 >>> 5) % 30) / 100 + G.pulse * 0.05;
          const sx = (px - cx) * zs + cv.width / 2, sy = (py - cy) * zs + cv.height / 2, s = sz * zs;
          ctx.drawImage(img, sx - s / 2, sy - s / 2, s, s);
        }
      }
    ctx.globalCompositeOperation = 'source-over';
    // star layers
    if (!this.pats) this.pats = A.stars.map(c => ctx.createPattern(c, 'repeat'));
    const par = [0.035, 0.08, 0.17];
    for (let i = 0; i < 3; i++) {
      const ox = -((Cam.x * par[i] * DPR) % 512), oy = -((Cam.y * par[i] * DPR) % 512);
      ctx.globalAlpha = i === 2 ? 0.75 + 0.25 * G.pulse : i === 1 ? 0.85 : 0.8;
      ctx.setTransform(1, 0, 0, 1, ox, oy); ctx.fillStyle = this.pats[i]; ctx.fillRect(-ox, -oy, cv.width, cv.height);
    }
    ctx.globalAlpha = 1;
  },
  world() {
    const d = Save.d;
    // sector scenery
    for (const s of World.active.values()) this.sector(s, !!d.liberated[s.key]);
    // portals
    for (const w of G.portals) if (inView(w.x, w.y, 120)) { dS(A.s.worm, w.x, w.y, G.time * 1.6, 1 + G.pulse * 0.05); ctx.globalAlpha = 0.7; dS(A.s.worm, w.x, w.y, -G.time * 2.4, 0.6); ctx.globalAlpha = 1; }
    // rocks
    for (const r of G.rocks) if (inView(r.x, r.y, r.r * 1.3)) { dimg(r.spr.c, r.x, r.y, r.rot, r.r * 2.4, r.r * 2.4); if (r.flash > 0) { ctx.globalAlpha = r.flash * 0.35; ctx.globalCompositeOperation = 'lighter'; dimg(r.spr.c, r.x, r.y, r.rot, r.r * 2.4, r.r * 2.4); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; } }
    // pickups
    for (const p of G.pickups) {
      if (!inView(p.x, p.y, 30)) continue;
      const bob = 1 + Math.sin(p.t * 6) * 0.08, blink = p.life < 5 && Math.sin(p.t * 20) > 0 ? 0.35 : 1;
      ctx.globalAlpha = blink;
      if (p.kind === 'bar') { const s = p.val >= 25 ? 1.9 : p.val >= 5 ? 1.35 : 1; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 * blink; dG(A.glow('#ffd23f'), p.x, p.y, 30 * s); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = blink; dS(A.s.bar, p.x, p.y, Math.sin(p.t * 3) * 0.4, s * bob); }
      else if (p.kind === 'note') dS((p.t | 0) % 2 ? A.s.noteC : A.s.noteP, p.x, p.y, Math.sin(p.t * 4) * 0.3, bob);
      else if (p.kind === 'repair') dS(A.s.repair, p.x, p.y, 0, bob);
      else if (p.kind === 'hype') dS(A.s.hype, p.x, p.y, 0, bob * (1 + G.pulse * 0.15));
      else if (p.kind === 'tape' || p.kind === 'master') { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.4 + G.pulse * 0.3; dG(A.glow(p.kind === 'master' ? '#ffd23f' : '#ff5fa2'), p.x, p.y, 120); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; dS(p.kind === 'master' ? A.s.master : A.s.tape, p.x, p.y, Math.sin(p.t * 2) * 0.25, 1.4 * bob); }
      ctx.globalAlpha = 1;
    }
    // enemies
    for (const e of G.enemies) if (!e.dead && inView(e.x, e.y, e.r * 3 + (e.boss ? 300 : 0))) { if (e.boss) this.boss(e); else if (e.part) this.part(e); else this.enemy(e); }
    if (G.boss && G.boss.boss === 'hydra' && !G.boss.dead) this.boss(G.boss, true);
    // player
    if (P && P.alive) this.player();
    // player bullets
    ctx.globalCompositeOperation = 'lighter';
    for (const b of G.pb) {
      if (!inView(b.x, b.y, 40)) continue;
      const a = Math.atan2(b.vy, b.vx);
      if (b.kind === 'bolt') dimg(A.bolt(b.col), b.x, b.y, a, b.crit ? 40 : 32, b.crit ? 14 : 11);
      else if (b.kind === 'pellet') dG(A.core(b.col), b.x, b.y, 20);
      else if (b.kind === 'shell') { dG(A.core(b.col), b.x, b.y, 40 + G.pulse * 8); dimg(A.bolt(b.col), b.x - Math.cos(a) * 14, b.y - Math.sin(a) * 14, a, 46, 16); }
      else if (b.kind === 'missile') { dimg(A.bolt('#ff7a1a'), b.x, b.y, a, 26, 10); dG(A.core('#ff4b3e'), b.x, b.y, 18); }
    }
    // beams
    for (const bm of G.beams) {
      const ex = bm.x + Math.cos(bm.ang) * bm.len, ey = bm.y + Math.sin(bm.ang) * bm.len; setW();
      if (bm.t < bm.warn) { ctx.globalCompositeOperation = 'source-over'; ctx.strokeStyle = rgba(bm.col, 0.35 + 0.35 * Math.sin(bm.t * 40)); ctx.lineWidth = 3; ctx.setLineDash([18, 14]); ctx.beginPath(); ctx.moveTo(bm.x, bm.y); ctx.lineTo(ex, ey); ctx.stroke(); ctx.setLineDash([]); ctx.globalCompositeOperation = 'lighter'; continue; }
      const k = bm.player ? 1 - bm.t / bm.dur : 1 - Math.max(0, (bm.t - bm.warn) / bm.dur - 0.7) / 0.3;
      ctx.lineCap = 'round';
      ctx.strokeStyle = rgba(bm.col, 0.4 * k); ctx.lineWidth = bm.w * 1.8; ctx.beginPath(); ctx.moveTo(bm.x, bm.y); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.strokeStyle = rgba(bm.col, 0.9 * k); ctx.lineWidth = bm.w * 0.7; ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${0.95 * k})`; ctx.lineWidth = bm.w * 0.25; ctx.stroke();
    }
    // particles (additive pass)
    for (const p of G.fx) {
      if (p.t !== 0 && p.t !== 2 && p.t !== 6) continue;
      if (!inView(p.x, p.y, p.size * 2 + 20)) continue;
      const a = p.life / p.max; ctx.globalAlpha = a;
      if (p.t === 0) dG(A.glow(p.col), p.x, p.y, p.size * 2);
      else if (p.t === 2) { const sp = Math.hypot(p.vx, p.vy); dimg(A.bolt(p.col), p.x, p.y, Math.atan2(p.vy, p.vx), Math.max(8, sp * 0.05), p.size * 2.2); }
      else if (p.t === 6) { const sh = A.ship(Save.d.ship, Save.d.paint).body; if (sh.fl) { ctx.globalAlpha = a * 0.3; dS({ c: sh.fl, hw: sh.hw, hh: sh.hh }, p.x, p.y, p.rot, 1); } }
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    // enemy bullets — dark rims so they read against everything
    for (const b of G.eb) { if (!inView(b.x, b.y, 30)) continue; const s = b.r * 3.4 * (1 + G.pulse * 0.12); dG(A.orb(b.col), b.x, b.y, s); }
    // particles (normal pass)
    for (const p of G.fx) {
      if (p.t === 0 || p.t === 2 || p.t === 6) continue;
      if (!inView(p.x, p.y, p.size * 2 + 20)) continue;
      const a = p.life / p.max;
      if (p.t === 1) { ctx.globalAlpha = a * 0.55; dG(A.glow('#1c1822'), p.x, p.y, p.size * 2); }
      else if (p.t === 3) { ctx.globalAlpha = Math.min(1, a * 2); dimg(p.img.c, p.x, p.y, p.rot, p.size * 2, p.size * 2); }
      else if (p.t === 4) { ctx.globalAlpha = Math.min(1, a * 2); const c = Math.cos(p.rot) * K, s = Math.sin(p.rot) * K; ctx.setTransform(c, s, -s, c, TX + p.x * K, TY + p.y * K); ctx.fillStyle = p.col; ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); }
      else if (p.t === 5) { ctx.globalAlpha = a; dS(p.img, p.x, p.y, 0, 0.9); }
    }
    ctx.globalAlpha = 1;
    // shockwave rings
    setW();
    for (const r of G.rings) { const t = 1 - r.life / r.max, rad = lerp(r.r0, r.r1, easeOut(t)); ctx.strokeStyle = rgba(r.col, (1 - t) * 0.85); ctx.lineWidth = Math.max(0.5, r.w * (1 - t) + 0.5); ctx.beginPath(); ctx.arc(r.x, r.y, rad, 0, TAU); ctx.stroke(); }
    // scan ring
    if (G.scan && P.alive) { setW(); ctx.strokeStyle = '#3ec6ff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(P.x, P.y, 44, -PI / 2, -PI / 2 + TAU * clamp(G.scanT / 1.6, 0, 1)); ctx.stroke(); }
  },
  sector(s, lib) {
    // nebula clouds in world space
    if (s.neb) { ctx.globalCompositeOperation = 'lighter'; for (const n of s.neb) if (inView(n.x, n.y, n.s)) { ctx.globalAlpha = 0.85; dimg(A.puff(s.zone, n.i), n.x, n.y, n.rot + G.time * 0.01, n.s, n.s); } ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    if (s.bh && inView(s.bh.x, s.bh.y, 360)) {
      ctx.globalCompositeOperation = 'lighter'; dS(A.s.bh, s.bh.x, s.bh.y, G.time * 0.5, 1 + G.pulse * 0.03); ctx.globalAlpha = 0.6; dS(A.s.bh, s.bh.x, s.bh.y, -G.time * 0.3 + 1, 0.7); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      setW(); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(s.bh.x, s.bh.y, s.bh.r, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,220,170,.9)'; ctx.lineWidth = 2.5; ctx.stroke();
    }
    if (s.star) {
      const st = s.star;
      if (inView(st.x, st.y, 2000)) {
        setW(); ctx.lineWidth = 1.5 / Cam.z; ctx.setLineDash([10 / Cam.z, 16 / Cam.z]);
        for (const p of s.planets) { ctx.strokeStyle = lib ? 'rgba(255,255,255,.07)' : 'rgba(255,60,90,.06)'; ctx.beginPath(); ctx.arc(st.x, st.y, p.orbit, 0, TAU); ctx.stroke(); }
        ctx.setLineDash([]);
      }
      const lf = G.libFx.find(f => f.key === s.key), libK = lib ? (lf ? clamp((performance.now() - lf.t0) / 2500, 0, 1) : 1) : 0;
      if (lf && performance.now() - lf.t0 > 3000) G.libFx.splice(G.libFx.indexOf(lf), 1);
      if (inView(st.x, st.y, st.r * 3)) {
        const img = A.sun(st.col), sz = st.r * 4.35 * (1 + (lib ? G.pulse * 0.05 : 0));
        ctx.globalAlpha = 0.55 + 0.45 * libK; dimg(img, st.x, st.y, G.time * 0.02, sz, sz);
        if (libK > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (0.25 + G.pulse * 0.25) * libK; dG(A.glow(st.col), st.x, st.y, st.r * 7); ctx.globalCompositeOperation = 'source-over'; }
        ctx.globalAlpha = 1;
        if (libK < 1) this.desat(st.x, st.y, st.r * 1.05, 1 - libK);
      }
      for (const p of s.planets) { World.planetPos(p, st, G.time); this.planet(p, st, libK); }
    }
    if (s.lair && !Save.d.bosses[s.lair.boss]) this.lairRing(s.lair);
    for (const w of s.wrecks) if (inView(w.x, w.y, 160)) { ctx.globalAlpha = 0.65; dS(w.k ? A.s.gunship : A.s.raider, w.x, w.y, w.rot + G.time * 0.02, w.s); ctx.globalAlpha = 1; }
    if (s.station) this.station(s.station, s, lib);
  },
  desat(x, y, r, k) {
    setW(); ctx.globalAlpha = k; ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = '#808080';
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = k * 0.5; ctx.fillStyle = '#6a6470'; ctx.fill();
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  },
  planet(p, st, libK) {
    if (!inView(p.x, p.y, p.r * 2.3)) return;
    const la = Math.atan2(st.y - p.y, st.x - p.x), job = A.planet(p);
    if (p.rings) {
      setW(); const R0 = p.r * 1.35, R1 = p.r * 2.1, rr = new RNG(p.seed), rc = libK < 1 ? mixHex(p.ringCol, '#8a8690', 1 - libK) : p.ringCol;
      for (let k = 0; k < 6; k++) { ctx.strokeStyle = rgba(rc, rr.r(0.12, 0.5)); ctx.lineWidth = (R1 - R0) / 6 * rr.r(0.5, 1); ctx.beginPath(); ctx.arc(p.x, p.y, lerp(R0, R1, (k + 0.5) / 6), 0, TAU); ctx.stroke(); }
      const ax = -Math.cos(la), ay = -Math.sin(la), px = -ay * p.r, py = ax * p.r;
      ctx.save(); ctx.beginPath(); ctx.arc(p.x, p.y, R1 + 6, 0, TAU); ctx.arc(p.x, p.y, R0 - 6, 0, TAU, true); ctx.clip();
      ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.beginPath(); ctx.moveTo(p.x + px, p.y + py); ctx.lineTo(p.x + px + ax * R1 * 1.1, p.y + py + ay * R1 * 1.1); ctx.lineTo(p.x - px + ax * R1 * 1.1, p.y - py + ay * R1 * 1.1); ctx.lineTo(p.x - px, p.y - py); ctx.fill();
      ctx.restore();
    }
    if (job) { const sz = p.r * 2 * job.scale; dimg(job.canvas, p.x, p.y, la, sz, sz); }
    else {
      setW(); const c = PTYPES[p.ptype].ramp[Math.floor(PTYPES[p.ptype].ramp.length / 2)][1];
      ctx.fillStyle = rg(ctx, p.x + Math.cos(la) * p.r * 0.4, p.y + Math.sin(la) * p.r * 0.4, p.r * 0.1, p.r * 1.3, [[0, shade(c, 0.2)], [0.7, shade(c, -0.5)], [1, '#050508']]);
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
    }
    if (libK < 1) this.desat(p.x, p.y, p.r * 1.02, 1 - libK);
    if (Save.d.scanned[p.key] === undefined && d2(p.x, p.y, P.x, P.y) < (p.r + 600) ** 2) { setW(); ctx.strokeStyle = 'rgba(62,198,255,.35)'; ctx.lineWidth = 2; ctx.setLineDash([8, 10]); ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 150, G.time * 0.2, G.time * 0.2 + TAU); ctx.stroke(); ctx.setLineDash([]); }
  },
  lairRing(L) {
    if (!inView(L.x, L.y, 1500)) return;
    const open = Game.lairOpen(L), active = G.boss && G.boss.L === L;
    setW(); ctx.lineWidth = active ? 14 : 8;
    const col = active ? '#ff4b3e' : open ? '#ffd23f' : '#ff3d6a';
    for (let i = 0; i < 48; i++) { const a0 = i / 48 * TAU + G.time * 0.05, a1 = a0 + TAU / 48 * 0.7; ctx.strokeStyle = rgba(col, (0.35 + 0.35 * Math.sin(G.time * 3 + i)) * (open && !active ? 0.6 : 1)); ctx.beginPath(); ctx.arc(L.x, L.y, 1350, a0, a1); ctx.stroke(); }
    if (!G.boss) { ctx.font = '60px Bungee, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = rgba(col, 0.8); ctx.fillText(open ? L.name.toUpperCase() : 'SILENCE BARRIER', L.x, L.y - 1420); }
  },
  station(st, s, open) {
    if (!inView(st.x, st.y, 420)) return;
    dS(A.s.plinth, st.x, st.y, 0, 1);
    const rot = open ? G.time * 0.7 : 0;
    dS(A.s.platter, st.x - 40, st.y, rot, 1);
    dimg(A.label(st.name, '#111111'), st.x - 40, st.y, rot, 74, 74);
    dS(A.s.tonearm, st.x, st.y, 0, 1);
    setW();
    if (open) {
      ctx.globalCompositeOperation = 'lighter';
      const cols = ['#ff4b3e', '#ffd23f', '#2ee6a6', '#3ec6ff', '#ff5fa2'];
      for (let i = 0; i < 12; i++) { const on = (i + ((G.lastEv ? G.lastEv.g : 0) >> 1)) % 4 === 0; ctx.globalAlpha = on ? 0.9 : 0.25 + G.pulse * 0.2; dG(A.core(cols[i % 5]), st.x - 150 + i * 27, st.y + 143, on ? 22 : 14); }
      ctx.globalAlpha = 0.25 + G.pulse * 0.4; dG(A.glow('#ffd23f'), st.x - 40, st.y, 300);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    } else { ctx.fillStyle = 'rgba(8,6,12,.55)'; rr(ctx, st.x - 184, st.y - 152, 368, 304, 28); ctx.fill(); }
    setW(); ctx.font = '40px Bungee, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const flick = open ? 1 : (Math.sin(G.time * 13) > 0.6 ? 0.25 : 0.12);
    ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(17,17,17,' + (0.8 * flick + 0.1) + ')'; ctx.strokeText(st.name.toUpperCase(), st.x, st.y - 205);
    ctx.fillStyle = open ? '#ffd23f' : 'rgba(255,75,62,' + flick + ')'; ctx.fillText(st.name.toUpperCase(), st.x, st.y - 205);
    if (!open) { ctx.font = '22px Bungee, sans-serif'; ctx.fillStyle = '#ff4b3e'; ctx.fillText('SILENCED', st.x, st.y - 168); }
    if (open && G.near && G.near.st === st) { ctx.strokeStyle = 'rgba(255,210,63,.85)'; ctx.lineWidth = 5; ctx.setLineDash([22, 16]); ctx.beginPath(); ctx.arc(st.x - 40, st.y, 158, G.time, G.time + TAU); ctx.stroke(); ctx.setLineDash([]); }
  },
  enemy(e) {
    const def = e.def, s = A.s[def.spr], sc = e.r / def.r;
    if (e.elite || e.wanted) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + G.pulse * 0.3; dG(A.glow('#ffd23f'), e.x, e.y, e.r * 5); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
    if (e.type === 'pylon') { dS(A.s.pring, e.x, e.y, e.ring, sc * (1 + G.pulse * 0.04)); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.3 + G.pulse * 0.5; dG(A.glow('#ff2850'), e.x, e.y, 260); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
    let x = e.x, y = e.y;
    if (def.fac === 'static' && Math.sin(e.t * 17 + e.id) > 0.97) { x += rnd(-4, 4); ctx.globalAlpha = 0.7; }
    const ang = def.passive ? e.t * 0.3 : (e.type === 'pylon' ? 0 : e.ang);
    dS(s, x, y, ang, sc);
    ctx.globalAlpha = 1;
    if (e.type === 'turret') dS(A.s.tgun, x, y, e.gun, sc);
    if (e.flash > 0 && s.fl) { ctx.globalAlpha = Math.min(1, e.flash) * 0.85; dimg(s.fl, x, y, ang, s.hw * 2 * sc, s.hh * 2 * sc); ctx.globalAlpha = 1; }
    if (e.hp < e.maxHp && e.r > 15 && !def.passive) { setW(); const w = Math.max(30, e.r * 2), f = clamp(e.hp / e.maxHp, 0, 1); ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(e.x - w / 2 - 1, e.y - e.r - 15, w + 2, 6); ctx.fillStyle = e.elite ? '#ffd23f' : '#ff4b3e'; ctx.fillRect(e.x - w / 2, e.y - e.r - 14, w * f, 4); }
    if (e.wanted) { setW(); ctx.font = '22px Marker, cursive'; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = '#111'; ctx.strokeText(e.wanted, e.x, e.y - e.r - 26); ctx.fillStyle = '#ffd23f'; ctx.fillText(e.wanted, e.x, e.y - e.r - 26); }
  },
  boss(b, hydraHead) {
    const S = A.boss(b.boss);
    if (b.boss === 'hydra' && !hydraHead) return;
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.25 + G.pulse * 0.35; dG(A.glow(b.boss === 'hydra' ? '#7bd93c' : '#ff2850'), b.x, b.y, b.r * 5); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    if (b.boss === 'bootleg') {
      dS(S.body, b.x, b.y, b.ang, 1);
      for (const s of [-1, 1]) { const ox = Math.cos(b.ang + s * 1.3) * 60, oy = Math.sin(b.ang + s * 1.3) * 60; dS(S.deck, b.x + ox, b.y + oy, b.deck * s, 1 + G.pulse * 0.05); }
      if (b.flash > 0) { ctx.globalAlpha = b.flash * 0.6; dimg(S.body.fl, b.x, b.y, b.ang, S.body.hw * 2, S.body.hh * 2); ctx.globalAlpha = 1; }
    } else if (b.boss === 'colossus') {
      dS(S.body, b.x, b.y, b.t * 0.12, 1 + G.pulse * 0.02);
      if (b.shielded) { setW(); ctx.strokeStyle = `rgba(150,180,255,${0.25 + G.pulse * 0.3})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 20, 0, TAU); ctx.stroke(); }
      if (b.flash > 0) { ctx.globalAlpha = b.flash * 0.6; dimg(S.body.fl, b.x, b.y, b.t * 0.12, S.body.hw * 2, S.body.hh * 2); ctx.globalAlpha = 1; }
    } else if (b.boss === 'hydra') {
      for (let i = b.parts.length - 1; i >= 0; i--) { const p = b.parts[i]; if (p.dead) continue; dS(S.seg, p.x, p.y, p.ang, p.r / 40 * (1 + G.pulse * 0.06)); if (p.flash > 0) { ctx.globalAlpha = p.flash * 0.7; dimg(S.seg.fl, p.x, p.y, p.ang, p.r / 40 * 84, p.r / 40 * 84); ctx.globalAlpha = 1; } }
      dS(S.head, b.x, b.y, b.ang, 1);
      if (b.flash > 0) { ctx.globalAlpha = b.flash * 0.6; dimg(S.head.fl, b.x, b.y, b.ang, S.head.hw * 2, S.head.hh * 2); ctx.globalAlpha = 1; }
    } else {
      dS(S.ring, b.x, b.y, b.t * 0.3, 1); ctx.globalAlpha = 0.6; dS(S.ring, b.x, b.y, -b.t * 0.45, 0.78); ctx.globalAlpha = 1;
      dS(S.body, b.x, b.y, 0, 1 + G.pulse * 0.03);
      const a = Math.atan2(P.y - b.y, P.x - b.x), px = b.x + Math.cos(a) * 34, py = b.y + Math.sin(a) * 34; setW(); ctx.fillStyle = '#050206'; ctx.beginPath(); ctx.ellipse(px, py, 18, 48, 0, 0, TAU); ctx.fill(); muteIcon(ctx, px, py, 11 + G.pulse * 3, '#ff2850');
      if (b.flash > 0) { ctx.globalAlpha = b.flash * 0.5; dimg(S.body.fl, b.x, b.y, 0, S.body.hw * 2, S.body.hh * 2); ctx.globalAlpha = 1; }
    }
  },
  part(p) {
    if (p.part === 'plate') { const S = A.boss('colossus'); dS(S.plate, p.x, p.y, p.ang, 1); if (p.flash > 0) { ctx.globalAlpha = p.flash * 0.7; dimg(S.plate.fl, p.x, p.y, p.ang, S.plate.hw * 2, S.plate.hh * 2); ctx.globalAlpha = 1; } }
  },
  player() {
    const sh = A.ship(Save.d.ship, Save.d.paint), sp = Math.hypot(P.vx, P.vy), id = Save.d.ship;
    const back = P.ang + PI, eng = clamp(sp / 400, 0.2, 1) * (P.cruise ? 2.2 : 1) * (P.dashT > 0 ? 1.8 : 1);
    ctx.globalCompositeOperation = 'lighter';
    const tc = TRAILS[Save.d.trail] ? TRAILS[Save.d.trail].col : '#3ec6ff', ec = tc === 'rainbow' ? '#ff5fa2' : tc;
    const ex = id === 'bus' ? 46 : id === 'mic' ? 36 : 30, offs = id === 'bus' ? [-10, 0, 10] : id === 'mic' ? [0] : [-8, 8];
    for (const o of offs) { const x = P.x + Math.cos(back) * ex - Math.sin(back) * o, y = P.y + Math.sin(back) * ex + Math.cos(back) * o; ctx.globalAlpha = 0.85; dimg(A.bolt(ec), x + Math.cos(back) * 10 * eng, y + Math.sin(back) * 10 * eng, back, 26 * eng + 8, 12); ctx.globalAlpha = 1; dG(A.core('#ffffff'), x, y, 10 + 6 * eng); }
    if (G.drop.on) { ctx.globalAlpha = 0.4 + G.pulse * 0.4; dG(A.glow('#ffd23f'), P.x, P.y, 160); }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    if (id === 'mic') { setW(); ctx.strokeStyle = '#1a1a20'; ctx.lineWidth = 2.4; ctx.beginPath(); for (let i = 0; i <= 12; i++) { const d = 34 + i * 6, w = Math.sin(G.time * 9 - i * 0.7) * i * 0.9, x = P.x + Math.cos(back) * d - Math.sin(back) * w, y = P.y + Math.sin(back) * d + Math.cos(back) * w; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }
    const blink = P.inv > 0 && P.dashT <= 0 && Math.sin(G.time * 40) > 0 ? 0.45 : 1;
    ctx.globalAlpha = blink;
    const hop = id === 'lowrider' ? 1 + P.hop * 0.09 + G.pulse * 0.03 : 1;
    dS(sh.body, P.x, P.y, P.ang, hop);
    if (sh.spk) { const k = 1 + P.spk * 0.12 + G.pulse * 0.12; for (const s of [-1, 1]) { const lx = -3, ly = 17.5 * s, x = P.x + Math.cos(P.ang) * lx - Math.sin(P.ang) * ly, y = P.y + Math.sin(P.ang) * lx + Math.cos(P.ang) * ly; dS(sh.spk, x, y, P.ang, k); } }
    if (P.flash > 0 && sh.body.fl) { ctx.globalAlpha = P.flash * 0.7; dimg(sh.body.fl, P.x, P.y, P.ang, sh.body.hw * 2, sh.body.hh * 2); }
    ctx.globalAlpha = 1;
    if (P.sh > 0 && (P.flash > 0 || P.sh < P.st.maxSh * 0.999)) { setW(); ctx.strokeStyle = `rgba(62,198,255,${0.15 + P.flash * 0.6})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(P.x, P.y, P.r + 14, 0, TAU); ctx.stroke(); }
    if (Save.d.sec === 'vinyl') { const lv = Save.d.wlv.vinyl || 1, n = 2 + Math.floor((lv - 1) / 2), R = WEAPONS.vinyl.radius + lv * 6; if (!this.disc) this.disc = makeSpr(30, 30, g => { g.fillStyle = rg(g, 0, 0, 1, 15, [[0, '#2a2a30'], [1, '#08080a']]); circ(g, 0, 0, 15); g.fill(); g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 0.5; for (let r = 6; r < 14.5; r += 1.2) { circ(g, 0, 0, r); g.stroke(); } g.fillStyle = '#ffd23f'; circ(g, 0, 0, 4.5); g.fill(); g.fillStyle = '#111'; circ(g, 0, 0, 0.9); g.fill(); g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 14, -0.6, 0); g.fill(); }, 0, 3); for (let i = 0; i < n; i++) { const a = P.vinylA + i * TAU / n; dS(this.disc, P.x + Math.cos(a) * R, P.y + Math.sin(a) * R, G.time * 14, 1.1); } }
    if (P.st.drones) { const spk = A.ship('boombox', Save.d.paint).spk || A.ship('boombox', 'classic').spk; for (let i = 0; i < P.st.drones; i++) { const a = P.droneA + i * TAU / P.st.drones, x = P.x + Math.cos(a) * 56, y = P.y + Math.sin(a) * 56; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5; dG(A.glow('#ff5fa2'), x, y, 34); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; dS(spk, x, y, a, 0.6 + G.pulse * 0.1); } }
  },
  post() {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    const cw = cv.width, ch = cv.height;
    if (!this.vig) { const c = mkCanvas(256, 256), g = c.getContext('2d'); g.fillStyle = rg(g, 128, 128, 70, 182, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.6)']]); g.fillRect(0, 0, 256, 256); this.vig = c; const r = mkCanvas(256, 256), q = r.getContext('2d'); q.fillStyle = rg(q, 128, 128, 80, 182, [[0, 'rgba(255,40,60,0)'], [1, 'rgba(255,40,60,.85)']]); q.fillRect(0, 0, 256, 256); this.redVig = r; const y = mkCanvas(256, 256), h = y.getContext('2d'); h.fillStyle = rg(h, 128, 128, 90, 182, [[0, 'rgba(255,210,63,0)'], [1, 'rgba(255,210,63,.8)']]); h.fillRect(0, 0, 256, 256); this.goldVig = y; }
    ctx.drawImage(this.vig, 0, 0, cw, ch);
    if (P && G.state !== 'title') {
      const low = P.alive && P.hp < P.st.maxHp * 0.3 ? 0.35 + 0.3 * G.beatFlash : 0;
      const red = Math.max(G.hurt * 0.8, low); if (red > 0.01) { ctx.globalAlpha = Math.min(1, red); ctx.drawImage(this.redVig, 0, 0, cw, ch); }
      if (G.drop.on) { ctx.globalAlpha = 0.25 + G.pulse * 0.55; ctx.drawImage(this.goldVig, 0, 0, cw, ch); }
      if (P.cruise) {
        ctx.globalAlpha = 0.5; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5 * DPR; ctx.beginPath();
        const a = Math.atan2(P.vy, P.vx);
        for (let i = 0; i < 26; i++) { const r = hash3(i, G.frame >> 1, 3), x = (r % 1000) / 1000 * cw, y = ((r >>> 10) % 1000) / 1000 * ch, L = 40 + (r >>> 20) % 80; ctx.moveTo(x, y); ctx.lineTo(x - Math.cos(a) * L * DPR, y - Math.sin(a) * L * DPR); }
        ctx.stroke();
      }
    }
    if (G.flash > 0.01) { ctx.globalAlpha = G.flash * 0.5; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cw, ch); }
    ctx.globalAlpha = 1;
  },
  // ---------------------------------------------------------------- HUD canvas
  texts() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    for (const t of G.texts) {
      const [sx, sy] = w2s(t.x, t.y); if (sx < -100 || sx > W + 100 || sy < -100 || sy > H + 100) continue;
      const age = t.max - t.life, pop = age < 0.12 ? 1 + (1 - age / 0.12) * 0.5 : 1, a = clamp(t.life / 0.3, 0, 1);
      const size = t.size * pop * (DEV.touch ? 0.9 : 1);
      ctx.font = `${size}px ${t.font === 'Marker' ? 'Marker, cursive' : t.font === 'Chakra' ? 'Chakra, sans-serif' : 'Bungee, sans-serif'}`;
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(t.rot); ctx.globalAlpha = a;
      ctx.lineWidth = Math.max(3, size * 0.2); ctx.strokeStyle = '#111'; ctx.strokeText(t.s, 0, 0); ctx.fillStyle = t.col; ctx.fillText(t.s, 0, 0);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  },
  hud() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.globalAlpha = 1;
    const mob = DEV.touch, R = mob ? 54 : 70, rcx = W - SAFE.r - R - 14, rcy = SAFE.t + R + 14;
    // radar
    ctx.fillStyle = 'rgba(17,14,24,.72)'; ctx.beginPath(); ctx.arc(rcx, rcy, R, 0, TAU); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#111'; ctx.stroke(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff3dc'; ctx.beginPath(); ctx.arc(rcx, rcy, R - 2.5, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,243,220,.14)'; ctx.beginPath(); ctx.arc(rcx, rcy, R * 0.5, 0, TAU); ctx.stroke();
    const range = 2800, rs = (R - 6) / range;
    const dot = (x, y, r, col, sq) => { let dx = (x - P.x) * rs, dy = (y - P.y) * rs; const dd = Math.hypot(dx, dy); if (dd > R - 6) { dx *= (R - 6) / dd; dy *= (R - 6) / dd; } ctx.fillStyle = col; if (sq) ctx.fillRect(rcx + dx - r, rcy + dy - r, r * 2, r * 2); else { ctx.beginPath(); ctx.arc(rcx + dx, rcy + dy, r, 0, TAU); ctx.fill(); } };
    ctx.save(); ctx.beginPath(); ctx.arc(rcx, rcy, R - 3, 0, TAU); ctx.clip();
    const sweep = (G.time * 1.6) % TAU; ctx.fillStyle = 'rgba(46,230,166,.10)'; ctx.beginPath(); ctx.moveTo(rcx, rcy); ctx.arc(rcx, rcy, R, sweep - 0.7, sweep); ctx.fill();
    for (const s of World.active.values()) {
      if (s.star) { dot(s.star.x, s.star.y, 4, Save.d.liberated[s.key] ? '#ffd27a' : '#8a7a7a'); for (const p of s.planets) dot(p.x, p.y, 2.2, 'rgba(255,243,220,.45)'); }
      if (s.station) dot(s.station.x, s.station.y, 3.6, Save.d.liberated[s.key] ? '#3ec6ff' : '#666', true);
      if (s.bh) dot(s.bh.x, s.bh.y, 4, '#ff7a1a');
    }
    for (const w of G.portals) dot(w.x, w.y, 3.5, '#b48cff');
    for (const p of G.pickups) if (p.kind === 'tape' || p.kind === 'master') dot(p.x, p.y, 3.5, '#ff5fa2');
    for (const e of G.enemies) { if (e.dead || e.def.passive) continue; dot(e.x, e.y, e.boss ? 6 : e.type === 'pylon' ? 4.5 : e.elite ? 3 : 2, e.boss || e.type === 'pylon' ? '#ff2850' : e.elite || e.wanted ? '#ffd23f' : '#ff4b3e'); }
    ctx.restore();
    ctx.save(); ctx.translate(rcx, rcy); ctx.rotate(P.ang); ctx.fillStyle = '#fff3dc'; ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(-5, -5); ctx.lineTo(-3, 0); ctx.lineTo(-5, 5); ctx.closePath(); ctx.fill(); ctx.restore();
    // objective & waypoint arrows
    const tgts = [];
    if (G.objective && G.objective.x !== null && G.objective.x !== undefined) tgts.push([G.objective.x, G.objective.y, '#ffd23f', G.objective.kind === 'boss' ? 'skull' : 'star']);
    if (G.waypoint) tgts.push([G.waypoint.x, G.waypoint.y, '#3ec6ff', 'pin']);
    for (const [x, y, col] of tgts) {
      const a = Math.atan2(y - P.y, x - P.x); ctx.fillStyle = col; ctx.beginPath(); const ex = rcx + Math.cos(a) * (R + 6), ey = rcy + Math.sin(a) * (R + 6);
      ctx.moveTo(ex + Math.cos(a) * 8, ey + Math.sin(a) * 8); ctx.lineTo(ex + Math.cos(a + 2.4) * 7, ey + Math.sin(a + 2.4) * 7); ctx.lineTo(ex + Math.cos(a - 2.4) * 7, ey + Math.sin(a - 2.4) * 7); ctx.fill();
      const [sx, sy] = w2s(x, y), m = 46, mt = SAFE.t + 130, mb = SAFE.b + 110;
      if (sx < m || sx > W - m || sy < mt || sy > H - mb) {
        const cx = W / 2, cy = (mt + H - mb) / 2, hh = (H - mb - mt) / 2, dx = sx - cx, dy = sy - cy, k = Math.min((W / 2 - m - SAFE.r) / Math.abs(dx || 1e-6), hh / Math.abs(dy || 1e-6));
        const px = cx + dx * k, py = cy + dy * k, dist = Math.hypot(x - P.x, y - P.y);
        ctx.save(); ctx.translate(px, py); ctx.rotate(a);
        ctx.fillStyle = col; ctx.strokeStyle = '#111'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-8, -13); ctx.lineTo(-3, 0); ctx.lineTo(-8, 13); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore();
        ctx.font = '13px Bungee, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 4; ctx.strokeStyle = '#111';
        const lx = px - Math.cos(a) * 34, ly = py - Math.sin(a) * 24; ctx.strokeText(fmtDist(dist), lx, ly); ctx.fillStyle = col; ctx.fillText(fmtDist(dist), lx, ly);
      } else if (Math.hypot(x - P.x, y - P.y) > 300) { ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(sx, sy, 16 + G.beatFlash * 6, 0, TAU); ctx.stroke(); }
    }
    if (G.waypoint && Math.hypot(G.waypoint.x - P.x, G.waypoint.y - P.y) < 500) G.waypoint = null;
    // beat bar
    const bw = mob ? 170 : 260, by = H - SAFE.b - (mob ? 26 : 38), bx = W / 2;
    const bp = Music.beatPos(), fr = bp - Math.floor(bp), sp = bw / 2 / 2.2;
    ctx.fillStyle = 'rgba(17,14,24,.6)'; rr(ctx, bx - bw / 2 - 8, by - 13, bw + 16, 26, 13); ctx.fill(); ctx.strokeStyle = '#111'; ctx.lineWidth = 2.5; ctx.stroke();
    for (let k = 0; k < 3; k++) { const d = (k + 1 - fr) * sp; if (d > bw / 2) continue; const al = 1 - d / (bw / 2); ctx.fillStyle = `rgba(255,243,220,${al})`; for (const s of [-1, 1]) { rr(ctx, bx + s * d - 2.5, by - 8, 5, 16, 2.5); ctx.fill(); } }
    const hit = Math.max(0, 1 - Math.min(fr, 1 - fr) / 0.12);
    ctx.fillStyle = Music.muted ? '#ff4b3e' : '#ffd23f'; ctx.beginPath(); ctx.arc(bx, by, 7 + hit * 5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#111'; ctx.lineWidth = 2.5; ctx.stroke();
    const ch = P.st.charges; for (let i = 0; i < ch; i++) { const f = clamp(P.charges - i, 0, 1); ctx.fillStyle = f >= 1 ? '#3ec6ff' : 'rgba(62,198,255,.3)'; ctx.fillRect(bx - (ch * 14) / 2 + i * 14 + 2, by + 16, 10 * (f >= 1 ? 1 : f), 4); }
    // boss bar
    if (G.boss && !G.boss.dead) {
      const b = G.boss, w = Math.min(520, W - 40), x = W / 2 - w / 2, y = SAFE.t + (mob ? 64 : 76);
      ctx.font = (mob ? 13 : 16) + 'px Bungee, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#111'; ctx.strokeText(b.L.name.toUpperCase(), W / 2, y - 12); ctx.fillStyle = '#fff3dc'; ctx.fillText(b.L.name.toUpperCase(), W / 2, y - 12);
      ctx.fillStyle = '#111'; rr(ctx, x - 3, y - 3, w + 6, 16, 6); ctx.fill();
      ctx.fillStyle = '#ff4b3e'; rr(ctx, x, y, w * clamp(b.hp / b.maxHp, 0, 1), 10, 4); ctx.fill();
      if (b.shielded) { ctx.fillStyle = 'rgba(150,180,255,.6)'; ctx.fillRect(x, y, w * clamp(b.hp / b.maxHp, 0, 1), 3); }
    }
    // desktop interaction prompt
    if (G.near && !mob && P.alive) {
      const t = G.near.kind === 'dock' ? '[E]  ' + G.near.label : G.near.label;
      ctx.font = '15px Bungee, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = '#111'; ctx.strokeText(t, W / 2, by - 48); ctx.fillStyle = G.near.kind === 'dock' ? '#ffd23f' : '#ff9a8a'; ctx.fillText(t, W / 2, by - 48);
    }
    // touch sticks
    if (mob) for (const s of [Input.L, Input.R]) if (s.id !== null) {
      ctx.strokeStyle = 'rgba(255,243,220,.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(s.ox, s.oy, 58, 0, TAU); ctx.stroke();
      ctx.fillStyle = 'rgba(255,243,220,.85)'; ctx.beginPath(); ctx.arc(s.ox + s.dx * 58, s.oy + s.dy * 58, 24, 0, TAU); ctx.fill(); ctx.strokeStyle = '#111'; ctx.stroke();
    }
    if (Cfg.fps) { ctx.font = '12px Chakra, monospace'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.fillText(Math.round(this.fps) + ' fps · ' + DPR.toFixed(2) + 'x · ' + G.enemies.length + 'e ' + G.fx.length + 'p', 10 + SAFE.l, H - 12 - SAFE.b); }
  },
  title(dt) {
    // slow drift through the home system with the boombox cruising
    const t = G.time;
    Cam.x = Math.cos(t * 0.05) * 700 + 300; Cam.y = Math.sin(t * 0.04) * 420 - 200; Cam.z = Cam.bz * 0.85; Cam.sx = Cam.sy = 0;
    if (!P) Player.create(0, 0);
    P.x = Cam.x + Math.cos(t * 0.6) * 220; P.y = Cam.y + Math.sin(t * 1.2) * 90 + 60;
    P.vx = -Math.sin(t * 0.6) * 132; P.vy = Math.cos(t * 1.2) * 108; P.ang = Math.atan2(P.vy, P.vx); P.alive = true; P.inv = 0; P.spk *= 0.9;
    if (G.pulse > 0.9) P.spk = 1;
    for (const s of [World.info(0, 0), World.info(1, 0), World.info(0, -1)]) if (!World.active.has(s.key)) World.active.set(s.key, s);
    this.frame(dt);
    // equalizer
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const f = AE.spectrum(), n = Math.min(48, Math.floor(W / 22)), bw = W / n;
    for (let i = 0; i < n; i++) {
      const v = f ? f[Math.floor(2 + Math.pow(i / n, 1.6) * 150)] / 255 : (0.2 + 0.2 * Math.sin(t * 3 + i)), h = 8 + v * v * H * 0.28;
      ctx.fillStyle = ['#ffd23f', '#ff4b3e', '#2b59ff', '#2ee6a6', '#ff5fa2'][i % 5]; ctx.strokeStyle = '#111'; ctx.lineWidth = 3;
      rr(ctx, i * bw + 3, H - h - SAFE.b, bw - 6, h + 10, 5); ctx.fill(); ctx.stroke();
    }
    A.stepJobs(4, Cam.x, Cam.y);
  }
};

// ------------------------------------------------------------------ galaxy map
const MapView = {
  cx: 0, cy: 0, z: 60, drag: null, sel: null, pinch: null,
  open() { this.cx = P.x / SECTOR; this.cy = P.y / SECTOR; this.z = clamp(Math.min(W, H) / 9, 36, 110); this.sel = null; },
  toWorld(sx, sy) { return [(sx - W / 2) / this.z + this.cx, (sy - H / 2) / this.z + this.cy]; },
  toScreen(x, y) { return [(x - this.cx) * this.z + W / 2, (y - this.cy) * this.z + H / 2]; },
  draw() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#0d0b14'; ctx.fillRect(0, 0, W, H);
    const z = this.z, d = Save.d;
    // zone rings
    for (let i = 0; i < 4; i++) { const [x, y] = this.toScreen(0, 0); ctx.strokeStyle = rgba(ZONES[i + 1].col, 0.35); ctx.lineWidth = 2; ctx.setLineDash([6, 8]); ctx.beginPath(); ctx.arc(x, y, ZONES[i].r1 * z, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.font = '12px Bungee, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = rgba(ZONES[i + 1].col, 0.8); ctx.fillText(ZONES[i + 1].name.toUpperCase(), x, y - ZONES[i].r1 * z - 6); }
    const [x0, y0] = this.toWorld(0, 0), [x1, y1] = this.toWorld(W, H);
    const sx0 = Math.floor(x0) - 1, sx1 = Math.ceil(x1) + 1, sy0 = Math.floor(y0) - 1, sy1 = Math.ceil(y1) + 1;
    ctx.strokeStyle = 'rgba(255,243,220,.05)'; ctx.lineWidth = 1;
    for (let sx = sx0; sx <= sx1; sx++) { const [a] = this.toScreen(sx - 0.5, 0); ctx.beginPath(); ctx.moveTo(a, 0); ctx.lineTo(a, H); ctx.stroke(); }
    for (let sy = sy0; sy <= sy1; sy++) { const [, b] = this.toScreen(0, sy - 0.5); ctx.beginPath(); ctx.moveTo(0, b); ctx.lineTo(W, b); ctx.stroke(); }
    for (let sx = sx0; sx <= sx1; sx++) for (let sy = sy0; sy <= sy1; sy++) {
      const k = skey(sx, sy), [px, py] = this.toScreen(sx, sy), vis = d.visited[k];
      if (!vis) { const near = d.visited[skey(sx + 1, sy)] || d.visited[skey(sx - 1, sy)] || d.visited[skey(sx, sy + 1)] || d.visited[skey(sx, sy - 1)]; if (near) { ctx.fillStyle = 'rgba(255,243,220,.18)'; ctx.font = (z * 0.3) + 'px Bungee, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', px, py); } continue; }
      const s = World.info(sx, sy), lib = d.liberated[k], r = z * 0.16;
      if (s.type === 'system' || s.type === 'home') { ctx.fillStyle = lib ? s.star.col : '#6a5f66'; ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill(); ctx.strokeStyle = lib ? '#2ee6a6' : '#ff3d6a'; ctx.lineWidth = 2.5; ctx.stroke(); if (s.station) { ctx.fillStyle = lib ? '#3ec6ff' : '#555'; ctx.fillRect(px + r * 0.9, py - r * 1.6, r * 1.1, r * 1.1); ctx.strokeStyle = '#111'; ctx.strokeRect(px + r * 0.9, py - r * 1.6, r * 1.1, r * 1.1); } }
      else if (s.type === 'asteroids') { ctx.fillStyle = '#9a8f80'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(px + Math.cos(i * 1.3) * r * 1.2, py + Math.sin(i * 2.1) * r * 1.2, r * 0.35, 0, TAU); ctx.fill(); } }
      else if (s.type === 'nebula') { ctx.fillStyle = rgba(ZONE_ART[s.zone].neb[0], 0.35); ctx.beginPath(); ctx.arc(px, py, r * 2.2, 0, TAU); ctx.fill(); }
      else if (s.type === 'blackhole') { ctx.strokeStyle = '#ff7a1a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(px, py, r * 1.3, 0, TAU); ctx.stroke(); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(px, py, r * 0.8, 0, TAU); ctx.fill(); }
      else if (s.type === 'wormhole') { ctx.strokeStyle = '#b48cff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(px, py, r * 1.2, 0, PI * 1.5); ctx.stroke(); }
      else if (s.type === 'derelict') { ctx.strokeStyle = '#8a8f9e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(px - r, py - r); ctx.lineTo(px + r, py + r); ctx.moveTo(px + r, py - r); ctx.lineTo(px - r, py + r); ctx.stroke(); }
      else if (s.type === 'outpost') { ctx.fillStyle = d.crates[k + ':cleared'] ? '#555' : '#ff9a2e'; ctx.beginPath(); ctx.moveTo(px, py - r * 1.3); ctx.lineTo(px + r * 1.2, py + r); ctx.lineTo(px - r * 1.2, py + r); ctx.fill(); }
      if (s.tape && !d.tapes[k]) { ctx.fillStyle = '#ff5fa2'; ctx.fillRect(px - r * 0.5, py + r * 1.4, r, r * 0.6); }
    }
    for (const L of World.lairs) {
      const [px, py] = this.toScreen(L.sx, L.sy), done = d.bosses[L.boss], open = Game.lairOpen(L);
      ctx.save(); ctx.translate(px, py); const s = clamp(z / 50, 0.6, 1.6); ctx.scale(s, s);
      ctx.fillStyle = done ? '#2ee6a6' : open ? '#ffd23f' : '#ff3d6a'; ctx.strokeStyle = '#111'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, -2, 13, PI, 0); ctx.lineTo(9, 10); ctx.lineTo(-9, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(-5, -1, 3, 0, TAU); ctx.arc(5, -1, 3, 0, TAU); ctx.fill();
      ctx.restore();
      ctx.font = '11px Bungee, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff3dc'; ctx.fillText(done ? L.name + ' ✓' : L.name, px, py + 26 * clamp(z / 50, 0.6, 1.6));
    }
    for (const m of d.missions) { const [px, py] = this.toScreen(m.tx / SECTOR, m.ty / SECTOR); ctx.strokeStyle = '#3ec6ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(px, py, 9, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(px - 14, py); ctx.lineTo(px + 14, py); ctx.moveTo(px, py - 14); ctx.lineTo(px, py + 14); ctx.stroke(); }
    const o = G.objective; if (o && o.x !== null && o.x !== undefined) { const [px, py] = this.toScreen(o.x / SECTOR, o.y / SECTOR); ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#111'; ctx.lineWidth = 3; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, r = i % 2 ? 6 : 14; ctx.lineTo(px + Math.cos(a) * r, py + Math.sin(a) * r); } ctx.closePath(); ctx.stroke(); ctx.fill(); }
    if (G.waypoint) { const [px, py] = this.toScreen(G.waypoint.x / SECTOR, G.waypoint.y / SECTOR); ctx.fillStyle = '#3ec6ff'; ctx.beginPath(); ctx.arc(px, py - 12, 8, PI, 0); ctx.lineTo(px, py); ctx.closePath(); ctx.fill(); }
    if (this.sel) { const [px, py] = this.toScreen(this.sel.sx, this.sel.sy); ctx.strokeStyle = '#fff3dc'; ctx.lineWidth = 2; ctx.strokeRect(px - z / 2 + 2, py - z / 2 + 2, z - 4, z - 4); }
    const [ppx, ppy] = this.toScreen(P.x / SECTOR, P.y / SECTOR);
    ctx.save(); ctx.translate(ppx, ppy); ctx.rotate(P.ang); ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#111'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(-9, -9); ctx.lineTo(-4, 0); ctx.lineTo(-9, 9); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore();
  }
};
