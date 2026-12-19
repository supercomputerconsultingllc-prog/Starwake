// =====================================================================
//  RENDERER, MAIN LOOP AND BOOT
// =====================================================================
function showErr(msg) { const e = $('err'); if (!e) return; e.textContent = 'Something glitched: ' + msg + ' — reload to keep playing.'; e.classList.remove('hide'); }
addEventListener('error', e => showErr(e.message || 'unknown error'));
addEventListener('unhandledrejection', e => showErr(String((e.reason && e.reason.message) || e.reason)));

const R3 = {
  W: 1, H: 1, dpr: 1, scale: 1, cap: 2, fps: 60, safe: { t: 0, r: 0, b: 0, l: 0 }, ck: null,
  init() {
    this.canvas = $('gl');
    const r = this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: !(DEV.mobile && DEV.dpr >= 2.5), powerPreference: 'high-performance', stencil: false });
    r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.08;
    r.autoClear = false; r.setClearColor(0x0e0a1c, 1);
    TX.aniso = Math.min(8, r.capabilities.getMaxAnisotropy());
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(72, 1, 0.35, 6500);
    this.ckScene = new THREE.Scene(); this.ckCam = new THREE.PerspectiveCamera(72, 1, 0.02, 10);
    this.ckScene.add(new THREE.HemisphereLight(lin('#c0c8ff'), lin('#3a2a3a'), 0.9));
    const kl = new THREE.DirectionalLight(lin('#fff0e0'), 1.6); kl.position.set(0.4, 1, 0.6); this.ckScene.add(kl);
    this.ckKey = kl;
    addEventListener('resize', () => this.resize());
    this.applyQuality(false);
  },
  applyQuality(user) {
    const q = Cfg.quality;
    this.cap = q === 'high' ? 2 : q === 'medium' ? 1.5 : q === 'low' ? 1 : (DEV.mobile ? 2 : 2);
    if (user || !this.started) this.scale = q === 'auto' && DEV.mobile ? 0.8 : 1;
    this.started = true;
    this.resize();
  },
  resize() {
    this.W = Math.max(1, innerWidth); this.H = Math.max(1, innerHeight);
    this.dpr = Math.max(0.5, Math.min(DEV.dpr, this.cap) * this.scale);
    this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(this.W, this.H, false);
    this.camera.aspect = this.W / this.H; this.camera.updateProjectionMatrix();
    HUD.resize && HUD.cv && HUD.resize();
    const cs = getComputedStyle($('safe'));
    this.safe = { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 };
  },
  compile() { try { this.renderer.compile(this.scene, this.camera); } catch (e) { /* compiles lazily */ } },
  render() {
    const r = this.renderer;
    r.clear();
    r.render(this.scene, this.camera);
    if (P && P.ckT > 0.35 && this.ck) {
      const c = this.ckCam; c.fov = this.camera.fov; c.aspect = this.camera.aspect; c.updateProjectionMatrix();
      this.ckScene.environment = this.scene.environment;
      r.clearDepth(); r.render(this.ckScene, c);
    }
  }
};

// adaptive resolution: keep the frame inside budget
const PF = { n: 0, work: 0, frame: 0, good: 0 };
function perf(raw, work) {
  PF.n++; PF.work += work; PF.frame += raw;
  if (PF.n < 60) return;
  const w = PF.work / PF.n, f = PF.frame / PF.n; R3.fps = 1 / f; PF.n = 0; PF.work = 0; PF.frame = 0;
  if (Cfg.quality !== 'auto' || G.state !== 'play') return;
  if ((f > 0.024 || w > 0.016) && R3.scale > 0.55) { R3.scale = Math.max(0.55, R3.scale - 0.1); R3.resize(); PF.good = 0; }
  else if (f < 0.0185 && w < 0.009 && R3.scale < 1) { if (++PF.good >= 4) { R3.scale = Math.min(1, R3.scale + 0.1); R3.resize(); PF.good = 0; } }
  else PF.good = 0;
}
let lastT = 0, errN = 0;
function frame(ts) {
  const t0 = performance.now(), raw = Math.min(0.1, (ts - lastT) / 1000 || 0.016); lastT = ts;
  const dt = Math.min(raw, 0.05);
  try {
    Music.update();
    Input.poll();
    Music.consume(ev => Game.onTick(ev));
    const st = G.state;
    if (st === 'play') {
      Game.update(dt); Cam.update(dt); World.update(dt, R3.camera); Screens.update(); Comm.update(dt);
      R3.render(); HUD.draw(); UI.hud();
    } else if (st === 'pause' || st === 'dead' || st === 'clear') {
      if (st !== 'pause') { FX.update(dt, R3.camera); Shots.update(dt); EShots.update(dt); if (st === 'clear' && P) { P.s += P.spd * dt; Player.rail && G.mode === 'rail' && Player.rail(dt); Cam.update(dt); P.obj.position.copy(P.pos); P.obj.quaternion.copy(P.quat); } }
      G.pulse *= Math.exp(-dt * 9);
      if (P) World.update(dt, R3.camera);
      R3.render(); HUD.draw();
    } else if (Showroom.scene) {
      G.pulse *= Math.exp(-dt * 9);
      R3.renderer.clear(); Showroom.render(dt);
    }
    Input.endFrame();
  } catch (err) { if (errN++ < 3) console.error(err); showErr(err.message); }
  perf(raw, (performance.now() - t0) / 1000);
}
function loop(ts) { requestAnimationFrame(loop); frame(ts); }
// advance the simulation without drawing (used by automated playtests)
function fastForward(sec, step) {
  step = step || 1 / 60; const n = Math.round(sec / step);
  for (let i = 0; i < n; i++) {
    Music.update(); Input.poll(); Music.consume(ev => Game.onTick(ev));
    if (G.state === 'play') { Game.update(step); Cam.update(step); World.update(step, R3.camera); Comm.update(step); }
    Input.endFrame();
  }
}
function setProgress(p, label) { const b = $('ldBar'); if (b) b.style.transform = `scaleX(${clamp(p, 0, 1)})`; if (label) $('ldT').textContent = label; }
const tick = () => new Promise(r => setTimeout(r, 0));
async function boot(hot) {
  hot = hot || {};
  if (typeof THREE === 'undefined') { setProgress(0, 'The 3D engine could not load. Check your connection and reload.'); showErr('three.js did not load'); return; }
  if (hot.cfg) Object.assign(Cfg, hot.cfg);
  setProgress(0.03, 'Loading fonts…');
  try { await Promise.race([Promise.all(['20px Bungee', '20px Marker', '500 16px Chakra', '700 16px Chakra'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 2500))]); } catch (e) { /* fonts optional */ }
  R3.init();
  setProgress(0.08, 'Painting the hangar…'); await tick();
  TX.init(); Screens.init(); initMaterials();
  FX.init(R3.scene); Shots.init(R3.scene); EShots.init(R3.scene); HUD.init(); HUD.resize();
  const local = Save.load();
  if (hot.save && hot.save.v === 1 && (!local || (hot.save.t || 0) > (local.t || 0))) Store.set(Save.key, hot.save);
  Save.d = Save.load() || Object.assign(Save.fresh(), { demo: true });
  setProgress(0.15, 'Building the fleet…'); await tick();
  for (const id of ['mite', 'drone', 'raider', 'sentinel', 'gunship', 'turret', 'mine', 'jammer', 'ring', 'tape', 'bombpk', 'wrench', 'bomb', 'car']) Models.get(id);
  setProgress(0.25, 'Baking the sky…'); await tick();
  Showroom.init();
  AE.init();
  if (AE.ctx) await AE.build(p => setProgress(0.3 + p * 0.66, 'Pressing the vinyl…'));
  Music.hook = ev => Game.onSchedule(ev);
  Music.playlist = sid => SEEDS[sid] || [101, 102];
  Music.onTrack = tr => { Screens.lcdText = `${tr.sty.name} · "${tr.name}" · ${tr.artist}`; };
  Input.init(); UI.init(); AE.setVol(Cfg.music, Cfg.sfx);
  setProgress(1, 'Ready when you are');
  $('ldGo').classList.remove('hide');
  G.state = 'gate';
  Music.play('boombap', 777, true);
  $('ldGo').addEventListener('click', () => {
    AE.unlock(); Music.play('boombap', 777, true);
    UI.show('sTitle'); G.state = 'menu';
  });
  setInterval(() => { try { Music.update(); } catch (e) { /* keep ticking */ } }, 30);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (G.state === 'play') UI.pause(); Save.write(); try { if (AE.ctx) AE.ctx.suspend(); } catch (e) { /* ignore */ } }
    else AE.resume();
  });
  addEventListener('pagehide', () => Save.write());
  try { const h = window.claude && window.claude.hot; if (h && h.snapshot) h.snapshot(() => ({ save: Save.d && !Save.d.demo ? Save.d : null, cfg: Cfg })); } catch (e) { /* no hot reload */ }
  requestAnimationFrame(loop);
}
AE.unlock = function () {
  if (!this.ctx) return;
  try { this.ctx.resume(); const b = this.ctx.createBuffer(1, 1, 22050), s = this.ctx.createBufferSource(); s.buffer = b; s.connect(this.ctx.destination); s.start(0); } catch (e) { /* ignore */ }
};
{
  const h = window.claude && window.claude.hot;
  if (h && h.ready) h.ready(boot); else boot((h && h.data) || {});
}
