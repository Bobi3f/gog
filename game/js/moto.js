// Мотоцикл «ИЖ Юпитер-5»: модель из кода, отъёмная коляска, физика. Нос смотрит в -Z.
function loft(sec, seg = 20, n = 2.4) { // обтекаемая форма по сечениям [z, центрY, полуширина, полувысота, центрX]
  const p = [], id = [], u = [], e = 2 / n, pw = v => Math.sign(v) * Math.pow(Math.abs(v), e);
  sec.forEach((s, i) => { for (let k = 0; k <= seg; k++) { const a = k / seg * Math.PI * 2; p.push((s[4] || 0) + s[2] * pw(Math.cos(a)), s[1] + s[3] * pw(Math.sin(a)), s[0]); u.push(k / seg, i / (sec.length - 1)); } });
  for (let i = 0; i < sec.length - 1; i++) for (let k = 0; k < seg; k++) { const a = i * (seg + 1) + k, b = a + seg + 1; id.push(a, b, a + 1, a + 1, b, b + 1); }
  for (const [i, f] of [[0, 1], [sec.length - 1, 0]]) { const c = p.length / 3, s = sec[i]; p.push(s[4] || 0, s[1], s[0]); u.push(.5, .5); for (let k = 0; k < seg; k++) { const a = i * (seg + 1) + k; f ? id.push(c, a, a + 1) : id.push(c, a + 1, a); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(id); g.computeVertexNormals();
  let vol = 0; const P = g.attributes.position, A = new THREE.Vector3(), B = A.clone(), C = A.clone(); // нормали должны смотреть наружу
  for (let k = 0; k < id.length; k += 3) { A.fromBufferAttribute(P, id[k]); B.fromBufferAttribute(P, id[k + 1]); C.fromBufferAttribute(P, id[k + 2]); vol += A.dot(B.cross(C)); }
  if (vol < 0) { for (let k = 0; k < id.length; k += 3) [id[k + 1], id[k + 2]] = [id[k + 2], id[k + 1]]; g.setIndex(id); g.computeVertexNormals(); }
  const nr = g.attributes.normal; for (let i = 0; i < sec.length; i++) { const a = i * (seg + 1), b = a + seg; A.fromBufferAttribute(nr, a).add(B.fromBufferAttribute(nr, b)).normalize(); nr.setXYZ(a, A.x, A.y, A.z); nr.setXYZ(b, A.x, A.y, A.z); } // шов не виден
  return g;
}
function fender(R, w, a0, a1, th = .012) { // крыло: дуга над колесом с загнутыми краями
  const p = [], id = [], N = 34, prof = [[-w, -.05], [-w * .92, -.012], [-w * .55, .01], [0, .018], [w * .55, .01], [w * .92, -.012], [w, -.05]], m = prof.length;
  for (const s of [0, 1]) for (let i = 0; i <= N; i++) { const a = lerp(a0, a1, i / N); for (const q of prof) { const r = R + q[1] - s * th; p.push(q[0], Math.sin(a) * r, -Math.cos(a) * r); } }
  const L = (N + 1) * m; for (let i = 0; i < N; i++) for (let k = 0; k < m - 1; k++) { const a = i * m + k, b = a + m; id.push(a, b, a + 1, a + 1, b, b + 1); const c = a + L, d = b + L; id.push(c, c + 1, d, c + 1, d + 1, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); g.computeVertexNormals();
  const v = new THREE.Vector3().fromBufferAttribute(g.attributes.position, (N / 2 | 0) * m + 3), nn = new THREE.Vector3().fromBufferAttribute(g.attributes.normal, (N / 2 | 0) * m + 3);
  if (v.dot(nn) < 0) { for (let k = 0; k < id.length; k += 3) [id[k + 1], id[k + 2]] = [id[k + 2], id[k + 1]]; g.setIndex(id); g.computeVertexNormals(); } return g;
}
const PAINTS = { orange: ['Красно-оранжевый', '#cf1a08'], cherry: ['Вишнёвый', '#8e1420'], blue: ['Синий', '#1c4f8f'], green: ['Зелёный', '#2c5a35'], ivory: ['Слоновая кость', '#dccfa8'] };

function buildMoto(scene, ren) {
  // отражения: небо, горизонт, трава и солнце рисуются кодом и размываются под шероховатость
  const sky = canvasTex(1024, 512, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); [[0, '#3f78bd'], [.3, '#86b3dd'], [.47, '#e6f1f6'], [.5, '#ffffff'], [.515, '#565a48'], [.62, '#6d6d62'], [.8, '#56554f'], [1, '#2b2a28']].forEach(a => q.addColorStop(...a)); g.fillStyle = q; g.fillRect(0, 0, w, h); const R = rng(5); g.fillStyle = '#3e4c2c'; for (let k = 0; k < 90; k++) g.fillRect(R() * w, h * .5 - R() * R() * 34, 8 + R() * 22, 40); g.fillStyle = 'rgba(255,255,255,.55)'; for (let k = 0; k < 26; k++) { g.beginPath(); g.ellipse(R() * w, h * (.12 + R() * .28), 30 + R() * 70, 6 + R() * 12, 0, 0, 7); g.fill(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(270, 110, 30, 0, 7); g.fill(); }, false);
  const pm = new THREE.PMREMGenerator(ren), env = pm.fromEquirectangular(sky).texture; pm.dispose();
  const st = (c, rough, metal, o) => new THREE.MeshStandardMaterial(Object.assign({ color: lin(c), roughness: rough, metalness: metal, envMap: env, vertexColors: true }, o));
  const grain = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); speckle(g, w, h, 5000, ['#6a6a6a', '#979797', '#757575'], .6, 1.8, 3); }); grain.repeat.set(5, 4);
  const lens = canvasTex(256, 256, (g, w) => { const q = g.createRadialGradient(128, 128, 6, 128, 128, 128); [[0, '#ffffff'], [.13, '#fdf6df'], [.2, '#7d8589'], [.45, '#cfd6d9'], [.75, '#f3f6f7'], [.93, '#aab2b6'], [1, '#6f777b']].forEach(a => q.addColorStop(...a)); g.fillStyle = q; g.fillRect(0, 0, w, w); for (let x = 0; x < w; x += 11) { g.fillStyle = 'rgba(255,255,255,.38)'; g.fillRect(x, 0, 4, w); g.fillStyle = 'rgba(40,52,60,.25)'; g.fillRect(x + 6, 0, 3, w); } g.strokeStyle = 'rgba(40,52,60,.35)'; g.lineWidth = 3; for (const y of [70, 128, 186]) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }, false);
  const M = {
    paint: st('#cf1a08', .16, 0, { envMapIntensity: .62 }), chrome: st('#e6e9ea', .07, 1), steel: st('#d2d5d5', .27, 1), alu: st('#ffffff', .42, .85), black: st('#ffffff', .27, .1), matte: st('#ffffff', .6, 0, { envMapIntensity: .7 }), rubber: st('#ffffff', .88, 0, { envMapIntensity: .5 }), vinyl: st('#ffffff', .58, 0, { bumpMap: grain, bumpScale: .0012 }), mirror: st('#dfe9ee', .03, 1),
    lampF: st('#ffffff', .08, .1, { map: lens, emissiveMap: lens, emissive: lin('#ffe9b0'), emissiveIntensity: .12 }), lampR: st('#b3121a', .2, 0, { emissive: lin('#ff1a1a'), emissiveIntensity: .1 }),
    lampAL: st('#f07a0c', .2, 0, { emissive: lin('#ff8a00'), emissiveIntensity: 0 }), lampAR: st('#f07a0c', .2, 0, { emissive: lin('#ff8a00'), emissiveIntensity: 0 }),
    glass: st('#cfe3ea', .05, 0, { transparent: true, opacity: .34, side: THREE.DoubleSide, depthWrite: false })
  };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); root.rotation.order = 'YXZ'; scene.add(root);
  // ---- эмблема на баке и таблички: названия поставлены по просьбе автора игры ----
  const tags = ['ИЖ', 'ЮПИТЕР - 5'].map((txt, k) => canvasTex(512, k ? 80 : 190, (g, w, h) => { g.fillStyle = '#101112'; g.fillRect(0, 0, w, h); g.strokeStyle = '#cfd4d6'; g.lineWidth = k ? 4 : 7; g.strokeRect(6, 6, w - 12, h - 12); g.font = `italic 900 ${k ? 56 : 138}px Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (k) { g.fillStyle = '#d9dddf'; g.fillText(txt, w / 2, h / 2 + 4, w - 60); } else { g.lineWidth = 22; g.strokeStyle = '#e8ebec'; g.save(); g.translate(w / 2 - 6, h / 2 + 7); g.scale(1.75, 1); g.strokeText(txt, 0, 0); g.fillStyle = '#101112'; g.fillText(txt, 0, 0); g.restore(); } }, false));
  const tagM = tags.map(map => new THREE.MeshStandardMaterial({ map, roughness: .35, metalness: .2, envMap: env })); tagM.forEach((m, k) => M['tag' + k] = m); for (const k in M) M[k].userData.env = M[k].envMapIntensity;
  // ---- помощники формы ----
  const V = p => new THREE.Vector3(...p), curve = (b, m, pts, r, c = '#fff', n = 30, seg = 10) => b.add(m, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V)), n, r, seg), null, c);
  const soft = (sec, k = 4) => { const o = []; for (let i = 0; i < sec.length - 1; i++) { const a = sec[Math.max(0, i - 1)], b = sec[i], c = sec[i + 1], d = sec[Math.min(sec.length - 1, i + 2)]; for (let j = 0; j < k; j++) { const t = j / k; o.push(b.map((_, q) => q ? .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t) : lerp(b[0], c[0], t))); } } o.push(sec[sec.length - 1]); return o; };
  const slab = (hw, hd, h, n = 5) => { const g = new THREE.CylinderGeometry(1, 1, h, 28), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), z = p.getZ(k), l = Math.hypot(x, z); if (l < .01) continue; const f = 1 / Math.pow(Math.pow(Math.abs(x / l), n) + Math.pow(Math.abs(z / l), n), 1 / n); p.setX(k, x / l * f * hw); p.setZ(k, z / l * f * hd); } return g; }; // плоская пластина со скруглёнными углами
  const panel = (b, m, s, pts, x, th, r, c = '#fff', bev = .008) => { // штампованная крышка: контур [z, y] со скруглёнными углами и фаской
    const P = pts.map(q => new THREE.Vector2(-s * q[0], q[1])), sh = new THREE.Shape(), N = P.length; for (let k = 0; k < N; k++) { const a = P[(k + N - 1) % N], q = P[k], d = P[(k + 1) % N], u = a.clone().sub(q).setLength(r).add(q), v = d.clone().sub(q).setLength(r).add(q); k ? sh.lineTo(u.x, u.y) : sh.moveTo(u.x, u.y); sh.quadraticCurveTo(q.x, q.y, v.x, v.y); }
    b.add(m, new THREE.ExtrudeGeometry(sh, { depth: th, bevelThickness: bev, bevelSize: bev, bevelSegments: 5, curveSegments: 8 }), new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -s), new THREE.Vector3(0, 1, 0), new THREE.Vector3(s, 0, 0)).setPosition(s * x, 0, 0), c); };
  const grid = (rows, cols, f, flip) => { const p = [], u = [], id = []; for (let i = 0; i <= rows; i++) for (let k = 0; k <= cols; k++) { const q = f(i / rows, k / cols); p.push(q[0], q[1], q[2]); u.push(q[3] || 0, q[4] || 0); } for (let i = 0; i < rows; i++) for (let k = 0; k < cols; k++) { const a = i * (cols + 1) + k, b = a + cols + 1; flip ? id.push(a, a + 1, b, a + 1, b + 1, b) : id.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(id); g.computeVertexNormals(); return g; };
  const lathe = (b, m, pts, c, seg = 44, x = 0) => b.add(m, new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(q[1], q[0])), seg), mat4(x, 0, 0, 0, 0, -Math.PI / 2), c); // профиль [вдоль оси, радиус], ось колеса X

  // ---- колесо: шина с шашками, алюминиевый обод, барабан с рёбрами, спицы ----
  const wheel = (parent, w = 1) => {
    const g = new THREE.Group(), B = new Batch();
    lathe(B, 'rubber', [[-.036, .226], [-.05, .24], [-.058, .265], [-.054, .29], [-.04, .307], [-.02, .3145], [0, .316], [.02, .3145], [.04, .307], [.054, .29], [.058, .265], [.05, .24], [.036, .226]], '#1b1b1c', 56); for (const s of [-1, 1]) B.add('rubber', new THREE.TorusGeometry(.262, .0022, 4, 50), mat4(s * .0575, 0, 0, 0, Math.PI / 2), '#252526');
    const nb = 46; for (let k = 0; k < nb; k++) for (const [x, off, rz, bw, bl] of [[-.013, 0, 0, .021, .027], [.013, .5, 0, .021, .027], [-.0385, .5, .5, .021, .024], [.0385, 0, -.5, .021, .024]]) { const a = (k + off) / nb * 6.2832, r = Math.abs(x) > .02 ? .3075 : .317, q = new THREE.BoxGeometry(bw, .014, bl); q.applyMatrix4(mat4(x, 0, 0, 0, 0, rz)); q.applyMatrix4(mat4(0, r, 0)); B.add('rubber', q, mat4(0, 0, 0, a), '#161617'); }
    lathe(B, 'alu', [[-.036, .224], [-.041, .235], [-.037, .238], [-.032, .226], [-.026, .213], [-.012, .205], [.012, .205], [.026, .213], [.032, .226], [.037, .238], [.041, .235], [.036, .224], [.028, .218], [.012, .212], [-.012, .212], [-.028, .218], [-.036, .224]], '#d6dadb', 60);
    lathe(B, 'alu', [[-.062, .016], [-.062, .05], [-.056, .088], [-.046, .1], [-.042, .108], [-.036, .108], [-.034, .1], [-.026, .1], [-.024, .108], [-.018, .108], [-.016, .1], [-.008, .1], [-.006, .106], [0, .106], [.004, .092], [.036, .07], [.05, .062], [.054, .078], [.06, .076], [.064, .04], [.064, .016]].map(q => [-q[0], q[1]]).reverse(), '#a7abaa', 40);
    for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283; B.add('alu', new THREE.BoxGeometry(.006, .05, .008), new THREE.Matrix4().multiplyMatrices(mat4(.06, 0, 0, a), mat4(0, .062, 0)), '#8f9493'); }
    B.cyl('steel', 0, 0, 0, .011, .011, .2, '#c9cdce', 10, 0, Math.PI / 2); for (const s of [-1, 1]) B.cyl('steel', s * .085, 0, 0, .018, .018, .014, '#d6dadb', 6, 0, Math.PI / 2);
    for (let k = 0; k < 36; k++) { const a = k / 36 * 6.283, b = a + (k % 2 ? .62 : -.62), s = k % 4 < 2 ? 1 : -1, r0 = s > 0 ? .104 : .072; B.tube('steel', [s * .034, Math.sin(a) * r0, Math.cos(a) * r0], [s * .006, Math.sin(b) * .208, Math.cos(b) * .208], .0019, '#e3e6e7', 5); B.tube('steel', [s * .006, Math.sin(b) * .196, Math.cos(b) * .196], [s * .006, Math.sin(b) * .21, Math.cos(b) * .21], .0036, '#c9cdce', 5); }
    B.tube('black', [0, 0.2, .03], [0, .17, .024], .004, '#111', 6); B.build(M, g); parent.add(g); return g;
  };

  // ---- рама ----
  const B = new Batch(), t = (a, b, r = .016, c = '#121314', m = 'black') => B.tube(m, a, b, r, c, 12), bolt = (b, x, y, z, r = .007, c = '#d5d9da') => b.cyl('steel', x, y, z, r, r, .008, c, 6, 0, Math.PI / 2);
  for (const s of [-1, 1]) {
    curve(B, 'black', [[s * .025, .88, -.39], [s * .06, .68, -.33], [s * .11, .4, -.27], [s * .135, .275, -.2], [s * .14, .26, .0], [s * .14, .27, .3]], .016, '#121314'); curve(B, 'black', [[s * .14, .27, .3], [s * .142, .4, .36], [s * .14, .7, .42], [s * .135, .78, .46]], .014, '#121314'); curve(B, 'black', [[s * .03, .85, -.37], [s * .08, .79, -.1], [s * .115, .765, .16], [s * .135, .785, .5], [s * .135, .8, .84]], .014, '#121314');
    t([s * .125, .33, .24], [s * .125, .32, .72], .02); B.box('black', s * .125, .32, .71, .02, .06, .07, '#121314'); t([s * .06, .62, -.31], [s * .1, .77, -.06], .011);
    // амортизатор с открытой пружиной
    const a = [s * .17, .365, .69], b = [s * .165, .755, .575], A = V(a), D = V(b).sub(A), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.clone().normalize()), L = D.length(), hp = []; for (let k = 0; k <= 108; k++) { const f = k / 108, w = f * 11 * 6.283; hp.push(new THREE.Vector3(Math.cos(w) * .0265, .075 + f * (L - .12), Math.sin(w) * .0265).applyQuaternion(q).add(A)); }
    B.add('steel', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hp), 230, .0042, 6), null, '#e9ecec'); t(a, b, .009, '#dfe3e4', 'chrome'); const at = f => A.clone().addScaledVector(D, f).toArray(); t(at(0), at(.18), .023); t(at(.9), at(1), .027); bolt(B, s * .195, .365, .69, .013); bolt(B, s * .192, .75, .577, .012);
  }
  B.cyl('black', 0, .91, -.4, .034, .034, .17, '#121314', 18, .477); B.box('black', 0, .7, -.3, .012, .16, .05, '#121314', 0, 0, .3);

  // ---- двигатель: картер, цилиндры, крышки ----
  B.add('alu', loft(soft([[-.21, .37, .07, .07], [-.18, .37, .135, .1], [-.02, .385, .145, .115], [.14, .4, .14, .11], [.27, .4, .11, .08], [.31, .4, .05, .05]], 3), 30, 3.4), null, '#8d9191');
  for (const s of [-1, 1]) {
    const egg = (zc, yc, zf, zr, h, x0, dx, c, m = 'alu') => B.add(m, grid(12, 48, (i, k) => { const a = k * 6.2832, C = Math.cos(a), S = Math.sin(a), f = C < 0 ? zf : zr, ta = C > 0 ? 1 - .34 * C * C : 1, e = Math.sin(i * Math.PI / 2); return [s * (x0 + dx * Math.pow(1 - Math.pow(e, 3.2), .55)), yc + S * h * ta * e, zc + C * f * e]; }, s > 0), null, c);
    egg(-.03, .372, .135, .3, .108, .12, .062, '#b9bdbd'); // гладкая каплевидная крышка
    lathe(B, 'chrome', s > 0 ? [[.0, .066], [.012, .064], [.017, .058], [.0185, .048], [.02, .03], [.021, 0]] : [[-.021, 0], [-.02, .03], [-.0185, .048], [-.017, .058], [-.012, .064], [0, .066]], '#f2f4f5', 44); const last = B.b.chrome.p, cnt = 6 * 45 * 3; for (let k = last.length - cnt; k < last.length; k += 3) { last[k] += s * .176; last[k + 1] += .378; last[k + 2] -= .055; } B.add('black', new THREE.TorusGeometry(.068, .003, 6, 44), mat4(s * .178, .378, -.055, 0, Math.PI / 2), '#191a1a');
    for (const [y, z] of [[.465, -.08], [.462, .05], [.43, .16], [.29, -.12], [.285, .05], [.318, .17]]) bolt(B, s * .155, y, z, .0065);
    // цилиндр: система координат наклонена вперёд
    B.base = mat4(s * .088, .455, -.09, -.2); B.add('alu', slab(.066, .078, .05), mat4(0, .025, 0), '#8f9494'); B.cyl('black', 0, .15, 0, .054, .054, .22, '#0f1011', 24);
    for (let k = 0; k < 9; k++) B.add('matte', slab(.081, .1, .0055), mat4(0, .06 + k * .0195, 0), '#1c1d1f'); B.add('black', slab(.07, .085, .03, 4), mat4(0, .248, 0), '#161718');
    for (let k = 0; k < 7; k++) B.box('matte', -.066 + k * .022, .272, 0, .0045, .045, .185 - Math.abs(k - 3) * .009, '#1e2021'); for (const [x, z] of [[-.05, -.06], [.05, -.06], [-.05, .06], [.05, .06]]) B.cyl('steel', x, .275, z, .007, .007, .035, '#d0d4d5', 6);
    B.cyl('rubber', 0, .312, .02, .011, .013, .05, '#0d0d0d', 12, .5); B.cyl('steel', 0, .1, -.1, .031, .031, .03, '#c5c9ca', 20, Math.PI / 2); B.cyl('alu', 0, .125, .11, .024, .026, .06, '#9ea2a2', 16, Math.PI / 2 - .2); B.base = new THREE.Matrix4();
    curve(B, 'rubber', [[s * .088, .775, -.12], [s * .075, .79, -.05], [s * .05, .77, .04]], .005, '#0c0c0c', 14, 6);
    // выпуск: труба петлёй вперёд, хомут, длинный глушитель
    curve(B, 'chrome', [[s * .088, .56, -.2], [s * .092, .562, -.285], [s * .115, .51, -.35], [s * .155, .38, -.375], [s * .19, .275, -.33], [s * .21, .232, -.22], [s * .213, .228, -.08], [s * .213, .235, .06]], .0215, '#fff', 56, 16);
    B.add('chrome', loft(soft([[.02, .234, .0245, .0245, s * .213], [.05, .236, .026, .026, s * .213], [.1, .24, .041, .041, s * .215], [.17, .246, .05, .05, s * .217], [.5, .275, .053, .053, s * .223], [.94, .309, .053, .053, s * .231], [.985, .3125, .0515, .0515, s * .232]], 3), 28, 2)); B.cyl('black', s * .2325, .313, .9855, .046, .046, .006, '#050505', 24, Math.PI / 2 - .08); B.add('chrome', new THREE.TorusGeometry(.0495, .004, 8, 32), mat4(s * .2325, .313, .987, -.08));
    for (const z of [.025, .055]) B.add('steel', new THREE.TorusGeometry(.027, .0032, 6, 24), mat4(s * .213, .2345, z)); bolt(B, s * .243, .236, .04, .006); B.box('black', s * .19, .33, .67, .02, .05, .03, '#121314');
    // дуга безопасности
    curve(B, 'black', [[s * .05, .655, -.33], [s * .15, .655, -.29], [s * .235, .625, -.22], [s * .262, .55, -.185], [s * .262, .4, -.165], [s * .235, .315, -.155], [s * .13, .275, -.15]], .0135, '#0e0f10', 44, 12);
    // чёрный кожух фильтра за цилиндрами, крышка с замком и табличкой
    panel(B, 'black', s, [[.03, .5], [.3, .5], [.2, .745], [.075, .755]], .085, .045, .03, '#111214'); B.box('black', s * .142, .6, .15, .006, .005, .18, '#26282a', 0, 0, .05);
    panel(B, 'paint', s, [[.175, .752], [.52, .79], [.485, .545], [.27, .525]], .128, .026, .03, '#fff', .011); { const g = new THREE.PlaneGeometry(.21, .034); B.add('tag1', g, new THREE.Matrix4().multiplyMatrices(mat4(s * .1665, .672, .355, 0, s * Math.PI / 2, 0), mat4(0, 0, 0, 0, 0, s * .06))); } B.cyl('chrome', s * .167, .75, .37, .012, .012, .008, '#fff', 18, 0, Math.PI / 2); B.cyl('black', s * .172, .75, .37, .004, .004, .003, '#111', 8, 0, Math.PI / 2);
    // подножки
    t([s * .13, .3, .17], [s * .2, .3, .17], .011); B.cyl('rubber', s * .245, .3, .17, .019, .017, .1, '#111', 14, 0, Math.PI / 2); for (let k = 0; k < 5; k++) B.add('rubber', new THREE.TorusGeometry(.0185, .0022, 4, 16), mat4(s * (.21 + k * .017), .3, .17, 0, Math.PI / 2), '#1a1a1a'); t([s * .14, .35, .5], [s * .19, .37, .5], .009); B.cyl('rubber', s * .23, .37, .5, .016, .015, .085, '#111', 12, 0, Math.PI / 2);
    B.cyl('black', s * .17, .83, .9, .008, .008, .11, '#111', 10, 0, Math.PI / 2);
  }
  curve(B, 'steel', [[.19, .33, .2], [.2, .3, .08], [.215, .285, -.02], [.245, .295, -.06]], .008, '#cfd3d4', 20, 8); B.box('rubber', .25, .3, -.065, .05, .012, .04, '#111'); t([.19, .33, .2], [.15, .33, .68], .005, '#cfd3d4', 'steel'); // педаль тормоза
  curve(B, 'chrome', [[-.185, .39, .13], [-.215, .44, .16], [-.225, .53, .2], [-.23, .56, .22]], .009, '#fff', 20, 10); B.cyl('rubber', -.265, .565, .22, .014, .014, .075, '#111', 12, 0, Math.PI / 2); // кикстартер
  curve(B, 'steel', [[-.185, .34, .08], [-.205, .33, -.03], [-.21, .335, -.1]], .007, '#cfd3d4', 16, 8); B.cyl('rubber', -.225, .336, -.1, .011, .011, .05, '#111', 10, 0, Math.PI / 2);
  for (const s of [-1, 1]) { B.cyl('alu', s * .055, .655, .06, .026, .026, .07, '#a9adad', 18); B.cyl('alu', s * .055, .605, .06, .021, .025, .04, '#959999', 18); B.cyl('rubber', s * .055, .655, .1, .025, .025, .07, '#111', 14, Math.PI / 2); curve(B, 'rubber', [[s * .055, .69, .06], [s * .05, .75, .0], [s * .03, .8, -.2], [s * .02, .87, -.36]], .0035, '#0b0b0b', 20, 6); }

  // ---- бак: форма по сечениям, накладки и эмблема лежат точно по поверхности ----
  const tank = soft([[-.345, .9, .05, .055], [-.336, .901, .088, .085], [-.3, .903, .12, .103], [-.2, .904, .145, .115], [-.07, .895, .153, .117], [.07, .876, .146, .104], [.165, .858, .124, .083], [.208, .848, .098, .064], [.216, .847, .06, .045]], 5), tn = 3.3; B.add('paint', loft(tank, 56, tn));
  const skinX = (z, y) => { let i = 0; while (i < tank.length - 2 && tank[i + 1][0] < z) i++; const a = tank[i], b = tank[i + 1], f = clamp((z - a[0]) / (b[0] - a[0])), cy = lerp(a[1], b[1], f), hw = lerp(a[2], b[2], f), hh = lerp(a[3], b[3], f); return hw * Math.pow(Math.max(.001, 1 - Math.pow(Math.min(1, Math.abs((y - cy) / hh)), tn)), 1 / tn); };
  for (const s of [-1, 1]) {
    const Q = [[-.105, .985], [.15, .925], [.195, .8], [-.045, .79]], cz = .047, cy = .874, edge = k => { const f = k * 4, i = Math.min(3, f | 0), u = f - i, a = Q[i], b = Q[(i + 1) % 4], p = [lerp(a[0], b[0], u) - cz, lerp(a[1], b[1], u) - cy], c = 1 - .17 * Math.pow(Math.abs(u - .5) * 2, 5); return [p[0] * c, p[1] * c]; };
    B.add('rubber', grid(10, 72, (r, k) => { const e = edge(k % 1), z = cz + e[0] * r, y = cy + e[1] * r; return [s * (skinX(z, y) + (r > .99 ? -.002 : r > .85 ? .0045 : .006)), y, z]; }, s < 0), null, '#19191a');
    B.add('tag0', grid(6, 10, (v, u) => { const z = lerp(-.265, -.09, u), y = lerp(.85, .915, v) - (z + .18) * .1; return [s * (skinX(z, y) + .0035), y, z, s > 0 ? 1 - u : u, v]; }, s < 0));
  }
  B.add('paint', loft(soft([[-.33, .806, .07, .004], [-.2, .795, .143, .004], [.0, .785, .152, .004], [.16, .783, .125, .004], [.205, .786, .09, .004]], 4), 40, 6)); // отбортовка снизу
  B.cyl('black', 0, 1.026, -.13, .036, .034, .02, '#111213', 28); B.cyl('chrome', 0, 1.014, -.13, .04, .04, .008, '#fff', 28); for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; B.box('black', Math.cos(a) * .036, 1.026, -.13 + Math.sin(a) * .036, .005, .018, .005, '#1c1d1e', -a); }

  // ---- сиденье, ремень, хвост, заднее крыло ----
  const seat = soft([[.175, .845, .07, .035], [.195, .855, .118, .056], [.27, .858, .14, .064], [.44, .858, .147, .068], [.53, .87, .148, .079], [.6, .879, .148, .086], [.8, .88, .144, .085], [.89, .878, .13, .074], [.925, .876, .1, .055], [.932, .876, .06, .03]], 4);
  B.add('vinyl', loft(seat, 52, 3.4), null, '#1d1d1f'); B.add('rubber', loft(seat.filter(q => q[0] > .19 && q[0] < .925).map(q => [q[0], q[1] - q[3] * .62, q[2] + .0025, .003]), 40, 6), null, '#0c0c0c'); const bi = seat.findIndex(q => q[0] > .5), bz = seat[bi]; B.add('rubber', loft([[bz[0] - .011, bz[1] + .001, bz[2] + .003, bz[3] + .003], [bz[0] + .011, bz[1] + .003, bz[2] + .003, bz[3] + .004]], 52, 3.4), null, '#070707'); for (const s of [-1, 1]) B.box('chrome', s * .149, .8, bz[0], .008, .024, .02, '#fff');
  B.add('paint', loft(soft([[.86, .83, .09, .04], [.9, .832, .1, .052], [1.0, .838, .092, .05], [1.03, .84, .088, .046]], 3), 34, 5)); B.add('lampR', loft(soft([[1.028, .84, .084, .043], [1.06, .842, .082, .041], [1.068, .842, .07, .032]], 3), 34, 5)); B.box('black', 0, .775, .92, .16, .05, .2, '#121314');
  B.add('steel', fender(.372, .078, .2, 2.3), mat4(0, .32, .71)); B.add('rubber', fender(.372, .08, 2.26, 2.72), mat4(0, .32, .71), '#131314'); B.box('rubber', 0, .575, 1.075, .2, .13, .004, '#e9e9e3', 0, 0, -.2); B.box('black', 0, .575, 1.069, .21, .14, .004, '#111', 0, 0, -.2);
  const brick = (hw, hh, d) => { const r = .011, q = new THREE.Shape(); q.moveTo(-hw + r, -hh); q.lineTo(hw - r, -hh); q.quadraticCurveTo(hw, -hh, hw, -hh + r); q.lineTo(hw, hh - r); q.quadraticCurveTo(hw, hh, hw - r, hh); q.lineTo(-hw + r, hh); q.quadraticCurveTo(-hw, hh, -hw, hh - r); q.lineTo(-hw, -hh + r); q.quadraticCurveTo(-hw, -hh, -hw + r, -hh); return new THREE.ExtrudeGeometry(q, { depth: d, bevelThickness: .004, bevelSize: .004, bevelSegments: 3, curveSegments: 5 }); };
  const blink = (b, m, x, y, z, d) => { const lens = brick(.032, .022, .016), bx = brick(.034, .024, .018); b.add(m, lens, mat4(x, y, d > 0 ? z + .006 : z - .022)); b.add('black', bx, mat4(x, y, d > 0 ? z - .02 : z + .002), '#131314'); for (let k = -2; k < 3; k++) b.box(m, x + k * .012, y, d > 0 ? z + .027 : z - .027, .004, .04, .003, '#ffffff'); };
  blink(B, 'lampAL', -.235, .83, .915, 1); blink(B, 'lampAR', .235, .83, .915, 1);
  const stand = new THREE.Group(); { const S = new Batch(); for (const s of [-1, 1]) S.tube('black', [s * .1, 0, 0], [s * .17, -.29, .05], .013, '#111'); S.tube('black', [-.17, -.29, .05], [.17, -.29, .05], .013, '#111'); S.build(M, stand); } stand.position.set(0, .3, .3); body.add(stand);
  // цепь в кожухах и задняя звезда слева
  { B.cyl('steel', -.085, .32, .71, .088, .088, .006, '#777b7b', 36, 0, Math.PI / 2); for (const [y0, y1] of [[.43, .405], [.33, .235]]) for (let k = 0; k < 24; k++) { const f = k / 23; B.box(k % 2 ? 'steel' : 'black', -.09, lerp(y0, y1, f), lerp(.24, .7, f), k % 2 ? .012 : .008, .011, .017, k % 2 ? '#6e7272' : '#3a3c3c'); } B.box('black', -.095, .437, .47, .035, .012, .46, '#121314', 0, 0, .05); }
  B.build(M, body); const rear = wheel(body); rear.position.set(0, .32, .71); rear.rotation.order = 'YXZ';

  // ---- вилка, руль, фара, приборы ----
  const tilt = new THREE.Group(), fork = new THREE.Group(); tilt.position.set(0, .92, -.4); tilt.rotation.x = .477; tilt.add(fork); body.add(tilt); const F = new Batch();
  for (const s of [-1, 1]) {
    F.cyl('black', s * .1, -.12, 0, .025, .025, .42, '#0f1011', 20); F.cyl('steel', s * .1, .095, 0, .02, .02, .02, '#d8dcdd', 6); F.cyl('alu', s * .1, -.345, 0, .03, .031, .045, '#b9bdbd', 22); F.cyl('chrome', s * .1, -.52, 0, .0255, .0265, .33, '#fff', 22); F.cyl('alu', s * .1, -.68, 0, .024, .024, .05, '#a5a9a9', 6, 0, Math.PI / 2); bolt(F, s * .127, -.675, 0, .012);
    curve(F, 'black', [[s * .0, .1, .03], [s * .05, .102, .032], [s * .11, .165, .045], [s * .19, .195, .08], [s * .3, .188, .14], [s * .41, .16, .215]], .0115, '#0e0f10', 36, 12);
    F.tube('rubber', [s * .29, .19, .134], [s * .41, .16, .215], .0175, '#101010', 18); for (let k = 0; k < 9; k++) { const f = .08 + k * .1; F.add('rubber', new THREE.TorusGeometry(.0175, .0016, 4, 18), new THREE.Matrix4().compose(new THREE.Vector3(s * lerp(.29, .41, f), lerp(.19, .16, f), lerp(.134, .215, f)), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(s * .12, -.03, .081).normalize()), new THREE.Vector3(1, 1, 1)), '#191919'); }
    F.add('black', slab(.022, .026, .046, 4), mat4(s * .255, .195, .115, 0, 0, Math.PI / 2 - s * .15), '#151617'); curve(F, 'alu', [[s * .235, .195, .085], [s * .28, .198, .078], [s * .34, .185, .105], [s * .4, .165, .15]], .0055, '#d2d6d7', 20, 8); F.ball('alu', s * .402, .165, .152, .009, .009, .009, '#d2d6d7', 12);
    // зеркало: круглый чёрный корпус на тонкой ножке с изломом
    curve(F, 'steel', [[s * .235, .205, .09], [s * .25, .27, .075], [s * .285, .345, .055], [s * .315, .38, .03]], .0045, '#dfe3e4', 24, 8); F.add('black', new THREE.SphereGeometry(1, 28, 16), new THREE.Matrix4().makeScale(.056, .056, .021).setPosition(s * .325, .392, .042), '#101112'); F.add('black', new THREE.TorusGeometry(.0525, .0045, 8, 36), mat4(s * .325, .392, .055), '#101112'); F.add('mirror', new THREE.CircleGeometry(.0495, 32), mat4(s * .325, .392, .064));
    F.tube('chrome', [s * .02, -.105, -.075], [s * .17, -.105, -.085], .0075, '#fff', 10); blink(F, s < 0 ? 'lampAL' : 'lampAR', s * .2, -.105, -.1, -1);
    F.box('black', s * .1, .01, -.055, .01, .13, .08, '#121314'); F.cyl('steel', s * .112, .02, -.095, .012, .012, .012, '#d5d9da', 6, 0, Math.PI / 2);
    curve(F, 'black', [[s * .085, -.36, .0], [s * .08, -.33, .02], [s * .06, -.312, .0]], .01, '#121314', 12, 8);
    // приборы: чёрные стаканы
    F.cyl('black', s * .062, .118, -.03, .05, .063, .1, '#151617', 36, .55); F.add('black', new THREE.TorusGeometry(.061, .0045, 8, 40), mat4(s * .062, .1605, -.004, -1.02), '#101112'); F.cyl('black', s * .062, .072, -.058, .034, .05, .025, '#101112', 28, .55);
  }
  for (const y of [.07, -.12]) { F.add('black', slab(.135, .038, .03, 4), mat4(0, y, 0), '#121314'); F.cyl('steel', 0, y + .02, 0, .018, .018, .014, '#d5d9da', 6); }
  F.box('black', 0, .11, .03, .1, .03, .045, '#121314'); F.box('black', 0, .06, -.05, .13, .012, .08, '#121314');
  { const HB = new THREE.SphereGeometry(.105, 36, 20, 0, 6.2832, 0, 1.62); F.add('black', HB, mat4(0, .022, -.075, 1.27), '#0d0e0f'); F.add('black', new THREE.CylinderGeometry(.105, .105, .06, 40, 1, true), mat4(0, .0135, -.103, 1.27), '#0d0e0f'); F.add('chrome', new THREE.TorusGeometry(.102, .0095, 12, 48), mat4(0, .004, -.133, -.3)); 
    const L = new THREE.SphereGeometry(.13, 40, 10, 0, 6.2832, 0, .84), P = L.attributes.position, U = L.attributes.uv; for (let k = 0; k < P.count; k++) U.setXY(k, .5 + P.getX(k) / .194, .5 + P.getZ(k) / .194); F.add('lampF', L, new THREE.Matrix4().makeRotationX(1.27 - Math.PI).scale(new THREE.Vector3(1, .42, 1)).setPosition(0, .0148, -.0975)); }
  // тросы и проводка
  curve(F, 'rubber', [[.25, .19, .1], [.19, .16, -.03], [.12, .02, -.07], [.125, -.2, -.03], [.13, -.45, .04], [.075, -.6, .03]], .0036, '#0b0b0b', 50, 6); curve(F, 'rubber', [[-.25, .19, .1], [-.18, .17, -.05], [-.07, .05, -.06], [-.03, -.05, .06]], .0036, '#0b0b0b', 30, 6); curve(F, 'rubber', [[.26, .185, .11], [.16, .13, .01], [.06, .03, .03], [.03, -.03, .07]], .0036, '#0b0b0b', 30, 6); curve(F, 'rubber', [[-.06, .07, -.07], [-.12, -.05, -.05], [-.125, -.3, .05], [-.075, -.62, .03]], .0036, '#0b0b0b', 40, 6);
  F.add('steel', fender(.366, .068, .62, 3.0), mat4(0, -.675, 0, -.477)); F.add('rubber', fender(.366, .07, 2.95, 3.3), mat4(0, -.675, 0, -.477), '#131314'); for (const s of [-1, 1]) { curve(F, 'black', [[s * .1, -.4, .005], [s * .078, -.36, .01], [s * .066, -.325, .0]], .009, '#121314', 12, 8); }
  F.box('alu', .07, -.6, .04, .012, .02, .07, '#a5a9a9');
  const dc = document.createElement('canvas'); dc.width = 512; dc.height = 256; const dt = new THREE.CanvasTexture(dc); dt.encoding = THREE.sRGBEncoding; const dash = new THREE.Mesh(new THREE.PlaneGeometry(.24, .12), new THREE.MeshBasicMaterial({ map: dt, transparent: true })); dash.position.set(0, .165, .005); dash.rotation.x = -1.02; fork.add(dash);
  F.build(M, fork); const front = wheel(fork); front.position.set(0, -.675, 0);

  // коляска
  const side = new THREE.Group(); side.rotation.order = 'YXZ'; scene.add(side); { const S = new Batch(), X = .92;
    S.add('paint', loft([[-1.02, .5, .02, .03, X], [-.98, .5, .1, .09, X], [-.8, .5, .19, .17, X], [-.5, .5, .255, .235, X], [-.1, .5, .29, .265, X], [.35, .5, .29, .27, X], [.72, .5, .26, .24, X], [.86, .5, .18, .17, X], [.89, .5, .05, .05, X]], 30, 3));
    S.add('black', loft([[-.32, .765, .12, .012, X], [-.26, .77, .215, .016, X], [.3, .772, .225, .018, X], [.44, .765, .13, .012, X]], 24, 4), null, '#171514'); S.add('chrome', new THREE.TorusGeometry(1, .035, 6, 40), new THREE.Matrix4().makeRotationX(Math.PI / 2).premultiply(new THREE.Matrix4().makeScale(.225, .4, .385)).setPosition(X, .782, .06));
    S.add('black', loft([[.2, .84, .15, .05, X], [.27, .9, .19, .13, X], [.36, .9, .19, .13, X], [.42, .86, .12, .07, X]], 20, 3.4), null, '#33201b'); S.add('glass', loft([[-.42, .8, .2, .02, X], [-.36, .92, .215, .12, X], [-.345, .95, .2, .14, X]], 18, 3.2)); S.add('chrome', loft([[-.95, .5, .105, .012, X], [-.5, .5, .262, .014, X], [.35, .5, .297, .014, X], [.84, .5, .19, .012, X]], 24, 8));
    S.add('paint', fender(.375, .095, .25, 2.9), mat4(X + .42, .32, .32)); S.tube('black', [X, .3, .32], [X + .42, .32, .32], .02, '#111'); for (const z of [-.55, .5]) S.tube('black', [.3, .3, z], [X + .1, .3, z], .02, '#141516'); S.tube('black', [.3, .3, -.62], [.3, .3, .6], .022, '#141516'); 
    S.box('lampAR', X + .42, .68, -.02, .05, .05, .05, '#fff'); S.box('lampR', X + .42, .52, .72, .05, .06, .03, '#fff'); S.build(M, side); const w = wheel(side); w.position.set(X + .42, .32, .32); side.userData.wheel = w;
    const jk = new Batch(); for (const [x, z] of [[.34, -.5], [.34, .45], [X, -.6]]) jk.tube('black', [x, 0, z], [x, .3, z], .025, '#8d8f90'); const j = new THREE.Group(); jk.build(M, j); side.add(j); side.userData.jacks = j; }
  const locks = [[.12, .3, -.2], [.12, .32, .4], [.1, .74, -.28], [.12, .76, .42]].map(p => { const S = new Batch(), g = new THREE.Group(); S.tube('chrome', p, [.34, Math.max(.3, p[1] - .26), p[2]], .014, '#fff'); S.ball('alu', p[0], p[1], p[2], .03, .03, .03, '#c9b26a', 10); S.build(M, g); body.add(g); return g; });
  const parcel = new THREE.Group(); { const S = new Batch(); S.box('rubber', 0, 0, 0, .4, .26, .34, '#b98a54'); S.box('rubber', 0, 0, 0, .405, .265, .03, '#e9dfc6'); S.box('rubber', 0, 0, 0, .03, .265, .345, '#e9dfc6'); S.build(M, parcel); } scene.add(parcel);
  const nozzle = new THREE.Group(); { const S = new Batch(); S.box('black', 0, 0, 0, .05, .08, .17, '#c43d2c'); S.tube('chrome', [0, .01, -.08], [0, -.09, -.22], .012, '#fff'); S.build(M, nozzle); } scene.add(nozzle); nozzle.visible = false;
  const lamp = new THREE.SpotLight(lin('#ffedc4'), 0, 75, .5, .55, 1.3); lamp.position.set(0, .95, -.62); lamp.target.position.set(0, .1, -12); body.add(lamp, lamp.target);
  return { root, body, fork, rear, front, side, locks, stand, parcel, nozzle, lamp, M, dash: dc.getContext('2d'), dashTex: dt };
}

/* ---------- физика без графики: можно прогонять тестом ---------- */
class MotoSim {
  constructor(D) { this.D = D; Object.assign(this, { x: 0, z: 0, yaw: 0, v: 0, lean: 0, steer: 0, gear: 0, rpm: 0, on: false, temp: 0, fuel: 2.5, odo: 0, plugs: 1, chain: 1, tyres: 1, carb: 1, piston: 1, need: 0, oil: .1, spin: 0, dryT: 0, lock: 0, throttle: 0, acc: 0, sidecar: true, kicks: 0, slip: 0, clutch: 1 }); }
  get ratio() { return this.fuel > .02 ? this.oil / this.fuel : this.D.oil.norm; }
  get rich() { const o = this.D.oil; return clamp((this.ratio - o.rich) / (o.black - o.rich)); } // 0 норма, 1 дымит чёрным
  torque(r) { const D = this.D, T = D.peakTorque; if (r < 900) return T * .3; if (r < 4800) return T * (.42 + .58 * smooth(1000, 4800, r)); return T * (1 - .11 * clamp((r - 4800) / 1200)) * (1 - smooth(D.redline, D.redline + 420, r)); }
  get broken() { for (const k in this.D.dead) if (this[k] <= .03) return k; return null; }
  kick(rnd = Math.random) { // число попыток каждый раз случайное: зависит от тепла, износа и масла
    if (this.on) return 'on'; if (this.gear) return 'gear'; if (this.fuel <= 0) return 'fuel'; if (this.broken) { this.rpm = 550; return 'broken'; }
    if (!this.need) { const warm = this.temp > .25, bad = (this.plugs < .15) + (this.carb < .15) + (this.piston < .15) + this.rich + (this.ratio < this.D.oil.lean ? 1 : 0); this.need = (warm ? 1 + Math.floor(rnd() * 3) : 2 + Math.floor(rnd() * 5)) + Math.round(bad * (1 + rnd() * 2)); this.kicks = 0; }
    if (++this.kicks >= this.need) { this.on = true; this.need = this.kicks = 0; this.rpm = 2100; return 'ok'; }
    if (rnd() < .4) { this.rpm = 1300 + rnd() * 900; return 'cough'; } this.rpm = 600; return 'no';
  }
  shift(d) { const g = clamp(this.gear + d, 0, 4); if (g === this.gear) return false; this.gear = g; this.clutch = 0; return true; }
  step(dt, i, surf) { // i: throttle, brake, hand, steer(-1..1, влево плюс); surf: grip, drag
    const D = this.D, S = this.sidecar ? D.sidecar : D.solo, G = 9.81, R = D.wheelR, carb = Math.min(1, this.carb / .4), tyre = .78 + .22 * Math.min(1, this.tyres / .35); surf = Object.assign({}, surf, { grip: surf.grip * tyre });
    this.throttle += clamp(i.throttle - this.throttle, -6 * dt, 3.2 * dt); let th = this.on ? this.throttle : 0;
    if (i.auto && this.on) { if (i.throttle > .05 && this.gear === 0) this.shift(1); const wr = r => Math.abs(this.v) / R * D.gears[r] * 9.549; if (this.gear && this.clutch > .95) { if (this.gear < 4 && wr(this.gear) > 4300 + 1500 * this.throttle) this.shift(1); else if (this.gear > 1 && wr(this.gear) < 2050 + 900 * this.throttle && wr(this.gear - 1) < 5300) this.shift(-1); } }
    this.clutch = Math.min(1, this.clutch + dt * 3.6);
    const ratio = D.gears[this.gear], wheelRpm = (this.v + this.spin) / R * ratio * 9.549, rich = this.rich, lean = this.ratio < D.oil.lean; let F = 0;
    if (this.on) {
      const free = D.idleRpm + th * (D.redline - 400 - D.idleRpm);
      if (!this.gear || this.clutch < .35) this.rpm += (free - this.rpm) * Math.min(1, dt * (free > this.rpm ? 5.5 : 2.6));
      else { const launch = D.idleRpm + th * 1700, tgt = Math.max(wheelRpm, wheelRpm < launch && (th > .04 || this.v < 3) ? launch : 0); this.rpm += (tgt - this.rpm) * Math.min(1, dt * 13);
        const eng = this.torque(this.rpm) * th * (this.plugs < .15 ? .6 : 1) * (.7 + .3 * carb) * (1 - .25 * rich) * (lean ? .82 : 1) * (this.piston < .15 ? .8 : 1) - (th < .05 && wheelRpm > D.idleRpm ? 9 + this.rpm * .0022 : 0); F = this.chain <= 0 ? 0 : eng * ratio * .9 / R * this.clutch * (this.chain < .15 ? .85 : 1); if (th < .05 && this.gear === 1 && this.v < 1.2 && !i.brake && this.chain > 0) F += 60; }
      this.temp = Math.min(1, this.temp + dt / 70);
    } else { this.rpm = Math.max(0, this.rpm - 2600 * dt); this.temp = Math.max(0, this.temp - dt / 500); }
    const grip = surf.grip, maxF = S.mass * G * grip * S.drive * (this.spin > .5 ? .86 : 1); this.slip = Math.max(0, F / maxF - 1); // ведёт только заднее колесо: лишняя тяга уходит в пробуксовку
    if (F > maxF) { this.spin = Math.min(16, this.spin + Math.min(34, (F - maxF) / 26) * dt); F = maxF; } else this.spin = Math.max(0, this.spin - (this.gear && th > .1 ? 9 : 22) * dt); F = Math.max(F, -maxF); this.lock = i.hand && Math.abs(this.v) > 1.5 ? 1 : (i.brake || 0) > .85 && this.v > 4 && (grip < .8 || this.acc < -7.4 * grip) ? .7 : 0;
    const sg = Math.sign(this.v), res = (.5 * 1.2 * S.cda * this.v * this.v + S.mass * G * (.014 + surf.drag)) * sg + S.mass * G * (surf.slope || 0);
    let a = (F - res) / S.mass; const br = Math.min(8.2 * grip, (i.brake || 0) * 7.6 + (i.hand ? 3.5 : 0)); const v0 = this.v;
    if (Math.abs(this.v) < .25 && Math.abs(F) < S.mass * G * .02 && Math.abs(surf.slope || 0) < .09) this.v = 0; else { this.v += a * dt; this.v -= Math.sign(this.v) * Math.min(Math.abs(this.v), br * dt); }
    if (i.back && v0 < .5) this.v = Math.max(-1.25, v0 - 2.2 * dt); else if (this.v < 0) this.v = Math.min(0, this.v + 3 * dt); // откат ногами
    this.v = Math.max(this.v, -1.5); this.acc += ((this.v - v0) / Math.max(dt, 1e-4) - this.acc) * Math.min(1, dt * 8);
    // поворот: руль задаёт кривизну, на скорости её ограничивает сцепление
    this.steer += (i.steer - this.steer) * Math.min(1, dt * 7); const lat = S.lat * grip, kMax = Math.min(Math.tan(.62) / D.wheelbase, lat / Math.max(1, this.v * this.v)), k = this.steer * kMax;
    let w = this.v * k; if (this.sidecar && Math.abs(this.v) > .5) w -= clamp(this.acc, -8, 5) * .016; // коляска справа: газ тянет вправо, тормоз влево
    if (this.spin > 1) w += Math.sin(this.odo * 900 + this.spin) * Math.min(.22, this.spin * .025); this.curv = k; this.yaw += w * dt; this.lean += ((this.sidecar ? -.035 * clamp(this.v * w / 5, -1, 1) : Math.atan(this.v * w / G)) - this.lean) * Math.min(1, dt * 5);
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw); this.x += fx * this.v * dt; this.z += fz * this.v * dt;
    const km = Math.abs(this.v) * dt / 1000; this.odo += km; this.tyres = Math.max(0, this.tyres - (km + (this.spin + this.lock * Math.abs(this.v)) * dt / 1000 * 2) / D.wear.tyres); if (this.chain > 0 && (this.chain -= km / D.wear.chain) <= 0) { this.chain = 0; return 'chain'; } if (this.on) { const f0 = this.fuel, ra = this.ratio; this.fuel -= (km * D.litresPer100 / 100) * (.45 + .75 * th) * (this.sidecar ? 1.2 : 1) * (1.4 - .4 * carb) + dt * .00025; this.oil = Math.max(0, this.oil - (f0 - this.fuel) * ra); this.plugs = Math.max(0, this.plugs - km / D.wear.plugs * (1 + 5 * rich)); this.dryT = lean && th > .6 ? this.dryT + dt : Math.max(0, this.dryT - dt * 2); if (this.dryT > 25) { this.dryT = 0; this.piston = 0; this.on = false; return 'seize'; } this.piston = Math.max(0, this.piston - km / D.wear.piston * (lean ? 6 : 1)); if (this.broken) { this.on = false; return 'dead'; } this.carb = Math.max(0, this.carb - km / D.wear.carb); if (this.fuel <= 0) { this.fuel = 0; this.on = false; return 'dry'; } }
  }
}
if (typeof module !== 'undefined') module.exports = { MotoSim };
