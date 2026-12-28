// 4 붙듦. 만든 쪽(G)이 놓은 장면이다. 감사는 이것을 믿지 말고 제 장면을 세워 견준다
// node tools/run.mjs -- node scenes/laws/경우/4-붙듦.mjs [붙든다 미끄러진다 사이에 떨어진다 발]
import { live, go, all, pos, box, man, body, submit } from './lib.mjs';
const { force, go: walk, rest } = await import((process.env.ENG ?? new URL('../../../engine', import.meta.url).pathname) + '/test/kit.js');
const RAD = Math.PI / 180, Z = (a) => [0, 0, Math.sin(a / 2), Math.cos(a / 2)], far = (p, q) => Math.hypot(...p.map((v, i) => v - q[i]));
// 땅에 1m 박힌 널을 deg 도로 기울이고 짐이나 사람을 놓는다. 5초(사람은 60초)에 간 거리 { 간거리, 널 }
const slope = (deg, { wet = 0, own = 0, mat = '나무', fill = 1, straw = 0, kg = 0, rub } = {}) => {
  const a = deg * RAD, n = [-Math.sin(a), Math.cos(a), 0], o = [0, 1.5 * Math.sin(a) + 0.05, 0], up = (d) => o.map((v, i) => v + n[i] * d);
  const legs = [[-1.2, -0.5], [-1.2, 0.5], [1.2, -0.5], [1.2, 0.5]].map(([s, z]) => { const l = o[1] + s * Math.sin(a) + 1; return { rod: [[s, 0.02, z], [s - Math.sin(a) * l, 0.02 - Math.cos(a) * l, z]], r: 0.05 }; });
  const at = up(0.1 + 0.02 * straw), first = [{ kind: '비탈널', at: { p: o, q: Z(a) } }, ...(straw ? [{ kind: '깔개', at: { p: up(0.1), q: Z(a) } }] : []), ...(kg ? [] : [{ kind: '짐', at: { p: at, q: Z(a) } }])];
  const w = live(first, { S: [wet ? { wet } : {}, ...(straw ? [{}] : []), own ? { wet: own } : {}], kinds: { 짐: box(mat, [0.12, 0.1, 0.12], { fill }), 깔개: box('마른풀', [0.5, 0.01, 0.4]), 비탈널: { mat: '나무', parts: [{ block: [0, 0.05, 0], h: [1.5, 0.05, 0.6] }, ...legs] } }, truth: rub === undefined ? {} : { 비탈널: { rub } }, people: kg ? [man(1, at, { body, kg })] : [] });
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
  // 손셈: 마른 나무끼리 31도, 널만 젖으면 24도, 둘 다 젖으면 17도
  붙든다: () => [['마름', {}], ['열 배 무게', { fill: 10 }], ['쇠', { mat: '쇠', fill: 0.07 }], ['돌', { mat: '돌' }], ['거친 만큼 0.06', { rub: 0.06 }], ['거친 만큼 6', { rub: 6 }]].map(([n, o]) => [n, '미끄러지기 시작하는 기울기', first(o)]).concat([['어른 28도', slope(28, { kg: 63 })], ['어른 36도', slope(36, { kg: 63 })], ['아이 28도', slope(28, { kg: 18 })]]),
  미끄러진다: () => [['널 반 젖음', { wet: 0.5 }], ['널 흠뻑', { wet: 1 }], ['둘 다 흠뻑', { wet: 1, own: 1 }], ['둘 다 흠뻑, 열 배 무게', { wet: 1, own: 1, fill: 10 }], ['널 흠뻑 + 마른 짚', { wet: 1, straw: 1 }]].map(([n, o]) => [n, '미끄러지기 시작하는 기울기', first(o)]).concat([['어른 28도 젖음', slope(28, { kg: 63, wet: 1 })], ['어른 28도 젖음 + 짚', slope(28, { kg: 63, wet: 1, straw: 1 })], ['아이 28도 젖음', slope(28, { kg: 18, wet: 1 })]]),
  사이에: () => [['가루', 1, [0, 0.1, 0.2, 0.3, 0.5, 0.7, 1, 1.5]], ['가루', 0.1, [0.01, 0.05, 0.1]], ['흙', 1, [0, 0.05, 0.12, 0.2, 0.3, 0.5]], ['재', 1, [0.2]]].flatMap(([k, kg, W]) => W.map((L) => { const { w, o } = mash(k, kg, L), q = o(); return { 무엇: k, kg, 물: L, 꼴: q.shape ? '덩이' : w.T.soaked(q.k) > 1 ? '흐름' : '부스러기', 높이: q.shape ? 2 * q.shape[0].h[1] : 0, 붙은몫: q.s.knit ?? 0, 버팀Pa: w.T.stands(q.k) }; })),
  // 이긴 덩이를 돌벽에 붙인다. 버틴 가장 작은 넓이(㎡). dry 붙이기 앞에 빠진 속의 물의 몫
  떨어진다: () => [['가루', 0.5, 0], ['가루', 0.7, 0], ['흙', 0.2, 0], ['가루', 0.7, 0.9], ['흙', 0.2, 0.9]].map(([k, L, dry]) => { let hold = null, Pa; for (const A of [0.1, 0.05, 0.02, 0.01, 0.005, 0.002, 0.001, 0.0005, 0.0002, 0.0001]) { const { w, o } = mash(k, 1, L, [{ kind: '돌벽', at: { p: [3, 0, 0] } }], { 돌벽: { mat: '돌', parts: [{ block: [0, 0.6, 0], h: [0.05, 0.6, 0.5] }] } }); if (dry) w.own.things.do.turn(o().k, { sere: dry }); const h = o().shape[0].h; Pa = w.T.stands(o().k); submit(w, [['things.move', o().k, 1, o().at, { p: [2.95 - h[0], 0.6, 0] }], ['joins.tie', { a: o().k, pa: [h[0], h[1], 0], b: all(w, '돌벽')[0].k, pb: [-0.05, 0.6 + h[1], 0], by: { glue: 1, area: A }, firm: 1 }]]); w.run(5); if (pos(w, o())[1] > 0.55) hold = A; else break; } return { 무엇: k, 물: L, 마른몫: dry, 선힘Pa: Pa, 버틴가장작은넓이: hold }; }),
  // 발도 겉이다. 거친 만큼이 rub 인 바닥에서 3초 걷기 · 무거운 돌 밀기
  발: () => [6, 0.6, 0.1, 0.05, 0.02, 0.005].map((rub) => { const floor = { 바닥: { mat: '나무', parts: [{ block: [0, 0.03, 0], h: [2, 0.03, 1.5] }] } }, w = live([{ kind: '바닥', at: { p: [0, 0, 0] } }], { kinds: floor, truth: { 바닥: { rub } }, people: [man(1, [-1.8, 0.06, 0], { body, dir: [1, 0] })], plans: { 1: [[walk([1.8, 0.06, 0])], [rest(999)]] } }), p = pos(w, w.k(1)); w.run(3); const v = live([{ kind: '바닥', at: { p: [0, 0, 0] } }, { kind: '큰돌', at: { p: [0.9, 0.06, 0] } }], { kinds: { ...floor, 큰돌: box('돌', [0.3, 0.35, 0.3]) }, truth: { 바닥: { rub }, 큰돌: { rub: 6 } }, people: [man(1, [0.1, 0.06, 0], { body, dir: [1, 0] })], plans: { 1: [[force({ p: [0.9, 0.06, 0], like: '큰돌', at: [0.6, 0.6, 0] }, [1, 0, 0], 0.6, 5)], [rest(99)]] } }), s = pos(v, all(v, '큰돌')[0]), q = pos(v, v.k(1)); v.run(6); return { 거친만큼: rub, '3초에 걸은 m': far(pos(w, w.k(1)), p), '민 돌이 간 m': far(pos(v, all(v, '큰돌')[0]), s), '민 사람이 물러난 m': far(pos(v, v.k(1)), q) }; }),
});
