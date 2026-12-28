// 누구나 겉으로 아는 땅에서 한 번만 세어 두는 것. 사람마다 다르게 믿는 것은 여기에 없다
import { boxOf, moved, bounds, heap, NOTURN } from '../0-kernel/shape.js';
import { make as gridOf, matters } from '../0-kernel/grid.js';
import { index, floorCells, points } from '../0-kernel/sight.js';
import { heightAt } from '../0-land/height.js';
import { make as landOf } from './land.js';
import { make as loreOf } from './lore.js';
// 이보다 작은 것 뒤는 보인다. 법칙과 같은 값
const HIDES = 0.6;
export const make = (known) => {
  const { ground, kinds } = known,
    half = (ground.N * ground.C) / 2,
    y = (x, z) => (Math.abs(x) > half || Math.abs(z) > half ? null : heightAt(ground, x, z)),
    deep = (x, z) => {
      const i = Math.floor((x + half) / ground.C),
        j = Math.floor((z + half) / ground.C);
      return i < 0 || j < 0 || i >= ground.N || j >= ground.N ? 0 : Math.max(0, ground.water[j * ground.N + i] / 100);
    },
    grid = gridOf({ path: ground.path, y, deep }),
    { at: cellAt, N: rows, NN, mid, spot } = floorCells(half, y),
    FORM = new Map();
  // 생김새 하나의 상자들과 크기
  const form = (o) => {
    const K = kinds[o.like ?? o.kind],
      /* 더미의 크기는 양에서 나온다 */ n = K?.flows ? (o.n ?? 1) : 0,
      key = o.shape ? JSON.stringify(o.shape) : (o.like ?? o.kind) + (n ? ' ' + n : '');
    if (FORM.has(key)) return FORM.get(key);
    const boxes = (o.shape ?? K?.parts ?? [heap(n * (K?.vol ?? 0.001))]).map(boxOf),
      b = bounds(boxes),
      f = { boxes, lo: b.lo, hi: b.hi, wide: Math.max(b.hi[0] - b.lo[0], b.hi[1] - b.lo[1], b.hi[2] - b.lo[2]), top: b.hi[1], flows: !!K?.flows, /* 길에 걸리나 */ bars: !K?.flows && matters(b) };
    if (n && FORM.size > 2000) FORM.clear();
    FORM.set(key, f);
    return f;
  };
  const placed = (o, p, q) => form(o).boxes.map((b) => moved(b, p, q ?? NOTURN));
  const first = known.first.map((o, i) => {
      const f = form(o),
        /* 눈에 띄는 자국 */ mark = o.marks ? { marks: o.marks } : {};
      if (!o.at.p) return { i, kind: o.kind, n: o.n ?? 1, in: o.at.in, wide: f.wide, ...mark };
      const boxes = placed(o, o.at.p, o.at.q).map((b) => Object.assign(b, { i }));
      return { i, kind: o.kind, n: o.n ?? 1, p: o.at.p, q: o.at.q, ...mark, boxes, wide: f.wide, cell: spot(points(boxes)[0]), loose: o.at.hung !== undefined || o.at.twig !== undefined, flows: f.flows, bars: f.bars && o.at.hung === undefined && o.at.twig === undefined };
    }),
    cells = new Map(),
    d = new Set();
  for (const o of first) {
    if (!o.p) continue;
    (cells.get(o.cell) ?? cells.set(o.cell, []).get(o.cell)).push(o.i);
    if (!o.loose && !o.flows) grid.put(o.i, o.boxes, !o.bars, d);
  }
  grid.all();
  const bars = first.filter((o) => o.bars).map((o) => o.i);
  const C = {
    kinds,
    land: landOf(known),
    /* 하늘에서 오는 물 · 타고 남는 것 · 물이 새는 재질 */ rain: ground.rain,
    cinder: known.cinder,
    leaky: known.leaky,
    first,
    cells,
    /* 땅에서 한 층 넘게 높은 데의 것이 있는 칸들 */ high: [...cells.keys()].filter((c) => c >= NN),
    grid,
    bars,
    spot,
    rows,
    NN,
    // 바닥 칸의 가운데
    midAt: (c) => {
      const [x, z] = mid(c);
      return [x, y(x, z) ?? 0, z];
    },
    /* 사람의 몸은 무엇처럼 생겼나 */ body: known.body,
    form,
    placed,
    y,
    deep,
    see: index(first.filter((o) => o.p && !o.loose && !o.flows && o.wide > HIDES).flatMap((o) => o.boxes)),
    /* 눈길에 걸리는 것은 큰 것도 작은 것도 달린 것도 */ veil: index(first.filter((o) => o.p).flatMap((o) => o.boxes)),
    // 물가: 곁에 마른 칸이 있는 물 칸 [{ p, like }]
    shore: ground.wet.flatMap((like, c) => {
      const N = ground.N,
        x = c % N;
      if (!like || (![1, -1].some((d) => x + d >= 0 && x + d < N && !ground.wet[c + d]) && ![N, -N].some((d) => c + d >= 0 && c + d < N * N && !ground.wet[c + d]))) return [];
      const p = [(x + 0.5) * ground.C - half, (ground.y[c] + ground.water[c]) / 100, (Math.floor(c / N) + 0.5) * ground.C - half];
      return [{ like, p, n: Math.round((ground.water[c] / 100) * ground.C * ground.C * 1000), cell: cellAt(p[0], p[2]) }];
    }),
    // 처음에 무엇의 속에 무엇이 있었나
    holds: (() => {
      const M = new Map();
      for (const o of first) if (o.in !== undefined) (M.get(o.in) ?? M.set(o.in, []).get(o.in)).push({ like: o.kind, n: o.n });
      return M;
    })(),
    HIDES,
    /* 그 세계 사람들이 처음부터 그렇다고 여기는 것(lore.js 의 told) */ tales: known.tales,
    can: (kind, use) => !!kinds[kind]?.use?.includes(known.uses[use]),
  };
  /* 그 속에 무엇이 들었다고 아나. 들여다본 것이면 본 대로, 아니면 제 집에 두고 쓰던 것만 안다. 못 본 남의 속은 undefined 다: 비었다는 것이 아니라 모르는 것이다 */ C.within = (m, i) => (m.look[i] ? m.look[i].in : ((H) => H && i >= H.from && i <= H.to)(m.homes?.[m.home]) ? C.holds.get(i) : undefined);
  return { ...C, /* 겪어서 아는 것 */ lore: known.lived ? loreOf(C, known.lived) : null };
};
