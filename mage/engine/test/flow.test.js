// 흐르나 · 묻나 · 쏟아지나는 표시가 아니라 조각의 크기 · 붙은 힘 · 끈끈함에서 나온다(docs/FLOW.md)
// @kind 까닭을 뒤집은 짝: 알갱이의 크기, 물기, 언 만큼, 붙은 힘만 바꾼다. 까닭마다 열 배(10)와 십분의 일(0.1)을 다 돌린다
import test from 'node:test';
import ok from 'node:assert/strict';
import { yard, live } from './yard.js';
export const mk = (kinds, first, o = {}, p = {}) => live(yard('sky', { kinds, first, ...o }), { plans: {}, ...p });
const down = (L, say) => ok.ok(L.every((v, i) => !i || v <= L[i - 1] + 1e-9), say ?? `${L}`);
// 알갱이가 d 인 흙
const sand = (d, more = {}) => [{ mat: '흙', flows: 1, fill: 0.6, ...more }, { grain: d }];
const pot = (kind, n, s = {}) => [{ kind: '대야', at: { p: [0, 0, 0] } }, { kind, n, at: { in: 0 }, s }];
test('끈끈함은 표시가 아니라 물의 양과 붙은 힘에서 나온다. 언 만큼 이어져 끈끈해지다 멎고, 살이 가둔 물은 안 흐른다', () => {
  const v = (kind, s, kinds) => ((w) => w.T.visc(w.all(kind)[0].k) ?? Infinity)(mk(kinds, pot(kind, 1, s)));
  const L = [0, 0.1, 0.3, 0.5, 0.7, 1].map((x) => v('물', { heat: x ? 0 : 20, thaw: -334000 * x }));
  ok.ok(L[0] < 0.002 && L.every((x, i) => !i || x > L[i - 1] || x === Infinity) && L[3] < Infinity && L[4] === Infinity, `${L}`);
  /* 표시를 지워도 물은 물이고, 표시를 붙여도 열매는 열매다 */ ok.equal(v('맹물', {}, { 맹물: [{ mat: '물', fill: 1 }, {}] }), v('물', {}));
  ok.equal(v('열매', {}), Infinity);
  /* 물이 9할인 열매도 살이 선 동안은 안 흐른다. 가둔 살이 여릴수록 버티는 배수가 준다 */ const w = mk({}, pot('열매', 1)),
    k = w.all('열매')[0].k;
  ok.ok(w.T.bears(k) > 10 && w.T.fluid(k) > 0.4);
});
test('젖은 알갱이를 붙드는 힘은 크기를 열 배로 하면 십분의 일이고, 마르거나 다 잠기면 없다', () => {
  const B = (d, wet) => ((w) => w.T.binds(w.all('모래')[0].k))(mk({ 모래: sand(d) }, pot('모래', 1, { wet })));
  for (const d of [5e-5, 5e-4, 5e-3]) ok.ok(Math.abs(B(d, 0.3) / B(10 * d, 0.3) - 10) < 1e-6 && Math.abs(B(d, 0.3) / B(0.1 * d, 0.3) - 0.1) < 1e-6);
  const L = [0, 0.1, 0.3, 1].map((x) => B(5e-4, x));
  ok.ok(L[0] === 0 && L[1] > 0 && L[2] > L[1] && L[3] === 0, `${L}`);
});
