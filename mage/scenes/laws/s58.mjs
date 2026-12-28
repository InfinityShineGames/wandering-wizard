// 법칙 153 의 장면. node scenes/laws/s58.mjs [이름 …]  넣은 엔진과 뺀 엔진(/tmp/s58/no153)에서 같은 것을 돌린다
import { scene, ground } from '../../engine/test/kit4.js';
import { man, go, pose, rest, tub, force } from '../../engine/test/kit.js';
const r2 = (p) => p.map((v) => Math.round(v * 100) / 100);
const board = (kg, half = [1, 0.02, 0.3], mat = '나무') => ({ mat, parts: [{ block: [0, half[1], 0], h: half }], ...(kg ? { fill: kg / (8 * half[0] * half[1] * half[2] * DENS[mat]) } : {}) }),
  DENS = { 나무: 560, 질그릇: 1900, 돌: 2600 };
// 한 사람이 plan 을 하는 동안 물건들이 어디로 갔나
const run = (first, plan, { p = [0, 0, 0], g, kinds, sec = 60, who = {}, people = [] } = {}) => {
  const w = scene(first, { ground: g, people: [man(1, p, who), ...people], plans: { 1: [plan] }, more: { kinds } }),
    { own } = w.bench,
    T = own.things.read,
    ids = T.all().filter((o) => o.kind !== '사람').map((o) => o.k),
    at = () => ids.map((k) => (T.of(k) ? r2(T.at(k, own.time.read.now()).p) : null)),
    was = at(),
    hits = [];
  for (let i = 0; i < sec; i++) {
    w.run(1);
    const now = at();
    if (JSON.stringify(now) !== JSON.stringify(hits.at(-1)?.[1] ?? was)) hits.push([i + 1, now]);
  }
  const b = own.bodies.read.of(w.k(1));
  return { 했나: w.did(1).map((d) => d.do + (d.act.pose ? ':' + d.act.pose : '') + (d.no ? ' 안 됨' : '') + (d.cut ? ' 끊김' : '')).join(', '), 자세: T.pose(w.k(1)), 사람: r2(w.at(1)), 처음: was, 옮긴때: hits.slice(0, 6), 끝: at(), 물건: T.all().filter((o) => o.kind !== '사람').map((o) => o.kind + (o.at.on ? '(얹힘)' : '')).join(), 다침: b.wounds, 지침: Math.round(b.g.tired * 100) / 100 };
};
const pond = (cm) => ground(() => 0, (x, z) => (Math.abs(x) < 4 && Math.abs(z) < 4 ? cm : 0));
const hole = (cm) => ground((x, z) => (Math.abs(x) < 4 && Math.abs(z) < 4 ? -cm : 0), (x, z) => (Math.abs(x) < 4 && Math.abs(z) < 4 ? cm : 0));
const bucket = { 들통: { mat: '나무', holds: 10, opens: 1, parts: tub([0.15, 0.15, 0.15], 0.01) } };
// 앉은 사람의 머리 위 1.2m 에 걸친 널. 두 받침은 따로 놓인 기둥이다
const post = { 기둥: { mat: '나무', parts: [{ block: [0, 0.6, 0], h: [0.1, 0.6, 0.3] }] } },
  over = (kg, half, mat, x = {}) => run([{ kind: '기둥', at: { p: [-0.8, 0, 0] } }, { kind: '기둥', at: { p: [0.8, 0, 0] } }, { kind: '널판', at: { p: [0, 1.2, 0] } }, ...(x.more ?? [])], [rest(3), pose('stand')], { who: { at: { pose: 'sit' }, ...x.who }, kinds: { ...post, 널판: board(kg, half, mat), ...x.kinds }, sec: 12 }),
  /* 같은 윗판과 기둥이 한 물건 */ table = (kg) => run([{ kind: '큰상', at: { p: [0, 0, 0] } }], [rest(3), pose('stand')], { who: { at: { pose: 'sit' } }, kinds: { 큰상: { mat: '나무', parts: [{ block: [0, 1.22, 0], h: [1, 0.02, 0.3] }, { block: [-0.8, 0.6, 0], h: [0.1, 0.6, 0.3] }, { block: [0.8, 0.6, 0], h: [0.1, 0.6, 0.3] }], fill: kg / (560 * (8 * 0.02 * 0.3 + 2 * 8 * 0.1 * 0.6 * 0.3)) } }, sec: 12 }),
  log = (kg) => ({ 토막: { mat: '나무', parts: [{ block: [0, 0.15, 0], h: [0.5, 0.15, 0.2] }], fill: kg / (560 * 8 * 0.5 * 0.15 * 0.2) } }),
  float = (kg) => run([{ kind: '토막', at: { p: [0.1, 0.4, 0.6] } }], [rest(120), pose('sit', [0, -0.6, 0.6])], { g: hole(60), p: [0, -0.6, 0], kinds: log(kg), sec: 130 });
export const S = {
  널10: () => over(10),
  널39: () => over(39, [1, 0.05, 0.3]),
  널41: () => over(41, [1, 0.05, 0.3]),
  질그릇판: () => over(0, [1, 0.01, 0.25], '질그릇'),
  돌판: () => over(0, [1, 0.0125, 0.25], '돌'),
  어린이널20: () => over(20, [1, 0.05, 0.3], '나무', { who: { tall: 1.7, strong: 5 } }),
  상10: () => table(10),
  토막20: () => float(20),
  토막39: () => float(39),
  토막45: () => float(45),
  토막60: () => float(60),
  /* 물에 뜬 통이 길에 있다: 걸어서 · 헤엄쳐서 */ 물걷기: () => run([{ kind: '들통', at: { p: [0, 0.42, 2] } }], [rest(60), go([0, -0.5, 4])], { g: hole(50), p: [0, -0.5, 0], kinds: bucket, sec: 110 }),
  물걷기토막: () => run([{ kind: '토막', at: { p: [0, 0.4, 2] } }], [rest(60), go([0, -0.6, 3.5])], { g: hole(60), p: [0, -0.6, 0], kinds: log(20), sec: 110 }),
  헤엄토막: () => run([{ kind: '토막', at: { p: [0, 0.4, 2] } }], [rest(60), { act: { do: 'go', path: [[0, 0, 3.5]], pace: 0.3, swim: 1 } }], { g: hole(200), p: [0, -0.4, 0], kinds: log(20), sec: 110 }),
  뜬아이: () => run([], [rest(5), pose('sit', [0, -0.6, 0.6])], { g: hole(60), p: [0, -0.6, 0], sec: 20, people: [man(2, [0.1, -0.2, 0.6], { tall: 0.9, kg: 12, age: 2, strong: 1 })] }),
  벽곁: () => run([{ kind: '들통', at: { p: [0.1, 0.42, 0.6] } }, { kind: '담', at: { p: [0.36, -0.5, 0.6], q: [0, Math.SQRT1_2, 0, Math.SQRT1_2] } }], [rest(60), pose('sit', [0, -0.5, 0.6])], { g: hole(50), p: [0, -0.5, 0], kinds: { ...bucket, 담: { mat: '돌', parts: [{ block: [0, 1, 0], h: [1.5, 1, 0.08] }] } }, sec: 70 }),
  /* 벌써 있는 미는 법칙: 같은 사람이 손으로 뜬 토막을 민다 */ ...Object.fromEntries([20, 45, 60].map((kg) => ['손으로' + kg, () => run([{ kind: '토막', at: { p: [0, 0.4, 0.7] } }], [rest(60), force({ p: [0, 0, 0.7], like: '토막' }, [0, 0, 1], 0.5, 20)], { g: hole(60), p: [0, -0.6, 0], kinds: log(kg), sec: 85 })])),
  /* 마른 땅의 60kg 토막을 손으로 */ 손으로땅: () => run([{ kind: '토막', at: { p: [0, 0, 0.7] } }], [rest(5), force({ p: [0, 0, 0.7], like: '토막' }, [0, 0, 1], 0.5, 20)], { kinds: log(20), sec: 30 }),
  통둘: () => run([{ kind: '들통', at: { p: [0.1, 0.42, 0.6] } }, { kind: '들통', at: { p: [0.45, 0.42, 0.6] } }], [rest(120), pose('sit', [0, -0.5, 0.6])], { g: hole(50), p: [0, -0.5, 0], kinds: bucket, sec: 130 }),
  걷기: () => run([{ kind: '바구니', at: { p: [0, 0, 2] } }], [go([0, 0, 4])], { sec: 40 }),
  마른앉기: () => run([{ kind: '바구니', at: { p: [0.1, 0, 0.6] } }], [pose('sit', [0, 0, 0.6])], { sec: 10 }),
  마른들통걷기: () => run([{ kind: '들통', at: { p: [0, 0, 2] } }], [go([0, 0, 4])], { sec: 40, kinds: bucket }),
  마른들통앉기: () => run([{ kind: '들통', at: { p: [0.1, 0, 0.6] } }], [pose('sit', [0, 0, 0.6])], { sec: 10, kinds: bucket }),
  마른들통눕기: () => run([{ kind: '들통', at: { p: [0.1, 0, 1.1] } }], [pose('lie', [0, 0, 0.6])], { sec: 10, kinds: bucket }),
  마른들통곁앉기: () => run([{ kind: '들통', at: { p: [0.3, 0, 0.6] } }], [pose('sit', [0, 0, 0.6])], { sec: 10, kinds: bucket }),
  마른눕기: () => run([{ kind: '바구니', at: { p: [0.1, 0, 1] } }], [pose('lie', [0, 0, 0.6])], { sec: 10 }),
  ...Object.fromEntries([15, 20, 25, 30, 40, 50].map((d) => ['물' + d, () => run([{ kind: '들통', at: { p: [0.1, (d - 8) / 100, 0.6] } }], [rest(120), pose('sit', [0, -d / 100, 0.6])], { g: hole(d), p: [0, -d / 100, 0], kinds: bucket, sec: 130 })])),
};
if (process.argv[1].endsWith('s58.mjs')) for (const n of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(S)) console.log(n, JSON.stringify(S[n]()));
