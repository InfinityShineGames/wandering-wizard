import { live, go, all, pos, box, man, body, bod, now, r, K1 } from '../laws/경우/lib.mjs';
const { force, rest } = K1;
const floor = { 바닥: { mat: '나무', parts: [{ block: [0, 0.03, 0], h: [3, 0.03, 3] }] }, 큰돌: box('돌', [0.3, 0.35, 0.3]) };
go({
  아이: () => [[18, 1.05, 3, 0.35, 0.4], [18, 1.05, 3, 0.42, 0.5], [18, 1.05, 3, 0.3, 0.5], [18, 1.75, 13, 0.1, 0.6], [63, 1.75, 3, 0.1, 0.6], [30, 1.3, 6, 0.3, 0.6]].map(([kg, tall, strong, x, hy]) => { const v = live([{ kind: '바닥', at: { p: [0, 0, 0] } }, { kind: '큰돌', at: { p: [0.9, 0.06, 0] } }], { kinds: floor, truth: { 바닥: { rub: 0.005 }, 큰돌: { rub: 6 } }, people: [man(1, [x, 0.06, 0], { body, dir: [1, 0], kg, tall, strong, age: kg < 40 ? 6 : 30 })], plans: { 1: [[force({ p: [0.9, 0.06, 0], like: '큰돌', at: [0.6, hy, 0] }, [1, 0, 0], 0.6, 5)], [rest(99)]] } }); const q = pos(v, v.k(1)); v.run(2); let P = null; const st = all(v, '큰돌')[0]; try { P = v.bench.from.pushes?.(st.k).map((p) => ({ F: p.F, lost: p.lost })); } catch (e) { P = 'x'; } const on = bod(v, 1).hands?.on; v.run(6); return { kg, tall, strong, x, hy, 물러남: r(pos(v, v.k(1))[0] - q[0], 3), 미는: P, 손닿음: on !== undefined && on !== null, felt: bod(v, 1).felt }; }),
});
