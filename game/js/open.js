// Открытое село: игра на обычном сайте, без Claude. Игроки шлют своё состояние через бесплатные общие MQTT-серверы.
// Те же вызовы, что у «комнаты» Claude: presence, peers, onPeers, connected, leave. Ничего не хранится, всё чужое проверяет net.js.
const OPEN = {
  url: 'https://bobi3f.github.io/gog/',
  hosts: ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'],
  on: /\.github\.io$/.test(location.hostname) || /^(localhost|127\.)/.test(location.hostname) && !window.claude,
  code(s) { return String(s || '').toLowerCase().replace(/[^a-zа-яёіїєґ0-9-]/g, '').slice(0, 20); }, // название села; пусто: общее для всех
  link(c) { return this.url + (c ? '?selo=' + encodeURIComponent(c) : ''); }
};
{ const q = new URLSearchParams(location.search), m = q.get('mq'); if (m && location.hostname === 'localhost') OPEN.hosts = m.split(','); if (q.has('selo')) OPEN.from = OPEN.code(q.get('selo')); }

class Mqtt { // самое нужное из MQTT 3.1.1: вход, подписка, отправка без подтверждений, пинг
  constructor(url, topic, id, on) { this.up = false; this.b = new Uint8Array(0); const w = this.w = new WebSocket(url, 'mqtt'), S = this.S; w.binaryType = 'arraybuffer';
    this.lim = setTimeout(() => this.up || this.close(), 9000);
    w.onopen = () => w.send(this.pack(0x10, [...S('MQTT'), 4, 2, 0, 30, ...S(id)]));
    w.onmessage = e => { const a = new Uint8Array(e.data), b = new Uint8Array(this.b.length + a.length); b.set(this.b); b.set(a, this.b.length); this.b = b; if (b.length > 262144) return this.close(); this.read(topic, on); };
    w.onclose = w.onerror = () => this.end(); }
  S(s) { const u = new TextEncoder().encode(s); return [u.length >> 8, u.length & 255, ...u]; }
  pack(h, body) { const L = []; let n = body.length; do { let d = n % 128; n = n / 128 | 0; if (n) d |= 128; L.push(d); } while (n); return new Uint8Array([h, ...L, ...body]); }
  read(topic, on) { for (;;) { const b = this.b; let n = 0, k = 1, m = 1; for (;; k++) { if (k > 4) return this.close(); if (k >= b.length) return; n += (b[k] & 127) * m; m *= 128; if (!(b[k] & 128)) break; } k++; if (b.length < k + n) return; const t = b[0] >> 4, d = b.subarray(k, k + n); this.b = b.slice(k + n);
    if (t === 2) { if (d[1]) return this.close(); this.w.send(this.pack(0x82, [0, 1, ...this.S(topic + '/+'), 0])); }
    if (t === 9) { if (d[2] > 2) return this.close(); this.up = true; clearTimeout(this.lim); this.ping = setInterval(() => this.w.readyState === 1 && this.w.send(new Uint8Array([0xc0, 0])), 20000); on.up(); }
    if (t === 3) { const l = d[0] << 8 | d[1], D = new TextDecoder(); on.msg(D.decode(d.subarray(2, 2 + l)), D.decode(d.subarray(2 + l))); } } }
  put(topic, text) { const w = this.w; if (!this.up || w.readyState !== 1 || w.bufferedAmount > 40000) return; w.send(this.pack(0x30, [...this.S(topic), ...new TextEncoder().encode(text)])); }
  close() { try { this.w.close(); } catch (e) {} this.end(); }
  end() { if (this.dead) return; this.dead = true; this.up = false; clearInterval(this.ping); clearTimeout(this.lim); }
}

function openRoom(code) { // войти в село; null, если ни один сервер не ответил
  const rnd = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), x => x.toString(16).padStart(2, '0')).join(''), me = rnd(), base = 'krayperemen/1/' + encodeURIComponent(code || 'all').replace(/%/g, '_'), P = new Map(), H = new Set(), L = [null, null]; // два сервера сразу: основной и запасной
  let mine = {}, n = 0, next = 0, live = true, q = 0, last = 0, tm = 0, spare = 0;
  const peers = () => [{ peer: me, isMe: true, sameTab: true, kind: 'viewer', presence: mine }, ...[...P].map(([peer, o]) => o.v)], fire = () => { if (q) return; q = 1; setTimeout(() => { q = 0; const s = peers(); for (const h of H) h({ peers: s }); }, 16); };
  const main = () => L.find(c => c && c.up), gap = () => P.size < 4 ? 95 : P.size < 9 ? 160 : 260;
  const send = () => { tm = 0; last = performance.now(); const t = JSON.stringify([++n, mine]), m = main(); if (t.length > 4096 || !m) return; m.put(base + '/' + me, t); if (last - spare > 1000) { spare = last; for (const c of L) if (c && c !== m) c.put(base + '/' + me, t); } };
  const msg = (topic, text) => { const id = topic.slice(base.length + 1); if (!live || id === me || !/^[0-9a-f]{16}$/.test(id) || text.length > 4200) return; let d; try { d = JSON.parse(text); } catch (e) { return; } const o = P.get(id); if (!Array.isArray(d)) { return; } if (d[0] === 'bye') { if (P.delete(id)) fire(); return; } if (typeof d[0] !== 'number' || !d[1] || typeof d[1] !== 'object' || Array.isArray(d[1])) return; if (o && d[0] <= o.n) return; if (!o && P.size >= 30) return; P.set(id, { n: d[0], at: performance.now(), v: { peer: id, isMe: false, sameTab: false, kind: 'viewer', guest: true, presence: d[1] } }); fire(); };
  return new Promise(ok => {
    const room = { presence: async p => { for (const k in p) if (p[k] === null) delete mine[k]; else mine = { ...mine, [k]: p[k] }; if (live && !tm) tm = setTimeout(send, Math.max(0, gap() - (performance.now() - last))); }, peers, onPeers: h => { H.add(h); fire(); return () => H.delete(h); }, connected: () => !!main(), leave: async () => { live = false; clearInterval(T); clearTimeout(tm); for (const c of L) if (c) { c.put(base + '/' + me, '["bye"]'); setTimeout(() => c.close(), 200); } H.clear(); P.clear(); } };
    const dial = i => { let c; const u = OPEN.hosts[next++ % OPEN.hosts.length]; if (L.some(q => q && !q.dead && q.url === u)) return; try { c = new Mqtt(u, base, 'kp' + rnd(), { up: () => { spare = 0; ok(room); send(); }, msg }); } catch (e) { return; } c.url = u; L[i] = c; };
    const t0 = performance.now(), T = setInterval(() => { const t = performance.now(); let ch = false; for (const [k, o] of P) if (t - o.at > 9000) { P.delete(k); ch = true; } if (ch) fire(); for (const i of [0, 1]) if (!L[i] || L[i].dead) dial(i); if (t - t0 > 14000 && !room.ok) { room.ok = 1; if (!main()) { room.leave(); ok(null); } } }, 1500);
    dial(0); dial(1); });
}

// Запасной голос мотоциклов: записей на сайте нет, поэтому двухтактный мотор собирается из хлопков. У каждого свой.
const MotoSyn = {
  K: { izh: { cyl: 1, f: [118, 260], d: [46, 90], n: .5, lp: 900, v: .5 }, jawa: { cyl: 2, f: [165, 390], d: [70, 130], n: .4, lp: 1250, v: .46 }, minsk: { cyl: 1, f: [230, 620], d: [95, 170], n: .6, lp: 1900, v: .42 } }, B: {}, base: 2400,
  buf(c, k) { if (this.B[k]) return this.B[k]; const Q = this.K[k], sr = c.sampleRate, per = Math.round(sr * 60 / this.base / Q.cyl), N = 32, L = per * N, b = c.createBuffer(1, L, sr), d = b.getChannelData(0); let nz = 0; for (let q = 0; q < N; q++) { const a = (Q.cyl > 1 && q % 2 ? .82 : 1) * (.86 + Math.random() * .28), j = Math.random() * per * .03 | 0, ph = Math.random() * .3; for (let i = 0; i < per * 3; i++) { const t = i / sr; nz += (Math.random() * 2 - 1 - nz) * .35; d[(q * per + j + i) % L] += a * (Math.sin(6.2832 * Q.f[0] * t + ph) * Math.exp(-t * Q.d[0]) + .55 * Math.sin(6.2832 * Q.f[1] * t) * Math.exp(-t * Q.d[1]) + Q.n * nz * Math.exp(-t * 210)) * Math.min(1, i / 24); } } let m = 0, s = 0; for (const x of d) s += x; s /= L; for (let i = 0; i < L; i++) m = Math.max(m, Math.abs(d[i] -= s)); for (let i = 0; i < L; i++) d[i] = Math.tanh(d[i] / m * 1.7) * .9; return this.B[k] = b; },
  run(J, k) { const c = Sound.ctx; if (!c || c.state !== 'running') return; const Q = this.K[k], g = (J.on || J.rpm > 500) && J.rpm > 60 ? (.55 + .35 * J.load + .1 * clamp(J.rpm / 5000)) * Q.v / (1 + (J.dist / (J.open ? 16 : 7)) ** 2) * (J.open ? 1.6 : 1) : 0; let V = J.syn; if (!V) { if (g < .003) return; const s = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain(); s.buffer = this.buf(c, k); s.loop = true; f.type = 'lowpass'; f.Q.value = .8; a.gain.value = 0; s.connect(f); f.connect(a); a.connect(Sound.master); s.start(); V = J.syn = { s, f, a }; }
    const T = c.currentTime; V.a.gain.setTargetAtTime(g, T, .05); V.s.playbackRate.setTargetAtTime(clamp(J.rpm / this.base, .2, 3.4), T, .03); V.f.frequency.setTargetAtTime(Q.lp * (.55 + J.load * .9 + (J.open ? .8 : 0)) + J.rpm * .22, T, .06); }
};
for (const [m, err, kind] of [['jVoice', 'jErr', 'jawa'], ['mVoice', 'mErr', 'minsk'], ['izhV', 'err', 'izh']]) { const f = Sound[m]; Sound[m] = function (J) { return this[err] ? MotoSyn.run(J, kind) : f.call(this, J); }; }
{ const f = Sound.engine; Sound.engine = function () { return this.err ? MotoSyn.run(this, 'izh') : f.call(this); }; }
