// 어느 땅인가. 엔진은 땅의 이름만 받고, 그 땅의 자료는 lands 밑에서 읽는다. 고를 것이 없으면 하늘섬이다
export const LAND = globalThis.LAND ?? 'sky';
// 이름을 뜻 없는 글자로 바꿔 끼울 수 있다(tests/names.test.js). 이름이 바뀌어도 사는 모습은 같아야 한다
import { MADE, madeOf, SOGGY, EDGE, HOLDS, fixedOf, WALL } from './lands/made_of.js';
// 물건마다 무엇으로 되었는지 · 날과 끝 · 담는 만큼을 자료에 붙여 둔다. 엔진은 이름을 보지 않고 이 값만 읽는다
const known = (D) => ({
  ...D,
  STUFF: Object.fromEntries(
    Object.entries(D.STUFF).map(([x, o]) => [
      x,
      o.mat
        ? o
        : {
            ...o,
            mat: { ...MADE[o.of ?? madeOf(x)], ...(SOGGY.has(x) ? { start: 1 } : {}) },
            edge: o.edge ?? EDGE[x.replaceAll(' ', '_')] ?? {},
            holds: o.holds ?? HOLDS[x] ?? 0,
          },
    ]),
  ),
});
const mask = globalThis.LAND_MASK ?? ((v) => v),
  D = known(mask(known(await import(`./lands/${LAND}.js`))));
export const {
  R,
  HOMES,
  SPOTS,
  LAMPS = [],
  ARM = [],
  PLOTS = [],
  STUFF,
  SPOIL,
  FORCE,
  TOOLS = {},
  THING,
  KIND = {},
  HEARTH,
  TURNS,
  WANT = {},
  MEALS = [7, 8, 12, 13, 18, 19],
  THATCH = [],
  PEOPLE,
  PARTY = [],
  COMMON = {},
  FAMILY = { parent: {}, pair: [] },
  LARDER,
  TIES = [],
  GIVES = [],
  BURNS = [],
  ROTS = null,
  STATE = {},
  CARE = {},
  HENS = [],
  NEWS = {},
  LURE = { 단내: 20, 구수: 12 },
  SAY = {},
  BODY = {},
  WEATHER = {},
  JOIN = null,
  WATER = null,
} = D;
export const FUEL = Object.keys(STUFF).find((x) => STUFF[x].fuel) ?? null,
  DUNG = Object.keys(STUFF).find((x) => STUFF[x].dung) ?? null,
  DRESS = Object.keys(STUFF).find((x) => STUFF[x].dress) ?? null;
export const LIGHT = Object.keys(FORCE).find((x) => FORCE[x].light) ?? null;
const stood = (G) => ({
  ...G,
  WALL,
  ...(G.ROPES ? { ROPES: G.ROPES.map((o) => ({ ...o, to: { ...o.to, ...fixedOf(o.to.name) } })) } : {}),
  ...(G.OUT ? { OUT: G.OUT.map((o) => ({ ...o, made: fixedOf(o.name), ...(o.name === '나무' ? { tree: 1 } : {}) })) } : {}),
});
export const GROUND = mask(stood(await import(`./lands/${LAND}_ground.js`)));
