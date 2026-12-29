// 땅의 물이 한 분을 산다. 비가 내려 스미고 고이고 흐르고 마른다. 비는 높은 것부터 만나 저마다 받을 만큼 받고(1-world/2-from/falls.js), 남은 것이 땅에 닿는다
import { DOT, dot, mid } from '../1-world/2-from/falls.js';
export const needs = { read: ['things.of', 'things.all', 'things.sips', 'things.visc', 'sky.rain', 'ground.cellOf', 'ground.midOf', 'ground.y', 'ground.level', 'from.rain', 'from.falls', 'from.face', 'from.burn', 'from.banks'], submit: ['ground.flow', 'things.gain', 'things.turn'] };
// 마르는 만큼을 이만한 칸씩 묶어 센다(2m)
const WIDE = 4;
export const make = (read, submit, truth, known) => {
  const { things, sky, ground, from } = read,
    { N, C, rain: water } = known.ground,
    DOTS = Math.round((C / DOT) * (C / DOT));
  // 한 분의 비가 만난 것들에 간 뒤 칸마다 땅에 닿은 물(kg). 하늘에서 온 것은 하나도 더하거나 빼지 않고 나뉜다
  const rains = (mm, T) => {
    const r = (mm * T) / 3600,
      lands = new Float64Array(N * N).fill(r * C * C),
      M = from.rain.map(),
      { faces, meet } = from.falls,
      L = things.all().filter((o) => !(o.at.in !== undefined || o.at.gut !== undefined || o.at.smear !== undefined || o.at.worn !== undefined || o.at.back !== undefined || o.at.hand) && things.visc(o.k) === undefined),
      down = { W: new Map(), over: new Map(), top: Infinity },
      at = (q) => ground.cellOf(...mid(q));
    for (const o of L)
      for (const f of faces(o.k))
        for (const [q] of f.P) {
          if (down.W.has(q)) continue;
          const c = at(q);
          if (c < 0) continue;
          down.W.set(q, r * DOT * DOT);
          lands[c] -= r * DOT * DOT;
          /* 덮인 칸에서는 덮은 것과 그 위의 것만 하늘의 비를 만난다 */ if (M.to[c] >= 0) down.over.set(q, M.low[c]);
        }
    const { got } = meet([down], L, T),
      rests = (W) => {
        for (const [q, w] of W) if (w > 0) ((c) => c >= 0 && (lands[c] += w))(at(q));
      };
    rests(down.W);
    /* 덮은 것에 남은 비는 새는 데로 모이거나 낮은 쪽 끝으로 가서, 덮은 것의 높이에서 떨어진다 */ const X = new Map(),
      eave = { W: new Map(), under: new Map(), top: Infinity },
      drop = (q, kg, y) => (eave.W.set(q, (eave.W.get(q) ?? 0) + kg), eave.under.set(q, Math.max(y, eave.under.get(q) ?? -Infinity)));
    for (const d of M.drops)
      if (d.v)
        for (const c of d.under) {
          drop(dot(d.p[0], d.p[2]), lands[c] * d.v, M.low[c]);
          lands[c] *= 1 - d.v;
        }
    for (let c = 0; c < N * N; c++) {
      const t = M.to[c],
        kg = lands[c];
      if (t < 0 || t === c || !(kg > 0)) continue;
      lands[c] = 0;
      ((x) => X.set(t, { kg: x.kg + kg, top: Math.max(x.top, M.low[c]) }))(X.get(t) ?? { kg: 0, top: -Infinity });
    }
    if (X.size || eave.W.size) {
      for (const [c, { kg, top }] of X) {
        const [x, z] = ground.midOf(c),
          n = C / DOT;
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) drop(dot(x - C / 2 + (i + 0.5) * DOT, z - C / 2 + (j + 0.5) * DOT), kg / DOTS, top);
      }
      meet([eave], L, T, got);
      rests(eave.W);
    }
    for (const g of got.values()) {
      /* 한 분에 걸쳐 오는 물은 먼저 겉에 묻어, 뜨거우면 거기서 마르며 식힌다(heat · burn). 묻을 자리가 없는 것만 곧바로 김이 된다 */ const wet = g.pit ? 0 : Math.min(g.kg, things.sips(g.k) * (1 - (things.of(g.k).s.wet ?? 0))),
        [, d] = g.pit ? [0, 0] : from.burn.quench(g.k, g.kg - wet),
        ops = g.pit ? [['things.gain', { kind: water, n: g.kg }, { in: g.k }, truth.why.rain]] : [['things.turn', g.k, { ...(d > 0 ? { heat: -d } : {}), ...(wet > 1e-9 ? { wet: wet / things.sips(g.k) } : {}) }, truth.why.rain]];
      /* 못 받았으면 땅에 닿은 것이다 */ if (!submit(ops, g.k)) ((c) => c >= 0 && (lands[c] += g.kg))(at(g.c));
    }
    return lands;
  };
  // 한 분에 마르는 두께(m). WIDE 칸씩 묶은 데마다 그 자리의 바람과 볕으로(1-world/2-from/face.js)
  const drying = () => {
    const L = [];
    for (let j = 0; j < N; j += WIDE)
      for (let i = 0; i < N; i += WIDE) {
        const x = (i + WIDE / 2) * C - (N * C) / 2,
          z = (j + WIDE / 2) * C - (N * C) / 2,
          y = ground.level(x, z) ?? ground.y(x, z);
        L.push(y === null || y === undefined ? 0 : Math.max(0, from.face.dries([x, y, z])) * 0.06);
      }
    return { n: WIDE, L };
  };
  return {
    run: (T) => {
      const mm = water ? sky.rain() : 0,
        { E, S } = from.banks();
      submit([['ground.flow', { mm, dry: drying(), E, S, ...(mm ? { lands: rains(mm, T) } : {}) }]], 0);
    },
  };
};
