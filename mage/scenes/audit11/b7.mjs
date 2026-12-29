// 4 붙듦. 만든 쪽(G)이 놓은 장면이다. 감사는 이것을 믿지 말고 제 장면을 세워 견준다
// node tools/run.mjs -- node scenes/laws/경우/4-붙듦.mjs [붙든다 미끄러진다 사이에 떨어진다 발]
import { live, go, all, pos, box, man, body, submit } from '../laws/경우/lib.mjs';
const { force, go: walk, rest } = await import((process.env.ENG ?? new URL('../../engine', import.meta.url).pathname) + '/test/kit.js');
const RAD = Math.PI / 180, Z = (a) => [0, 0, Math.sin(a / 2), Math.cos(a / 2)], far = (p, q) => Math.hypot(...p.map((v, i) => v - q[i]));
// 땅에 1m 박힌 널을 deg 도로 기울이고 짐이나 사람을 놓는다. 5초(사람은 60초)에 간 거리 { 간거리, 널 }
const slope = (deg, { wet = 0, own = 0, mat = '나무', fill = 1, straw = 0, kg = 0, rub, deck = '나무' } = {}) => {
  const a = deg * RAD, n = [-Math.sin(a), Math.cos(a), 0], o = [0, 1.5 * Math.sin(a) + 0.05, 0], up = (d) => o.map((v, i) => v + n[i] * d);
  const legs = [[-1.2, -0.5], [-1.2, 0.5], [1.2, -0.5], [1.2, 0.5]].map(([s, z]) => { const l = o[1] + s * Math.sin(a) + 1; return { rod: [[s, 0.02, z], [s - Math.sin(a) * l, 0.02 - Math.cos(a) * l, z]], r: 0.05 }; });
  const at = up(0.1 + 0.02 * straw), first = [{ kind: '비탈널', at: { p: o, q: Z(a) } }, ...(straw ? [{ kind: '깔개', at: { p: up(0.1), q: Z(a) } }] : []), ...(kg ? [] : [{ kind: '짐', at: { p: at, q: Z(a) } }])];
  const w = live(first, { S: [wet ? { wet } : {}, ...(straw ? [{}] : []), own ? { wet: own } : {}], kinds: { 짐: box(mat, [0.12, 0.1, 0.12], { fill }), 깔개: box('마른풀', [0.5, 0.01, 0.4]), 비탈널: { mat: deck, parts: [{ block: [0, 0.05, 0], h: [1.5, 0.05, 0.6] }, ...legs] } }, truth: rub === undefined ? {} : { 비탈널: { rub } }, people: kg ? [man(1, at, { body, kg })] : [] });
  const b = all(w, '비탈널')[0], k = kg ? w.k(1) : all(w, '짐')[0].k, p = pos(w, k), q = pos(w, b);
  w.run(kg ? 60 : 5);
  return w.T.of(k) ? { 간거리: far(pos(w, k), p), 널: far(pos(w, b), q) } : '땅 끝까지';
};
// 미끄러지기 시작하는 기울기(도). 두 도씩 올려 본다
const first = (o) => { for (let d = 8; d <= 40; d += 2) { const r = slope(d, o); if (r === '땅 끝까지' || r.간거리 > 0.05) return d; } return '40도까지 섬'; };
const FLOUR = { of: { 전분: 0.7, 단백질: 0.12, 물: 0.12, 섬유: 0.05, 광물: 0.01 }, grain: 0.00015, leak: 0.3 }, G2 = { 가루: { mat: '낟알', flows: 1 }, 물: { mat: '물', flows: 1 } };
// 대야에서 이긴다. 돌려주는 세계에 덩이가 있다
const mash = (kind, kg, L, more = [], kinds = {}) => {
  const w = live([{ kind: '대야', at: { p: [0, 0, 0] } }, { kind, n: kg, at: { in: 0 } }, ...(L ? [{ kind: '물', n: L, at: { in: 0 } }] : []), ...more], { kinds: { ...G2, ...kinds }, truth: { 가루: FLOUR } }), o = () => all(w, kind).sort((a, b) => b.n - a.n)[0];
  submit(w, [['things.turn', o().k, { work: { knead: 4e4 * kg } }]]);
  w.run(1);
  return { w, o };
};
go({
  딴겉: () => [['쇠', '나무'], ['돌', '나무'], ['나무', '돌'], ['나무', '쇠'], ['돌', '돌'], ['쇠', '쇠']].map(([deck, mat]) => [deck + ' 비탈 위 ' + mat, '마름', first({ deck, mat, fill: mat === '쇠' ? 0.07 : 1 }), '흠뻑', first({ deck, mat, fill: mat === '쇠' ? 0.07 : 1, wet: 1, own: 1 })]),
  딴겉어른: () => ['돌', '쇠'].map((deck) => [deck, '어른 20도 마름', slope(20, { kg: 63, deck }), '젖음', slope(20, { kg: 63, deck, wet: 1 }), '32도 젖음', slope(32, { kg: 63, deck, wet: 1 })]),
  // 마른 덩이를 큰 것으로 만들어 벽에 붙인다
  마른떨어짐: () => [['가루', 0.5], ['가루', 0.3], ['흙', 0.2], ['흙', 0.12]].map(([k, L]) => { const out = []; for (const [kg, dry] of [[1, 0.9], [1, 0]]) { let hold = null, Pa, m; for (const A of [0.1, 0.05, 0.02, 0.01, 0.005, 0.002, 0.001, 0.0005, 0.0002, 0.0001, 5e-5, 2e-5, 1e-5, 5e-6, 2e-6, 1e-6, 5e-7]) { const { w, o } = mash(k, kg, L * kg, [{ kind: '돌벽', at: { p: [3, 0, 0] } }], { 돌벽: { mat: '돌', parts: [{ block: [0, 0.6, 0], h: [0.05, 0.6, 0.5] }] } }); if (dry) w.own.things.do.turn(o().k, { sere: dry }); if (!o().shape) { Pa = '덩이 아님'; break; } const h = o().shape[0].h; Pa = w.T.stands(o().k); m = w.T.kg(o().k); submit(w, [['things.move', o().k, 1, o().at, { p: [2.95 - h[0], 0.6, 0] }], ['joins.tie', { a: o().k, pa: [h[0], h[1], 0], b: all(w, '돌벽')[0].k, pb: [-0.05, 0.6 + h[1], 0], by: { glue: 1, area: A }, firm: 1 }]]); w.run(5); if (pos(w, o())[1] > 0.55) hold = A; else break; } out.push({ 마른몫: dry, kg: m, 선힘Pa: Pa, 버틴가장작은넓이: hold }); } return { k, L, out }; }),
});
