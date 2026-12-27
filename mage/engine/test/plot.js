// 밭 한 뙈기의 작은 마당: 비탈의 메밀 여덟 포기와 집 안의 자루 · 양동이 · 낫. 할 일을 시키지 않고 있는 것과 아는 것만 놓는다
import { load } from '../0-land/load.js';
import { yard, one } from './yard.js';
const { known, truth } = load('sky'),
  G = truth.grow.find((g) => g.gives),
  /* 여기서 나는 낟알 · 그 포기 · 거기 나는 풀 · 거름 */ GRAIN = Object.keys(G.gives)[0],
  PLANT = known.plants[G.plants[0]].kind,
  WEED = G.weeds?.kind ?? truth.grow.find((g) => g.weeds).weeds.kind,
  can = (k, u) => known.kinds[k].use?.includes(known.uses[u]),
  vessel = (lo, hi) => Object.keys(known.kinds).find((k) => known.kinds[k].opens && known.kinds[k].holds > lo && known.kinds[k].holds <= hi && !can(k, 'dung')),
  MUCK = Object.keys(known.kinds).find((k) => can(k, 'feed')),
  SACK = vessel(12, 1e9),
  PAIL = vessel(2.9, 12);
export { GRAIN, PLANT, WEED, MUCK, SACK, PAIL };
// o { t 포기의 형편, seed 자루의 씨, hung 포기마다 달린 낟알, lying 떨어져 있는 낟알, weeds, dung, water, sickle, pail(없으면 0), body, more, skill, sky }
export const plot = ({ t = { sown: 1, grown: 1 }, seed = 0, hung = 0, lying = 0, weeds = 0, dung = 0, water = 1, sickle = 1, pail = 1, body = {}, more = [], skill, sky } = {}) => {
  const P = Array.from({ length: 8 }, (_, i) => [3 + (i % 4) * 0.9, 0, -4 + Math.floor(i / 4) * 0.9]),
    home = [
      { kind: SACK, at: { p: [-3, 0, -5.2] } },
      ...(seed ? [{ kind: GRAIN, n: seed, at: { in: 0 } }] : []),
      ...(pail ? [{ kind: PAIL, at: { p: [-2.4, 0, -4] } }] : []),
      ...(sickle ? [{ kind: '낫', at: { p: [-2, 0, -5] } }] : []),
      ...more,
    ];
  return yard('sky', {
    common: { skill: {} },
    start: 28800,
    ...(sky ? { sky } : {}),
    water: water ? [[6, 6, 40], [6.5, 6, 40], [6, 6.5, 40], [6.5, 6.5, 40]] : [],
    first: [
      ...home,
      ...(dung ? [{ kind: MUCK, n: dung, at: { p: [1, 0, -1] } }] : []),
      ...(weeds ? P.map((p, i) => ({ kind: WEED, n: weeds, at: { twig: i, p } })) : []),
      ...(hung ? P.map((p, i) => ({ kind: GRAIN, n: hung, at: { twig: i, p: [p[0], 0.1, p[2]] } })) : []),
      ...(lying ? P.map((p) => ({ kind: GRAIN, n: lying, at: { p } })) : []),
    ],
    plants: P.map((p) => ({ kind: PLANT, p, bears: [GRAIN], t })),
    grow: [{ ...G, plants: P.map((_, i) => i) }],
    people: [one(1, [-2, 0, -3], { roams: [0, 1, 2], skill: skill ?? Object.fromEntries(known.ways.map((w) => [w.skill ?? w.name, 0.7])), knows: { eaten: Object.keys(truth.kinds).filter((k) => truth.kinds[k].eat) }, body: { hunger: 20, ...body } })],
    places: [{ name: '물가', p: [6, 0, 6], r: 1.5 }, { name: '밭', p: [4, 0, -3.5], r: 2 }, { home: 0, p: [-4, 0, -4], r: 2.7, first: [0, home.length - 1] }],
  });
};
