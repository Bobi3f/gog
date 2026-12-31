// Своя клавиатура. Клавиатуру айфона страница повернуть не может, поэтому когда игра повёрнута, буквы рисует сама игра.
const Kb = {
  L: { ru: ['йцукенгшщзхъ', 'фывапролджэ', 'ячсмитьбюё'], ua: ['йцукенгшщзхї', 'фівапролджє', 'ґячсмитьбю'], en: ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'], num: ['1234567890', '-/:;()$+="', "'№%*«»@…"] },
  NAME: { ru: 'РУС', ua: 'УКР', en: 'ENG' }, lang: 'ru', num: false, up: true, on: false, i: null,
  need: () => isTouch && !!View.r, text: e => e && e.tagName === 'INPUT' && (e.type === 'text' || e.type === 'search'),
  init() {
    try { this.lang = this.NAME[localStorage.fg_kb] ? localStorage.fg_kb : 'ru'; } catch (e) {} const el = this.el = document.createElement('div'); el.id = 'kb'; el.hidden = true; document.body.append(el);
    // поле становится «только для чтения», тогда айфон не открывает свою клавиатуру
    addEventListener('pointerdown', e => { const i = e.target; if (this.text(i)) { i.readOnly = this.need(); if (i.readOnly) { e.preventDefault(); this.open(i); } else this.close(); } else if (this.on && !el.contains(i)) { this.close(); if (i.id === 'telB') this.eat(); } }, true); // касание мимо букв прячет клавиатуру, а телефон остаётся в руке
    for (const n of ['touchstart', 'mousedown', 'click']) addEventListener(n, e => { if (this.text(e.target) && this.need()) { e.target.readOnly = true; if (e.cancelable) e.preventDefault(); } }, { capture: true, passive: false });
    el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const b = e.target.closest('button'); if (!b) return; this.stop(); b.classList.add('dn'); setTimeout(() => b.classList.remove('dn'), 110); this.key(b.dataset.k); if (!this.on) this.eat(); if (b.dataset.k === 'del') this.rt = setTimeout(() => { this.ri = setInterval(() => this.key('del'), 70); }, 380); });
    for (const n of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(n, () => this.stop()); for (const n of ['click', 'touchstart']) el.addEventListener(n, e => { e.stopPropagation(); if (n === 'click') e.preventDefault(); }, { passive: n !== 'click' });
  },
  eat() { const f = c => { c.stopPropagation(); c.preventDefault(); }, off = () => setTimeout(() => removeEventListener('click', f, true), 90); addEventListener('click', f, true); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, off, { once: true, capture: true }); }, // клавиатуры уже нет: это касание не должно нажать то, что было под ней
  stop() { clearTimeout(this.rt); clearInterval(this.ri); },
  open(i) { const same = this.on && this.i === i; this.i = i; this.on = true; if (!same) { this.num = false; this.up = !i.value; } this.el.hidden = false; document.documentElement.classList.add('kb'); this.draw(); clearInterval(this.ci); this.ci = setInterval(() => { if (!this.i.isConnected || this.i.closest('[hidden]') || !this.need()) this.close(); }, 250); this.see(); },
  see() { for (const e of document.querySelectorAll('#gfl,#tel .ms')) e.scrollTop = e.scrollHeight; },
  close() { if (!this.on) return; this.stop(); clearInterval(this.ci); this.on = false; this.el.hidden = true; document.documentElement.classList.remove('kb'); if (this.i.isConnected) this.i.dispatchEvent(new Event('change', { bubbles: true })); this.see(); },
  draw() {
    const R = this.num ? this.L.num : this.L[this.lang], b = (k, t, c = '', l = '') => `<button data-k="${esc(k)}" class="${c}"${l ? ` aria-label="${l}"` : ''}>${t}</button>`, ch = c => b(c, esc(this.up && !this.num ? c.toUpperCase() : c)), send = this.i.id === 'nm' || this.i.id === 'sn' ? 'Готово' : 'Отправить';
    this.el.innerHTML = `<div id="kbt"><p></p>${b('hide', 'Скрыть', 'f')}${b('enter', send, 'go')}</div><div>${[...R[0]].map(ch).join('')}</div><div>${[...R[1]].map(ch).join('')}</div><div>${this.num ? '' : b('up', '⇧', 'f w' + (this.up ? ' on' : ''), 'Большая буква')}${[...R[2]].map(ch).join('')}${b('del', '⌫', 'f w', 'Стереть')}</div><div>${b('num', this.num ? 'АБВ' : '123', 'f w')}${b('lang', this.NAME[this.lang], 'f w', 'Сменить язык')}${b(',', ',')}${b(' ', 'пробел', 'sp')}${b('.', '.')}${b('?', '?')}${b('!', '!')}</div>`; this.show();
  },
  show() { const p = this.el.querySelector('p'); p.textContent = this.i.value; const c = document.createElement('i'); p.append(c); if (!this.i.value) p.append(this.i.placeholder); p.scrollLeft = p.scrollWidth; },
  key(k) {
    const i = this.i; if (!i || !i.isConnected) return this.close(); Sound.tick(k.length > 1); if (k === 'hide') return this.close(); if (k === 'up') { this.up = !this.up; return this.draw(); } if (k === 'num') { this.num = !this.num; return this.draw(); }
    if (k === 'lang') { const A = Object.keys(this.NAME); this.lang = A[(A.indexOf(this.lang) + 1) % A.length]; this.num = false; try { localStorage.fg_kb = this.lang; } catch (e) {} return this.draw(); }
    if (k === 'enter') { if (!i.value.trim()) return this.close(); i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); return this.close(); }
    const was = this.up; if (k === 'del') i.value = [...i.value].slice(0, -1).join(''); else { const c = this.up && !this.num ? k.toUpperCase() : k; if (i.maxLength < 0 || i.value.length + c.length <= i.maxLength) i.value += c; }
    this.up = !i.value || /[.!?…]\s$/.test(i.value); i.dispatchEvent(new Event('input', { bubbles: true })); was !== this.up && !this.num ? this.draw() : this.show();
  }
};
Kb.init();
