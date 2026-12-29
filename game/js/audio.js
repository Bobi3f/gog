// Звук. Мотор - гранулы из настоящей записи (запись не меняется), остальное синтезируется.
const Sound = {
  ctx: null, vol: 1, rpm: 0, load: 0, dist: 0, on: false, next: 0, pos: 0, lastRpm: 0, count: 0, jumps: 0,
  async load_() { try { const [a, b] = await Promise.all([fetch('audio/engine.wav').then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }), fetch('audio/engine_map.json').then(r => r.json())]); this.raw = a; this.map = b; } catch (e) { this.err = String(e); } },
  unlock() { // вызывать прямо из касания: иначе iPhone не включит звук
    if (!this.ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.ctx = new C(); this.master = c.createGain(); this.master.gain.value = this.vol; this.master.connect(c.destination); this.eng = c.createGain(); this.eng.gain.value = 0; this.eng.connect(this.master);
      const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1; this.noise = n; this.loopNoise(); this.decode(); }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
  },
  decode() { // WAV 16 бит разбираем сами: значения остаются как в файле
    if (this.buf || !this.raw || !this.ctx) return; const v = new DataView(this.raw); let p = 12, sr = 44100; while (p < v.byteLength - 8) { const id = v.getUint32(p), n = v.getUint32(p + 4, true); if (id === 0x666d7420) sr = v.getUint32(p + 12, true); if (id === 0x64617461) { p += 8; const N = Math.min(n, v.byteLength - p) >> 1, b = this.ctx.createBuffer(1, N, sr), d = b.getChannelData(0); for (let k = 0; k < N; k++) d[k] = v.getInt16(p + k * 2, true) / 32768; this.buf = b; this.data = d; break; } p += 8 + n + (n & 1); }
    const N = 64, H = this.hann = new Float32Array(N); for (let k = 0; k < N; k++) H[k] = .5 - .5 * Math.cos(2 * Math.PI * k / (N - 1)); const r = this.map.frames.map(f => f[1]); this.rMax = [0, 1].map(l => Math.max(...this.map.frames.filter(f => f[2] === l).map(f => f[1])) * .95); this.rMin = [0, 1].map(l => Math.min(...this.map.frames.filter(f => f[2] === l).map(f => f[1])) * 1.05);
  },
  frame(t) { const F = this.map.frames, k = Math.round((t - F[0][0]) / .025); return F[clamp(k, 0, F.length - 1)]; },
  choose(want, load) { // продолжаем запись подряд, пока обороты и нагрузка совпадают; иначе прыжок
    const G = this.map.grain, F = this.map.frames, w = clamp(want, this.rMin[load], this.rMax[load]), nx = this.pos, f = this.frame(nx);
    if (this.count && nx < F[F.length - 1][0] - G * 2.5 && Math.abs(f[1] - w) / w < .12 && f[2] === load) return nx;
    const end = F[F.length - 1][0] - .35, best = F.filter(q => q[0] < end && q[2] === load).map(q => [Math.abs(q[1] - w) + (Math.abs(q[0] - nx) < .3 ? 60 : 0), q]).sort((a, b) => a[0] - b[0]).slice(0, 12), b = best[Math.random() * best.length | 0][1]; let t = b[0] + (Math.random() - .5) * .02; this.jumps++;
    if (this.count) { // подгоняем фазу к концу прошлой гранулы, чтобы стык не был слышен
      const d = this.data, sr = this.buf.sampleRate, a = nx * sr | 0, c = Math.max(700, t * sr | 0); let bs = -1e9, bo = 0; for (let o = -640; o <= 640; o += 8) { let s = 0, e = 1e-6; for (let k = 0; k < 1400; k += 10) { const q = d[c + o + k] || 0; s += (d[a + k] || 0) * q; e += q * q; } s /= Math.sqrt(e); if (s > bs) { bs = s; bo = o; } } t = (c + bo) / sr; }
    return Math.max(0, t);
  },
  engine() { // планируем гранулы вперёд
    const c = this.ctx; if (!c || c.state !== 'running') return; if (!this.buf) { this.decode(); return; }
    const g = this.on || this.rpm > 500 ? 1 / (1 + (this.dist / (this.open ? 16 : 7)) ** 2) : 0; this.eng.gain.setTargetAtTime(g * (this.open ? 1.1 : .6), c.currentTime, .05); if (g < .004) { this.next = 0; this.count = 0; return; }
    const G = this.map.grain; if (this.next < c.currentTime) this.next = c.currentTime + .03;
    while (this.next < c.currentTime + .25) { const t = this.choose(this.rpm, this.load), rate = clamp(this.rpm / this.frame(t)[1], .5, 2.5), s = c.createBufferSource(), a = c.createGain(); s.buffer = this.buf; s.playbackRate.value = rate; a.gain.setValueAtTime(0, this.next); a.gain.setValueCurveAtTime(this.hann, this.next, G - .001); s.connect(a); a.connect(this.eng); s.start(this.next, t); s.stop(this.next + G); this.pos = t + G / 2 * rate; this.next += G / 2; this.count++; }
  },
  loopNoise() { const mk = (type, f, q) => { const s = this.ctx.createBufferSource(), b = this.ctx.createBiquadFilter(), g = this.ctx.createGain(); s.buffer = this.noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(this.master); s.start(); return g; }; this.wind = mk('lowpass', 420, .4); this.rain = mk('highpass', 2400, .3); this.gravel = mk('bandpass', 900, .7); this.skid = mk('bandpass', 1150, 9); { const o = this.carO = this.ctx.createOscillator(), b = this.ctx.createBiquadFilter(), g = this.car = this.ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = 60; b.type = 'lowpass'; b.frequency.value = 340; g.gain.value = 0; o.connect(b); b.connect(g); g.connect(this.master); o.start(); } },
  set(n, v) { if (this[n]) this[n].gain.setTargetAtTime(v, this.ctx.currentTime, .12); },
  hit(f, len, vol, type = 'lowpass') { const c = this.ctx; if (!c || c.state !== 'running') return; const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime; s.buffer = this.noise; b.type = type; b.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(b); b.connect(g); g.connect(this.master); s.start(t, Math.random()); s.stop(t + len); },
  tone(f0, f1, len, vol, type = 'sine', at = 0) { const c = this.ctx; if (!c || c.state !== 'running') return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + len * .15); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g); g.connect(this.master); o.start(t); o.stop(t + len + .02); },
  hole(p, car) { this.tone(car ? 74 : 92, 38, .16, clamp(.25 + p * .4), 'triangle'); this.hit(car ? 240 : 420, .13, clamp(.3 + p * .5)); if (p > .5) this.hit(1900, .05, clamp(p * .3)); },
  step(s) { this.hit(s === 'grass' ? 700 : 1300, .09, s === 'grass' ? .1 : .13); }, chop() { this.hit(1500, .12, .7); this.tone(210, 90, .1, .4); }, kick() { this.hit(300, .22, .7); this.tone(80, 48, .2, .35, 'triangle'); }, click() { this.hit(3200, .04, .3, 'highpass'); }, clunk() { this.hit(900, .07, .5); this.tone(160, 80, .07, .25, 'square'); },
  coin() { this.tone(1250, 1240, .18, .12); this.tone(1860, 1850, .28, .1, 'sine', .07); }, good() { [523, 659, 784].forEach((f, k) => this.tone(f, f, .3, .1, 'triangle', k * .1)); }, 
  // гудки сделаны в коде, у каждого свой: f - ноты, buzz - дребезг мембраны (частота, глубина), nose - звонкость, wob - плавание ноты, up - как быстро набирает
  HORN: {
    izh: { f: [318], type: 'sawtooth', body: 760, nose: 2050, nq: 4, ng: .75, buzz: [53, .34], wob: [5.5, 2.2], from: .8, up: .05, v: .34 }, // низкий, хриплый
    jawa: { f: [436, 549], type: 'sawtooth', body: 1300, nose: 2700, nq: 5, ng: .6, buzz: [0, 0], wob: [0, 0], from: .94, up: .018, v: .33 }, // чистый, в две ноты
    minsk: { f: [612], type: 'square', body: 1500, nose: 3300, nq: 7, ng: .9, buzz: [31, .62], wob: [9, 9], from: .7, up: .07, v: .17 }, // тонкий, дребезжит
    car: { f: [349, 415], type: 'sawtooth', body: 1100, nose: 2300, nq: 2, ng: .7, buzz: [0, 0], wob: [0, 0], from: .97, up: .012, v: .4 }, // громкий, густой
  },
  horn(kind = 'izh', len = 0, vol = 1) { // len = 0: гудит, пока не отпустят
    const c = this.ctx; if (!c || c.state !== 'running') return null; const K = this.HORN[kind] || this.HORN.izh, t = c.currentTime, out = c.createGain(), mix = c.createGain(), lp = c.createBiquadFilter(), ns = c.createBiquadFilter(), ng = c.createGain(), O = [], osc = (type, f) => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; O.push(o); return o; };
    lp.type = 'lowpass'; lp.frequency.value = K.body; lp.Q.value = .8; ns.type = 'bandpass'; ns.frequency.value = K.nose; ns.Q.value = K.nq; ng.gain.value = K.ng * 2; mix.connect(lp); lp.connect(out); mix.connect(ns); ns.connect(ng); ng.connect(out); out.connect(this.master); mix.gain.value = 1 / Math.sqrt(K.f.length);
    const wb = K.wob[0] ? c.createGain() : null; if (wb) { wb.gain.value = K.wob[1]; osc('sine', K.wob[0]).connect(wb); } for (const f of K.f) { const o = osc(K.type, f); o.frequency.setValueAtTime(f * K.from, t); o.frequency.exponentialRampToValueAtTime(f, t + K.up * 2.5); if (wb) wb.connect(o.frequency); o.connect(mix); }
    if (K.buzz[0]) { const d = c.createGain(); d.gain.value = K.buzz[1] / Math.sqrt(K.f.length); osc('square', K.buzz[0]).connect(d); d.connect(mix.gain); }
    out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(K.v * vol, t + K.up); for (const o of O) o.start(t); let done = false; const stop = at => { if (done) return; done = true; const e = Math.max(at || 0, c.currentTime, t + .16); out.gain.setValueAtTime(K.v * vol, e); out.gain.linearRampToValueAtTime(0, e + .05); for (const o of O) o.stop(e + .07); O[0].onended = () => out.disconnect(); }; if (len) stop(t + len); return { stop, kind };
  },
  crash(p) { this.hit(700, .35, clamp(p)); this.hit(3000, .2, clamp(p) * .4, 'highpass'); },
  bird() { const b = 2300 + Math.random() * 1800, n = 2 + Math.random() * 4 | 0, v = .012 + Math.random() * .02; for (let k = 0; k < n; k++) this.tone(b, b * (.75 + Math.random() * .6), .09, v, 'sine', k * .13); }, cricket() { for (let k = 0; k < 4; k++) this.tone(4300, 4250, .03, .009, 'sine', k * .055); }
};
