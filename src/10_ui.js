// =====================================================================
//  INPUT — mouse steering, keyboard, touch stick + buttons, gamepad
// =====================================================================
const Input = {
  keys: {}, dev: DEV.touch ? 'touch' : 'mouse', steer: DEV.touch ? 'stick' : 'mouse',
  mx: 0, my: 0, jx: 0, jy: 0, ax: 0, ay: 0, fire: false, aimHeld: false, boost: false, brake: false, spinPressed: 0,
  mouse: { l: false, r: false, x: 0, y: 0 }, stick: { id: null, ox: 0, oy: 0, dx: 0, dy: 0 }, tb: {}, aimToggle: false,
  pad: { prev: [], active: false },
  init() {
    const cv = R3.canvas;
    document.body.classList.toggle('touch', this.dev === 'touch');
    addEventListener('keydown', e => this.key(e, true));
    addEventListener('keyup', e => this.key(e, false));
    addEventListener('blur', () => { this.keys = {}; this.mouse.l = this.mouse.r = false; this.stick.id = null; this.stick.dx = this.stick.dy = 0; this.tb = {}; });
    addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; this.mouse.x = e.clientX; this.mouse.y = e.clientY; if (this.dev !== 'mouse') this.useMouse(); if (Cfg.mouse && (Math.abs(e.movementX) + Math.abs(e.movementY) > 1)) this.steer = 'mouse'; }, { passive: true });
    addEventListener('pointerup', e => { if (e.pointerType === 'mouse') { if (e.button === 0) this.mouse.l = false; if (e.button === 2) this.mouse.r = false; } });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('contextmenu', e => { if (G.state === 'play') e.preventDefault(); });
    cv.addEventListener('pointerdown', e => {
      AE.resume();
      if (e.pointerType === 'mouse') { this.useMouse(); this.mouse.x = e.clientX; this.mouse.y = e.clientY; if (e.button === 0) this.mouse.l = true; if (e.button === 2) this.mouse.r = true; return; }
      e.preventDefault(); this.useTouch();
      if (e.clientX < R3.W * 0.5 && this.stick.id === null) { const s = this.stick; s.id = e.pointerId; s.ox = e.clientX; s.oy = e.clientY; s.dx = s.dy = 0; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ } }
    });
    cv.addEventListener('pointermove', e => {
      const s = this.stick; if (s.id !== e.pointerId) return;
      const R = 56; let dx = (e.clientX - s.ox) / R, dy = (e.clientY - s.oy) / R; const m = Math.hypot(dx, dy);
      if (m > 1) { s.ox += (dx / m) * (m - 1) * R; s.oy += (dy / m) * (m - 1) * R; dx /= m; dy /= m; }
      s.dx = dx; s.dy = dy;
    });
    const up = e => { const s = this.stick; if (s.id === e.pointerId) { s.id = null; s.dx = s.dy = 0; } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    document.addEventListener('touchmove', e => { if (e.target === cv) e.preventDefault(); }, { passive: false });
    // touch buttons
    const hold = (id, key, tap) => {
      const b = $(id);
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AE.resume(); this.useTouch(); this.tb[key] = true; b.classList.add('on'); if (tap) tap(); });
      const u = () => { this.tb[key] = false; b.classList.remove('on'); };
      b.addEventListener('pointerup', u); b.addEventListener('pointercancel', u); b.addEventListener('pointerleave', u);
    };
    hold('bFire', 'fire'); hold('bBoost', 'boost'); hold('bBrake', 'brake');
    hold('bSpin', 'spin', () => { this.spinPressed = this.stick.dx < -0.2 ? -1 : 1; });
    hold('bAim', 'aimTap', () => { this.aimToggle = !this.aimToggle; $('bAim').classList.toggle('on2', this.aimToggle); });
    hold('bBomb', 'bomb', () => Game.bomb());
    hold('bDrop', 'drop', () => Game.triggerDrop());
    $('bPause').addEventListener('click', e => { e.stopPropagation(); AE.resume(); UI.pause(); });
  },
  useMouse() { this.dev = 'mouse'; document.body.classList.remove('touch'); },
  useTouch() { if (this.dev !== 'touch') { this.dev = 'touch'; this.steer = 'stick'; document.body.classList.add('touch'); } },
  recenterAim() { /* absolute mouse aim: nothing to do */ },
  key(e, down) {
    const c = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(c) && !(e.target && e.target.tagName === 'INPUT')) e.preventDefault();
    const was = this.keys[c]; this.keys[c] = down;
    if (!down || was) return;
    AE.resume();
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(c)) this.steer = 'stick';
    const st = G.state;
    if (st === 'play') {
      if (c === 'KeyQ') this.spinPressed = -1; else if (c === 'KeyE') this.spinPressed = 1;
      else if (c === 'KeyB' || c === 'KeyL') Game.bomb();
      else if (c === 'KeyX') Game.triggerDrop();
      else if (c === 'KeyC') { this.aimToggle = !this.aimToggle; UI.hintDone('aim'); }
      else if (c === 'Escape' || c === 'KeyP') UI.pause();
    } else if (st === 'pause') { if (c === 'Escape' || c === 'KeyP') UI.resume(); }
    else if (st === 'dead') { if (c === 'Enter' || c === 'Space') Game.retry(); }
    else if (UI.cur && UI.cur !== 'sTitle' && c === 'Escape') UI.back();
  },
  poll() {
    const k = this.keys;
    let jx = 0, jy = 0;
    if (k.KeyA || k.ArrowLeft) jx -= 1; if (k.KeyD || k.ArrowRight) jx += 1; if (k.KeyW || k.ArrowUp) jy += 1; if (k.KeyS || k.ArrowDown) jy -= 1;
    if (this.stick.id !== null && Math.hypot(this.stick.dx, this.stick.dy) > 0.1) { jx = this.stick.dx; jy = -this.stick.dy; }
    this.ax = 0; this.ay = 0;
    let padFire = false, padAim = false, padBoost = false, padBrake = false;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [], gp = pads && Array.from(pads).find(p => p && p.connected);
    const pd = this.pad; pd.active = !!gp;
    if (gp) {
      const dz = v => (Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84);
      const lx = dz(gp.axes[0] || 0), ly = dz(gp.axes[1] || 0), rx = dz(gp.axes[2] || 0), ry = dz(gp.axes[3] || 0);
      if (lx || ly) { jx = lx; jy = -ly; this.steer = 'stick'; }
      this.ax = rx; this.ay = -ry;
      const b = i => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.35)), edge = i => b(i) && !pd.prev[i];
      padFire = b(7); padAim = b(6); padBoost = b(0); padBrake = b(1);
      if (G.state === 'play') {
        if (edge(4)) this.spinPressed = -1; if (edge(5)) this.spinPressed = 1;
        if (edge(3)) Game.bomb(); if (edge(2)) Game.triggerDrop();
        if (edge(9)) UI.pause();
      } else {
        if (edge(9) && G.state === 'pause') UI.resume();
        if (edge(0)) UI.padConfirm(); if (edge(1)) UI.padBack();
        if (edge(12) || (ly < -0.6 && !pd.ly)) UI.padNav(-1); if (edge(13) || (ly > 0.6 && !pd.ly)) UI.padNav(1);
        if (edge(14)) UI.padNav(-1); if (edge(15)) UI.padNav(1);
      }
      pd.ly = Math.abs(ly) > 0.6;
      pd.prev = gp.buttons.map(x => x.pressed || x.value > 0.35);
      if (lx || ly || rx || ry || gp.buttons.some(x => x.pressed)) { if (this.dev === 'touch') this.useMouse(); }
    }
    if (Cfg.invert) jy = -jy;
    this.jx = clamp(jx, -1, 1); this.jy = clamp(jy, -1, 1);
    const r = R3.canvas.getBoundingClientRect();
    this.mx = clamp((this.mouse.x - r.left) / r.width * 2 - 1, -1, 1); this.my = clamp(-((this.mouse.y - r.top) / r.height * 2 - 1), -1, 1);
    if (Cfg.invert && this.steer === 'mouse') this.my = -this.my;
    this.fire = this.mouse.l || !!k.KeyJ || !!k.KeyZ || !!this.tb.fire || padFire;
    this.aimHeld = this.mouse.r || !!k.KeyK || padAim || this.aimToggle;
    this.boost = !!(k.Space || this.tb.boost || padBoost);
    this.brake = !!(k.ShiftLeft || k.ShiftRight || this.tb.brake || padBrake);
  },
  endFrame() { this.spinPressed = 0; }
};

// =====================================================================
//  UI — menus and DOM HUD
// =====================================================================
const HINTS = {
  move: ['Move the mouse to fly (or WASD). Hold click to fire on the beat.', 'Drag on the left half to fly. Lasers fire on their own.'],
  aim: ['Hold right-click (or C) for the cockpit view: paint up to 4 targets, release for a homing volley.', 'Tap AIM for the cockpit view. Hold FIRE to lock on, release to launch.'],
  spin: ['Q / E to spin. Spin right on the beat for a Perfect Spin that reflects bullets.', 'Tap SPIN on the beat for a Perfect Spin that reflects bullets.'],
  drop: ['Hype is full! Press X to drop the beat.', 'Hype is full! Tap DROP.'],
  bomb: ['B fires a bass bomb that clears everything nearby.', 'BOMB clears everything nearby.'],
  lock: ['', '']
};
const UPG = {
  shield: { name: 'Shield capacity', desc: '+20 maximum shield per level.', costs: [300, 700, 1300], icon: 'shield' },
  boost: { name: 'Boost tank', desc: 'Boost and brake last 30% longer per level.', costs: [250, 600, 1100], icon: 'boost' },
  bombs: { name: 'Bomb rack', desc: 'Start each track with one more bass bomb.', costs: [400, 900], icon: 'bolt' },
  lock: { name: 'Lock-on array', desc: 'Paint 2 more targets per volley in the cockpit view.', costs: [500, 1100], icon: 'target' },
  laser: { name: 'Twin start', desc: 'Begin every track with twin lasers.', costs: [1500], icon: 'fire' }
};
const UI = {
  cur: null, stack: [], h: {}, last: {}, tab: 'up', bannerT: 0,
  init() {
    for (const el of document.querySelectorAll('[data-ic]')) el.insertAdjacentHTML('afterbegin', icon(el.dataset.ic));
    const on = (id, fn) => $(id).addEventListener('click', e => { AE.resume(); Sfx.ui(); fn(e); });
    on('tPlay', () => this.tracks()); on('tHangar', () => this.hangar()); on('tSet', () => this.show('sSettings')); on('tHelp', () => this.show('sHelp'));
    on('trBack', () => this.toTitle()); on('trHangar', () => this.hangar());
    on('hgBack', () => this.back());
    on('pResume', () => this.resume()); on('pSet', () => this.show('sSettings')); on('pHelp', () => this.show('sHelp'));
    on('pRetry', () => { this.show(null); Game.retry(); }); on('pQuit', () => { Game.quit(); this.tracks(); });
    on('dRetry', () => Game.retry()); on('dQuit', () => { Game.quit(); this.tracks(); });
    on('clGo', () => { const n = G.clearNext; Game.toMenu(); if (n === 'ending') this.show('sEnding'); else this.tracks(); });
    on('eGo', () => this.tracks());
    on('cfBack', () => this.back()); on('hBack', () => this.back());
    on('cfReset', () => this.confirm('Reset all progress?', 'This wipes your tracks, medals, bars and hangar. Settings stay.', () => { Store.del(Save.key); Save.d = Save.fresh(); Showroom.refresh(); this.toast('Progress reset', 'red'); this.toTitle(); }));
    on('cfmNo', () => this.back());
    $('cfmYes').addEventListener('click', () => { const f = this.cfmFn; this.back(); if (f) f(); });
    $('tList').addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (!b || b.disabled) return; AE.resume(); Sfx.ui(); Game.start(+b.dataset.i); });
    $('hgTabs').addEventListener('click', e => { const b = e.target.closest('button[data-tab]'); if (b) { Sfx.ui(); this.hangarTab(b.dataset.tab); } });
    $('hgBody').addEventListener('click', e => { const b = e.target.closest('button[data-a]'); if (b && !b.disabled) { AE.resume(); this.hangarAction(b.dataset.a, b.dataset.v); } });
    // settings
    const mus = $('cfMusic'), sfx = $('cfSfx'); mus.value = Cfg.music; sfx.value = Cfg.sfx;
    mus.addEventListener('input', () => { Cfg.music = +mus.value; AE.setVol(Cfg.music, Cfg.sfx); saveCfg(); });
    sfx.addEventListener('input', () => { Cfg.sfx = +sfx.value; AE.setVol(Cfg.music, Cfg.sfx); saveCfg(); Sfx.play('coin', 0.3, 1, 0, 0.15); });
    const seg = (id, key, conv, after) => { const el = $(id), paint = () => el.querySelectorAll('button').forEach(b => b.classList.toggle('on', String(Cfg[key]) === b.dataset.v)); el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; Cfg[key] = conv(b.dataset.v); saveCfg(); paint(); if (after) after(); Sfx.ui(); }); paint(); };
    seg('cfQuality', 'quality', v => v, () => R3.applyQuality(true)); seg('cfShake', 'shake', v => +v);
    const tog = (id, key) => { const el = $(id); el.checked = !!Cfg[key]; el.addEventListener('change', () => { Cfg[key] = el.checked; saveCfg(); }); };
    tog('cfAuto', 'auto'); tog('cfInvert', 'invert'); tog('cfMouse', 'mouse'); tog('cfFps', 'fps');
    for (const id of ['hHull', 'hHullT', 'hBoost', 'hBombs', 'hHype', 'hHypeT', 'hHypeBox', 'hHits', 'hTrack', 'hBars', 'banner', 'banT', 'banS', 'toasts', 'hint', 'bDrop']) this.h[id] = $(id);
    $('tCtl').textContent = DEV.touch ? 'Touch controls · gamepad ready' : 'Mouse to fly · click to fire · right-click for the cockpit · gamepad ready';
    Comm.g = $('commC').getContext('2d');
  },
  show(id, keep) {
    for (const el of document.querySelectorAll('.scr')) el.classList.add('hide');
    if (id) { $(id).classList.remove('hide'); const f = $(id).querySelector('.btn,.trk'); if (f && Input.dev !== 'touch') setTimeout(() => { try { f.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }, 30); }
    if (!keep && this.cur && id && this.cur !== id) this.stack.push(this.cur);
    this.cur = id;
  },
  back() { const p = this.stack.pop() || (G.state === 'pause' ? 'sPause' : 'sTitle'); this.show(p, true); if (p === 'sHangar') this.hangarTab(this.tab); if (p === 'sTracks') this.tracks(true); },
  toTitle() { this.stack = []; this.show('sTitle'); G.state = 'menu'; },
  confirm(t, p, fn) { $('cfmT').textContent = t; $('cfmP').textContent = p; this.cfmFn = fn; this.show('sConfirm'); },
  showHud(on) { $('hud').classList.toggle('hide', !on); this.last = {}; document.body.classList.toggle('playing', !!on); if (!on) Comm.clear(); },
  toast(text, kind) {
    const el = document.createElement('div'); el.className = 'toast ' + (kind || ''); el.textContent = text;
    const box = this.h.toasts || $('toasts'); box.appendChild(el); while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, 3200);
  },
  banner(t, s, col) {
    const b = this.h.banner || $('banner'); $('banT').textContent = t; $('banS').textContent = s || ''; b.style.setProperty('--bc', col || '#ffd23f');
    b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
    clearTimeout(this.bannerT); this.bannerT = setTimeout(() => b.classList.remove('show'), 2800);
  },
  hint(id) { const h = this.h.hint, t = HINTS[id]; if (!t || !t[0]) return; h.textContent = t[Input.dev === 'touch' ? 1 : 0]; h.classList.remove('hide'); h.dataset.id = id; clearTimeout(this.hintT); this.hintT = setTimeout(() => h.classList.add('hide'), 9000); this.hinted = this.hinted || {}; this.hinted[id] = true; },
  hintDone(id) { const h = this.h.hint; if (h && h.dataset.id === id) h.classList.add('hide'); },
  pause() { if (G.state !== 'play') return; G.state = 'pause'; this.stack = []; this.show('sPause'); Music.muffle(true); Input.mouse.l = Input.mouse.r = false; Engine.update(); },
  resume() { if (G.state !== 'pause') return; this.show(null); this.stack = []; G.state = 'play'; Music.muffle(false); },
  padConfirm() { const a = document.activeElement; if (a && a.click && a.tagName === 'BUTTON') a.click(); },
  padBack() { if (G.state === 'pause') this.resume(); else if (this.cur && this.cur !== 'sTitle') this.back(); },
  padNav(d) {
    if (!this.cur) return;
    const els = [...$(this.cur).querySelectorAll('button:not([disabled]),input')].filter(x => x.offsetParent !== null);
    if (!els.length) return; const i = els.indexOf(document.activeElement);
    const n = els[(i + d + els.length) % els.length]; try { n.focus(); n.scrollIntoView({ block: 'nearest' }); } catch (e) { /* ignore */ }
  },
  // ---- tracklist ----
  tracks(keep) {
    const d = Save.d, MEDC = ['transparent', '#cd7f32', '#d8dce6', '#ffd23f', '#9ae8ff'];
    $('trBars').textContent = fmt(d.bars);
    $('tList').innerHTML = STAGES.map((st, i) => {
      const lock = st.no > d.unlocked, b = d.best[st.id];
      const med = b ? `${b.hits} hits<i style="background:${MEDC[b.medal]}"></i>` : (lock ? 'Locked' : 'New');
      return `<button class="trk" data-i="${i}" ${lock ? 'disabled' : ''}><span class="no"><b>${st.no}</b></span><span><h3>${esc(st.name)}</h3><small>${esc(st.sub)} · ${STYLES[st.sid].short}${BOSSES[st.boss].arena ? ' · all-range boss' : ''}</small></span><span class="med">${lock ? icon('lock') + ' Clear track ' + (st.no - 1) : med}</span></button>`;
    }).join('');
    this.show('sTracks', keep); G.state = 'menu';
  },
  // ---- hangar ----
  hangar() { this.show('sHangar'); this.hangarTab(this.tab); },
  hangarTab(tab) {
    this.tab = tab; const d = Save.d, body = $('hgBody');
    $('hgBars').textContent = fmt(d.bars);
    document.querySelectorAll('#hgTabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    const pips = (n, m) => `<span class="pips">${Array.from({ length: m }, (_, i) => `<i class="${i < n ? 'f' : ''}"></i>`).join('')}</span>`;
    if (tab === 'up') {
      body.innerHTML = '<h4>Upgrades last forever and apply to every ship</h4>' + Object.entries(UPG).map(([k, u]) => {
        const lv = d.up[k] || 0, max = u.costs.length, c = u.costs[lv];
        return `<div class="card"><div class="ci">${icon(u.icon)}</div><div class="ct"><b>${u.name}</b><span>${u.desc}</span>${pips(lv, max)}</div>${lv >= max ? '<span class="chip">Maxed</span>' : `<button class="btn sm" data-a="up" data-v="${k}" ${d.bars < c ? 'disabled' : ''}>${icon('gold')} ${fmt(c)}</button>`}</div>`;
      }).join('');
    } else if (tab === 'ship') {
      body.innerHTML = '<h4>Your ship is shown behind this panel</h4>' + Object.entries(SHIPS).map(([k, s]) => {
        const own = d.ships.includes(k), eq = d.ship === k;
        return `<div class="card ${eq ? 'eq' : ''}"><div class="ci">${icon('ship')}</div><div class="ct"><b>${s.name}</b><span>${s.blurb} Shield ${s.hp} · speed ${Math.round(s.speed * 100)}% · ${s.bombs} bombs</span></div>${eq ? '<span class="chip">Flying</span>' : own ? `<button class="btn sm alt" data-a="ship" data-v="${k}">Fly it</button>` : `<button class="btn sm" data-a="buyship" data-v="${k}" ${d.bars < s.cost ? 'disabled' : ''}>${icon('gold')} ${fmt(s.cost)}</button>`}</div>`;
      }).join('');
    } else if (tab === 'paint') {
      body.innerHTML = '<h4>Paint jobs</h4><div class="swatches">' + Object.entries(PAINTS).map(([k, p]) => {
        const own = d.paints.includes(k), eq = d.paint === k;
        return `<button class="sw ${eq ? 'on' : ''}" data-a="${own ? 'paint' : 'buypaint'}" data-v="${k}" ${!own && d.bars < p.cost ? 'disabled' : ''}><i style="background:linear-gradient(90deg,${p.a} 0 50%,${p.b} 50% 75%,${p.c} 75%)"></i><b>${p.name}</b><span>${eq ? 'Equipped' : own ? 'Owned' : icon('gold') + ' ' + fmt(p.cost)}</span></button>`;
      }).join('') + '</div>';
    } else if (tab === 'radio') {
      const unlockedSids = STAGES.filter(st => st.no <= d.unlocked).map(st => st.sid);
      body.innerHTML = '<h4>Every track is generated live. Tap one to listen.</h4>' + STAGES.map(st => {
        const ok = unlockedSids.includes(st.sid), sty = STYLES[st.sid];
        return `<div class="card"><div class="ci" style="color:${sty.col}">${icon('radio')}</div><div class="ct"><b>${sty.name}</b><span>${ok ? `Track ${st.no}: ${esc(st.name)}` : 'Unlock by reaching track ' + st.no}</span></div><div class="row">${ok ? `<button class="btn sm alt" data-a="play" data-v="${st.sid}:${st.seed}">Stage</button><button class="btn sm alt" data-a="play" data-v="${st.sid}:${st.bossSeed}">Boss</button>` : ''}</div></div>`;
      }).join('');
    }
  },
  hangarAction(a, v) {
    const d = Save.d; let ok = true;
    const pay = c => { if (d.bars < c) { ok = false; return false; } d.bars -= c; return true; };
    if (a === 'up') { const u = UPG[v], lv = d.up[v] || 0; if (lv < u.costs.length && pay(u.costs[lv])) d.up[v] = lv + 1; }
    else if (a === 'ship') d.ship = v;
    else if (a === 'buyship') { if (pay(SHIPS[v].cost)) { d.ships.push(v); d.ship = v; } }
    else if (a === 'paint') d.paint = v;
    else if (a === 'buypaint') { if (pay(PAINTS[v].cost)) { d.paints.push(v); d.paint = v; } }
    else if (a === 'play') { const [sid, seed] = v.split(':'); Music.play(sid, +seed); }
    if (!ok) Sfx.play('zap', 0.3, 0.6); else Sfx.play('coin', 0.4, 1.2, 0, 0.1);
    if (a !== 'play') { d.demo = false; Save.write(); Showroom.refresh(); }
    this.hangarTab(this.tab);
  },
  // ---- HUD (DOM parts) ----
  hud() {
    if (!P) return;
    const h = this.h, L = this.last;
    const set = (k, v, fn) => { if (L[k] !== v) { L[k] = v; fn(v); } };
    set('hp', Math.ceil(P.hp) + '/' + P.maxHp, () => { h.hHull.style.transform = `scaleX(${clamp(P.hp / P.maxHp, 0, 1)})`; h.hHull.style.background = P.hp < P.maxHp * 0.3 ? '#ff4b3e' : P.hp < P.maxHp * 0.6 ? '#ffd23f' : '#2ee6a6'; h.hHullT.textContent = `Shield ${Math.ceil(P.hp)}`; });
    set('bst', Math.round(P.boost * 50) + (P.boostLock ? 'L' : ''), () => { h.hBoost.style.transform = `scaleX(${P.boost})`; h.hBoost.style.background = P.boostLock ? '#ff4b3e' : '#3ec6ff'; });
    set('bombs', P.bombs, v => { h.hBombs.innerHTML = Array.from({ length: Math.min(9, v) }, () => '<i></i>').join(''); });
    set('hype', Math.round(G.hype * 40) + (G.drop.on ? 'd' : '') + (G.drop.pending ? 'p' : ''), () => { h.hHype.style.transform = `scaleX(${G.drop.on ? 1 : G.hype})`; h.hHypeBox.classList.toggle('full', G.hype >= 1 || G.drop.on); h.hHypeT.textContent = G.drop.on ? 'DROP!' : G.drop.pending ? 'GET READY' : G.hype >= 1 ? (Input.dev === 'touch' ? 'TAP DROP' : 'PRESS X') : 'HYPE'; h.bDrop.classList.toggle('ready', G.hype >= 1 && !G.drop.on && !G.drop.pending); });
    set('hits', G.hits, v => { h.hHits.textContent = `${v} hit${v === 1 ? '' : 's'}`; });
    set('trk', G.stage.no + G.stage.name, () => { h.hTrack.textContent = `Track ${G.stage.no} · ${G.stage.name}`; });
    set('bars', P.laser + ':' + P.ringsGold, () => { h.hBars.textContent = ['', 'Single', 'Twin', 'Hyper'][P.laser] + ' lasers · gold ' + P.ringsGold + '/3'; });
  }
};

// =====================================================================
//  HUD canvas: reticles, lock-ons, beat bar, boss bar, radar, popups
// =====================================================================
const HUD = {
  init() { this.cv = $('hc'); this.g = this.cv.getContext('2d'); },
  resize() { const d = R3.dpr; this.cv.width = Math.round(R3.W * d); this.cv.height = Math.round(R3.H * d); this.d = d; },
  clear() { if (this.g) { this.g.setTransform(1, 0, 0, 1, 0, 0); this.g.clearRect(0, 0, this.cv.width, this.cv.height); } },
  proj(p, out) { _a1.copy(p).project(R3.camera); out.x = (_a1.x * 0.5 + 0.5) * R3.W; out.y = (-_a1.y * 0.5 + 0.5) * R3.H; out.z = _a1.z; out.vis = _a1.z < 1 && _a1.z > -1; return out; },
  draw() {
    const g = this.g, W = R3.W, H = R3.H;
    g.setTransform(this.d, 0, 0, this.d, 0, 0); g.clearRect(0, 0, W, H);
    if (!P || G.state === 'loading') return;
    const pr = this._p || (this._p = {}), pr2 = this._p2 || (this._p2 = {});
    // speed lines while boosting
    if (P.spdMul > 1.15 && !DEV.reduced) {
      const k = (P.spdMul - 1.15) / 0.7; g.strokeStyle = `rgba(255,255,255,${0.22 * k})`; g.lineWidth = 2;
      for (let i = 0; i < 26; i++) { const a = (i * 2.39996 + G.time * 0.7) % TAU, r0 = Math.max(W, H) * (0.32 + ((i * 0.37 + G.time * 2.4) % 1) * 0.5); g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * r0, H / 2 + Math.sin(a) * r0); g.lineTo(W / 2 + Math.cos(a) * (r0 + 70 * k), H / 2 + Math.sin(a) * (r0 + 70 * k)); g.stroke(); }
    }
    // damage vignette and flashes
    if (G.dmgFlash > 0.02 || P.hp < P.maxHp * 0.3) {
      const a = Math.max(G.dmgFlash * 0.55, P.hp < P.maxHp * 0.3 ? 0.18 + 0.12 * Math.sin(G.time * 6) : 0);
      const gr = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75); gr.addColorStop(0, 'rgba(255,40,60,0)'); gr.addColorStop(1, `rgba(255,40,60,${a})`); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    }
    if (G.flash > 0.02) { g.fillStyle = `rgba(255,250,235,${G.flash * 0.45})`; g.fillRect(0, 0, W, H); }
    if (!P.alive) return;
    const ck = P.ckT > 0.5;
    // lock brackets
    for (const e of P.locks) { if (e.dead) continue; this.proj(e.pos, pr); if (!pr.vis) continue; this.bracket(g, pr.x, pr.y, 16 + e.r * 600 / Math.max(20, e.pos.distanceTo(R3.camera.position)), '#ffd23f', e.lockN); }
    if (!ck) {
      // chase reticle: near and far boxes along the nose
      _a2.copy(P.pos).addScaledVector(P.fwd, 45); this.proj(_a2, pr);
      _a2.copy(P.pos).addScaledVector(P.fwd, 110); this.proj(_a2, pr2);
      const on = Enemy.onRay(P.pos, P.fwd, 320, Math.cos(0.075)), col = on ? '#ff4b3e' : '#7dff9a';
      if (pr.vis) this.box(g, pr.x, pr.y, 22, col, 2.5);
      if (pr2.vis) this.box(g, pr2.x, pr2.y, 13, col, 2);
      if (on) { this.proj(on.pos, pr); if (pr.vis) { g.strokeStyle = 'rgba(255,75,62,0.7)'; g.lineWidth = 2; g.beginPath(); g.arc(pr.x, pr.y, 20, 0, TAU); g.stroke(); } }
    } else {
      // cockpit crosshair
      const x = (P.aim.x * 0.5 + 0.5) * W, y = (-P.aim.y * 0.5 + 0.5) * H, spin = G.time * 2, n = P.locks.length, max = P.st.locks;
      g.strokeStyle = P.painting ? '#ffd23f' : '#7dff9a'; g.lineWidth = 2.5;
      g.beginPath(); g.arc(x, y, 26, spin, spin + 1.2); g.stroke(); g.beginPath(); g.arc(x, y, 26, spin + PI, spin + PI + 1.2); g.stroke();
      g.beginPath(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(x + dx * 8, y + dy * 8); g.lineTo(x + dx * 18, y + dy * 18); } g.stroke();
      g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(x, y, 2.5, 0, TAU); g.fill();
      g.font = '700 13px Chakra, sans-serif'; g.textAlign = 'center'; g.fillText(`LOCK ${n}/${max}`, x, y + 46);
      for (let i = 0; i < max; i++) { g.beginPath(); g.arc(x - (max - 1) * 7 + i * 14, y + 58, 4, 0, TAU); i < n ? g.fill() : g.stroke(); }
    }
    // boss off-screen arrow (all-range)
    if (G.boss && G.boss.pos && G.mode === 'arena') {
      this.proj(G.boss.pos, pr);
      const off = !pr.vis || pr.x < 30 || pr.x > W - 30 || pr.y < 30 || pr.y > H - 30;
      if (off) { _a1.subVectors(G.boss.pos, P.pos); const ax = _a1.dot(_a2.setFromMatrixColumn(R3.camera.matrixWorld, 0)), ay = _a1.dot(_a3.setFromMatrixColumn(R3.camera.matrixWorld, 1)); const a = Math.atan2(-ay, ax), r = Math.min(W, H) * 0.42; this.arrow(g, W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r, a, '#ff4b3e'); }
    }
    // pop texts
    g.textAlign = 'center';
    for (const t of G.texts) { this.proj(t.p, pr); if (!pr.vis) continue; const a = 1 - t.t / 1.1; g.globalAlpha = a; g.font = `400 ${t.txt.length > 6 ? 16 : 22}px Bungee, sans-serif`; g.lineWidth = 4; g.strokeStyle = '#111'; g.strokeText(t.txt, pr.x, pr.y - t.t * 40); g.fillStyle = t.col; g.fillText(t.txt, pr.x, pr.y - t.t * 40); }
    g.globalAlpha = 1;
    // wingmate in trouble
    for (const w of Wing.list) if (w.state === 'chased') { this.proj(w.pos, pr); if (pr.vis) { g.strokeStyle = '#2ee6a6'; g.lineWidth = 2; g.beginPath(); g.arc(pr.x, pr.y, 22 + Math.sin(G.time * 10) * 3, 0, TAU); g.stroke(); g.font = '700 12px Chakra, sans-serif'; g.fillStyle = '#2ee6a6'; g.fillText(w.c.name.toUpperCase() + ' NEEDS HELP', pr.x, pr.y - 30); } }
    this.beatBar(g, W, H);
    if (G.bossBar) this.bossBar(g, W, H);
    if (G.mode === 'arena') this.radar(g, W, H);
    if (Cfg.fps) { g.font = '700 12px Chakra, monospace'; g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(`${Math.round(R3.fps)} fps · ${R3.renderer.info.render.calls} calls · x${R3.scale.toFixed(2)}`, 10 + R3.safe.l, H - 10 - R3.safe.b); }
  },
  box(g, x, y, s, c, w) { g.strokeStyle = c; g.lineWidth = w; const k = s * 0.45; g.beginPath(); for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(x + sx * s, y + sy * (s - k)); g.lineTo(x + sx * s, y + sy * s); g.lineTo(x + sx * (s - k), y + sy * s); } g.stroke(); },
  bracket(g, x, y, s, c, n) { s = clamp(s, 14, 70); const r = G.time * 3; g.strokeStyle = c; g.lineWidth = 2.5; for (let i = 0; i < 4; i++) { const a = r + i * PI / 2; g.beginPath(); g.arc(x, y, s, a, a + 0.6); g.stroke(); } g.fillStyle = c; g.font = '400 13px Bungee, sans-serif'; g.textAlign = 'center'; if (n) g.fillText(n, x + s + 8, y - s); },
  arrow(g, x, y, a, c) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.strokeStyle = '#111'; g.lineWidth = 3; g.beginPath(); g.moveTo(16, 0); g.lineTo(-10, -11); g.lineTo(-5, 0); g.lineTo(-10, 11); g.closePath(); g.stroke(); g.fill(); g.restore(); },
  beatBar(g, W, H) {
    const y = H - 30 - R3.safe.b - (Input.dev === 'touch' ? 0 : 0), w = Math.min(320, W * 0.5), x0 = W / 2 - w / 2, bp = Music.beatPos(), fr = bp - Math.floor(bp);
    if (Input.dev === 'touch' && W < 700) return;
    g.fillStyle = 'rgba(17,14,24,0.55)'; g.fillRect(x0, y - 2, w, 4);
    for (let k = 0; k < 4; k++) { const d = (k + 1 - fr) / 4; for (const s of [-1, 1]) { const x = W / 2 + s * d * w / 2; g.fillStyle = (Math.floor(bp) + k + 1) % 4 === 0 ? '#ffd23f' : '#fff3dc'; g.globalAlpha = 1 - d * 0.7; g.fillRect(x - 2, y - 8, 4, 16); } }
    g.globalAlpha = 1; const p = 1 + (G.pulse || 0) * 0.5; g.strokeStyle = P.spinPerfect && P.spin > 0 ? '#ffd23f' : '#fff3dc'; g.lineWidth = 3; g.beginPath(); g.arc(W / 2, y, 10 * p, 0, TAU); g.stroke();
  },
  bossBar(g, W, H) {
    const b = G.bossBar, w = Math.min(460, W * 0.62), x = W / 2 - w / 2, y = 104 + R3.safe.t + (W < 600 ? 86 : 0);
    g.font = '400 15px Bungee, sans-serif'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = '#111'; g.strokeText(b.name, W / 2, y - 8); g.fillStyle = '#ff4b3e'; g.fillText(b.name, W / 2, y - 8);
    g.fillStyle = '#111'; g.fillRect(x - 3, y - 3, w + 6, 18); g.fillStyle = '#3a1018'; g.fillRect(x, y, w, 12);
    g.fillStyle = '#ff4b3e'; g.fillRect(x, y, w * clamp(b.f, 0, 1), 12); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x, y, w * clamp(b.f, 0, 1), 4);
  },
  radar(g, W, H) {
    const R = Math.min(70, W * 0.11), cx = W - R3.safe.r - 16 - R, cy = H - R3.safe.b - 16 - R;
    if (Input.dev === 'touch') return;
    g.fillStyle = 'rgba(4,16,12,0.7)'; g.strokeStyle = '#2ee6a6'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill(); g.stroke();
    g.globalAlpha = 0.35; g.beginPath(); g.arc(cx, cy, R * 0.5, 0, TAU); g.stroke(); g.globalAlpha = 1;
    for (const b of Game.radarBlips()) { g.fillStyle = b.c; g.beginPath(); g.arc(cx + b.x * R, cy + b.y * R, b.big ? 5 : 3, 0, TAU); g.fill(); }
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(cx, cy - 6); g.lineTo(cx + 5, cy + 5); g.lineTo(cx - 5, cy + 5); g.fill();
  }
};

// =====================================================================
//  Showroom: the 3D ship display behind the menus
// =====================================================================
const Showroom = {
  scene: null, ship: null, t: 0,
  init() {
    const sc = this.scene = new THREE.Scene();
    const sky = Bake.sky(STAGES[0].sky); sc.background = sky.texture; this.skyRT = sky;
    const pm = new THREE.PMREMGenerator(R3.renderer); sc.environment = pm.fromCubemap(sky.texture).texture; pm.dispose();
    sc.add(new THREE.HemisphereLight(lin('#8a90ff'), lin('#3a2a20'), 0.8));
    const s1 = new THREE.DirectionalLight(lin('#ffe8d0'), 2.6); s1.position.set(60, 50, 40); sc.add(s1);
    const s2 = new THREE.DirectionalLight(lin('#ff7ab0'), 1.2); s2.position.set(-60, 10, -40); sc.add(s2);
    // a turntable podium under the ship
    const mb = new MB();
    mb.add(GEO.cyl32, K.dark, '#16131c', [0, -2.35, 0], 0, [4.8, 0.36, 4.8]);
    mb.add(new THREE.TorusGeometry(4.8, 0.07, 8, 96), K.glow, '#3ec6ff', [0, -2.17, 0], [PI / 2, 0, 0], 1);
    mb.add(new THREE.TorusGeometry(4.95, 0.05, 8, 96), K.metal, '#d8d8e0', [0, -2.35, 0], [PI / 2, 0, 0], 1);
    this.podium = mb.mesh(false); sc.add(this.podium);
    const vin = new THREE.Mesh(GEO.circle, MAT.vinylD); vin.rotation.x = -PI / 2; vin.position.y = -2.16; vin.scale.setScalar(4.6); sc.add(vin); this.vin = vin;
    this.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.glow, color: '#3ec6ff', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.35, toneMapped: false })); this.glow.scale.set(16, 4, 1); this.glow.position.y = -2.2; sc.add(this.glow);
    this.cam = new THREE.PerspectiveCamera(40, 1, 0.1, 5000);
    this.refresh();
  },
  refresh() {
    if (!this.scene) return;
    if (this.ship) this.scene.remove(this.ship);
    const d = Save.d || Save.fresh();
    this.ship = Models.ship(d.ship, d.paint); this.scene.add(this.ship);
  },
  enter() { G.state = 'menu'; },
  render(dt) {
    this.t += dt;
    const cam = this.cam, a = this.t * 0.22 + 0.6, wide = R3.W / R3.H, side = wide >= 1.25 && R3.W >= 820 && (UI.cur === 'sTitle' || UI.cur === 'sHangar');
    const r = wide < 1 ? 18 : side ? 15.5 : 16;
    cam.aspect = wide; cam.fov = wide < 1 ? 50 : 38;
    if (side) cam.setViewOffset(R3.W, R3.H, -R3.W * 0.2, 0, R3.W, R3.H);
    else if (wide < 1 && UI.cur === 'sTitle') cam.setViewOffset(R3.W, R3.H, 0, R3.H * 0.26, R3.W, R3.H);
    else cam.clearViewOffset();
    cam.updateProjectionMatrix();
    cam.position.set(Math.sin(a) * r, 3.4 + Math.sin(this.t * 0.4) * 1.0, Math.cos(a) * r);
    cam.lookAt(0, wide < 1 ? 2.6 : side ? 1.4 : -0.2, 0);
    const pk = G.pulse || 0;
    if (this.ship) { this.ship.position.y = Math.sin(this.t * 1.3) * 0.35 + 0.3; this.ship.rotation.z = Math.sin(this.t * 0.9) * 0.08; for (const p of this.ship.userData.pods) p.scale.set(1 + pk * 0.14, 1 + pk * 0.14, 1); for (const f of this.ship.userData.flames) f.scale.setScalar(f.userData.base * (0.8 + Math.random() * 0.2)); }
    this.vin.rotation.z -= dt * 3.4; this.glow.material.opacity = 0.25 + pk * 0.3;
    R3.renderer.render(this.scene, cam);
  }
};
