// 서 있는 물체들. 길찾기와 설 데와 화면이 모두 이 목록을 쓴다. 집 안의 것과 밖의 것을 나누지 않는다
import { HOMES, LAMPS, PEOPLE, GROUND } from './land.js';
import { fixedOf } from './lands/made_of.js';
import { HW, HD, BODY, local, box, disc, hit, BED, TABLE, STOOL, SHELF, WOOD, SACKS, BARREL, CHEST, BASIN, HAMPER } from './shape.js';
export * from './shape.js';
export const {
  TEMPLE,
  MILL,
  PEW,
  SACK,
  TREES = [],
  ROCKS = [],
  STUMPS = [],
  BUSH = [],
  BENCH = [],
  RAIL,
  RAILSEAT,
  GRAVES = [],
  NETS = [],
  GREENS = [],
  OVEN,
  WELL,
  HEAP,
  ALTAR,
  BLOCK,
  ANVIL,
  FORGE,
  TUB,
  LINE,
  HIVES = [],
  DUMMY,
  COOP,
  PRIVY = [],
  RACK = {},
  PEG,
  HOOK,
  ROPES = [],
  LOGS = [],
  WORK = {},
  OUT = [],
  HALLS = [],
} = GROUND;
const bedsOf = (k) => HOMES[k].beds ?? PEOPLE.filter((p) => p && 'h' + p.home === k).length,
  turn = (h, u, v, w, d, more) => {
    const [x, z] = local(h, u, v);
    return box(x, z, w, d, h.f[1], h.f[0], more);
  };
// 집 안의 살림도 의자나 바위와 같은 물체다. 집은 처음 놓인 데만 알려 준다
const goods = Object.keys(HOMES).flatMap((k) => {
  const h = HOMES[k],
    dot = (u, v, r, more) => disc(...local(h, u, v), r, more);
  return [
    ...BED.slice(0, bedsOf(k)).map(([u, v]) => turn(h, u, v, 0.39, 0.72, { name: '침대', lies: 1 })),
    dot(...TABLE, 0.42, { name: '탁자' }),
    ...STOOL.map(([u, v]) => dot(u, v, 0.16, { name: '걸상', sit: 1 })),
    turn(h, 2.22, 0.3, 0.25, 0.35, { name: '화로', bakes: k }),
    turn(h, -2.32, 0.35, 0.18, 0.5, { name: '선반' }),
    dot(...BARREL, 0.24, { name: '물통', keeps: 1 }),
    turn(h, ...WOOD, 0.2, 0.28, { name: '장작더미' }),
    ...SACKS.map(([u, v]) => dot(u, v, 0.18, { name: '자루', keeps: 1 })),
    turn(h, ...CHEST, 0.36, 0.15, { name: '옷 궤짝' }),
    dot(...BASIN, 0.18, { name: '대야', wash: 1 /* 물을 받아 씻는다 */ }),
    dot(...HAMPER, 0.16, { name: '빨랫감 바구니' }),
  ].map((o) => ({ ...o, own: k, made: fixedOf(o.name) }));
});
export const OUTER = [...LAMPS.map(([x, z]) => disc(x, z, 0.21, { name: '등', made: fixedOf('등') })), ...OUT, ...goods],
  FIXED = OUTER.length; // 뒤에 덧댄 것은 나중에 선 기둥과 벽이다
// 서 있는 것이 바뀌면 그것으로 셈해 둔 것을 잊는다
export const MEMO = [],
  forget = () => {
    NET = null;
    for (const m of MEMO) m.clear();
  };
// 2m 칸마다 거기 걸친 것들
let NET = null;
const none = [],
  net = () => {
    NET = new Map();
    for (const o of OUTER) {
      const R = o.r ?? Math.sqrt(o.w * o.w + o.d * o.d);
      for (let i = Math.floor((o.x - R - 0.7) / 2); i <= Math.floor((o.x + R + 0.7) / 2); i++)
        for (let j = Math.floor((o.z - R - 0.7) / 2); j <= Math.floor((o.z + R + 0.7) / 2); j++) {
          const k = i * 4096 + j;
          let L = NET.get(k);
          if (!L) NET.set(k, (L = []));
          L.push(o);
        }
    }
    return NET;
  };
export const about = (x, z) => (NET ?? net()).get(Math.floor(x / 2) * 4096 + Math.floor(z / 2)) ?? none;
// 걸터앉는 것 위인가
export const seated = (x, z) => about(x, z).some((o) => o.sit && !o.gone && hit(o, x, z, 0.02));
// 여기서 하던 일을 받던 물건이 아직 있나. 처음부터 아무것도 없던 데면 땅이 받는다
export const still = (x, z, g = 0.6) => {
    const L = about(x, z).filter((o) => o.made && hit(o, x, z, g));
    return !L.length || L.some((o) => !o.gone);
  },
  sat = (x, z) => about(x, z).some((o) => o.sit && hit(o, x, z, 0.02));
export const lying = (x, z) => about(x, z).some((o) => o.lies && !o.gone && hit(o, x, z, 0.1));
export const clear = (x, z, g = BODY - 0.04) => !about(x, z).some((o) => !o.gone && hit(o, x, z, g));
// 다져서 돋운 바닥. 벽이 헐려도 바닥은 남는다
export const PADS = [
  ...Object.keys(HOMES).map((k) => {
    const h = HOMES[k];
    return { k, x: h.x, z: h.z, w: HW, d: HD, c: h.f[1], s: h.f[0] };
  }),
  ...HALLS.map((o) => {
    const X0 = [...o.walls.flatMap((w) => [w[0], w[2]]), ...(o.posts ?? []).map((p) => p[0])],
      Z0 = [...o.walls.flatMap((w) => [w[1], w[3]]), ...(o.posts ?? []).map((p) => p[1])],
      a = Math.min(...X0),
      b = Math.max(...X0),
      c = Math.min(...Z0),
      d = Math.max(...Z0);
    return { k: o.k, x: (a + b) / 2, z: (c + d) / 2, w: (b - a) / 2, d: (d - c) / 2, c: 1, s: 0 };
  }),
];
export const padOf = (x, z, g = 0) => {
  for (const p of PADS) if (Math.abs(x - p.x) < 7 && Math.abs(z - p.z) < 7 && hit(p, x, z, g || 1e-6)) return p.k;
  return null;
};
