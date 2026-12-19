// =====================================================================
//  MODELS — procedural 3D models, merged into one mesh with material groups
//  (designed nose toward -Z, baked to face +Z so Object3D.lookAt aims them)
// =====================================================================
const MAT = {}, GEO = {};
const K = { paint: 0, metal: 1, dark: 2, glass: 3, glow: 4, speaker: 5, vinyl: 6, emblem: 7, hazard: 8, vinylD: 9 };
const lin = h => new THREE.Color(h).convertSRGBToLinear();
function initMaterials() {
  const S = o => new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true }, o));
  MAT.paint = S({ metalness: 0.18, roughness: 0.42, map: TX.panel });
  MAT.metal = S({ metalness: 0.92, roughness: 0.24 });
  MAT.dark = S({ metalness: 0.45, roughness: 0.62 });
  MAT.glass = S({ metalness: 0.95, roughness: 0.06, envMapIntensity: 1.6 });
  MAT.glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  MAT.speaker = S({ metalness: 0.3, roughness: 0.55, map: TX.speaker });
  MAT.vinyl = S({ metalness: 0.4, roughness: 0.3, map: TX.vinyl, transparent: true, alphaTest: 0.5 });
  MAT.emblem = S({ metalness: 0.2, roughness: 0.5, map: TX.emblem, transparent: true, alphaTest: 0.4, polygonOffset: true, polygonOffsetFactor: -2 });
  MAT.hazard = S({ metalness: 0.2, roughness: 0.5, map: TX.hazard });
  MAT.vinylD = S({ metalness: 0.5, roughness: 0.28, map: TX.vinylDark, transparent: true, alphaTest: 0.5 });
  MAT.std = [MAT.paint, MAT.metal, MAT.dark, MAT.glass, MAT.glow, MAT.speaker, MAT.vinyl, MAT.emblem, MAT.hazard, MAT.vinylD];
  MAT.flashM = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  MAT.flashRed = new THREE.MeshBasicMaterial({ color: 0xff6a6a, toneMapped: false });
  MAT.flash = MAT.std.map(() => MAT.flashM);
  MAT.flashR = MAT.std.map(() => MAT.flashRed);
  MAT.rock = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.05, roughness: 0.92, flatShading: true });
  MAT.add = (col, op) => new THREE.MeshBasicMaterial({ color: col, map: TX.glow, transparent: true, opacity: op === undefined ? 1 : op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  // shared primitives
  GEO.box = new THREE.BoxGeometry(1, 1, 1);
  GEO.cyl = new THREE.CylinderGeometry(1, 1, 1, 20, 1);
  GEO.cyl32 = new THREE.CylinderGeometry(1, 1, 1, 32, 1);
  GEO.cyl8 = new THREE.CylinderGeometry(1, 1, 1, 8, 1);
  GEO.cone = new THREE.ConeGeometry(1, 1, 16);
  GEO.cone6 = new THREE.ConeGeometry(1, 1, 6);
  GEO.sph = new THREE.SphereGeometry(1, 24, 16);
  GEO.sphLo = new THREE.SphereGeometry(1, 12, 8);
  GEO.hemi = new THREE.SphereGeometry(1, 24, 12, 0, TAU, 0, PI / 2);
  GEO.ico = new THREE.IcosahedronGeometry(1, 0);
  GEO.ico1 = new THREE.IcosahedronGeometry(1, 1);
  GEO.oct = new THREE.OctahedronGeometry(1, 0);
  GEO.tet = new THREE.TetrahedronGeometry(1, 0);
  GEO.torus = new THREE.TorusGeometry(1, 0.12, 8, 32);
  GEO.torusF = new THREE.TorusGeometry(1, 0.3, 6, 10);
  GEO.circle = new THREE.CircleGeometry(1, 40);
  GEO.plane = new THREE.PlaneGeometry(1, 1);
  GEO.ring = new THREE.RingGeometry(0.82, 1, 48, 1);
}

// free a one-off model's own geometry (shared primitives and cached enemy models are kept)
function disposeObj(o) {
  if (!o) return;
  const shared = new Set(Object.values(GEO));
  for (const m of Object.values(Models.cache)) m.traverse(x => { if (x.geometry) shared.add(x.geometry); });
  o.traverse(x => { if (x.isMesh && x.geometry && !shared.has(x.geometry)) x.geometry.dispose(); });
  if (o.parent) o.parent.remove(o);
}
// ---- geometry merge ----
const _NI = new WeakMap();
function ni(g) { let r = _NI.get(g); if (!r) { r = g.index ? g.toNonIndexed() : g; if (!r.attributes.normal) r.computeVertexNormals(); _NI.set(g, r); } return r; }
function mergeParts(parts, flip) {
  parts.sort((a, b) => a.k - b.k);
  const FL = flip ? new THREE.Matrix4().makeRotationY(PI) : null;
  let n = 0; for (const p of parts) n += ni(p.g).attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  const geo = new THREE.BufferGeometry(), nm = new THREE.Matrix3(), v = new THREE.Vector3();
  let o = 0, gs = 0, gk = -1;
  for (const p of parts) {
    if (p.k !== gk) { if (gk >= 0) geo.addGroup(gs, o - gs, gk); gk = p.k; gs = o; }
    const m = FL ? p.m.clone().premultiply(FL) : p.m;
    const g = ni(p.g), Pp = g.attributes.position, Nn = g.attributes.normal, U = g.attributes.uv, c = Pp.count;
    nm.getNormalMatrix(m); const flipW = m.determinant() < 0;
    for (let i = 0; i < c; i++) {
      let j = i; if (flipW) { const t = i % 3; j = t === 1 ? i + 1 : t === 2 ? i - 1 : i; }
      const q = (o + i) * 3;
      v.fromBufferAttribute(Pp, j).applyMatrix4(m); pos[q] = v.x; pos[q + 1] = v.y; pos[q + 2] = v.z;
      v.fromBufferAttribute(Nn, j).applyMatrix3(nm).normalize(); nor[q] = v.x; nor[q + 1] = v.y; nor[q + 2] = v.z;
      col[q] = p.c.r; col[q + 1] = p.c.g; col[q + 2] = p.c.b;
      if (U) { uv[(o + i) * 2] = U.getX(j) * (p.uvs || 1); uv[(o + i) * 2 + 1] = U.getY(j) * (p.uvs || 1); }
    }
    o += c;
  }
  if (gk >= 0) geo.addGroup(gs, o - gs, gk);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.computeBoundingSphere();
  return geo;
}
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _sc = new THREE.Vector3();
function TRS(p, r, s) {
  _e.set(r ? r[0] : 0, r ? r[1] : 0, r ? r[2] : 0); _q.setFromEuler(_e);
  if (s === undefined) _sc.set(1, 1, 1); else if (typeof s === 'number') _sc.set(s, s, s); else _sc.set(s[0], s[1], s[2]);
  return new THREE.Matrix4().compose(_p.set(p ? p[0] : 0, p ? p[1] : 0, p ? p[2] : 0), _q, _sc);
}
// ordered rotations: rots = [['x', a], ['z', b]] applied first to last
function TR(p, rots, s) {
  const m = new THREE.Matrix4();
  if (s !== undefined) { if (typeof s === 'number') m.makeScale(s, s, s); else m.makeScale(s[0], s[1], s[2]); }
  const r = new THREE.Matrix4();
  for (const [ax, a] of rots) { r['makeRotation' + ax.toUpperCase()](a); m.premultiply(r); }
  m.premultiply(r.makeTranslation(p[0], p[1], p[2]));
  return m;
}
class MB {
  constructor() { this.parts = []; }
  add(g, k, col, p, r, s, uvs) { this.parts.push({ g, k, c: lin(col), m: TRS(p, r, s), uvs }); return this; }
  mat(g, k, col, m) { this.parts.push({ g, k, c: lin(col), m }); return this; }
  // add a part and its mirror across the YZ plane
  sym(g, k, col, p, r, s) { const m = TRS(p, r, s); this.parts.push({ g, k, c: lin(col), m }, { g, k, c: lin(col), m: new THREE.Matrix4().makeScale(-1, 1, 1).multiply(m) }); return this; }
  symM(g, k, col, m) { this.parts.push({ g, k, c: lin(col), m }, { g, k, c: lin(col), m: new THREE.Matrix4().makeScale(-1, 1, 1).multiply(m) }); return this; }
  geo(flip = true) { return mergeParts(this.parts, flip); }
  mesh(flip = true, mats) { return new THREE.Mesh(this.geo(flip), mats || MAT.std); }
}
// chain of torus links along a segment
function chain(mb, a, b, n, col, size) {
  const d = new THREE.Vector3().subVectors(b, a), len = d.length(); d.normalize();
  const up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3().crossVectors(d, up).normalize(), up2 = new THREE.Vector3().crossVectors(side, d).normalize();
  for (let i = 0; i < n; i++) {
    const p = a.clone().addScaledVector(d, len * (i + 0.5) / n), e2 = i % 2 ? side : up2, nrm = new THREE.Vector3().crossVectors(d, e2);
    const m = new THREE.Matrix4().makeBasis(d, e2, nrm).multiply(new THREE.Matrix4().makeScale(size * 1.5, size, size));
    m.setPosition(p);
    mb.mat(GEO.torusF, K.metal, col, m);
  }
}
const SHAPES = {
  fuselage(L) {
    const s = new THREE.Shape();
    s.moveTo(3.4 * L, -0.02);
    s.bezierCurveTo(2.6 * L, 0.18, 1.6 * L, 0.36, 0.9 * L, 0.44);
    s.lineTo(-1.8 * L, 0.52);
    s.bezierCurveTo(-2.4 * L, 0.52, -2.9 * L, 0.4, -3.0 * L, 0.18);
    s.lineTo(-3.0 * L, -0.28);
    s.bezierCurveTo(-2.4 * L, -0.42, -1.0 * L, -0.46, 0.8 * L, -0.42);
    s.bezierCurveTo(1.8 * L, -0.36, 2.8 * L, -0.2, 3.4 * L, -0.02);
    return s;
  },
  wing(span, sweep) {
    const s = new THREE.Shape();
    s.moveTo(0, 1.1); s.lineTo(span * 0.97, 0.55 - sweep); s.lineTo(span, -0.45 - sweep); s.lineTo(0, -1.3); s.closePath();
    return s;
  },
  fin() { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(1.15, 0); s.lineTo(0.95, 0.9); s.lineTo(0.45, 0.95); s.closePath(); return s; },
  blade(len, w) { const s = new THREE.Shape(); s.moveTo(0, -w); s.lineTo(len, -w * 0.25); s.lineTo(len * 1.08, 0); s.lineTo(len, w * 0.3); s.lineTo(0, w); s.closePath(); return s; }
};
const extrude = (shape, depth, bevel, segs) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: segs || 3, curveSegments: 14 });

// ---------------------------------------------------------------------
//  Player ships and paint jobs
// ---------------------------------------------------------------------
const PAINTS = {
  classic: { name: 'Studio Classic', a: '#f4ead2', b: '#ff4b3e', c: '#ffd23f', pod: '#1d1a22', glass: '#1d6fae', glowC: '#3ec6ff', cost: 0 },
  midnight: { name: 'Midnight Mix', a: '#24203a', b: '#8a5cff', c: '#3ec6ff', pod: '#121018', glass: '#7d3cff', glowC: '#b07bff', cost: 400 },
  goldchain: { name: 'Gold Chain', a: '#e8b53a', b: '#16131c', c: '#fff3dc', pod: '#16131c', glass: '#2a2418', glowC: '#ffd23f', cost: 700 },
  graffiti: { name: 'Graffiti Wall', a: '#2ee6a6', b: '#ff5fa2', c: '#ffd23f', pod: '#1d1a22', glass: '#0b5a6e', glowC: '#ff5fa2', cost: 900 },
  chrome: { name: 'Chrome Dome', a: '#c9ccd6', b: '#2b59ff', c: '#ff4b3e', pod: '#2a2c33', glass: '#101820', glowC: '#ffffff', cost: 1400, metal: true }
};
const SHIPS = {
  boombox: { name: 'Boombox Wing', blurb: 'All-rounder with twin speaker pods. Balanced shield and speed.', L: 1, W: 1.1, pod: 0.62, span: 2.9, sweep: 0, hp: 100, speed: 1, agility: 1, bombs: 3, cost: 0 },
  dart: { name: 'Mixtape Dart', blurb: 'Slim interceptor. Faster and sharper turns, lighter shield.', L: 1.18, W: 0.85, pod: 0.46, span: 2.5, sweep: 0.35, hp: 80, speed: 1.12, agility: 1.25, bombs: 3, cost: 1200 },
  hauler: { name: 'Sub Hauler', blurb: 'Heavy flyer with a roof subwoofer. Tough shield, bigger bombs.', L: 0.95, W: 1.45, pod: 0.8, span: 2.6, sweep: -0.1, hp: 135, speed: 0.92, agility: 0.85, bombs: 5, cost: 1800 }
};
const Models = {
  cache: {},
  ship(kind, paintId) {
    const S = SHIPS[kind] || SHIPS.boombox, Pt = PAINTS[paintId] || PAINTS.classic, L = S.L, W = S.W;
    const grp = new THREE.Group(), inner = new THREE.Group(), mb = new MB();
    inner.rotation.y = PI; grp.add(inner);
    const A = Pt.a, B = Pt.b, C = Pt.c, bodyK = Pt.metal ? K.metal : K.paint;
    // fuselage
    mb.mat(extrude(SHAPES.fuselage(L), W, 0.14), bodyK, A, TR([-W / 2, 0, 0], [['y', PI / 2]]));
    // racing stripes over the spine
    mb.add(GEO.box, K.paint, B, [0.22, 0.6, -0.3], [0.02, 0, 0], [0.16, 0.06, 3.4 * L]);
    mb.add(GEO.box, K.paint, B, [-0.22, 0.6, -0.3], [0.02, 0, 0], [0.16, 0.06, 3.4 * L]);
    mb.add(GEO.box, K.paint, C, [0, 0.61, -0.3], [0.02, 0, 0], [0.1, 0.06, 3.4 * L]);
    // canopy + boombox handle roll bar
    mb.add(GEO.hemi, K.glass, Pt.glass, [0, 0.38, -0.35 * L], 0, [0.5 * W / 1.1, 0.48, 1.35 * L]);
    mb.add(new THREE.TorusGeometry(0.74 * W / 1.1, 0.075, 10, 28, PI), K.metal, '#e9e9f0', [0, 0.42, 0.62 * L]);
    mb.sym(GEO.cyl, K.metal, '#e9e9f0', [0.74 * W / 1.1, 0.36, 0.62 * L], 0, [0.09, 0.16, 0.09]);
    // side intakes and underglow
    mb.sym(GEO.box, K.dark, '#1a1820', [0.66 * W / 1.1 + 0.04, -0.08, -0.4], [0, 0.06, 0], [0.18, 0.3, 1.0]);
    mb.add(GEO.box, K.glow, Pt.glowC, [0, -0.49, 0.2], 0, [0.5 * W, 0.03, 3.6 * L]);
    // wings
    const wing = extrude(SHAPES.wing(S.span, S.sweep), 0.12, 0.06, 2);
    mb.symM(wing, bodyK, A, TR([0.5 * W, -0.2, 0.1], [['x', -PI / 2], ['z', -0.1]]));
    mb.sym(GEO.box, K.paint, B, [1.65, -0.02, -0.55], [0, 0.2 + S.sweep * 0.1, -0.1], [2.1, 0.05, 0.22]);
    // chains along the leading edges
    chain(mb, new THREE.Vector3(0.75 * W, -0.08, -1.1), new THREE.Vector3(S.span * 0.95, -0.3, -0.55 + S.sweep), 10, '#ffcd3c', 0.075);
    chain(mb, new THREE.Vector3(-0.75 * W, -0.08, -1.1), new THREE.Vector3(-S.span * 0.95, -0.3, -0.55 + S.sweep), 10, '#ffcd3c', 0.075);
    // guns
    mb.sym(GEO.cyl, K.metal, '#cfd2da', [1.45, -0.34, -0.75], [PI / 2, 0, 0], [0.075, 1.2, 0.075]);
    mb.sym(GEO.sphLo, K.glow, '#7dff9a', [1.45, -0.34, -1.38], 0, 0.07);
    // engines
    mb.sym(GEO.cyl, K.metal, '#55565e', [0.42 * W / 1.1 + 0.02, 0.04, 2.55 * L], [PI / 2, 0, 0], [0.3, 1.25, 0.3]);
    mb.sym(GEO.torus, K.metal, '#d8d8e0', [0.42 * W / 1.1 + 0.02, 0.04, 3.17 * L], 0, [0.3, 0.3, 0.6]);
    mb.sym(GEO.circle, K.glow, Pt.glowC, [0.42 * W / 1.1 + 0.02, 0.04, 3.19 * L], [0, PI, 0], 0.25);
    // V-tail
    const fin = extrude(SHAPES.fin(), 0.07, 0.03, 2);
    mb.symM(fin, K.paint, B, TR([0.32, 0.42, 1.55 * L], [['y', -PI / 2], ['z', -0.42]]));
    // boombox antenna
    mb.add(GEO.cyl8, K.metal, '#e0e0e8', [-0.32, 0.95, 1.95 * L], [-0.55, 0, 0.2], [0.03, 1.3, 0.03]);
    mb.add(GEO.sphLo, K.glow, '#ff4b3e', [-0.45, 1.5, 2.3 * L], 0, 0.07);
    // nav lights
    mb.add(GEO.sphLo, K.glow, '#ff3355', [-(S.span + 0.05), -0.3, 0.6], 0, 0.06);
    mb.add(GEO.sphLo, K.glow, '#33ff88', [S.span + 0.05, -0.3, 0.6], 0, 0.06);
    if (kind === 'hauler') {
      mb.add(GEO.cyl32, K.dark, Pt.pod, [0, 0.85, 1.0], 0, [0.62, 0.42, 0.62]);
      mb.add(GEO.circle, K.speaker, '#ffffff', [0, 1.065, 1.0], [-PI / 2, 0, 0], 0.55);
      mb.add(GEO.torus, K.metal, '#e9e9f0', [0, 1.06, 1.0], [PI / 2, 0, 0], [0.58, 0.58, 0.6]);
    }
    if (kind === 'dart') {
      mb.add(GEO.cone, K.metal, '#e0e0e8', [0, -0.02, -3.75], [-PI / 2, 0, 0], [0.09, 0.8, 0.09]);
    }
    const body = mb.mesh(false); inner.add(body);
    // decals
    const dec = new THREE.MeshStandardMaterial({ map: TX.decal('CYPHERWING', { col: Pt.b === '#16131c' ? '#16131c' : '#fff3dc', stroke: '#16131c', lw: 8, size: 64 }), transparent: true, alphaTest: 0.3, polygonOffset: true, polygonOffsetFactor: -2, metalness: 0.2, roughness: 0.5 });
    for (const sgn of [1, -1]) {
      const d = new THREE.Mesh(GEO.plane, dec); d.scale.set(2.5 * L, 0.62, 1);
      d.position.set(sgn * (W / 2 + 0.145), 0.02, -0.55 * L); d.rotation.y = sgn * PI / 2; inner.add(d);
    }
    // speaker pods (pulse with the kick)
    const pods = [];
    for (const sgn of [1, -1]) {
      const pm = new MB(), r = S.pod;
      pm.add(GEO.cyl32, K.dark, Pt.pod, [0, 0, 0], [PI / 2, 0, 0], [r, 1.9, r]);
      pm.add(GEO.circle, K.speaker, '#ffffff', [0, 0, -0.955], [0, PI, 0], r * 0.92);
      pm.add(GEO.torus, K.metal, '#ececf2', [0, 0, -0.95], 0, [r * 0.97, r * 0.97, 0.8]);
      pm.add(GEO.torus, K.metal, '#ececf2', [0, 0, 0.95], 0, [r * 0.9, r * 0.9, 0.6]);
      pm.add(GEO.circle, K.glow, Pt.glowC, [0, 0, 0.96], 0, r * 0.6);
      pm.add(GEO.box, K.paint, C, [0, r + 0.02, 0.1], 0, [0.12, 0.08, 1.6]);
      pm.add(GEO.box, K.paint, B, [0, r * 0.7, 0.55], [0.4, 0, 0], [0.06, 0.5, 0.7]);
      const pod = pm.mesh(false); pod.position.set(sgn * (S.span + 0.05), -0.35, 0.05);
      inner.add(pod); pods.push(pod);
    }
    // engine flames
    const flames = [];
    for (const sgn of [1, -1]) {
      for (const [sz, col, op] of [[1.1, Pt.glowC, 0.85], [0.55, '#ffffff', 1]]) {
        const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.glow, color: col, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: op, toneMapped: false }));
        f.position.set(sgn * (0.42 * W / 1.1 + 0.02), 0.04, 3.45 * L); f.scale.setScalar(sz); f.userData.base = sz; inner.add(f); flames.push(f);
      }
    }
    grp.userData = { pods, flames, body, kind, paint: paintId, guns: [new THREE.Vector3(1.45, -0.34, 1.45), new THREE.Vector3(-1.45, -0.34, 1.45)], podR: S.pod };
    return grp;
  },
  // first-person cockpit, built in camera space (looking down -Z)
  cockpit(paintId) {
    const Pt = PAINTS[paintId] || PAINTS.classic, g = new THREE.Group(), mb = new MB();
    const frame = '#1b1922', trim = Pt.b, tilt = 0.62;
    // canopy frame: slim pillars, a top spine and a rear hoop
    mb.add(GEO.box, K.dark, frame, [0, 0.7, -0.75], [0.42, 0, 0], [0.04, 0.025, 1.5]);
    for (const s of [1, -1]) {
      mb.mat(GEO.box, K.dark, frame, TR([s * 0.74, 0.06, -0.98], [['z', s * 0.42], ['x', 0.22]], [0.035, 1.35, 0.035]));
      mb.mat(GEO.box, K.paint, trim, TR([s * 0.755, 0.06, -0.975], [['z', s * 0.42], ['x', 0.22]], [0.012, 1.3, 0.04]));
      // side sills with a little speaker each
      mb.add(GEO.box, K.dark, '#23202a', [s * 0.92, -0.44, -0.45], [0, 0, s * 0.35], [0.36, 0.08, 1.2]);
      mb.add(GEO.cyl32, K.dark, '#121016', [s * 0.86, -0.4, -0.62], [0, 0, s * 0.35], [0.1, 0.03, 0.1]);
      mb.add(GEO.circle, K.speaker, '#ffffff', [s * 0.855, -0.384, -0.62], [-PI / 2, 0, s * 0.35], 0.095);
    }
    // dashboard console, tilted toward the pilot; ON(x, up, h) places things on its top face
    const C0 = new THREE.Vector3(0, -0.52, -0.8), NRM = new THREE.Vector3(0, Math.cos(tilt), Math.sin(tilt)), UPS = new THREE.Vector3(0, Math.sin(tilt), -Math.cos(tilt));
    const ON = (x, up, h) => [x, C0.y + NRM.y * h + UPS.y * up, C0.z + NRM.z * h + UPS.z * up];
    mb.mat(GEO.box, K.dark, '#1c1a22', TR(ON(0, 0, 0), [['x', tilt]], [1.3, 0.05, 0.34]));
    mb.mat(GEO.box, K.paint, Pt.a, TR(ON(0, 0.175, 0.01), [['x', tilt]], [1.32, 0.03, 0.025]));
    mb.mat(GEO.box, K.dark, '#121016', TR(ON(0, 0.2, 0.06), [['x', tilt - 0.9]], [1.32, 0.02, 0.12]));
    mb.mat(GEO.box, K.dark, '#141218', TR([0, -0.66, -0.6], [['x', 0.1]], [1.5, 0.18, 0.4]));
    // screen bezels
    mb.mat(GEO.box, K.metal, '#4a4852', TR(ON(-0.33, 0.01, 0.031), [['x', tilt]], [0.46, 0.012, 0.25]));
    mb.mat(GEO.box, K.metal, '#4a4852', TR(ON(0.33, 0.01, 0.031), [['x', tilt]], [0.27, 0.012, 0.25]));
    mb.mat(GEO.box, K.metal, '#4a4852', TR(ON(0, 0.1, 0.031), [['x', tilt]], [0.17, 0.012, 0.08]));
    // switches that blink on the beat
    for (let i = 0; i < 6; i++) mb.mat(GEO.box, K.glow, ['#ff4b3e', '#ffd23f', '#2ee6a6', '#3ec6ff', '#ff5fa2', '#ffd23f'][i], TR(ON(-0.07 + i * 0.028, -0.06, 0.035), [['x', tilt]], [0.014, 0.018, 0.014]));
    for (let i = 0; i < 4; i++) mb.mat(GEO.cyl, K.metal, '#d8d8e0', TR(ON(-0.045 + i * 0.03, -0.12, 0.04), [['x', tilt]], [0.008, 0.03, 0.008]));
    // control stick
    mb.add(GEO.cyl, K.metal, '#6a6a72', [0, -0.8, -0.42], [0.5, 0, 0], [0.022, 0.35, 0.022]);
    mb.add(GEO.sph, K.dark, '#16131c', [0, -0.65, -0.5], 0, [0.045, 0.07, 0.045]);
    mb.add(GEO.sphLo, K.glow, '#ff4b3e', [0, -0.595, -0.51], 0, 0.018);
    const shell = mb.mesh(false); g.add(shell);
    // live screens lying on the console
    const scr = (tex, w, h, pos) => { const m = new THREE.Mesh(GEO.plane, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); m.scale.set(w, h, 1); m.position.fromArray(pos); m.rotation.x = tilt - PI / 2; g.add(m); return m; };
    scr(Screens.eq, 0.42, 0.21, ON(-0.33, 0.01, 0.039));
    scr(Screens.rad, 0.23, 0.21, ON(0.33, 0.01, 0.039));
    scr(Screens.lcd, 0.15, 0.06, ON(0, 0.1, 0.039));
    // hanging chain + vinyl medallion (a pendulum)
    const pend = new THREE.Group(); pend.position.set(0.2, 0.64, -0.92);
    const cm = new MB();
    chain(cm, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -0.3, 0), 9, '#ffcd3c', 0.02);
    cm.add(GEO.cyl32, K.metal, '#ffcd3c', [0, -0.35, 0], [PI / 2, 0, 0], [0.06, 0.012, 0.06]);
    cm.add(GEO.circle, K.vinyl, '#ffffff', [0, -0.35, 0.008], 0, 0.054);
    pend.add(cm.mesh(false)); g.add(pend);
    g.userData = { pend, shell };
    return g;
  }
};

// ---------------------------------------------------------------------
//  The Mute's fleet
// ---------------------------------------------------------------------
const MC = { hull: '#9aa2b4', hull2: '#c0c6d2', dark: '#2a2c36', red: '#e0283c', glow: '#ff2a4a', glow2: '#ff7a3c' };
Object.assign(Models, {
  get(id) {
    let m = this.cache[id];
    if (!m) {
      m = this.cache[id] = this['m_' + id]();
      // Object3D.clone() deep-copies userData through JSON, so remember sub-object references by name
      const refs = m.userData.__refs = [];
      for (const [k, v] of Object.entries(m.userData)) if (v && v.isObject3D) { v.name = 'ud_' + k; refs.push(k); }
    }
    return m;
  },
  inst(id) {
    const src = this.get(id), refs = src.userData.__refs, live = {};
    for (const k of refs) { live[k] = src.userData[k]; delete src.userData[k]; }
    const c = src.clone();
    for (const k of refs) { src.userData[k] = live[k]; c.userData[k] = c.getObjectByName('ud_' + k); }
    return c;
  },
  m_mite() {
    const mb = new MB();
    mb.add(GEO.oct, K.paint, MC.hull, [0, 0, 0], 0, [0.6, 0.34, 1.45]);
    mb.add(GEO.box, K.dark, MC.dark, [0, 0.2, 0.15], 0, [0.4, 0.12, 1.0]);
    mb.sym(GEO.box, K.paint, MC.red, [0.8, 0, 0.35], [0, 0.55, 0], [1.5, 0.06, 0.5]);
    mb.sym(GEO.box, K.dark, MC.dark, [1.4, 0.12, 0.6], [0, 0.55, 0], [0.1, 0.3, 0.5]);
    mb.add(GEO.sphLo, K.glow, MC.glow, [0, 0.14, -0.95], 0, [0.2, 0.12, 0.25]);
    mb.add(GEO.circle, K.glow, MC.glow2, [0, 0, 1.35], 0, 0.22);
    mb.add(GEO.circle, K.emblem, '#ffffff', [0, 0.275, 0.2], [-PI / 2, 0, 0], 0.26);
    const g = new THREE.Group(); g.add(mb.mesh()); g.userData.r = 1.6; return g;
  },
  m_drone() {
    const mb = new MB();
    mb.add(GEO.sph, K.metal, '#3a3d48', [0, 0, 0], 0, 0.8);
    mb.add(GEO.torus, K.paint, MC.red, [0, 0, 0], [PI / 2, 0, 0], [0.84, 0.84, 1]);
    mb.add(GEO.hemi, K.glow, MC.glow, [0, 0, -0.66], [-PI / 2, 0, 0], [0.42, 0.18, 0.42]);
    mb.add(GEO.sphLo, K.dark, '#08070a', [0, 0, -0.82], 0, 0.14);
    mb.add(GEO.cyl8, K.dark, MC.dark, [0, 0.95, 0], 0, [0.06, 0.5, 0.06]);
    mb.add(GEO.sphLo, K.glow, MC.glow2, [0, 1.22, 0], 0, 0.08);
    const g = new THREE.Group(); g.add(mb.mesh());
    const rm = new MB();
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * TAU + PI / 4, x = Math.cos(a) * 1.25, y = Math.sin(a) * 1.25;
      rm.add(GEO.box, K.dark, MC.dark, [x * 0.55, y * 0.55, 0], [0, 0, a], [0.9, 0.1, 0.1]);
      rm.add(GEO.torus, K.metal, '#9aa0ad', [x, y, 0], 0, [0.42, 0.42, 0.8]);
      rm.add(GEO.circle, K.glow, MC.glow, [x, y, 0.02], [0, PI, 0], 0.18);
    }
    const rot = rm.mesh(); g.add(rot); g.userData = { r: 1.9, spin: rot };
    return g;
  },
  m_raider() {
    const mb = new MB();
    mb.add(GEO.oct, K.paint, MC.hull, [0, 0, 0], 0, [0.5, 0.32, 2.3]);
    mb.add(GEO.box, K.dark, MC.dark, [0, 0.18, 0.3], 0, [0.36, 0.14, 2.0]);
    mb.add(GEO.box, K.glow, MC.glow, [0, 0.27, -0.9], 0, [0.22, 0.04, 0.6]);
    mb.symM(extrude(SHAPES.blade(2.3, 0.35), 0.06, 0.02, 1), K.paint, MC.red, TR([0.3, 0, 0.4], [['x', -PI / 2], ['y', 0.42]]));
    mb.sym(GEO.cone, K.metal, '#aab0bc', [2.5, 0, -0.55], [-PI / 2, 0, 0], [0.08, 0.7, 0.08]);
    mb.sym(GEO.cyl, K.dark, MC.dark, [0.45, -0.05, 1.5], [PI / 2, 0, 0], [0.22, 1.1, 0.22]);
    mb.sym(GEO.circle, K.glow, MC.glow2, [0.45, -0.05, 2.06], 0, 0.18);
    const g = new THREE.Group(); g.add(mb.mesh()); g.userData.r = 2.2; return g;
  },
  m_sentinel() {
    const mb = new MB();
    mb.add(GEO.oct, K.metal, '#454a57', [0, 0, 0], [0, PI / 4, 0], 1.7);
    mb.add(GEO.oct, K.paint, MC.red, [0, 0, 0], [0, PI / 4, 0], [1.2, 1.9, 1.2]);
    mb.add(GEO.torus, K.glow, MC.glow, [0, 0, -1.2], 0, [0.55, 0.55, 1]);
    mb.add(GEO.circle, K.glow, '#ffe0e0', [0, 0, -1.22], [0, PI, 0], 0.3);
    mb.add(GEO.circle, K.emblem, '#ffffff', [0, 0, -1.235], [0, PI, 0], 0.5);
    const g = new THREE.Group(); g.add(mb.mesh());
    const rm = new MB();
    rm.add(GEO.torus, K.paint, '#6a7080', [0, 0, 0], 0, [2.7, 2.7, 2]);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU, x = Math.cos(a) * 2.9, y = Math.sin(a) * 2.9;
      rm.add(GEO.cone6, K.metal, '#aab0bc', [x, y, 0], [0, 0, a - PI / 2], [0.22, 0.8, 0.22]);
      rm.add(GEO.sphLo, K.glow, MC.glow, [x * 0.93, y * 0.93, -0.2], 0, 0.14);
    }
    const ring = rm.mesh(); g.add(ring); g.userData = { r: 3.2, spin: ring };
    return g;
  },
  m_turret() {
    const mb = new MB();
    mb.add(GEO.cyl, K.dark, MC.dark, [0, 0.25, 0], 0, [1.2, 0.5, 1.2]);
    mb.add(GEO.cyl8, K.paint, MC.red, [0, 0.55, 0], 0, [1.25, 0.12, 1.25]);
    const g = new THREE.Group(); g.add(mb.mesh());
    const hm = new MB();
    hm.add(GEO.hemi, K.metal, '#5a606e', [0, 0, 0], 0, 0.95);
    hm.sym(GEO.cyl, K.dark, '#2c2f38', [0.3, 0.35, 0.9], [PI / 2, 0, 0], [0.12, 1.5, 0.12]);
    hm.sym(GEO.sphLo, K.glow, MC.glow, [0.3, 0.35, 1.66], 0, 0.1);
    hm.add(GEO.box, K.glow, MC.glow, [0, 0.55, 0.62], [-0.4, 0, 0], [0.5, 0.06, 0.1]);
    const head = hm.mesh(false); head.position.y = 0.62; g.add(head);
    g.userData = { r: 1.7, head };
    return g;
  },
  m_mine() {
    const mb = new MB();
    mb.add(GEO.ico1, K.metal, '#3d404b', [0, 0, 0], 0, 0.75);
    const v = GEO.ico.attributes.position, seen = new Set();
    for (let i = 0; i < v.count; i++) {
      const p = new THREE.Vector3().fromBufferAttribute(v, i), key = p.toArray().map(x => x.toFixed(2)).join();
      if (seen.has(key)) continue; seen.add(key);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), p.clone().normalize());
      const m = new THREE.Matrix4().compose(p.clone().multiplyScalar(0.95), q, new THREE.Vector3(0.14, 0.7, 0.14));
      mb.mat(GEO.cone6, K.paint, MC.red, m);
      mb.mat(GEO.sphLo, K.glow, MC.glow, new THREE.Matrix4().compose(p.clone().multiplyScalar(0.72), q, new THREE.Vector3(0.1, 0.1, 0.1)));
    }
    const g = new THREE.Group(); g.add(mb.mesh()); g.userData.r = 1.4; return g;
  },
  m_gunship() {
    const mb = new MB();
    mb.add(GEO.box, K.paint, MC.hull, [0, 0, 0], 0, [3.6, 1.7, 11]);
    mb.add(GEO.oct, K.paint, MC.hull2, [0, 0, -6.4], 0, [1.9, 0.9, 3.2]);
    mb.add(GEO.box, K.dark, MC.dark, [0, 0.95, 1], 0, [2.6, 0.3, 7]);
    mb.sym(GEO.box, K.paint, MC.red, [2.45, -0.2, 1.2], 0, [1.4, 1.3, 6.5]);
    mb.sym(GEO.box, K.glow, MC.glow, [3.17, -0.2, 1.2], 0, [0.04, 0.12, 5.8]);
    mb.add(GEO.box, K.paint, MC.hull2, [0, 1.5, 3], 0, [1.6, 1.3, 2.4]);
    mb.add(GEO.box, K.glow, '#ffb0a0', [0, 1.75, 1.78], 0, [1.2, 0.18, 0.04]);
    mb.sym(GEO.cyl, K.metal, '#4c505c', [1.3, 0, 6.2], [PI / 2, 0, 0], [0.75, 1.4, 0.75]);
    mb.sym(GEO.circle, K.glow, MC.glow2, [1.3, 0, 6.92], 0, 0.6);
    mb.sym(GEO.cyl8, K.dark, MC.dark, [1.2, 2.2, 4], 0, [0.05, 1.8, 0.05]);
    mb.sym(GEO.sphLo, K.glow, MC.glow, [1.2, 3.1, 4], 0, 0.12);
    mb.add(GEO.circle, K.emblem, '#ffffff', [0, 0.86, -2], [-PI / 2, 0, 0], 1.2);
    const g = new THREE.Group(); g.add(mb.mesh()); g.userData = { r: 6.5 }; return g;
  },
  m_jammer() {
    const mb = new MB();
    mb.add(GEO.box, K.dark, MC.dark, [0, 1, 0], 0, [4, 2, 4]);
    mb.add(GEO.cyl, K.metal, '#4a4e5a', [0, 9, 0], 0, [0.9, 16, 0.9]);
    for (let i = 0; i < 5; i++) mb.add(GEO.torus, K.glow, MC.glow, [0, 4 + i * 3, 0], [PI / 2, 0, 0], [1.3, 1.3, 1.5]);
    mb.add(GEO.sph, K.paint, MC.red, [0, 17.5, 0], 0, 1.5);
    mb.add(GEO.circle, K.emblem, '#ffffff', [0, 17.5, -1.52], [0, PI, 0], 1.2);
    const g = new THREE.Group(); g.add(mb.mesh());
    const dm = new MB();
    dm.add(GEO.hemi, K.metal, '#9aa0ad', [0, 0, 0], [-PI / 2, 0, 0], [2.6, 0.9, 2.6]);
    dm.add(GEO.sphLo, K.glow, MC.glow, [0, 0, -1.2], 0, 0.35);
    dm.add(GEO.cyl8, K.dark, MC.dark, [0, 0, -0.8], [PI / 2, 0, 0], [0.08, 1.6, 0.08]);
    const dish = dm.mesh(false); dish.position.y = 20; g.add(dish);
    g.userData = { r: 3.5, dish, tall: 20 };
    return g;
  },
  // pickups
  m_ring() {
    const mb = new MB();
    mb.add(GEO.torus, K.metal, '#ffcd3c', [0, 0, 0], 0, [3.2, 3.2, 3]);
    mb.add(GEO.torus, K.glow, '#fff2b0', [0, 0, 0], 0, [3.2, 3.2, 1.2]);
    const g = new THREE.Group(); g.add(mb.mesh(false));
    const disc = new THREE.Mesh(GEO.circle, MAT.vinyl); disc.scale.setScalar(1.1); g.add(disc);
    g.userData = { r: 3.2, disc }; return g;
  },
  m_tape() { // laser upgrade pickup: a cassette
    const mb = new MB();
    mb.add(GEO.box, K.paint, '#f4ead2', [0, 0, 0], 0, [2.2, 1.4, 0.32]);
    mb.add(GEO.box, K.paint, '#2ee6a6', [0, 0.32, 0.17], 0, [1.9, 0.5, 0.02]);
    mb.add(GEO.box, K.glass, '#203040', [0, -0.12, 0.17], 0, [1.2, 0.42, 0.02]);
    mb.sym(GEO.cyl, K.metal, '#ffffff', [0.38, -0.12, 0.18], [PI / 2, 0, 0], [0.16, 0.04, 0.16]);
    mb.add(GEO.box, K.glow, '#7dff9a', [0, 0, 0], 0, [2.3, 0.08, 0.36]);
    const g = new THREE.Group(); g.add(mb.mesh(false)); g.userData.r = 2.2; return g;
  },
  m_bombpk() {
    const mb = new MB();
    mb.add(GEO.sph, K.metal, '#2a2830', [0, 0, 0], 0, 0.9);
    mb.add(GEO.circle, K.speaker, '#ffffff', [0, 0, 0.82], 0, 0.6);
    mb.add(GEO.torus, K.glow, '#ff5fa2', [0, 0, 0], 0, [0.98, 0.98, 1]);
    mb.add(GEO.torus, K.glow, '#ff5fa2', [0, 0, 0], [PI / 2, 0, 0], [0.98, 0.98, 1]);
    const g = new THREE.Group(); g.add(mb.mesh(false)); g.userData.r = 1.8; return g;
  },
  m_wrench() {
    const mb = new MB();
    mb.add(GEO.box, K.metal, '#e0e0ea', [0, 0, 0], [0, 0, 0.7], [0.4, 2.2, 0.25]);
    mb.add(GEO.torus, K.metal, '#e0e0ea', [0.85, 0.75, 0], 0, [0.45, 0.45, 2]);
    mb.add(GEO.torus, K.glow, '#2ee6a6', [0, 0, 0], 0, [1.5, 1.5, 0.7]);
    const g = new THREE.Group(); g.add(mb.mesh(false)); g.userData.r = 2; return g;
  },
  m_bomb() {
    const mb = new MB();
    mb.add(GEO.sph, K.glow, '#ff5fa2', [0, 0, 0], 0, 0.6);
    mb.add(GEO.torus, K.glow, '#ffffff', [0, 0, 0], 0, [0.9, 0.9, 1]);
    const g = new THREE.Group(); g.add(mb.mesh(false)); return g;
  }
});

// ---------------------------------------------------------------------
//  Bosses (built as part hierarchies so pieces can move and break)
// ---------------------------------------------------------------------
Object.assign(Models, {
  // Stage 1: Dead Air, a battleship with twin turntables
  bossDread() {
    const root = new THREE.Group(), hull = new MB();
    hull.add(GEO.box, K.paint, MC.hull, [0, 0, 0], 0, [12, 5, 26]);
    hull.sym(GEO.oct, K.paint, MC.hull2, [4.2, 1.6, -13], 0, [2.4, 1.6, 5]);
    hull.sym(GEO.box, K.paint, MC.red, [4.3, -1.2, -13.2], [0, 0.25, 0], [1.4, 3.6, 1.2]);
    hull.add(GEO.box, K.dark, MC.dark, [0, 2.4, -13.1], 0, [7, 0.8, 0.4]);
    hull.add(GEO.box, K.dark, MC.dark, [0, -3.3, -13.1], 0, [7, 0.8, 0.4]);
    hull.add(GEO.box, K.dark, MC.dark, [0, 2.8, 2], 0, [9, 1, 18]);
    hull.add(GEO.box, K.paint, MC.hull2, [0, 5, 6], 0, [5, 4, 6]);
    hull.add(GEO.box, K.glow, '#ffb0a0', [0, 5.6, 2.98], 0, [4, 0.5, 0.05]);
    hull.sym(GEO.box, K.paint, MC.red, [6.4, -1, 0], 0, [1.2, 3, 24]);
    hull.sym(GEO.box, K.glow, MC.glow, [7.05, -1, 0], 0, [0.05, 0.3, 22]);
    for (let i = 0; i < 5; i++) hull.sym(GEO.cyl, K.metal, '#4c505c', [3 + (i % 2) * 2, -2.6, 8 + i * 0.1], [PI / 2, 0, 0], [0.9, 6, 0.9]);
    hull.sym(GEO.circle, K.glow, MC.glow2, [3, -2.6, 11.05], 0, 0.8);
    hull.sym(GEO.circle, K.glow, MC.glow2, [5, -2.6, 11.05], 0, 0.8);
    for (let i = 0; i < 6; i++) hull.sym(GEO.cyl8, K.dark, MC.dark, [2.5 + i * 0.5, 3.4, -6 + i * 3], 0, [0.25, 1.5, 0.25]);
    hull.add(GEO.circle, K.emblem, '#ffffff', [0, 3.31, -4], [-PI / 2, 0, 0], 3);
    // outrigger arms
    hull.sym(GEO.box, K.dark, MC.dark, [8.5, 0, -2], [0, 0, -0.08], [6, 1.4, 4]);
    const hm = hull.mesh(); root.add(hm);
    // core: a giant speaker behind armoured shutters (front faces the player after the flip)
    const core = new THREE.Group(); core.position.set(0, -0.45, 13.1);
    const cm = new MB();
    cm.add(GEO.cyl32, K.dark, '#16131c', [0, 0, 0], [PI / 2, 0, 0], [3.2, 1, 3.2]);
    cm.add(GEO.circle, K.speaker, '#ffffff', [0, 0, -0.52], [0, PI, 0], 3);
    cm.add(GEO.torus, K.glow, MC.glow, [0, 0, -0.5], 0, [3.25, 3.25, 1.4]);
    core.add(cm.mesh()); root.add(core);
    const sh = [];
    for (const s of [1, -1]) { const m = new MB(); m.add(GEO.box, K.paint, MC.hull2, [0, 0, 0], 0, [3.5, 6.8, 0.9]); m.add(GEO.box, K.hazard, '#ffffff', [0, 1.8, -0.47], 0, [3.3, 0.6, 0.05]); m.add(GEO.box, K.hazard, '#ffffff', [0, -1.8, -0.47], 0, [3.3, 0.6, 0.05]); const msh = m.mesh(); msh.position.set(s * 1.8, -0.45, 14.15); root.add(msh); sh.push(msh); }
    // turntables on the outriggers (tilted toward the player)
    const decks = [];
    for (const s of [1, -1]) {
      const d = new THREE.Group(); d.position.set(s * 11.5, 1.2, 1); d.rotation.x = 0.7;
      const bm = new MB();
      bm.add(GEO.box, K.paint, '#2a2830', [0, -0.6, 0], 0, [10, 1, 10]);
      bm.add(GEO.box, K.metal, '#c9ccd6', [0, -0.08, 0], 0, [9.6, 0.1, 9.6]);
      bm.add(GEO.cyl8, K.glow, MC.glow, [3.8, 0, 3.8], 0, [0.3, 0.3, 0.3]);
      const base = bm.mesh(false); d.add(base);
      const pm = new MB();
      pm.add(GEO.cyl32, K.metal, '#3a3a44', [0, 0.1, 0], 0, [4.2, 0.3, 4.2]);
      pm.add(GEO.circle, K.vinylD, '#ffffff', [0, 0.27, 0], [-PI / 2, 0, 0], 4);
      const plat = pm.mesh(false); d.add(plat);
      const am = new MB();
      am.add(GEO.cyl, K.metal, '#e0e0ea', [0, 0.8, 0], 0, [0.3, 1.6, 0.3]);
      am.add(GEO.box, K.metal, '#e0e0ea', [0, 1.5, 2.2], [0, 0, 0], [0.2, 0.2, 4.6]);
      am.add(GEO.box, K.glow, MC.glow, [0, 1.3, 4.5], 0, [0.4, 0.4, 0.6]);
      const arm = am.mesh(false); arm.position.set(3.6, 0, -3.6); arm.rotation.y = -0.6; d.add(arm);
      root.add(d); decks.push({ g: d, plat, arm });
    }
    root.userData = { core, shutters: sh, decks };
    return root;
  },
  // Stage 2: the Lo-Fi Leviathan, a mechanical manta skimming the sea
  bossLevi() {
    const root = new THREE.Group(), b = new MB();
    b.add(GEO.sph, K.paint, '#4a5468', [0, 0, 0], 0, [5, 2.2, 9]);
    b.add(GEO.sph, K.dark, MC.dark, [0, 1.1, 1], 0, [3.2, 1.6, 6]);
    b.add(GEO.box, K.glow, MC.glow, [0, 2.6, 0], 0, [0.4, 0.2, 9]);
    b.sym(GEO.box, K.glow, MC.glow, [2.2, 1.6, 1], [0, 0, -0.5], [0.2, 0.2, 7]);
    // head with a glowing eye
    b.add(GEO.oct, K.paint, MC.hull2, [0, 0.2, -9], 0, [3.6, 1.6, 3]);
    b.sym(GEO.cone, K.metal, '#aab0bc', [2.6, -0.6, -11], [-PI / 2 - 0.2, 0, 0], [0.5, 3.4, 0.5]);
    // tail segments
    for (let i = 0; i < 7; i++) { const z = 9 + i * 2.6, s = 1.4 - i * 0.16; b.add(GEO.sph, K.paint, i % 2 ? MC.hull : MC.red, [0, 0, z], 0, [s, s * 0.7, 1.5]); }
    b.add(GEO.cone, K.glow, MC.glow, [0, 0, 28], [PI / 2, 0, 0], [0.5, 2.4, 0.5]);
    const wing = new THREE.Shape(); wing.moveTo(0, 6); wing.bezierCurveTo(8, 5, 16, 1, 22, -4); wing.lineTo(19, -6); wing.bezierCurveTo(12, -4, 6, -5, 0, -6); wing.closePath();
    b.symM(extrude(wing, 0.6, 0.4, 2), K.paint, '#3f4658', TR([3, 0, 0], [['x', -PI / 2], ['z', -0.08]]));
    for (let i = 0; i < 4; i++) b.sym(GEO.box, K.glow, MC.glow, [6 + i * 3.6, 0.75, 1 + i * 0.9], [0, -0.25, -0.08], [0.2, 0.1, 2.6]);
    root.add(b.mesh());
    const eye = new THREE.Group(); eye.position.set(0, 0.6, 11.4);
    const em = new MB(); em.add(GEO.sph, K.glow, '#ff2a4a', [0, 0, 0], 0, [1.4, 0.9, 0.8]); em.add(GEO.sphLo, K.dark, '#050407', [0, 0, 0.55], 0, [0.45, 0.6, 0.3]);
    eye.add(em.mesh(false)); root.add(eye);
    // four armour plates on the wings (targets)
    const plates = [];
    for (const [x, z] of [[7, 1.8], [12, 0.4], [-7, 1.8], [-12, 0.4]]) {
      const pm = new MB(); pm.add(GEO.box, K.metal, '#8a909c', [0, 0, 0], 0, [4.2, 0.9, 4.2]); pm.add(GEO.box, K.glow, MC.glow, [0, 0.47, 0], 0, [1.2, 0.05, 1.2]); pm.add(GEO.cyl8, K.dark, MC.dark, [0, 0.9, -1], [PI / 2 - 0.4, 0, 0], [0.3, 2, 0.3]);
      const m = pm.mesh(); m.position.set(x, 0.9 - Math.abs(x) * 0.07, -z); root.add(m); plates.push(m);
    }
    root.userData = { eye, plates };
    return root;
  },
  // Stage 3: the Hydra, a long segmented serpent (head + segments built separately)
  hydraHead() {
    const mb = new MB();
    mb.add(GEO.oct, K.paint, MC.hull, [0, 0, 0], 0, [3, 2, 5]);
    mb.add(GEO.box, K.dark, MC.dark, [0, 1.3, 1], 0, [2.4, 0.6, 4]);
    mb.sym(GEO.cone6, K.metal, '#c0c4ce', [1.8, 1.2, 1.6], [0.9, 0, -0.4], [0.35, 3.4, 0.35]);
    mb.sym(GEO.box, K.paint, MC.red, [1.6, -1, -2.5], [0, 0.25, 0], [0.7, 0.6, 4.2]);
    mb.sym(GEO.cone6, K.metal, '#e0e0ea', [1.2, -1.5, -4.2], [-PI / 2, 0, 0], [0.18, 1, 0.18]);
    mb.sym(GEO.sph, K.glow, MC.glow, [1.15, 0.65, -2.6], 0, [0.55, 0.32, 0.6]);
    mb.add(GEO.torus, K.glow, MC.glow2, [0, 0, 4.2], 0, [1.6, 1.6, 2]);
    const g = new THREE.Group(); g.add(mb.mesh()); g.userData.r = 5; return g;
  },
  hydraSeg(i) {
    const mb = new MB(), s = 2.6 - i * 0.07;
    mb.add(GEO.sph, K.dark, MC.dark, [0, 0, 0], 0, s);
    mb.add(GEO.torus, K.paint, i % 2 ? MC.red : MC.hull2, [0, 0, 0], 0, [s * 1.05, s * 1.05, 4]);
    mb.add(GEO.cone6, K.metal, '#aab0bc', [0, s * 1.1, 0], 0, [0.4, 1.8, 0.4]);
    mb.sym(GEO.sphLo, K.glow, MC.glow, [s * 0.75, 0, -s * 0.66], 0, 0.42);
    const g = new THREE.Group(); g.add(mb.mesh()); g.userData.r = s * 1.1; return g;
  },
  // Stage 4: the Bouncer, a hydraulic lowrider tank
  bossBouncer() {
    const root = new THREE.Group(), body = new THREE.Group(), b = new MB();
    b.add(GEO.box, K.paint, '#6a2a8a', [0, 0, 0], 0, [12, 3.6, 26]);
    b.add(GEO.box, K.paint, '#6a2a8a', [0, 3.2, 3], 0, [10, 3, 11]);
    b.add(GEO.box, K.glass, '#1a1030', [0, 3.3, -2.6], [0.5, 0, 0], [9.4, 2.6, 0.2]);
    b.add(GEO.box, K.glass, '#1a1030', [0, 3.3, 8.6], [-0.5, 0, 0], [9.4, 2.6, 0.2]);
    b.sym(GEO.box, K.metal, '#e6e6ee', [6.05, -0.4, 0], 0, [0.12, 0.4, 25]);
    b.sym(GEO.box, K.paint, '#ffd23f', [6.04, 0.6, 0], 0, [0.1, 0.2, 24]);
    b.add(GEO.box, K.metal, '#e6e6ee', [0, -1.2, -13.3], 0, [12.4, 1.2, 0.8]);
    b.add(GEO.box, K.metal, '#e6e6ee', [0, -1.2, 13.3], 0, [12.4, 1.2, 0.8]);
    b.sym(GEO.box, K.paint, '#6a2a8a', [5, 1.8, 12], [0.4, 0, 0], [0.4, 2.5, 3]);
    b.sym(GEO.sph, K.glow, '#fff2c0', [4.4, 0, -13.2], 0, [1, 0.7, 0.3]);
    b.sym(GEO.box, K.glow, MC.glow, [4.4, 0, 13.2], 0, [2, 0.6, 0.2]);
    b.add(GEO.box, K.glow, '#ff5fa2', [0, -1.95, 0], 0, [11, 0.1, 24]);
    for (let i = 0; i < 9; i++) b.add(GEO.box, K.metal, '#e6e6ee', [-4 + i, -0.2, -13.4], 0, [0.25, 2.2, 0.3]);
    b.add(GEO.circle, K.emblem, '#ffffff', [0, 4.71, 3], [-PI / 2, 0, 0], 2.6);
    body.add(b.mesh()); root.add(body);
    const grille = new THREE.Group(); grille.position.set(0, -0.2, 13.6);
    const gm = new MB(); gm.add(GEO.sph, K.glow, MC.glow, [0, 0, 0], 0, [3.6, 1, 0.6]); gm.add(GEO.sphLo, K.dark, '#050407', [0, 0, 0.4], 0, [1.2, 0.5, 0.3]);
    grille.add(gm.mesh(false)); body.add(grille);
    const wheels = [];
    for (const [x, z] of [[7.2, -8], [-7.2, -8], [7.2, 8], [-7.2, 8]]) {
      const w = new THREE.Group(); w.position.set(x, -1.6, z);
      const wm = new MB();
      wm.add(GEO.cyl32, K.dark, '#121016', [0, 0, 0], [0, 0, PI / 2], [2.6, 2, 2.6]);
      wm.add(GEO.torus, K.glow, '#ff5fa2', [Math.sign(x) * 1.02, 0, 0], [0, PI / 2, 0], [2.2, 2.2, 1.2]);
      const tire = wm.mesh(false); w.add(tire);
      const hm = new MB();
      hm.add(GEO.cyl32, K.metal, '#f0f0f6', [0, 0, 0], [0, 0, PI / 2], [1.8, 0.4, 1.8]);
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; hm.add(GEO.box, K.metal, '#c0c4ce', [0, Math.sin(a) * 1.1, Math.cos(a) * 1.1], [a, 0, 0], [0.5, 0.25, 0.9]); }
      hm.add(GEO.sphLo, K.glow, MC.glow, [0, 0, 0], 0, [0.6, 0.5, 0.5]);
      const hub = hm.mesh(false); hub.position.x = Math.sign(x) * 1.15; w.add(hub);
      const pis = new MB(); pis.add(GEO.cyl, K.metal, '#e6e6ee', [0, 1.8, 0], 0, [0.35, 3.6, 0.35]);
      w.add(pis.mesh(false));
      root.add(w); wheels.push({ g: w, hub });
    }
    root.userData = { body, grille, wheels };
    return root;
  },
  // Stage 5: the Mute, a fortress eye in shielding rings
  bossMute() {
    const root = new THREE.Group(), mb = new MB();
    mb.add(GEO.sph, K.metal, '#2a2c34', [0, 0, 0], 0, 14);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; mb.add(GEO.box, K.paint, '#4a4e5a', [Math.cos(a) * 13.6, Math.sin(a) * 13.6, 3], [0, 0, a], [2, 5, 18]); }
    root.add(mb.mesh());
    const eye = new THREE.Group(); eye.position.z = 14.2;
    const em = new MB();
    em.add(GEO.circle, K.glow, '#ff2a4a', [0, 0, 0.3], 0, 6.5);
    em.add(GEO.ring, K.glow, '#ffd0d0', [0, 0, 0.35], 0, 6.6);
    em.add(GEO.torus, K.metal, '#c9ccd6', [0, 0, 0], 0, [7, 7, 4]);
    const iris = em.mesh(false); eye.add(iris);
    const pm = new MB(); pm.add(GEO.circle, K.dark, '#050407', [0, 0, 0], 0, 2.6); pm.add(GEO.circle, K.glow, '#ffffff', [-0.9, 0.9, 0.05], 0, 0.5);
    const pupil = pm.mesh(false); pupil.position.z = 0.42; eye.add(pupil);
    root.add(eye);
    const rings = [];
    for (let i = 0; i < 3; i++) {
      const rm = new MB(), R = 20 + i * 6;
      rm.add(new THREE.TorusGeometry(R, 0.9, 8, 64, TAU * 0.78), K.paint, i % 2 ? MC.red : '#5a606e', [0, 0, 0], 0, 1);
      for (let k = 0; k < 6; k++) { const a = k / 6 * TAU * 0.78 + 0.2; rm.add(GEO.box, K.dark, MC.dark, [Math.cos(a) * R, Math.sin(a) * R, 0], [0, 0, a], [3, 2, 2]); rm.add(GEO.sphLo, K.glow, MC.glow, [Math.cos(a) * R, Math.sin(a) * R, 1.2], 0, 0.6); }
      const ring = rm.mesh(false); ring.rotation.x = [0.3, -0.5, 1.1][i]; ring.rotation.y = [0, 0.8, -0.4][i]; root.add(ring); rings.push(ring);
    }
    root.userData = { eye, iris, pupil, rings };
    return root;
  }
});

// ---------------------------------------------------------------------
//  Scenery: rocks, sea stacks, arches, debris, capital ships, trench kits
// ---------------------------------------------------------------------
function rockGeo(seed, detail, o = {}) {
  const g = new THREE.IcosahedronGeometry(1, detail), P = g.attributes.position, v = new THREE.Vector3();
  const sx = o.sx || 1, sy = o.sy || 1, sz = o.sz || 1, rough = o.rough || 0.38;
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i).normalize();
    const n = Noise.fbm(v.x * 1.4 + seed, v.y * 1.4 - seed * 0.7, v.z * 1.4 + seed * 0.3, 4), cr = Noise.ridge(v.x * 2.6 + seed, v.y * 2.6, v.z * 2.6, 2);
    const r = 1 + n * rough + cr * 0.08;
    P.setXYZ(i, v.x * r * sx, v.y * r * sy, v.z * r * sz);
  }
  g.computeVertexNormals();
  const C = new Float32Array(P.count * 3), base = lin(o.col || '#8a7f74'), dark = lin(o.col2 || '#4a423c'), c = new THREE.Color();
  for (let i = 0; i < P.count; i += 3) {
    v.fromBufferAttribute(P, i);
    const t = clamp(0.5 + Noise.fbm(v.x * 2 + seed * 3, v.y * 2, v.z * 2, 3) * 1.4, 0, 1);
    c.copy(dark).lerp(base, t);
    if (o.top) { const ny = g.attributes.normal.getY(i); if (ny > 0.55) c.lerp(lin(o.top), clamp((ny - 0.55) * 3, 0, 1)); }
    for (let k = 0; k < 3; k++) { C[(i + k) * 3] = c.r; C[(i + k) * 3 + 1] = c.g; C[(i + k) * 3 + 2] = c.b; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.computeBoundingSphere();
  return g;
}
function stackGeo(seed, o = {}) { // tall sea stack / mesa
  const g = new THREE.CylinderGeometry(0.62, 1, 1, 14, 10).toNonIndexed(), P = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i);
    const a = Math.atan2(v.z, v.x), h = v.y + 0.5, n = Noise.fbm(Math.cos(a) * 1.3 + seed, h * 2.2, Math.sin(a) * 1.3, 4);
    const r = 1 + n * 0.32;
    P.setXYZ(i, v.x * r, v.y + n * 0.04, v.z * r);
  }
  g.computeVertexNormals();
  const C = new Float32Array(P.count * 3), c = new THREE.Color(), lo = lin(o.col2 || '#3a3430'), hi = lin(o.col || '#8a7666'), top = lin(o.top || '#4f8a3a');
  for (let i = 0; i < P.count; i += 3) {
    v.fromBufferAttribute(P, i); const ny = g.attributes.normal.getY(i);
    c.copy(lo).lerp(hi, clamp(v.y + 0.5 + Noise.n3(v.x * 3, v.y * 9, v.z * 3) * 0.3, 0, 1));
    if (ny > 0.6 && v.y > 0.3) c.copy(top);
    if (v.y < -0.42) c.lerp(lin('#d8d2c0'), 0.4);
    for (let k = 0; k < 3; k++) { C[(i + k) * 3] = c.r; C[(i + k) * 3 + 1] = c.g; C[(i + k) * 3 + 2] = c.b; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.translate(0, 0.5, 0); g.computeBoundingSphere();
  return g;
}
function archGeo(seed) {
  const g = new THREE.TorusGeometry(1, 0.2, 10, 28, PI).toNonIndexed(), P = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const n = Noise.fbm(v.x * 2 + seed, v.y * 2, v.z * 2, 3); P.setXYZ(i, v.x * (1 + n * 0.1), v.y * (1 + n * 0.08), v.z * (1 + n * 0.5)); }
  g.computeVertexNormals();
  const C = new Float32Array(P.count * 3), c = new THREE.Color();
  for (let i = 0; i < P.count; i += 3) { v.fromBufferAttribute(P, i); c.copy(lin('#4a3e36')).lerp(lin('#9a826c'), clamp(v.y * 0.9 + Noise.n3(v.x * 4, v.y * 4, v.z * 4) * 0.3, 0, 1)); if (g.attributes.normal.getY(i) > 0.7 && v.y > 0.9) c.copy(lin('#4f8a3a')); for (let k = 0; k < 3; k++) { C[(i + k) * 3] = c.r; C[(i + k) * 3 + 1] = c.g; C[(i + k) * 3 + 2] = c.b; } }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeBoundingSphere();
  return g;
}
Object.assign(Models, {
  // capital cruiser (nebula stage set piece) — long hull with greebles and light strips
  m_cruiser() {
    const mb = new MB(), r = new RNG(55);
    mb.add(GEO.box, K.paint, '#4a5060', [0, 0, 0], 0, [26, 12, 180]);
    mb.add(GEO.oct, K.paint, '#5d6372', [0, 0, -100], 0, [13, 6, 30]);
    mb.add(GEO.box, K.paint, '#3a3f4c', [0, 9, 30], 0, [16, 8, 60]);
    mb.add(GEO.box, K.paint, '#5d6372', [0, 18, 50], 0, [10, 12, 16]);
    mb.add(GEO.box, K.glow, '#ffb0a0', [0, 21, 41.9], 0, [8, 1.2, 0.2]);
    for (let i = 0; i < 40; i++) mb.add(GEO.box, K.dark, r.p(0.5) ? '#2a2e38' : '#5d6372', [r.r(-12, 12), r.pick([6.2, -6.2]), r.r(-85, 85)], 0, [r.r(2, 6), r.r(0.6, 2), r.r(3, 12)]);
    for (let i = 0; i < 18; i++) mb.sym(GEO.box, K.glow, i % 3 ? MC.glow : '#ffd0a0', [13.1, r.r(-4, 4), -80 + i * 9], 0, [0.1, 0.3, r.r(2, 6)]);
    mb.sym(GEO.box, K.paint, MC.red, [13.5, -3, 0], 0, [1, 3, 160]);
    for (let i = 0; i < 4; i++) mb.sym(GEO.cyl, K.metal, '#3a3e48', [7 + (i % 2) * 6, (i < 2 ? 3 : -3), 92], [PI / 2, 0, 0], [3.4, 10, 3.4]);
    for (let i = 0; i < 4; i++) mb.sym(GEO.circle, K.glow, MC.glow2, [7 + (i % 2) * 6, (i < 2 ? 3 : -3), 97.1], 0, 3);
    mb.add(GEO.circle, K.emblem, '#ffffff', [0, 6.05, -40], [-PI / 2, 0, 0], 9);
    return mb.mesh();
  },
  m_girder() { // open scaffold arch (asteroid mining rig)
    const mb = new MB();
    for (const s of [1, -1]) { mb.add(GEO.box, K.metal, '#8a8f9c', [s * 26, 0, 0], 0, [1.6, 60, 1.6]); mb.add(GEO.box, K.metal, '#8a8f9c', [s * 26, 0, 4], 0, [1.6, 60, 1.6]); for (let i = 0; i < 8; i++) mb.add(GEO.box, K.dark, '#4a4e58', [s * 26, -27 + i * 7.6, 2], [i % 2 ? 0.6 : -0.6, 0, 0], [0.5, 8.4, 0.5]); mb.add(GEO.box, K.glow, '#ffd23f', [s * 26, 29, 2], 0, [2.2, 0.6, 5.2]); }
    mb.add(GEO.box, K.metal, '#8a8f9c', [0, 30, 2], 0, [54, 1.6, 5.6]);
    mb.add(GEO.box, K.hazard, '#ffffff', [0, 28.9, 4.85], 0, [50, 0.9, 0.1], 6);
    mb.add(GEO.box, K.metal, '#8a8f9c', [0, -30, 2], 0, [54, 1.6, 5.6]);
    return mb.mesh(false);
  },
  m_gate() { // fortress gate frame
    const mb = new MB();
    mb.add(GEO.box, K.metal, '#4a4e5a', [0, 25, 0], 0, [70, 8, 6]);
    mb.add(GEO.box, K.metal, '#4a4e5a', [0, -25, 0], 0, [70, 8, 6]);
    mb.sym(GEO.box, K.metal, '#4a4e5a', [33, 0, 0], 0, [8, 58, 6]);
    mb.add(GEO.box, K.hazard, '#ffffff', [0, 20.9, -3.05], 0, [56, 1.2, 0.1]);
    mb.add(GEO.box, K.hazard, '#ffffff', [0, -20.9, -3.05], 0, [56, 1.2, 0.1]);
    mb.sym(GEO.box, K.glow, MC.glow, [28.8, 0, -3.1], 0, [0.4, 40, 0.1]);
    return mb.mesh(false);
  },
  m_door() {
    const mb = new MB();
    mb.add(GEO.box, K.paint, '#5d6372', [0, 0, 0], 0, [29, 42, 3]);
    mb.add(GEO.box, K.hazard, '#ffffff', [0, 0, -1.55], 0, [1.5, 40, 0.1]);
    mb.add(GEO.circle, K.emblem, '#ffffff', [-6, 0, -1.56], [0, PI, 0], 6);
    return mb.mesh(false);
  },
  m_wall() { // trench wall panel with greebles
    const mb = new MB(), r = new RNG(21);
    mb.add(GEO.box, K.paint, '#6a7080', [0, 0, 0], 0, [8, 70, 60]);
    for (let i = 0; i < 5; i++) mb.add(GEO.box, K.metal, '#9aa0ae', [-4.5, 0, -24 + i * 12], 0, [1, 70, 1.6]);
    for (let i = 0; i < 16; i++) mb.add(GEO.box, K.dark, r.p(0.5) ? '#2a2d36' : '#545a68', [-4.6, r.r(-30, 30), r.r(-26, 26)], 0, [r.r(0.8, 2.2), r.r(2, 9), r.r(2, 10)]);
    mb.add(GEO.box, K.glow, MC.glow, [-5.05, -12, 0], 0, [0.2, 0.5, 60]);
    mb.add(GEO.box, K.glow, '#ffa08a', [-5.05, 14, 0], 0, [0.2, 0.3, 60]);
    mb.add(GEO.box, K.hazard, '#ffffff', [-4.1, -24, 0], 0, [0.2, 1.6, 60], 8);
    return mb.mesh(false);
  },
  m_streetlight() {
    const mb = new MB();
    mb.add(GEO.cyl8, K.metal, '#3a3a44', [0, 7, 0], 0, [0.25, 14, 0.25]);
    mb.add(GEO.box, K.metal, '#3a3a44', [-1.6, 14, 0], 0, [3.4, 0.3, 0.4]);
    mb.add(GEO.box, K.glow, '#ffd7a0', [-3, 13.75, 0], 0, [1.4, 0.2, 0.6]);
    return mb.mesh(false);
  },
  m_car() { // hover-traffic
    const mb = new MB();
    mb.add(GEO.box, K.paint, '#d8d8e0', [0, 0, 0], 0, [2.2, 0.9, 4.6]);
    mb.add(GEO.box, K.glass, '#101420', [0, 0.65, 0.3], 0, [1.9, 0.6, 2.2]);
    mb.sym(GEO.box, K.glow, '#fff2c0', [0.75, 0, -2.31], 0, [0.5, 0.25, 0.05]);
    mb.sym(GEO.box, K.glow, '#ff2a4a', [0.75, 0, 2.31], 0, [0.6, 0.22, 0.05]);
    mb.add(GEO.box, K.glow, '#3ec6ff', [0, -0.5, 0], 0, [2, 0.06, 4.2]);
    return mb.mesh(false);
  }
});
