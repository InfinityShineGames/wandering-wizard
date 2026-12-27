// 비가 어디로 떨어지나. 덮은 것에 내린 비는 낮은 쪽 끝으로 흘러 떨어지고, 낡거나 눕힌 짚과 천은 그 몫만큼 새어 밑으로 떨어진다
import { between } from '../../0-kernel/sight.js';
// 하늘까지 보는 높이(m) · 짚과 천은 이만큼 기울어야 물을 흘린다(기울기의 사인) · 눕힌 것이 새는 몫 · 이만큼 삭으면 새기 시작한다 · 새는 물 가운데 한곳으로 모여 떨어지는 몫 · 떨어지는 데의 반 너비(m). 옛 엔진의 값
const SKY = 9,
  SHEDS = 0.36,
  FLAT = 0.6,
  WORN = 0.4,
  GATHER = 0.3,
  DROP = 0.25;
export const make = ({ things, blocks, rev, ground, truth, known }) => {
  let was = -1,
    M = null,
    P = new Map();
  const soft = (o) => truth.mats[known.kinds[o.kind].mat].soft;
  // 상자의 위를 보는 넓은 면의 쪽 [x, y, z]
  const face = (b) => {
    const [i] = [0, 1, 2].sort((p, q) => b.h[p] - b.h[q]),
      v = [b.u, b.v, b.w][i];
    return Math.abs(v[1]) < 0.05 ? [0, 1, 0] : v[1] < 0 ? v.map((x) => -x) : v;
  };
  // 이 조각이 새는 몫 0 ~ 1
  const leaks = (b) => {
    const o = things.of(b.k);
    if (!o || !soft(o)) return 0;
    const n = face(b),
      flat = Math.sqrt(n[0] * n[0] + n[2] * n[2]) < (truth.kinds[o.kind]?.sheet?.sheds ?? SHEDS) ? FLAT : 0;
    return Math.min(1, Math.max(flat, ((o.s.old ?? 0) - WORN) / (1 - WORN)));
  };
  // 그 점 바로 위를 덮은 것. 없으면 null
  const lid = (x, y, z) => between(blocks(), [x, y, z], [x, y + SKY, z]);
  const fresh = () => {
    if (was === rev()) return;
    was = rev();
    M = null;
    P = new Map();
  };
  const count = () => {
    const { N, C } = ground,
      to = new Int32Array(N * N).fill(-1),
      drip = new Int32Array(N * N).fill(-1),
      part = new Float64Array(N * N),
      by = new Map(),
      seen = new Set(),
      done = new Set();
    for (const L of blocks().values())
      for (const b of L) {
        if (done.has(b)) continue;
        done.add(b);
        for (let x = b.c[0] - b.e[0]; x <= b.c[0] + b.e[0] + C; x += C)
          for (let z = b.c[2] - b.e[2]; z <= b.c[2] + b.e[2] + C; z += C) {
            const c = ground.cellOf(x, z);
            if (c < 0 || seen.has(c)) continue;
            seen.add(c);
            const [a, d] = ground.midOf(c),
              y = ground.low(c) + 0.3,
              o = lid(a, y, d);
            if (!o) continue;
            const n = face(o),
              m = Math.sqrt(n[0] * n[0] + n[2] * n[2]);
            /* 반반하면 가까운 끝으로 */ let u = m > 0.03 ? [n[0] / m, n[2] / m] : [a - o.c[0], d - o.c[2]];
            const k = Math.sqrt(u[0] * u[0] + u[1] * u[1]);
            u = k > 1e-6 ? [u[0] / k, u[1] / k] : [1, 0];
            let p = a,
              q = d;
            for (let i = 0; i < 60 && lid(p, y, q); i++) {
              p += u[0] * 0.25;
              q += u[1] * 0.25;
            }
            const e = ground.cellOf(p + u[0] * 0.1, q + u[1] * 0.1);
            to[c] = e < 0 ? c : e;
            if (soft(things.of(o.k))) {
              const s = by.get(o) ?? by.set(o, { b: o, k: o.k, c: ground.cellOf(o.c[0], o.c[2]), v: 0, under: [] }).get(o);
              s.under.push(c);
              drip[c] = s.c < 0 ? c : s.c;
            }
          }
      }
    return { to, drip, part, drops: [...by.values()].map((d) => Object.assign(d, { p: [d.b.c[0], ground.y(d.b.c[0], d.b.c[2]) ?? 0, d.b.c[2]] })) };
  };
  // 칸마다: to 덮인 칸의 비가 떨어지는 칸(-1 덮이지 않았다) · drip part 새어 떨어지는 칸과 그 몫 · drops 새는 데마다 { k 조각, c 칸, p 점, v 몫, under 그 조각이 덮은 칸들 }
  const map = () => {
    fresh();
    M ??= count();
    /* 조각이 삭는 것은 자리를 바꾸지 않는다. 물을 때마다 다시 센다 */ for (const d of M.drops) {
      const v = leaks(d.b) * GATHER;
      if (v !== d.v) for (const c of d.under) M.part[c] = v;
      d.v = v;
    }
    return M;
  };
  return {
    map,
    // 새는 데들 [{ p, k, v, kg 1mm 올 때 떨어지는 kg }]
    drips: () => map().drops.filter((d) => d.v > 0).map((d) => ({ p: d.p, k: d.k, v: d.v, kg: d.under.length * ground.C * ground.C * d.v })),
    // 이 점에 비가 얼마나 닿나. 1 한데, 0 덮인 데. 새는 밑이면 모인 만큼
    at: (p) => {
      fresh();
      const key = Math.round(p[0] * 5) + ' ' + Math.round(p[1] * 2) + ' ' + Math.round(p[2] * 5);
      let r = P.get(key);
      if (r === undefined) P.set(key, (r = lid(p[0], p[1] + 0.05, p[2]) ? 0 : 1));
      if (r) return 1;
      let n = 0;
      for (const d of map().drops) if (d.v && Math.abs(d.p[0] - p[0]) < DROP && Math.abs(d.p[2] - p[2]) < DROP) n += (d.under.length * ground.C * ground.C * d.v) / (4 * DROP * DROP);
      return n;
    },
  };
};
