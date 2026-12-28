// 물과 불의 시험이 함께 쓰는 작은 세계: 타는 것과 젖는 것의 수치, 화덕과 솥, 비 오는 하늘
import { world, man } from './kit.js';
import { load } from '../0-land/load.js';
const { truth: B, known: K } = load('brook');
export const N = 32,
  cell = (x, z) => Math.floor((z + 8) / 0.5) * N + Math.floor((x + 8) / 0.5);
// 땅: 칸마다의 높이(cm)와 물(cm)을 (x, z)로 적는다
export const ground = (f = () => 0, water = () => 0, x = {}) => {
  const mid = (c) => [((c % N) + 0.5) * 0.5 - 8, (Math.floor(c / N) + 0.5) * 0.5 - 8],
    y = Array.from({ length: N * N }, (_, c) => Math.round(f(...mid(c)))),
    w = Array.from({ length: N * N }, (_, c) => Math.round(water(...mid(c))));
  return { y, water: w, wet: w.map((v) => (v > 0 ? '물' : null)), soil: Array(N * N).fill('흙'), rain: '물', ...x };
};
const kinds = {
  가지: { mat: '나무', use: ['땐다'], parts: [{ rod: [[0, 0.08, -0.36], [0, 0.08, 0.36]], r: 0.08 }], fill: 0.185 },
  짚단: { mat: '마른풀', parts: [{ block: [0, 0.1, 0], h: [0.3, 0.1, 0.2], fill: 0.4 }] },
  화로: K.kinds.화로,
  솥: K.kinds.솥,
  양동이: K.kinds.양동이,
  그릇: K.kinds.그릇,
  재: K.kinds.재,
  옷: K.kinds.옷,
  지붕: { mat: '마른풀', parts: [{ block: [0, 0.05, 0], h: [1.5, 0.05, 1.5] }] },
  판: { mat: '나무', parts: [{ block: [0, 0.03, 0], h: [1.5, 0.03, 1.5] }] },
  바구니: { mat: '마른풀', holds: 20, opens: 1, parts: [{ block: [0, 0.12, 0], h: [0.15, 0.12, 0.15], fill: 0.2 }] },
  통나무: { mat: '굵은나무', parts: [{ rod: [[0, 0.12, -1.5], [0, 0.12, 1.5]], r: 0.12 }] },
  돌: { mat: '돌', parts: [{ block: [0, 0.1, 0], h: [0.12, 0.1, 0.12] }] },
  국: { mat: '날것', flows: 1 },
};
export const wild = (sky, more = {}) => ({
  kinds: { ...kinds, ...more.kinds },
  mats: { ...B.mats, ...more.mats },
  truth: { 화로: B.kinds.화로, 가지: { rub: 0.6 }, 짚단: { rub: 0.5, air: 0.05 }, 옷: B.kinds.옷, 국: { eat: { kcal: 600, L: 0.265 } }, ...more.truth },
  joins: more.joins,
  top: { ash: '재', ground: { soils: { 흙: { in: 7, hold: 24, film: 0.6 } }, damp: 0.4, draws: [], ...more.ground }, sky: sky && { start: sky, rain: { start: 0, stop: 0, fogAfter: 0, mm: [{ of: 1, from: 12, to: 12 }] }, fog: { from: 0, to: 0, start: 0, clears: 24, stop: 0 }, wind: { start: 0, stop: 0, strong: [{ of: 1, times: 1 }] }, spell: { days: 8, times: [1] }, air: { day: 22, night: 12, rain: -3 } }, ...more.top },
});
export const quiet = (key, p, x) => man(key, p, x);
export const scene = (first, { sky, people = [], plans = {}, ground: g = ground(), more, light = [], saved, think } = {}) => {
  const w = world(people, first, plans, { ground: g, more: wild(sky, more), saved, think }),
    { own, sub, from } = w.bench,
    find = (kind, n = 0) => own.things.read.all().filter((o) => o.kind === kind)[n];
  if (!saved) for (const [kind, n] of light) {
    /* 타는 것은 뜨겁다 */ own.things.do.turn(find(kind, n).k, { heat: Math.max(0, 500 - (find(kind, n).s.heat ?? 0)) });
    own.fire.do.light({ k: find(kind, n).k, t: own.time.read.now() });
  }
  const kg = own.things.read.total() + own.ground.read.total();
  return {
    ...w,
    find,
    fires: () => from.burn.fires(),
    // 드나든 것과 달라진 무게가 맞나
    even: () => Math.abs(own.things.read.total() + own.ground.read.total() - kg - Object.values(sub.outside()).reduce((a, b) => a + b, 0)),
    out: () => sub.outside(),
  };
};
