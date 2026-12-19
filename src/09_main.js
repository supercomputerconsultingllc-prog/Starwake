// =====================================================================
//  BOOT & MAIN LOOP
// =====================================================================
function showErr(msg) { const e = $('err'); if (!e) return; e.textContent = 'Something glitched: ' + msg + ' — reload to keep playing.'; e.classList.remove('hide'); }
addEventListener('error', e => showErr(e.message || 'unknown error'));
addEventListener('unhandledrejection', e => showErr(String((e.reason && e.reason.message) || e.reason)));

const PF = { n: 0, work: 0, frame: 0, good: 0 };
let lastT = 0, errN = 0;
function perf(raw, work) {
  PF.n++; PF.work += work; PF.frame += raw;
  if (PF.n < 90) return;
  const w = PF.work / PF.n; Render.fps = PF.n / PF.frame; PF.n = 0; PF.work = 0; PF.frame = 0;
  if (Cfg.quality !== 'auto' || G.state !== 'play') return;
  if (w > 0.0135 && Q.dprScale > 0.55) { Q.dprScale = Math.max(0.55, Q.dprScale - 0.15); if (Q.dprScale < 0.8) Q.maxParticles = Math.min(Q.maxParticles, 300); resize(); PF.good = 0; }
  else if (w < 0.006 && Q.dprScale < 1) { if (++PF.good >= 5) { Q.dprScale = Math.min(1, Q.dprScale + 0.1); resize(); PF.good = 0; } }
  else PF.good = 0;
}
function loop(ts) {
  requestAnimationFrame(loop);
  const t0 = performance.now(), raw = Math.min(0.1, (ts - lastT) / 1000 || 0.016); lastT = ts;
  const dt = Math.min(raw, 0.05);
  try {
    Music.update();
    Input.poll();
    Music.consume(ev => Game.onTick(ev));
    const st = G.state;
    if (st === 'play') { Game.update(dt); Cam.update(dt); Render.frame(dt); Render.texts(); Render.hud(); UI.hud(); }
    else if (st === 'map') MapView.draw();
    else if (st === 'title' || st === 'gate') { G.time += dt; Render.title(dt); }
    else if (P) {
      G.pulse *= Math.exp(-9 * dt);
      if (Music.events.length === 0 && G.lastEv && G.lastEv.kick) G.pulse = Math.max(G.pulse, 0);
      if (st === 'dead') { FX.update(dt); G.shake = Math.max(0, G.shake - dt * 2); }
      Render.frame(dt); Render.texts();
      if (st === 'station' || st === 'intro') A.stepJobs(4, P.x, P.y);
    }
    Input.endFrame();
  } catch (err) { if (errN++ < 3) console.error(err); showErr(err.message); }
  perf(raw, (performance.now() - t0) / 1000);
}
function setProgress(p, label) { const b = $('ldBar'); if (b) b.style.transform = `scaleX(${clamp(p, 0, 1)})`; if (label) $('ldT').textContent = label; }
async function boot(hot) {
  hot = hot || {};
  if (hot.cfg) Object.assign(Cfg, hot.cfg);
  Q.spr = DEV.mobile ? 2 : (window.devicePixelRatio || 1) >= 1.5 ? 2.6 : 2.1;
  Q.planetMax = DEV.mobile ? 512 : 768;
  applyQuality(false);
  addEventListener('resize', resize);
  setProgress(0.02, 'Loading fonts…');
  try { await Promise.race([Promise.all(['20px Bungee', '20px Marker', '500 16px Chakra', '700 16px Chakra'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 2500))]); } catch (e) { /* fonts optional */ }
  AE.init();
  const local = Save.load();
  if (hot.save && hot.save.v === 1 && !hot.save.demo && (!local || (hot.save.t || 0) > (local.t || 0))) Store.set(Save.key, hot.save);
  const saved = Save.load();
  Save.d = Object.assign(Save.fresh(7), { demo: true });
  World.init(saved ? saved.seed : 7);
  await A.build(p => setProgress(0.05 + p * 0.5, 'Painting the galaxy…'));
  if (AE.ctx) await AE.build(p => setProgress(0.55 + p * 0.43, 'Pressing the vinyl…'));
  Music.hook = ev => Game.onSchedule(ev);
  Music.playlist = sid => (Save.d ? Save.d.tracks[sid] : [101, 102]);
  Music.onTrack = tr => UI.nowPlaying(tr);
  Input.init(); UI.init(); AE.setVol(Cfg.music, Cfg.sfx);
  setProgress(1, 'Ready when you are');
  $('ldGo').classList.remove('hide');
  G.state = 'gate';
  Music.play('boombap', 777, true);
  $('ldGo').addEventListener('click', () => {
    AE.unlock();
    Music.play('boombap', 777, true);
    UI.show('sTitle'); UI.titleState(); G.state = 'title';
  });
  setInterval(() => { try { Music.update(); } catch (e) { /* keep ticking */ } }, 30);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (G.state === 'play') UI.pause(); Save.write(); try { if (AE.ctx) AE.ctx.suspend(); } catch (e) { /* ignore */ } }
    else AE.resume();
  });
  addEventListener('pagehide', () => Save.write());
  try { const h = window.claude && window.claude.hot; if (h && h.snapshot) h.snapshot(() => ({ save: Save.d && !Save.d.demo ? Save.d : null, cfg: Cfg })); } catch (e) { /* no hot reload */ }
}
AE.unlock = function () {
  if (!this.ctx) return;
  try { this.ctx.resume(); const b = this.ctx.createBuffer(1, 1, 22050), s = this.ctx.createBufferSource(); s.buffer = b; s.connect(this.ctx.destination); s.start(0); } catch (e) { /* ignore */ }
};
requestAnimationFrame(loop);
{
  const h = window.claude && window.claude.hot;
  if (h && h.ready) h.ready(boot); else boot((h && h.data) || {});
}
