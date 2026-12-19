// =====================================================================
//  AUDIO — a live hip-hop beat engine, synthesized in the browser
//  5 radio stations · adaptive intensity · beat clock for gameplay
// =====================================================================
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

function BQ(type, f, q, sr) { // offline biquad for sample synthesis
  let b0, b1, b2, a1, a2, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  function set(fr) {
    const w = TAU * Math.min(fr, sr * 0.45) / sr, cs = Math.cos(w), sn = Math.sin(w), al = sn / (2 * q), a0 = 1 + al;
    if (type === 'lp') { b0 = (1 - cs) / 2 / a0; b1 = (1 - cs) / a0; b2 = b0; }
    else if (type === 'hp') { b0 = (1 + cs) / 2 / a0; b1 = -(1 + cs) / a0; b2 = b0; }
    else { b0 = al / a0; b1 = 0; b2 = -al / a0; }
    a1 = -2 * cs / a0; a2 = (1 - al) / a0;
  }
  set(f);
  const fn = x => { const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
  fn.set = set;
  return fn;
}
function normalize(d, peak) { let m = 0; for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > m) m = a; } if (m > 0) { const k = peak / m; for (let i = 0; i < d.length; i++) d[i] *= k; } }
function fadeTail(d, sr, sec) { const n = Math.min(d.length, Math.floor(sr * sec)); for (let i = 0; i < n; i++) d[d.length - 1 - i] *= i / n; }
const nz = () => Math.random() * 2 - 1;

const AE = {
  ctx: null, live: false, S: {}, voices: 0, built: false, fft: null,
  init() {
    if (this.ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC({ latencyHint: 'interactive' });
    } catch (e) { this.ctx = null; return false; }
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* not supported */ }
    const c = this.ctx, G = v => { const g = c.createGain(); g.gain.value = v === undefined ? 1 : v; return g; };
    this.master = G(0.8);
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 3; comp.attack.value = 0.012; comp.release.value = 0.15;
    const lim = c.createDynamicsCompressor();
    lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.1;
    this.master.connect(comp); comp.connect(lim); lim.connect(c.destination);
    this.analyser = c.createAnalyser(); this.analyser.fftSize = 512; this.analyser.smoothingTimeConstant = 0.8;
    lim.connect(this.analyser);
    this.fft = new Uint8Array(this.analyser.frequencyBinCount);
    // ---- music chain: drums/inst -> HP -> LP (menu muffle) -> mute -> volume ----
    this.musicVol = G(0.8); this.musicVol.connect(this.master);
    this.mute = G(1); this.mute.connect(this.musicVol);
    this.mLP = c.createBiquadFilter(); this.mLP.type = 'lowpass'; this.mLP.frequency.value = 20000; this.mLP.Q.value = 0.6; this.mLP.connect(this.mute);
    this.mHP = c.createBiquadFilter(); this.mHP.type = 'highpass'; this.mHP.frequency.value = 32; this.mHP.Q.value = 0.7; this.mHP.connect(this.mLP);
    this.drums = G(1); this.drums.connect(this.mHP);
    this.inst = G(0.72); this.inst.connect(this.mHP);
    this.duck = G(1); this.duck.connect(this.inst);
    this.keysLP = c.createBiquadFilter(); this.keysLP.type = 'lowpass'; this.keysLP.frequency.value = 3200; this.keysLP.Q.value = 0.4;
    this.keysTrem = G(0.88); this.keysLP.connect(this.keysTrem); this.keysTrem.connect(this.duck);
    const trem = c.createOscillator(); trem.frequency.value = 4.2; const tremG = G(0.12); trem.connect(tremG); tremG.connect(this.keysTrem.gain); trem.start();
    this.mel = G(0.95); this.mel.connect(this.inst);
    this.bassBus = G(1); this.bassBus.connect(this.duck);
    this.sat = c.createWaveShaper(); this.sat.curve = satCurve(2.4); this.sat.oversample = '2x';
    this.satOut = G(0.36); this.sat.connect(this.satOut); this.satOut.connect(this.drums);
    this.verb = c.createConvolver(); this.verb.buffer = makeIR(c, 2.4, 2.6);
    this.verbOut = G(0.34); this.verb.connect(this.verbOut); this.verbOut.connect(this.mHP);
    this.verbSend = G(1); this.verbSend.connect(this.verb);
    this.dly = c.createDelay(1.5); this.dly.delayTime.value = 0.3;
    this.dlyFb = G(0.34); this.dlyLP = c.createBiquadFilter(); this.dlyLP.type = 'lowpass'; this.dlyLP.frequency.value = 2600;
    this.dly.connect(this.dlyLP); this.dlyLP.connect(this.dlyFb); this.dlyFb.connect(this.dly);
    this.dlyOut = G(0.3); this.dlyLP.connect(this.dlyOut); this.dlyOut.connect(this.inst);
    this.dlySend = G(1); this.dlySend.connect(this.dly);
    this.wob = c.createOscillator(); this.wob.frequency.value = 0.55; this.wobG = G(0); this.wob.connect(this.wobG); this.wob.start();
    this.crackG = G(0); this.crackG.connect(this.mHP);
    // ---- sfx ----
    this.sfxVol = G(0.8); this.sfxVol.connect(this.master);
    this.sfx = G(0.9); this.sfx.connect(this.sfxVol);
    this.sfxSat = c.createWaveShaper(); this.sfxSat.curve = satCurve(3); this.sfxSat.connect(this.sfx);
    return true;
  },
  setVol(music, sfx) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.musicVol.gain.setTargetAtTime(music * 0.95, t, 0.05);
    this.sfxVol.gain.setTargetAtTime(sfx * 0.95, t, 0.05);
  },
  resume() {
    if (!this.ctx) return Promise.resolve(false);
    try { return this.ctx.resume().then(() => true, () => false); } catch (e) { return Promise.resolve(false); }
  },
  playBuf(buf, t, v, rate, dest, pan, send) {
    if (!this.live || !buf) return null;
    const c = this.ctx, s = c.createBufferSource();
    s.buffer = buf; if (rate && rate !== 1) s.playbackRate.value = rate;
    const g = c.createGain(); g.gain.value = v;
    s.connect(g);
    if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); g.connect(p); p.connect(dest); }
    else g.connect(dest);
    if (send) { const sg = c.createGain(); sg.gain.value = send; g.connect(sg); sg.connect(this.verbSend); }
    s.start(Math.max(t, c.currentTime));
    return { s, g };
  },
  spectrum() { if (!this.ctx || !this.analyser) return null; this.analyser.getByteFrequencyData(this.fft); return this.fft; },
  bufMono(dur, fill) {
    const sr = this.ctx.sampleRate, n = Math.max(1, Math.floor(dur * sr)), b = this.ctx.createBuffer(1, n, sr);
    fill(b.getChannelData(0), sr, n); return b;
  },
  bufStereo(dur, fill) {
    const sr = this.ctx.sampleRate, n = Math.max(1, Math.floor(dur * sr)), b = this.ctx.createBuffer(2, n, sr);
    fill(b.getChannelData(0), b.getChannelData(1), sr, n); return b;
  },
  async build(progress) {
    if (!this.ctx || this.built) return;
    const S = this.S, jobs = SAMPLE_JOBS;
    for (let i = 0; i < jobs.length; i++) {
      const [name, dur, fn, stereo] = jobs[i];
      try { S[name] = stereo ? this.bufStereo(dur, fn) : this.bufMono(dur, fn); } catch (e) { console.warn('sample', name, e); }
      if (progress) progress((i + 1) / jobs.length);
      if (i % 3 === 2) await new Promise(r => setTimeout(r, 0));
    }
    // reversed vocal for scratching
    if (S.vox) {
      const src = S.vox.getChannelData(0); S.voxR = this.bufMono(S.vox.duration, d => { for (let i = 0; i < d.length; i++) d[i] = src[src.length - 1 - i]; });
    }
    this.built = true;
  }
};
function satCurve(k) { const n = 2048, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); } return c; }
function makeIR(c, dur, dec) {
  const sr = c.sampleRate, n = Math.floor(sr * dur), b = c.createBuffer(2, n, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch); let lp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / n, x = nz() * Math.pow(1 - t, dec);
      lp += (x - lp) * (0.18 + 0.7 * (1 - t));
      d[i] = lp * (i < sr * 0.012 ? i / (sr * 0.012) : 1);
    }
  }
  return b;
}

// ---------------------------------------------------------------------
//  Sample synthesis: every drum hit and effect is computed sample by sample
// ---------------------------------------------------------------------
function metal(decay, bpF, hpF, noiseAmt) {
  return (d, sr, n) => {
    const fr = [205.3, 304.4, 369.6, 522.7, 540, 800], ph = new Float64Array(6);
    for (let k = 0; k < 6; k++) ph[k] = Math.random();
    const bp = BQ('bp', bpF, 0.8, sr), hp = BQ('hp', hpF, 0.7, sr), hp2 = BQ('hp', hpF, 0.7, sr);
    for (let i = 0; i < n; i++) {
      const t = i / sr; let s = 0;
      for (let k = 0; k < 6; k++) { ph[k] += fr[k] * 1.9 / sr; s += (ph[k] % 1) < 0.5 ? 1 : -1; }
      s = s / 6 * (1 - noiseAmt) + nz() * noiseAmt;
      const env = (t < 0.0008 ? t / 0.0008 : 1) * Math.exp(-t * decay);
      d[i] = hp2(hp(bp(s))) * env;
    }
    normalize(d, 0.9);
  };
}
const SAMPLE_JOBS = [
  ['kick', 0.5, (d, sr, n) => {
    let ph = 0; const hp = BQ('hp', 2400, 0.7, sr);
    for (let i = 0; i < n; i++) {
      const t = i / sr, f = 44 + 118 * Math.exp(-t * 30) + 18 * Math.exp(-t * 6);
      ph += TAU * f / sr;
      const env = (t < 0.002 ? t / 0.002 : 1) * Math.exp(-t * 6.8);
      const click = hp(nz()) * Math.exp(-t * 650) * 0.7;
      d[i] = Math.tanh((Math.sin(ph) * env + click) * 2.3);
    }
    fadeTail(d, sr, 0.03); normalize(d, 0.95);
  }],
  ['kickSoft', 0.45, (d, sr, n) => {
    let ph = 0; const lp = BQ('lp', 1600, 0.7, sr);
    for (let i = 0; i < n; i++) {
      const t = i / sr, f = 46 + 84 * Math.exp(-t * 24);
      ph += TAU * f / sr;
      const env = (t < 0.004 ? t / 0.004 : 1) * Math.exp(-t * 8);
      d[i] = lp(Math.tanh(Math.sin(ph) * env * 1.6 + nz() * Math.exp(-t * 400) * 0.25));
    }
    fadeTail(d, sr, 0.03); normalize(d, 0.9);
  }],
  ['snare', 0.42, (d, sr, n) => {
    const bp = BQ('bp', 1900, 0.8, sr), hp = BQ('hp', 450, 0.7, sr), lp = BQ('lp', 9000, 0.7, sr); let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr, f = 178 + 60 * Math.exp(-t * 40); ph += TAU * f / sr;
      const tone = Math.sin(ph) * Math.exp(-t * 24) * 0.55, x = nz();
      const noise = lp(hp(x)) * Math.exp(-t * 12.5) * 0.6 + bp(x) * Math.exp(-t * 20) * 0.7;
      d[i] = Math.tanh((tone + noise) * 1.7);
    }
    fadeTail(d, sr, 0.04); normalize(d, 0.9);
  }],
  ['snareSoft', 0.35, (d, sr, n) => {
    const bp = BQ('bp', 1500, 0.9, sr), lp = BQ('lp', 4200, 0.7, sr); let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr; ph += TAU * (200 + 40 * Math.exp(-t * 30)) / sr;
      d[i] = lp(Math.sin(ph) * Math.exp(-t * 30) * 0.5 + bp(nz()) * Math.exp(-t * 16) * 1.1);
    }
    fadeTail(d, sr, 0.04); normalize(d, 0.85);
  }],
  ['clap', 0.5, (d, sr, n) => {
    const bp = BQ('bp', 1150, 1.1, sr), hp = BQ('hp', 520, 0.7, sr);
    for (let i = 0; i < n; i++) {
      const t = i / sr; let env = 0;
      for (const o of [0, 0.011, 0.023]) if (t >= o) env = Math.max(env, Math.exp(-(t - o) * 170));
      if (t >= 0.033) env = Math.max(env, 0.85 * Math.exp(-(t - 0.033) * 11));
      d[i] = hp(bp(nz())) * env;
    }
    fadeTail(d, sr, 0.05); normalize(d, 0.9);
  }],
  ['rim', 0.12, (d, sr, n) => {
    const bp = BQ('bp', 3200, 2, sr);
    for (let i = 0; i < n; i++) { const t = i / sr; d[i] = (Math.sin(TAU * 1700 * t) * 0.6 + Math.sin(TAU * 820 * t) * 0.5) * Math.exp(-t * 85) + bp(nz()) * Math.exp(-t * 140) * 1.6; }
    normalize(d, 0.85);
  }],
  ['snap', 0.15, (d, sr, n) => {
    const bp = BQ('bp', 2600, 3, sr);
    for (let i = 0; i < n; i++) { const t = i / sr; d[i] = bp(nz()) * Math.exp(-t * 70) * 2 + Math.sin(TAU * 1100 * t) * Math.exp(-t * 60) * 0.3; }
    normalize(d, 0.85);
  }],
  ['hat', 0.11, metal(62, 10000, 7200, 0.3)],
  ['ohat', 0.6, metal(6.5, 9000, 6200, 0.35)],
  ['shaker', 0.12, (d, sr, n) => {
    const bp = BQ('bp', 7200, 1.4, sr);
    for (let i = 0; i < n; i++) { const t = i / sr; d[i] = bp(nz()) * (t < 0.01 ? t / 0.01 : Math.exp(-(t - 0.01) * 42)); }
    normalize(d, 0.8);
  }],
  ['tom', 0.4, (d, sr, n) => {
    let ph = 0;
    for (let i = 0; i < n; i++) { const t = i / sr; ph += TAU * (140 + 90 * Math.exp(-t * 14)) / sr; d[i] = Math.tanh(Math.sin(ph) * Math.exp(-t * 9) * 1.5); }
    fadeTail(d, sr, 0.04); normalize(d, 0.85);
  }],
  ['crash', 2.2, (L, R, sr, n) => {
    for (const d of [L, R]) {
      const fr = [205.3, 304.4, 369.6, 522.7, 540, 800, 1172, 1560].map(f => f * (1.3 + Math.random() * 0.2)), ph = fr.map(() => Math.random());
      const hp = BQ('hp', 4200, 0.7, sr), lp = BQ('lp', 14000, 0.7, sr);
      for (let i = 0; i < n; i++) {
        const t = i / sr; let s = 0;
        for (let k = 0; k < fr.length; k++) { ph[k] += fr[k] / sr; s += (ph[k] % 1) < 0.5 ? 1 : -1; }
        d[i] = lp(hp(s / fr.length * 0.5 + nz() * 0.6)) * (t < 0.002 ? t / 0.002 : 1) * Math.exp(-t * 1.9);
      }
    }
    normalize(L, 0.85); normalize(R, 0.85);
  }, true],
  ['crackle', 5, (L, R, sr, n) => {
    for (const d of [L, R]) {
      const lp = BQ('lp', 4200, 0.7, sr), hp = BQ('hp', 600, 0.7, sr); let pop = 0, dec = 0;
      for (let i = 0; i < n; i++) {
        if (Math.random() < 30 / sr) { pop = Math.random() ** 2 * 0.9 * (Math.random() < 0.5 ? -1 : 1); dec = Math.exp(-1 / (sr * (0.0003 + Math.random() * 0.0016))); }
        if (Math.random() < 0.6 / sr) { pop = (Math.random() < 0.5 ? -1 : 1) * 1.2; dec = Math.exp(-1 / (sr * 0.004)); }
        d[i] = hp(lp(pop + nz() * 0.04)); pop *= dec;
      }
      const f = Math.floor(sr * 0.05); for (let i = 0; i < f; i++) { const a = i / f; d[i] = d[i] * a + d[n - f + i] * (1 - a); }
    }
    normalize(L, 0.6); normalize(R, 0.6);
  }, true],
  ['vox', 0.8, (d, sr, n) => { // formant "aaah" — the scratch sample
    const f1 = BQ('bp', 760, 5, sr), f2 = BQ('bp', 1180, 7, sr), f3 = BQ('bp', 2650, 9, sr), lp = BQ('lp', 5200, 0.7, sr); let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr, f0 = 158 - 30 * (t / 0.8) + 4 * Math.sin(TAU * 5.5 * t); ph += f0 / sr;
      const src = 2 * (ph % 1) - 1 + nz() * 0.15;
      const s = f1(src) + f2(src) * 0.7 + f3(src) * 0.35;
      const env = Math.min(1, t / 0.02) * (t > 0.66 ? Math.max(0, 1 - (t - 0.66) / 0.14) : 1);
      d[i] = lp(s) * env;
    }
    normalize(d, 0.92);
  }],
  ['horn', 1.1, (d, sr, n) => { // mixtape air horn
    const bp = BQ('bp', 1500, 0.6, sr), lp = BQ('lp', 6500, 0.7, sr), ph = [0, 0, 0, 0, 0], gs = [1, 0.8, 0.8, 0.35, 0.3];
    for (let i = 0; i < n; i++) {
      const t = i / sr, bend = t < 0.05 ? 0.93 + 0.07 * (t / 0.05) : 1 - 0.012 * t, f = 466 * bend;
      const fs = [f, f * 1.008, f * 0.992, f * 1.5, f * 2.004]; let s = 0;
      for (let k = 0; k < 5; k++) { ph[k] += fs[k] / sr; s += (2 * (ph[k] % 1) - 1) * gs[k]; }
      const env = Math.min(1, t / 0.012) * (t > 0.96 ? Math.max(0, 1 - (t - 0.96) / 0.14) : 1);
      d[i] = lp(Math.tanh(bp(s) * 4)) * env;
    }
    normalize(d, 0.9);
  }],
  ['impact', 1.8, (d, sr, n) => {
    const lp = BQ('lp', 900, 0.8, sr); let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr; ph += TAU * (28 + 60 * Math.exp(-t * 5)) / sr;
      if (i % 64 === 0) lp.set(200 + 3000 * Math.exp(-t * 6));
      d[i] = Math.tanh((Math.sin(ph) * 1.1 + lp(nz()) * 1.4) * Math.exp(-t * 2.4) * 1.8);
    }
    fadeTail(d, sr, 0.2); normalize(d, 0.95);
  }],
  ['riser', 2.4, (d, sr, n) => {
    const bp = BQ('bp', 300, 2.2, sr); let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr, p = t / 2.4;
      if (i % 32 === 0) bp.set(250 * Math.pow(36, p));
      ph += TAU * (180 * Math.pow(9, p)) / sr;
      d[i] = (bp(nz()) * 1.5 + Math.sin(ph) * 0.18) * p * p * (t > 2.35 ? (2.4 - t) / 0.05 : 1);
    }
    normalize(d, 0.8);
  }],
  ['coin', 0.4, (d, sr, n) => {
    for (let i = 0; i < n; i++) {
      const t = i / sr, a = Math.sin(TAU * 1976 * t) * Math.exp(-t * 16) * 0.7, t2 = t - 0.055;
      const b = t2 > 0 ? (Math.sin(TAU * 2637 * t2) + 0.25 * Math.sin(TAU * 5274 * t2)) * Math.exp(-t2 * 11) : 0;
      d[i] = a + b * 0.8;
    }
    normalize(d, 0.8);
  }],
  ['boom', 1.2, (d, sr, n) => {
    const lp = BQ('lp', 3000, 0.7, sr); let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr; if (i % 64 === 0) lp.set(150 + 3200 * Math.exp(-t * 7));
      ph += TAU * (34 + 70 * Math.exp(-t * 10)) / sr;
      d[i] = Math.tanh((lp(nz()) * 1.6 * Math.exp(-t * 3.6) + Math.sin(ph) * Math.exp(-t * 7) * 1.2) * 1.6);
    }
    fadeTail(d, sr, 0.15); normalize(d, 0.9);
  }],
  ['boomS', 0.45, (d, sr, n) => {
    const lp = BQ('lp', 5000, 0.7, sr);
    for (let i = 0; i < n; i++) { const t = i / sr; if (i % 64 === 0) lp.set(400 + 5000 * Math.exp(-t * 14)); d[i] = Math.tanh(lp(nz()) * 2.2 * Math.exp(-t * 9) + Math.sin(TAU * (60 + 80 * Math.exp(-t * 20)) * t) * Math.exp(-t * 14)); }
    fadeTail(d, sr, 0.05); normalize(d, 0.85);
  }],
  ['whoosh', 0.42, (d, sr, n) => {
    const bp = BQ('bp', 500, 1.4, sr);
    for (let i = 0; i < n; i++) { const t = i / sr, p = t / 0.42; if (i % 32 === 0) bp.set(450 + 3400 * Math.sin(PI * Math.min(1, p * 1.2))); d[i] = bp(nz()) * Math.sin(PI * p) ** 1.5; }
    normalize(d, 0.8);
  }],
  ['hurt', 0.4, (d, sr, n) => {
    const lp = BQ('lp', 1400, 1, sr); let ph = 0;
    for (let i = 0; i < n; i++) { const t = i / sr; ph += TAU * (60 + 140 * Math.exp(-t * 16)) / sr; d[i] = Math.tanh((Math.sin(ph) * 1.2 + lp(nz()) * 1.2) * Math.exp(-t * 9) * 2.4); }
    fadeTail(d, sr, 0.05); normalize(d, 0.9);
  }],
  ['zap', 0.16, (d, sr, n) => {
    let ph = 0;
    for (let i = 0; i < n; i++) { const t = i / sr; ph += (2600 * Math.exp(-t * 14) + 500) / sr; d[i] = ((ph % 1) * 2 - 1) * Math.exp(-t * 22) * 0.7 + nz() * Math.exp(-t * 60) * 0.3; }
    normalize(d, 0.7);
  }],
  ['blip', 0.09, (d, sr, n) => { for (let i = 0; i < n; i++) { const t = i / sr; d[i] = Math.sin(TAU * 1250 * t) * Math.exp(-t * 45) + Math.sin(TAU * 2500 * t) * Math.exp(-t * 70) * 0.3; } normalize(d, 0.7); }],
  ['static', 0.5, (d, sr, n) => {
    const bp = BQ('bp', 2200, 0.8, sr);
    for (let i = 0; i < n; i++) { const t = i / sr; d[i] = bp(nz()) * (0.6 + 0.4 * Math.sin(TAU * 47 * t)) * Math.sin(PI * t / 0.5); }
    normalize(d, 0.6);
  }],
  ['siren', 1.2, (d, sr, n) => {
    let ph = 0;
    for (let i = 0; i < n; i++) { const t = i / sr, f = (Math.floor(t * 5) % 2) ? 620 : 830; ph += f / sr; const tri = 1 - 4 * Math.abs((ph % 1) - 0.5); d[i] = tri * Math.min(1, t / 0.02) * Math.min(1, (1.2 - t) / 0.1); }
    normalize(d, 0.6);
  }],
  ['tapestop', 1.0, (d, sr, n) => {
    const lp = BQ('lp', 3000, 0.9, sr), ph = [0, 0, 0];
    for (let i = 0; i < n; i++) {
      const t = i / sr, k = Math.pow(1 - t / 1.0, 2.2);
      if (i % 64 === 0) lp.set(200 + 3000 * k);
      let s = 0; [110, 165, 220].forEach((f, j) => { ph[j] += f * k / sr; s += 2 * (ph[j] % 1) - 1; });
      d[i] = lp(s) * Math.min(1, (1 - t) / 0.1);
    }
    normalize(d, 0.8);
  }],
  ['crowd', 3.2, (L, R, sr, n) => {
    for (const d of [L, R]) {
      const bands = [520, 760, 1100, 1500, 2100, 2900].map(f => ({ bp: BQ('bp', f * (0.9 + Math.random() * 0.2), 2.5, sr), fr: 0.6 + Math.random() * 2.4, ph: Math.random() * TAU }));
      for (let i = 0; i < n; i++) {
        const t = i / sr, swell = Math.min(1, t / 0.5) * (t > 2.2 ? Math.max(0, 1 - (t - 2.2) / 1) : 1); let s = 0;
        for (const b of bands) s += b.bp(nz()) * (0.6 + 0.4 * Math.sin(TAU * b.fr * t + b.ph));
        d[i] = s * swell;
      }
    }
    normalize(L, 0.7); normalize(R, 0.7);
  }, true]
];

// ---------------------------------------------------------------------
//  Clock: audio time when the context runs, a virtual clock otherwise
// ---------------------------------------------------------------------
const Clock = {
  virt: true, vb: 0, pb: performance.now() / 1000,
  now() {
    const c = AE.ctx;
    if (c && c.state === 'running') {
      if (this.virt) { const delta = c.currentTime - this.vnow(); this.virt = false; Music.shift(delta); }
      AE.live = AE.built;
      return c.currentTime;
    }
    if (!this.virt) { this.virt = true; this.vb = c ? c.currentTime : this.vnow(); this.pb = performance.now() / 1000; }
    AE.live = false;
    return this.vnow();
  },
  vnow() { return this.vb + performance.now() / 1000 - this.pb; }
};

// ---------------------------------------------------------------------
//  Instruments (live oscillators)
// ---------------------------------------------------------------------
const QUAL = { m7: [0, 3, 7, 10], m9: [0, 3, 7, 10, 14], maj7: [0, 4, 7, 11], maj9: [0, 4, 7, 11, 14], d7: [0, 4, 7, 10], d9: [0, 4, 7, 10, 14], d13: [0, 4, 10, 14, 21], m7b5: [0, 3, 6, 10], d7b9: [0, 4, 7, 10, 13], min: [0, 3, 7], maj: [0, 4, 7], m11: [0, 3, 7, 10, 17] };
function voicing(root, q, lo, hi) {
  const iv = QUAL[q] || QUAL.min, out = [];
  for (let k = iv.length > 4 ? 1 : 0; k < iv.length; k++) { let m = root + iv[k]; while (m < lo) m += 12; while (m > hi) m -= 12; out.push(m); }
  return out.sort((a, b) => a - b);
}
const fold = (m, lo, hi) => { while (m < lo) m += 12; while (m > hi) m -= 12; return m; };
const V = {
  o(type, f, t) { const o = AE.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); return o; },
  g(v) { const g = AE.ctx.createGain(); g.gain.value = v; return g; },
  rhodes(t, m, dur, vel, bright) {
    const c = AE.ctx, f = mtof(m), car = this.o('sine', f, t), mod = this.o('sine', f, t), tine = this.o('sine', f * 4.01, t);
    const mg = c.createGain(); mg.gain.setValueAtTime(f * (bright ? 2.4 : 1.5) * vel, t); mg.gain.exponentialRampToValueAtTime(f * 0.16 + 0.01, t + (bright ? 0.25 : 0.45));
    mod.connect(mg); mg.connect(car.frequency);
    const tg = c.createGain(); tg.gain.setValueAtTime(0.16 * vel, t); tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.1); tine.connect(tg);
    const g = c.createGain(), pk = 0.068 * vel;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pk, t + 0.006); g.gain.setTargetAtTime(pk * 0.55, t + 0.012, bright ? 0.22 : 0.38); g.gain.setTargetAtTime(0, t + dur, 0.09);
    car.connect(g); tg.connect(g); g.connect(AE.keysLP);
    AE.wobG.connect(car.detune);
    const e = t + dur + 0.6; car.start(t); mod.start(t); tine.start(t); car.stop(e); mod.stop(e); tine.stop(e);
  },
  piano(t, m, dur, vel) { this.rhodes(t, m, Math.min(dur, 0.9), vel * 1.1, true); },
  vibe(t, m, dur, vel) {
    const c = AE.ctx, f = mtof(m), a = this.o('sine', f, t), b = this.o('sine', f * 4, t), g = c.createGain(), gb = this.g(0.1);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.11 * vel, t + 0.004); g.gain.setTargetAtTime(0, t + 0.01, Math.max(0.25, dur * 0.6));
    a.connect(g); b.connect(gb); gb.connect(g); g.connect(AE.mel);
    const s = this.g(0.25); g.connect(s); s.connect(AE.dlySend);
    const e = t + dur * 2 + 1.2; a.start(t); b.start(t); a.stop(e); b.stop(e);
  },
  bell(t, m, dur, vel) {
    const c = AE.ctx, f = mtof(m), a = this.o('sine', f, t), b = this.o('sine', f * 2.005, t), d = this.o('triangle', f * 4.01, t);
    const g = c.createGain(), gb = c.createGain(), gd = c.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.12 * vel, t + 0.003); g.gain.setTargetAtTime(0, t + 0.005, 0.32);
    gb.gain.setValueAtTime(0.35, t); gb.gain.setTargetAtTime(0, t, 0.12); gd.gain.setValueAtTime(0.08, t); gd.gain.setTargetAtTime(0, t, 0.03);
    a.connect(g); b.connect(gb); gb.connect(g); d.connect(gd); gd.connect(g); g.connect(AE.mel);
    const s = this.g(0.4); g.connect(s); s.connect(AE.dlySend);
    const e = t + 1.8; a.start(t); b.start(t); d.start(t); a.stop(e); b.stop(e); d.stop(e);
  },
  pad(t, notes, dur, vel, strings) {
    const c = AE.ctx, lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = strings ? 1900 : 1150; lp.Q.value = 0.6;
    const g = c.createGain(), pk = (strings ? 0.022 : 0.02) * vel;
    g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(pk, t, strings ? 0.35 : 0.22); g.gain.setTargetAtTime(0, t + dur - 0.05, 0.3);
    lp.connect(g); g.connect(AE.duck); const s = this.g(0.55); g.connect(s); s.connect(AE.verbSend);
    let vib = null;
    if (strings) { vib = this.o('sine', 5.2, t); const vg = this.g(7); vib.connect(vg); vib._g = vg; }
    const e = t + dur + 1.6;
    for (const m of notes) for (const det of [-8, 8]) {
      const o = this.o('sawtooth', mtof(m), t); o.detune.value = det; if (vib) vib._g.connect(o.detune);
      o.connect(lp); o.start(t); o.stop(e);
    }
    if (vib) { vib.start(t); vib.stop(e); }
  },
  brass(t, notes, vel) {
    const c = AE.ctx, lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.2;
    lp.frequency.setValueAtTime(3600, t); lp.frequency.exponentialRampToValueAtTime(700, t + 0.22);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05 * vel, t + 0.012); g.gain.setTargetAtTime(0, t + 0.06, 0.12);
    lp.connect(g); g.connect(AE.inst); const s = this.g(0.4); g.connect(s); s.connect(AE.verbSend);
    for (const m of notes) for (const det of [-7, 6]) { const o = this.o('sawtooth', mtof(m), t); o.detune.value = det; o.connect(lp); o.start(t); o.stop(t + 0.7); }
  },
  bass(t, m, dur, vel, soft) {
    const c = AE.ctx, f = mtof(m), a = this.o('sine', f, t), b = this.o('triangle', f, t), g = c.createGain(), gb = this.g(soft ? 0.12 : 0.24);
    const pk = (soft ? 0.24 : 0.28) * vel;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pk, t + 0.006); g.gain.setTargetAtTime(pk * 0.6, t + 0.02, 0.16); g.gain.setTargetAtTime(0, t + dur, 0.05);
    a.connect(g); b.connect(gb); gb.connect(g); g.connect(AE.bassBus);
    const e = t + dur + 0.4; a.start(t); b.start(t); a.stop(e); b.stop(e);
  },
  funk(t, m, dur, vel) {
    const c = AE.ctx, f = mtof(m), a = this.o('sawtooth', f, t), sub = this.o('sine', f, t), lp = c.createBiquadFilter(), g = c.createGain(), gs = this.g(0.5);
    lp.type = 'lowpass'; lp.Q.value = 7; lp.frequency.setValueAtTime(2300, t); lp.frequency.exponentialRampToValueAtTime(320, t + 0.13);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.22 * vel, t + 0.004); g.gain.setTargetAtTime(0, t + dur * 0.6, 0.05);
    a.connect(lp); lp.connect(g); sub.connect(gs); gs.connect(g); g.connect(AE.bassBus);
    const e = t + dur + 0.3; a.start(t); sub.start(t); a.stop(e); sub.stop(e);
  },
  b808(t, m, dur, vel, glide) {
    const c = AE.ctx, f = mtof(m), o = this.o('sine', f * 2.4, t), g = c.createGain();
    o.frequency.exponentialRampToValueAtTime(f, t + 0.035);
    if (glide) { const gs = t + dur * 0.6; o.frequency.setValueAtTime(f, gs); o.frequency.exponentialRampToValueAtTime(mtof(glide), t + dur); }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9 * vel, t + 0.005); g.gain.setTargetAtTime(0.4 * vel, t + 0.05, 0.32); g.gain.setTargetAtTime(0.0001, t + dur, 0.035);
    o.connect(g); g.connect(AE.sat); o.start(t); o.stop(t + dur + 0.3);
  }
};

// ---------------------------------------------------------------------
//  Stations, progressions & patterns
// ---------------------------------------------------------------------
const PROGS = {
  boombap: [{ c: [[0, 'm9'], [5, 'm9'], [10, 'd9'], [3, 'maj7']] }, { c: [[0, 'm9'], [8, 'maj7'], [2, 'm7b5'], [7, 'd7b9']] }, { c: [[0, 'm11'], [0, 'm11'], [5, 'm9'], [7, 'd7b9']] }, { c: [[8, 'maj9'], [7, 'm7'], [0, 'm9'], [0, 'm9']] }],
  lofi: [{ c: [[5, 'maj9'], [4, 'm7'], [9, 'm9'], [7, 'd9']] }, { c: [[2, 'm9'], [7, 'd13'], [0, 'maj9'], [9, 'm9']] }, { c: [[0, 'maj9'], [9, 'm9'], [5, 'maj9'], [7, 'd9']] }],
  trap: [{ c: [[0, 'min'], [8, 'maj'], [3, 'maj'], [10, 'maj']] }, { c: [[0, 'min'], [5, 'min'], [8, 'maj'], [7, 'maj']] }, { c: [[0, 'min'], [1, 'maj'], [0, 'min'], [1, 'maj']] }, { c: [[0, 'min'], [0, 'min'], [8, 'maj'], [7, 'maj']] }],
  drill: [{ c: [[0, 'min'], [8, 'maj'], [5, 'min'], [7, 'maj']] }, { c: [[0, 'min'], [10, 'maj'], [8, 'maj'], [7, 'maj']] }, { c: [[0, 'min'], [3, 'maj'], [8, 'maj'], [7, 'maj']] }],
  gfunk: [{ c: [[0, 'm9'], [5, 'd9']], b: 2 }, { c: [[0, 'm7'], [5, 'd9'], [0, 'm7'], [10, 'd9']] }, { c: [[0, 'm9'], [0, 'm9'], [5, 'd9'], [7, 'm7']] }]
};
const FUNK = [[0, null, null, 0, null, null, 12, 10, null, null, 7, null, 0, null, 12, null], [0, null, 12, 0, null, null, null, 7, 10, null, 0, 12, null, null, 7, null], [0, null, null, null, 0, null, 3, 5, null, null, 7, null, null, 10, 12, null]];
const STYLES = {
  boombap: {
    name: 'Boom Bap 94.1', short: 'Boom bap', col: '#ffd23f', bpm: [86, 95], swing: [0.56, 0.61],
    kit: { kick: 'kick', kv: 0.95, snare: 'snare', sv: 0.8, hat: 'hat', hv: 0.33, perc: 'rim', pv: 0.32 },
    crackle: 0.5, keysLP: 3000, wobble: 6, keys: 'rhodes', pad: null, bass: 'bass', mel: 'vibe', melOct: 24, melGrid: 2, melDen: 0.34, melMax: 6,
    scale: [0, 2, 3, 5, 7, 10], fill: 'snare', progs: PROGS.boombap,
    kick: ['X......x..X.....', 'X.........X..x..', 'X..x......X.....', 'X......X..X..x..', 'X.x.......X.....'],
    snare: ['....X.......X...', '....X.......X..o', '....X..o....X...'],
    hat: ['x.x.x.x.x.x.x.x.', 'x.o.x.o.x.o.x.ox', 'x.xox.x.x.xox.x.'],
    ohat: ['..............x.', '................', '......x.........'],
    perc: ['................', '..o.......o.....', '.......o.......o'],
    keysR: [[[0, 6, 1], [10, 3, 0.75]], [[0, 14, 1]], [[0, 3, 1], [6, 3, 0.8], [10, 4, 0.9]]]
  },
  lofi: {
    name: 'Lo-Fi Orbit 87.9', short: 'Lo-fi', col: '#ff9ec7', bpm: [72, 84], swing: [0.58, 0.65],
    kit: { kick: 'kickSoft', kv: 0.85, snare: 'snareSoft', sv: 0.62, hat: 'hat', hv: 0.17, perc: 'shaker', pv: 0.22 },
    crackle: 1, keysLP: 2100, wobble: 15, keys: 'rhodes', pad: null, bass: 'sub', mel: 'bell', melOct: 24, melGrid: 2, melDen: 0.26, melMax: 8,
    scale: [0, 2, 4, 7, 9, 11], fill: null, strum: true, progs: PROGS.lofi,
    kick: ['X.......x.X.....', 'X......x..x.....', 'X.....x...X.....'],
    snare: ['....X.......X...', '....X......oX...'],
    hat: ['x.x.x.x.x.x.x.x.', 'x.o.x.o.x.o.x.o.'],
    ohat: ['................'],
    perc: ['.o.o.o.o.o.o.o.o', '..o...o...o...o.'],
    keysR: [[[0, 15, 1]], [[0, 7, 1], [8, 7, 0.7]]]
  },
  trap: {
    name: 'Trap Nebula 808', short: 'Trap', col: '#ff4b3e', bpm: [136, 148], swing: [0.5, 0.52],
    kit: { kick: 'kick', kv: 0.6, snare: 'clap', sv: 0.78, snare2: 'snare', sv2: 0.25, hat: 'hat', hv: 0.24, perc: 'snap', pv: 0.26 },
    crackle: 0, keysLP: 5000, wobble: 0, keys: null, pad: 'pad', bass: '808', mel: 'bell', melOct: 36, melGrid: 1, melDen: 0.42, melMax: 3,
    scale: [0, 2, 3, 5, 7, 8, 11], fill: 'roll', progs: PROGS.trap,
    kick: ['X.....x...X.....', 'X..x......X..x..', 'X.....X..x......', 'X......x..x.X...'],
    snare: ['........X.......', '........X.....o.'],
    hat: ['x.x.x.x.x.x.x.x.', 'xxx.x.x.xxx.x.x.', 'x.x.x.xrx.x.x.Rx', 'x.xRx.x.x.x.xTx.'],
    ohat: ['......x.........', '................'],
    perc: ['...........o....', '..o.......o.....'],
    keysR: [[]]
  },
  gfunk: {
    name: 'G-Funk Galaxy 104.5', short: 'G-funk', col: '#2ee6a6', bpm: [88, 96], swing: [0.52, 0.56],
    kit: { kick: 'kick', kv: 0.92, snare: 'snare', sv: 0.62, snare2: 'clap', sv2: 0.5, hat: 'hat', hv: 0.19, perc: 'shaker', pv: 0.22 },
    crackle: 0.15, keysLP: 3800, wobble: 3, keys: 'rhodes', pad: 'pad', bass: 'funk', mel: 'whistle', melOct: 36, melGrid: 2, melDen: 0.3, melMax: 8,
    scale: [0, 2, 3, 5, 7, 9, 10], fill: 'tom', progs: PROGS.gfunk,
    kick: ['X......x..x.....', 'X......x..x...x.', 'X..x...x..x.....'],
    snare: ['....X.......X...'],
    hat: ['xoxoxoxoxoxoxoxo', 'xoxoxoxoxoxoxoxx'],
    ohat: ['...x.......x....', '.......x.......x'],
    perc: ['....x.......x...', 'o.o.o.o.o.o.o.o.'],
    keysR: [[[2, 2, 0.9], [6, 2, 0.8], [10, 2, 0.9], [14, 2, 0.8]], [[0, 3, 1], [4, 2, 0.7], [8, 3, 0.9], [12, 2, 0.7]]]
  },
  drill: {
    name: 'Drill Sector 142', short: 'Drill', col: '#3ec6ff', bpm: [140, 144], swing: [0.5, 0.5],
    kit: { kick: 'kick', kv: 0.58, snare: 'snare', sv: 0.72, snare2: 'clap', sv2: 0.34, hat: 'hat', hv: 0.24, perc: 'rim', pv: 0.26 },
    crackle: 0, keysLP: 4200, wobble: 0, keys: 'piano', pad: 'strings', bass: '808', slide: true, mel: 'piano', melOct: 24, melGrid: 1, melDen: 0.3, melMax: 4,
    scale: [0, 2, 3, 5, 7, 8, 10], fill: 'roll', progs: PROGS.drill,
    kick: ['X.....X...X.....', 'X..x....X.....x.', 'X.....x.X.......'],
    snare: ['........X.....x.', '........X....x..'],
    hat: ['x..x..x.x..x..x.', 'x..x..x.x.x..xr.', 'x.x..x..x.x..x.T'],
    ohat: ['................'],
    perc: ['....o...........', '...........o....'],
    keysR: [[[0, 3, 1], [3, 3, 0.8], [6, 4, 0.9], [12, 3, 0.7]], [[0, 2, 1], [3, 2, 0.8], [6, 2, 0.8]]]
  }
};
const STATION_ORDER = ['boombap', 'lofi', 'trap', 'gfunk', 'drill'];
const TN = {
  a: ['Midnight', 'Golden', 'Cosmic', 'Zero-G', 'Velvet', 'Lunar', 'Solar', 'Stardust', 'Infinite', 'Hyper', 'Orbital', 'Galactic', 'Rocket', 'Nebula', 'Astro', 'Quasar', 'Supernova', 'Satellite', 'Gravity', 'Comet', 'Meteor', 'Plasma', 'Warp', 'Electric', 'Crystal', 'Chrome', 'Diamond', 'Smooth', 'Dusty', 'Late Night', 'Sunday', 'Uptown', 'Backspin', 'Low-End'],
  n: ['Flow', 'Bounce', 'Cypher', 'Drip', 'Hustle', 'Groove', 'Dreams', 'Season', 'Anthem', 'Swagger', 'Mission', 'Freestyle', 'Ride', 'Dynasty', 'Blueprint', 'Frequency', 'Vibes', 'Sessions', 'Theory', 'Signal', 'Transmission', 'Odyssey', 'Takeover', 'Hours', 'Diaries', 'Tapes', 'Motion', 'Breaks', 'Loops', 'Bars', 'Knock', 'Rotation'],
  f: ['MC', 'DJ', 'Lil', 'Big', 'Young', 'Astro', 'Kid', 'Queen', 'Lady', 'Doc', 'Professor', 'Captain', 'Baby'],
  l: ['Nova', 'Quasar', 'Comet', 'Orbit', 'Pulsar', 'Nebula', 'Flux', 'Vega', 'Rigel', 'Halley', 'Juno', 'Titan', 'Zenith', 'Eclipse', 'Vortex', 'Kepler', 'Sirius', 'Cassini', 'Luna', 'Photon', 'Parsec', 'Apollo', 'Saturn']
};
function parsePat(s) {
  const v = new Float32Array(16), r = new Uint8Array(16);
  for (let i = 0; i < 16; i++) {
    const ch = s[i] || '.';
    v[i] = ch === 'X' ? 1 : ch === 'x' ? 0.75 : ch === 'o' ? 0.42 : (ch === 'r' || ch === 'R' || ch === 'T') ? 0.7 : 0;
    r[i] = ch === 'r' ? 2 : ch === 'R' ? 3 : ch === 'T' ? 4 : 1;
  }
  return { v, r };
}
function makeTrack(sid, seed) {
  const sty = STYLES[sid], r = new RNG(hash3(seed | 0, 4049, sid.length * 31));
  const bpm = Math.round(r.r(sty.bpm[0], sty.bpm[1]));
  const prog = r.pick(sty.progs);
  const mel = () => {
    const out = [], len = sty.scale.length; let deg = r.i(2, len + 1);
    for (let s = 0; s < 32; s += sty.melGrid) {
      const w = s % 8 === 0 ? 1.6 : s % 4 === 0 ? 1.15 : 0.8;
      if (r.p(sty.melDen * w)) { deg = clamp(deg + r.pick([-2, -1, -1, 0, 1, 1, 2, 3, -3]), 0, len * 2); out.push({ s, deg, len: 1, v: r.r(0.7, 1) }); }
    }
    if (!out.length) out.push({ s: 0, deg: len, len: 4, v: 1 });
    for (let i = 0; i < out.length; i++) out[i].len = Math.max(1, Math.min((i + 1 < out.length ? out[i + 1].s : 32) - out[i].s, sty.melMax));
    return out;
  };
  const A = r.pick(TN.a), N = r.pick(TN.n), ty = r.i(0, 5);
  const name = ty === 0 ? `${N} in Zero-G` : ty === 1 ? `${A} ${N} (Remix)` : ty === 2 ? `${N} Pt. ${r.i(2, 3)}` : `${A} ${N}`;
  const artist = `${r.pick(TN.f)} ${r.pick(TN.l)}` + (r.p(0.2) ? ` ft. ${r.pick(TN.f)} ${r.pick(TN.l)}` : '');
  return {
    sid, sty, seed, bpm, name, artist,
    swing: r.r(sty.swing[0], sty.swing[1]),
    key: 36 + r.i(0, 11),
    prog: prog.c, bpc: prog.b || 1,
    kickA: parsePat(r.pick(sty.kick)).v, kickB: parsePat(r.pick(sty.kick)).v,
    snare: parsePat(r.pick(sty.snare)).v,
    hatA: parsePat(r.pick(sty.hat)), hatB: parsePat(r.pick(sty.hat)),
    ohat: parsePat(r.pick(sty.ohat)).v, perc: parsePat(r.pick(sty.perc)).v,
    keysR: r.pick(sty.keysR), funk: r.pick(FUNK),
    mel: mel(), mel2: mel(), answer: r.pick([-1, 1, 2]),
    dropout: [r.p(0.65), r.p(0.3), r.p(0.65), r.p(0.3)],
    fills: [r.p(0.7), r.p(0.5), r.p(0.8), r.p(0.6)],
    oct: r.p(0.5)
  };
}

// ---------------------------------------------------------------------
//  The sequencer
// ---------------------------------------------------------------------
const Music = {
  tr: null, sid: 'boombap', seed: 1, step: 0, nextT: 0, t0: 0, spb: 0.65, s16: 0.16, events: [], hook: null,
  intensity: 0, inten: 0, dropAt: 0, dropBars: 0, dropLen: 8, bars: 0, lat: 0.03, onTrack: null, wh: null,
  muffleOn: false, muted: false, crackSrc: null, playlist: null, autoNext: true,
  shift(d) { this.nextT += d; this.t0 += d; if (this.dropAt) this.dropAt += d; for (const e of this.events) e.t += d; },
  play(sid, seed, quiet) {
    const now = Clock.now();
    if (this.tr && AE.live && !quiet) AE.playBuf(AE.S.static, now, 0.35, 1, AE.sfx);
    this.stopWhistle(now + 0.05);
    this.sid = sid; this.seed = seed;
    const tr = this.tr = makeTrack(sid, seed), sty = tr.sty;
    this.spb = 60 / tr.bpm; this.s16 = this.spb / 4;
    const t = now + (quiet ? 0.08 : 0.3);
    this.nextT = t; this.t0 = t; this.step = 0; this.bars = 0;
    this.events.length = 0;
    if (AE.ctx) {
      AE.dly.delayTime.setValueAtTime(clamp(3 * this.s16, 0.05, 1.4), AE.ctx.currentTime);
      AE.keysLP.frequency.setTargetAtTime(sty.keysLP, AE.ctx.currentTime, 0.1);
      AE.wobG.gain.setTargetAtTime(sty.wobble, AE.ctx.currentTime, 0.1);
      this.setCrackle(sty.crackle);
    }
    if (sty.mel === 'whistle' && AE.live) this.startWhistle(t);
    if (this.onTrack) this.onTrack(tr);
  },
  setCrackle(level) {
    if (!AE.ctx || !AE.S.crackle) return;
    if (!this.crackSrc && AE.live) {
      const s = AE.ctx.createBufferSource(); s.buffer = AE.S.crackle; s.loop = true; s.connect(AE.crackG); s.start(); this.crackSrc = s;
    }
    AE.crackG.gain.setTargetAtTime(level * 0.16, AE.ctx.currentTime, 0.2);
  },
  startWhistle(t) {
    const c = AE.ctx, o = c.createOscillator(), vib = c.createOscillator(), vg = c.createGain(), g = c.createGain(), lp = c.createBiquadFilter();
    o.type = 'sine'; o.frequency.value = 440; vib.frequency.value = 5.6; vg.gain.value = 24; vib.connect(vg); vg.connect(o.detune);
    lp.type = 'lowpass'; lp.frequency.value = 3200; g.gain.value = 0;
    o.connect(lp); lp.connect(g); g.connect(AE.mel); const s = c.createGain(); s.gain.value = 0.3; g.connect(s); s.connect(AE.dlySend);
    o.start(t); vib.start(t); this.wh = { o, vib, g };
  },
  stopWhistle(t) {
    if (!this.wh) return;
    try { this.wh.g.gain.setTargetAtTime(0, t, 0.04); this.wh.o.stop(t + 0.4); this.wh.vib.stop(t + 0.4); } catch (e) { /* stopped */ }
    this.wh = null;
  },
  whistle(t, m, dur, vel) {
    if (!this.wh) return;
    const w = this.wh;
    w.o.frequency.setTargetAtTime(mtof(m), t, 0.035);
    w.g.gain.setTargetAtTime(0.13 * vel, t, 0.015);
    w.g.gain.setTargetAtTime(0, t + dur * 0.92, 0.04);
  },
  muffle(on) {
    this.muffleOn = on;
    if (!AE.ctx) return;
    AE.mLP.frequency.setTargetAtTime(on ? 750 : (this.muted ? 380 : 20000), AE.ctx.currentTime, 0.12);
  },
  setMute(on) {
    this.muted = on;
    if (!AE.ctx) return;
    const t = AE.ctx.currentTime;
    AE.mute.gain.setTargetAtTime(on ? 0.05 : 1, t, on ? 0.25 : 0.08);
    AE.mLP.frequency.setTargetAtTime(on ? 380 : (this.muffleOn ? 750 : 20000), t, 0.2);
  },
  nextBarTime() { const s = Math.ceil(this.step / 16) * 16; return this.nextT + (s - this.step) * this.s16; },
  nextGrid() { return this.nextT; },
  triggerDrop(len) {
    if (this.dropAt || this.dropBars > 0) return 0;
    const now = Clock.now();
    let tb = this.nextBarTime(); if (tb - now < this.spb * 1.5) tb += 16 * this.s16;
    this.dropAt = tb; this.dropLen = len || 8;
    if (AE.live) {
      const dur = tb - now, rd = AE.S.riser.duration;
      const s = AE.ctx.createBufferSource(); s.buffer = AE.S.riser; s.playbackRate.value = clamp(rd / dur, 0.5, 2);
      const g = AE.ctx.createGain(); g.gain.value = 0.5; s.connect(g); g.connect(AE.sfx); s.start(now);
      AE.mHP.frequency.cancelScheduledValues(now); AE.mHP.frequency.setValueAtTime(32, now);
      AE.mHP.frequency.exponentialRampToValueAtTime(900, tb - 0.02); AE.mHP.frequency.setValueAtTime(32, tb);
    }
    return tb;
  },
  beatErr(at) { const x = (at - this.t0) / this.spb; return (x - Math.round(x)) * this.spb; },
  beatPos() { return (Clock.now() - this.lat - this.t0) / this.spb; },
  update() {
    if (!this.tr) return;
    const now = Clock.now();
    if (AE.ctx) this.lat = clamp((AE.ctx.outputLatency || 0.015) + (AE.ctx.baseLatency || 0.01), 0, 0.25);
    if (this.nextT < now - 0.25) { this.nextT = now + 0.05; this.t0 = this.nextT - this.step * this.s16; }
    this.inten += (this.intensity - this.inten) * 0.04;
    if (this.tr.sty.mel === 'whistle' && !this.wh && AE.live) this.startWhistle(now + 0.05);
    let guard = 0;
    while (this.nextT < now + 0.14 && guard++ < 48) { this.scheduleStep(this.step, this.nextT); this.nextT += this.s16; this.step++; }
    if (this.events.length > 200) this.events.splice(0, this.events.length - 200);
  },
  consume(fn) {
    const now = Clock.now() - this.lat; let i = 0;
    while (i < this.events.length && this.events[i].t <= now) { const e = this.events[i++]; if (now - e.t < 0.35) fn(e); }
    if (i) this.events.splice(0, i);
  },
  scheduleStep(gs, t) {
    const tr = this.tr, sty = tr.sty, kit = sty.kit, st = gs & 15, bar = gs >> 4, S = AE.S, live = AE.live;
    const tt = t + ((st & 1) ? (tr.swing - 0.5) * 2 * this.s16 : 0);
    const pb = bar & 7, sec = (bar >> 3) & 3, hook = sec & 1, last = pb === 7, I = this.inten;
    const pre = last && !hook && tr.dropout[sec] && st >= 8;
    const ci = Math.floor(bar / tr.bpc) % tr.prog.length, ch = tr.prog[ci], croot = tr.key + ch[0];
    const ev = { t: tt, g: gs, st, bar, beat: (st & 3) === 0, down: st === 0, kick: 0, snare: 0, hat: 0, root: croot, q: ch[1], drop: 0, dropEnd: 0 };
    if (st === 0) {
      if (this.dropAt && t >= this.dropAt - this.s16 * 0.6) {
        this.dropAt = 0; this.dropBars = this.dropLen; ev.drop = 1;
        if (live) { AE.playBuf(S.impact, tt, 0.75, 1, AE.drums); AE.playBuf(S.crash, tt, 0.4, 1, AE.drums); Sfx.horn(tt + 0.02, 0.32); }
      } else if (this.dropBars > 0) { this.dropBars--; if (!this.dropBars) ev.dropEnd = 1; }
      if (gs > 0) this.bars++;
    }
    const dropOn = this.dropBars > 0;
    // ---- drums ----
    const kp = hook ? tr.kickB : tr.kickA;
    const kv = pre ? 0 : kp[st];
    if (kv) {
      ev.kick = kv;
      if (live) { AE.playBuf(S[kit.kick], tt, kv * kit.kv, 1, AE.drums); this.duckAt(tt); }
    }
    const sv = tr.snare[st];
    if (sv && !(pre && st > 9)) {
      ev.snare = sv;
      if (live) { AE.playBuf(S[kit.snare], tt, sv * kit.sv, 1, AE.drums, 0, 0.22); if (kit.snare2) AE.playBuf(S[kit.snare2], tt, sv * kit.sv2, 1, AE.drums, 0, 0.15); }
    }
    if (live && last && st >= 12 && sty.fill && tr.fills[sec]) {
      if (sty.fill === 'snare') AE.playBuf(S.snare, tt, 0.12 + (st - 12) * 0.08, 1.04, AE.drums);
      else if (sty.fill === 'tom' && (st === 12 || st === 14 || st === 15)) AE.playBuf(S.tom, tt, 0.4, st === 12 ? 1.3 : st === 14 ? 1.1 : 0.9, AE.drums);
      else if (sty.fill === 'roll' && st >= 14) for (let k = 0; k < 3; k++) AE.playBuf(S.snare, tt + k * this.s16 / 3, 0.18 + k * 0.07, 1.1, AE.drums);
    }
    const hp = hook ? tr.hatB : tr.hatA, hv = hp.v[st];
    if (hv && !(tr.ohat[st])) {
      ev.hat = hv;
      if (live) {
        const n = hp.r[st], vol = hv * kit.hv * (0.72 + 0.18 * I);
        for (let k = 0; k < n; k++) AE.playBuf(S[kit.hat], tt + k * this.s16 / n, vol * (n > 1 ? 0.6 + 0.4 * k / n : 1), 1, AE.drums, (st % 4 - 1.5) * 0.08);
      }
    }
    if (live) {
      if (tr.ohat[st]) AE.playBuf(S.ohat, tt, 0.13 * tr.ohat[st], 1, AE.drums, 0.15);
      if ((I > 0.6 || hook || dropOn) && tr.perc[st]) AE.playBuf(S[kit.perc], tt, tr.perc[st] * kit.pv, 1, AE.drums, -0.2);
      if (st === 0 && pb === 0 && bar > 0 && (hook || I > 1.2 || dropOn)) AE.playBuf(S.crash, tt, 0.26, 1, AE.drums);
      if (dropOn && (st & 1) && sty.fill !== 'roll') AE.playBuf(S.hat, tt, 0.12, 1.2, AE.drums);
      // ---- harmony ----
      if (sty.keys) for (const k of tr.keysR) if (k[0] === st) {
        const notes = voicing(croot + 12, ch[1], 55, 77);
        notes.forEach((m, i) => V[sty.keys](tt + (sty.strum ? i * 0.024 : 0), m, k[1] * this.s16, k[2] * (0.88 + Math.random() * 0.12)));
      }
      if (sty.pad && st === 0 && bar % tr.bpc === 0) V.pad(tt, voicing(croot + 12, ch[1], 52, 72), 16 * tr.bpc * this.s16, 1, sty.pad === 'strings');
      this.bassStep(tt, st, kv, croot, tr, bar, pre, kp);
      if (hook || I > 1.4 || dropOn) this.melStep(tt, gs, tr);
      if (dropOn && (st === 0 || st === 6 || st === 10)) V.brass(tt, voicing(croot + 12, ch[1], 58, 79), st === 0 ? 1 : 0.75);
    }
    // auto-advance through the playlist
    if (st === 0 && this.bars >= 72 && this.autoNext && !dropOn && !this.dropAt && pb === 0) { this.bars = 0; setTimeout(() => this.next(true), 0); }
    this.events.push(ev);
    if (this.hook) this.hook(ev);
  },
  bassStep(t, st, kv, root, tr, bar, pre, kp) {
    const sty = tr.sty; if (pre) return;
    if (sty.bass === '808') {
      if (!kv) return;
      let n = 1; while (n < 8 && st + n < 16 && !kp[st + n]) n++;
      if (st + n >= 16) n = 16 - st;
      let m = fold(root, 33, 44);
      if (tr.oct && st >= 12) m += 12;
      let glide = 0;
      if (sty.slide) {
        if (st + n >= 16) { const nx = tr.prog[Math.floor((bar + 1) / tr.bpc) % tr.prog.length]; const nm = fold(tr.key + nx[0], 33, 44); if (nm !== m) glide = nm; }
        else if (st === 6 || st === 10) glide = m + (Math.random() < 0.5 ? 12 : -5);
      }
      V.b808(t, m, n * this.s16 * 0.98, kv, glide);
    } else if (sty.bass === 'bass' || sty.bass === 'sub') {
      if (!kv) return;
      let n = 1; while (n < 8 && st + n < 16 && !kp[st + n]) n++;
      let m = fold(root, 36, 47); if (st === 14 && tr.oct) m += 12;
      V.bass(t, m, Math.min(n, sty.bass === 'sub' ? 6 : 3.5) * this.s16 * 0.92, kv, sty.bass === 'sub');
    } else if (sty.bass === 'funk') {
      const f = tr.funk[st]; if (f === null || f === undefined) return;
      V.funk(t, fold(root, 36, 47) + f, this.s16 * 1.7, st === 0 ? 1 : 0.8);
    }
  },
  melStep(t, gs, tr) {
    const sty = tr.sty, pos = gs % 64, m = ((gs >> 6) & 1) ? tr.mel2 : tr.mel, s32 = pos % 32, half = pos >= 32, len = sty.scale.length;
    for (let i = 0; i < m.length; i++) {
      const n = m[i]; if (n.s !== s32) continue;
      let deg = n.deg; if (half && i === m.length - 1) deg += tr.answer;
      deg = Math.max(0, deg);
      const midi = tr.key + sty.melOct + sty.scale[deg % len] + 12 * Math.floor(deg / len);
      const dur = n.len * this.s16;
      if (sty.mel === 'whistle') this.whistle(t, midi, dur, n.v); else V[sty.mel](t, midi, dur, n.v * 0.9);
    }
  },
  duckAt(t) {
    const g = AE.duck.gain;
    g.cancelScheduledValues(t); g.setValueAtTime(0.62, t); g.setTargetAtTime(1, t + 0.02, 0.1);
  },
  next(auto) {
    const list = this.playlist ? this.playlist(this.sid) : [this.seed];
    const i = list.indexOf(this.seed);
    this.play(this.sid, list[(i + 1) % list.length], auto);
  },
  chordTone(ev, i, oct) {
    const iv = QUAL[ev.q] || QUAL.min;
    return ev.root + iv[i % Math.min(4, iv.length)] + (oct || 24);
  }
};

// ---------------------------------------------------------------------
//  Sound effects
// ---------------------------------------------------------------------
const Sfx = {
  last: {},
  ok(name, lim) {
    if (!AE.live) return false;
    const t = AE.ctx.currentTime;
    if (this.last[name] && t - this.last[name] < lim) return false;
    this.last[name] = t; return AE.voices < 32;
  },
  play(name, v = 1, rate = 1, pan = 0, lim = 0.035) {
    if (!this.ok(name, lim)) return;
    const r = AE.playBuf(AE.S[name], AE.ctx.currentTime, v, rate, AE.sfx, pan);
    if (r) { AE.voices++; r.s.onended = () => { AE.voices--; }; }
  },
  at(name, t, v = 1, rate = 1, pan = 0) {
    if (!AE.live) return;
    const r = AE.playBuf(AE.S[name], t, v, rate, AE.sfx, pan);
    if (r) { AE.voices++; r.s.onended = () => { AE.voices--; }; }
  },
  tone(type, f0, f1, t, dur, vol, dest) {
    const c = AE.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.4);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || AE.sfx); o.start(t); o.stop(t + dur + 0.02);
  },
  shot(kind, midi, t) {
    if (!AE.live || AE.voices > 34) return;
    t = Math.max(t, AE.ctx.currentTime); const f = mtof(midi);
    if (kind === 'blaster') this.tone('triangle', f * 2, f, t, 0.11, 0.075);
    else if (kind === 'spread') { AE.playBuf(AE.S.snap, t, 0.3, 0.8, AE.sfx); AE.playBuf(AE.S.boomS, t, 0.14, 1.7, AE.sfx); }
    else if (kind === 'laser') this.tone('sawtooth', f * 2, f * 2, t, 0.06, 0.028);
    else if (kind === 'cannon') this.tone('sine', mtof(fold(midi, 36, 47)) * 3, mtof(fold(midi, 36, 47)), t, 0.32, 0.5, AE.sfxSat);
    else if (kind === 'missile') AE.playBuf(AE.S.whoosh, t, 0.12, 1.9, AE.sfx);
    else if (kind === 'woofer') AE.playBuf(AE.S.impact, t, 0.16, 1.5, AE.sfx);
  },
  kill(midi, t, vol) {
    if (!AE.live) return;
    t = Math.max(t, AE.ctx.currentTime); const f = mtof(midi);
    this.tone('sine', f, f, t, 0.32, vol || 0.09); this.tone('sine', f * 2, f * 2, t, 0.12, (vol || 0.09) * 0.4);
  },
  horn(t, v = 0.36) { // classic mixtape air horn: BWAAP-BWAP-BWAP-BWAAAP
    if (!AE.live) return; const c = AE.ctx; t = Math.max(t || 0, c.currentTime);
    [[0, 0.22], [0.27, 0.11], [0.41, 0.11], [0.55, 0.62]].forEach(([o, d]) => {
      const s = c.createBufferSource(), g = c.createGain(); s.buffer = AE.S.horn; s.connect(g); g.connect(AE.sfx);
      g.gain.setValueAtTime(v, t + o); g.gain.setTargetAtTime(0, t + o + d - 0.02, 0.012);
      s.start(t + o, 0.02, d + 0.05);
    });
  },
  scratch(t, segs, v = 0.42) { // baby scratch on the formant sample
    if (!AE.live || !AE.S.voxR) return; const c = AE.ctx; t = Math.max(t || 0, c.currentTime);
    const L = 0.15, sd = 0.07, n = segs || 4, len = AE.S.vox.duration;
    for (let i = 0; i < n; i++) {
      const fwd = i % 2 === 0, s = c.createBufferSource(), g = c.createGain(), rate = L / sd;
      s.buffer = fwd ? AE.S.vox : AE.S.voxR;
      s.playbackRate.setValueAtTime(rate * 0.55, t); s.playbackRate.linearRampToValueAtTime(rate * 1.45, t + sd * 0.5); s.playbackRate.linearRampToValueAtTime(rate * 0.55, t + sd);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.setValueAtTime(v, t + sd - 0.006); g.gain.linearRampToValueAtTime(0, t + sd);
      s.connect(g); g.connect(AE.sfx); s.start(t, fwd ? 0.06 : len - 0.06 - L, L * 1.6); s.stop(t + sd + 0.01);
      t += sd;
    }
  },
  ui() { this.play('blip', 0.35, 1, 0, 0.02); }
};
