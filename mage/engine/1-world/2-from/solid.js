// 단단한 것들에서 나오는 값: 놓인 것의 상자, 길이 막힌 칸과 딛는 높이, 눈길을 막는 것
// 무엇이 옮겨지면 그것이 걸친 칸만 다시 센다. 저장하지 않는다. all() 로 처음부터 다시 세면 같은 답이어야 한다
import { spanAt, fat } from '../../0-kernel/shape.js';
import { put, take } from '../../0-kernel/sight.js';
import { STEP } from '../../0-kernel/path.js';
// 길 지도 한 칸(m) · 몸의 반 굵기 · 선 몸이 드는 높이 · 건널 수 있는 물의 깊이. 몸은 어른 기준이고 잠정
const C = 0.2,
  GIRTH = 0.2,
  HEAD = 1.55,
  WADE = 0.9;
export const make = ({ things, ground, joins, bodies, known }) => {
  const N = Math.round((2 * ground.half) / C),
    wall = new Uint8Array(N * N),
    way = new Uint8Array(N * N).fill(10),
    h = new Float32Array(N * N),
    AT = new Map() /* 칸 → 거기 걸친 것 [{ k, lo, hi, top }] */,
    HAS = new Map() /* 번호 → { cells, L } */,
    SEE = new Map(),
    map = { N, C, wall, way, h },
    { mats, kinds } = known;
  let seen = -1,
    gseen = -1,
    rev = 0;
  // 몸이 밀면 비키는 것: 위만 매인 천
  const limp = (o) => mats[kinds[o.kind].mat].limp && !joins.of(o.k).some((j) => (j.a === o.k ? j.pa : j.pb)[1] < 0.4);
  const cell = (c) => {
    const x = ((c % N) + 0.5) * C - ground.half,
      z = (Math.floor(c / N) + 0.5) * C - ground.half,
      g = ground.y(x, z),
      L = AT.get(c) ?? [],
      wet = ground.water(x, z) > WADE,
      T = L.filter((o) => o.top !== null).map((o) => o.top);
    if (!wet && g !== null) T.push(g);
    T.sort((a, b) => a - b);
    for (const f of T)
      if (g !== null && f >= g - 0.05 && !L.some((o) => o.lo < f + HEAD && o.hi > f + STEP)) {
        wall[c] = 0;
        h[c] = f;
        return;
      }
    wall[c] = 1;
    h[c] = g ?? -1e3;
  };
  const off = (k, dirty) => {
    const was = HAS.get(k);
    if (!was) return;
    for (const c of was.cells) {
      const L = AT.get(c).filter((o) => o.k !== k);
      if (L.length) AT.set(c, L);
      else AT.delete(c);
      dirty.add(c);
    }
    for (const b of was.L) take(SEE, b);
    HAS.delete(k);
  };
  const on = (k, dirty) => {
    const o = things.of(k);
    if (!o?.at.p || o.at.hung !== undefined || o.at.twig !== undefined || bodies.of(k)) return;
    const f = things.form(k);
    if (f.flows) return;
    const L = things.boxes(k).map((b) => Object.assign(b, { k })),
      cells = new Set(),
      soft = limp(o);
    if (!soft)
      for (const b of L) {
        const F = fat(b, GIRTH);
        for (let j = Math.floor((F.c[2] - F.e[2] + ground.half) / C); j <= Math.floor((F.c[2] + F.e[2] + ground.half) / C); j++)
          for (let i = Math.floor((F.c[0] - F.e[0] + ground.half) / C); i <= Math.floor((F.c[0] + F.e[0] + ground.half) / C); i++) {
            if (i < 0 || j < 0 || i >= N || j >= N) continue;
            const x = (i + 0.5) * C - ground.half,
              z = (j + 0.5) * C - ground.half,
              s = spanAt(F, x, z);
            if (!s) continue;
            const c = j * N + i,
              t = spanAt(b, x, z);
            (AT.get(c) ?? AT.set(c, []).get(c)).push({ k, lo: s[0], hi: s[1], top: t && f.wide > 0.12 ? t[1] : null });
            cells.add(c);
          }
      }
    if (f.wide > 0.3) for (const b of L) put(SEE, b);
    HAS.set(k, { cells, L: f.wide > 0.3 ? L : [] });
    for (const c of cells) dirty.add(c);
  };
  const all = () => {
    AT.clear();
    HAS.clear();
    SEE.clear();
    const d = new Set();
    for (const o of things.all()) on(o.k, d);
    for (let c = 0; c < N * N; c++) cell(c);
    seen = things.end();
    gseen = groundRev();
    rev++;
  };
  let groundRev = () => 0;
  const fresh = () => {
    const s = seen < 0 ? null : things.since(seen);
    if (!s || gseen !== groundRev()) return all();
    if (!s.ks.length) return;
    const d = new Set();
    for (const k of new Set(s.ks)) {
      off(k, d);
      on(k, d);
    }
    for (const c of d) cell(c);
    seen = s.to;
    rev++;
  };
  return {
    // 땅의 판을 묻는 함수를 건네받는다. 물이 조금 불어난 것으로는 다시 세지 않는다
    watch: (f) => (groundRev = f),
    all,
    walls: () => (fresh(), map),
    blocks: () => (fresh(), SEE),
    rev: () => (fresh(), rev),
    // 이 점을 지나는 면들. 높은 것부터 [{ y, k }]. 땅은 k 0
    floors: (x, z, but) => {
      fresh();
      const i = Math.floor((x + ground.half) / C),
        j = Math.floor((z + ground.half) / C),
        g = ground.y(x, z),
        T = g === null ? [] : [{ y: g, k: 0 }];
      for (const k of new Set((AT.get(j * N + i) ?? []).map((o) => o.k)))
        if (k !== but)
          for (const b of things.boxes(k)) {
            const s = spanAt(b, x, z);
            if (s) T.push({ y: s[1], k, lo: s[0] });
          }
      return T.sort((a, b) => b.y - a.y || a.k - b.k);
    },
  };
};
