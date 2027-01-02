// Мир: рельеф, дороги, дома, деревья, небо. Всё строится кодом.
const lin = h => new THREE.Color(h).convertSRGBToLinear();
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
function rng(seed) { return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------- склейка геометрии: сотни деталей превращаются в несколько мешей ---------- */
class Batch {
  constructor() { this.b = {}; this.base = new THREE.Matrix4(); }
  add(key, geo, m, color) {
    const o = this.b[key] || (this.b[key] = { p: [], n: [], u: [], c: [], i: [] });
    const M = this.base.clone(); if (m) M.multiply(m);
    const N = new THREE.Matrix3().getNormalMatrix(M), v = new THREE.Vector3();
    const P = geo.attributes.position, Q = geo.attributes.normal, U = geo.attributes.uv, G = geo.attributes.color;
    const c = lin(color || '#ffffff'), off = o.p.length / 3;
    for (let k = 0; k < P.count; k++) {
      v.fromBufferAttribute(P, k).applyMatrix4(M); if (this.warp) this.warp(v); o.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(Q, k).applyMatrix3(N).normalize(); o.n.push(v.x, v.y, v.z);
      o.u.push(U ? U.getX(k) : 0, U ? U.getY(k) : 0);
      if (G) o.c.push(c.r * G.getX(k), c.g * G.getY(k), c.b * G.getZ(k)); else o.c.push(c.r, c.g, c.b);
    }
    if (geo.index) for (let k = 0; k < geo.index.count; k++) o.i.push(off + geo.index.getX(k));
    else for (let k = 0; k < P.count; k++) o.i.push(off + k);
  }
  box(key, x, y, z, w, h, d, color, ry = 0, dens = 0, rx = 0, rz = 0) {
    const g = new THREE.BoxGeometry(w, h, d);
    if (dens) { const U = g.attributes.uv, s = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let k = 0; k < 24; k++) { const f = s[k >> 2]; U.setXY(k, U.getX(k) * f[0] * dens, U.getY(k) * f[1] * dens); } }
    this.add(key, g, mat4(x, y, z, rx, ry, rz), color);
  }
  cyl(key, x, y, z, r0, r1, h, color, seg = 10, rx = 0, rz = 0) { this.add(key, new THREE.CylinderGeometry(r1, r0, h, seg), mat4(x, y, z, rx, 0, rz), color); }
  tube(key, a, b, r, color, seg = 8, r2) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
    const m = new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1));
    this.add(key, new THREE.CylinderGeometry(r2 || r, r, L, seg), m, color);
  }
  ball(key, x, y, z, rx, ry, rz, color, seg = 12) { this.add(key, new THREE.SphereGeometry(1, seg, Math.max(6, seg * .7 | 0)), new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(rx, ry, rz)), color); }
  build(mats, parent, shadow = true) { if (this.mirs) parent.userData.mirs = this.mirs;
    const out = {};
    for (const k in this.b) {
      const o = this.b[k], g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3)); g.setIndex(o.i);
      const m = new THREE.Mesh(g, mats[k]); m.castShadow = shadow && !mats[k].transparent; m.receiveShadow = shadow; parent.add(m); out[k] = m;
    }
    return out;
  }
}
const _e = new THREE.Euler();
// голова зеркала: корпус, ободок и стекло, повёрнуты к глазам; место стекла запоминается для живой картинки
function mirHead(B, m, x, y, z, r, c) { const T = mat4(x, y, z, -.62, x < 0 ? .1 : -.1), at = q => T.clone().multiply(q); B.add(m, new THREE.SphereGeometry(1, 30, 16), at(new THREE.Matrix4().makeScale(r * 1.12, r * 1.12, .021)), c); B.add(m, new THREE.TorusGeometry(r * 1.055, .0044, 8, 40), at(mat4(0, 0, .013)), c); B.add('mirror', new THREE.CircleGeometry(r, 36), at(mat4(0, 0, .022))); (B.mirs = B.mirs || []).push({ T: at(mat4(0, 0, .0235)), r, s: Math.sign(x) }); }
function mat4(x, y, z, rx = 0, ry = 0, rz = 0) { return new THREE.Matrix4().makeRotationFromEuler(_e.set(rx, ry, rz)).setPosition(x, y, z); }
function gable(w, h, d) { // двускатная крыша, конёк вдоль X; развёрнутые UV в метрах
  const a = w / 2, b = d / 2, s = Math.hypot(b, h), p = [], u = [];
  const q = (A, B, C, D, uu, vv) => { p.push(...A, ...B, ...C, ...A, ...C, ...D); u.push(0, 0, uu, 0, uu, vv, 0, 0, uu, vv, 0, vv); };
  q([-a, 0, b], [a, 0, b], [a, h, 0], [-a, h, 0], w * .5, s * .5); q([a, 0, -b], [-a, 0, -b], [-a, h, 0], [a, h, 0], w * .5, s * .5);
  p.push(a, 0, b, a, 0, -b, a, h, 0, -a, 0, -b, -a, 0, b, -a, h, 0); u.push(0, 0, 1, 0, .5, 1, 0, 0, 1, 0, .5, 1);
  q([-a, 0, -b], [a, 0, -b], [a, 0, b], [-a, 0, b], 1, 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); return g;
}

/* ---------- текстуры ---------- */
function canvasTex(w, h, draw, repeat = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function speckle(g, w, h, n, cols, r0, r1, seed = 1) { const R = rng(seed); for (let k = 0; k < n; k++) { g.fillStyle = cols[R() * cols.length | 0]; const r = r0 + R() * (r1 - r0), x = R() * w, y = R() * h; for (const dx of [0, w, -w]) for (const dy of [0, h, -h]) { if (x + dx < -r || x + dx > w + r || y + dy < -r || y + dy > h + r) continue; g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill(); } } }
const TEX = {
  grass: () => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#d2d4c2'; g.fillRect(0, 0, w, h); speckle(g, w, h, 500, ['rgba(120,130,80,.22)', 'rgba(255,255,225,.28)', 'rgba(150,140,90,.2)'], 3, 16); const R = rng(4); for (let k = 0; k < 2600; k++) { g.strokeStyle = R() < .5 ? 'rgba(90,105,50,.35)' : 'rgba(255,255,220,.4)'; const x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + R() * 4 - 2, y - 3 - R() * 6); g.stroke(); } }),
  asphalt: () => canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#77767a'; g.fillRect(0, 0, w, h); speckle(g, w, h, 3500, ['rgba(40,40,46,.35)', 'rgba(170,168,165,.3)', 'rgba(110,105,100,.4)'], .5, 1.8); speckle(g, w, h, 60, ['rgba(56,56,62,.05)', 'rgba(150,146,140,.07)'], 14, 60, 9); g.fillStyle = 'rgba(60,60,66,.42)'; g.fillRect(30, 90, 62, 84); g.fillRect(168, 330, 50, 120);
    g.strokeStyle = 'rgba(38,38,42,.7)'; const R = rng(8); for (let k = 0; k < 7; k++) { let x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 9; j++) { x += R() * 34 - 17; y += 6 + R() * 14; g.lineTo(x, y); } g.stroke(); }
    g.fillStyle = 'rgba(232,230,220,.8)'; g.fillRect(w / 2 - 4, 60, 8, 190); g.fillStyle = 'rgba(110,108,108,.7)'; for (let k = 0; k < 40; k++) g.fillRect(w / 2 - 4 + R() * 8, 60 + R() * 190, 3, 3);
    for (const s of [0, 1]) { const q = g.createLinearGradient(s ? w : 0, 0, s ? w - 26 : 26, 0); q.addColorStop(0, 'rgba(150,130,95,.95)'); q.addColorStop(1, 'rgba(150,130,95,0)'); g.fillStyle = q; g.fillRect(s ? w - 26 : 0, 0, 26, h); }
  }),
  good: () => canvasTex(512, 1024, g => { // старый сельский асфальт: выгорел, колея, редкие трещины, стёртая разметка, край обкрошен в грунт
    g.scale(2, 2); const w = 256, h = 512, R = rng(8), Q = rng(7), D = rng(4); g.fillStyle = '#7d7b79'; g.fillRect(0, 0, w, h); speckle(g, w, h, 6000, ['rgba(44,44,48,.35)', 'rgba(190,186,178,.35)', 'rgba(112,106,98,.4)'], .5, 1.5, 6);
    for (const x of [70, 186]) { const q = g.createLinearGradient(x - 26, 0, x + 26, 0); q.addColorStop(0, 'rgba(50,50,54,0)'); q.addColorStop(.5, 'rgba(50,50,54,.22)'); q.addColorStop(1, 'rgba(50,50,54,0)'); g.fillStyle = q; g.fillRect(x - 26, 0, 52, h); }
    g.strokeStyle = 'rgba(36,34,34,.45)'; for (let k = 0; k < 6; k++) { let x = R() * w, y = R() * h; g.lineWidth = .8 + R(); g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 9; j++) { x += R() * 30 - 15; y += 4 + R() * 16; g.lineTo(x, y); } g.stroke(); }
    g.fillStyle = 'rgba(238,236,226,.7)'; g.fillRect(w / 2 - 4, 60, 8, 190); g.fillStyle = 'rgba(105,102,100,.8)'; for (let k = 0; k < 90; k++) g.fillRect(w / 2 - 5 + D() * 9, 58 + D() * 192, 2 + D() * 3, 2 + D() * 5);
    g.fillStyle = '#a08a62'; for (const s of [0, 1]) { g.fillRect(s ? w - 6 : 0, 0, 6, h); for (let k = 0; k < 30; k++) { const y = Q() * h, a = 3 + Q() * 12, b = 6 + Q() * 22; for (const d of [0, h, -h]) { g.beginPath(); g.ellipse(s ? w : 0, y + d, a + 4, b, 0, 0, 7); g.fill(); } } }
  }),
  shoulder: () => canvasTex(256, 1024, (g, w, h) => { // обочина: грунт с рваным краем, к траве зарастает
    const R = rng(12), e = y => w * (.8 + .11 * Math.sin(y / h * 6.2832 * 3) + .07 * Math.sin(y / h * 6.2832 * 11 + 1)); g.fillStyle = '#a88f66'; g.beginPath(); g.moveTo(0, 0); for (let y = 0; y <= h; y += 8) g.lineTo(e(y), y); g.lineTo(0, h); g.fill(); g.globalCompositeOperation = 'source-atop'; speckle(g, w, h, 2600, ['rgba(90,70,45,.35)', 'rgba(212,192,152,.4)', 'rgba(120,96,64,.35)'], 1, 5, 12);
    const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(.45, 'rgba(140,132,84,0)'); q.addColorStop(.95, 'rgba(140,132,84,.6)'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; g.strokeStyle = 'rgba(128,138,70,.95)'; g.lineWidth = 2.5; for (let k = 0; k < 420; k++) { const y = R() * h, x = e(y) - R() * R() * w * .5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + R() * 14 - 7, y - 6 - R() * 10); g.stroke(); }
  }),
  bad: () => canvasTex(256, 512, (g, w, h) => { // разбитый: заплаты, сетка трещин, разметка стёрлась
    const R = rng(77); g.fillStyle = '#817d79'; g.fillRect(0, 0, w, h); speckle(g, w, h, 4200, ['rgba(40,40,46,.35)', 'rgba(185,180,172,.35)', 'rgba(118,104,84,.4)'], .5, 2.4, 6); speckle(g, w, h, 40, ['rgba(130,110,80,.16)', 'rgba(50,50,54,.12)'], 10, 40, 8);
    for (let k = 0; k < 9; k++) { g.fillStyle = `rgba(${R() < .7 ? '58,58,63' : '140,136,130'},${.35 + R() * .25})`; g.fillRect(20 + R() * 170, R() * 440, 24 + R() * 50, 26 + R() * 70); }
    g.strokeStyle = 'rgba(34,32,32,.75)'; for (let k = 0; k < 34; k++) { let x = R() * w, y = R() * h; g.lineWidth = .7 + R() * 1.3; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 8; j++) { x += R() * 30 - 15; y += R() * 26 - 9; g.lineTo(x, y); } g.stroke(); }
    for (const s of [0, 1]) for (let k = 0; k < 26; k++) { g.fillStyle = 'rgba(150,130,95,.75)'; g.beginPath(); g.ellipse(s ? w : 0, R() * h, 10 + R() * 26, 8 + R() * 26, 0, 0, 7); g.fill(); }
  }),
  gravel: () => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#b1a58e'; g.fillRect(0, 0, w, h); speckle(g, w, h, 1500, ['rgba(96,86,70,.35)', 'rgba(226,218,200,.4)', 'rgba(130,126,120,.4)'], 1, 4, 11); for (const x of [68, 188]) { const q = g.createLinearGradient(x - 26, 0, x + 26, 0); q.addColorStop(0, 'rgba(98,84,62,0)'); q.addColorStop(.5, 'rgba(98,84,62,.42)'); q.addColorStop(1, 'rgba(98,84,62,0)'); g.fillStyle = q; g.fillRect(x - 26, 0, 52, h); } g.fillStyle = 'rgba(112,130,66,.5)'; for (let k = 0, R = rng(16); k < 150; k++) g.fillRect(114 + R() * 28, R() * h, 2, 5); }),
  paved: () => canvasTex(256, 256, (g, w, h) => { const R = rng(41); for (const x of [0, 128]) for (const y of [0, 128]) { const v = 148 + R() * 16 | 0; g.fillStyle = `rgb(${v},${v - 3},${v - 10})`; g.fillRect(x, y, 128, 128); } speckle(g, w, h, 500, ['rgba(70,66,60,.14)', 'rgba(225,220,208,.2)'], 1, 6, 12); g.fillStyle = 'rgba(74,72,60,.75)'; for (const q of [0, 128]) { g.fillRect(q, 0, 3, h); g.fillRect(0, q, w, 3); } g.fillStyle = 'rgba(104,124,62,.6)'; for (let k = 0; k < 60; k++) { const q = R() < .5 ? 0 : 128, e = R() * 256; R() < .5 ? g.fillRect(q, e, 4, 8) : g.fillRect(e, q, 8, 4); } }),
  dirt: () => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#a88f66'; g.fillRect(0, 0, w, h); speckle(g, w, h, 700, ['rgba(90,70,45,.3)', 'rgba(210,190,150,.35)'], 1, 8, 3); for (const x of [62, 194]) { g.fillStyle = 'rgba(105,82,54,.5)'; g.fillRect(x - 20, 0, 40, h); } g.fillStyle = 'rgba(120,135,70,.55)'; for (let k = 0, R = rng(6); k < 260; k++) g.fillRect(110 + R() * 36, R() * h, 2, 6); }),
  plaster: () => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#efece4'; g.fillRect(0, 0, w, h); speckle(g, w, h, 260, ['rgba(255,255,255,.25)', 'rgba(150,135,110,.05)', 'rgba(120,110,95,.04)'], 4, 20, 5); }),
  slate: () => canvasTex(256, 256, (g, w, h) => { for (let x = 0; x < w; x += 16) { const q = g.createLinearGradient(x, 0, x + 16, 0); q.addColorStop(0, '#9b9d9c'); q.addColorStop(.5, '#d6d7d3'); q.addColorStop(1, '#8d8f8f'); g.fillStyle = q; g.fillRect(x, 0, 16, h); } g.fillStyle = 'rgba(50,50,50,.45)'; g.fillRect(0, 124, w, 4); g.fillRect(0, 252, w, 4); speckle(g, w, h, 90, ['rgba(90,100,60,.22)', 'rgba(60,60,60,.18)'], 3, 15, 7); }),
  wood: () => canvasTex(256, 256, (g, w, h) => { const R = rng(2); for (let y = 0; y < h; y += 32) { const v = 185 + R() * 45 | 0; g.fillStyle = `rgb(${v},${v - 6},${v - 14})`; g.fillRect(0, y, w, 32); g.fillStyle = 'rgba(40,25,10,.55)'; g.fillRect(0, y, w, 2); for (let k = 0; k < 9; k++) { g.fillStyle = `rgba(70,45,20,${.08 + R() * .12})`; g.fillRect(0, y + 3 + R() * 28, w, 1 + R() * 2); } } }),
  brick: () => canvasTex(256, 256, (g, w, h) => { const R = rng(12); g.fillStyle = '#cfc8bb'; g.fillRect(0, 0, w, h); for (let r = 0; r < 16; r++) for (let k = -1; k < 5; k++) { const v = 205 + R() * 50 | 0; g.fillStyle = `rgb(${v},${v - 6},${v - 12})`; g.fillRect(k * 64 + (r % 2 ? 32 : 0) + 2, r * 16 + 2, 60, 12); } speckle(g, w, h, 500, ['rgba(60,40,30,.16)', 'rgba(255,255,255,.14)'], .6, 2.4, 6); }),
  tile: () => canvasTex(256, 256, (g, w, h) => { const R = rng(21); for (let r = 0; r < 8; r++) for (let k = -1; k < 9; k++) { const v = 190 + R() * 60 | 0, x = k * 32 + (r % 2 ? 16 : 0), y = r * 32, q = g.createLinearGradient(x, 0, x + 32, 0); q.addColorStop(0, `rgb(${v - 70},${v - 70},${v - 70})`); q.addColorStop(.45, `rgb(${v},${v},${v})`); q.addColorStop(1, `rgb(${v - 60},${v - 60},${v - 60})`); g.fillStyle = q; g.fillRect(x, y, 32, 32); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, y + 28, 32, 4); } }),
  ribs: () => canvasTex(128, 128, (g, w, h) => { for (let x = 0; x < w; x += 32) { const q = g.createLinearGradient(x, 0, x + 32, 0); q.addColorStop(0, '#8f8f8f'); q.addColorStop(.2, '#ffffff'); q.addColorStop(.55, '#e8e8e8'); q.addColorStop(.75, '#a5a5a5'); q.addColorStop(1, '#c9c9c9'); g.fillStyle = q; g.fillRect(x, 0, 32, h); } }),
  carpet: () => canvasTex(256, 160, (g, w, h) => { g.fillStyle = '#7d1420'; g.fillRect(0, 0, w, h); const c = ['#e9c46a', '#1d3557', '#e8dcc0', '#c0392b']; for (let k = 0; k < 5; k++) { g.strokeStyle = c[k % 4]; g.lineWidth = 4; g.strokeRect(6 + k * 8, 6 + k * 8, w - 12 - k * 16, h - 12 - k * 16); } for (let k = 0; k < 4; k++) { g.fillStyle = c[k]; g.beginPath(); const a = 58 - k * 14, b = 40 - k * 10; g.moveTo(w / 2 - a, h / 2); g.lineTo(w / 2, h / 2 - b); g.lineTo(w / 2 + a, h / 2); g.lineTo(w / 2, h / 2 + b); g.fill(); } }, false),
  sign: (s, bg, fg, w = 512, h = 96, sub) => canvasTex(w, h, g => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 4; g.strokeRect(7, 7, w - 14, h - 14); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let z = h * .62; do { g.font = `600 ${z}px Oswald, "Arial Narrow", sans-serif`; z -= 2; } while (g.measureText(s).width > w - 44); g.fillText(s, w / 2, h * .54); }, false),
  reed: () => canvasTex(256, 256, (g, w, h) => { // камыш: стебли, длинные листья и бурые початки
    const R = rng(8); g.lineCap = 'round'; for (let k = 0; k < 34; k++) { const x = 26 + R() * 204, l = 110 + R() * 118, b = (R() - .5) * 60; g.strokeStyle = ['#47662a', '#5b7a34', '#3b5824', '#7d8a45'][k % 4]; g.lineWidth = 4 + R() * 3; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + b * .15, h - l * .65, clamp(x + b, 6, w - 6), h - l); g.stroke(); }
    for (let k = 0; k < 9; k++) { const x = 24 + k * 26 + R() * 8, l = 178 + R() * 50, b = (R() - .5) * 14; g.strokeStyle = '#66803a'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, h); g.lineTo(x + b, h - l - 20); g.stroke(); g.strokeStyle = k % 3 ? '#3f2412' : '#4e2f18'; g.lineWidth = 11; g.beginPath(); g.moveTo(x + b * .8, h - l + 18); g.lineTo(x + b * .95, h - l - 6); g.stroke(); } }, false),
  tuft: () => canvasTex(128, 64, (g, w, h) => { const R = rng(3); for (let k = 0; k < 46; k++) { const x = 8 + R() * 112, l = 24 + R() * 38; g.strokeStyle = ['#e9efb0', '#cbd98a', '#f6f0bd'][k % 3]; g.lineWidth = 1.6 + R() * 1.6; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + R() * 8 - 4, h - l * .6, x + R() * 24 - 12, h - l); g.stroke(); } }, false)
};

/* ---------- дороги и рельеф ---------- */
const ROADS = [{ type: 'asphalt', w: 3.7, closed: true, pts: VIL.ring }, ...VIL.roads]; // план села в village.js
const BOUNDS = VIL.bounds;
const POND = { x: -122, z: 216, r: 34 };
const HOME = (() => { // двор игрока: дом со снимка на нижней улице. Внутри двор размечен как раньше: улица вдоль z = 0, дом в точке (-20, -24)
  const [hx, hz, a, d] = PLAN.houses[458], nx = Math.sin(a), nz = Math.cos(a), ry = Math.atan2(-nx, -nz), c = Math.cos(ry), s = Math.sin(ry), BACK = 6, ox = hx - nx * (d - BACK), oz = hz - nz * (d - BACK); // дом отодвинут от дороги на 6 м
  return { on: false, garden: 32, ry, c, s, p: (x, z) => [ox + c * (x + 20) + s * z, oz - s * (x + 20) + c * z], at: (x, z, yaw = 0) => { const q = HOME.p(x, z); return { x: q[0], z: q[1], yaw: yaw + ry }; }, old: o => o && o.x > -35 && o.x < -1 && o.z > -38 && o.z < -3.9 }; })();
const PADS = [[...HOME.p(-20, -19), 20], [300, 14, 22], [288 + VIL.F.x, 196 + VIL.F.z, 34], [176 + VIL.B.x, -372 + VIL.B.z, 16], [-346 + VIL.R.x, -252 + VIL.R.z, 16]];
/* места магазинов и СТО по разметке игрока. Внутри всё размечено по-старому (улица вдоль z = 0, лицом к -z), рамка переносит здание к улице от перекрёстка */
const FR = (() => { const mk = (ox, nz, side) => { const ry = side * Math.PI / 2, c = 0, s = side, rx = -195 + (nz - 385) * .0325; return { ry, p: (x, z) => [rx + s * z, nz - s * (x - ox)], inv: (x, z) => [ox - (z - nz) / s, (x - rx) / s] }; }; return { groc: mk(48.9, 634, 1), wear: mk(76, 733.5, -1), tech: mk(214, 749, -1), sto: mk(246, 458, -1) }; })();
let MOVE = null; const moved = (x, z) => MOVE ? MOVE.p(x, z) : [x, z];
const FLATS = [[-170, 629, 11.5, 19], [-201.5, 742, 11.5, 15.5], [-208, 458, 12.9, 12.9], [-174, 527, 9.5, 24.5]], BZR = { x: 51, z: 20, in: (x, z) => Math.abs(x - 51) < 33 && Math.abs(z - 20) < 14 }, STR = { x: 186, z: -22, in: (x, z) => Math.abs(x - 186) < 32 && z > -36 && z < -6.5 }, SKL = { x: 239, z: -27, in: (x, z) => Math.abs(x - 239) < 16.5 && z > -40 && z < -14 }, FST = { x: 236, z: 19.5, ry: Math.PI, in: (x, z) => Math.abs(x - 238) < 15.5 && z > 1.5 && z < 32 }, DSD = { x: 366, z: 382.5, ry: -1.6, in: (x, z) => { const a = x - 366, b = z - 382.5, c = Math.cos(1.6), s = -Math.sin(1.6), u = a * c - b * s, v = a * s + b * c; return Math.abs(u) < 15 && v > -14.5 && v < 15; } }, KRP = (x, z, q = 2) => { const u = x - 288 - VIL.F.x, v = z - 196 - VIL.F.z; return [[-90, -15, 12.5, 5], [-66, -14.5, 7.5, 4.5], [-98, 14, 6, 3.5], [-80, 14.5, 8.5, 4], [-61, 15, 6.5, 5]].some(b => Math.abs(u - b[0]) < b[2] + q && Math.abs(v - b[1]) < b[3] + q); }, onSq = (x, z) => BZR.in(x, z) || STR.in(x, z) || SKL.in(x, z) || FST.in(x, z) || DSD.in(x, z); // ровные площадки под ними: x, z, полразмера
const RG = {}, RCELL = 16;
for (const r of ROADS) {
  const c = new THREE.CatmullRomCurve3(r.pts.map(p => new THREE.Vector3(p[0], 0, p[1])), !!r.closed, 'centripetal');
  r.len = c.getLength(); r.n = Math.ceil(r.len / 2.5); c.arcLengthDivisions = r.n * 2; c.updateArcLengths(); r.line = c.getSpacedPoints(r.n);
  r.line.forEach((p, i) => { const k = Math.floor(p.x / RCELL) + ',' + Math.floor(p.z / RCELL); (RG[k] || (RG[k] = [])).push([p.x, p.z, r, i]); });
}
// качество дорог по карте игрока: 1 ровная, 2 горка, 3 разбитая; номера точек оси, шаг 2,5 м
ROADS.forEach(r => { r.q = new Uint8Array(r.line.length); });
for (const [i, a, b, q] of [[0, 0, 524, 1], [0, 525, 827, 3], [0, 828, 1155, 1], [0, 1156, 9e3, 2], [1, 0, 9e3, 1], [2, 0, 153, 2], [2, 154, 9e3, 1], [3, 0, 9e3, 1], [4, 0, 134, 3], [8, 0, 9e3, 3], [9, 0, 9e3, 3], [10, 0, 9e3, 1], [14, 0, 197, 3], [15, 0, 9e3, 3], [17, 0, 417, 3], [18, 0, 9e3, 3], [19, 0, 9e3, 3], [20, 0, 85, 3], [20, 316, 9e3, 3], [21, 0, 9e3, 3], [25, 0, 67, 3], [28, 0, 9e3, 3], [29, 0, 9e3, 3], [30, 0, 9e3, 3]]) ROADS[i].q.fill(q, a, b + 1);
const OWN = [[-10.5, -20, 21, 17], [HOME.garden, -24, 11.5, 7.5]].map(([x, z, hw, hd]) => { const p = HOME.p(x, z); return { x: p[0], z: p[1], c: HOME.c, s: HOME.s, hw, hd }; }); // двор игрока со стоянкой и огород Петра
VIL.settle(ROADS, PADS, POND, OWN);
const PLC = { mill: { x: 436, z: -690, r: 16 }, saw: { x: -300, z: -246, r: 19 }, rail: { x: -884, z: -334, r: 34 }, quarry: { x: -185, z: -735, r: 34 }, elev: { x: -464, z: 48, r: 19 }, farm: { x: -820, z: 178, r: 27 }, cellar: { x: -748, z: -144, r: 9 }, base: { x: -456, z: 254, r: 9 } }; // необычные места, см. places.js
for (const k in PLC) { const q = PLC[k]; let b = 1e9; if (k === 'base') q.ry = 0; else for (const r of ROADS) for (const p of r.line) { const d = Math.hypot(p.x - q.x, p.z - q.z); if (d < b) { b = d; q.ry = Math.atan2(p.x - q.x, p.z - q.z); } } PADS.push([q.x, q.z, q.r]); if (k !== 'cellar') VIL.each(q.x - q.r - 6, q.x + q.r + 6, q.z - q.r - 6, q.z + q.r + 6, (i, x, z) => { if (Math.hypot(x - q.x, z - q.z) < q.r + 4 && VIL.kind[i]) { VIL.kind[i] = 0; VIL.tint.set([158, 144, 100, 200], i * 4); } if (k === 'quarry' && Math.hypot(x - q.x, z - q.z) < 30) { VIL.kind[i] = 0; VIL.tint.set([206, 184, 128, 255], i * 4); } }); } // вокруг построек не пашут
const FRIEND = (() => { const L = VIL.lots.find(l => l.id === 224), P = (u, v) => [L.x + L.tx * u + L.nx * v, L.z + L.tz * u + L.nz * v], g = P(1.6, L.f - 1.6); return { id: 224, x: g[0], z: g[1], P, home: P(0, 14), face: Math.atan2(L.nx, L.nz) }; })(); // дом подруги по разметке игрока
DATA.people.push({ id: 'podruga', name: 'Подруга', girl: true, near: true, face: FRIEND.face, home: FRIEND.home, plan: [[8, FRIEND.x, FRIEND.z], [21.5, null]], lines: ['Привет! Я тебя по мотору узнала.', 'Прокатишь до магазина?', 'Заезжай вечером, чаю попьём.'] });
function roadAt(x, z, rad = 2) { // ближайшая дорога: расстояние до осевой и сама дорога
  let best = 1e9, road = null, idx = 0, rb = 1e9, ri = 0; const cx = Math.floor(x / RCELL), cz = Math.floor(z / RCELL);
  for (let i = -rad; i <= rad; i++) for (let j = -rad; j <= rad; j++) { const L = RG[(cx + i) + ',' + (cz + j)]; if (L) for (const p of L) { const d = (p[0] - x) ** 2 + (p[1] - z) ** 2, e = Math.sqrt(d) - p[2].w; if (e < best) { best = e; road = p[2]; idx = p[3]; } if (e < rb && p[2] === ROADS[0]) { rb = e; ri = p[3]; } } }
  if (rb < -.2 && road !== ROADS[0]) return { edge: rb, road: ROADS[0], idx: ri }; // на перекрёстке главная - кольцо
  return { edge: best, road, idx };
}
const UP = (() => { const L = ROADS[2].line, X = []; let k = 0; for (let z = 385; z <= 1444; z += 4) { while (k < L.length - 2 && L[k + 1].z < z) k++; X.push(L[k].x); } return { X, at: z => X[clamp(Math.round((z - 385) / 4), 0, X.length - 1)] }; })(); // улица от перекрёстка на юг: ровный подъём
const HILL = (() => { // высоты дорог по карте игрока: фиолетовые ровные, главная улица - в гору к развилке, спуск к речке и снова вверх. Сетка 12 м: доля и высота
  const S = 12, X0 = BOUNDS.x0 - 24, Z0 = -640, NX = 300, NZ = 140, A = new Float32Array(NX * NZ), Y = new Float32Array(NX * NZ), M = new Float32Array(NX * NZ).fill(1e9), WS = new Float32Array(NX * NZ), P = [], F = 230;
  const path = (r, K) => { const L = ROADS[r].line; for (let k = K[0][0]; k <= Math.min(L.length - 1, K[K.length - 1][0]); k += 5) { let j = 0; while (j < K.length - 2 && K[j + 1][0] < k) j++; const a = K[j], b = K[j + 1], t = clamp((k - a[0]) / (b[0] - a[0])), e = lerp(t, t * t * (3 - 2 * t), .6); P.push([L[k].x, L[k].z, lerp(a[1], b[1], e), lerp(a[2], b[2], t)]); } };
  path(0, [[60, 0, 1], [300, 0, 1], [430, 1, 1], [525, 3, 1], [610, 3, 0]]); path(0, [[815, 1.8, 0], [845, 2, 1], [1156, 7.6, 1], [1266, 2.4, 1], [1316, 2.2, 1], [1382, 12.2, 1], [1540, 3.9, 1], [1560, 3.8, 1], [1645, 1.6, 1], [1682, .4, 0]]); path(1, [[12, 3.8, 1], [250, 3, 1], [505, 3, 1]]);
  const each = f => { for (const p of P) for (let j = Math.max(0, Math.ceil((p[1] - F - Z0) / S)); j <= Math.min(NZ - 1, (p[1] + F - Z0) / S); j++) for (let i = Math.max(0, Math.ceil((p[0] - F - X0) / S)); i <= Math.min(NX - 1, (p[0] + F - X0) / S); i++) f(p, j * NX + i, (p[0] - X0 - i * S) ** 2 + (p[1] - Z0 - j * S) ** 2); };
  each((p, c, d) => { if (d < M[c]) M[c] = d; }); each((p, c, d) => { const q = (d - M[c]) / (2 * (22 * 22 + M[c] * .3)); if (q > 9) return; const g = Math.exp(-q); WS[c] += g; Y[c] += g * p[2]; A[c] += g * p[3]; });
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const c = j * NX + i; if (!WS[c]) continue; const x = X0 + i * S, z = Z0 + j * S, m = Math.sqrt(M[c]); Y[c] /= WS[c]; A[c] = A[c] / WS[c] * (1 - smooth(40, 225, m)) * lerp(smooth(10, 75, VIL.sample(VIL.near, x, z)), 1, 1 - smooth(14, 55, m)) * lerp(smooth(POND.r + 4, POND.r + 90, Math.hypot(x - POND.x, z - POND.z)) * (z > 385 ? smooth(20, 200, Math.abs(x - UP.at(z))) : 1), 1, 1 - smooth(14, 75, m)); }
  return (x, z, h) => { const u = (x - X0) / S, v = (z - Z0) / S, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i > NX - 2 || j > NZ - 2) return h; const a = u - i, b = v - j, k = j * NX + i, g = q => (q[k] * (1 - a) + q[k + 1] * a) * (1 - b) + (q[k + NX] * (1 - a) + q[k + NX + 1] * a) * b, w = g(A); if (w < .001) return h; let y = 0, s = 0; for (const [n, e] of [[k, (1 - a) * (1 - b)], [k + 1, a * (1 - b)], [k + NX, (1 - a) * b], [k + NX + 1, a * b]]) if (WS[n]) { y += Y[n] * e; s += e; } return h + (y / s - h) * w; };
})();
const LOW = (() => { // на главной улице дорога идёт по насыпи, дворы и дома ниже неё. Сетка 3 м, дальше от дороги земля сходится с прежней
  const S = 3, L = ROADS[0].line, a = 1345, b = 1605, D = 2.2, X0 = -330, Z0 = 260, NX = 220, NZ = 140, G = new Float32Array(NX * NZ), E = new Float32Array(NX * NZ), other = [], yards = VIL.lots.filter(l => l.hx > X0 && l.hx < X0 + NX * S && l.hz > Z0 && l.hz < Z0 + NZ * S); ROADS.forEach((r, i) => { if (i) for (let k = 0; k < r.line.length; k += 2) { const p = r.line[k]; if (p.x > X0 - 30 && p.x < X0 + NX * S + 30 && p.z > Z0 - 30 && p.z < Z0 + NZ * S + 30) other.push(p); } });
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = X0 + i * S, z = Z0 + j * S; let d = 1e9, n = 0; for (let k = a - 30; k <= b + 30; k++) { const e = (L[k].x - x) ** 2 + (L[k].z - z) ** 2; if (e < d) { d = e; n = k; } } d = Math.sqrt(d); if (d > 110) continue; let w = smooth(5.5, 21, d); for (const l of yards) w = Math.max(w, (1 - smooth(8, 15, Math.hypot(l.hx - x, l.hz - z))) * smooth(4.6, 11, d)); let v = D * w * (1 - smooth(52, 108, d)) * smooth(12, 40, VIL.sample(VIL.near, x, z)); E[j * NX + i] = smooth(a, a + 40, n) * (1 - smooth(b - 45, b, n)); if (v < .001) continue; let o = 1e9; for (const p of other) o = Math.min(o, (p.x - x) ** 2 + (p.z - z) ** 2); G[j * NX + i] = v * smooth(5, 26, Math.sqrt(o)); }
  for (let q = 0; q < 3; q++) for (const [n, m, s, w] of [[NZ, NX, 1, NX], [NX, NZ, NX, 1]]) for (let j = 0; j < n; j++) { const l = Array.from({ length: m }, (_, i) => E[j * w + i * s]); for (let i = 0; i < m; i++) { let v = 0; for (let k = -5; k <= 5; k++) v += l[clamp(i + k, 0, m - 1)]; E[j * w + i * s] = v / 11; } } // концы насыпи сходят на нет плавно
  for (let k = 0; k < G.length; k++) G[k] *= E[k];
  return (x, z) => { const u = (x - X0) / S, v = (z - Z0) / S, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i > NX - 2 || j > NZ - 2) return 0; const e = u - i, f = v - j, k = j * NX + i; return (G[k] * (1 - e) + G[k + 1] * e) * (1 - f) + (G[k + NX] * (1 - e) + G[k + NX + 1] * e) * f; };
})();
const PLOT = { x: HOME.p(-23.1, -20)[0], z: HOME.p(-23.1, -20)[1], y: null }; // ровная площадка под домом и сараем игрока
function H(x, z) { const h = H0(x, z), px = x - PLOT.x, pz = z - PLOT.z;
  if (px * px + pz * pz < 640) { const d = Math.hypot(Math.max(0, Math.abs(HOME.c * px - HOME.s * pz) - 8.2), Math.max(0, Math.abs(HOME.s * px + HOME.c * pz) - 8)); const u = HOME.c * px - HOME.s * pz - 23.1, v = HOME.s * px + HOME.c * pz - 20, du = Math.abs(u + 19.25); if (PLOT.y === null) PLOT.y = H0(...HOME.p(-25, -18)); const y = d < 5 ? lerp(PLOT.y, h, smooth(0, 5, d)) : h;
    if (du < 5.4 && v < 1.5 && v > -15) { const k = (v + 15) / 16.5; return lerp(lerp(PLOT.y, H0(...HOME.p(u, 1.5)), lerp(k, k * k * (3 - 2 * k), .35)), y, smooth(2.7, 5.4, du)); } // пологий спуск от дороги во двор
    return y; }
  if (z > 440 && z < 770 && x > -226 && x < -150) for (const f of FLATS) { const d = Math.hypot(Math.max(0, Math.abs(x - f[0]) - f[2]), Math.max(0, Math.abs(z - f[1]) - f[3])); if (d < 5) return lerp(f[4] === undefined ? f[4] = H0(f[0], f[1]) : f[4], h, smooth(0, 5, d)); } return h; }
function H0(x, z) {
  let m = smooth(10, 170, Math.max(Math.abs(x) - 190, Math.abs(z) - 60)) * VIL.sample(VIL.hill, x, z);
  if (m) for (const p of PADS) m *= smooth(p[2], p[2] + 60, Math.hypot(x - p[0], z - p[1]));
  const dp = Math.hypot(x - POND.x, z - POND.z); m *= smooth(POND.r, POND.r + 60, dp);
  let h = m ? m * (8 * Math.sin(x * .0085 + 1) * Math.cos(z * .0092) + 3 * Math.sin(x * .017 + z * .012)) : 0;
  if (z > 385 && x < 700) { const dx = x - UP.at(z), s = z - 385, n = smooth(20, 310, VIL.sample(VIL.near, x, z)); h = lerp(h, 3.9, smooth(0, 90, s) * (1 - smooth(130, 340, Math.abs(dx))) * n) + (s < 90 ? s * s / 180 : s < 390 ? s - 45 : 345 + 55 * (1 - Math.exp((390 - s) / 55))) * .03 * n * (1 - smooth(110, 640, dx)); }
  h = HILL(x, z, h) - LOW(x, z); { const q = PLC.quarry, u = x - q.x, v = z - q.z, d = Math.hypot(u, v); if (d < 46) { const e = Math.max(0, (u * Math.sin(q.ry) + v * Math.cos(q.ry)) / (d || 1)); h -= 7 * (1 - smooth(9, 26 + 18 * e ** 4, d)); } } // карьер: чаша с пологим съездом
  return h - Math.max(2.4 * (1 - smooth(POND.r * .5, POND.r + 5, dp)), VIL.sample(VIL.deep, x, z));
}
const TSTEP = 10; // сетка земли крупная, поэтому полотно дороги не ниже её граней: иначе земля вылезает сквозь асфальт
function terrY(x, z) { const u = (x - BOUNDS.x0) / TSTEP, v = (z - BOUNDS.z0) / TSTEP, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, P = (p, q) => { const X = BOUNDS.x0 + p * TSTEP, Z = BOUNDS.z0 + q * TSTEP, k = VIL.cell(X, Z); return H(X, Z) - (Math.hypot(X - POND.x, Z - POND.z) < 38 || k >= 0 && VIL.deep[k] > .02 ? 1.2 : 0); }; const p1 = P(i + 1, j), p2 = P(i, j + 1); return a + b < 1 ? P(i, j) * (1 - a - b) + p1 * a + p2 * b : P(i + 1, j + 1) * (a + b - 1) + p2 * (1 - a) + p1 * (1 - b); }
const FINE = new Set(), fineAt = (x, z) => FINE.size > 0 && FINE.has(Math.floor((z - BOUNDS.z0) / TSTEP) * Math.round((BOUNDS.x1 - BOUNDS.x0) / TSTEP) + Math.floor((x - BOUNDS.x0) / TSTEP)); // клетки с мелкой сеткой: там полотно лежит прямо по земле
const roadY = (x, z) => { const h = H(x, z); if (fineAt(x, z) && fineAt(x - 1.1, z) && fineAt(x + 1.1, z) && fineAt(x, z - 1.1) && fineAt(x, z + 1.1)) return h + .02; return Math.min(h + .22, Math.max(h, terrY(x, z) + .015)); };

/* ---------- стыки дорог: общее полотно со скруглёнными углами ---------- */
const JOINTS = [];
{
  const near = (r, x, z, R) => { const L = r.line, o = []; for (let k = 0; k < L.length - 1; k++) if (Math.hypot(L[k].x - x, L[k].z - z) < R) o.push([L[k].x, L[k].z, L[k + 1].x, L[k + 1].z]); return o; };
  for (const r of ROADS) { if (r.closed) continue; for (const q of [r.line[0], r.line[r.line.length - 1]]) { const arms = ROADS.map(s => [s, near(s, q.x, q.z, 34)]).filter(a => a[1].length && (a[0] === r || a[1].some(s => Math.hypot(s[0] - q.x, s[1] - q.z) < a[0].w + 4))); if (arms.length < 2) continue; const old = JOINTS.find(j => Math.hypot(j.x - q.x, j.z - q.z) < 12); if (old) { for (const a of arms) if (!old.arms.some(b => b[0] === a[0])) old.arms.push(a); if (r.type === 'asphalt') old.hard++; continue; } JOINTS.push({ x: q.x, z: q.z, arms, hard: r.type === 'asphalt' ? 1 : 0 }); } }
  for (const j of JOINTS) { j.type = j.hard ? 'asphalt' : 'dirt'; j.R = j.hard ? 19 : 11; if (j.hard) for (; j.R < 32; j.R++) { // на острой развилке стык длится, пока дороги не разойдутся
    const e = []; for (const [s, L] of j.arms) if (s.type === 'asphalt') for (const [ax, az, bx, bz] of L) { const p = Math.hypot(ax - j.x, az - j.z), q = Math.hypot(bx - j.x, bz - j.z); if ((p - j.R) * (q - j.R) <= 0) e.push([ax + (bx - ax) * (j.R - p) / (q - p || 1), az + (bz - az) * (j.R - p) / (q - p || 1), s]); }
    if (!e.some((a, i) => e.some((b, k) => k > i && Math.hypot(a[0] - b[0], a[1] - b[1]) < a[2].w + b[2].w + .6 && a[2] !== b[2]))) break; } j.k = j.hard ? 7 : 4.5; j.f = (x, z) => { let m = 1e9; const E = []; for (const [s, L] of j.arms) { if (j.hard && s.type !== 'asphalt') continue; let d = 1e9; for (const [ax, az, bx, bz] of L) { const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t)); } E.push(d - s.w - .1); } for (const e of E.sort((a, b) => a - b)) { if (m === 1e9) { m = e; continue; } const h = Math.max(j.k - Math.abs(m - e), 0) / j.k; m = Math.min(m, e) - h * h * j.k * .25; } return m; }; }
}
function jointAt(x, z) { for (const j of JOINTS) if (Math.abs(x - j.x) < j.R && Math.abs(z - j.z) < j.R && Math.hypot(x - j.x, z - j.z) < j.R && j.f(x, z) < .1) return j.type; return null; }

const colliders = []; // {x0,x1,z0,z1} или {x,z,r}
function addBoxCol(x0, x1, z0, z1) { if (MOVE) { const a = MOVE.p(x0, z0), b = MOVE.p(x1, z1); x0 = a[0]; z0 = a[1]; x1 = b[0]; z1 = b[1]; } else if (HOME.on) { const [x, z] = HOME.p((x0 + x1) / 2, (z0 + z1) / 2); return void colliders.push({ x, z, c: HOME.c, s: HOME.s, hw: Math.abs(x1 - x0) / 2, hd: Math.abs(z1 - z0) / 2 }); } colliders.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1) }); }
const CG = new Map(); let cgN = 0; // препятствия по клеткам 16 м
function solids(x, z) { for (; cgN < colliders.length; cgN++) { const c = colliders[cgN], e = c.hw !== undefined ? Math.hypot(c.hw, c.hd) : c.r, b = c.x0 !== undefined ? [c.x0, c.x1, c.z0, c.z1] : [c.x - e, c.x + e, c.z - e, c.z + e]; for (let i = Math.floor((b[0] - 5) / 16); i <= Math.floor((b[1] + 5) / 16); i++) for (let j = Math.floor((b[2] - 5) / 16); j <= Math.floor((b[3] + 5) / 16); j++) { const k = i * 4096 + j, L = CG.get(k); L ? L.push(c) : CG.set(k, [c]); } } return CG.get(Math.floor(x / 16) * 4096 + Math.floor(z / 16)) || []; }
function pushOut(p, r) { // выталкивает круг из препятствий, возвращает нормаль удара
  let hit = null;
  for (const c of solids(p.x, p.z)) {
    if (c.hw !== undefined) { const dx = p.x - c.x, dz = p.z - c.z, u = dx * c.c - dz * c.s, v = dx * c.s + dz * c.c, a = clamp(u, -c.hw, c.hw), b = clamp(v, -c.hd, c.hd); let eu = u - a, ev = v - b, d = Math.hypot(eu, ev), k; if (d >= r) continue; if (d > 1e-5) { eu /= d; ev /= d; k = r - d; } else { const f = c.hw - Math.abs(u), g = c.hd - Math.abs(v); if (f < g) { eu = Math.sign(u) || 1; ev = 0; k = f + r; } else { eu = 0; ev = Math.sign(v) || 1; k = g + r; } } const nx = eu * c.c + ev * c.s, nz = -eu * c.s + ev * c.c; p.x += nx * k; p.z += nz * k; hit = [nx, nz]; continue; }
    if (c.r !== undefined) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), R = r + c.r; if (d < R && d > 1e-5) { p.x = c.x + dx / d * R; p.z = c.z + dz / d * R; hit = [dx / d, dz / d]; } continue; }
    const qx = clamp(p.x, c.x0, c.x1), qz = clamp(p.z, c.z0, c.z1), dx = p.x - qx, dz = p.z - qz, d = Math.hypot(dx, dz);
    if (d >= r) continue;
    if (d > 1e-5) { p.x = qx + dx / d * r; p.z = qz + dz / d * r; hit = [dx / d, dz / d]; }
    else { const a = [p.x - c.x0, c.x1 - p.x, p.z - c.z0, c.z1 - p.z], k = a.indexOf(Math.min(...a)); if (k === 0) p.x = c.x0 - r; if (k === 1) p.x = c.x1 + r; if (k === 2) p.z = c.z0 - r; if (k === 3) p.z = c.z1 + r; hit = [[-1, 0], [1, 0], [0, -1], [0, 1]][k]; }
  }
  return hit;
}

/* ---------- заезды: от дороги к домам, магазинам, школе, СТО и заправке ---------- */
{ const P = DATA.people.find(o => o.id === 'panas'); Object.assign(P, { near: true, face: Math.PI + HOME.ry, home: HOME.p(-1.5, -20), plan: [[6.5, ...HOME.p(-3, -12.6)], [20, null]] }); for (const [id, k] of [['olya', 'groc'], ['maryna', 'wear'], ['ihor', 'tech'], ['vasyl', 'sto']]) { const o = DATA.people.find(q => q.id === id), F = FR[k]; o.near = true; o.face += F.ry; o.home = F.p(...o.home); o.plan = o.plan.map(q => q[1] === null ? q : [q[0], ...F.p(q[1], q[2])]); } } // дед Панас - сосед игрока
const SANYA = { x: 100, s: -1 }; // двор Санька
const LOTS = [[-150, -1], [-114, -1], [-57, -1], [21, -1], [62, -1], [100, -1], [140, -1], [-157, 1], [-95, 1], [-20, 1], [140, 1], [172, 1], [-20, -1], [-85, -1], [-124, 1]];
const DRIVES = []; // {type, w, pts, flare} - лента, {type, box:[x0,x1,z0,z1]} - площадка
{
  const mid = x => { let b = 1e9, z = 0; for (const p of ROADS[0].line) if (Math.abs(p.z) < 60 && Math.abs(p.x - x) < b) { b = Math.abs(p.x - x); z = p.z; } return z; };
  const lane = (type, w, pts, flare) => DRIVES.push({ type, w, pts, flare: flare || 0 }), yard = (x0, x1, z0, z1) => DRIVES.push({ type: 'paved', box: [x0, x1, z0, z1] }), from = (x, s) => [x, mid(x) + s * 3.3];
  for (const [x, s] of LOTS) lane('gravel', 1.5, [from(x, s), [x, s * 16.2]], 3);
  lane('gravel', 2.1, [HOME.p(-19.25, 2.7), HOME.p(-19.25, -15.2)], 1); lane('gravel', 3.1, [HOME.p(-25.2, -16.2), HOME.p(-13.2, -16.2)]); // двор игрока и сарай
  for (const l of VIL.lots) { const P = (u, v) => [l.x + l.tx * u + l.nx * v, l.z + l.tz * u + l.nz * v], b0 = 17.7 - l.d + l.r.w - .4; lane(l.drv, 1.5, [P(l.gate, b0), P(l.gate, l.f), P(l.gate, 17.7 + 3)], 1); DRIVES[DRIVES.length - 1].lot = true; } // свой заезд в каждый двор
  lane('paved', 2.6, [from(95, 1), [95, 9.2]], 1); yard(90.3, 99.7, 9, 18.7); // почта
  const fy = (F, x0, x1, z0, z1) => { const a = F.p(x0, z0), b = F.p(x1, z1); yard(Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1])); }, fl = (F, w, L) => lane('paved', w, L.map(q => F.p(...q)), 1);
  fl(FR.groc, 3, [[43, 3], [43, 6]]); fl(FR.groc, 2.6, [[55, 3], [55, 9.2]]); fy(FR.groc, 36.8, 52.4, 4.2, 19.3); fy(FR.groc, 48.5, 62, 9, 19.2); fl(FR.wear, 2.6, [[76, 3], [76, 9.4]]); fy(FR.wear, 70, 82, 9, 18.9); fl(FR.tech, 2.8, [[214, 3], [214, 9.8]]); fy(FR.tech, 206.5, 222, 9, 17.4); fl(FR.sto, 4.2, [[247, 3], [247, 8.6]]);
  lane('paved', 2.4, [[283, -8.6], [288.5, -4.5], [293.5, 1], [296, 5.8]], 1); lane('paved', 2.4, [[322, -18.6], [315, -11.5], [309, -3], [307, 5.8]], 1); // заправка: въезд и выезд
  const { F, R, B } = VIL, sh = (S, L) => L.map(p => [p[0] + S.x, p[1] + S.z]); lane('gravel', 2, sh(F, [[292, 191.5], [290.6, 196], [290, 201.3]])); lane('gravel', 1.6, sh(R, [[-346, -255], [-346, -248.8]])); lane('gravel', 1.6, sh(B, [[176, -375], [179, -371], [182, -366.8]])); CIVIC.lanes(lane); // ферма, лесник, пасека
  for (const d of DRIVES) { if (d.box) { d.bb = d.box; continue; }
    const c = new THREE.CatmullRomCurve3(d.pts.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal'); d.len = c.getLength(); d.line = c.getSpacedPoints(Math.ceil(d.len / (d.lot ? 1.6 : 1))); const X = d.line.map(p => p.x), Z = d.line.map(p => p.z); d.bb = [Math.min(...X) - d.w, Math.max(...X) + d.w, Math.min(...Z) - d.w, Math.max(...Z) + d.w]; }
}
const DG = new Map(); for (const d of DRIVES) for (let i = Math.floor((d.bb[0] - 9) / 24); i <= Math.floor((d.bb[1] + 9) / 24); i++) for (let j = Math.floor((d.bb[2] - 9) / 24); j <= Math.floor((d.bb[3] + 9) / 24); j++) { const k = i * 1e4 + j; DG.has(k) ? DG.get(k).push(d) : DG.set(k, [d]); } // заезды по клеткам 24 м
function driveAt(x, z) { // насколько далеко край ближайшего заезда; меньше нуля - стоим на нём
  let e = 9, type = null;
  for (const d of DG.get(Math.floor(x / 24) * 1e4 + Math.floor(z / 24)) || []) { const b = d.bb, o = Math.max(b[0] - x, x - b[1], b[2] - z, z - b[3]); if (o >= e) continue; let q = o;
    if (!d.box) { q = 1e9; const L = d.line; for (let i = 1; i < L.length; i++) { const a = L[i - 1], c = L[i], dx = c.x - a.x, dz = c.z - a.z, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)); q = Math.min(q, Math.hypot(x - a.x - dx * t, z - a.z - dz * t)); } q -= d.w; }
    if (q < e) { e = q; type = d.type; } }
  return { edge: e, type };
}
const SHOULDER = 1.5, onShoulder = (x, z) => { const a = roadAt(x, z); return a.road && a.road.type === 'asphalt' && a.edge < SHOULDER - .25; };
function surfAt(x, z) { if (Math.abs(x - BZR.x) < 32 && z > 5.5 && z < 31 || Math.abs(x - STR.x) < 30 && z > -33 && z < -6 || Math.abs(x - SKL.x) < 15 && z > -38 && z < -13 || Math.abs(x - 238.5) < 14 && z > 2 && z < 31) return 'asphalt'; const a = roadAt(x, z); if (a.edge < .3) return a.road.type; if (a.edge < 6) { const j = jointAt(x, z); if (j) return j; } const d = driveAt(x, z); return d.edge < .2 ? d.type === 'paved' ? 'asphalt' : 'dirt' : a.road && a.road.type === 'asphalt' && a.edge < SHOULDER - .2 ? 'dirt' : 'grass'; }

/* ---------- сборка мира ---------- */
function buildWorld(scene) {
  const W = { mats: {} }, M = W.mats, R = rng(77);
  const lam = (map, o = {}) => new THREE.MeshLambertMaterial(Object.assign({ map, vertexColors: true }, o));
  M.plain = lam(null); M.plaster = lam(TEX.plaster()); M.slate = lam(TEX.slate()); M.wood = lam(TEX.wood()); M.brick = lam(TEX.brick()); M.tile = lam(TEX.tile()); M.ribs = lam(TEX.ribs());
  M.glow = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: lin('#ffb347'), emissiveIntensity: 0 });
  M.glass = new THREE.MeshPhongMaterial({ color: lin('#9fc4d6'), transparent: true, opacity: .28, shininess: 90 });

  // рельеф
  const step = TSTEP, nx = (BOUNDS.x1 - BOUNDS.x0) / step, nz = (BOUNDS.z1 - BOUNDS.z0) / step, P = [], C = [], U = [], I = [];
  const cg = lin('#7f9a45'), cg2 = lin('#a0a350'), wheat = lin('#d6b264'), plow = lin('#7c5a3c'), dry = lin('#b39f68'), sunf = lin('#8a8b3c'), sand = lin('#c2ab78'), reed = lin('#5f8a34'), c = new THREE.Color(), tc = new THREE.Color();
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = BOUNDS.x0 + i * step, z = BOUNDS.z0 + j * step; { const k = VIL.cell(x, z); P.push(x, H(x, z) - (Math.hypot(x - POND.x, z - POND.z) < 38 || k >= 0 && VIL.deep[k] > .02 ? 1.2 : 0), z); } U.push(x / 7, z / 7); ground(x, z); C.push(c.r, c.g, c.b);
  }
  function ground(x, z) {
    c.copy(cg).lerp(cg2, clamp(.5 + .5 * Math.sin(x * .021 + Math.sin(z * .017) * 2)) * .8);
    { const n = VIL.sample(VIL.near, x, z), e = smooth(30, 130, Math.max(Math.abs(x) - 190, Math.abs(z) - 60)); c.lerp(dry, .62 * smooth(45, 150, n) * e); } // у воды зелено, на буграх трава выгорела
    const f = fieldAt(x, z); if (f) c.lerp({ wheat, plow, sun: sunf, stub: wheat }[f], .92); { const i = VIL.cell(x, z) * 4, a = i < 0 ? 0 : VIL.tint[i + 3]; if (a) c.lerp(tc.setRGB(VIL.tint[i] / 262, VIL.tint[i + 1] / 268, Math.min(1, VIL.tint[i + 2] / 212)).convertSRGBToLinear(), a > 220 ? .96 : .92); } // цвет земли со снимка
    { const n = VIL.sample(VIL.near, x, z); if (n < 70) c.lerp(reed, (VIL.tint[Math.max(0, VIL.cell(x, z)) * 4 + 3] ? .18 : .6) * (1 - smooth(14, 60, n))); } const dp = Math.hypot(x - POND.x, z - POND.z); c.lerp(sand, .75 * (1 - smooth(POND.r - 1, POND.r + 7, dp)));
  }
  // на склоне у главной улицы шаг 10 м груб: такие клетки делим мельче, а край подгоняем к соседям без щелей
  const fine = FINE, FN = 10, hv = (i, j) => P[(j * (nx + 1) + i) * 3 + 1];
  { const L = ROADS[0].line, seen = new Set(); for (let q = 0; q < L.length; q += 2) { const ci = Math.floor((L[q].x - BOUNDS.x0) / step), cj = Math.floor((L[q].z - BOUNDS.z0) / step); if (Math.abs(LOW(L[q].x + 20, L[q].z + 20)) + Math.abs(LOW(L[q].x - 20, L[q].z - 20)) + Math.abs(LOW(L[q].x + 20, L[q].z - 20)) + Math.abs(LOW(L[q].x - 20, L[q].z + 20)) < .01) continue; for (let j = cj - 5; j <= cj + 5; j++) for (let i = ci - 5; i <= ci + 5; i++) { const key = j * nx + i; if (seen.has(key)) continue; seen.add(key); let e = 0, x = BOUNDS.x0 + i * step, z = BOUNDS.z0 + j * step; for (let u = 0; u < 5; u++) for (let v = 0; v < 5; v++) { const a = u / 4, b = v / 4, m = a + b < 1 ? hv(i, j) + (hv(i + 1, j) - hv(i, j)) * a + (hv(i, j + 1) - hv(i, j)) * b : hv(i + 1, j + 1) + (hv(i, j + 1) - hv(i + 1, j + 1)) * (1 - a) + (hv(i + 1, j) - hv(i + 1, j + 1)) * (1 - b); e = Math.max(e, Math.abs(H(x + a * step, z + b * step) - m)); } if (e > .05) fine.add(key); } } }
  { const q = PLC.quarry, ci = Math.floor((q.x - BOUNDS.x0) / step), cj = Math.floor((q.z - BOUNDS.z0) / step); for (let j = cj - 5; j <= cj + 5; j++) for (let i = ci - 5; i <= ci + 5; i++) fine.add(j * nx + i); }
  const FP = [], FC = [], FU = [], FI = [], FM = []; for (const key of fine) { const i = key % nx, j = (key - i) / nx, x0 = BOUNDS.x0 + i * step, z0 = BOUNDS.z0 + j * step, o = FP.length / 3, E = [fine.has(key - 1), fine.has(key + 1), fine.has(key - nx), fine.has(key + nx)];
    for (let v = 0; v <= FN; v++) for (let u = 0; u <= FN; u++) { const a = u / FN, b = v / FN, x = x0 + a * step, z = z0 + b * step; let y = H(x, z); if (u === 0 && !E[0]) y = lerp(hv(i, j), hv(i, j + 1), b); else if (u === FN && !E[1]) y = lerp(hv(i + 1, j), hv(i + 1, j + 1), b); else if (v === 0 && !E[2]) y = lerp(hv(i, j), hv(i + 1, j), a); else if (v === FN && !E[3]) y = lerp(hv(i, j + 1), hv(i + 1, j + 1), a); if (u % FN === 0 && v % FN === 0) y = hv(i + u / FN, j + v / FN); FP.push(x, y, z); FU.push(x / 7, z / 7); ground(x, z); FC.push(c.r, c.g, c.b); const n = new THREE.Vector3(H(x - .6, z) - H(x + .6, z), 1.2, H(x, z - .6) - H(x, z + .6)).normalize(); FM.push(n.x, n.y, n.z); if (u < FN && v < FN) { const p = o + v * (FN + 1) + u, r = p + FN + 1; FI.push(p, r, p + 1, r, r + 1, p + 1); } } }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { if (fine.has(j * nx + i)) continue; const a = j * (nx + 1) + i, b = a + nx + 1, k = (j / 32 | 0) * 64 + (i / 32 | 0); (I[k] || (I[k] = [])).push(a, b, a + 1, b, b + 1, a + 1); }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); tg.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); tg.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); tg.setIndex(I.flat()); tg.computeVertexNormals();
  W.ground = (x, z) => { ground(x, z); return c; }; const terrain = { material: lam(TEX.grass()) }; W.terrain = terrain.material;
  if (FI.length) { const g = new THREE.BufferGeometry(); for (const [k, A, n] of [['position', FP, 3], ['color', FC, 3], ['uv', FU, 2], ['normal', FM, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(A, n)); g.setIndex(FI); const m = new THREE.Mesh(g, terrain.material); m.receiveShadow = true; scene.add(m); W.fine = [fine.size, FI.length / 3]; }
  I.forEach((L, k) => { const g = new THREE.BufferGeometry(), i = k % 64, j = k / 64 | 0; for (const a in tg.attributes) g.setAttribute(a, tg.attributes[a]); g.setIndex(L); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(BOUNDS.x0 + (i * 32 + 16) * step, 0, BOUNDS.z0 + (j * 32 + 16) * step), 235); const m = new THREE.Mesh(g, terrain.material); m.receiveShadow = true; scene.add(m); }); // земля кусками по 320 м
  { // берег пруда мелкой сеткой, чтобы кромка воды была ровной
    const p = [], q = [], u = [], id = [], A = 64, R2 = 22; for (let r = 0; r <= R2; r++) for (let a = 0; a <= A; a++) { const d = 10 + r / R2 * 41, x = POND.x + Math.sin(a / A * 6.28319) * d, z = POND.z + Math.cos(a / A * 6.28319) * d; p.push(x, H(x, z) + .012, z); u.push(x / 7, z / 7); ground(x, z); q.push(c.r, c.g, c.b); if (r < R2 && a < A) { const k = r * (A + 1) + a; id.push(k, k + A + 1, k + 1, k + 1, k + A + 1, k + A + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(q, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(id); g.computeVertexNormals(); const m = new THREE.Mesh(g, terrain.material); m.receiveShadow = true; scene.add(m); }

  // полотно дорог
  for (const r of ROADS) {
    const p = [], u = [], id = [], n = r.line.length, y0 = (r.type === 'asphalt' ? .07 : .05) - ROADS.indexOf(r) * .0012, seg = 6; let L = 0;
    for (let k = 0; k < n; k++) {
      const a = r.line[r.closed ? (k - 1 + n - 1) % (n - 1) : Math.max(0, k - 1)], b = r.line[r.closed ? (k + 1) % (n - 1) : Math.min(n - 1, k + 1)], q = r.line[k];
      const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; if (k) L += q.distanceTo(r.line[k - 1]);
      for (let s = 0; s <= seg; s++) { const o = (s / seg - .5) * 2 * (r.w + .25), x = q.x - dz / l * o, z = q.z + dx / l * o; p.push(x, roadY(x, z) + y0, z); u.push(s / seg, L / (r.type === 'asphalt' ? 11 : 5)); }
      if (k < n - 1) for (let s = 0; s < seg; s++) { const v = k * (seg + 1) + s; id.push(v, v + 1, v + seg + 1, v + 1, v + seg + 2, v + seg + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(id); g.computeVertexNormals();
    const key = 'road_' + r.type; M[key] = M[key] || new THREE.MeshLambertMaterial({ map: TEX[r.type](), polygonOffset: true, polygonOffsetFactor: r.type === 'asphalt' ? -4 : -2, polygonOffsetUnits: -4 });
    let mat = M[key]; if (r.type === 'asphalt') { const S = q => q === 3 ? 'bad' : q ? 'good' : 0, K = k => k ? M['road_' + k] = M['road_' + k] || new THREE.MeshLambertMaterial({ map: TEX[k](), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }) : M[key]; mat = []; for (let k = 0, s = 0; k < n; k++) if (k === n - 1 || S(r.q[k]) !== S(r.q[s])) { g.addGroup(s * seg * 6, (k - s) * seg * 6, mat.length); mat.push(K(S(r.q[s]))); s = k; } }
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m);
  }

  // грунтовая обочина вдоль асфальта
  { M.shoulder = new THREE.MeshLambertMaterial({ map: TEX.shoulder(), alphaTest: .5, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    for (const r of ROADS) { if (r.type !== 'asphalt') continue; const n = r.line.length, S = 160; let L = 0; for (let s0 = 0; s0 < n - 1; s0 += S) { const p = [], u = [], id = [], e = Math.min(n - 1, s0 + S), ok = [];
      for (let k = s0; k <= e; k++) { const a = r.line[r.closed ? (k - 1 + n - 1) % (n - 1) : Math.max(0, k - 1)], b = r.line[r.closed ? (k + 1) % (n - 1) : Math.min(n - 1, k + 1)], q = r.line[k], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; if (k > s0) L += q.distanceTo(r.line[k - 1]);
        for (const s of [-1, 1]) for (let i = 0; i <= 4; i++) { const o = s * (r.w + .05 + SHOULDER * i / 4), x = q.x - dz / l * o, z = q.z + dx / l * o, h = H(x, z), y = Math.max(roadY(x, z), h), t = roadAt(x, z); p.push(x, y + .05, z); u.push(i / 4, L / 5 + (s > 0 ? .4 : 0)); ok.push(!JOINTS.some(j => j.hard && Math.hypot(x - j.x, z - j.z) < j.R - .4) && driveAt(x, z).edge > -.5 && y - h < .4 && (t.road === r || t.edge > .1)); } }
      for (let k = 0; k < e - s0; k++) for (const s of [0, 1]) for (let i = 0; i < 4; i++) { const v = k * 10 + s * 5 + i; if (!(ok[v] && ok[v + 1] && ok[v + 10] && ok[v + 11])) continue; s ? id.push(v, v + 1, v + 10, v + 1, v + 11, v + 10) : id.push(v, v + 10, v + 1, v + 1, v + 10, v + 11); }
      if (!id.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(id); g.computeVertexNormals(); const m = new THREE.Mesh(g, M.shoulder); m.receiveShadow = true; scene.add(m); } }
    // на перекрёстках обочина повторяет закругления
    const q = .5, p = [], u = [], id = []; for (const j of JOINTS) { if (!j.hard) continue; const n = Math.ceil((j.R + 1) / q), N = 2 * n + 1, E = [];
      const idx = {}, vert = (a, b) => { const k = a * N + b; if (idx[k] === undefined) { idx[k] = p.length / 3; const x = j.x + (a - n) * q, z = j.z + (b - n) * q, h = H(x, z), y = Math.max(roadY(x, z), h), t = roadAt(x, z), no = driveAt(x, z).edge < .1 || y - h > .4 || t.road && t.road.type !== 'asphalt' && t.edge < .1 || Math.hypot(x - j.x, z - j.z) > j.R + .3; p.push(x, y + .048, z); u.push(no ? 1 : clamp((E[k] + .1) / SHOULDER), (x + z) / 5); } return idx[k]; };
      for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) E.push(j.f(j.x + (a - n) * q, j.z + (b - n) * q)); for (let a = 0; a < N - 1; a++) for (let b = 0; b < N - 1; b++) { const e = [E[a * N + b], E[a * N + b + 1], E[a * N + N + b], E[a * N + N + b + 1]]; if (Math.max(...e) < -.1 || Math.min(...e) > SHOULDER) continue; const A = vert(a, b), B = vert(a, b + 1), C = vert(a + 1, b), D = vert(a + 1, b + 1); id.push(A, B, C, B, D, C); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(id); g.computeVertexNormals(); const m = new THREE.Mesh(g, M.shoulder); m.receiveShadow = true; scene.add(m); }

  // стыки: сетка по 0,8 м внутри общего контура, край темнеет обочиной
  for (const type of ['dirt', 'asphalt']) {
    const p = [], u = [], c2 = [], id = [], hard = type === 'asphalt', y0 = hard ? .078 : .058, q = .8, mid = lin('#ffffff'), rim = lin(hard ? '#c9b48c' : '#cdbf96'), cc = new THREE.Color();
    for (const j of JOINTS) { if (j.type !== type) continue; const n = Math.ceil(j.R / q), idx = {}, g = (a, b) => { const x = j.x + a * q, z = j.z + b * q; return Math.max(j.f(x, z), Math.hypot(x - j.x, z - j.z) - j.R); }, G = {}, F = (a, b) => { const k = a + ',' + b; return G[k] === undefined ? G[k] = g(a, b) : G[k]; };
      const vert = (a, b, f) => { const k = a.toFixed(3) + ',' + b.toFixed(3); if (idx[k] === undefined) { idx[k] = p.length / 3; const x = j.x + a * q, z = j.z + b * q, e = j.f(x, z); p.push(x, roadY(x, z) + y0, z); u.push(x / 5, z / 5); cc.copy(mid).lerp(rim, smooth(-.9, 0, e)); c2.push(cc.r, cc.g, cc.b); } return idx[k]; };
      for (let a = -n; a < n; a++) for (let b = -n; b < n; b++) { const P = [[a, b], [a, b + 1], [a + 1, b + 1], [a + 1, b]], v = P.map(t => F(...t)), o = []; for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; if (v[k] <= 0) o.push(vert(...P[k])); if (v[k] <= 0 !== v[m] <= 0) { const t = v[k] / (v[k] - v[m]); o.push(vert(P[k][0] + (P[m][0] - P[k][0]) * t, P[k][1] + (P[m][1] - P[k][1]) * t)); } } for (let k = 2; k < o.length; k++) id.push(o[0], o[k - 1], o[k]); } }
    if (!id.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c2, 3)); g.setIndex(id); g.computeVertexNormals();
    const m = new THREE.Mesh(g, M['joint_' + type] = new THREE.MeshLambertMaterial({ map: canvasTex(256, 256, (g, w, h) => { g.fillStyle = hard ? '#77767a' : '#a88f66'; g.fillRect(0, 0, w, h); speckle(g, w, h, hard ? 2200 : 700, hard ? ['rgba(40,40,46,.35)', 'rgba(170,168,165,.3)', 'rgba(110,105,100,.4)'] : ['rgba(90,70,45,.3)', 'rgba(210,190,150,.35)'], hard ? .5 : 1, hard ? 1.8 : 8, 3); }), vertexColors: true, polygonOffset: true, polygonOffsetFactor: hard ? -5 : -3, polygonOffsetUnits: hard ? -6 : -4 })); m.receiveShadow = true; scene.add(m); W.joints = (W.joints || 0) + id.length / 3;
  }

  // заезды: каждая поверхность одной сеткой
  const grassWay = () => { const t = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#7b7a4c'; g.fillRect(0, 0, w, h); speckle(g, w, h, 5200, ['rgba(84,92,46,.5)', 'rgba(142,136,88,.45)', 'rgba(98,108,56,.5)'], .6, 2.4, 6); for (const x of [.27, .73]) for (let y = 0; y < h; y += 3) { const q = Math.sin(y / h * Math.PI * 4) * 5; g.fillStyle = 'rgba(158,134,94,.5)'; g.fillRect(x * w - 17 + q, y, 34, 4); g.fillStyle = 'rgba(134,110,74,.45)'; g.fillRect(x * w - 9 + q, y, 18, 4); } speckle(g, w, h, 1600, ['rgba(92,116,50,.6)', 'rgba(140,122,84,.5)'], .6, 2, 9); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const DC = {}; for (const d of DRIVES) { const k = d.type + '|' + (d.lot ? Math.floor(d.bb[0] / 220) + ',' + Math.floor(d.bb[2] / 220) : ''); (DC[k] || (DC[k] = [])).push(d); } // заезды домов кусками: далёкие не рисуются
  for (const key in DC) { const type = key.split('|')[0];
    const p = [], u = [], id = [], y0 = type === 'paved' ? .055 : .045, put = (x, z, a, b) => { p.push(x, roadY(x, z) + y0, z); u.push(a, b); };
    for (const d of DC[key]) { const v0 = p.length / 3;
      if (d.box) { const [a, b, s, e] = d.box, n = Math.ceil((b - a) / 5), m = Math.ceil((e - s) / 5); for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const x = lerp(a, b, i / n), z = lerp(s, e, j / m); put(x, z, x / 4, z / 4); if (i < n && j < m) { const k = v0 + j * (n + 1) + i; id.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2); } } continue; }
      const L = d.line, n = L.length, l = d.len / (n - 1); for (let k = 0; k < n; k++) { const a = L[Math.max(0, k - 1)], b = L[Math.min(n - 1, k + 1)], dx = b.x - a.x, dz = b.z - a.z, q = Math.hypot(dx, dz), w = d.w + (d.flare & 1 ? 1.9 * (1 - smooth(.4, 4.2, k * l)) : 0) + (d.flare & 2 ? 1.1 * smooth(4.5, 1.5, (n - 1 - k) * l) : 0);
        for (let s = 0; s <= 4; s++) { const o = (s / 4 - .5) * 2 * w, x = L[k].x - dz / q * o, z = L[k].z + dx / q * o; type === 'paved' ? put(x, z, x / 4, z / 4) : put(x, z, .5 + o / 3.2, k * l / 3.2); if (k < n - 1 && s < 4) { const v = v0 + k * 5 + s; id.push(v, v + 1, v + 5, v + 1, v + 6, v + 5); } } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(id); g.computeVertexNormals();
    const m = new THREE.Mesh(g, M['drive_' + type] = M['drive_' + type] || new THREE.MeshLambertMaterial({ map: type === 'grass' ? grassWay() : TEX[type](), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 })); m.receiveShadow = true; scene.add(m);
  }

  const B = new Batch(), at = (x, z, ry = 0) => { if (MOVE) { [x, z] = MOVE.p(x, z); ry += MOVE.ry; } else if (HOME.on) { [x, z] = HOME.p(x, z); ry += HOME.ry; } return B.base.copy(mat4(x, H(x, z), z, 0, ry, 0)); };
  const signs = [];
  function sign(s, bg, fg, lx, y, lz, w, h, x, z, ry) { if (MOVE) { [x, z] = MOVE.p(x, z); ry += MOVE.ry; } const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: TEX.sign(s, bg, fg, 512, Math.round(512 * h / w)) })); m.applyMatrix4(mat4(lx, y, lz)); m.applyMatrix4(mat4(x, H(x, z), z, 0, ry, 0)); scene.add(m); signs.push([m, s, bg, fg, w, h]); }
  function win(x, y, z, side, frame, w = 1.05, h = 1.15) { // окно с наличником и ставнями на фасаде z или на торце x
    const r = side === 'x' ? Math.PI / 2 : 0, put = (dx, dy, dz, a, b, c, col, k = 'plain') => side === 'x' ? B.box(k, x + dz, y + dy, z - dx, c, b, a, col) : B.box(k, x + dx, y + dy, z + dz, a, b, c, col);
    const s = side === 'x' ? Math.sign(x) : Math.sign(z);
    put(0, 0, .03 * s, w, h, .05, '#38505f', 'glow'); put(0, 0, .07 * s, .06, h, .05, '#f3f1ea'); put(0, h * .18, .07 * s, w, .06, .05, '#f3f1ea');
    put(0, h / 2 + .06, .08 * s, w + .24, .14, .1, frame); put(0, -h / 2 - .06, .1 * s, w + .24, .1, .16, frame);
    for (const q of [-1, 1]) { put(q * (w / 2 + .05), 0, .07 * s, .1, h, .08, '#f3f1ea'); put(q * (w / 2 + .36), 0, .05 * s, .5, h + .06, .05, frame); }
  }
  function house(x, z, ry, o) {
    at(x, z, ry); const w = o.w || 9, d = o.d || 7, h = o.h || 2.9;
    B.box('plain', 0, .2, 0, w + .2, .5, d + .2, '#8a8580'); B.box('plaster', 0, h / 2 + .3, 0, w, h, d, o.wall, 0, .3);
    B.add('slate', gable(w + 1.1, 2.3, d + 1.3), mat4(0, h + .28, 0), o.roof || '#c9c9c4'); B.box('plaster', w * .24, h + 2.1, -.7, .7, 1.5, .7, '#c27458');
    const f = d / 2, col = o.trim;
    win(-w * .28, 1.75, f, 'z', col); win(w * .3, 1.75, f, 'z', col); win(w / 2, 1.75, 0, 'x', col); win(-w / 2, 1.75, 0, 'x', col); win(-w * .2, 1.75, -f, 'z', col); win(w * .2, 1.75, -f, 'z', col);
    B.box('wood', .1, 1.35, f + .04, 1.05, 2.1, .08, o.door || '#7a5232', 0, .8); B.box('plain', .1, .15, f + .7, 1.8, .3, 1.3, '#9b958c');
    B.add('slate', gable(2, .55, 1.6), mat4(.1, 2.75, f + .72), o.roof || '#c9c9c4'); for (const q of [-.8, 1]) B.box('plain', q, 1.5, f + 1.3, .1, 2.6, .1, '#f1efe8');
    const hw = w / 2 + .15, hd = d / 2 + .15; addBoxCol(x - hw, x + hw, z - hd, z + hd);
  }
  function fence(x0, z0, x1, z1, col, gate) { // штакетник; gate - [от, до] в метрах
    const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0); at(x0, z0, a);
    const parts = gate ? [[0, gate[0]], [gate[1], L]] : [[0, L]];
    for (const [s, e] of parts) { if (e - s < .4) continue; const ux = (x1 - x0) / L, uz = (z1 - z0) / L, wh = q => { const o = [x0 + ux * q, z0 + uz * q]; return H(...(MOVE ? MOVE.p(...o) : HOME.on ? HOME.p(...o) : o)); }, y0 = wh(0), n = Math.max(1, Math.round((e - s) / 1.6)); // забор идёт по земле
      for (let k = 0; k < n; k++) { const p = s + (e - s) * k / n, q = s + (e - s) * (k + 1) / n, u = wh(p) - y0, v = wh(q) - y0; for (const y of [.4, .95]) B.box('plain', (p + q) / 2, y + (u + v) / 2, 0, Math.hypot(q - p, v - u) + .02, .08, .05, col, 0, 0, 0, Math.atan2(v - u, q - p)); }
      for (let q = s; q <= e; q += .27) B.box('plain', q, .66 + wh(q) - y0, .05, .12, 1.15 + .06 * Math.sin(q * 9), .03, col);
      const ca = Math.cos(a), sa = -Math.sin(a); addBoxCol(x0 + ca * s - .08, x0 + ca * e + .08, z0 + sa * s - .08, z0 + sa * e + .08); }
  }
  function sanyaHome(x, s) { // двор Санька: гараж с верстаком, мансардное окно, турник и кольцо
    at(x, s * 22, 0); const Y = '#f0bf4e', G = '#47525b', W = '#f6f1e6', A = '#e08a0c', f = 3.5;
    // мансарда: его комната
    B.box('plaster', -1.9, 4.35, 2.2, 1.9, 1.5, 1.8, Y, 0, .3); B.add('slate', gable(2.5, .8, 2.3), mat4(-1.9, 5.08, 2.25), '#878f94'); B.box('glow', -1.9, 4.4, 3.12, .95, .85, .05, '#38505f'); B.box('plain', -1.9, 4.4, 3.16, .06, .85, .04, W); B.box('plain', -1.9, 4.4, 3.16, .95, .05, .04, W); for (const q of [-1, 1]) B.box('plain', -1.9 + q * .52, 4.4, 3.15, .1, 1.02, .07, G); for (const q of [-1, 1]) B.box('plain', -1.9, 4.4 + q * .47, 3.15, 1.14, .1, .07, G);
    for (const q of [-1, 1]) for (let k = 0; k < 8; k++) B.box('plain', q * 4.72, .72 + k * .36, f + .02, k % 2 ? .3 : .46, .3, .06, W); B.box('plain', 0, .5, f + .06, 9.5, .22, .05, G); // белые углы и тёмный цоколь
    B.cyl('plain', 3.2, 6.1, -.4, .025, .03, 2.6, '#9ba1a4', 6); for (let k = 0; k < 4; k++) B.box('plain', 3.2, 6.5 + k * .24, -.4, 1.1 - k * .2, .025, .025, '#c4c9cb'); // антенна
    // гараж: ворота открыты, внутри верстак и колёса
    const gx = -8.4, gz = 7, w = 4, d = 5, h = 2.6; at(x + gx, s * 22 + gz, 0); B.box('plain', 0, .04, 0, w + .1, .1, d + .5, '#9b978e'); B.box('plaster', -w / 2, h / 2, 0, .16, h, d, Y, 0, .3); B.box('plaster', w / 2, h / 2, 0, .16, h, d, Y, 0, .3); B.box('plaster', 0, h / 2, -d / 2, w, h, .16, Y, 0, .3); for (const q of [-1, 1]) B.box('plaster', q * (w / 2 - .25), h / 2, d / 2, .5, h, .16, Y, 0, .3); B.box('plaster', 0, h - .16, d / 2, w, .34, .16, Y, 0, .3); B.add('slate', gable(w + .7, .95, d + .8), mat4(0, h, 0), '#878f94');
    for (const q of [-1, 1]) { const u = q * (w / 2 - .5), c = mat4(u + q * .28, 1.13, d / 2 + .78, 0, q * -1.22, 0); B.add('wood', new THREE.BoxGeometry(1.45, 2.2, .06), c, G); for (const y of [-.72, .72]) B.add('plain', new THREE.BoxGeometry(1.4, .1, .09), mat4(u + q * .28, 1.13 + y, d / 2 + .78, 0, q * -1.22, 0), A); }
    B.box('plain', 0, h + .28, d / 2 + .06, 1.5, .36, .05, '#1d2125'); B.box('plain', 0, h + .28, d / 2 + .09, 1.3, .1, .03, A); // вывеска
    B.box('wood', -1.3, .88, -1.2, .7, .08, 2.2, '#8f6c48', 0, .6); for (const q of [-.95, .95]) B.box('wood', -1.3, .44, -1.2 + q, .6, .86, .08, '#6f5236'); B.box('plain', -1.35, 1.02, -1.7, .3, .2, .5, '#b3352a'); B.cyl('plain', -1.25, 1.02, -.7, .09, .09, .2, '#c9cdce', 12); B.box('plain', -1.4, 1.0, -1.1, .16, .16, .2, '#3f7fb0');
    B.box('wood', -1.9, 1.75, -1.2, .05, .8, 2, '#a17d50'); for (let k = 0; k < 7; k++) B.box('plain', -1.86, 1.75 - .08 * (k % 3), -2 + k * .27, .03, .3 + .12 * (k % 3), .05, k % 2 ? '#c9cdce' : A); // ключи на щите
    for (let k = 0; k < 3; k++) B.add('plain', new THREE.TorusGeometry(.28, .085, 8, 22), mat4(1.35, .14 + k * .17, -1.75, Math.PI / 2), '#1b1c1e'); B.add('plain', new THREE.TorusGeometry(.29, .05, 8, 26), mat4(1.82, 1.5, -.6, 0, Math.PI / 2), '#1b1c1e'); B.box('plain', .2, 1.7, -d / 2 + .1, 1.3, .85, .02, W); B.box('plain', .2, 1.72, -d / 2 + .12, 1.15, .5, .02, A); B.box('plain', .2, 1.36, -d / 2 + .12, .8, .08, .02, G); B.cyl('plain', 1.3, .36, .9, .19, .19, .62, '#3f6f8f', 14); // плакат, покрышки, бочка
    B.cyl('glow', 0, h - .32, 0, .1, .1, .06, '#fff1c8', 10); B.cyl('plain', 1.75, .3, d / 2 + .7, .15, .13, .5, '#5a6066', 10);
    const cx = x + gx, cz = s * 22 + gz; addBoxCol(cx - w / 2 - .1, cx - w / 2 + .1, cz - d / 2, cz + d / 2); addBoxCol(cx + w / 2 - .1, cx + w / 2 + .1, cz - d / 2, cz + d / 2); addBoxCol(cx - w / 2, cx + w / 2, cz - d / 2 - .1, cz - d / 2 + .1); addBoxCol(cx - 1.7, cx - .95, cz - 2.35, cz - .05);
    at(x + 8.6, s * 22 + 5.2, 0); for (const q of [-.75, .75]) { B.cyl('plain', q, 1.2, 0, .04, .04, 2.4, '#7d8589', 8); addBoxCol(x + 8.6 + q - .06, x + 8.6 + q + .06, s * 22 + 5.14, s * 22 + 5.26); } B.cyl('plain', 0, 2.32, 0, .022, .022, 1.5, '#c9cdce', 8, 0, 0, Math.PI / 2); // турник
    at(x + 9.4, s * 22 + 1, 0); B.cyl('plain', 0, 1.6, 0, .05, .06, 3.2, G, 8); B.box('plain', -.12, 2.95, 0, .05, .8, 1.15, W); B.box('plain', -.16, 2.82, 0, .02, .34, .46, A); B.add('plain', new THREE.TorusGeometry(.225, .014, 6, 22), mat4(-.4, 2.66, 0, Math.PI / 2), '#d8501c'); B.ball('plain', -1.1, .13, 1.4, .12, .12, .12, '#c8661e', 14); addBoxCol(x + 9.34, x + 9.46, s * 22 + .94, s * 22 + 1.06);
  }
  const walls = ['#ffffff', '#dfeaf0', '#f6e7bf', '#ffffff', '#e4ecd8', '#f3ddcb'], trims = ['#2f6fae', '#2f7d5b', '#2f6fae', '#a8452f', '#2b8a9b'], roofs = ['#c9c9c4', '#b5b8b8', '#b86a4c', '#c9c9c4'];
  // дома по обе стороны улицы; пропуски - дом игрока, магазин, почта, церковь
  const lots = LOTS;
  lots.forEach(([x, s], k) => { const sn = x === SANYA.x && s === SANYA.s; if (sn) sanyaHome(x, s);
    house(x, s * 22, s > 0 ? Math.PI : 0, sn ? { wall: '#f0bf4e', trim: '#47525b', roof: '#878f94', door: '#5b4632', w: 9.4 } : { wall: walls[k % 6], trim: trims[k % 5], roof: roofs[k % 4], w: 8.4 + k % 3 * .7 });
    const c = sn ? '#525d66' : ['#5c86a8', '#7c9a6a', '#b9b2a2', '#a77b4e'][k % 4]; fence(x - 11, s * 9.5, x + 11, s * 9.5, c, [9, 13]); fence(x - 11, s * 9.5, x - 11, s * 33, c); fence(x + 11, s * 9.5, x + 11, s * 33, c);
    at(x + 6.5, s * 31, 0); B.box('wood', 0, 1.1, 0, 3, 2.2, 2.4, '#9a7a56', 0, .5); B.add('slate', gable(3.5, .8, 3), mat4(0, 2.2, 0), '#a9aaa6'); addBoxCol(x + 5, x + 8, s * 31 - 1.2, s * 31 + 1.2);
  });

  // мелочи во дворах: поленница, лавка, клумба в покрышке, вёдра, бельё, цветы у забора
  { const Q = rng(303), fl = ['#e8453c', '#f3b32b', '#f7f3ee', '#d765b0', '#7e5bd0']; lots.forEach(([x, s], k) => { at(x, 0, s > 0 ? Math.PI : 0); const f = s > 0 ? -1 : 1; for (let q = 0; q < 26; q++) { const X = -9.6 + q * .3 + Q() * .2, Z = -10.4 - Q() * .7, h = .3 + Q() * .45, c = fl[(q / 5 + k | 0) % 5]; if (x === SANYA.x && s === SANYA.s && X < -5.4) continue; B.cyl('plain', X, h / 2, Z, .012, .009, h, '#5d8238', 4); B.ball('plain', X, h, Z, .065, .04, .065, c, 6); B.ball('plain', X, h + .025, Z, .028, .025, .028, '#8a5a1c', 5); B.box('plain', X + .05, h * .4, Z, .13, .01, .05, '#6c9440', Q() * 6, 0, 0, .5); }
    const tx = 6.2; B.add('plain', new THREE.TorusGeometry(.36, .13, 8, 20), mat4(tx, .13, -11.4, Math.PI / 2), k % 2 ? '#e9e6dc' : '#3d6f9e'); B.cyl('plain', tx, .12, -11.4, .3, .3, .16, '#4a3624', 12); for (let q = 0; q < 9; q++) { const a = q * 2.4, r = .06 + q * .024, h = .3 + Q() * .16; B.cyl('plain', tx + Math.cos(a) * r, .2 + h / 2, -11.4 + Math.sin(a) * r, .012, .01, h, '#4f7a32', 4); B.ball('plain', tx + Math.cos(a) * r, .2 + h, -11.4 + Math.sin(a) * r, .07, .05, .07, fl[(k + q % 2) % 5], 6); }
    B.box('wood', -2.8, .46, -17.6, 1.7, .06, .36, '#8f6c48', 0, .7); for (const q of [-.65, .65]) B.box('wood', -2.8 + q, .22, -17.6, .1, .44, .3, '#6f5236'); B.cyl('plain', 3.6, .15, -17.5, .11, .145, .3, k % 2 ? '#8f9a9e' : '#c74a3a', 12); B.add('plain', new THREE.TorusGeometry(.14, .007, 5, 16, Math.PI), mat4(3.6, .3, -17.5), '#6c7376');
    if (k % 3 === 0) { const z = -29.5; for (const q of [-8.6, -4.2]) B.cyl('plain', q, 1, z, .045, .045, 2, '#8a7256', 6); B.tube('plain', [-8.6, 1.95, z], [-4.2, 1.95, z], .008, '#dcdcd6', 4); ['#f4f2ec', '#7fa3c4', '#d99a8f', '#f4f2ec'].forEach((c, q) => B.box('plain', -8 + q * 1.05, 1.6, z, .75, .7, .015, c, 0, 0, .04 * (q % 2 ? 1 : -1))); }
    if (k % 3 !== 1) for (let q = 0; q < 24; q++) { const r = q / 8 | 0; B.cyl('plain', 9.9, .12 + r * .21, -22.6 + q % 8 * .24 + r * .06, .11, .11, .55, ['#9a7248', '#b88a58', '#a67d50'][q % 3], 7, 0, Math.PI / 2); } }); }

  // дом игрока: внутрь можно зайти
  { HOME.on = true; const hx = -20, hz = -24, w = 9, d = 7, h = 2.7, t = .22, set = (m, x, y, z) => { const q = HOME.p(x, z); m.position.set(q[0], H(...q) + y, q[1]); m.rotation.order = 'YXZ'; m.rotation.y += HOME.ry; }; at(hx, hz);
    const wall = (ax, a0, a1, fixed, holes) => { // стена из кусков вокруг проёмов
      const cut = [a0, ...holes.flatMap(o => [o[0], o[1]]), a1];
      const seg = (s, e, y0, y1, solid) => { if (e - s < .01 || y1 - y0 < .01) return; const m = (s + e) / 2; ax === 'z' ? B.box('plaster', m, (y0 + y1) / 2, fixed, e - s, y1 - y0, t, '#ffffff', 0, .3) : B.box('plaster', fixed, (y0 + y1) / 2, m, t, y1 - y0, e - s, '#ffffff', 0, .3); if (solid) ax === 'z' ? addBoxCol(hx + s, hx + e, hz + fixed - t / 2, hz + fixed + t / 2) : addBoxCol(hx + fixed - t / 2, hx + fixed + t / 2, hz + s, hz + e); };
      for (let k = 0; k < cut.length; k += 2) seg(cut[k], cut[k + 1], 0, h, true);
      for (const o of holes) { seg(o[0], o[1], 0, o[2], o[2] > .1); seg(o[0], o[1], o[3], h, false); if (o[2] > .1) { const m = (o[0] + o[1]) / 2, y = (o[2] + o[3]) / 2, L = o[1] - o[0], hh = o[3] - o[2]; const g = new THREE.Mesh(new THREE.PlaneGeometry(L, hh), M.glass); if (ax === 'x') g.rotation.y = Math.PI / 2; set(g, hx + (ax === 'z' ? m : fixed), y, hz + (ax === 'z' ? fixed : m)); g.material.side = THREE.DoubleSide; scene.add(g);
        const s2 = Math.sign(fixed), bx = (u, y, a, b) => ax === 'z' ? B.box('plain', u, y, fixed + s2 * .12, a, b, .08, '#2f6fae') : B.box('plain', fixed + s2 * .12, y, u, .08, b, a, '#2f6fae');
        bx(m, o[3] + .05, L + .3, .12); bx(m, o[2] - .05, L + .3, .12); bx(m, y, .06, hh); bx(o[0] - .32, y, .5, hh + .1); bx(o[1] + .32, y, .5, hh + .1); } } };
    wall('z', -w / 2, w / 2, d / 2, [[-3.2, -1.9, .95, 2.1], [-.1, 1.0, 0, 2.15], [2.2, 3.5, .95, 2.1]]); wall('z', -w / 2, w / 2, -d / 2, [[-2.8, -1.5, .95, 2.1]]); wall('x', -d / 2, d / 2, w / 2, [[-.6, .7, .95, 2.1]]); wall('x', -d / 2, d / 2, -w / 2, []);
    B.box('wood', 0, .06, 0, w, .08, d, '#a86f42', 0, .4); B.box('plain', 0, h + .05, 0, w, .1, d, '#efeadd'); B.add('slate', gable(w + 1.1, 2.3, d + 1.3), mat4(0, h + .1, 0), '#c9c9c4'); B.box('plaster', -3.3, h + 1.9, -1.2, .7, 1.8, .7, '#c27458');
    B.box('wood', 1.32, 1.12, 3.95, .06, 2.05, 1, '#7a5232', .35, .8);
    // мебель и стены изнутри: rooms.js
    for (const [a, b, c, e, g] of [[-11, -9.5, 11, -9.5, [9.5, 14]], [-11, -9.5, -11, -36], [11, -9.5, 11, -36]]) fence(hx + a, b, hx + c, e, '#a77b4e', g);
    // спуск во двор: белёные бордюры и столбы ворот
    for (const s of [-1, 1]) { const X = -19.25 + s * 2.32; for (let z = -.6, k = 0; z > -14.6; z -= .92, k++) { const a = H(...HOME.p(X, z + .4)), b = H(...HOME.p(X, z - .4)); at(X, z); B.box('plain', 0, (a + b) / 2 - H(...HOME.p(X, z)) + .07, 0, .17, .24, .82, k % 2 ? '#efece2' : '#d9d5c8', 0, 0, -Math.atan2(a - b, .8)); }
      const G = -19.25 + s * 2.55; at(G, -9.5); B.box('plaster', 0, .8, 0, .36, 1.7, .36, '#f3efe4', 0, .3); B.box('plain', 0, 1.69, 0, .48, .09, .48, '#2f6fae'); addBoxCol(G - .2, G + .2, -9.7, -9.3); }
    // колодец под зелёной крышей у калитки, как на снимке
    at(-11.6, -12.6); B.cyl('plain', 0, .45, 0, .55, .55, .9, '#a9a59a', 16); B.cyl('plain', 0, .91, 0, .47, .47, .02, '#1b2a30', 16); for (const o of [-.62, .62]) B.box('plain', o, 1.15, 0, .09, 2.3, .09, '#7a5a3a'); B.cyl('plain', 0, 1.55, 0, .08, .08, 1.24, '#8d6a44', 8, 0, Math.PI / 2); B.add('wood', gable(1.9, .55, 1.6), mat4(0, 2.2, 0), '#2f7d5b'); { const q = HOME.p(-11.6, -12.6); colliders.push({ x: q[0], z: q[1], r: .6 }); W.well2 = q; }
    W.bed = HOME.p(hx + 2.4, hz - 2.2); W.home = HOME.p(hx, hz); W.spawn = HOME.p(hx + 1.2, hz - .3); }

  // сарай с верстаком у дома игрока и куча, где водятся черви
  { const x = -27.8, z = -15.5; at(x, z); B.box('plain', 0, .03, 0, 6, .1, 6.2, '#9d978c'); for (const [a, b, w, d] of [[-2.9, 0, .12, 6.2], [0, -3.05, 5.8, .12], [0, 3.05, 5.8, .12]]) { B.box('wood', a, 1.25, b, w, 2.5, d, '#e2c9a4', 0, .5); addBoxCol(x + a - w / 2 - .05, x + a + w / 2 + .05, z + b - d / 2 - .05, z + b + d / 2 + .05); } B.add('slate', gable(7, 1.3, 7.2), mat4(0, 2.5, 0), '#a9aaa6'); for (const q of [-3, 3]) B.box('wood', 2.85, 1.25, q, .16, 2.5, .16, '#7a5a3a');
    B.box('wood', -2.4, .88, 0, .8, .1, 3.4, '#b98f5e', 0, .7); for (const q of [-1.55, 1.55]) B.box('wood', -2.4, .43, q, .7, .84, .1, '#7a5a3a'); addBoxCol(x - 2.85, x - 1.98, z - 1.7, z + 1.7); B.box('plain', -2.3, 1.02, -1, .3, .18, .22, '#3f6f96'); B.box('plain', -2.3, 1.02, -.74, .34, .22, .05, '#3f6f96'); B.box('plain', -2.35, 1.0, .8, .32, .16, .6, '#b92e22'); B.box('plain', -2.35, 1.12, .8, .04, .06, .4, '#2b2b2b'); B.cyl('plain', -2.3, 1.03, .1, .09, .09, .2, '#d8b52c', 12);
    for (let q = 0; q < 7; q++) { const L = .2 + q * .03, zz = -1.2 + q * .36; B.box('plain', -2.8, 1.75, zz, .03, L, .035, '#b9bfc2'); B.cyl('plain', -2.8, 1.75 + L / 2, zz, .04, .04, .03, '#b9bfc2', 8, 0, Math.PI / 2); B.cyl('plain', -2.8, 1.75 - L / 2, zz, .032, .032, .03, '#b9bfc2', 8, 0, Math.PI / 2); } B.add('plain', new THREE.TorusGeometry(.27, .06, 8, 22), mat4(-1.2, .36, -2.85, .2), '#1d1c1c'); B.add('plain', new THREE.TorusGeometry(.27, .06, 8, 22), mat4(-.5, .36, -2.82, .25), '#1d1c1c'); B.box('plain', .6, .32, 2.7, .36, .5, .2, '#5d7a45'); B.box('glow', -.2, 2.38, 0, .16, .12, .16, '#efe6c8');
    W.bench = HOME.p(x - 1.6, z); at(-28, -22.5); B.ball('plain', 0, .05, 0, 1.3, .55, 1, '#5a4128', 12); B.ball('plain', .6, .05, .4, .8, .4, .7, '#6b4e30', 10); B.tube('plain', [.9, .2, -.4], [1.25, 1.5, -.55], .02, '#a98256'); B.box('plain', .87, .12, -.39, .2, .3, .03, '#7f8689', 0, 0, 0, -.2); W.worms = HOME.p(-26.8, -21.6); at(-23.6, -11.6); B.cyl('plain', 0, .45, 0, .33, .33, .9, '#4b6f86', 20); for (const y of [.12, .45, .8]) B.cyl('plain', 0, y, 0, .345, .345, .03, '#33505f', 20); B.cyl('plain', 0, .885, 0, .3, .3, .02, '#86b6c9', 20); B.cyl('plain', .55, .15, .1, .15, .12, .3, '#aab2b5', 16); B.box('plain', -.42, .1, .32, .3, .06, .2, '#d8c9a0', .4); W.wash = HOME.p(-23.6, -11.6); colliders.push({ x: W.wash[0], z: W.wash[1], r: .4 }); W.stove = HOME.p(-22.9, -24.4); HOME.on = false; at(281 + VIL.F.x, 183.5 + VIL.F.z); for (const q of [[0, .17, 0], [.62, .17, .05], [.3, .5, 0], [-.6, .17, .1]]) B.box('plain', ...q, .56, .32, .5, '#d2ab4c', q[2]); colliders.push({ x: 281 + VIL.F.x, z: 183.5 + VIL.F.z, r: .9 }); }
  // мостки на пруду
  { const d0 = 33, d1 = 25.6, ux = 10 / 31.62, uz = -30 / 31.62, a = Math.atan2(ux, uz), mid = (d0 + d1) / 2; W.jetty = { ux, uz, d0, d1, w: .8, y: -.32 }; B.base.copy(mat4(POND.x + ux * mid, W.jetty.y, POND.z + uz * mid, 0, a, 0)); for (let q = -(d0 - d1) / 2; q <= (d0 - d1) / 2; q += .29) B.box('wood', 0, -.04, q, 1.6, .07, .26, q * 10 % 2 < 1 ? '#a98a63' : '#8f7450', 0, .7); for (const s of [-.75, .75]) for (const q of [-3.4, -1.2, 1, 3]) B.cyl('plain', s, -.6, q, .06, .06, 1.6, '#6f5a40', 7); B.cyl('plain', .55, .15, -2.6, .15, .12, .3, '#8fa3ad', 12);
    W.cast = [POND.x + ux * (d1 + .5), POND.z + uz * (d1 + .5)]; }

  // колода деда Панаса
  HOME.on = true; at(-4.5, -13.5); B.cyl('plain', 0, .28, 0, .36, .33, .56, '#8d6a44', 14); B.cyl('plain', 0, .565, 0, .32, .32, .02, '#d9b57c', 14); W.stump = HOME.p(-4.5, -13.5); colliders.push({ x: W.stump[0], z: W.stump[1], r: .4 });
  for (let k = 0; k < 42; k++) { const row = k / 11 | 0; B.cyl('plain', 10.6 - 14 + (k % 11) * .27 - .6 + row * .1, .13 + row * .23, -4.4, .12, .12, .7, k % 3 ? '#9a7248' : '#b88a58', 7, Math.PI / 2); } addBoxCol(-8.8, -5.4, -18.4, -17.4); HOME.on = false;

  // почта
  { const x = 95, z = 22; at(x, z, Math.PI); B.box('plaster', 0, 1.6, 0, 9, 3.2, 6.4, '#cfe0ea', 0, .3); B.add('slate', gable(10, 2, 7.6), mat4(0, 3.2, 0), '#b86a4c'); B.box('wood', 0, 1.2, 3.24, 1.2, 2.2, .08, '#264d7d', 0, .8); win(-2.8, 1.7, 3.2, 'z', '#264d7d'); win(2.8, 1.7, 3.2, 'z', '#264d7d'); B.box('plain', 1.35, 1.25, 3.4, .5, .65, .3, '#1f5fae'); B.box('plain', 0, .1, 4, 3, .2, 1.6, '#9b958c');
    sign('ПОШТА', '#164a86', '#ffffff', 0, 2.75, 3.3, 3, .52, x, z, Math.PI); addBoxCol(x - 4.6, x + 4.6, z - 3.3, z + 3.3); W.post = [93, 15]; }
  // магазин одежды: внутрь можно зайти
  { MOVE = FR.wear; const x = 76, z = 23, T = '#2b8a9b'; at(x, z, Math.PI); const col = (a, b, c, d) => addBoxCol(x - a, x - b, z - c, z - d), wl = (a, b, y0, y1, c, d, solid = true) => { B.box('plaster', (a + b) / 2, (y0 + y1) / 2, (c + d) / 2, b - a, y1 - y0, d - c, '#f4efe2', 0, .3); if (solid) col(a, b, c, d); };
    wl(-5.6, 5.6, 0, 3.3, -4.1, -3.9); wl(-5.6, -5.4, 0, 3.3, -3.9, 4.1); wl(5.4, 5.6, 0, 3.3, -3.9, 4.1); wl(-5.4, -4.7, 0, 3.3, 3.9, 4.1); wl(4.7, 5.4, 0, 3.3, 3.9, 4.1); wl(-1.7, -1, 0, 3.3, 3.9, 4.1); wl(1, 1.7, 0, 3.3, 3.9, 4.1); wl(-1, 1, 2.35, 3.3, 3.9, 4.1, false);
    for (const s of [-3.2, 3.2]) { wl(s - 1.5, s + 1.5, 0, .55, 3.9, 4.1); wl(s - 1.5, s + 1.5, 2.55, 3.3, 3.9, 4.1, false); for (const [a, b, w, h] of [[0, 2.55, 3.1, .1], [0, .55, 3.1, .1], [-1.5, 1.55, .1, 2.1], [1.5, 1.55, .1, 2.1]]) B.box('plain', s + a, b, 4.06, w, h, .16, T); const g = new THREE.Mesh(new THREE.PlaneGeometry(3, 2), M.glass); g.applyMatrix4(mat4(s, 1.55, 4)); g.applyMatrix4(B.base); scene.add(g); }
    for (const q of [-1, 1]) B.box('plain', q, 1.2, 4.02, .1, 2.4, .26, T); B.box('plain', 0, 2.38, 4.02, 2.1, .1, .26, T); B.box('wood', 1.5, 1.2, 4.45, .06, 2.25, .9, T, .12, .8);
    B.box('wood', 0, .05, 0, 11, .12, 8, '#b5814f', 0, .4); B.box('plain', 0, 3.35, 0, 11.8, .22, 8.8, '#8f8c86'); B.box('plain', 0, 3.23, 0, 10.8, .04, 7.8, '#f3f0e6'); B.box('plain', 0, .06, 4.7, 3.4, .12, 1.2, '#9b958c'); B.box('plain', 0, 2.95, 4.24, 11.2, .74, .2, T);
    for (let k = 0; k < 14; k++) B.box('plain', -4.55 + k * .7, 2.5, 4.62, .7, .04, .95, k % 2 ? '#f6f2e6' : T, 0, 0, .3); sign('ОДЯГ', T, '#ffffff', 0, 2.95, 4.36, 4, .62, x, z, Math.PI);
    for (const q of [-2.7, 2.7]) B.box('glow', q, 3.18, 0, 1.6, .06, .22, '#fbf6e2'); B.box('plain', 0, .118, 1.4, 1.8, .015, 3.4, '#8c2f39'); B.box('plain', 0, .12, 1.4, 1.5, .015, 3.1, '#a8444d');
    const inn = Shops.room(B, x, z); { const B = inn; Shops.floor(B, 5.4, 3.9, .113); Shops.decor(B, 5.4, 3.9, 3.25, .1, T, [[-4.7, -1.7, .55, 2.55], [-1, 1, 0, 2.35], [1.7, 4.7, .55, 2.55]]); const Z = Shops.STY[Shops.st];
    const lf = (S, ry, px, py, pz, c, n = 2.5) => B.add('plain', loft(S, 18, n).rotateX(-Math.PI / 2), mat4(px, py, pz, 0, ry, 0), c), dk = c => '#' + lin(c).multiplyScalar(.45).convertLinearToSRGB().getHexString();
    const coat = (px, py, pz, ry, c, full) => { const d = full ? 1 : .42; lf([[-.34, 0, .2, .13 * d], [-.33, 0, .215, .14 * d], [-.1, 0, .2, .135 * d], [.08, 0, .215, .14 * d], [.16, 0, .19, .11 * d], [.2, 0, .1, .07 * d], [.23, 0, .085, .065 * d]], ry, px, py, pz, c); const cs = Math.cos(ry), sn = Math.sin(ry), P = (a, y, b) => [px + a * cs + b * sn, py + y, pz - a * sn + b * cs]; for (const s of [-1, 1]) { B.tube('plain', P(s * .2, .13, 0), P(s * .27, -.12, 0), full ? .066 : .05, c, 10, full ? .058 : .046); B.tube('plain', P(s * .27, -.12, 0), P(s * .275, -.33, full ? .05 : 0), full ? .058 : .046, c, 10, .04); B.ball('plain', ...P(s * .19, .125, 0), full ? .072 : .055, .07, full ? .07 : .05, c, 10); } B.tube('plain', P(0, -.33, .142 * d), P(0, .15, .142 * d), .006, '#c9cdce', 5); B.tube('plain', P(-.2, -.32, .02), P(.2, -.32, .02), .012, dk(c), 6); };
    const helm = (px, py, pz, ry, c) => { const cs = Math.cos(ry), sn = Math.sin(ry); B.add('plain', new THREE.SphereGeometry(.15, 22, 12, 0, 6.2832, 0, 1.75), mat4(px, py, pz, 0, ry, 0), c); B.add('plain', new THREE.TorusGeometry(.149, .008, 6, 26), mat4(px, py - .025, pz, Math.PI / 2), '#1a1a1b'); B.box('plain', px + sn * .165, py + .03, pz + cs * .165, .2, .014, .1, '#1d1e20', ry, 0, .2); };
    const D = DATA.wear, cl = k => Object.values(D[k].col).map(q => q[1]), jc = cl('jacket');
    // манекены в витринах
    for (const [s, j, p, h] of [[-3.2, jc[0], '#2b2f38', '#b3201a'], [3.2, jc[2], '#4a4033', '#e9e8e2']]) { B.cyl('plain', s, .16, 3.15, .34, .34, .1, '#e6e1d4', 24); for (const q of [-.09, .09]) { lf([[-.44, 0, .062, .066], [0, 0, .075, .08], [.4, 0, .09, .1], [.5, 0, .07, .08]], 0, s + q, .66, 3.15, p); B.ball('plain', s + q, .24, 3.2, .05, .045, .11, '#ebe5df', 10); } lf([[-.05, 0, .15, .11], [.08, 0, .17, .12]], 0, s, 1.1, 3.15, p); coat(s, 1.45, 3.15, 0, j, true); B.cyl('plain', s, 1.72, 3.15, .05, .045, .14, '#dcc7ae', 12); B.ball('plain', s, 1.86, 3.15, .085, .115, .1, '#dcc7ae', 16); helm(s, 1.885, 3.14, 0, h); col(s - .4, s + .4, 2.8, 3.6); }
    const gs = (k, c, x, y, z, ry) => Grab.slot('wear', B.base, k, x, y, z, ry, c), gt = (k, x, y, z, ry) => Grab.tag('wear', B.base, k, x, y, z, ry), ck = k => Object.keys(D[k].col);
    // вешалка с куртками слева, штаны и футболки справа
    for (const s of [-4.4, 4.4]) { for (const q of [-2.2, 1.6]) { B.cyl('plain', s, .95, q, .022, .022, 1.7, '#b9bdbe', 10); B.box('plain', s, .13, q, .5, .04, .06, '#7f8486'); } B.tube('plain', [s, 1.8, -2.25], [s, 1.8, 1.65], .02, '#b9bdbe', 10); col(s - .35, s + .35, -2.3, 1.7); }
    for (let k = 0; k < 12; k++) gs('jacket', ck('jacket')[k % 4], -4.4, 1.82, -2 + k * .31, .06 * Math.sin(k * 3)); for (let k = 0; k < 8; k++) gs('pants', ck('pants')[k % 4], 4.4, 1.82, -2.05 + k * .21, 0); for (let k = 0; k < 10; k++) gs('shirt', ck('shirt')[k % 9], 4.4, 1.82, -.2 + k * .19, 0);
    // две стойки посреди зала: футболки с рисунками и шорты, лицом к покупателю
    for (const s of [-1, 1]) { const X = s * 2.35; for (const q of [-.98, .98]) { B.cyl('plain', X + q, .95, .55, .022, .022, 1.7, '#b9bdbe', 10); B.box('plain', X + q, .13, .55, .06, .04, .5, '#7f8486'); } for (const q of [.4, .7]) { B.tube('plain', [X - 1, 1.8, q], [X + 1, 1.8, q], .018, '#b9bdbe', 10); for (const e of [-.98, .98]) B.tube('plain', [X + e, 1.79, .55], [X + e, 1.79, q], .012, '#b9bdbe', 6); } col(X - 1.05, X + 1.05, .3, .8); const pr = ck('shirt').slice(9), sh = ck('shorts'); if (s < 0) for (let k = 0; k < 6; k++) gs('shirt', pr[k], X + (k % 3 - 1) * .64 * (k < 3 ? 1 : -1), 1.82, k < 3 ? .7 : .4, k < 3 ? 0 : Math.PI); else for (let k = 0; k < 10; k++) gs('shorts', sh[k % 6], X + (k % 5 - 2) * .4, 1.82, k < 5 ? .7 : .4, k < 5 ? 0 : Math.PI); for (const q of [-.32, .32]) for (const f of [0, 1]) { gt(s < 0 ? 'shirt' : 'shorts', X + q, 1.885, f ? .385 : .715, f ? Math.PI : 0); B.box('plain', X + q, 1.885, f ? .392 : .708, .175, .09, .008, '#f1efe8'); } } for (const [k, s, q] of [['jacket', -4.4, -1.4], ['jacket', -4.4, .8], ['pants', 4.4, -1.3], ['shirt', 4.4, .7]]) { B.box('plain', s, 1.93, q, .012, .12, .19, '#f1efe8'); gt(k, s + (s < 0 ? .008 : -.008), 1.93, q, s < 0 ? Math.PI / 2 : -Math.PI / 2); } gt('jacket', -4.4, 1.93, 1.68, 0); gt('shirt', 4.4, 1.93, 1.68, 0);
    // прилавок, за ним полки со шлемами, кедами и перчатками
    B.box('wood', 0, .55, -1.75, 3, .9, .6, '#a9774a', 0, .6); B.box('plain', 0, 1.03, -1.75, 3.15, .06, .72, '#e4ddcb'); col(-1.6, 1.6, -2.12, -1.4); B.box('plain', -1.1, 1.13, -1.75, .34, .16, .3, '#3a4247'); B.box('plain', -1.1, 1.26, -1.85, .26, .12, .04, '#a9c7b0', 0, 0, -.3); for (let k = 0; k < 2; k++) { gs('gloves', ck('gloves')[k], .72 + k * .28, 1.062, -1.7, 0); gs('glasses', ck('glasses')[k], 1.23 + k * .2, 1.062, -1.6, 0); } gt('gloves', .86, .985, -1.388, 0); gt('glasses', 1.33, .985, -1.388, 0);
    for (const s of [-3, 3]) { for (const y of [.75, 1.3, 1.85]) B.box(Z ? Z.k : 'wood', s, y, -3.65, 2.6, .05, .45, Z ? Z.sh : '#b98f5e', 0, .6); for (const q of [-1.3, 1.3]) B.box(Z ? Z.k : 'wood', s + q, 1.15, -3.65, .06, 2.1, .45, Z ? Z.si : '#96693f', 0, .6); col(s - 1.35, s + 1.35, -3.9, -3.4); }
    ck('helmet').forEach((c, k) => { gs('helmet', c, -3.9 + k * .6, 1.88, -3.62, .15); gs('cap', ck('cap')[k], -3.9 + k * .6, 1.335, -3.6, .1); }); gt('helmet', -3, 1.85, -3.42, 0); gt('cap', -3, 1.3, -3.42, 0); for (let k = 0; k < 5; k++) for (let j = 0; j < 4; j++) B.box('plain', -4 + k * .5, .8 + j * .05, -3.62, .36, .045, .3, cl('shirt')[(k + j) % cl('shirt').length]);
    for (let k = 0; k < 9; k++) gs('shoes', ck('shoes')[k % 3], 2.2 + k % 3 * .8, .775 + (k / 3 | 0) * .55, -3.6, 0); for (const y of [.75, 1.3, 1.85]) gt('shoes', 3, y, -3.42, 0);
    B.box('plain', 5.36, 1.25, 2.55, .05, 2, .9, '#8a5d38'); B.box('plain', 5.33, 1.25, 2.55, .03, 1.86, .76, '#c3d6de');
    }
    W.wear = moved(76, 24.3); W.racks = [moved(79.2, 23.3), moved(72.8, 23.3)]; W.wearBox = [76, 23, 5.4, 3.95]; W.wearPay = Shops.inner.find(q => q.ox === x).I.base.clone().multiply(mat4(-.42, 1.062, -1.75)); W.mirror = moved(x - 4.9, z - 2.55); MOVE = null; }
  // остановка с мозаикой
  { const x = 22, z = 8.6; at(x, z, Math.PI); const Q = rng(5), mc = ['#2f78b7', '#f2c230', '#e9e4d2', '#d2552e', '#3a9a8a']; B.box('plain', 0, 1.25, -1.2, 5, 2.5, .2, '#d9d5c8'); for (let a = 0; a < 20; a++) for (let b = 0; b < 9; b++) { const r = Math.hypot(a - 9.5, (b - 3) * 1.1), k = r < 2.6 ? 1 : r < 6 && Math.sin(Math.atan2(b - 3, a - 9.5) * 11) > 0 ? 3 : b < 2 ? 4 : r < 8 ? 2 : 0; B.box('plain', -2.35 + a * .247, .3 + b * .247, -1.09, .22, .22, .03, mc[Q() < .1 ? Q() * 5 | 0 : k]); }
    for (const q of [-2.45, 2.45]) B.box('plain', q, 1.25, -.4, .16, 2.5, 1.7, '#2f78b7'); B.box('plain', 0, 2.6, -.2, 5.6, .16, 2.6, '#c8c4b8'); B.box('wood', 0, .5, -.75, 4, .08, .45, '#a77b4e', 0, .6); for (const q of [-1.5, 1.5]) B.box('plain', q, .25, -.75, .1, .5, .4, '#777'); addBoxCol(x - 2.6, x + 2.6, z + .95, z + 1.4); }
  // колодец
  { at(-44, 9.8); B.box('wood', 0, .5, 0, 1.4, 1, 1.4, '#a07a52', 0, .7); B.box('plain', 0, 1.01, 0, 1.1, .02, 1.1, '#1b2a30'); for (const q of [-.75, .75]) B.box('plain', q, 1.3, 0, .1, 2.4, .1, '#7a5a3a'); B.add('wood', gable(2.1, .7, 1.9), mat4(0, 2.4, 0), '#5c86a8'); B.cyl('plain', 0, 1.6, 0, .1, .1, 1.5, '#8d6a44', 8, 0, Math.PI / 2); B.cyl('plain', .3, 1.18, .5, .13, .17, .3, '#9aa3a6'); addBoxCol(-44.8, -43.2, 9, 10.6); W.well = [-44, 8.4]; }
  // АЗС
  { const x = 300, z = 14; at(x, z, Math.PI); B.box('plain', 0, .06, 2, 24, .12, 13, '#a19c94'); B.box('plaster', -1, 1.5, -4.6, 7, 3, 3.6, '#f1eee4', 0, .3); B.box('plain', -1, 3.1, -4.6, 7.6, .25, 4.4, '#c43d2c'); B.box('glow', -2.4, 1.6, -2.77, 2.4, 1.2, .08, '#5d7f8d'); B.box('wood', 1, 1.15, -2.77, 1, 2.1, .08, '#7a5232', 0, .8); addBoxCol(x - 2.6, x + 4.6, z + 2.7, z + 6.5);
    for (const q of [-4.5, 4.5]) B.cyl('plain', q, 2.2, 3, .13, .13, 4.4, '#e9e6dc'); B.box('plain', 0, 4.5, 3, 12, .4, 5.4, '#e9e6dc'); B.box('plain', 0, 4.5, 5.72, 12.02, .42, .06, '#c43d2c'); colliders.push({ x: x + 4.5, z: z - 3, r: .2 }, { x: x - 4.5, z: z - 3, r: .2 });
    B.box('plain', 0, .2, 3, 1.8, .3, 1, '#c9c4b8'); B.box('plain', 0, 1.1, 3, .85, 1.6, .55, '#d8b52c'); B.box('plain', 0, 1.55, 3.29, .66, .42, .03, '#22272b'); B.box('plain', 0, 2, 3, .6, .22, .45, '#f4f1e8'); addBoxCol(x - .9, x + .9, z - 3.5, z - 2.5);
    sign('АЗС', '#c43d2c', '#ffffff', 0, 4.5, 5.77, 2.2, .42, x, z, Math.PI); B.cyl('plain', 10.5, 2.5, 7.4, .1, .1, 5, '#8d8f90'); sign('А', '#164a86', '#ffffff', 10.5, 4.5, 7.52, 1.2, 1.3, x, z, Math.PI); W.pump = [300, 9.6]; }
  // ферма
  { const x = 290 + VIL.F.x, z = 206 + VIL.F.z; at(x, z, Math.PI); B.box('plaster', 0, 1.9, 0, 26, 3.8, 9, '#efe9dc', 0, .3); B.add('slate', gable(27.4, 3, 10.6), mat4(0, 3.8, 0), '#b5b8b8'); for (let q = -4; q < 5; q++) B.box('plain', q * 2.8, 2.5, 4.53, 1.1, .7, .06, '#4a5b63'); B.box('wood', 0, 1.6, 4.55, 3.2, 3.2, .1, '#8c3b2a', 0, .4); addBoxCol(x - 13.2, x + 13.2, z - 4.7, z + 4.7);
    at(320 + VIL.F.x, 180 + VIL.F.z); for (const a of [-1.6, 1.6]) for (const b of [-1.6, 1.6]) B.tube('plain', [a, 0, b], [a * .6, 13, b * .6], .12, '#8f9698'); B.cyl('plain', 0, 15.2, 0, 2.4, 2.4, 4, '#b9c2c4', 16); B.cyl('plain', 0, 17.9, 0, 2.5, .1, 1.5, '#a5573f', 16); colliders.push({ x: 320 + VIL.F.x, z: 180 + VIL.F.z, r: 2 });
    for (let k = 0; k < 7; k++) { const a = 262 + k * 4.2 + VIL.F.x, b = 172 - k % 2 * 3 + VIL.F.z; at(a, b); B.ball('plain', 0, .9, 0, 1.5, 1.9, 1.5, '#d9b455', 10); colliders.push({ x: a, z: b, r: 1.3 }); } }
  // дом лесника и пасека
  house(-346 + VIL.R.x, -244 + VIL.R.z, Math.PI, { wall: '#d8c3a0', trim: '#2f7d5b', roof: '#8f9a92', w: 7, d: 6 });
  house(182 + VIL.B.x, -362 + VIL.B.z, Math.PI, { wall: '#f6e7bf', trim: '#a8452f', roof: '#b86a4c', w: 7, d: 6 }); for (let k = 0; k < 8; k++) { at(166 + VIL.B.x + k % 4 * 2, VIL.B.z - 366 + (k >> 2) * 2.4); B.box('wood', 0, .55, 0, .6, .7, .6, ['#d8b52c', '#5c86a8', '#e2ddcc'][k % 3], 0, .8); B.box('plain', 0, .95, 0, .75, .1, .75, '#8f9698'); }
  // столбы с проводами вдоль улицы и трассы
  { const line = ROADS[0].line, tops = []; let last = null;
    for (let k0 = 0; k0 < line.length; k0 += 14) { let k = k0; for (const o of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6]) { const i = (k0 + o + line.length) % line.length, a = line[i], b = line[(i + 1) % line.length], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; if (driveAt(a.x - dz / l * 6.6, a.z + dx / l * 6.6).edge > 1.2) { k = i; break; } } const a = line[k], b = line[(k + 1) % line.length], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, x = a.x - dz / l * 6.6, z = a.z + dx / l * 6.6; if (Math.abs(x - 300) < 16 && z > 0 || Math.abs(x - 22) < 5 && z > 0 || Math.abs(x - 112) < 3 || roadAt(x, z).edge < 1) { continue; } at(x, z, Math.atan2(dx, dz)); B.cyl('plain', 0, 3.6, 0, .14, .1, 7.4, '#8a7a66', 7); B.box('plain', 0, 6.8, 0, 1.7, .1, .1, '#8a7a66'); colliders.push({ x, z, r: .16 }); const y = H(x, z) + 6.9, p = [[x - dz / l * .75, y, z + dx / l * .75], [x + dz / l * .75, y, z - dx / l * .75]]; if (last && Math.hypot(last[0][0] - x, last[0][2] - z) < 60) tops.push([last, p]); last = p; }
    const pos = []; for (const [p, q] of tops) for (const w of [0, 1]) for (let s = 0; s < 6; s++) for (const e of [s, s + 1]) { const t = e / 6; pos.push(lerp(p[w][0], q[w][0], t), lerp(p[w][1], q[w][1], t) - Math.sin(t * Math.PI) * .7, lerp(p[w][2], q[w][2], t)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x2a2a2e }))); }
  Shops.build({ B, M, at, sign, signs, addBoxCol, colliders, scene, W });
  // указатели на въездах
  for (const [r, k] of [[1, 296], [2, 230], [3, 40], [4, 60]]) { const L = ROADS[r].line, a = L[k] || L[L.length - 12], b = L[L.indexOf(a) + 1], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz), x = a.x + dz / l * 5.6, z = a.z - dx / l * 5.6, ry = Math.atan2(dx, dz); at(x, z, ry); for (const q of [-1.1, 1.1]) B.cyl('plain', q, 1, 0, .04, .04, 2, '#8d8f90', 6); sign(VIL.name, '#ffffff', '#16181b', 0, 2, .05, 2.8, .7, x, z, ry); B.box('plain', 0, 2, 0, 2.8, .7, .04, '#d9dcda'); }
  VIL.build({ M, scene, colliders, addBoxCol, sign, terrain: terrain.material, ground: W.ground }); W.posts = VIL.post2; W.school = CIVIC.door; Yard.build({ B, at, colliders }); Race.build({ B, at, sign, colliders }); Signs.build({ M, B, at, scene, colliders });

  M.shine = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 80, specular: lin('#ffe9a8') });
  Object.assign(W, { built: B.build(M, scene) }); Shops.finish(M, scene); for (const s of signs) s[0].receiveShadow = true;
  W.redrawSigns = () => { for (const [m, s, bg, fg, w, h] of signs) { m.material.map = TEX.sign(s, bg, fg, 512, Math.round(512 * h / w)); m.material.needsUpdate = true; } };

  // вода
  const water = new THREE.Mesh(new THREE.CircleGeometry(POND.r, 40), new THREE.MeshPhongMaterial({ color: lin('#4d7f95'), shininess: 120, transparent: true, opacity: .86, specular: lin('#ffffff') })); water.rotation.x = -Math.PI / 2; water.position.set(POND.x, -.75, POND.z); scene.add(water); W.water = water; for (const m of VIL.streams) m.material = water.material; colliders.push({ x: POND.x, z: POND.z, r: POND.r - 9 });

  const WS = new Set(); for (const L of VIL.smoothRivers) for (const q of L) { const h = q[2] + 5; for (let a = -h; a <= h; a += 1.5) for (let b = -h; b <= h; b += 1.5) if (a * a + b * b <= h * h) WS.add(Math.floor((q[0] + a) / 2) * 4096 + Math.floor((q[1] + b) / 2)); }
  W.wet = (x, z) => H(x, z) < -.7 && (Math.hypot(x - POND.x, z - POND.z) < POND.r || WS.has(Math.floor(x / 2) * 4096 + Math.floor(z / 2))); // здесь вода

  /* растения: инстансы по квадратам, чтобы невидимое не рисовалось */
  const free = (x, z, r) => { if (jointAt(x, z)) return false; for (const f of FLATS) if (Math.abs(x - f[0]) < f[2] + r && Math.abs(z - f[1]) < f[3] + r) return false; if (CIVIC.near(x, z, r) || Yard.near(x, z, r)) return false; if (roadAt(x, z).edge < r || driveAt(x, z).edge < r) return false; if (Math.hypot(x - POND.x, z - POND.z) < POND.r + 2) return false; for (const p of PADS) if (Math.hypot(x - p[0], z - p[1]) < p[2] - 1) return false; for (const c of solids(x, z)) if (c.hw !== undefined ? Math.abs((x - c.x) * c.c - (z - c.z) * c.s) < c.hw + r && Math.abs((x - c.x) * c.s + (z - c.z) * c.c) < c.hd + r : c.r !== undefined ? Math.hypot(x - c.x, z - c.z) < c.r + r : x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r) return false; return true; };
  W.free = (x, z, r) => !onSq(x, z) && free(x, z, r); function scatter(geo, mat, list, shadow) {
    const Q = shadow ? 80 : 100, cells = {}; for (const t of list) { const k = Math.floor(t[0] / Q) + ',' + Math.floor(t[1] / Q); (cells[k] || (cells[k] = [])).push(t); }
    const out = [], q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3(), m = new THREE.Matrix4(), cc = new THREE.Color();
    for (const k in cells) { const L = cells[k], g = new THREE.BufferGeometry(); for (const a in geo.attributes) g.setAttribute(a, geo.attributes[a]); if (geo.index) g.setIndex(geo.index);
      let cx = 0, cz = 0; for (const t of L) { cx += t[0] / L.length; cz += t[1] / L.length; } let rr = 0; for (const t of L) rr = Math.max(rr, Math.hypot(t[0] - cx, t[1] - cz)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, H(cx, cz) + (shadow ? 4 : 0), cz), rr + (shadow ? 11 : 6)); // настоящий размер: лишнее не попадает ни в кадр, ни в тени
      const im = new THREE.InstancedMesh(g, mat, L.length); L.forEach((t, i) => { p.set(t[0], H(t[0], t[1]) - .04, t[1]); q.setFromEuler(e.set(0, t[3], 0)); s.set(t[2], t[2] * (t[4] || 1), t[2]); im.setMatrixAt(i, m.compose(p, q, s)); const v = .82 + .36 * ((i * 0.618) % 1); im.setColorAt(i, cc.setRGB(v, v, v * .95)); }); im.frustumCulled = true; /* в r128 у инстансов это выключено */ im.castShadow = !!shadow; im.receiveShadow = true; if (mat.alphaTest) im.customDepthMaterial = mat.userData.depth; scene.add(im); out.push(im); (W.sown || (W.sown = [])).push([im, cx, cz, rr]); im.userData.c = [cx, cz]; L.forEach(t => { t.im = im; }); }
    return out;
  }
  const one = f => { const b = new Batch(); f(b); const g = new THREE.Group(); return b.build({ a: M.plain }, g).a.geometry; }, two = f => { const b = new Batch(); f(b); const o = b.build({ a: M.plain, l: M.leaf, n: M.needle }, new THREE.Group()); return [o.a.geometry, (o.l || o.n).geometry]; };
  // листва: веточки на прозрачных карточках вокруг тёмной середины
  const twig = canvasTex(256, 256, (g, w) => { const Q = rng(41); g.lineCap = 'round'; for (let k = 0; k < 9; k++) { const a = -1.57 + (k - 4) * .36 + Q() * .2, L = 70 + Q() * 44; g.strokeStyle = '#6b5a40'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(128, 214); g.lineTo(128 + Math.cos(a) * L, 170 + Math.sin(a) * L); g.stroke(); for (let q = 0; q < 13; q++) { const t = .2 + q / 13 * .95, x = 128 + Math.cos(a) * L * t + (Q() - .5) * 34, y = 214 - 44 * t + Math.sin(a) * L * t + (Q() - .5) * 34, v = 165 + Q() * 90 | 0, r = 8 + Q() * 6; g.save(); g.translate(clamp(x, 16, 240), clamp(y, 16, 240)); g.rotate(Q() * 6.3); g.fillStyle = `rgb(${v},${v},${v * .82 | 0})`; g.beginPath(); g.moveTo(-r * 1.25, 0); g.quadraticCurveTo(0, -r * .95, r * 1.25, 0); g.quadraticCurveTo(0, r * .95, -r * 1.25, 0); g.fill(); g.strokeStyle = 'rgba(60,70,30,.45)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.stroke(); g.restore(); } } }, false);
  const ndl = canvasTex(256, 256, (g, w) => { const Q = rng(17); g.lineCap = 'round'; const br = (x0, y0, x1, y1, n, L) => { g.strokeStyle = '#7b6a4a'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); const a = Math.atan2(y1 - y0, x1 - x0); for (let k = 0; k < n; k++) { const t = k / n, x = lerp(x0, x1, t), y = lerp(y0, y1, t), v = 130 + Q() * 120 | 0; for (const s of [-1, 1]) { g.strokeStyle = `rgb(${v},${v},${v * .86 | 0})`; g.lineWidth = 2.6; const b = a + s * (.65 + Q() * .4), l = L * (.7 + Q() * .5) * (1 - t * .45); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l); g.stroke(); } } }; br(128, 250, 128, 14, 60, 34); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) br(128, 236 - k * 52, 128 + s * (100 - k * 20), 176 - k * 46, 30, 22); }, false);
  for (const [k, t] of [['leaf', twig], ['needle', ndl]]) { M[k] = Gfx.leafy(new THREE.MeshLambertMaterial({ map: t, vertexColors: true, alphaTest: .36, side: THREE.DoubleSide }), 'smoothstep(1.,7.,position.y+1.2)*.16', k); const b = M[k].onBeforeCompile; M[k].onBeforeCompile = q => { b(q); q.vertexShader = q.vertexShader.replace(/vLightBack/g, 'vLightBack'); q.fragmentShader = q.fragmentShader.replace(/gl_FrontFacing/g, 'true'); }; const D = M[k].userData.depth = Gfx.leafy(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: .36, side: THREE.DoubleSide }), 'smoothstep(1.,7.,position.y+1.2)*.16', k + 'd'); }
  const LQ = rng(101), card = (b, key, p, n, w, h, col, up) => { const g = new THREE.PlaneGeometry(w, h), P = g.attributes.normal, m = new THREE.Matrix4(), Z = up ? new THREE.Vector3().crossVectors(up[0], up[1]) : new THREE.Vector3(LQ() - .5, (LQ() - .5) * .7, LQ() - .5).normalize(), X = up ? up[0] : new THREE.Vector3(LQ() - .5, LQ() * .6, LQ() - .5).cross(Z).normalize(), Y = up ? up[1] : new THREE.Vector3().crossVectors(Z, X); m.makeBasis(X, Y, Z); m.setPosition(p); g.applyMatrix4(m); for (let k = 0; k < 4; k++) P.setXYZ(k, n.x, n.y, n.z); const c = []; for (let k = 0; k < 4; k++) c.push(col.r, col.g, col.b); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); b.add(key, g, null, '#ffffff'); };
  const leaf = (b, x, y, z, rx, ry, rz, lo, hi, n = 34) => { const A = lin(lo), Z = lin(hi), q = new THREE.Color(), g = new THREE.IcosahedronGeometry(1, 1); b.add('a', g, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(rx * .56, ry * .66, rz * .56)), '#' + new THREE.Color(lo).multiplyScalar(.95).getHexString()); const S = Math.cbrt(rx * ry * rz) * .92; for (let k = 0; k < n; k++) { const t = 1 - (k + .5) / n * 2, a = k * 2.39996, s = Math.sqrt(1 - t * t), N = new THREE.Vector3(Math.cos(a) * s, t, Math.sin(a) * s), r = .7 + LQ() * .3; q.copy(A).lerp(Z, clamp(.42 + t * .45 + (LQ() - .5) * .35)).multiplyScalar(1.08); const p = new THREE.Vector3(x + N.x * rx * r, y + N.y * ry * r, z + N.z * rz * r), w = S * (.85 + LQ() * .5); N.y += .25; card(b, 'l', p, N.normalize(), w, w, q); } };
  const poplar = two(b => { b.cyl('a', 0, 1.2, 0, .22, .16, 2.6, '#6d5a45', 8); leaf(b, 0, 5.4, 0, 1.1, 4.1, 1.1, '#3f5f28', '#7f9f42', 64); leaf(b, .25, 7.6, .1, .75, 3.4, .75, '#4c6d2c', '#96b44e', 34); leaf(b, -.4, 3.9, -.3, .8, 2.1, .8, '#3f5f28', '#78983e', 22); });
  const birch = two(b => { b.cyl('a', 0, 2, 0, .14, .09, 4.2, '#eeebe2', 8); for (let k = 0; k < 9; k++) b.box('a', Math.cos(k * 2.1) * .115, .4 + k * .38, Math.sin(k * 2.1) * .115, .09, .035, .05, '#2b2926', k * 2.1); leaf(b, .2, 5, 0, 1.55, 2.0, 1.45, '#5d7f2f', '#aac556', 48); leaf(b, -.6, 3.9, .5, 1.05, 1.15, 1.05, '#56772d', '#94b34a', 24); });
  const apple = two(b => { b.cyl('a', 0, .8, 0, .16, .12, 1.7, '#6b5138', 8); b.tube('a', [0, 1.3, 0], [.8, 2.2, .4], .07, '#6b5138', 6, .04); b.tube('a', [0, 1.3, 0], [-.7, 2.2, -.5], .07, '#6b5138', 6, .04); leaf(b, 0, 2.6, 0, 1.6, 1.25, 1.6, '#4d6f2b', '#9cb84d', 46); leaf(b, .9, 2.2, .5, .95, .75, .95, '#4d6f2b', '#8fae48', 18); leaf(b, -.8, 2.3, -.6, 1.05, .85, .95, '#486929', '#94b34a', 20); for (let k = 0; k < 11; k++) b.ball('a', 1.62 * Math.sin(k * 2.4), 1.8 + k % 4 * .38, 1.62 * Math.cos(k * 2.4), .075, .075, .075, k % 3 ? '#d5402e' : '#d9a53a', 6); });
  const pine = two(b => { b.cyl('a', 0, 2.6, 0, .19, .07, 5.6, '#8a5a3c', 8); const A = lin('#2f5232'), Z = lin('#5d8a4c'), q = new THREE.Color(); for (let r = 0; r < 9; r++) { const y = 1.7 + r * .62, L = 2.15 * (1 - r / 10.4), n = 8 - (r / 3 | 0); b.add('a', new THREE.ConeGeometry(L * .55, 1, 7), mat4(0, y + .1, 0, 0, r, 0), '#1f3823'); for (let k = 0; k < n; k++) { const a = k / n * 6.2832 + r * .7, dx = Math.cos(a), dz = Math.sin(a), up = new THREE.Vector3(dx, -.34, dz).normalize(), X = new THREE.Vector3(-dz, 0, dx); q.copy(A).lerp(Z, clamp(r / 10 + LQ() * .4)).multiplyScalar(1.5); card(b, 'n', new THREE.Vector3(dx * L * .52, y - L * .17, dz * L * .52), new THREE.Vector3(dx * .7, .72, dz * .7), L * .95, L * 1.05, q, [X, up]); } } });
  const bush = two(b => { b.cyl('a', 0, .2, 0, .05, .04, .5, '#6b5138', 5); leaf(b, 0, .6, 0, .95, .75, .95, '#4b6b2c', '#86a344', 26); leaf(b, .8, .45, .3, .66, .55, .66, '#4b6b2c', '#7c9a40', 14); });
  const sunflower = one(b => { b.cyl('a', 0, .75, 0, .025, .02, 1.5, '#5e8030', 4); b.box('a', .16, .7, 0, .34, .02, .2, '#668a35', 0, 0, 0, .4); b.box('a', -.16, .95, 0, .34, .02, .2, '#668a35', 0, 0, 0, -.4); b.cyl('a', 0, 1.56, .06, .23, .23, .03, '#f5b819', 9, 1.25); b.cyl('a', 0, 1.57, .085, .11, .11, .04, '#4a2f17', 8, 1.25); });
  const blob = f => one(b => f((x, y, z, rx, ry, rz, c) => { const g = new THREE.OctahedronGeometry(1, 1), P = g.attributes.position, q = []; for (let k = 0; k < P.count; k++) { const v = .62 + .3 * P.getY(k) + LQ() * .16; q.push(v, v, v * .92); } g.setAttribute('color', new THREE.Float32BufferAttribute(q, 3)); b.add('a', g, mat4(x, y, z).scale(new THREE.Vector3(rx, ry, rz)), c); }, b));
  const farTree = { poplar: blob((o, b) => { b.cyl('a', 0, 1.2, 0, .22, .16, 2.6, '#6d5a45', 5); o(0, 5.9, 0, 1.15, 4.8, 1.15, '#8cab4a'); }), birch: blob((o, b) => { b.cyl('a', 0, 2, 0, .14, .09, 4.2, '#eeebe2', 5); o(.1, 4.8, .1, 1.6, 2.1, 1.5, '#9db952'); }), apple: blob((o, b) => { b.cyl('a', 0, .8, 0, .16, .12, 1.7, '#6b5138', 5); o(0, 2.5, 0, 1.85, 1.3, 1.75, '#93ae4c'); }), pine: one(b => { b.cyl('a', 0, 2, 0, .19, .1, 4, '#8a5a3c', 5); b.add('a', new THREE.ConeGeometry(1.9, 5.6, 7), mat4(0, 4.4, 0), '#4d7440'); }), bush: blob(o => o(.2, .55, .1, 1.15, .7, 1, '#86a24a')) }; W.treeN = []; W.treeF = [];
  W.lod = (x, z, D) => { let ch = false; for (const im of W.treeN) { const c = im.userData.c, v = Math.hypot(c[0] - x, c[1] - z) < D; if (v !== im.visible) { im.visible = v; ch = true; } } if (!ch && W.lodOk) return; W.lodOk = true;
    for (const im of W.treeF) { let n = 0, k = 0; for (const t of im.userData.L) { n = n * 31 + (t.im.visible ? 1 : 2) | 0; } if (n === im.userData.k) continue; im.userData.k = n; for (const t of im.userData.L) if (!t.im.visible) im.setMatrixAt(k++, t.m); im.count = k; im.visible = k > 0; im.instanceMatrix.needsUpdate = true; } };
  const lists = { poplar: [], birch: [], apple: [], pine: [], bush: [], sun: [] };
  const line = ROADS[0].line; // тополя вдоль трассы


  for (const [x, s] of lots) for (let k = 0; k < 4; k++) { const a = x - 8 + R() * 16, b = s * (29 + R() * 12); if (free(a, b, 1.6)) lists.apple.push([a, b, .8 + R() * .4, R() * 6, 1]); }

  for (let k = 0; k < 26; k++) { const a = k / 26 * 6.28, x = POND.x + Math.cos(a) * (POND.r + 7 + R() * 5), z = POND.z + Math.sin(a) * (POND.r + 7 + R() * 5); if (free(x, z, 3)) lists.birch.push([x, z, .7 + R() * .4, R() * 6, 1]); }
  { const ok = (x, z, r) => free(x, z, r) && VIL.sample(VIL.deep, x, z) < .55, put = (k, x, z, s) => lists[k].push([x, z, s, R() * 6, 1]);
    const TR = PLAN.trees; for (let k = 0; k < TR.length; k += 3) { const x = TR[k] / 2, z = TR[k + 1] / 2, yard = TR[k + 2] & 1, r = TR[k + 2] >> 1, q = R(); if (!ok(x, z, 1.3)) continue; const s = .72 + r * .055 + R() * .2; if (r < 3 && q < .4) put('bush', x, z, s); else if (yard && r < 6 && q < .72) put('apple', x, z, s); else put(q < .55 ? 'birch' : 'poplar', x, z, s); } // каждое дерево - крона со снимка
    for (const [x, z, k] of CIVIC.trees()) if (ok(x, z, 1)) put(k, x, z, .85 + R() * .3); // аллеи у площади и школы
    for (const t of VIL.bushes) if (ok(t[0], t[1], .8)) put('bush', t[0], t[1], .6 + R() * .4); }




  for (const k in lists) lists[k] = lists[k].filter(t => !onSq(t[0], t[1]) && !KRP(t[0], t[1])); // на торговой площади не растёт; остальные деревья на своих местах
  VIL.crowns = ['poplar', 'birch', 'apple', 'pine', 'bush'].flatMap(k => lists[k].map(t => [t[0], t[1], k === 'bush' ? 1.6 : 3.1]));
  for (let a = 188; a < 262; a += 1.55) for (let b = 26; b < 96; b += 1.9) { const x = a + R() * .5, z = b + R() * .5; if (fieldAt(x, z) === 'sun' && !(z < 30.5 && (Math.abs(x - 214) < 10 || Math.abs(x - 246) < 11))) lists.sun.push([x, z, .95 + R() * .3, .4 + R() * .5 - 1, 1]); }
  for (const k of ['poplar', 'birch', 'apple', 'pine']) for (const t of lists[k]) colliders.push({ x: t[0], z: t[1], r: .25 * t[2] });
  W.plants = { poplar, birch, apple, pine, bush };
  for (const [g, l, m] of [[poplar, lists.poplar], [birch, lists.birch], [apple, lists.apple], [pine, lists.pine, M.needle], [bush, lists.bush]]) { const n = [...scatter(g[0], M.plain, l, true), ...scatter(g[1], m || M.leaf, l, true)]; W.treeN.push(...n); }
  for (const [k, g] of Object.entries(farTree)) { const C = {}; for (const t of lists[k]) { const q = Math.floor(t[0] / 320) + ',' + Math.floor(t[1] / 320); (C[q] || (C[q] = [])).push(t); } // вдали деревья проще и собраны крупными кусками
    for (const q in C) { const L = C[q], [i, j] = q.split(',').map(Number), f = new THREE.BufferGeometry(); for (const a in g.attributes) f.setAttribute(a, g.attributes[a]); if (g.index) f.setIndex(g.index); f.boundingSphere = new THREE.Sphere(new THREE.Vector3(i * 320 + 160, 4, j * 320 + 160), 245); const im = new THREE.InstancedMesh(f, M.plain, L.length), e = new THREE.Matrix4(), S = new THREE.Matrix4(); im.frustumCulled = true; im.receiveShadow = true; im.userData.L = L.map(t => ({ im: t.im, m: mat4(t[0], H(t[0], t[1]) - .04, t[1], 0, t[3], 0).multiply(S.makeScale(t[2], t[2], t[2])).clone() })); im.userData.k = -1; for (let c = new THREE.Color(1, 1, .96), n = 0; n < L.length; n++) im.setColorAt(n, c); scene.add(im); W.treeF.push(im); } }
  W.sunflowers = scatter(sunflower, M.plain, lists.sun, false);
  // трава
  const tm = Gfx.leafy(new THREE.MeshLambertMaterial({ map: TEX.tuft(), alphaTest: .4, vertexColors: true }), 'position.y*.45', 'tuft');
  const tuft = (() => { const g = new THREE.BufferGeometry(), p = [], u = [], n = [], c = [], id = [], q = lin('#a9bd5c'); for (const a of [0, 1.05, 2.1]) { const x = Math.cos(a) * .55, z = Math.sin(a) * .55, o = p.length / 3; p.push(-x, 0, -z, x, 0, z, x, .5, z, -x, .5, -z); u.push(0, 0, 1, 0, 1, 1, 0, 1); for (let k = 0; k < 4; k++) { n.push(0, 1, 0); const v = k < 2 ? .55 : 1; c.push(q.r * v, q.g * v, q.b * v); } id.push(o, o + 1, o + 2, o, o + 2, o + 3, o + 2, o + 1, o, o + 3, o + 2, o); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(id); return g; })();
  const tl = []; for (let k = 0; k < 12000 && tl.length < 7000; k++) { let x, z; if (R() < .55) { x = -190 + R() * 380; z = -48 + R() * 96; } else { const Q = R() < .5 ? line : ROADS[1 + R() * (ROADS.length - 1) | 0].line, p = Q[R() * Q.length | 0]; x = p.x + (R() - .5) * 34; z = p.z + (R() - .5) * 34; } if (roadAt(x, z).edge > .5 && free(x, z, .4) && !(Math.hypot(x - W.home[0], z - W.home[1]) < 7.2) && fieldAt(x, z) !== 'plow' && fieldAt(x, z) !== 'stub' && !W.wet(x, z) && !onShoulder(x, z)) tl.push([x, z, .55 + R() * .6, R() * 6, .7 + R() * .6]); }
  { // камыш: на суше у самой кромки воды, на ставках гуще; в воде ничего не растёт
    const rl = [], dry = (x, z) => H(x, z) > -.7 && !W.wet(x, z) && roadAt(x, z).edge > 1.8 && driveAt(x, z).edge > 1 && !jointAt(x, z), put = (x, z, s) => { if (dry(x, z)) rl.push([x, z, s * (.8 + R() * .4), R() * 6, .85 + R() * .4]); };
    const edge = (cx, cz, ux, uz, a, b) => { for (let o = a; o < b; o += .25) if (!W.wet(cx + ux * o, cz + uz * o)) return o; return -1; };
    for (const L of VIL.smoothRivers) for (let k = 0; k < L.length - 1; k++) for (const s of [-1, 1]) { const a = L[k], b = L[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = -(b[1] - a[1]) / l * s, uz = (b[0] - a[0]) / l * s, o = edge(a[0], a[1], ux, uz, 0, a[2] + 9), g = .5 + .5 * Math.sin(k * .31 + s * 2) * Math.sin(k * .083 + s), n = a[2] > 5 ? 2 + g * 5 : g * 3.4; if (o < .5) continue;
      for (let q = Math.floor(n + R()); q > 0; q--) { const d = o + .1 + R() * R() * 2.6, m = R() * l; put(a[0] + ux * d + (b[0] - a[0]) / l * m, a[1] + uz * d + (b[1] - a[1]) / l * m, a[2] > 5 ? 1.05 : .85); } }
    for (let k = 0; k < 560; k++) { const b = R() * 6.2832, ux = Math.sin(b), uz = Math.cos(b); if (ux * W.jetty.ux + uz * W.jetty.uz > .955 || Math.sin(b * 3 + 1) + Math.sin(b * 7) * .6 < -.75) continue; const o = edge(POND.x, POND.z, ux, uz, POND.r - 12, POND.r + 6); if (o > 0) put(POND.x + ux * (o + .1 + R() * R() * 2.8), POND.z + uz * (o + .1 + R() * R() * 2.8), 1.05); }
    for (const L of VIL.smoothRivers) for (const q of [L[0], L[L.length - 1]]) if (q[2] > 5) for (let k = 0; k < 40; k++) { const b = R() * 6.2832, ux = Math.sin(b), uz = Math.cos(b), o = edge(q[0], q[1], ux, uz, 0, 16), d = o + .1 + R() * R() * 2.4; if (o > 0 && o < 15.5) put(q[0] + ux * d, q[1] + uz * d, 1); } // концы ставков
    const RP = PLAN.reeds.map(p => { let a = 0; for (let i = p.length - 2, j = 0; j < p.length; i = j, j += 2) a += (p[i] * p[j + 1] - p[j] * p[i + 1]) / 8; return [p.map(v => v / 2), Math.abs(a)]; }), A = RP.reduce((s, q) => s + q[1], 0); for (const [p, a] of RP) { const X = p.filter((_, i) => !(i & 1)), Z = p.filter((_, i) => i & 1), x0 = Math.min(...X), x1 = Math.max(...X), z0 = Math.min(...Z), z1 = Math.max(...Z), pts = X.map((x, i) => [x, Z[i]]); let n = a / A * 1900 | 0; for (let k = 0; k < n * 12 && n > 0; k++) { const x = lerp(x0, x1, R()), z = lerp(z0, z1, R()); if (!VIL.inside(pts, x, z)) continue; n--; if (Math.hypot(x - POND.x, z - POND.z) > POND.r + 3) for (let q = 0; q < 3; q++) put(x + (R() - .5) * 2.2, z + (R() - .5) * 2.2, .85); } } // плавни со снимка
    const rm = Gfx.leafy(new THREE.MeshLambertMaterial({ map: TEX.reed(), alphaTest: .38, vertexColors: true }), 'position.y*.07', 'reed'), rg = tuft.clone(), rp = rg.attributes.position, rc = rg.attributes.color; for (let k = 0; k < rp.count; k++) { const y = rp.getY(k) > 0; rp.setXYZ(k, rp.getX(k) * 1.2, y ? 2.3 : 0, rp.getZ(k) * 1.2); const v = y ? 1 : .55; rc.setXYZ(k, v, v, v); } W.reeds = scatter(rg, rm, rl.filter(t => !KRP(t[0], t[1], 9)), false); }
  W.tufts = scatter(tuft, tm, tl.filter(t => !onSq(t[0], t[1]) && !KRP(t[0], t[1])), false); W.lots = lots;
  return W;
}
function fieldAt(x, z) { const k = VIL.cell(x, z); return k < 0 ? null : [null, 'wheat', 'plow', 'sun', null, 'stub'][VIL.kind[k]]; }

/* ---------- небо, солнце, погода ---------- */
const SKY = [ // час, зенит, горизонт, цвет солнца, сила солнца, сила неба
  [0, '#0a1230', '#1b2747', '#8fa6e0', .22, .24], [4.8, '#142048', '#3a3f63', '#8fa6e0', .22, .28], [6.2, '#4d78b4', '#f2b48a', '#ffb070', .9, .5], [8.5, '#3f87cf', '#cfe2ea', '#fff0d2', 1.55, .72],
  [15.5, '#3a80ca', '#d6e4e6', '#fff1d6', 1.6, .74], [18.4, '#4f7fb8', '#f6cd8f', '#ffc27a', 1.35, .62], [20, '#3c4f8c', '#ee8f66', '#ff8a50', .8, .6], [21.3, '#141f49', '#4a3f63', '#8fa6e0', .22, .28], [24, '#0a1230', '#1b2747', '#8fa6e0', .22, .24]];
function skyAt(h) { let k = 0; while (k < SKY.length - 2 && SKY[k + 1][0] <= h) k++; const a = SKY[k], b = SKY[k + 1], t = clamp((h - a[0]) / (b[0] - a[0])), mixc = i => new THREE.Color(a[i]).lerp(new THREE.Color(b[i]), t); return { top: mixc(1), hor: mixc(2), sun: mixc(3), si: lerp(a[4], b[4], t), hi: lerp(a[5], b[5], t) }; }
function buildSky(scene) {
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
    uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sunD: { value: new THREE.Vector3(0, 1, 0) }, cover: { value: .3 }, time: { value: 0 }, night: { value: 0 }, haze: { value: 0 } },
    vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `precision highp float;varying vec3 d;uniform vec3 top,hor,sunC,sunD;uniform float cover,time,night,haze;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.62,y),.62));float s=max(dot(v,sunD),0.);
c+=sunC*(pow(s,900.)*1.6+pow(s,24.)*.22*(1.-night)+pow(s,5.)*.1*(1.-night))*(1.-cover*.6);
if(v.y>.02){vec2 p=v.xz/(v.y+.13)*1.15+time*.004;float f=fb(p),e=1.-cover;float m=smoothstep(e*.72+.08,e*.72+.34,f)*smoothstep(.02,.16,v.y);float li=clamp((f-fb(p+sunD.xz*.16))*2.6+.62,0.,1.);
vec3 cc=mix(mix(hor,top,.45)*.78,mix(vec3(1.),sunC,.35)*mix(1.,.24,night),li);c=mix(c,cc,m*.92);
if(night>.3){vec2 g=v.xz/(v.y+.3)*130.,gi=floor(g);float sr=h(gi+3.7);c+=step(.9955,h(gi))*smoothstep(.12+.3*sr,.04,length(fract(g)-.5))*(.35+.65*sr)*(1.-m)*night;}}
c=mix(c,hor,haze*(1.-.3*clamp(v.y,0.,1.)));
gl_FragColor=vec4(c,1.);}` });
  const m = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 18), mat); m.frustumCulled = false; m.renderOrder = -1; scene.add(m); return m;
}
