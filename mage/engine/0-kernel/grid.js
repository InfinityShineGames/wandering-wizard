// 길 지도. 상자들이 놓인 땅에서 어느 칸을 딛고 설 수 있나, 그 높이는 얼마인가
// 법칙은 참 물건으로, 마음은 믿는 물건으로 이 식 하나를 쓴다. 다르면 벽 모서리에서 되풀이해 막힌다
import { spanAt, fat, slab, apart } from './shape.js';
import { STEP, floorsOf, setFloors, mapWith } from './path.js';
// 몸의 반 굵기 · 선 몸이 드는 높이 · 건널 수 있는 물의 깊이(m). 어른 기준이고 잠정
export const GIRTH = 0.2,
  HEAD = 1.55,
  WADE = 0.9;
// path { N, C, way, wall 땅의 끝 }, y(x, z) 땅의 높이나 null, deep(x, z) 물의 깊이
// 길에 걸리는 것인가. 한 걸음에 넘는 것 가운데 발 하나보다 좁은 것은 딛지도 막지도 않는다. lo hi 는 그것의 겉
const FOOT = 0.25;
export const matters = ({ lo, hi }) => hi[1] - lo[1] > STEP || Math.min(hi[0] - lo[0], hi[2] - lo[2]) > FOOT;
// 벽이나 가구에 붙은 몸이 a 에서 b 로 가는 길에 갈 수 있는 몫 0 ~ 1. 몸은 한 걸음 높이부터 머리까지의 기둥이다
// 단단한 것에 지금보다 더 깊이 닿는 쪽으로는 못 간다. 옅어지는 쪽과 그대로인 쪽으로는 간다. 볼록한 것까지의 거리는 금을 따라 한 번 줄었다 느는 것뿐이라, 처음 넘는 데를 반씩 좁혀 찾는다
export const slide = (boxes, a, b, y) => {
  const S = boxes.map((o) => slab(o, y + STEP, y + HEAD)).filter((L) => L.length),
    /* 이만큼까지는 다가갈 수 있다: 지금 가장 가까운 것까지 */ lim = Math.min(GIRTH, ...S.map((L) => apart(L, a[0], a[2]))) - 1e-6;
  let most = 1;
  for (const L of S) {
    const at = (s) => apart(L, a[0] + (b[0] - a[0]) * s, a[2] + (b[2] - a[2]) * s);
    let lo = 0,
      hi = most;
    /* 가장 가까워지는 데 */ for (let i = 0; i < 40; i++) {
      const u = lo + (hi - lo) / 3,
        v = hi - (hi - lo) / 3;
      if (at(u) <= at(v)) hi = v;
      else lo = u;
    }
    if (at(hi) >= lim) continue;
    lo = 0;
    for (let i = 0; i < 40; i++) {
      const m = (lo + hi) / 2;
      if (at(m) < lim) hi = m;
      else lo = m;
    }
    most = lo;
  }
  return most;
};
export const make = ({ path, y, deep }) => {
  const { N, C, way, wall: edge } = path,
    H = (N * C) / 2,
    wall = new Uint8Array(N * N),
    h = new Float64Array(N * N),
    AT = new Map() /* 칸 → 거기 걸친 것 [{ k, lo, hi, top }] */,
    HAS = new Map() /* 이름 → 걸친 칸들 */,
    more = new Map(),
    map = { N, C, wall, way, h, more, tmp: { G: new Int32Array(N * N), F: new Int32Array(N * N), S: new Uint32Array(N * N), n: 0 } };
  const NONE = [];
  const mid = (c) => [((c % N) + 0.5) * C - H, (Math.floor(c / N) + 0.5) * C - H];
  // 그 칸에서 디딜 수 있는 높이들. 낮은 것부터. 한 걸음 안의 바로 위에 다른 면이 덮고 있으면 밑의 것은 뺀다
  const stand = (c, L, high = y, water = deep) => {
    if (edge[c]) return NONE;
    const [x, z] = mid(c),
      g = high(x, z);
    if (g === null) return NONE;
    if (!L.length) return water(x, z) <= WADE ? [g] : NONE;
    const T = [];
    for (const o of L) if (o.top !== null && o.top >= g - 0.05) T.push(o.top);
    if (water(x, z) <= WADE) T.push(g);
    T.sort((a, b) => a - b);
    return T.filter((f, i) => !(T[i + 1] <= f + STEP) && !L.some((o) => !o.slight && o.lo < f + HEAD && o.hi > f + STEP));
  };
  const cell = (c) => {
    setFloors(map, c, stand(c, AT.get(c) ?? NONE));
  };
  // 상자들이 걸친 칸마다 [칸, { lo, hi, top, slight }]. slight 는 길에 걸리지 않는 작은 것이다. 무엇이 어디 놓였나만 안다
  const spread = (boxes, slight) => {
    const R = [];
    for (const b of boxes) {
      const F = fat(b, GIRTH);
      for (let j = Math.max(0, Math.floor((F.c[2] - F.e[2] + H) / C)); j <= Math.min(N - 1, Math.floor((F.c[2] + F.e[2] + H) / C)); j++)
        for (let i = Math.max(0, Math.floor((F.c[0] - F.e[0] + H) / C)); i <= Math.min(N - 1, Math.floor((F.c[0] + F.e[0] + H) / C)); i++) {
          const x = (i + 0.5) * C - H,
            z = (j + 0.5) * C - H,
            s = spanAt(F, x, z);
          if (!s) continue;
          const t = slight ? null : spanAt(b, x, z);
          R.push([j * N + i, { lo: s[0], hi: s[1], top: t ? t[1] : null, slight }]);
        }
    }
    return R;
  };
  return {
    map,
    // dirty 에 바뀐 칸을 모은다. 다 넣은 뒤 count 로 센다
    put: (k, boxes, slight, dirty) => {
      const cells = new Set();
      for (const [c, o] of spread(boxes, slight)) {
        (AT.get(c) ?? AT.set(c, []).get(c)).push({ k, ...o });
        cells.add(c);
        if (!slight) dirty.add(c);
      }
      HAS.set(k, cells);
    },
    take: (k, dirty) => {
      for (const c of HAS.get(k) ?? []) {
        const A = AT.get(c),
          L = A.filter((o) => o.k !== k);
        if (L.length) AT.set(c, L);
        else AT.delete(c);
        if (A.some((o) => o.k === k && !o.slight)) dirty.add(c);
      }
      HAS.delete(k);
    },
    count: (cells) => {
      for (const c of cells) cell(c);
    },
    all: () => {
      for (let c = 0; c < N * N; c++) cell(c);
    },
    clear: () => {
      more.clear();
      AT.clear();
      HAS.clear();
    },
    at: (c) => AT.get(c) ?? NONE,
    // 이 지도에서 몇을 빼고 몇을 더했다고 믿을 때의 지도. shut 은 막혔다고 믿는 칸들 · land { cells 땅이 다르다고 믿는 칸들, y, deep 믿는 높이와 물 }
    other: (gone, more, shut, land) => {
      const D = new Map();
      for (const c of land?.cells ?? []) D.set(c, []);
      for (const k of gone) for (const c of HAS.get(k) ?? []) D.set(c, []);
      for (const [boxes, slight] of more) for (const [c, o] of spread(boxes, slight)) (D.get(c) ?? D.set(c, []).get(c)).push(o);
      const O = new Map();
      for (const [c, add] of D) {
        const F = stand(c, [...(AT.get(c) ?? NONE).filter((o) => !gone.has(o.k)), ...add], land?.y, land?.deep),
          G = floorsOf(map, c);
        if (F.length !== G.length || F.some((v, i) => Math.abs(v - G[i]) > 1e-6)) O.set(c, F);
      }
      for (const c of shut) O.set(c, NONE);
      return mapWith(map, O);
    },
  };
};
