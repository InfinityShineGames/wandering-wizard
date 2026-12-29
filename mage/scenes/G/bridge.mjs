// 감은 끈(물음 39): 두 번 감은 끈 둘에 매달린 가로대 위를 걷는다. 버티는 힘은 끝을 무는 힘의 마흔다섯 배이고, 널과 가로대의 무게가 벌써 146N씩 걸려 있다. node bridge.mjs 3.5 5.5 7.5 9.5
// 2026-12-29에 돌린 값: 3.5(157N) 어른 · 아이 다 떨어짐 / 5.5(247N) · 7.5(337N) 어른만 떨어짐 / 9.5(427N) 다 건넘
import { world, man, go, rest } from '../../engine/test/kit.js';
import { more } from '../../engine/test/tools.js';
const N = 32;
const gap = { y: Array.from({ length: N * N }, (_, i) => (Math.abs(((i % N) + 0.5) * 0.5 - 8) < 1 ? -160 : 0)) };
const more2 = { ...more, kinds: { ...more.kinds, 반널: { mat: '나무', parts: [{ block: [0, 0.03, 0], h: [1, 0.03, 0.3] }] }, 깊은기둥: { mat: '나무', parts: [{ rod: [[0, -0.8, 0], [0, 1.55, 0]], r: 0.08 }] }, 가로대: { mat: '나무', parts: [{ block: [0, 0.05, 0], h: [0.1, 0.05, 0.5] }] } } };
const run = (x, pull) => {
  const joins = [-0.42, 0.42].map((z, i) => ({ a: i, pa: [0.08, 1.55, 0], b: 2, pb: [-0.1, 0.05, z], by: { k: 5 + i, turns: 2 } })),
    w = world([man(1, [-3, 0, 0], x)], [{ kind: '깊은기둥', at: { p: [0, -1.6, -0.42] } }, { kind: '깊은기둥', at: { p: [0, -1.6, 0.42] } }, { kind: '가로대', at: { p: [0.18, -0.1, 0] } }, { kind: '반널', at: { p: [-0.83, 0, 0] } }, { kind: '반널', at: { p: [1.19, 0, 0] } }, { kind: '끈', at: { hung: 0, p: [0.08, -0.05, -0.42] } }, { kind: '끈', at: { hung: 1, p: [0.08, -0.05, 0.42] } }], { 1: [[rest(3), go([3, 0, 0])], [rest(9000)]] }, { more: { ...more2, joins, top: { joins: [pull, pull] } }, ground: gap });
  const F = w.bench.from.bound(w.own.joins.read.all()[0]).F;
  w.run(14);
  return `F ${F.toFixed(0)} 끝 x ${w.at(1)[0].toFixed(2)} y ${w.at(1)[1].toFixed(2)} 이음 ${w.own.joins.read.all().length}`;
};
const kid = { tall: 1.1, kg: 18, strong: 3, age: 6 };
for (const pull of process.argv.slice(2).map(Number)) console.log('pull', pull, '어른:', run({}, pull), '| 아이:', run(kid, pull));
