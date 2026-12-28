// 큰 법칙 4 붙듦의 경우(docs/BIG.md). 맞닿은 겉은 닿은 넓이와 누르는 힘과 사이에 낀 것만큼 붙들고, 그보다 세게 당기면 떨어진다
// @kind 까닭을 뒤집은 짝: 사이에 낀 물의 양만, 붙는 성분만, 알갱이만, 전체의 양만 바꾼다
import test from 'node:test';
import ok from 'node:assert/strict';
import { yard, one, live } from './yard.js';
const near = (a, b, e = 1e-6) => ok.ok(Math.abs(a - b) <= e, `${a} ${b}`);
// 대야에 가루와 물을 넣고 이긴다. by 가 J 면 일을 바로 건네고, 사람이면 맨손으로 더 할 일이 없을 때까지 누른다. 나온 것의 꼴 { form, high, Pa, knit, sec }
const mash = (kind, n, water, { land = 'sky', s = {}, J = 4e4 * n, hand, kinds } = {}) => {
  const sea = land === 'sky' ? '물' : '샘물',
    push = { act: { do: 'force', with: null, on: { p: [0, 0, 0], like: kind }, dir: [0, -1, 0], size: 1 }, till: { give: 0 }, for: 3000 },
    w = live(yard(land, { kinds, first: [{ kind: '대야', at: { p: [0, 0, 0] } }, { kind, n, at: { in: 0 }, s }, ...(water ? [{ kind: sea, n: water, at: { in: 0 } }] : [])], people: hand ? [one(1, [0, 0, 0.6], { dir: [0, -1] })] : [] }), { plans: hand ? { 1: [[push, { act: { do: 'rest' }, for: 9 }]] } : {} }),
    kg = w.kg();
  if (!hand) w.bench.sub.submit([['things.turn', w.all(kind)[0].k, { work: { knead: J } }]], 0, '대역');
  w.run(hand ? 3100 : 1);
  near(w.kg(), kg);
  const o = w.all(kind)[0],
    knit = o.s.knit ?? 0;
  /* 섰으면 덩이다. 안 선 것 가운데 물이 속을 다 불리고도 남았으면 흐르고, 물이 모자라 드문드문 붙었으면 부스러진다 */ return { form: o.shape ? '선다' : w.T.soaked(o.k) > 1 ? '흐른다' : '부스러진다', high: o.shape ? 2 * o.shape[0].h[1] : 0, Pa: w.T.stands(o.k), knit, sec: hand ? w.did(1).find((d) => d.do === 'force').sec : 0 };
};
const FLOUR = { s: { fine: 126700 } },
  SOIL = { land: 'hill' };
test('사이에 낀 것만 바꾼다: 밀가루 1kg에 물을 0.1, 0.5, 1kg. 부스러지고, 덩이로 서고, 흐른다. 흙도 같은 식이다', () => {
  for (const hand of [0, 1]) {
    const f = [0, 0.1, 0.5, 1].map((w) => mash('밀', 1, w, { ...FLOUR, hand })),
      e = [0, 0.05, 0.2, 0.5].map((w) => mash('흙', 1, w, { ...SOIL, hand })),
      say = JSON.stringify([f, e]);
    for (const L of [f, e])
      ok.deepEqual(
        L.map((o) => o.form),
        ['부스러진다', '부스러진다', '선다', '흐른다'],
        say,
      );
    /* 손으로 1kg을 이기는 데 십 분에서 반 시간이다 */ if (hand) ok.ok([f[2], e[2]].every((o) => o.sec > 600 && o.sec < 1800), say);
  }
});
test('붙은 힘은 물이 느는 대로 이어져 세지다가 알맞은 데서 가장 세고, 그 뒤로 이어져 물러진다. 어느 물에서 갑자기 바뀌지 않는다', () => {
  for (const [kind, o, most] of [
    ['밀', FLOUR, 1.2],
    ['흙', SOIL, 0.6],
  ]) {
    const L = Array.from({ length: 31 }, (_, i) => mash(kind, 1, (most * i) / 30, o)),
      P = L.map((q) => q.Pa),
      top = P.indexOf(Math.max(...P)),
      say = kind + JSON.stringify(L.map((q) => [q.form, Math.round(q.Pa)]));
    /* 오르막과 내리막이 하나씩이다 */ ok.ok(P.every((v, i) => !i || (i <= top ? v >= P[i - 1] : v <= P[i - 1])), say);
    /* 가장 많이 뛴 두 눈금 사이를 잘게 나누면 뛴 만큼도 잘아진다 */ const at = P.reduce((s, v, i) => (i && Math.abs(v - P[i - 1]) > Math.abs(P[s] - P[s - 1]) ? i : s), 1),
      F = Array.from({ length: 9 }, (_, i) => mash(kind, 1, (most * (at - 1 + i / 8)) / 30, o).Pa),
      jump = Math.max(...F.map((v, i) => (i ? Math.abs(v - F[i - 1]) : 0)));
    ok.ok(jump < 0.4 * Math.abs(P[at] - P[at - 1]), `${kind} ${F}`);
    /* 부스러지다가, 서다가, 흐른다. 차례가 섞이지 않는다 */ ok.match(L.map((q) => q.form[0]).join(''), /^부+선+흐+$/, say);
  }
});
test('양을 열 배로, 십분의 일로 해도 단단함은 같고 큰 덩이만 제 무게에 퍼진다', () => {
  /* 대야가 넘치지 않는 만큼까지 */ const L = [0.03, 0.3, 3].map((n) => mash('밀', n, 0.75 * n, FLOUR)),
    say = JSON.stringify(L);
  for (const o of L) ok.ok(o.form === '선다' && Math.abs(o.Pa / L[1].Pa - 1) < 1e-3, say);
  /* 부피가 열 배면 키는 2.15배다. 0.3kg까지는 그렇고 3kg은 못 미친다 */ near(L[1].high / L[0].high, 2.154, 0.02);
  ok.ok(L[2].high < 1.8 * L[1].high, say);
});
test('붙는 성분이 없거나 껍질에 갇혀 있으면 물이 알맞아도 안 붙는다', () => {
  ok.equal(mash('재', 1, 0.2, SOIL).knit, 0);
  /* 통밀 낟알 */ ok.equal(mash('밀', 1, 0.5).form, '부스러진다');
  ok.ok(mash('밀', 1, 0.5).knit < 0.5 * mash('밀', 1, 0.5, FLOUR).knit);
});
