// =====================================================================
//  INPUT — keyboard + mouse, twin-stick touch, gamepad
// =====================================================================
const Input = {
  keys: {}, mx: 0, my: 0, aimAng: 0, aimMode: 'none', fireHeld: false, dashPressed: false, boostHeld: false, actPressed: false, touchBoost: false,
  mouse: { x: 0, y: 0, down: false }, L: { id: null, ox: 0, oy: 0, dx: 0, dy: 0 }, R: { id: null, ox: 0, oy: 0, dx: 0, dy: 0 }, pad: { prev: [], fire: false, boost: false, ax: 0, ay: 0 },
  dev: DEV.touch ? 'touch' : 'mouse',
  init() {
    document.body.classList.toggle('touch', this.dev === 'touch');
    addEventListener('keydown', e => this.key(e, true));
    addEventListener('keyup', e => this.key(e, false));
    addEventListener('blur', () => { this.keys = {}; this.mouse.down = false; this.releaseSticks(); });
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { this.mouse.x = e.clientX; this.mouse.y = e.clientY; if (this.dev !== 'mouse') this.useMouse(); } }, { passive: true });
    addEventListener('pointerup', e => { if (e.pointerType === 'mouse' && e.button === 0) this.mouse.down = false; });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointerdown', e => {
      if (G.state === 'map') { MapView.down(e); return; }
      if (e.pointerType === 'mouse') { this.useMouse(); this.mouse.x = e.clientX; this.mouse.y = e.clientY; if (e.button === 0) this.mouse.down = true; if (e.button === 2) this.dashPressed = true; return; }
      e.preventDefault(); this.useTouch();
      const s = e.clientX < W * 0.45 ? this.L : this.R;
      if (s.id !== null) return;
      s.id = e.pointerId; s.ox = e.clientX; s.oy = e.clientY; s.dx = s.dy = 0;
      try { cv.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ }
    });
    cv.addEventListener('pointermove', e => {
      if (G.state === 'map') { MapView.move(e); return; }
      for (const s of [this.L, this.R]) if (s.id === e.pointerId) {
        let dx = (e.clientX - s.ox) / 58, dy = (e.clientY - s.oy) / 58; const m = Math.hypot(dx, dy);
        if (m > 1) { s.ox += (dx / m) * (m - 1) * 58; s.oy += (dy / m) * (m - 1) * 58; dx /= m; dy /= m; }
        s.dx = dx; s.dy = dy;
      }
    });
    const up = e => { if (G.state === 'map') { MapView.up(e); return; } for (const s of [this.L, this.R]) if (s.id === e.pointerId) { s.id = null; s.dx = s.dy = 0; } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { if (G.state === 'map') { e.preventDefault(); MapView.zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1.15 : 1 / 1.15); } }, { passive: false });
    document.addEventListener('touchmove', e => { if (e.target === cv) e.preventDefault(); }, { passive: false });
    // touch buttons
    const hold = (id, down, upf) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.useTouchIf(e); down(); b.classList.add('on'); }); const u = () => { b.classList.remove('on'); if (upf) upf(); }; b.addEventListener('pointerup', u); b.addEventListener('pointercancel', u); b.addEventListener('pointerleave', u); };
    hold('bBoost', () => { this.dashPressed = true; this.touchBoost = true; }, () => { this.touchBoost = false; });
    hold('bDrop', () => Game.triggerDrop());
    hold('bAct', () => { this.actPressed = true; });
    for (const [id, fn] of [['bMap', () => UI.toggleMap()], ['bRadio', () => Game.radio()], ['bPause', () => UI.pause()]]) $(id).addEventListener('click', e => { e.stopPropagation(); AE.resume(); fn(); });
  },
  useTouchIf(e) { if (e.pointerType !== 'mouse') this.useTouch(); },
  useMouse() { this.dev = 'mouse'; document.body.classList.remove('touch'); },
  useTouch() { if (this.dev !== 'touch') { this.dev = 'touch'; document.body.classList.add('touch'); } },
  releaseSticks() { for (const s of [this.L, this.R]) { s.id = null; s.dx = s.dy = 0; } this.touchBoost = false; this.mouse.down = false; },
  key(e, down) {
    const c = e.code;
    if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(c) && !(e.target && e.target.tagName === 'INPUT')) e.preventDefault();
    if (down && this.dev !== 'mouse' && !e.repeat && !this.pad.active) this.useMouse();
    const was = this.keys[c]; this.keys[c] = down;
    if (!down || was) return;
    AE.resume();
    const st = G.state;
    if (st === 'play') {
      if (c === 'Space' || c === 'ShiftLeft' || c === 'ShiftRight') this.dashPressed = true;
      else if (c === 'KeyE' || c === 'Enter') this.actPressed = true;
      else if (c === 'KeyQ') Game.triggerDrop();
      else if (c === 'KeyM' || c === 'Tab') UI.toggleMap();
      else if (c === 'KeyR') Game.radio();
      else if (c === 'KeyN') Music.next();
      else if (c === 'KeyF') { Cfg.auto = !Cfg.auto; saveCfg(); UI.toast('Auto-fire ' + (Cfg.auto ? 'on' : 'off'), 'blue'); }
      else if (c === 'Escape' || c === 'KeyP') UI.pause();
    } else if (st === 'map') { if (c === 'KeyM' || c === 'Tab' || c === 'Escape') UI.toggleMap(); }
    else if (st === 'levelup') { const n = { Digit1: 0, Digit2: 1, Digit3: 2 }[c]; if (n !== undefined) UI.choosePerk(n); }
    else if (st === 'pause') { if (c === 'Escape' || c === 'KeyP') UI.resume(); }
    else if (st === 'station') { if (c === 'Escape') Game.launch(), UI.closeStation(); }
    else if (st === 'dead') { if (c === 'Enter' || c === 'Space') UI.respawn(); }
    else if (UI.cur === 'sSettings' || UI.cur === 'sHelp') { if (c === 'Escape') UI.back(); }
  },
  poll() {
    let mx = 0, my = 0; const k = this.keys;
    if (k.KeyA || k.ArrowLeft) mx -= 1; if (k.KeyD || k.ArrowRight) mx += 1; if (k.KeyW || k.ArrowUp) my -= 1; if (k.KeyS || k.ArrowDown) my += 1;
    if (this.L.id !== null) { const m = Math.hypot(this.L.dx, this.L.dy); if (m > 0.12) { mx = this.L.dx; my = this.L.dy; } }
    // gamepad
    const pads = navigator.getGamepads ? navigator.getGamepads() : [], gp = pads && Array.from(pads).find(p => p && p.connected);
    const pd = this.pad; pd.active = !!gp; pd.fire = false; pd.boost = false; pd.ax = pd.ay = 0;
    if (gp) {
      const dz = v => (Math.abs(v) < 0.18 ? 0 : v);
      const lx = dz(gp.axes[0] || 0), ly = dz(gp.axes[1] || 0), rx = dz(gp.axes[2] || 0), ry = dz(gp.axes[3] || 0);
      if (lx || ly) { mx = lx; my = ly; }
      const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed), was = i => !!pd.prev[i];
      if (Math.hypot(rx, ry) > 0.35) { pd.ax = rx; pd.ay = ry; pd.fire = true; }
      if (b(7)) pd.fire = true; pd.boost = b(5);
      const edge = i => b(i) && !was(i);
      if (edge(0) || edge(4)) { if (G.state === 'play') this.dashPressed = true; else UI.padConfirm(); }
      if (edge(1)) { if (G.state === 'play') this.actPressed = true; else UI.padBack(); }
      if (edge(3)) Game.triggerDrop();
      if (edge(2) && G.state === 'play') Game.radio();
      if (edge(9)) { if (G.state === 'play') UI.pause(); else if (G.state === 'pause') UI.resume(); }
      if (edge(8)) UI.toggleMap();
      if (G.state === 'levelup') { if (edge(14)) UI.choosePerk(0); if (edge(12)) UI.choosePerk(1); if (edge(15)) UI.choosePerk(2); }
      pd.prev = gp.buttons.map(x => x.pressed);
      if (lx || ly || rx || ry || gp.buttons.some(x => x.pressed)) { if (this.dev === 'touch') this.useMouse(); this.dev = 'pad'; }
    }
    this.mx = mx; this.my = my;
    this.boostHeld = !!(k.ShiftLeft || k.ShiftRight || this.touchBoost || pd.boost);
    const rAct = this.R.id !== null && Math.hypot(this.R.dx, this.R.dy) > 0.3;
    this.fireHeld = this.mouse.down || rAct || pd.fire;
    if (rAct) { this.aimMode = 'stick'; this.aimAng = Math.atan2(this.R.dy, this.R.dx); }
    else if (pd.ax || pd.ay) { this.aimMode = 'stick'; this.aimAng = Math.atan2(pd.ay, pd.ax); }
    else if (this.dev === 'mouse' && P) { this.aimMode = 'mouse'; const [sx, sy] = w2s(P.x, P.y); this.aimAng = Math.atan2(this.mouse.y - sy, this.mouse.x - sx); }
    else this.aimMode = 'none';
  },
  endFrame() { this.dashPressed = false; this.actPressed = false; }
};

// =====================================================================
//  UI — sticker-style screens, HUD, station hub, galaxy map controls
// =====================================================================
const HINTS = {
  move: ['Move with WASD or the arrow keys', 'Drag on the left side to fly'],
  fire: ['Aim with the mouse — your guns fire on the beat. Click to fire at will, F toggles auto-fire', 'Auto-fire locks on. Drag on the right side to aim yourself'],
  dash: ['Space dashes. Dash ON the beat for a PERFECT blast', 'Tap BOOST to dash. On the beat = PERFECT blast'],
  pylon: ['That red tower is a Mute pylon. Destroy it to free the system', 'That red tower is a Mute pylon. Destroy it to free the system'],
  dock: ['Press E to dock — upgrades, jobs, new ships and music', 'Tap DOCK to enter the station'],
  cruise: ['Hold Shift while moving to cruise between sectors', 'Hold BOOST while moving to cruise fast'],
  drop: ['Hype is full! Press Q to drop the beat', 'Hype is full! Tap DROP'],
  map: ['Press M to open the galaxy map', 'Tap the map button to plan your route']
};
const UI = {
  cur: null, stack: [], h: {}, last: {}, tab: 'jobs', station: null, sector: null, perks: [], bannerT: 0, bannerEnd: 0,
  init() {
    for (const el of document.querySelectorAll('[data-ic]')) el.insertAdjacentHTML('afterbegin', icon(el.dataset.ic));
    const on = (id, fn) => $(id).addEventListener('click', e => { AE.resume(); Sfx.ui(); fn(e); });
    on('tPlay', () => { const d = Save.load(); if (d) this.go(() => Game.continueGame(d)); else this.go(() => Game.newGame()); });
    on('tNew', () => { if (Save.load()) this.confirm('Start a new game?', 'Your current galaxy, upgrades and progress will be replaced.', () => this.go(() => Game.newGame())); else this.go(() => Game.newGame()); });
    on('tSet', () => this.settings()); on('tHelp', () => this.help());
    on('iGo', () => { Save.d.intro = true; this.show(null); G.state = 'play'; Save.write(); });
    on('pResume', () => this.resume()); on('pSet', () => this.settings()); on('pHelp', () => this.help());
    on('pQuit', () => { Save.write(); this.toTitle(); });
    on('pRadio', () => { Game.radio(); this.pauseInfo(); }); on('pNext', () => { Music.next(); setTimeout(() => this.pauseInfo(), 50); });
    on('dRespawn', () => this.respawn());
    const fsOK = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
    if (fsOK) $('pFull').classList.remove('hide');
    on('pFull', () => { try { const d = document, el = d.documentElement; if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d); else { const r = (el.requestFullscreen || el.webkitRequestFullscreen).call(el); if (r && r.catch) r.catch(() => this.toast('Fullscreen is not available here', 'red')); } } catch (e) { this.toast('Fullscreen is not available here', 'red'); } });
    on('stLaunch', () => { this.closeStation(); Game.launch(); }); on('stLaunch2', () => { this.closeStation(); Game.launch(); });
    on('mClose', () => this.toggleMap()); on('mMe', () => { MapView.cx = P.x / SECTOR; MapView.cy = P.y / SECTOR; });
    on('mZin', () => MapView.zoomAt(W / 2, H / 2, 1.3)); on('mZout', () => MapView.zoomAt(W / 2, H / 2, 1 / 1.3));
    on('cfBack', () => this.back()); on('hBack', () => this.back());
    on('cfReset', () => this.confirm('Reset all progress?', 'This wipes your saved galaxy. Settings stay.', () => { Store.del(Save.key); Save.d = Object.assign(Save.fresh(7), { demo: true }); this.toTitle(); this.toast('Progress reset', 'red'); }));
    on('cfmNo', () => this.back());
    $('cfmYes').addEventListener('click', () => { const f = this.cfmFn; this.back(); if (f) f(); });
    on('eGo', () => { this.show(null); G.state = 'play'; this.showHud(true); });
    $('stTabs').addEventListener('click', e => { const b = e.target.closest('button[data-tab]'); if (b) { Sfx.ui(); this.stationTab(b.dataset.tab); } });
    $('stBody').addEventListener('click', e => { const b = e.target.closest('button[data-a]'); if (b && !b.disabled) { AE.resume(); this.stationAction(b.dataset.a, b.dataset.v); } });
    $('perks').addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) this.choosePerk(+b.dataset.i); });
    $('mCard').addEventListener('click', e => { const b = e.target.closest('button[data-a]'); if (!b) return; Sfx.ui(); if (b.dataset.a === 'wp') { const s = MapView.sel; G.waypoint = { x: s.cx, y: s.cy }; this.toast('Waypoint set', 'blue'); this.toggleMap(); } else if (b.dataset.a === 'go') { const k = b.dataset.v; this.toggleMap(); Game.travel(k); } });
    // settings controls
    const mus = $('cfMusic'), sfx = $('cfSfx');
    mus.value = Cfg.music; sfx.value = Cfg.sfx;
    mus.addEventListener('input', () => { Cfg.music = +mus.value; AE.setVol(Cfg.music, Cfg.sfx); saveCfg(); });
    sfx.addEventListener('input', () => { Cfg.sfx = +sfx.value; AE.setVol(Cfg.music, Cfg.sfx); saveCfg(); Sfx.play('coin', 0.3, 1, 0, 0.15); });
    const seg = (id, key, vals, after) => { const el = $(id); const paint = () => el.querySelectorAll('button').forEach(b => b.classList.toggle('on', String(Cfg[key]) === b.dataset.v)); el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; Cfg[key] = vals(b.dataset.v); saveCfg(); paint(); if (after) after(); Sfx.ui(); }); paint(); };
    seg('cfQuality', 'quality', v => v, () => applyQuality(true));
    seg('cfShake', 'shake', v => +v);
    const tog = (id, key) => { const el = $(id); el.checked = !!Cfg[key]; el.addEventListener('change', () => { Cfg[key] = el.checked; saveCfg(); }); };
    tog('cfAuto', 'auto'); tog('cfFps', 'fps');
    // hud refs
    for (const id of ['hLvl', 'hHull', 'hHullT', 'hSh', 'hShT', 'hXp', 'hHype', 'hHypeT', 'hCombo', 'hBars', 'hZone', 'objT', 'objS', 'npT', 'bAct', 'bDrop', 'hint', 'hHypeBox', 'banner', 'banT', 'banS', 'toasts']) this.h[id] = $(id);
    $('tCtl').textContent = DEV.touch ? 'Twin-stick touch controls · gamepad ready' : 'WASD to fly · mouse to aim · Space to dash · gamepad ready';
  },
  go(fn) { this.show(null); fn(); },
  show(id, keepStack) {
    for (const el of document.querySelectorAll('.scr')) el.classList.add('hide');
    if (id) { $(id).classList.remove('hide'); const f = $(id).querySelector('.btn'); if (f && Input.dev !== 'touch') setTimeout(() => { try { f.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }, 30); }
    if (!keepStack && this.cur && id && this.cur !== id) this.stack.push(this.cur);
    this.cur = id;
  },
  back() { const p = this.stack.pop() || (G.state === 'title' ? 'sTitle' : null); this.show(p, true); if (!p && G.state === 'play') this.showHud(true); },
  toTitle() { this.stack = []; this.showHud(false); G.state = 'title'; World.init(Save.d ? Save.d.seed : 7); P = null; Object.assign(G, { enemies: [], rocks: [], pb: [], eb: [], pickups: [], fx: [], texts: [], rings: [], beams: [], portals: [], boss: null }); Music.setMute(false); Music.muffle(false); this.show('sTitle'); this.titleState(); },
  titleState() { const d = Save.load(); $('tPlay').lastChild.textContent = d ? ' Continue' : ' Play'; $('tNew').classList.toggle('hide', !d); },
  showHud(on) { $('hud').classList.toggle('hide', !on); if (on) { this.last = {}; } },
  confirm(t, p, fn) { $('cfmT').textContent = t; $('cfmP').textContent = p; this.cfmFn = fn; this.show('sConfirm'); },
  settings() { this.show('sSettings'); }, help() { this.show('sHelp'); },
  toast(text, kind) {
    const el = document.createElement('div'); el.className = 'toast ' + (kind || ''); el.textContent = text;
    const box = this.h.toasts || $('toasts'); box.appendChild(el);
    while (box.children.length > 4) box.firstChild.remove();
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, 3800);
  },
  banner(t, s, col) {
    const b = this.h.banner; this.h.banT.textContent = t; this.h.banS.textContent = s || ''; b.style.setProperty('--bc', col || '#ffd23f');
    b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
    clearTimeout(this.bannerT); this.bannerT = setTimeout(() => b.classList.remove('show'), 2800); this.bannerEnd = performance.now() + 2600;
  },
  hint(id) { const h = this.h.hint, t = HINTS[id]; if (!t) return; h.textContent = t[Input.dev === 'touch' ? 1 : 0]; h.classList.remove('hide'); h.dataset.id = id; clearTimeout(this.hintT); this.hintT = setTimeout(() => h.classList.add('hide'), 9000); },
  hintDone(id) { const h = this.h.hint; if (h && h.dataset.id === id) h.classList.add('hide'); },
  nowPlaying(tr) {
    const txt = `${tr.sty.name} — "${tr.name}" by ${tr.artist}`;
    if (this.h.npT) { this.h.npT.textContent = txt; this.h.npT.parentElement.style.setProperty('--nc', tr.sty.col); }
    if (G.state === 'play' || G.state === 'station') this.toast('Now playing · ' + txt, 'np');
    if (G.state === 'station' && this.tab === 'radio') this.stationTab('radio');
  },
  hud() {
    if (!P) return;
    const h = this.h, L = this.last, d = Save.d, st = P.st;
    const set = (k, v, fn) => { if (L[k] !== v) { L[k] = v; fn(v); } };
    set('lvl', d.lvl, v => h.hLvl.textContent = v);
    set('hull', Math.round(P.hp), v => { h.hHull.style.transform = `scaleX(${clamp(P.hp / st.maxHp, 0, 1)})`; h.hHullT.textContent = v + ' / ' + Math.round(st.maxHp); });
    set('sh', Math.round(P.sh), v => { h.hSh.style.transform = `scaleX(${clamp(P.sh / Math.max(1, st.maxSh), 0, 1)})`; h.hShT.textContent = v; });
    set('xp', Math.round(d.xp / xpNeed(d.lvl) * 200), v => h.hXp.style.transform = `scaleX(${v / 200})`);
    set('hype', Math.round(G.hype), v => h.hHype.style.transform = `scaleX(${v / 100})`);
    const hs = G.drop.on ? 'THE DROP' : G.drop.pending ? 'WAIT FOR IT' : G.hype >= 100 ? (Input.dev === 'touch' ? 'TAP DROP' : 'PRESS Q · DROP') : 'HYPE';
    set('hypeT', hs, v => { h.hHypeT.textContent = v; h.hHypeBox.classList.toggle('full', G.hype >= 100 && !G.drop.on); });
    set('combo', G.combo, v => h.hCombo.textContent = v >= 3 ? `${v} combo · x${this.mul()}` : '');
    set('bars', Math.floor(d.bars), v => h.hBars.textContent = fmt(v));
    set('zone', G.zone * 100 + G.danger, () => h.hZone.textContent = ZONES[G.zone].name + ' · Danger ' + G.danger);
    const o = G.objective; if (o) { set('objT', o.text, v => h.objT.textContent = v); set('objS', o.sub, v => h.objS.textContent = v); }
    const near = G.near && G.near.kind === 'dock' ? 'DOCK' : '';
    set('act', near, v => { h.bAct.classList.toggle('hide', !v); h.bAct.lastChild.textContent = ' ' + v; });
    set('drop', G.hype >= 100 && !G.drop.on ? 1 : 0, v => h.bDrop.classList.toggle('ready', !!v));
  },
  mul() { return Game.comboMul().toFixed(2).replace(/\.?0+$/, ''); },
  // ---------------- screens
  showIntro() { this.show('sIntro'); G.state = 'intro'; },
  pause() { if (G.state !== 'play') return; G.state = 'pause'; Input.releaseSticks(); Music.muffle(true); this.pauseInfo(); this.stack = []; this.show('sPause'); },
  pauseInfo() {
    const tr = Music.tr; if (tr) $('pNp').innerHTML = `<small>${esc(tr.sty.name)}</small><b>${esc(tr.name)}</b><span>${esc(tr.artist)} · ${tr.bpm} bpm</span>`;
    const s = Save.d.stats, t = Math.floor(s.play / 60);
    $('pStats').innerHTML = [['Kills', fmt(s.kills)], ['Perfect dashes', fmt(s.perfects)], ['Systems freed', s.liberated], ['Best combo', s.maxCombo], ['Jobs done', s.jobs], ['Play time', t >= 60 ? Math.floor(t / 60) + 'h ' + (t % 60) + 'm' : t + 'm']].map(([a, b]) => `<div><b>${b}</b><span>${a}</span></div>`).join('');
  },
  resume() { this.show(null); this.stack = []; G.state = 'play'; Music.muffle(false); this.showHud(true); },
  showDead() {
    Input.releaseSticks();
    $('deadT').textContent = `You lost ${fmt(G.lostBars || 0)} bars. Respawning at your last station.`;
    this.show('sDead');
  },
  respawn() { this.show(null); Game.respawn(); },
  showEnding() {
    G.state = 'ending'; const s = Save.d.stats;
    $('endStats').innerHTML = [['Systems liberated', s.liberated], ['Enemies silenced', fmt(s.kills)], ['Perfect dashes', fmt(s.perfects)], ['Beat drops', s.drops]].map(([a, b]) => `<div><b>${b}</b><span>${a}</span></div>`).join('');
    this.show('sEnding');
  },
  toggleMap() {
    if (G.state === 'map') { G.state = 'play'; $('sMap').classList.add('hide'); this.showHud(true); Music.muffle(false); return; }
    if (G.state !== 'play') return;
    G.state = 'map'; Input.releaseSticks(); MapView.open(); $('sMap').classList.remove('hide'); $('mCard').classList.add('hide'); this.showHud(false); Game.tut('map');
  },
  mapCard(s) {
    const c = $('mCard'); if (!s) { c.classList.add('hide'); return; }
    const d = Save.d, vis = d.visited[s.key], L = World.lairAt(s.sx, s.sy);
    let html = `<b>${vis || L ? esc(s.name || 'Unknown') : 'Uncharted sector'}</b><span>${ZONES[s.zone].name} · Danger ${s.danger}</span>`;
    if (vis) {
      const bits = [];
      if (s.type === 'system') bits.push(d.liberated[s.key] ? 'Liberated' : 'Silenced — Mute pylon active');
      if (s.station) bits.push((d.liberated[s.key] ? 'Station open: ' : 'Station closed: ') + s.station.name);
      if (s.planets.length) bits.push(s.planets.length + ' planets');
      if (s.type === 'blackhole') bits.push('Black hole — strong gravity, rare loot');
      if (s.type === 'wormhole') bits.push('Wormhole — leads to sector ' + s.worm.tx + ', ' + s.worm.ty);
      if (s.type === 'outpost') bits.push('Bootlegger outpost — turrets and loot');
      if (s.type === 'nebula') bits.push('Nebula — hidden crates');
      if (s.type === 'asteroids') bits.push('Asteroid field — gold ore inside');
      if (s.type === 'derelict') bits.push('Wreckage — salvage crates');
      html += `<p>${bits.map(esc).join('<br>')}</p>`;
    }
    if (L) html += `<p>${d.bosses[L.boss] ? 'Defeated' : Game.lairOpen(L) ? 'Barrier is down — the fight is on' : L.zone < 4 ? `Barrier: liberate 3 systems in ${ZONES[L.zone].name} (${Game.libCount(L.zone)}/3)` : `Barrier: 3 master tapes needed (${d.masters}/3)`}</p>`;
    html += `<div class="row"><button class="btn sm blue" data-a="wp">Set waypoint</button>`;
    if (s.station && d.liberated[s.key] && d.stations[s.key] && !G.boss) html += `<button class="btn sm" data-a="go" data-v="${s.key}">Fast travel</button>`;
    c.innerHTML = html + '</div>'; c.classList.remove('hide');
  },
  showLevelUp() {
    const d = Save.d, pool = PERKS.filter(p => (d.perks[p.id] || 0) < p.max), out = [];
    while (out.length < 3 && pool.length) {
      let t = 0; for (const p of pool) t += RAR[p.rar].w; let r = Math.random() * t, idx = 0;
      for (let i = 0; i < pool.length; i++) { r -= RAR[pool[i].rar].w; if (r <= 0) { idx = i; break; } }
      out.push(pool.splice(idx, 1)[0]);
    }
    while (out.length < 3) out.push({ id: 'cash', name: 'Bag of bars', desc: `+${150 * d.lvl} bars`, icon: 'gold', rar: 0, max: 99 });
    this.perks = out; G.state = 'levelup'; Input.releaseSticks();
    $('lvN').textContent = d.lvl;
    $('perks').innerHTML = out.map((p, i) => `<button class="perk r${p.rar}" data-i="${i}"><i>${icon(p.icon)}</i><small>${RAR[p.rar].name}${d.perks[p.id] ? ' · owned ' + d.perks[p.id] : ''}</small><b>${esc(p.name)}</b><span>${esc(p.desc)}</span><kbd>${i + 1}</kbd></button>`).join('');
    this.show('sLevel'); Sfx.horn(0, 0.25);
  },
  choosePerk(i) {
    if (G.state !== 'levelup') return; const p = this.perks[i]; if (!p) return;
    if (p.id === 'cash') Save.d.bars += 150 * Save.d.lvl; else Game.pickPerk(p);
    Sfx.scratch(0, 2, 0.35); this.show(null); G.state = 'play'; this.showHud(true);
    FX.text(P.x, P.y - 60, p.name.toUpperCase(), '#2ee6a6', 22);
  },
  padConfirm() { const el = document.activeElement; if (el && el.tagName === 'BUTTON') el.click(); },
  padBack() { if (G.state === 'station') { this.closeStation(); Game.launch(); } else if (this.cur === 'sSettings' || this.cur === 'sHelp') this.back(); else if (G.state === 'pause') this.resume(); },
  // ---------------- station hub
  openStation(st, s) {
    this.station = st; this.sector = s; Input.releaseSticks(); this.showHud(false);
    $('stName').textContent = st.name; $('stSys').textContent = `${s.name} · ${ZONES[s.zone].name} · Danger ${s.danger}`;
    this.show('sStation'); this.stationTab(this.tab || 'jobs');
  },
  closeStation() { this.show(null); this.stack = []; },
  stationTab(tab) {
    this.tab = tab; const d = Save.d, s = this.sector, body = $('stBody');
    document.querySelectorAll('#stTabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    $('stBars').textContent = fmt(d.bars);
    const card = (ic, title, desc, meta, btns, extra) => `<div class="card ${extra || ''}"><div class="ci">${ic}</div><div class="ct"><b>${title}</b><span>${desc}</span>${meta ? `<em>${meta}</em>` : ''}</div><div class="cb">${btns}</div></div>`;
    const btn = (label, a, v, cls, dis) => `<button class="btn sm ${cls || ''}" data-a="${a}" data-v="${v}" ${dis ? 'disabled' : ''}>${label}</button>`;
    const pips = (n, max) => `<span class="pips">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'f' : ''}"></i>`).join('')}</span>`;
    let html = '';
    if (tab === 'jobs') {
      if (d.missions.length) { html += '<h4>Active jobs</h4>'; d.missions.forEach((m, i) => { html += card(icon('target'), esc(m.title), esc(m.desc), esc(m.prog || ''), btn(d.track === i ? 'Tracking' : 'Track', 'track', i, d.track === i ? 'mint' : 'alt') + btn('Drop', 'abandon', i, 'alt')); }); }
      const offers = (G.offers[s.key] || { list: [] }).list;
      html += `<h4>Job board <small>${d.missions.length}/3 active</small></h4>`;
      offers.forEach((o, i) => { const taken = d.missions.some(m => m.title === o.title); html += card(icon({ liberate: 'skull', bounty: 'target', tape: 'tape', delivery: 'vinyl', scan: 'eye', defend: 'shield' }[o.type]), esc(o.title), esc(o.desc), `+${fmt(o.bars)} bars · +${fmt(o.xp)} xp · Danger ${o.dg}`, btn(taken ? 'Taken' : 'Accept', 'accept', i, '', taken || d.missions.length >= 3)); });
      const mo = Game.mainObjective(); html += `<div class="note">${icon('star')} Main goal: <b>${esc(mo.text)}</b> — ${esc(mo.sub || '')}</div>`;
    } else if (tab === 'garage') {
      html += '<div class="note">' + icon('wrench') + ' Repairs are free while docked.</div>';
      for (const [id, u] of Object.entries(UPGRADES)) { const lv = d.up[id], cost = Math.round(u.base * Math.pow(1.6, lv)), max = lv >= u.max; html += card(icon(u.icon), u.name, u.desc, pips(lv, u.max), btn(max ? 'Maxed' : `Upgrade · ${fmt(cost)}`, 'up', id, '', max || d.bars < cost)); }
    } else if (tab === 'armory') {
      for (const slot of ['p', 's']) {
        html += `<h4>${slot === 'p' ? 'Main weapon' : 'Support weapon'}</h4>`;
        for (const [id, w] of Object.entries(WEAPONS)) {
          if (w.slot !== slot) continue;
          const lv = d.wlv[id] || 0, eq = (slot === 'p' ? d.prim : d.sec) === id, upc = Math.round((w.cost || 500) * 0.55 * Math.pow(1.7, lv - 1) + 150);
          let b = '';
          if (!lv) b = btn(`Buy · ${fmt(w.cost)}`, 'wbuy', id, '', d.bars < w.cost);
          else { b = eq ? btn('Equipped', 'weq', id, 'mint', true) : btn('Equip', 'weq', id, 'alt'); b += lv >= 5 ? btn('Max', 'wup', id, '', true) : btn(`Lv ${lv + 1} · ${fmt(upc)}`, 'wup', id, '', d.bars < upc); }
          html += card(icon(w.icon), w.name, w.desc, lv ? pips(lv, 5) : 'Not owned', b, eq ? 'eq' : '');
        }
      }
    } else if (tab === 'hangar') {
      for (const [id, sh] of Object.entries(SHIPS)) {
        const own = d.ships.includes(id), cur = d.ship === id;
        const stat = `Hull ${sh.hp} · Speed ${sh.speed} · Damage ×${sh.dmg}`;
        html += card(`<canvas class="prev" data-ship="${id}" width="140" height="140"></canvas>`, sh.name, sh.desc, stat, own ? btn(cur ? 'Flying' : 'Fly this', 'ship', id, cur ? 'mint' : 'alt', cur) : btn(`Buy · ${fmt(sh.cost)}`, 'shipbuy', id, '', d.bars < sh.cost), cur ? 'eq big' : 'big');
      }
    } else if (tab === 'drip') {
      html += '<h4>Paint jobs</h4><div class="swatches">';
      for (const [id, p] of Object.entries(PAINTS)) { const own = d.paints.includes(id), cur = d.paint === id; html += `<button class="sw ${cur ? 'on' : ''}" data-a="${own ? 'paint' : 'paintbuy'}" data-v="${id}" ${!own && d.bars < p.cost ? 'disabled' : ''}><i style="background:linear-gradient(135deg,${p.c1} 0 55%,${p.c2} 55% 78%,${p.c3} 78%)"></i><b>${esc(p.name)}</b><small>${own ? (cur ? 'Wearing' : 'Owned') : fmt(p.cost) + ' bars'}</small></button>`; }
      html += '</div><h4>Engine trails</h4><div class="swatches">';
      for (const [id, t] of Object.entries(TRAILS)) { const own = d.trails.includes(id), cur = d.trail === id, bg = t.col === 'rainbow' ? 'linear-gradient(90deg,#ff4b3e,#ffd23f,#2ee6a6,#3ec6ff,#ff5fa2)' : t.col; html += `<button class="sw ${cur ? 'on' : ''}" data-a="${own ? 'trail' : 'trailbuy'}" data-v="${id}" ${!own && d.bars < t.cost ? 'disabled' : ''}><i style="background:${bg}"></i><b>${esc(t.name)}</b><small>${own ? (cur ? 'Using' : 'Owned') : fmt(t.cost) + ' bars'}</small></button>`; }
      html += `</div><canvas class="prev wide" data-ship="${d.ship}" width="200" height="200"></canvas>`;
    } else if (tab === 'radio') {
      for (const sid of STATION_ORDER) {
        const sty = STYLES[sid], on = d.radioOn.includes(sid);
        html += `<h4 style="--nc:${sty.col}" class="stn">${esc(sty.name)}${on ? '' : ' <small>locked</small>'}</h4>`;
        if (!on) { const boss = Object.keys(UNLOCKS).find(k => UNLOCKS[k] === sid), L = LAIRS.find(l => l.boss === boss); html += `<div class="note">${icon('lock')} Beat ${esc(L.name)} to unlock this station.</div>`; continue; }
        d.tracks[sid].forEach(seed => { const tr = makeTrack(sid, seed), playing = Music.sid === sid && Music.seed === seed; html += card(icon(playing ? 'speaker' : 'note'), esc(tr.name), esc(tr.artist), tr.bpm + ' bpm', btn(playing ? 'Playing' : 'Play', 'play', sid + ':' + seed, playing ? 'mint' : 'alt', playing), playing ? 'eq' : ''); });
      }
      html += `<div class="note">${icon('tape')} Find mixtapes in nebulae, wrecks and crates to add tracks.</div>`;
    } else if (tab === 'travel') {
      const keys = Object.keys(d.stations).filter(k => d.liberated[k] && k !== s.key);
      if (!keys.length) html += `<div class="note">${icon('lock')} Liberate more systems with stations to unlock fast travel.</div>`;
      keys.map(k => World.info(...k.split(',').map(Number))).filter(q => q.station).sort((a, b) => Math.hypot(a.sx - s.sx, a.sy - s.sy) - Math.hypot(b.sx - s.sx, b.sy - s.sy)).forEach(q => { html += card(icon('rocket'), esc(q.station.name), `${esc(q.name)} · ${ZONES[q.zone].name}`, `${Math.round(Math.hypot(q.sx - s.sx, q.sy - s.sy) * 10) / 10} sectors away`, btn('Travel', 'travel', q.key, 'blue')); });
    }
    body.innerHTML = html; body.scrollTop = 0;
    body.querySelectorAll('canvas.prev').forEach(c => this.preview(c, c.dataset.ship));
  },
  preview(c, id) {
    const g = c.getContext('2d'), s = A.ship(id, Save.d.ship === id ? Save.d.paint : 'classic'), N = c.width;
    g.clearRect(0, 0, N, N); g.save(); g.translate(N / 2, N / 2); g.rotate(-PI / 2);
    const k = N * 0.82 / (s.body.hw * 2);
    g.drawImage(s.body.c, -s.body.hw * k, -s.body.hh * k, s.body.hw * 2 * k, s.body.hh * 2 * k);
    if (s.spk) for (const sd of [-1, 1]) g.drawImage(s.spk.c, (-3 - 11) * k, (17.5 * sd - 11) * k, 22 * k, 22 * k);
    g.restore();
  },
  stationAction(a, v) {
    const d = Save.d, s = this.sector; let ok = true;
    const pay = c => { if (d.bars < c) return false; d.bars -= c; Sfx.play('coin', 0.4, 0.8); return true; };
    if (a === 'accept') { const o = G.offers[s.key].list[+v]; ok = Missions.accept(o); if (ok) Sfx.scratch(0, 2, 0.35); }
    else if (a === 'track') { d.track = +v; Game.refreshObjective(); }
    else if (a === 'abandon') { Missions.abandon(d.missions[+v]); }
    else if (a === 'up') { const u = UPGRADES[v], lv = d.up[v]; if (lv < u.max && pay(Math.round(u.base * Math.pow(1.6, lv)))) { d.up[v]++; Game.computeStats(); P.hp = P.st.maxHp; P.sh = P.st.maxSh; } }
    else if (a === 'wbuy') { const w = WEAPONS[v]; if (pay(w.cost)) { d.wlv[v] = 1; if (w.slot === 'p') d.prim = v; else d.sec = v; Sfx.scratch(0, 2, 0.35); } }
    else if (a === 'weq') { if (WEAPONS[v].slot === 'p') d.prim = v; else d.sec = d.sec === v ? null : v; }
    else if (a === 'wup') { const w = WEAPONS[v], lv = d.wlv[v]; if (lv < 5 && pay(Math.round((w.cost || 500) * 0.55 * Math.pow(1.7, lv - 1) + 150))) d.wlv[v]++; }
    else if (a === 'shipbuy') { if (pay(SHIPS[v].cost)) { d.ships.push(v); d.ship = v; Game.computeStats(); P.hp = P.st.maxHp; P.sh = P.st.maxSh; Sfx.horn(0, 0.3); } }
    else if (a === 'ship') { d.ship = v; Game.computeStats(); P.hp = P.st.maxHp; P.sh = P.st.maxSh; P.charges = P.st.charges; }
    else if (a === 'paintbuy') { if (pay(PAINTS[v].cost)) { d.paints.push(v); d.paint = v; } }
    else if (a === 'paint') d.paint = v;
    else if (a === 'trailbuy') { if (pay(TRAILS[v].cost)) { d.trails.push(v); d.trail = v; } }
    else if (a === 'trail') d.trail = v;
    else if (a === 'play') { const [sid, seed] = v.split(':'); d.radio = sid; Music.play(sid, +seed); }
    else if (a === 'travel') { this.closeStation(); Game.travel(v); return; }
    if (!ok) Sfx.play('zap', 0.3, 0.6); else Sfx.ui();
    Save.write(); this.stationTab(this.tab);
  }
};

function applyQuality(user) {
  const q = Cfg.quality;
  if (q === 'high') { Q.dprCap = 2; Q.maxParticles = 700; Q.level = 2; Q.dprScale = 1; }
  else if (q === 'medium') { Q.dprCap = 1.5; Q.maxParticles = 450; Q.level = 1; Q.dprScale = 1; }
  else if (q === 'low') { Q.dprCap = 1; Q.maxParticles = 240; Q.level = 0; Q.dprScale = 1; }
  else { Q.dprCap = DEV.mobile ? 2 : 2; Q.maxParticles = DEV.mobile ? 380 : 700; Q.level = DEV.mobile ? 1 : 2; if (user) Q.dprScale = 1; }
  resize();
}

// galaxy map pointer handling
Object.assign(MapView, {
  pts: new Map(),
  down(e) { this.pts.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY }); try { cv.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ } },
  move(e) {
    const p = this.pts.get(e.pointerId); if (!p) return;
    if (this.pts.size === 1) { this.cx -= (e.clientX - p.x) / this.z; this.cy -= (e.clientY - p.y) / this.z; }
    else if (this.pts.size === 2) {
      const o = [...this.pts.values()].find(q => q !== p), d0 = Math.hypot(p.x - o.x, p.y - o.y), d1 = Math.hypot(e.clientX - o.x, e.clientY - o.y);
      if (d0 > 10) this.zoomAt((e.clientX + o.x) / 2, (e.clientY + o.y) / 2, d1 / d0);
    }
    p.x = e.clientX; p.y = e.clientY;
  },
  up(e) {
    const p = this.pts.get(e.pointerId); this.pts.delete(e.pointerId);
    if (p && Math.hypot(e.clientX - p.sx, e.clientY - p.sy) < 8 && this.pts.size === 0) {
      const [wx, wy] = this.toWorld(e.clientX, e.clientY), sx = Math.round(wx), sy = Math.round(wy);
      this.sel = World.info(sx, sy); Sfx.ui(); UI.mapCard(this.sel);
    }
  },
  zoomAt(x, y, f) { const [wx, wy] = this.toWorld(x, y); this.z = clamp(this.z * f, 14, 160); const [nx, ny] = this.toWorld(x, y); this.cx += wx - nx; this.cy += wy - ny; }
});
