// 마법서 — 배운 것만 나온다. 때는 배우지 않아도 안다.
import { CORES, ACTS, WHENS, TRAITS, spellCost, traitsOf, coreOf, baseName, describe, force } from './laws.js';
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const P = {
  ice: 'M12 2.500l6 5.500v8l-6 5.500L6 16V8zM12 2.500V9M6 8l6 1 6-1M12 9l-3 7 3 5.500L15 16zM6 16h3M18 16h-3', spark: 'M13 2.500L5.500 13.500H11L9.500 21.500 18.500 9.500H12.500z', ember: 'M12 21.500c-4 0-6.500-2.700-6.500-6.200 0-4 3.500-5.300 3.700-9.300 2 .8 3 2.300 3.200 4C13.600 8.800 14 7 13.500 4.500 17 7 18.500 10.800 18.500 15c0 4-2.700 6.500-6.500 6.500zM12 21.500c-1.700-.4-2.600-1.700-2.600-3.200 0-1.800 1.600-2.500 2.300-4.300 1.700 1.200 2.900 2.600 2.900 4.400 0 1.700-.9 2.800-2.600 3.100z',
  heat: 'M7 20c-2-3 2-4.500 0-8M12 20c-2.400-4 2.400-6.500 0-12M17 20c-2-3 2-4.500 0-8M4 22.500h16', cold: 'M12 2.500v19M3.800 7.200l16.400 9.600M3.800 16.800l16.400-9.600M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500', volt: 'M13 2.500L5.500 13.500H11L9.500 21.500 18.500 9.500H12.500zM3 6l2 1M21 17l-2-1', burst: 'M12 8.500v-6M12 21.500v-6M8.500 12h-6M21.500 12h-6M9.500 9.500L5 5M14.500 14.500L19 19M14.500 9.500L19 5M9.500 14.500L5 19', split: 'M12 21.500V13M12 13C12 8 12 7 12 3M12 13C12 9 6 10 5 5M12 13c0-4 6-3 7-8M9.500 5.500L12 3l2.500 2.500M3.500 8L5 4.500l3.500 1M20.500 8L19 4.500l-3.500 1',
  hot: 'M12 21.500c-4 0-6.500-2.700-6.500-6.200 0-4 3.500-5.300 3.700-9.300 2 .8 3 2.300 3.200 4C13.600 8.800 14 7 13.500 4.500 17 7 18.500 10.800 18.500 15c0 4-2.700 6.500-6.500 6.500z', bind: 'M9 12a3 3 0 106 0 3 3 0 10-6 0M3 3l4.500 4.500M7.500 4v3.500H4M21 3l-4.500 4.500M16.500 4v3.500H20M3 21l4.500-4.500M4 16.500h3.500V20M21 21l-4.500-4.500M20 16.500h-3.500V20', spread: 'M10.500 12a1.500 1.500 0 103 0 1.500 1.500 0 10-3 0M8.500 8.500L3.500 3.500M3.500 7.500v-4h4M15.500 8.500l5-5M16.500 3.500h4v4M8.500 15.500l-5 5M3.500 16.500v4h4M15.500 15.500l5 5M20.500 16.500v4h-4',
  wet: 'M12 3c3.600 5 6 7.700 6 11.200a6 6 0 01-12 0C6 10.700 8.400 8 12 3z',
  dense: 'M6.500 20.500h11l2-9.500h-15zM9.200 11a3.300 3.300 0 115.600 0M12 13.500v4M10 15.800l2 2 2-2',
  swift: 'M3 6.500l6 5.500-6 5.500M9.500 6.500l6 5.500-6 5.500M16 6.500l5.500 5.500-5.500 5.500',
  sWet: 'M9 3c2.800 4 4.500 6 4.500 8.500a4.500 4.500 0 01-9 0C4.500 9 6.200 7 9 3zM16.500 13.500c1.500 1.800 1.500 4.200 0 6M19.500 11.500c2.700 3 2.700 7 0 10', sHot: 'M8 21c-3 0-5-2-5-4.700 0-3 2.700-4 2.900-7.300 3 1.300 3.600 4 3.300 5.800.7-.3 1.300-1 1.500-1.800 1 1.100 1.800 2.200 1.800 3.600C12.500 19.500 10.700 21 8 21zM16 11.500c1.700 2 1.700 5 0 7M19 9.500c3 3.500 3 7.500 0 11', sCold: 'M8 6v14M2 9.500l12 7M2 16.500l12-7M17 10c1.700 2 1.700 4.500 0 6.500M20 8c3 3.500 3 7 0 10.500', sVolt: 'M10 4L3.500 13H8l-1 7 6.500-9H9zM16.500 10c1.700 2 1.700 5 0 7M19.500 8c3 3.500 3 7.500 0 11',
  seek: 'M4 21c0-8 3-11 10-11M10.500 6l4 4-4 4M17.500 10a2 2 0 104 0 2 2 0 10-4 0', avoid: 'M4 21c0-6 1-9 5-12s8-3 11-3M16.500 2.500L20 6l-3.500 3.500M13.500 16a2.500 2.500 0 105 0 2.500 2.500 0 10-5 0',
  cast: 'M4 18l12-12M10 5.500h6.500V12M3 21.500h8', dist: 'M3 17h18M3 13v8M21 13v8M6 8h11M14 4.500L17.500 8 14 11.500', time: 'M7 3h10M7 21h10M8 3c0 5 8 6 8 9s-8 4-8 9M16 3c0 5-8 6-8 9s8 4 8 9', hit: 'M3 12h9M9 8.500l3.500 3.500L9 15.500M16 3v18M19 6l2.500-2M19 18l2.500 2M19.500 12H22', melt: 'M8 3h8l2 4-3 4H9L6 7zM12 13.500c2 2.800 3 4 3 5.300a3 3 0 01-6 0c0-1.300 1-2.500 3-5.300z', freeze: 'M12 3v12M6.800 6l10.400 6M6.800 12l10.400-6M3 19h18M6 22h12', charge: 'M12 12m-9 0a9 9 0 1018 0 9 9 0 10-18 0M13 6l-4 6.500h3.200L11 18l4.500-7H12z', boil: 'M5 14h14v2a5 5 0 01-5 5h-4a5 5 0 01-5-5zM9 11c-1.500-2.500 1.500-3.500 0-7M15 11c-1.500-2.500 1.500-3.500 0-7',
};
export const icon = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${P[k]}"/></svg>`;
const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
export const whenText = (l) => (WHENS[l.when].unit ? `${l.n}${WHENS[l.when].unit} ${WHENS[l.when].name}` : WHENS[l.when].name);
export const spellName = (s) => s.name || (s.lines.some((l) => l.acts.length) && !s.traits ? `${baseName(s)} ${[...new Set(s.lines.flatMap((l) => l.acts))].slice(0, 3).map((a) => ACTS[a].short).join('·')}` : baseName(s));
// 속이 바뀐 마법은 품은 것 가운데 가장 드러나는 특성의 그림을 쓴다
export const spellIcon = (s) => { const t = traitsOf(s), k = coreOf(t); return k ?? ['swift', 'dense', 'hot', 'volt', 'cold', 'wet', 'spread', 'bind'].find((q) => t.includes(q)); };
export const tint = (s) => { const k = spellIcon(s); return { hot: 'ember', volt: 'spark', cold: 'ice', wet: 'ice' }[k] ?? k; };

export class Book {
  constructor(el, api) {
    this.el = el; this.api = api; this.sel = null; this.undo = [];
    el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) { if (e.target === el) api.close(); return; } this.click(b.dataset); });
    el.addEventListener('input', (e) => { if (e.target.id === 'spellName') { this.s.name = e.target.value.slice(0, 14); api.changed(); } });
  }
  get s() { return this.api.slots()[this.i]; }
  open(i) { this.i = i; this.sel = null; this.undo = []; this.el.hidden = false; const s = this.s; if (!s.lines.length) { s.lines.push({ when: 'hit', acts: [] }); } const k = s.lines.findIndex((l) => l.acts.length === 0); this.sel = k >= 0 ? { t: this.api.known().fresh.some((q) => WHENS[q]) ? 'when' : 'add', l: k } : null; this.draw(); }
  edit(f) { this.undo.push(JSON.stringify(this.s)); if (this.undo.length > 40) this.undo.shift(); f(this.s); this.api.changed(); this.draw(); }
  click(d) {
    const s = this.s, S = this.sel;
    if (d.close !== undefined) return this.api.close(); if (d.shoot !== undefined) return this.api.shoot(this.i);
    if (d.tab !== undefined) return this.open(+d.tab);
    if (d.undo !== undefined) { const q = this.undo.pop(); if (q) { this.api.slots()[this.i] = JSON.parse(q); this.sel = null; this.api.changed(); this.draw(); } return; }
    if (d.core) return this.edit(() => { s.core = d.core; delete s.traits; if (this.sel?.t === 'trait') this.sel = null; });
    if (d.trait) return this.edit(() => { const t = [...traitsOf(s)]; t[S.a] = d.trait; if (coreOf(t) === s.core) delete s.traits; else s.traits = t; this.api.used(d.trait); });
    if (d.sel) { const [t, l, a] = d.sel.split(':'); this.sel = { t, l: +l, a: a === undefined ? undefined : +a }; return this.draw(); }
    if (d.newline !== undefined) return this.edit(() => { s.lines.push({ when: 'melt', acts: [] }); this.sel = { t: 'when', l: s.lines.length - 1 }; });
    if (d.del !== undefined) return this.edit(() => { s.lines.splice(+d.del, 1); this.sel = null; });
    if (d.when) return this.edit(() => { const l = s.lines[S.l], w = WHENS[d.when]; l.when = d.when; if (w.unit) l.n = w.init; else delete l.n; if (!w.sense) l.acts = l.acts.filter((a) => !ACTS[a].needs); this.api.used(d.when); if (!w.unit && !l.acts.length) this.sel = { t: 'add', l: S.l }; });
    if (d.step) return this.edit(() => { const l = s.lines[S.l], w = WHENS[l.when]; l.n = Math.max(w.min, Math.min(w.max, l.n + +d.step * w.step)); });
    if (d.act) return this.edit(() => { const l = s.lines[S.l]; if (S.t === 'do') l.acts[S.a] = d.act; else if (l.acts.length < 4) l.acts.push(d.act); this.api.used(d.act); });
    if (d.out !== undefined) return this.edit(() => { s.lines[S.l].acts.splice(S.a, 1); this.sel = null; });
  }
  draw() {
    const s = this.s, S = this.sel, k = this.api.known(), tr = this.api.trace(this.i), top = this.el.querySelector('.score')?.scrollTop ?? 0, is = (t, l, a) => (S && S.t === t && S.l === l && S.a === a ? ' sel' : '');
    const lines = s.lines.map((l, i) => { const t = tr?.[i], shot = tr && l.acts.length; return `<div class="line"><button class="note when${is('when', i)}" data-sel="when:${i}">${icon(l.when)}${whenText(l)}</button>${l.acts.map((a, j) => `<button class="note do${is('do', i, j)}" data-sel="do:${i}:${j}">${icon(a)}${ACTS[a].name}</button>`).join('')}${l.acts.length < 4 ? `<button class="note add${is('add', i)}" data-sel="add:${i}">${l.acts.length ? '＋' : '＋ 하는 일'}</button>` : ''}<button class="del" data-del="${i}" aria-label="이 줄 지우기">${X}</button>${shot ? `<p class="was${t != null ? ' ok' : ''}">${t != null ? `지난번에 ${t.toFixed(1)}초 뒤 일어남` : '지난번에는 일어나지 않음'}</p>` : ''}</div>`; }).join('');
    let tray = `<h3>고칠 곳을 누르세요<span>때와 하는 일을 이어 적습니다</span></h3>`;
    if (S?.t === 'when' && s.lines[S.l]) { const l = s.lines[S.l], w = WHENS[l.when]; tray = `<h3>언제${w.unit ? `<div class="num"><button data-step="-1" aria-label="줄이기">−</button><b>${l.n}${w.unit}</b><button data-step="1" aria-label="늘리기">＋</button></div>` : `<span>${w.sense ? '배운 감지로 아는 일' : '마법이 제 몸으로 겪는 일'}</span>`}</h3><div class="pick">${[...k.whens, ...Object.keys(WHENS).filter((q) => !WHENS[q].sense)].map((q) => `<button data-when="${q}" class="${l.when === q ? 'on' : ''}${k.fresh.includes(q) ? ' fresh' : ''}">${icon(q)}${WHENS[q].unit ? `몇 ${WHENS[q].unit} ${WHENS[q].name}` : WHENS[q].name}</button>`).join('')}</div>`; }
    if ((S?.t === 'add' || S?.t === 'do') && s.lines[S.l]) { const cur = S.t === 'do' ? s.lines[S.l].acts[S.a] : null; tray = `<h3>무엇을${S.t === 'do' ? '<button class="note" data-out>빼기</button>' : '<span>배운 것만 적을 수 있습니다</span>'}</h3><div class="pick">${k.acts.filter((q) => !ACTS[q].needs || WHENS[s.lines[S.l].when].sense).sort((x, y) => k.fresh.includes(y) - k.fresh.includes(x)).map((q) => `<button data-act="${q}" class="${cur === q ? 'on' : ''}${k.fresh.includes(q) ? ' fresh' : ''}">${icon(q)}${ACTS[q].name}</button>`).join('')}</div>`; }
    if (S?.t === 'trait') { const cur = traitsOf(s)[S.a]; tray = `<h3>속의 특성<span>하나를 눌러 바꿉니다</span></h3><div class="pick four">${k.traits.map((q) => `<button data-trait="${q}" class="${cur === q ? 'on' : ''}${k.fresh.includes(q) ? ' fresh' : ''}">${icon(q)}${TRAITS[q].name}</button>`).join('')}</div>`; }
    const inside = k.open ? `<div class="inside"><span>속</span>${traitsOf(s).map((q, i) => `<button class="trait${is('trait', 0, i)}" data-sel="trait:0:${i}">${icon(q)}${TRAITS[q].short}</button>`).join('')}<p>${describe(traitsOf(s))}<b>때리는 세기 ${force(s)}</b></p></div>` : '';
    this.el.innerHTML = `<div class="page"><header><input id="spellName" aria-label="마법 이름" maxlength="14" placeholder="${esc(spellName({ ...s, name: '' }))}" value="${esc(s.name ?? '')}"><span class="cost">마나 <b>${spellCost(s)}</b></span><button class="x" data-close aria-label="책 덮기">${X}</button></header>
<div class="tabs">${this.api.slots().map((q, i) => `<button data-tab="${i}" class="${i === this.i ? 'on' : ''}">${icon(spellIcon(q))}${i + 1}번</button>`).join('')}</div>
<div class="score"><h3>던지는 것</h3><div class="throw">${k.cores.map((c) => `<button class="core ${s.core === c ? (s.traits ? 'was' : 'on') : ''}" data-core="${c}">${icon(c)}${CORES[c].name}</button>`).join('')}</div>${inside}<h3>날아간 뒤</h3>${lines}<button class="newline" data-newline>＋ 줄 더하기</button></div>
<div class="tray">${tray}<div class="foot"><button data-undo ${this.undo.length ? '' : 'disabled'}>되돌리기</button><button class="go" data-shoot>이 마법 쏘아 보기</button></div></div></div>`;
    this.el.querySelector('.score').scrollTop = top;
  }
}
