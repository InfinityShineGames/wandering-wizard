// 물건의 이름을 모두 뜻 없는 글자로 바꾼 세계가 본디 세계와 같은 여섯 시간을 사는가. 재는 법은 namesake.js, 표시를 지우는 짝은 marks.test.js
import test from 'node:test';
import ok from 'node:assert/strict';
import { apart, base, blank, lived, place, rename } from './namesake.js';
/* 지키는 시험: 아래 둘이 빈 하루를 비교하지 않게 */
test('본디 세계의 사람이 그동안 무엇이든 한다', () => {
  ok.ok(new Set(base().filter((s) => /"do":"(join|gulp|pose|force)"/.test(s))).size >= 5, base().join('\n').slice(0, 2000));
});
/* 지키는 시험: 자가 살아 있는지 본다 */
test('까닭을 바꾸면 달라진다(재는 자가 살아 있다): 마의 물기를 없앤 세계', () => {
  const L = place(),
    of = { ...L.truth.kinds.마.of, 물: 0.1, 셀룰로스: 0.6 };
  ok.notEqual(apart(lived({ known: L.known, truth: { ...L.truth, kinds: { ...L.truth.kinds, 마: { ...L.truth.kinds.마, of } } } })), '같다');
});
/* 지키는 시험: 이름을 읽어 달라지는 줄이 도로 들어오면 떨어진다 */
test('물건의 이름을 모두 뜻 없는 글자로 바꿔도 같은 여섯 시간을 산다', () => {
  const L = place(),
    M = blank(L);
  ok.equal(apart(lived(rename(L, M), M)), '같다');
});
