// 흐르나 · 묻나 · 쏟아지나는 표시가 아니라 조각의 크기 · 붙은 힘 · 끈끈함에서 나온다(docs/FLOW.md)
// @kind 까닭을 뒤집은 짝: 알갱이의 크기, 물기, 언 만큼, 붙은 힘만 바꾼다. 까닭마다 열 배(10)와 십분의 일(0.1)을 다 돌린다
import test from 'node:test';
import ok from 'node:assert/strict';
import { yard, live, one } from './yard.js';
import { make as tip } from '../2-law/tip.js';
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
// 젖은 알갱이 1kg 곁의 덩이에 세 분 뒤 묻은 g
const stuck = (d, wet, host = {}) => {
  const w = mk({ 모래: sand(d), 덩이: [{ mat: '돌', parts: [{ block: [0, 0.05, 0], h: [0.05, 0.05, 0.05] }], ...host }, {}] }, [...pot('모래', 1, { wet }), { kind: '덩이', at: { in: 0 } }]);
  w.run(180);
  return w.T.kept(w.all('덩이')[0].k).reduce((s, o) => (o.at.smear !== undefined ? s + 1000 * o.n : s), 0);
};
test('묻는 켜는 알갱이의 크기에서 나온다: 크기를 열 배, 십분의 일로 하면 켜의 두께가 따라가고, 물이 당기는 힘보다 무거운 자갈은 도로 떨어진다', () => {
  const L = [0.1, 1, 3, 6, 10, 100].map((m) => stuck(5e-4 * m, 1));
  ok.ok(L[0] > 0.1 && L[1] > 4 * L[0] && L[2] > L[3] && L[3] > 0 && L[4] === 0 && L[5] === 0, `${L}`);
  const W = [0, 0.1, 0.3, 0.6, 0.8, 1].map((x) => stuck(5e-4, x));
  ok.ok(W[0] === 0 && W[1] === 0 && W[3] > 0 && W[4] > W[3] && W[5] > W[4], `${W}`);
});
test('제 조각이 켜보다 여리게 붙은 것은 켜를 지니지 못하고, 표시를 붙이고 떼는 것은 아무것도 안 바꾼다', () => {
  const w = mk({ 모래: sand(5e-4) }, [...pot('모래', 1, { wet: 1 }), { kind: '재', n: 1, at: { in: 0 } }]);
  w.run(180);
  for (const o of w.T.all()) ok.ok(o.at.smear === undefined || o.at.smear === w.all('대야')[0].k);
  ok.equal(stuck(5e-4, 1, { flows: 1 }), stuck(5e-4, 1));
});
// 40cm 단의 끝에 5kg을 반 넘게 걸쳐 놓는다. 한 몸이면 기울어 떨어지고, 낱낱이면 걸친 채로 있다. 돌려주는 것은 여섯 초 뒤의 높이
const edge = (kind, s, d = 5e-4) => {
  const w = mk({ 모래: sand(d), 단: [{ mat: '돌', parts: [{ block: [0, 0.4, 0], h: [0.2, 0.4, 0.2] }] }, {}] }, [{ kind: '단', at: { p: [0, 0, 0] } }, { kind, n: 5, at: { p: [0.23, 0.8, 0] }, s }]);
  w.run(6);
  return w.T.at(w.all(kind)[0].k, 0).p[1];
};
test('한 몸으로 넘어지나는 붙은 힘이 제 무게를 버티나에서 나온다: 젖은 흙과 얼음은 넘어지고, 마르거나 다 잠기거나 알갱이가 굵으면 아니다', () => {
  const falls = (...a) => edge(...a) < 0.5,
    G = [0.1, 1, 10, 100].map((m) => falls('모래', { wet: 0.3 }, 5e-4 * m)),
    W = [0, 0.1, 0.3, 1].map((wet) => falls('모래', { wet }));
  ok.deepEqual(G, [true, true, false, false]);
  ok.deepEqual(W, [false, false, true, false]);
  ok.ok(falls('물', { heat: -5, thaw: -334000 }));
});
// 20cm 네모 병. 위에 너비 gap 의 틈이 있다
const jar = (gap) => {
  const t = 0.01,
    H = 0.1,
    e = (H - gap / 2) / 2,
    side = (p, h) => ({ block: p, h });
  return [{ mat: '나무', parts: [side([0, t, 0], [H, t, H]), side([0, H, H - t], [H, H, t]), side([0, H, t - H], [H, H, t]), side([H - t, H, 0], [t, H, H]), side([t - H, H, 0], [t, H, H]), ...(gap < 2 * H ? [side([H - e, 2 * H - t, 0], [e, t, H]), side([e - H, 2 * H - t, 0], [e, t, H])] : [])] }, {}];
};
// n 을 담아 deg 만큼 기울이면 그 자리에서 나오는 만큼. fell 이면 그만큼 떨어져 선 것이다
const tilt = (kind, n, deg, { s = {}, d = 5e-4, gap = 0.2, fell = 0, visc } = {}) => {
  const w = mk({ 병: jar(gap), 모래: sand(d), 감자: [{ mat: '날것', parts: [{ block: [0, 0.02, 0], h: [0.02, 0.02, 0.02] }] }, {}] }, [{ kind: '병', at: { p: [0, 0, 0] } }, { kind, n, at: { in: 0 }, s }]),
    o = w.all('병')[0],
    a = (deg * Math.PI) / 360;
  w.bench.sub.submit([['things.move', o.k, 1, o.at, { p: [0, 0.3, 0], q: [0, 0, Math.sin(a), Math.cos(a)] }]], 0, '대역');
  let out = 0;
  tip({ things: visc === undefined ? w.T : { ...w.T, visc: () => visc }, bodies: { of: () => null }, time: { now: () => 0 } }, (L) => L.forEach((x) => (out += x[2]))).run([{ k: o.k, from: fell ? { falls: 1, way: [[0, 0.3 + fell, 0], [0, 0.3, 0]] } : {} }]);
  return out;
};
test('기울이면 넘친 만큼만 나온다. 개수로 세는 것도 재는 것도 같고, 온전한 것은 하나씩이다', () => {
  for (const [kind, n] of [['물', 4.6], ['모래', 5], ['감자', 70]]) {
    const L = [0, 40, 50, 60, 95].map((deg) => tilt(kind, n, deg) / n);
    ok.ok(L[0] === 0 && L.every((v, i) => !i || v >= L[i - 1]) && L[2] > 0 && L[2] < 0.6 && L[3] > L[2] && L[3] < 1 && L[4] > 0.999, `${kind} ${L}`);
  }
  ok.ok(Number.isInteger(tilt('감자', 70, 50)));
});
test('좁은 틈으로 나오나는 조각의 크기와 붙은 힘에서 나온다: 크기를 열 배, 십분의 일로, 물기를 0 · 0.1 · 0.3 · 1로', () => {
  const out = (wet) => [0.1, 1, 10, 100].map((m) => tilt('모래', 3, 180, { s: { wet }, d: 5e-4 * m, gap: 0.015 }) / 3);
  /* 마른 것과 다 잠긴 것은 틈보다 잘면 다 나온다. 5cm 자갈은 안 나온다 */ for (const wet of [0, 1]) ok.deepEqual(out(wet), [1, 1, 1, 0]);
  /* 축축하면 잔 것이 서로 붙어 틈에 걸친다 */ for (const wet of [0.1, 0.3]) ok.deepEqual(out(wet), [0, 0, 1, 0]);
  /* 틈을 넓히면 자갈도 나온다 */ ok.equal(tilt('모래', 3, 180, { d: 0.05, gap: 0.08 }), 3);
  ok.equal(tilt('물', 3, 180, { gap: 0.015 }), 3);
  ok.equal(tilt('물', 3, 180, { gap: 0.015, s: { heat: 0, thaw: -334000 } }), 0);
});
test('떨어져 멎을 때 솟아 넘치는 만큼은 끈끈함에서 나온다. 가루는 안 솟는다', () => {
  /* 끈끈함만 바꾼 물: 0.001 · 0.1 · 1 · 10 · 1000 Pa·s */ const L = [1e-3, 0.1, 1, 10, 1e3].map((visc) => tilt('물', 4.6, 0, { fell: 1, visc }));
  ok.ok(L[0] > 0 && L.every((x, i) => !i || x <= L[i - 1]) && L[1] < L[0] && L[2] < L[1] && L[4] === 0, `${L}`);
  ok.equal(tilt('모래', 5, 0, { fell: 1 }), 0);
});
// 앞의 대야에 든 kind 를 열 초 삼키고 나서 배에 든 kg
const gulps = (kind, { s = {}, d, kinds = {}, n = 1, n0 = 1 } = {}) => {
  const at = { p: [0, 0, 0.5], like: kind },
    w = mk({ 모래: sand(d ?? 5e-4), ...kinds }, [{ kind: '대야', at: { p: [0, 0, 0.5] } }, { kind, n: n0, at: { in: 0 }, s }], { people: [one(1, [0, 0, 0], { body: { hunger: 90, thirst: 90 } })] }, { plans: { 1: [[{ act: { do: 'gulp', what: at, n }, for: 10 }]] } });
  w.run(11);
  return w.T.gut(w.k(1)).filter((o) => o.kind === kind).reduce((a, o) => a + w.T.kg(o.k), 0);
};
test('삼키는 빠르기는 끈끈함에서, 삼킬 수 있나는 조각의 크기와 단단함에서 나온다', () => {
  /* 물을 언 만큼 끈끈하게 한다: 끈끈함 0.001 · 0.036 · 1쯤 · 100쯤 */ const L = [0, 0.5, 0.581, 0.5982].map((x) => gulps('물', { s: { heat: x ? 0 : 20, thaw: -334000 * x } }));
  ok.ok(L[0] > 0.5 && L[1] > 0.9 * L[0] && L[2] < 0.8 * L[1] && L[2] > 0.2 * L[1] && L[3] < 0.2 * L[0] && L[3] > 0, `${L}`);
  /* 알갱이를 열 배(10)와 십분의 일(0.1)로: 잔 것은 씹어 넘기고 5cm 자갈은 못 넘긴다 */ const G = [0.1, 1, 10, 130].map((m) => gulps('모래', { d: 5e-4 * m }));
  ok.ok(G[0] > 0 && Math.abs(G[1] - G[0]) < 1e-6 && G[2] > 0 && G[3] === 0, `${G}`);
});
test('한 손에 드는 무게는 그 사람의 힘에서 나온다: 힘을 열 배, 십분의 일로', () => {
  /* 돌 하나를 쥐고 또 하나를 쥔다. 하나를 한 손에 들 수 있어야 둘을 든다 */ const two = (kg, strong) => {
    const h = Math.cbrt(kg / 2500) / 2,
      a = [[-0.3, 0, 0.4], [0.3, 0, 0.4]],
      w = mk({ 덩이: [{ mat: '돌', parts: [{ block: [0, h, 0], h: [h, h, h] }] }, {}], 단: [{ mat: '나무', parts: [{ block: [0, 0.35, 0], h: [0.12, 0.35, 0.12] }] }, {}] }, a.flatMap((p) => [{ kind: '단', at: { p } }, { kind: '덩이', at: { p: [p[0], 0.7, p[2]] } }]), { people: [one(1, [0, 0, 0], { strong })] }, { plans: { 1: [a.map((p) => ({ act: { do: 'join', how: 'grip', what: { p: [p[0], 0.7, p[2]], like: '덩이' }, n: 1 }, for: 3 }))] } });
    w.run(12);
    return w.T.held(w.k(1)).reduce((s, o) => s + o.n, 0);
  };
  ok.deepEqual([1.2, 12, 120].map((strong) => two(6, strong)), [0, 2, 2]);
  ok.deepEqual([12, 24].map((strong) => two(12, strong)), [1, 2]);
});
