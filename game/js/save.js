// Сохранения: текущая игра, три места и «прошлая игра». Всё лежит в телефоне и копией в аккаунте игрока, если страница открыта в Claude.
// Запись: { t: когда, d: день, h: час, m: деньги, j: игра строкой }. В аккаунте это data/users/<id>/<место>, чужие её не видят.
const Save = { KEYS: ['a', 'p', 's1', 's2', 's3'], S: {}, st: 'no', busy: {}, want: {}, last: 0, sent: 0, ask: '',
  get(k) { try { const q = JSON.parse(localStorage.getItem('fg_s_' + k)); return this.ok(q); } catch (e) { return null; } },
  ok(q) { return q && typeof q === 'object' && typeof q.j === 'string' && +q.t > 0 ? { t: +q.t, d: +q.d || 1, h: +q.h || 0, m: +q.m || 0, j: q.j, o: typeof q.o === 'string' ? q.o : '', c: q.c ? 1 : 0 } : null; },
  pack(d, t = Date.now()) { return { t, d: d.day, h: +(+d.hour).toFixed(2), m: Math.round(+this.G.money || 0), j: JSON.stringify(d), o: JSON.stringify(Opt), c: isTouch ? 1 : 0 }; },
  // в телефон; текущая игра лежит отдельно, её пишет сам G.save
  local(k, q) { try { localStorage.setItem(k === 'a' ? 'fg_at' : 'fg_s_' + k, k === 'a' ? q.t : JSON.stringify(q)); return true; } catch (e) { return false; } },
  put(k, q) { this.S[k] = q; const l = this.local(k, q); return this.up(k).then(c => [l, c]); },
  // в аккаунт: по одной записи за раз, последняя побеждает
  async up(k) {
    if (this.st !== 'on') return false; if (this.busy[k]) { this.want[k] = true; return this.busy[k]; } let ok = false;
    const run = async () => { do { this.want[k] = false; const q = this.S[k]; try { await Promise.race([this.col.doc(k).set({ ...q }), new Promise((_, n) => setTimeout(() => n({ code: 'slow' }), 12000))]); ok = true; this.bad = ''; } catch (e) { ok = false; this.bad = (e && e.code) || 'err'; if (['invalid_argument', 'revoked', 'not_granted', 'capability_disabled'].includes(this.bad)) this.st = 'no'; } } while (this.want[k] && this.st === 'on'); };
    this.busy[k] = run().then(() => { delete this.busy[k]; this.redraw(); return ok; }); return this.busy[k]; },
  async cloud() {
    const c = window.claude; if (!c || !c.use) return; this.st = 'wait'; this.redraw();
    try { const [db, us] = await Promise.all([c.use('db'), c.use('user')]), id = db && us && await us.id(); if (!id) { this.st = 'no'; return this.redraw(); } this.col = db.collection('data/users/' + id); let s = await this.col.get(); for (let n = 0; s.metadata && s.metadata.fromCache && n < 5; n++) { await new Promise(r => setTimeout(r, 1500)); s = await this.col.get(); } if (s.metadata && s.metadata.fromCache) { this.st = 'no'; return this.redraw(); } // не знаем, что там лежит, поэтому не трогаем
      this.st = 'on'; this.meet(Object.fromEntries(s.docs.map(q => [q.id, this.ok(q.data())]))); } catch (e) { this.st = 'no'; } this.redraw(); },
  meet(C) { // что новее, то и остаётся
    const G = this.G; for (const k of ['p', 's1', 's2', 's3']) { const a = this.S[k], b = C[k]; if (b && (!a || b.t > a.t)) { this.S[k] = b; this.local(k, b); } else if (a && (!b || a.t > b.t)) this.up(k); }
    const b = C.a; if (!b || b.t <= this.last0 + 500) { if (this.has) this.flush(); return; } // игра в аккаунте старая
    if (G.playing || this.went) { if (!this.S.p || b.t > this.S.p.t) this.put('p', b); this.flush(); return UI.toast('Нашлась прошлая игра: Настройки, «Сохранения»'); }
    if (!this.has && b.o && b.c === +isTouch) try { Object.assign(Opt, JSON.parse(b.o)); UI.save(); } catch (e) {}
    if (this.into(b)) { this.local('a', b); this.last = b.t; this.S.a = b; try { localStorage.setItem(KEY, b.j); } catch (e) {} $('#nm').value = Opt.name || ''; $('#sn').value = Opt.sur || ''; } },
  into(q) { const G = this.G; let d; try { d = JSON.parse(q.j); } catch (e) { return false; } const old = this.has ? JSON.stringify(G.data()) : null; if (G.load(d) !== true) { old ? G.load(JSON.parse(old)) : G.reset(); return false; } this.has = true; this.day(); return true; },
  day() { $('#fresh').hidden = false; $('#day').textContent = `день ${this.G.day}`; },
  flush() { if (!this.has) return Promise.resolve([false, false]); const q = this.pack(this.G.data()); try { localStorage.setItem(KEY, q.j); } catch (e) {} this.sent = q.t; this.last = q.t; return this.put('a', q); },
  /* ---- кнопки ---- */
  say([l, c]) { l || c ? Sound.good() : 0; UI.toast(c ? l ? 'Сохранено в телефоне и в аккаунте' : 'Сохранено в аккаунте' : l ? 'Сохранено в телефоне' : 'Не сохранилось: телефон не даёт места'); this.redraw(); },
  sure(a) { if (this.ask === a) { this.ask = ''; return true; } this.ask = a; clearTimeout(this.tm); this.tm = setTimeout(() => { this.ask = ''; this.redraw(); }, 4000); this.redraw(); return false; },
  async click(a) { const [x, k] = a.split(':'), G = this.G;
    if (x === 'now') return this.say(await this.flush());
    if (x === 'put') { if (!this.has || this.S[k] && !this.sure(a)) return; const q = this.pack(G.data()), p = this.put(k, q); this.redraw(); return this.say(await p); }
    if (x === 'get') { const q = this.S[k]; if (!q) return; if (Net.state === 'on') return UI.toast('Сначала выйди из игры вместе'); if (!this.sure(a)) return; const now = this.has ? this.pack(G.data()) : null; if (!this.into(q)) return UI.toast('Это сохранение не открылось, игра осталась прежней'); if (now) this.put('p', now); G.start(); UI.toast(`Загружено: день ${G.day}`); } },
  when(t) { const d = new Date(t), n = new Date(), p = v => String(v).padStart(2, '0'), day = new Date(d).setHours(0, 0, 0, 0), q = Math.round((new Date(n).setHours(0, 0, 0, 0) - day) / 864e5); return `${q === 0 ? 'сегодня' : q === 1 ? 'вчера' : `${p(d.getDate())}.${p(d.getMonth() + 1)}`} в ${p(d.getHours())}:${p(d.getMinutes())}`; },
  info(q) { return `День ${q.d}, ${q.h | 0}:${String(Math.floor(q.h % 1 * 60)).padStart(2, '0')}, ${num(q.m)} $. Записано ${this.when(q.t)}.`; },
  page() {
    const b = (t, a, off) => `<button data-s="${a}" class="${this.ask === a ? 'on' : ''}" ${off ? 'disabled' : ''}>${this.ask === a ? a[0] === 'p' ? 'Точно записать?' : 'Точно открыть?' : t}</button>`, row = (n, k, w) => { const q = this.S[k]; return `<div class="sg sv"><span><b>${n}</b><small>${q ? this.info(q) : 'Пусто'}</small></span><div>${w ? b('Сохранить', 'put:' + k, !this.has) : ''}${q ? b('Загрузить', 'get:' + k) : ''}</div></div>`; };
    const where = this.st === 'on' ? this.bad ? 'В аккаунт сейчас не записалось, попробую ещё раз. В телефоне игра есть.' : 'Игра лежит в телефоне и в твоём аккаунте Claude.' : this.st === 'wait' ? 'Ищу сохранения в аккаунте…' : 'Игра лежит только в памяти этого телефона или компьютера.';
    return `<h3>Сохранение игры</h3><button class="bb" data-s="now" ${this.has ? '' : 'disabled'}>Сохранить сейчас</button><p class="nt">${this.has && this.last ? `Последний раз сохранено ${this.when(this.last)}. ` : ''}${where} Сама сохраняется тоже, поэтому кнопку жать не обязательно.</p><h3 class="ln">Отдельные сохранения</h3>${row('Место 1', 's1', 1)}${row('Место 2', 's2', 1)}${row('Место 3', 's3', 1)}${this.S.p ? row('Прошлая игра', 'p') : ''}<p class="nt">Когда загружаешь другую игру или начинаешь заново, нынешняя уходит в «Прошлую игру». Фото и песни из телефона в сохранение не входят.</p>`; },
  redraw() { if (UI.open === 'set' && Sets.tab === 'save') Sets.draw(); },
  show() { Sets.tab = 'save'; Sets.col = false; Sets.show(); },
  init(G, hot) {
    this.G = G; const T = this, w = (o, k, f) => { const b = o[k]; o[k] = function (...a) { return f.call(this, b.bind(this), ...a); }; }; for (const k of ['p', 's1', 's2', 's3']) this.S[k] = this.get(k);
    let has = false; try { has = !!localStorage.getItem(KEY); this.last = +localStorage.getItem('fg_at') || 0; } catch (e) {} this.has = has || !!hot; if (this.has && !this.last) this.last = 1; this.last0 = this.last; if (hot) this.went = true;
    w(G, 'save', b => { b(); if (!G.playing) return; T.has = true; T.last = Date.now(); T.dirty = true; try { localStorage.setItem('fg_at', T.last); } catch (e) {} });
    w(G, 'start', (b, f) => { T.went = true; if (f === true && T.has) { const q = T.pack(G.data()); if (q.d > 1 || q.m !== DATA.start.money) T.put('p', q); } T.has = true; return b(f); });
    const push = () => { if (T.dirty && T.st === 'on' && G.playing) { T.dirty = false; T.flush(); } }; setInterval(() => { if (G.playing && !document.hidden && Date.now() - T.sent > 60000) { G.save(); push(); } }, 5000); document.addEventListener('visibilitychange', () => { if (document.hidden) push(); });
    w(Sets, 'draw', b => { b(); const q = document.createElement('button'), on = Sets.tab === 'save'; q.setAttribute('role', 'tab'); q.setAttribute('aria-selected', on); q.dataset.tab = 'save'; q.className = on ? 'on' : ''; q.textContent = 'Сохранения'; $('#stabs').prepend(q); if (on) $('#sbody').innerHTML = T.page(); });
    $('#sbody').addEventListener('click', e => { const q = e.target.closest('[data-s]'); if (q) T.click(q.dataset.s); });
    { const q = document.createElement('button'); q.id = 'svB'; q.textContent = 'Сохранения'; q.onclick = () => { Sound.unlock(); T.show(); }; $('#fresh').before(q); }
    w(G, 'act', (b, a, x) => a === 'saves' ? (UI.hide(), T.show()) : a === 'savenow' ? T.flush().then(r => T.say(r)) : b(a, x));
    w(UI, 'draw', b => { b(); if (UI.open === 'player' && UI.tab === 'Дела') $('#mbody').insertAdjacentHTML('afterbegin', UI.row('Сохранение игры', T.last > 1 ? `Последний раз ${T.when(T.last)}.` : '', `<div class="seg">${UI.btn('Сохранить', 'savenow')}${UI.btn('Все сохранения', 'saves')}</div>`)); });
    this.cloud(); }
};
