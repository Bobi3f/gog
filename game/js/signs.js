// Дорожные знаки: одна общая картинка, все щитки одной сеткой. Рисунки свои, формы как у обычных знаков.
const Signs = {
  N: ['rough', 'up', 'down', 'kids', 'left', 'right', 'yield', 'main', 's30', 's50', 'fuel', 'fix', 'med', 'food', 'cross', 'b3', 'bY', 'bD', 'bO', 'bS'],
  shape: { yield: 'bY', main: 'bD', s30: 'bO', s50: 'bO', fuel: 'bS', fix: 'bS', med: 'bS', food: 'bS' },
  tex() {
    return canvasTex(1280, 1024, g => { const C = 256, RED = '#c8202a', K = '#15171a', BL = '#1a57a8';
      const poly = (P, c) => { g.fillStyle = c; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fill(); }, tri = (r, c, up = 1) => { g.lineJoin = 'round'; g.fillStyle = g.strokeStyle = c; g.lineWidth = 18; g.beginPath(); for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 * up + k * 2.0944; g.lineTo(128 + Math.cos(a) * r, 128 + 22 * up + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); }, line = (P, w, c = K) => { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); }, disc = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
      const warn = f => () => { tri(118, RED); tri(82, '#f7f6f0'); f(); }, info = f => () => { box(24, 8, 208, 240, BL); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(32, 16, 192, 224); box(58, 50, 140, 150, '#f7f6f0'); f(); }, lim = t => () => { disc(128, 128, 118, RED); disc(128, 128, 88, '#f7f6f0'); g.fillStyle = K; g.font = '700 108px Oswald,"Arial Narrow",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 128, 134); };
      const slope = s => () => { poly([[70, 194], [186, 194], [s > 0 ? 186 : 70, 138]], K); g.save(); g.translate(128, 150); g.rotate(-s * .45); box(-30, -20, 60, 15, K); box(-16, -34, 32, 15, K); disc(-17, -4, 8, K); disc(17, -4, 8, K); g.restore(); }, turn = s => () => { line([[128 - s * 18, 194], [128 - s * 18, 152], [128 + s * 14, 128], [128 + s * 14, 112]], 15); poly([[128 + s * 14 - 21, 116], [128 + s * 14 + 21, 116], [128 + s * 14, 82]], K); };
      const D = {
        rough: warn(() => { g.fillStyle = K; g.beginPath(); g.moveTo(62, 192); g.lineTo(62, 178); g.quadraticCurveTo(95, 124, 128, 178); g.quadraticCurveTo(161, 124, 194, 178); g.lineTo(194, 192); g.fill(); }), up: warn(slope(1)), down: warn(slope(-1)), left: warn(turn(-1)), right: warn(turn(1)),
        kids: warn(() => { for (const [x, s] of [[102, .92], [150, 1.05]]) { const y = 194; disc(x + 4, y - 84 * s, 11 * s, K); line([[x + 2, y - 70 * s], [x - 3, y - 40 * s]], 17 * s); line([[x - 3, y - 40 * s], [x + 13, y - 22 * s], [x + 8, y - 3]], 9); line([[x - 3, y - 40 * s], [x - 12, y - 20 * s], [x - 24, y - 12 * s]], 9); line([[x + 2, y - 64 * s], [x + 20, y - 50 * s]], 8); line([[x, y - 64 * s], [x - 18, y - 48 * s]], 8); } }),
        cross: warn(() => { line([[128, 88], [128, 194]], 17); line([[80, 154], [176, 154]], 10); }), yield: () => { tri(118, RED, -1); tri(76, '#f7f6f0', -1); },
        main: () => { poly([[128, 6], [250, 128], [128, 250], [6, 128]], '#f7f6f0'); poly([[128, 18], [238, 128], [128, 238], [18, 128]], K); poly([[128, 24], [232, 128], [128, 232], [24, 128]], '#f7f6f0'); poly([[128, 58], [198, 128], [128, 198], [58, 128]], '#f2b71c'); }, s30: lim('30'), s50: lim('50'),
        fuel: info(() => { box(88, 68, 54, 114, K); box(97, 78, 36, 30, '#f7f6f0'); box(80, 178, 70, 9, K); line([[142, 122], [156, 122], [156, 162], [172, 162], [172, 96], [156, 80]], 8); }), fix: info(() => { g.save(); g.translate(128, 125); g.rotate(.7); box(-11, -42, 22, 88, K); disc(0, -48, 25, K); box(-9, -78, 18, 32, '#f7f6f0'); disc(0, 48, 18, K); disc(0, 48, 7, '#f7f6f0'); g.restore(); }), med: info(() => { box(110, 72, 36, 106, RED); box(75, 107, 106, 36, RED); }),
        food: info(() => { line([[74, 80], [90, 86], [104, 144], [170, 144]], 8); poly([[92, 94], [184, 94], [172, 134], [103, 134]], K); disc(112, 168, 11, K); disc(160, 168, 11, K); }),
        b3: () => tri(118, '#8e9395'), bY: () => tri(118, '#8e9395', -1), bD: () => poly([[128, 6], [250, 128], [128, 250], [6, 128]], '#8e9395'), bO: () => disc(128, 128, 118, '#8e9395'), bS: () => box(24, 8, 208, 240, '#8e9395')
      };
      this.N.forEach((n, i) => { g.save(); g.translate(i % 5 * C, (i / 5 | 0) * C); D[n](); g.restore(); }); }, false);
  },
  list() { // [знак, дорога, точка оси, направление хода]
    const o = [], R = ROADS;
    const idx = (r, x, z) => { let b = 0, d = 1e12; R[r].line.forEach((p, i) => { const e = (p.x - x) ** 2 + (p.z - z) ** 2; if (e < d) { d = e; b = i; } }); return b; };
    // разбитые участки: с обоих концов
    R.forEach((r, i) => { const n = r.line.length; for (let k = 1, s = 0; k <= n; k++) if (k === n || r.q[k] !== r.q[s]) { if (r.q[s] === 3 && k - s > 30) { if (s > 4 || jointAt(r.line[0].x, r.line[0].z)) o.push(['rough', i, s + 9, 1]); if (k < n - 4 || jointAt(r.line[n - 1].x, r.line[n - 1].z)) o.push(['rough', i, k - 10, -1]); } s = k; } });
    // уступи дорогу на съездах с асфальта, главная дорога перед большими перекрёстками
    R.forEach((r, i) => { if (r.closed) return; const n = r.line.length - 1; for (const [k, d] of [[0, -1], [n, 1]]) { const p = r.line[k], a = R.some((q, j) => j !== i && q.type === 'asphalt' && q.w > 3 && q.line.some(t => Math.hypot(t.x - p.x, t.z - p.z) < 7)); if (a) o.push(['yield', i, k - d * (r.type === 'asphalt' && r.w > 3 ? 7 : 5), d]); } });
    for (const i of [1, 2, 3, 4]) { const p = R[i].line[0], k = idx(0, p.x, p.z); for (const d of [1, -1]) o.push(['main', 0, k - d * 18, d]); }
    // горка на главной улице и на улице к школе
    o.push(['up', 0, 1526, -1], ['down', 0, 1392, 1], ['down', 0, 1364, -1], ['up', 0, 1300, 1], ['up', 0, 1258, -1], ['down', 0, 1164, 1], ['up', 2, 22, 1], ['down', 2, 146, -1]);
    // школа, повороты, въезды
    { const [x, z] = [CIVIC.school.x, CIVIC.school.z], a = idx(2, x, z), b = idx(19, x, z + 40); o.push(['kids', 2, a - 26, 1], ['s30', 2, a - 22, 1], ['kids', 2, a + 34, -1], ['s30', 2, a + 30, -1], ['kids', 19, b - 20, 1]); }
    { const L = R[0].line, n = L.length - 1, at = k => L[(k % n + n) % n], H = k => { const a = at(k - 4), b = at(k + 4); return Math.atan2(b.x - a.x, b.z - a.z); }; let last = -99; for (let k = 0; k < n; k++) { let t = H(k + 8) - H(k - 8); t = Math.atan2(Math.sin(t), Math.cos(t)); if (Math.abs(t) > .75 && k - last > 60) { let c = k + 6; last = k; o.push([t > 0 ? 'left' : 'right', 0, c - 26, 1], [t > 0 ? 'right' : 'left', 0, c + 26, -1]); } } }
    for (const [r, k, d] of [[1, 440, -1], [2, 300, -1], [3, 60, -1]]) o.push(['s50', r, k, d]);
    // сервис: за 40 м до места с обеих сторон
    for (const [n, r, p] of [['fuel', 0, [300, 14]], ['fix', 2, FR.sto.p(246, 22)], ['med', 2, [CIVIC.fap.x, CIVIC.fap.z]], ['food', 2, FR.groc.p(55, 22)]]) { const k = idx(r, ...p); for (const d of [1, -1]) o.push([n, r, k - d * 16, d]); }
    return o;
  },
  build({ B, at, scene, colliders }) {
    const p = [], u = [], nn = [], id = [], put = this.put = []; const cell = n => { const i = this.N.indexOf(n), a = i % 5 / 5, b = 1 - (i / 5 | 0) / 4; return [a, b - .25, a + .2, b]; };
    const GAP = 45, rank = ['yield', 'kids', 'left', 'right', 'up', 'down', 'rough', 'main', 'fuel', 'fix', 'med', 'food', 's30', 's50'], steps = [0]; for (let k = 1; k <= 24; k++) steps.push(k, -k); // знаки стоят по одному: важные первыми, соседний не ближе 45 м, лишний не ставится
    for (const [n, r, k0, d] of this.list().sort((a, b) => rank.indexOf(a[0]) - rank.indexOf(b[0]))) {
      const R = ROADS[r], L = R.line, N = L.length - 1; let ok = null;
      for (const s of n === 'yield' ? steps.slice(0, 13) : steps) { let k = k0 + s; if (R.closed) k = (k % N + N) % N; if (k < 1 || k > N - 1) continue; const a = L[k - 1], b = L[k + 1], l = Math.hypot(b.x - a.x, b.z - a.z), dx = (b.x - a.x) / l * d, dz = (b.z - a.z) / l * d, o = R.w + 1.5, x = L[k].x - dz * o, z = L[k].z + dx * o, e = { x, z }; pushOut(e, .5);
        if (Math.hypot(e.x - x, e.z - z) > .01 || roadAt(x, z).edge < 1 || driveAt(x, z).edge < .7 || jointAt(x, z) || VIL.sample(VIL.deep, x, z) > .5 || put.some(q => Math.hypot(q.x - x, q.z - z) < GAP)) continue; ok = { x, z, ry: Math.atan2(-dx, -dz), n, r, k, d }; break; }
      if (!ok) continue; put.push(ok); const { x, z, ry } = ok, y = H(x, z); at(x, z, ry); B.cyl('plain', 0, 1.25, -.03, .032, .032, 2.9, '#a3a8aa', 8); colliders.push({ x, z, r: .07 });
      const c = Math.cos(ry), s = Math.sin(ry), S = n === 'main' || this.shape[n] === 'bS' ? .4 : .45; for (const [q, f, o] of [[n, 1, .012], [this.shape[n] || 'b3', -1, -.004]]) { const t = cell(q), v = p.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = a * S * f; p.push(x + X * c + o * s, y + 2.35 + b * S, z - X * s + o * c); nn.push(s * f, 0, c * f); u.push(a < 0 ? t[0] : t[2], b < 0 ? t[1] : t[3]); } id.push(v, v + 1, v + 2, v, v + 2, v + 3); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(id);
    const map = this.tex(); map.anisotropy = 8; const m = new THREE.Mesh(g, this.mat = new THREE.MeshLambertMaterial({ map, alphaTest: .5, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .1 })); scene.add(m);
  }
};
