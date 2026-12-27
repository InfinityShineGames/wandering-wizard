// 마법 발생기의 판 — 여기 있는 조각만 끼울 수 있다.
import { ACTS, CORES, TRAITS, WHENS } from './laws.js'; import { icon } from './book.js'; import { lineOf } from './ruins.js';
const SHORT = { heat: '열', cold: '냉기', volt: '전기', burst: '폭발', split: '셋으로', seek: '그쪽으로', avoid: '비켜 감', ...Object.fromEntries(Object.entries(TRAITS).map(([k, t]) => [k, t.short])) };
const nameOf = (id) => (CORES[id] ?? TRAITS[id] ?? ACTS[id]).name, text = (id, seen) => (CORES[id] ? `${CORES[id].name}${seen ? `<small>${CORES[id].traits.map((t) => TRAITS[t].short).join('·')}</small>` : ''}` : SHORT[id]);
const rowsOf = (R) => [...(R.forge ? [{ forge: true, w: null, a: Array(R.forge).fill(null) }] : []), ...R.slots.map((n) => ({ w: null, a: Array(n).fill(null) }))];
const wText = (w) => (w.n ? `${w.n}m ${WHENS[w.when].name}` : WHENS[w.when].name);
export class Gen {
  constructor(el, api) { this.el = el; this.api = api; el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !b.disabled) this.click(b.dataset); }); }
  // set: 줄마다 { w: 때 조각 번호, a: [하는 일 조각 번호] }
  open(R, set) { this.R = R; const rows = rowsOf(R); this.set = set?.length === rows.length && set.every((l, i) => l.a.length === rows[i].a.length) ? set : rows; this.sel = null; this.was = null; this.last = null; this.draw(); return this.set; }
  get lines() { return this.set.map((l) => { if (l.forge) return null; const a = l.a.filter((x) => x != null).map((x) => this.R.acts[x]); return l.w != null && a.length ? lineOf(this.R, l.w, a) : null; }); }
  get traits() { return this.R.forge ? this.set[0].a.filter((x) => x != null).flatMap((x) => CORES[this.R.acts[x]]?.traits ?? [this.R.acts[x]]) : null; } // 통째 조각도 특성으로 풀려 나간다
  get full() { return this.R.forge ? this.traits.length > 0 : this.lines.some(Boolean); }
  used(t, i) { return this.set.some((l) => (t === 'w' ? l.w === i : l.a.includes(i))); }
  // 하는 일은 방금 끼운 「때」의 줄부터 채운다
  free(t, whole) { if (whole) { const k = this.set[0].a.indexOf(null); return k >= 0 ? { t, l: 0, k } : null; } if (t === 'a' && this.last != null) { const k = this.set[this.last].a.indexOf(null); if (k >= 0 && this.set[this.last].w != null) return { t, l: this.last, k }; } for (let l = 0; l < this.set.length; l++) { if (t === 'w' && !this.set[l].forge && this.set[l].w == null) return { t, l }; if (t === 'a') { const k = this.set[l].a.indexOf(null); if (k >= 0) return { t, l, k }; } } return null; }
  click(d) {
    if (d.run !== undefined) return this.api.run(); if (d.empty !== undefined) { this.set.forEach((l) => { l.w = null; l.a.fill(null); }); this.sel = null; this.was = null; }
    if (d.slot) { const [t, l, k] = d.slot.split(':'), q = { t, l: +l, k: +k }, L = this.set[q.l], cur = t === 'w' ? L.w : L.a[q.k]; if (cur != null) { if (t === 'w') L.w = null; else L.a[q.k] = null; this.was = null; this.sel = q; } else this.sel = this.same(q) ? null : q; }
    if (d.piece) { const [t, i] = d.piece.split(':'), whole = t === 'a' && !!CORES[this.R.acts[+i]], s = this.sel?.t === t && !(whole && this.sel.l) ? this.sel : this.free(t, whole); if (!s) return; if (t === 'w') { this.set[s.l].w = +i; this.last = s.l; } else this.set[s.l].a[s.k ?? 0] = +i; this.sel = null; this.was = null; this.api.tick(); }
    this.api.changed(); this.draw();
  }
  same(q) { const s = this.sel; return s && s.t === q.t && s.l === q.l && (q.t === 'w' || s.k === q.k); }
  // 돌린 뒤 줄마다 언제 일어났는지
  result(trace) { let k = 0; this.was = this.lines.map((l) => (l ? trace.lines[k++] ?? false : null)); this.draw(); }
  draw() {
    const R = this.R, slot = (t, l, k, i) => { const q = { t, l, k }, on = this.same(q) ? ' sel' : ''; if (i == null) return `<button class="sl ${t}${on}" data-slot="${t}:${l}:${k}" aria-label="빈 자리">${t === 'w' ? '언제' : R.forge ? '특성' : '하는 일'}</button>`; const id = t === 'w' ? R.when[i].when : R.acts[i]; return `<button class="pc ${t}${CORES[id] ? ' whole' : ''}" data-slot="${t}:${l}:${k}" aria-label="${t === 'w' ? wText(R.when[i]) : nameOf(id)} 빼기">${icon(id)}<span>${t === 'w' ? wText(R.when[i]) : text(id, R.seen)}</span></button>`; };
    const row = this.set.map((L, l) => { const w = this.was?.[l]; return `<div class="gl${L.forge ? ' forge' : ''}">${L.forge ? '<b>던지는 것</b>' : slot('w', l, 0, L.w)}<i></i>${L.a.map((x, k) => slot('a', l, k, x)).join('')}${w == null ? '' : `<em class="${w === false ? 'no' : ''}">${w === false ? '안 일어남' : `${w.toFixed(1)}초`}</em>`}</div>`; }).join('');
    const tray = (t, list) => `<div class="tr">${list.map((x, i) => { const id = t === 'w' ? x.when : x; return `<button class="pc ${t}${CORES[id] ? ' whole' : ''}" data-piece="${t}:${i}" ${this.used(t, i) ? 'disabled' : ''}>${icon(id)}<span>${t === 'w' ? wText(x) : text(id, R.seen)}</span></button>`; }).join('')}</div>`;
    this.el.innerHTML = `<header><b>마법 발생기</b><span class="${R.core ?? ''}">${R.forge ? '특성을 끼운 덩이를 쏩니다' : `${icon(R.core)}${CORES[R.core].name}를 앞으로 쏩니다`}</span></header><div class="gls">${row}</div><div class="trs">${R.when.length ? tray('w', R.when) : ''}${tray('a', R.acts)}</div><footer><button data-empty>비우기</button><button class="go" data-run ${this.full ? '' : 'disabled'}>발생기 돌리기</button></footer>`;
  }
}
