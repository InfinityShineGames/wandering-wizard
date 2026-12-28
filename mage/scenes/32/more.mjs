// 덩이가 가는 막대를 지나가는 굵기의 경계, 걸친 널 위에 떨어진 것, 든 채 잠든 이
import { world, man, rest, grip, go } from '../../engine/test/kit.js';
import { more } from '../../engine/test/tools.js';
const L = 2;
const fall = ({ kg, h, r, kind, size = 0.1, dz = 0 }) => {
  const K = { ...more.kinds, B: { mat: '나무', parts: [{ rod: [[-L / 2, r, 0], [L / 2, r, 0]], r }] }, N: { mat: '나무', parts: [{ block: [0, r, 0], h: [L / 2, r, 0.2] }] }, S: { mat: '돌', parts: [{ block: [0, 0.4, 0], h: [0.05, 0.4, 0.3] }] }, W: { mat: '돌', parts: [{ block: [0, size, 0], h: [size, size, size] }], fill: kg / (8 * size ** 3 * 2500) } };
  const w = world([man(1, [0, 0, 5])], [{ kind: 'S', at: { p: [-0.95, 0, 0] } }, { kind: 'S', at: { p: [0.95, 0, 0] } }, { kind, at: { p: [0, 0.8, 0] } }, { kind: 'W', at: { p: [3, 0, 0] } }], { 1: [[rest(1000)]] }, { more: { ...more, kinds: K } });
  const o = w.T.all().find((x) => x.kind === 'W'); w.run(1);
  w.bench.sub.submit([['things.move', o.k, 1, w.T.of(o.k).at, { p: [0, 0.8 + 2 * r + h, dz] }]]); w.run(8);
  const p = w.show('W')[0][1].p; return { p, n: w.T.all().filter((x) => x.kind === kind).length };
};
for (const size of [0.05, 0.1, 0.15, 0.2, 0.3]) console.log('덩이 한 변', 2 * size, [0.01, 0.02, 0.035, 0.05, 0.07, 0.1, 0.14].map((r) => { const v = fall({ kg: 20, h: 0.5, r, kind: 'B', size }); return '지름' + (200 * r).toFixed(0) + 'cm:' + (Math.abs(v.p[2]) < 0.011 && v.p[1] < 0.3 ? '지나감' : v.p[1] > 0.7 ? '얹힘' : '굴러떨어짐') + (v.n > 1 ? '·부러짐' : ''); }).join(' '));
for (const th of [0.01, 0.015, 0.025]) for (const kg of [10, 30, 60]) { const Z = (0.4 * (2 * th) ** 2) / 6, Pc = (34e6 * Z * 4) / 1.9, I = Z * th, U = (Pc ** 2 * 1.9 ** 3) / (96 * 9e9 * I); console.log('널 두께', 2 * th, 'kg', kg, '손셈 정적', (Pc / 9.8).toFixed(0) + 'kg', '부러지는 일', U.toFixed(0) + 'J', [0.5, 1, 2, 4].map((h) => `${(kg * 9.8 * h).toFixed(0)}J:${fall({ kg, h, r: th, kind: 'N' }).n > 1 ? '부러짐' : '멀쩡'}`).join(' ')); }
const w = world([man(1, [-1.8, 0, 0]), man(2, [1.8, 0, 0])], [{ kind: '서까래', at: { p: [0, 0, 0.5] } }], Object.fromEntries([1, 2].map((k) => [k, [[grip([0, 0, 0.5], '서까래', 1, {}), rest(500)]]])), { more });
const take = (x) => ({ act: { do: 'join', how: 'grip', what: { p: [0, 0, 0.5], like: '서까래', at: [x, 0.14, 0.5] }, n: 1 }, till: { give: 1 }, for: 30 });
for (const strong of [12, 5]) { const w = world([man(1, [-1.8, 0, 0], { strong }), man(2, [1.8, 0, 0], { strong })], [{ kind: '서까래', at: { p: [0, 0, 0.5] } }], { 1: [[take(-1.8), rest(500)]], 2: [[take(1.8), rest(500)]] }, { more }); w.run(8); const s = () => JSON.stringify(w.show('서까래')[0][1]); const a = s(); try { w.bench.sub.submit([['bodies.sleep', w.k(2), w.own.time.read.now()]]); } catch (e) { console.log('잠 제출 못함', e.message.slice(0, 80)); } w.run(10); console.log('힘', strong, '잠들기 앞', a, '뒤', s(), w.own.bodies.read.of(w.k(2)).asleep); }
