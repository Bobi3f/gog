// Мотоцикл Ю-5М: модель из кода, отъёмная коляска, физика. Нос смотрит в -Z.
function loft(sec, seg = 20, n = 2.4) { // обтекаемая форма по сечениям [z, центрY, полуширина, полувысота, центрX]
  const p = [], id = [], u = [], e = 2 / n, pw = v => Math.sign(v) * Math.pow(Math.abs(v), e);
  sec.forEach((s, i) => { for (let k = 0; k <= seg; k++) { const a = k / seg * Math.PI * 2; p.push((s[4] || 0) + s[2] * pw(Math.cos(a)), s[1] + s[3] * pw(Math.sin(a)), s[0]); u.push(k / seg, i / (sec.length - 1)); } });
  for (let i = 0; i < sec.length - 1; i++) for (let k = 0; k < seg; k++) { const a = i * (seg + 1) + k, b = a + seg + 1; id.push(a, b, a + 1, a + 1, b, b + 1); }
  for (const [i, f] of [[0, 1], [sec.length - 1, 0]]) { const c = p.length / 3, s = sec[i]; p.push(s[4] || 0, s[1], s[0]); u.push(.5, .5); for (let k = 0; k < seg; k++) { const a = i * (seg + 1) + k; f ? id.push(c, a, a + 1) : id.push(c, a + 1, a); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(id); g.computeVertexNormals();
  let vol = 0; const P = g.attributes.position, A = new THREE.Vector3(), B = A.clone(), C = A.clone(); // нормали должны смотреть наружу
  for (let k = 0; k < id.length; k += 3) { A.fromBufferAttribute(P, id[k]); B.fromBufferAttribute(P, id[k + 1]); C.fromBufferAttribute(P, id[k + 2]); vol += A.dot(B.cross(C)); }
  if (vol < 0) { for (let k = 0; k < id.length; k += 3) [id[k + 1], id[k + 2]] = [id[k + 2], id[k + 1]]; g.setIndex(id); g.computeVertexNormals(); }
  return g;
}
function fender(R, w, a0, a1, th = .012) { // крыло: дуга над колесом с загнутыми краями
  const p = [], id = [], N = 18, prof = [[-w, -.05], [-w * .92, -.012], [-w * .55, .01], [0, .018], [w * .55, .01], [w * .92, -.012], [w, -.05]], m = prof.length;
  for (const s of [0, 1]) for (let i = 0; i <= N; i++) { const a = lerp(a0, a1, i / N); for (const q of prof) { const r = R + q[1] - s * th; p.push(q[0], Math.sin(a) * r, -Math.cos(a) * r); } }
  const L = (N + 1) * m; for (let i = 0; i < N; i++) for (let k = 0; k < m - 1; k++) { const a = i * m + k, b = a + m; id.push(a, b, a + 1, a + 1, b, b + 1); const c = a + L, d = b + L; id.push(c, c + 1, d, c + 1, d + 1, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); g.computeVertexNormals();
  const v = new THREE.Vector3().fromBufferAttribute(g.attributes.position, (N / 2 | 0) * m + 3), nn = new THREE.Vector3().fromBufferAttribute(g.attributes.normal, (N / 2 | 0) * m + 3);
  if (v.dot(nn) < 0) { for (let k = 0; k < id.length; k += 3) [id[k + 1], id[k + 2]] = [id[k + 2], id[k + 1]]; g.setIndex(id); g.computeVertexNormals(); } return g;
}
const PAINTS = { orange: ['Красно-оранжевый', '#dc2c10'], cherry: ['Вишнёвый', '#8e1420'], blue: ['Синий', '#1c4f8f'], green: ['Зелёный', '#2c5a35'], ivory: ['Слоновая кость', '#dccfa8'] };

function buildMoto(scene) {
  const env = canvasTex(256, 128, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); [[0, '#5f97d4'], [.42, '#eef6fa'], [.5, '#ffffff'], [.53, '#4c4a3c'], [.7, '#6d6a55'], [1, '#26241f']].forEach(a => q.addColorStop(...a)); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(50,70,40,.8)'; for (let k = 0; k < 40; k++) g.fillRect(k * 6.4, h * .5 - (k * 7 % 11), 7, 14); g.fillStyle = '#fff'; g.beginPath(); g.arc(70, 24, 9, 0, 7); g.fill(); }, false); env.mapping = THREE.EquirectangularReflectionMapping;
  const ph = (c, o) => new THREE.MeshPhongMaterial(Object.assign({ color: lin(c), vertexColors: true }, o));
  const M = {
    paint: ph('#dc2c10', { envMap: env, reflectivity: .17, shininess: 110, specular: lin('#cccccc') }), chrome: ph('#c9ced1', { envMap: env, reflectivity: .82, shininess: 160 }),
    alu: ph('#ffffff', { envMap: env, reflectivity: .16, shininess: 40, specular: lin('#888888') }), black: ph('#ffffff', { shininess: 26, specular: lin('#444444') }), rubber: new THREE.MeshLambertMaterial({ vertexColors: true }),
    lampF: ph('#fff6da', { emissive: lin('#ffe9b0'), emissiveIntensity: .12, shininess: 120 }), lampR: ph('#b3121a', { emissive: lin('#ff1a1a'), emissiveIntensity: .1 }),
    lampAL: ph('#f08a12', { emissive: lin('#ff8a00'), emissiveIntensity: 0 }), lampAR: ph('#f08a12', { emissive: lin('#ff8a00'), emissiveIntensity: 0 }),
    glass: new THREE.MeshPhongMaterial({ color: lin('#cfe3ea'), envMap: env, reflectivity: .3, transparent: true, opacity: .34, shininess: 160, side: THREE.DoubleSide, depthWrite: false, vertexColors: true })
  };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); root.rotation.order = 'YXZ'; scene.add(root);
  const wheel = (parent, w = .055) => {
    const g = new THREE.Group(), B = new Batch(), T = mat4(0, 0, 0, 0, Math.PI / 2);
    B.add('rubber', new THREE.TorusGeometry(.268, w, 10, 34), T, '#1d1c1c'); for (let k = 0; k < 40; k++) { const a = k / 40 * 6.283; B.box('rubber', 0, Math.sin(a) * .318, Math.cos(a) * .318, .075, .014, .024, '#161515', 0, 0, -a, 0); }
    B.add('chrome', new THREE.TorusGeometry(.222, .016, 6, 34), T); B.add('chrome', new THREE.CylinderGeometry(.222, .222, .05, 34, 1, true), mat4(0, 0, 0, 0, 0, Math.PI / 2));
    B.cyl('alu', 0, 0, 0, .105, .105, .1, '#b4b7b6', 26, 0, Math.PI / 2); for (const s of [-1, 1]) { B.cyl('alu', s * .055, 0, 0, s > 0 ? .07 : .098, s > 0 ? .098 : .07, .02, '#9da1a0', 26, 0, Math.PI / 2); B.cyl('chrome', s * .07, 0, 0, .02, .02, .02, '#fff', 12, 0, Math.PI / 2); }
    for (let k = 0; k < 36; k++) { const a = k / 36 * 6.283, b = a + (k % 2 ? .55 : -.55), s = k % 4 < 2 ? .045 : -.045; B.tube('chrome', [s, Math.sin(a) * .08, Math.cos(a) * .08], [0, Math.sin(b) * .222, Math.cos(b) * .222], .0022, '#fff', 4); }
    B.build(M, g); parent.add(g); return g;
  };
  // таблички вымышленной марки: чужих названий и эмблем нет
  const tags = ['Ю-5М', 'СТЕПЬ'].map((txt, k) => canvasTex(256, k ? 48 : 96, (g, w, h) => { g.fillStyle = '#141516'; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#e4e7e8'; g.lineWidth = 4; g.strokeRect(5, 5, w - 10, h - 10); g.font = `italic 900 ${k ? 32 : 66}px Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 3); }, false));
  const plate = (s, y, z, x, w, h, k, tilt = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tags[k] })); m.rotation.order = 'YXZ'; m.rotation.set(-tilt, s * Math.PI / 2, 0); m.position.set(s * x, y, z); body.add(m); };
  // рама и двигатель
  const B = new Batch(), t = (a, b, r = .017, c = '#17181a', m = 'black') => B.tube(m, a, b, r, c);
  for (const s of [-1, 1]) { t([s * .03, .9, -.4], [s * .13, .3, -.24]); t([s * .13, .3, -.24], [s * .14, .27, .32]); t([s * .14, .27, .32], [s * .13, .74, .44]); t([s * .04, .84, -.36], [s * .12, .76, .16]); t([s * .12, .76, .16], [s * .14, .78, .86]); t([s * .13, .33, .24], [s * .14, .32, .71], .022); 
    t([s * .15, .36, .69], [s * .15, .76, .56], .012, '#fff', 'chrome'); for (let k = 0; k < 9; k++) { const q = k / 9; B.add('chrome', new THREE.TorusGeometry(.028, .006, 5, 12), mat4(s * .165, lerp(.42, .7, q), lerp(.672, .58, q), Math.PI / 2 - .3)); } B.cyl('black', s * .15, .73, .57, .032, .032, .1, '#17181a', 12, -.3); }
  B.cyl('black', 0, .91, -.4, .036, .036, .17, '#17181a', 12, .477);
  B.add('alu', loft([[-.24, .4, .06, .08], [-.2, .4, .15, .12], [-.02, .4, .165, .135], [.14, .42, .16, .13], [.26, .42, .13, .1], [.31, .42, .05, .05]], 18, 3.2), null, '#a9adac');
  for (const s of [-1, 1]) { B.cyl('alu', s * .165, .39, -.07, .115, .1, .04, '#bcc0be', 26, 0, Math.PI / 2); B.cyl('chrome', s * .19, .39, -.07, .045, .045, .015, '#fff', 18, 0, Math.PI / 2); B.cyl('alu', s * .16, .43, .15, .085, .075, .035, '#a4a8a6', 22, 0, Math.PI / 2);
    for (let k = 0; k < 11; k++) B.box('black', s * .086, .545 + k * .021, -.1 - k * .004, k > 7 ? .15 : .158, .007, k > 7 ? .21 : .225, '#26282a', 0, 0, .18); B.cyl('black', s * .083, .65, -.115, .058, .058, .22, '#1a1b1c', 14, .18); B.cyl('chrome', s * .083, .78, -.13, .012, .01, .05, '#fff', 8);  B.tube('black', [s * .083, .8, -.14], [s * .03, .83, -.02], .006, '#111');
    // выхлоп
    const P = [[s * .09, .6, -.2], [s * .12, .55, -.32], [s * .16, .38, -.35], [s * .2, .25, -.24], [s * .21, .24, .1]].map(p => new THREE.Vector3(...p)); B.add('chrome', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 26, .021, 10), null); B.add('chrome', loft([[.02, .24, .022, .022, s * .21], [.05, .24, .034, .034, s * .211], [.12, .245, .05, .05, s * .214], [.8, .3, .055, .055, s * .228], [.95, .311, .05, .05, s * .23], [.975, .313, .024, .024, s * .23]], 16, 2)); B.cyl('black', s * .23, .311, .968, .018, .018, .02, '#070707', 10, Math.PI / 2);
    B.cyl('rubber', s * .22, .3, -.02, .02, .02, .13, '#141414', 10, 0, Math.PI / 2); B.cyl('rubber', s * .23, .36, .42, .018, .018, .1, '#141414', 10, 0, Math.PI / 2);
    // дуги безопасности, боковины
    const D = [[s * .1, .62, -.27], [s * .3, .6, -.3], [s * .36, .46, -.29], [s * .28, .31, -.26], [s * .12, .3, -.22]].map(p => new THREE.Vector3(...p)); B.add('black', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(D), 26, .015, 8), null, '#141516');
    B.add('paint', loft([[.1, .61, .012, .085, s * .14], [.125, .612, .032, .115, s * .146], [.4, .635, .036, .115, s * .15], [.47, .655, .03, .085, s * .15], [.485, .66, .01, .06, s * .148]], 22, 5)); plate(s, .63, .3, .186, .2, .036, 1);
    B.box('black', s * .1, .5, .24, .1, .13, .3, '#17181a');
    B.cyl('black', s * .19, .86, .9, .009, .009, .12, '#111', 8, 0, Math.PI / 2); }
  B.tube('chrome', [.17, .4, .16], [.24, .56, .24], .009, '#fff'); B.cyl('rubber', .27, .57, .24, .014, .014, .08, '#111', 8, 0, Math.PI / 2); // кикстартер
  // бак, сиденье, хвост
  B.add('paint', loft([[-.35, .9, .05, .05], [-.335, .9, .1, .085], [-.24, .902, .138, .112], [-.08, .893, .15, .117], [.08, .87, .138, .103], [.19, .85, .105, .08], [.215, .845, .06, .05]], 30, 3.4));
  for (const s of [-1, 1]) { B.add('rubber', loft([[-.07, .878, .008, .05, s * .147], [-.05, .876, .016, .075, s * .146], [.1, .855, .017, .068, s * .134], [.165, .845, .014, .045, s * .115]], 18, 4), null, '#151515'); plate(s, .915, -.185, .152, .17, .062, 0, .06); }
  B.cyl('chrome', 0, 1.018, -.1, .034, .032, .022, '#fff', 18); B.box('chrome', 0, 1.002, .02, .03, .01, .16, '#fff', 0, 0, .2);
  B.add('black', loft([[.17, .85, .07, .03], [.2, .865, .12, .055], [.34, .862, .145, .062], [.5, .872, .148, .064], [.54, .893, .148, .078], [.84, .902, .142, .074], [.9, .9, .12, .055], [.92, .9, .06, .03]], 24, 4), null, '#1b1919'); B.add('chrome', loft([[.2, .802, .12, .006], [.5, .803, .149, .007], [.88, .826, .14, .007]], 20, 6)); for (let k = 0; k < 7; k++) B.box('black', 0, .926 + (k > 2 ? .046 : 0), .28 + k * .085, .22, .004, .006, '#3a3635'); B.box('black', 0, .905, .53, .302, .15, .018, '#0f0f0f');
  B.add('paint', loft([[.68, .77, .13, .04], [.72, .775, .135, .055], [.95, .79, .125, .055], [1.03, .795, .105, .045], [1.035, .795, .08, .03]], 22, 5));
  B.add('chrome', fender(.375, .085, .1, 2.35), mat4(0, .32, .71));
  B.box('lampR', 0, .795, 1.05, .15, .06, .04, '#fff'); B.box('black', 0, .795, 1.03, .17, .078, .03, '#111'); B.box('alu', 0, .6, 1.08, .24, .15, .006, '#f2f1ea', 0, 0, -.2); B.box('lampAL', -.25, .86, .9, .06, .05, .045, '#fff'); B.box('lampAR', .25, .86, .9, .06, .05, .045, '#fff');
  const stand = new THREE.Group(); { const S = new Batch(); for (const s of [-1, 1]) S.tube('black', [s * .1, 0, 0], [s * .17, -.29, .05], .013, '#111'); S.tube('black', [-.17, -.29, .05], [.17, -.29, .05], .013, '#111'); S.build(M, stand); } stand.position.set(0, .3, .3); body.add(stand);
  B.build(M, body); const rear = wheel(body); rear.position.set(0, .32, .71); { const S = new Batch(); S.cyl('black', -.09, .32, .71, .1, .1, .015, '#222', 24, 0, Math.PI / 2); S.box('black', -.095, .41, .46, .03, .05, .5, '#191a1b'); S.box('black', -.095, .27, .46, .03, .04, .5, '#191a1b'); S.build(M, body); }

  // вилка, руль, фара
  const tilt = new THREE.Group(), fork = new THREE.Group(); tilt.position.set(0, .92, -.4); tilt.rotation.x = .477; tilt.add(fork); body.add(tilt); const F = new Batch();
  for (const s of [-1, 1]) { F.cyl('chrome', s * .1, -.2, 0, .018, .018, .5, '#fff', 12); F.cyl('alu', s * .1, -.5, 0, .03, .028, .4, '#aeb2b1', 14); F.cyl('rubber', s * .1, -.29, 0, .033, .03, .06, '#111', 12); F.cyl('black', s * .1, -.04, 0, .032, .032, .2, '#17181a', 14); 
    const hb = [[s * .04, .1, .03], [s * .12, .19, .05], [s * .26, .2, .11], [s * .39, .16, .2]].map(p => new THREE.Vector3(...p)); F.add('black', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hb), 20, .012, 8), null, '#17181a'); F.tube('rubber', [s * .28, .195, .12], [s * .4, .157, .21], .019, '#141414', 12); F.tube('chrome', [s * .24, .2, .06], [s * .38, .165, .125], .006, '#fff', 6); F.box('black', s * .24, .2, .09, .04, .04, .05, '#1a1a1a');
    F.tube('chrome', [s * .25, .2, .1], [s * .3, .37, .05], .005, '#fff', 6); F.add('black', new THREE.SphereGeometry(1, 16, 10), new THREE.Matrix4().makeScale(.055, .055, .02).setPosition(s * .32, .39, .045), '#17181a'); F.add('chrome', new THREE.CircleGeometry(1, 20), new THREE.Matrix4().makeScale(.047, .047, 1).setPosition(s * .32, .39, .0655));
    F.box(s < 0 ? 'lampAL' : 'lampAR', s * .225, .01, -.066, .08, .055, .03, '#fff'); F.box('black', s * .225, .01, -.04, .086, .061, .03, '#141414'); F.cyl('black', s * .15, .01, -.04, .01, .01, .12, '#111', 8, 0, Math.PI / 2); }
  for (const y of [.07, -.12]) F.box('black', 0, y, .0, .25, .035, .075, '#1b1c1e'); F.box('chrome', 0, .1, .03, .11, .03, .05, '#fff');
  F.add('black', new THREE.SphereGeometry(.105, 22, 14, 0, 6.3, 0, 1.75), mat4(0, .02, -.1, 1.27), '#151617'); F.add('chrome', new THREE.TorusGeometry(.103, .011, 8, 32), mat4(0, .052, -.158, -.3)); F.add('chrome', new THREE.CylinderGeometry(.108, .106, .05, 32, 1, true), mat4(0, .045, -.136, 1.27)); F.add('lampF', new THREE.SphereGeometry(.098, 22, 8, 0, 6.3, 0, .9), new THREE.Matrix4().makeRotationX(1.27 - Math.PI).scale(new THREE.Vector3(1.32, .4, 1.32)).setPosition(0, .058, -.137));
  for (const s of [-1, 1]) F.tube('chrome', [s * .1, -.45, .02], [s * .09, -.4, .3], .007, '#fff', 6); F.add('chrome', fender(.365, .075, .55, 2.75), mat4(0, -.675, 0, -.477));
  // приборы: спидометр и тахометр, рисуются на канвасе
  const dc = document.createElement('canvas'); dc.width = 512; dc.height = 256; const dt = new THREE.CanvasTexture(dc); dt.encoding = THREE.sRGBEncoding; const dash = new THREE.Mesh(new THREE.PlaneGeometry(.24, .12), new THREE.MeshBasicMaterial({ map: dt, transparent: true })); dash.position.set(0, .165, .005); dash.rotation.x = -1.02; fork.add(dash);
  for (const s of [-1, 1]) F.cyl('black', s * .061, .125, -.024, .063, .052, .095, '#17181a', 28, .55); F.build(M, fork); const front = wheel(fork); front.position.set(0, -.675, 0);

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
