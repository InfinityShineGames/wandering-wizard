// 규칙은 모든 땅에서 하나다. 땅마다 다를 수 있는 것은 땅의 생김 · 날씨 · 거기 있는 재료와 사람뿐이고, 법칙이 읽는 수는 어느 땅에서나 같다
import test from 'node:test';
import ok from 'node:assert/strict';
import { load, LAND_NAMES } from '../0-land/load.js';
import { yard, live } from './yard.js';
const L = Object.fromEntries(LAND_NAMES.map((n) => [n, load(n)]));
// 이름이 같으면 겉도 속도 같다
const one = (what, of) => {
  const S = {};
  for (const l of LAND_NAMES) for (const [n, v] of Object.entries(of(L[l]))) (S[n] ??= {})[l] = JSON.stringify(v);
  for (const n in S) ok.equal(new Set(Object.values(S[n])).size, 1, `${what} ${n}: ${Object.entries(S[n]).map((x) => x.join(' ')).join('\n')}`);
};
test('같은 이름의 재질과 물건은 어느 땅에서나 같다', () => {
  one('재질', (l) => l.truth.mats);
  one('성분', (l) => l.truth.stuff);
  one('물건의 겉', (l) => l.known.kinds);
  one('물건의 속', (l) => l.truth.kinds);
  one('맨손과 재', (l) => ({ bare: l.truth.bare, ash: l.truth.ash, dung: l.truth.dung, why: l.truth.why, skills: l.truth.skills }));
});
export { yard, live };
