// 5 흐름
import { live, go, all, pos, submit, box, rod, tub, man, body, bod, wounds, now, r, heat, ground, cell, K1, lost } from '../laws/경우/lib.mjs';
const { rest } = K1;
const kinds = {
  벽x: box('나무', [1.6, 1.2, 0.05]), 벽z: box('나무', [0.05, 1.2, 1.5]), 문벽: box('나무', [0.6, 1.2, 0.05]), 문: box('나무', [0.4, 1.2, 0.05]), 지붕: box('나무', [1.7, 0.03, 1.7]), 장작: rod('나무', 0.5, 0.04), 숯덩이: box('숯', [0.06, 0.04, 0.06]),
  걸대: { mat: '돌', parts: [{ rod: [[0, -1, 0], [0, 1.5, 0]], r: 0.04 }, { rod: [[0, 1.45, 0], [0, 1.45, 0.6]], r: 0.02 }] }, 돌벽: box('돌', [0.05, 0.6, 1.5]), 고기: { mat: '날것', parts: [{ block: [0, 0.03, 0], h: [0.05, 0.03, 0.05] }] }, 발: { mat: '돌', parts: [{ block: [0, 0.6, 0], h: [0.02, 0.6, 1.5], fill: 0.4 }, ...[-1.4, 1.4].map((z) => ({ rod: [[0, -1, z], [0, 1.2, z]], r: 0.03, mat: '돌' }))] }, 대야꼴: { mat: '나무', holds: 9, opens: 1, parts: tub([0.15, 0.05, 0.15], 0.008) }, 등잔대: box('돌', [0.05, 0.02, 0.05]),
};
const MEAT = { of: { 물: 0.7, 단백질: 0.2, 기름: 0.09, 광물: 0.01 }, leak: 0.3 };
// 안쪽 3 × 3 × 2.4m 방. door 1 열림 0 닫힘
const room = (door) => [{ kind: '벽x', at: { p: [0, 0, -1.55] } }, { kind: '벽z', at: { p: [-1.55, 0, 0] } }, { kind: '벽z', at: { p: [1.55, 0, 0] } }, { kind: '문벽', at: { p: [-1, 0, 1.55] } }, { kind: '문벽', at: { p: [1, 0, 1.55] } }, { kind: '지붕', at: { p: [0, 2.4, 0] } }, ...(door ? [] : [{ kind: '문', at: { p: [0, 0, 1.55] } }])];
const air = (w, p) => { const a = w.bench.from.air(p); return [r(a.T, 3), r(a.v, 2), a.o2 === undefined ? '' : r(a.o2, 3)]; };
const box5 = (g) => [{ kind: '돌밑', at: { p: [0, 0, 0] } }, ...[[-1, 0], [1, 0]].map(([a]) => ({ kind: '돌옆', at: { p: [a * 0.275, 0.05, 0] } })), ...[-1, 1].map((a) => ({ kind: '돌앞', at: { p: [0, 0.05, a * 0.275] } })), { kind: '돌뚜껑', at: { p: [g ? 0.3 : 0, 0.55, 0] } }];
const bk = { 돌밑: box('돌', [0.3, 0.025, 0.3]), 돌옆: box('돌', [0.025, 0.25, 0.3]), 돌앞: box('돌', [0.25, 0.25, 0.025]), 돌뚜껑: box('돌', [0.3, 0.025, 0.3]) };
// 5 누름 · 실려 간다: 불 피운 방의 연기가 어디 있나(안 위·아래, 문 밖 위·아래), 문 닫은 방의 썩은 고기
for (const [what, S, fire] of [['불', [{}, {}, {}], 1], ['썩은고기', [{ rot: 0.6 }], 0]]) for (const door of [1, 0]) {
  const R = room(door), F = fire ? [{ kind: '장작', at: { p: [0, 0, 0] } }, { kind: '장작', at: { p: [0.09, 0, 0] } }, { kind: '장작', at: { p: [0.045, 0.08, 0] } }] : [{ kind: '고기', at: { p: [0, 0, 0] } }];
  const w = live([...R, ...F], { S: [...R.map(() => ({})), ...S], h: 12, wind: 0.5, T: 5, kinds, truth: { 고기: MEAT }, light: fire ? [['장작', 0], ['장작', 1], ['장작', 2]] : [], people: [man(1, [9, 0, 9])], plans: { 1: [[rest(1e6)]] } });
  for (const m of [2, 10, 60]) { w.run(m * 60 - (w.own.time.read.now() - 12 * 3600)); console.log(what, door ? '문 열림' : '닫힘', m, '분', JSON.stringify([[0, 2.0, -1], [0, 0.3, -1], [0, 2.0, 2], [0, 0.3, 2]].map((p) => [p.join(), r(w.bench.from.air(p).T, 3), w.bench.from.scents.at(p, w.k(1))]), (a, v) => r(v, 3))); }
}
