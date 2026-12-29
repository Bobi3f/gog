// Моторы мотоциклов. Из записей игрока в памяти собираются бесшовные круги: обороты внутри круга выровнены, шов сведён по вспышкам.
// Круги крутит сам звуковой движок, поэтому звук не рвётся, даже когда картинка подтормаживает. Файлы записей не меняются.
const Eng = {
  LV: { izh: [.25, .17, .29], jawa: [0, .12, .2], minsk: [0, .11, .2] }, // громкость: холостые, накат, газ
  ID: { izh: 1830, jawa: 2000, minsk: 1300 }, sets: {}, V: {},
  async load() { try { const r = await fetch('audio/loops.json'); if (!r.ok) throw r.status; this.map = await r.json(); } catch (e) { this.err = String(e); } },
  at(d, i) { const k = Math.floor(i), f = i - k, a = d[k - 1] || 0, b = d[k] || 0, c = d[k + 1] || 0, e = d[k + 2] || 0; return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - e + f * (3 * (b - c) + e - a))); },
  build(name, B) { // B - запись; каждый круг: времена начала оборотов k, n оборотов в круге, x на сведение шва
    const c = Sound.ctx, sr = c.sampleRate, ch = Math.min(2, B.numberOfChannels); return this.map[name].map(E => {
      const len = Math.round(E.n * 60 / E.rpm * sr), b = c.createBuffer(ch, len, sr), K = E.k, X = E.x / E.n * len, tm = u => { const k = Math.min(K.length - 2, u | 0); return (K[k] + (K[k + 1] - K[k]) * (u - k)) * B.sampleRate; }, idle = name === 'izh' && E.rpm < 2000, v = this.LV[name][idle ? 0 : E.load ? 2 : 1] / E.v;
      for (let q = 0; q < ch; q++) { const s = B.getChannelData(q), o = b.getChannelData(q); for (let i = 0; i < len; i++) { const u = i / len * E.n; let y = this.at(s, tm(u)); if (i < X) { const w = i / X * Math.PI / 2, a = Math.sin(w), z = Math.cos(w); y = (y * a + this.at(s, tm(u + E.n)) * z) / Math.sqrt(1 + 2 * a * z * E.c); } o[i] = y * v; } }
      return { b, rpm: E.rpm, load: idle ? 2 : E.load, off: E.p * 60 / E.rpm };
    });
  },
  raw(B, d, t0, len, v, rpm) { // длинный кусок холостых как есть, сведён только шов
    const c = Sound.ctx, sr = c.sampleRate, R = B.sampleRate, ch = Math.min(2, B.numberOfChannels), t1 = Sound.jFit({ b: B, d }, t0, t0 + len, rpm), N = Math.round((t1 - t0) * sr), X = Math.round(.35 * sr), b = c.createBuffer(ch, N, sr); for (let q = 0; q < ch; q++) { const s = B.getChannelData(q), o = b.getChannelData(q); for (let i = 0; i < N; i++) { let y = this.at(s, (t0 + i / sr) * R); if (i < X) { const w = i / X * Math.PI / 2; y = (y * Math.sin(w) + this.at(s, (t1 + i / sr) * R) * Math.cos(w)) / Math.sqrt(1 + .5 * Math.sin(2 * w)); } o[i] = y * v; } } return { b, rpm, load: 2, off: 0 };
  },
  pulses(B, P, rpm) { // холостые «Минска»: отдельные вспышки записи, разложенные ровно
    const c = Sound.ctx, sr = c.sampleRate, R = B.sampleRate, ch = Math.min(2, B.numberOfChannels), n = P.length * 3, per = 60 / rpm, N = Math.round(n * per * sr), b = c.createBuffer(ch, N, sr); for (let q = 0; q < ch; q++) { const s = B.getChannelData(q), o = b.getChannelData(q); for (let k = 0; k < n; k++) { const p = P[k * 5 % P.length], L = Math.min(p[1], .07), v = Math.min(9, .42 / p[2]), at = Math.round(k * per * sr); for (let i = 0, M = L * sr | 0; i < M; i++) { const t = i / sr; o[(at + i) % N] += this.at(s, (p[0] - .009 + t) * R) * v * smooth(0, .005, t) * smooth(L, L - .024, t); } } } return { b, rpm, load: 2, off: 0 };
  },
  // J: on, rpm, load, dist, open. near - громкость на расстоянии
  voice(id, set, J, base, a, z) {
    const c = Sound.ctx, T = c.currentTime, V = this.V[id] || (this.V[id] = { t: 0 }), near = J.on || J.rpm > 450 ? 1 / (1 + (J.dist / (J.open ? 16 : 7)) ** 2) : 0, vol = near < .004 ? 0 : near * base * (J.open ? 1.6 : 1);
    if (vol) V.t = T; else if (!V.L || T - V.t > .6) { if (V.L) { for (const l of V.L) l.s.stop(); V.o.disconnect(); V.L = null; } return; }
    if (!V.L) { V.o = c.createGain(); V.o.gain.value = 0; V.o.connect(Sound.master); V.L = set.map(q => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = q.b; s.loop = true; s.playbackRate.value = clamp(J.rpm / q.rpm, .35, 2); g.gain.value = 0; s.connect(g); g.connect(V.o); s.start(T + .02, q.off); return { s, g, q }; }); }
    V.o.gain.setTargetAtTime(vol, T, .05); const x = smooth(a, z, J.rpm), th = clamp(J.load * 1.6), W = [Math.sqrt(x * (1 - th)), Math.sqrt(x * th) * (.8 + .25 * J.load), Math.sqrt(1 - x) * (.9 + .3 * J.load)];
    for (const k of [0, 1, 2]) { const R = V.L.filter(l => l.q.load === k), w = J.rpm; R.forEach((l, i) => { let g = 1; const p = R[i - 1], n = R[i + 1]; if (p && w < l.q.rpm) g = clamp((w - p.q.rpm) / (l.q.rpm - p.q.rpm)); if (n && w > l.q.rpm) g = clamp((n.q.rpm - w) / (n.q.rpm - l.q.rpm)); l.g.gain.setTargetAtTime(Math.sqrt(g) * W[k], T, .06); l.s.playbackRate.setTargetAtTime(clamp(w / l.q.rpm, .35, 2), T, .025); }); }
  },
  prep(name, f) { if (this.sets[name]) return this.sets[name]; if (this.map) try { this.sets[name] = f().sort((a, b) => a.rpm - b.rpm); } catch (e) { this.err = String(e); this.sets[name] = []; } return null; },
  run() { const c = Sound.ctx; return c && c.state === 'running'; }
};
Object.assign(Sound, {
  engine() { if (!Eng.run()) return; if (!this.buf) return this.decode(); const S = Eng.prep('izh', () => Eng.build('izh', this.buf)); if (S) Eng.voice('izh', S, this, .62, 1950, 2500); },
  jawa() { if (!Eng.run()) return; if (!this.jB) return this.jDecode(); const S = Eng.prep('jawa', () => [...Eng.build('jawa', this.jB[1].b), Eng.raw(this.jB[0].b, this.jB[0].d, .7, 11, .85, 2000)]); if (S) this.jl.forEach((J, k) => Eng.voice('jawa' + k, S, J, .7, 2350, 2850)); },
  minsk() { if (!Eng.run()) return; if (!this.mB) return this.mDecode(); const S = Eng.prep('minsk', () => [...Eng.build('minsk', this.mB.b), Eng.pulses(this.mB.b, this.mP, 1300)]); if (S) Eng.voice('minsk', S, this.mk, .7, 1750, 2250); }
});
