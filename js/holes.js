// Ямы на дорогах: где лежат, как выглядят и как их чувствуют мотоцикл и машина.
const HOLES = [];
{ // участки с ямами: дорога, доля пути, длина в метрах, метров между ямами
  const R = rng(4417), G = {}, spots = []; // дорога, начало и конец в долях, метров между ямами
  ROADS.forEach((r, i) => { const n = r.line.length - 1; for (let k = 0, s = 0; k <= n; k++) if (k === n || r.q[k] !== r.q[s]) { const q = r.q[s], hard = r.type === 'asphalt'; if (q === 3) spots.push([i, s / n, (k - s) / n * r.len, hard ? 5 : 6.5]); if (q === 2) spots.push([i, s / n + 30 / r.len, (k - s) / n * r.len - 60, 130]); s = k; } });
  for (const [i, f, len, gap] of spots) { const r = ROADS[i], L = r.line, hard = r.type === 'asphalt', st = r.len / (L.length - 1);
    for (let s = f * r.len; s < Math.min(r.len - 6, f * r.len + len); s += gap * (.6 + R() * .8)) { const k = Math.floor(s / st), a = L[k], b = L[k + 1]; if (!b) break; const dx = (b.x - a.x) / st, dz = (b.z - a.z) / st, q = R(), rx = hard ? .3 + q * .5 : .28 + q * .42, o = (R() * 2 - 1) * (r.w - rx - .35), t = s - k * st, x = a.x + dx * t - dz * o, z = a.z + dz * t + dx * o, c = VIL.cell(x, z);
      if (jointAt(x, z) || Math.abs(x) < 60 && Math.abs(z) < 30 || c >= 0 && VIL.near[c] < 8 || HOLES.some(h => Math.hypot(h.x - x, h.z - z) < h.r + rx + .5)) continue; HOLES.push({ x, z, r: rx, d: .055 + q * (hard ? .085 : .07), hard, n: HOLES.length }); } }
  HOLES.grid = G; for (const h of HOLES) for (let i = Math.floor((h.x - 1) / 8); i <= Math.floor((h.x + 1) / 8); i++) for (let j = Math.floor((h.z - 1) / 8); j <= Math.floor((h.z + 1) / 8); j++) (G[i + ',' + j] || (G[i + ',' + j] = [])).push(h);
}
function holeAt(x, z) { const L = HOLES.grid[Math.floor(x / 8) + ',' + Math.floor(z / 8)]; if (!L) return 0; let d = 0; for (const h of L) { const q = Math.hypot(x - h.x, z - h.z) / h.r; if (q < 1) d = Math.max(d, h.d * (1 - smooth(.5, 1, q))); } return d; }

Object.assign(Life, {
  holesInit() {
    const cell = h => Math.floor(h.x / 240) + ',' + Math.floor(h.z / 240), one = {}; for (const hard of [true, false]) for (const key of new Set(HOLES.filter(h => h.hard === hard).map(cell))) { const p = [], u = [], c = [], id = [], N = 16, C = (hard ? ['#5a4c3d', '#4a3f35', '#2c2a2b', '#8c8985'] : ['#7d6444', '#6a5338', '#54402a', '#a78d63']).map(lin), P = [0, .5, .82, 1];
      for (const h of HOLES) { if (h.hard !== hard || cell(h) !== key) continue; const R = rng(h.n * 97 + 5), o = p.length / 3, J = Array.from({ length: N }, () => .86 + R() * .3), put = (x, z, col) => { p.push(x, roadY(x, z) + (hard ? .084 : .066), z); u.push(x / 1.3, z / 1.3); c.push(col.r, col.g, col.b); }; put(h.x, h.z, C[0]);
        for (let q = 1; q < 4; q++) for (let k = 0; k < N; k++) { const a = k / N * 6.2832, r = h.r * P[q] * J[k] * (q === 3 ? 1.06 : 1); put(h.x + Math.cos(a) * r, h.z + Math.sin(a) * r, C[q]); }
        for (let k = 0; k < N; k++) { const m = (k + 1) % N; id.push(o, o + 1 + m, o + 1 + k); for (let q = 0; q < 2; q++) { const a = o + 1 + q * N + k, b = o + 1 + q * N + m; id.push(a, b, a + N, b, b + N, a + N); } } }
      if (!id.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(id);
      const m = new THREE.Mesh(g, one.m = one.m || new THREE.MeshLambertMaterial({ vertexColors: true, map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#d8d6d2'; g.fillRect(0, 0, w, h); speckle(g, w, h, 900, ['rgba(60,52,44,.22)', 'rgba(255,250,240,.3)'], .5, 1.8, 3); }), polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -8 })); m.receiveShadow = true; this.scene.add(m); }
  },
  // колёса проваливаются в яму, подвеска подбрасывает; W - колёса [вбок, вдоль, ось 0/1]
  holeStep(dt, m, on, W, car) {
    const s = m.sus || (m.sus = [{ y: 0, v: 0, t: 0 }, { y: 0, v: 0, t: 0 }]), c = Math.cos(m.yaw), n = Math.sin(m.yaw), T = [0, 0], w = m.hw || (m.hw = W.map(() => 0)), go = m.v * dt, steps = Math.max(1, Math.ceil(Math.abs(go) / .14)), v = Math.abs(m.v);
    W.forEach(([lx, lz, ax], k) => { let d = 0; for (let q = 0; q < steps; q++) { const b = lz + go * q / steps; d = Math.max(d, holeAt(m.x + lx * c + b * n, m.z - lx * n + b * c)); } if (d > .025 && !(w[k] > .025) && v > 1.2) this.holeHit(m, on, d, v, lx, ax, car); if (d < .02 && w[k] > .025) s[ax].v += Math.min(car ? .55 : .95, v * w[k] * (car ? .4 : .7)); w[k] = d; T[ax] = Math.max(T[ax], d * (car ? .7 : 1)); });
    if (v > .5) { const a = roadAt(m.x, m.z); if (a.edge < .3 && a.road.q[a.idx] === 3) for (let k = 0; k < 2; k++) { const e = k ? -.9 : .9, x = m.x - n * e, z = m.z - c * e; T[k] += (Math.sin(x * 1.3 + z * .4) + Math.sin(z * 1.7 - x * .5) + Math.sin((x + z) * 2.9)) * (car ? .006 : .008) * Math.min(1, v / 5); } } // неровное покрытие
    const h = Math.min(dt, .02), u = car ? 1 : m.D.ph.sus, K = car ? 210 : 260 / u, D = car ? 11 : 10 / Math.sqrt(u); for (let a = 0; a < 2; a++) { const q = s[a]; q.v += (-K * (q.y + T[a]) - D * q.v) * h; q.y = clamp(q.y + q.v * h, -.17, .16); if (Math.abs(q.y) + Math.abs(q.v) < 1e-4) q.y = q.v = 0; }
    const j = Opt.bump / 100 * (car ? m.D.ph.soft : 1); m.sy = (s[0].y + s[1].y) / 2 * j; m.sp = j * (s[0].y - s[1].y) / (car ? 2.76 : 1.42);
  },
  holeHit(m, on, d, v, lx, ax, car) {
    const p = clamp(d * v / (car ? 2.1 : 1.6), .12, 1.4); m.v *= 1 - Math.min(.09, d * .45); if (!on) return; this.stat.holes = (this.stat.holes || 0) + 1; GF.ev('hole', p);
    Sound.hole(p, car); this.shake = Math.min(.13, Math.max(this.shake || 0, (.025 + p * (car ? .055 * m.D.ph.soft : .075)) * Opt.bump / 100)); if (ax === 0) m.yaw += (Math.random() - .5) * p * (car ? .012 * m.D.ph.soft : .03) + (car ? Math.sign(lx) * -p * .006 : 0); if (!car && m.lean !== undefined) m.lean += (Math.random() - .5) * p * .12;
    try { if (navigator.vibrate) navigator.vibrate(20 + p * 50 | 0); } catch (e) {}
    const hard = surfAt(m.x, m.z) === 'asphalt', wet = (this.wet || 0) > .35, y = H(m.x, m.z) + .12; if (this.fx) for (let k = 0; k < 5 + p * 7; k++) this.fx.add(m.x + (Math.random() - .5) * .8 + lx * Math.cos(m.yaw), y, m.z + (Math.random() - .5) * .8 - lx * Math.sin(m.yaw), (Math.random() - .5) * 2.4, .6 + Math.random() * 1.6, (Math.random() - .5) * 2.4, .5 + Math.random() * .4, .06, wet ? .12 : .5, wet ? .6 : .3, wet ? [.6, .68, .7] : hard ? [.5, .48, .45] : [.66, .56, .4], wet ? 7 : 1.5);
    if (!car && this.job && this.job.k === 'ride' && this.job.go && p > .6 && !(this.oh > this.t)) { this.oh = this.t + 4; this.job.mood++; UI.say(this.man(this.job.who).o.name, 'Ой, яма! Объезжай!'); }
  }
});
