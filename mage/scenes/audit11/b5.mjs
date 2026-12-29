import { live, go, all, pos, box, rod, man, body, r, K1 } from '../laws/경우/lib.mjs';
const { force, rest } = K1;
const kinds = { 바닥: { mat: '나무', parts: [{ block: [0, 0.03, 0], h: [3, 0.03, 3] }] }, 토막: rod('굵은나무', 0.6, 0.18, { fill: 1.2 }), 쇠토막: rod('쇠', 0.6, 0.18, { fill: 0.0945 }) };
// 토막은 x 를 따라 누워 있지 않고 z 를 따라 누운 막대라 옆(x)에서 민다
go({
  토막: () => ['토막', '쇠토막'].flatMap((k) => [0.6, 0.2, 0.05].flatMap((rub) => [-0.35, -0.45].map((x) => { const w = live([{ kind: '바닥', at: { p: [0, 0, 0] } }, { kind: k, at: { p: [0, 0.06, 0] } }], { kinds, truth: { 바닥: { rub } }, people: [man(1, [x, 0.06, 0], { body, dir: [1, 0], kg: 18, tall: 1.05, strong: 3, age: 5 })], plans: { 1: [[force({ p: [0, 0.2, 0], like: k }, [1, 0, 0], 1, 6)], [rest(99)]] } }); const o = all(w, k)[0]; w.run(1); const a = pos(w, o), m = w.at(1); w.run(10); return { k, rub, x, 토막: r(pos(w, o)[0] - a[0], 3), 아이: r(w.at(1)[0] - m[0], 3), 처음: r(m[0], 3) }; }))),
  사람: () => [[63, 18], [63, 63], [18, 63]].flatMap(([a, b]) => [0.6, 0.02].flatMap((rub) => [0.3, 0.4].map((d) => { const P = (k, kg) => ({ kg, tall: kg < 30 ? 1.05 : 1.7, age: kg < 30 ? 6 : 30 }); const w = live([{ kind: '바닥', at: { p: [0, 0, 0] } }], { kinds, truth: { 바닥: { rub } }, people: [man(1, [0, 0.06, 0], { body, ...P(1, a) }), man(2, [0, 0.06, d], { body, ...P(2, b) })], plans: { 1: [[force({ face: 2, p: [0, 0.6, d] }, [0, 0, 1], 1, 4)]], 2: [] } }); w.run(10); return { 미는: a, 밀린: b, rub, d, z미는: r(w.at(1)[2], 3), z밀린: r(w.at(2)[2] - d, 3) }; }))),
});
