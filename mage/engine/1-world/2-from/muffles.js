// 두 점 사이에서 소리가 얼마나 남나 0 ~ 1. 소리는 두 데를 잇는 여러 길로 온다. 길마다 가로막은 것을 지나온 만큼, 돌아온 만큼 여려지고, 가장 많이 남는 길이 정한다
// 지은 것이든 땅이든 길을 똑같이 막는다. 돌아갈 데는 막은 것의 가장자리에서 찾는다. 다 못 찾았으면 거기까지 간 만큼은 돌아야 한다
import { between } from '../../0-kernel/sight.js';
import { chord } from '../../0-kernel/heat.js';
import { around, layers } from '../../0-kernel/sound.js';
// 가장자리에서 이만큼 비켜 돈다. 그 곱절보다 좁은 틈으로는 돌아가지 못한다(m) · 땅은 이만큼마다 본다(m) · 길을 이만큼 뒤져 보고 그친다. 잠정
const PAD = 0.05,
  STEP = 0.5,
  TRIES = 120,
  /* 붙들어 두는 수. 넘으면 버리고 다시 센다. 답은 그대로다 */ KEEP = 4000;
const len = (a, b) => Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1]) + (b[2] - a[2]) * (b[2] - a[2])),
  add = (a, d, s) => [a[0] + d[0] * s, a[1] + d[1] * s, a[2] + d[2] * s],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// rev 막는 것이 바뀐 판
export const make = ({ things, blocks, kinds, truth, ground, rev }) => {
  // 이 점을 품은 상자
  const holds = (G, p) => {
    for (const b of G.get(Math.floor(p[0] / 2) * 4096 + Math.floor(p[2] / 2)) ?? []) {
      const f = b.f,
        x = p[0] - f[0],
        y = p[1] - f[1],
        z = p[2] - f[2];
      if (things.of(b.k) && [0, 1, 2].every((i) => Math.abs(x * f[6 + i * 3] + y * f[7 + i * 3] + z * f[8 + i * 3]) < f[15 + i] + PAD)) return b;
    }
    return null;
  };
  // p 에서 d 쪽으로, 맞붙은 것들을 다 지나 처음 트인 데. 땅의 끝까지 막혔으면 null
  const edge = (G, p, d) => {
    let q = p;
    for (let i = 0; i < 200; i++) {
      const b = holds(G, q),
        y = ground.y(q[0], q[2]);
      if (y === null || y === undefined) return null;
      if (b) q = add(q, d, (chord(b, q, d, 1e3)?.[1] ?? 0) + 2 * PAD);
      else if (q[1] < y + PAD) {
        if (d[1] < -0.1) return null;
        q = d[1] > 0.5 ? add(q, d, (y + 2 * PAD - q[1]) / d[1]) : add(q, d, STEP);
      } else return q;
    }
    return null;
  };
  // a 에서 b 로 곧게 갈 때: pass 지나서 남는 몫, turns 처음 막은 것의 가장자리들. 막은 것이 없으면 null
  const way = (G, a, b) => {
    const n = len(a, b),
      u = [0, 1, 2].map((i) => (b[i] - a[i]) / n),
      S = new Set(),
      L = [];
    let first = null /* 처음 막은 데 [거리, 거기서 비켜 갈 데들] */;
    for (;;) {
      const o = between(G, a, b, (x) => S.has(x.k + ' ' + x.i) || !things.of(x.k));
      if (!o) break;
      S.add(o.k + ' ' + o.i);
      const c = chord(o, a, u, n);
      if (!c) continue;
      const f = o.f,
        p = things.form(o.k).parts[o.i],
        kind = kinds[things.of(o.k).kind],
        X = [0, 1, 2].map((i) => [f[6 + i * 3], f[7 + i * 3], f[8 + i * 3]]),
        /* 길과 가장 나란한 쪽을 뺀 두 쪽으로 비켜 간다 */ k = [0, 1, 2].sort((i, j) => Math.abs(dot(X[j], u)) / f[15 + j] - Math.abs(dot(X[i], u)) / f[15 + i] || i - j)[0],
        D = X.filter((_, i) => i !== k),
        mid = add(a, u, (c[0] + c[1]) / 2),
        /* 가는 것만 너비를 잰다. 여럿이 맞붙어 있으면 붙은 것까지가 너비다 */ thin = Math.min(...[0, 1, 2].filter((i) => i !== k).map((i) => f[15 + i])) < 0.5,
        near = !first || c[0] < first[0],
        E = near || thin ? D.map((d) => [1, -1].map((s) => edge(G, mid, d.map((v) => v * s)))) : null,
        wide = thin ? Math.min(...E.map(([x, y]) => (x && y ? len(x, y) - 4 * PAD : 1e3))) : 1e3;
      L.push([c[0], c[1], (p?.fill ?? kind.fill ?? 1) * truth.mats[p?.mat ?? kind.mat].dens, wide]);
      if (near) first = [c[0], E.flat().filter(Boolean)];
    }
    /* 땅에 묻힌 토막마다. 그 가장 높은 데와 두 옆으로 비켜 간다 */ const flat = Math.sqrt(u[0] * u[0] + u[2] * u[2]) * n,
      N = Math.ceil(flat / STEP);
    let from = null,
      top = null;
    for (let i = 1; i <= N; i++) {
      const p = add(a, u, (n * i) / N),
        over = i < N ? (ground.y(p[0], p[2]) ?? -1e9) - p[1] : -1;
      if (over > 0) {
        from ??= (n * (i - 0.5)) / N;
        if (!top || over > top[0]) top = [over, p];
      } else if (from !== null) {
        L.push([from, (n * (i - 0.5)) / N, ground.dens]);
        if (!first || from < first[0]) {
          const side = [(-u[2] * n) / flat, 0, (u[0] * n) / flat];
          first = [from, [edge(G, top[1], [0, 1, 0]), edge(G, top[1], side), edge(G, top[1], side.map((v) => -v))].filter(Boolean)];
        }
        from = top = null;
      }
    }
    return first && { pass: layers(L), turns: first[1] };
  };
  // least 이보다 덜 남으면 어차피 안 들린다. 거기서 그친다. 어느 쪽에서 재도 같다
  const find = (a, b, least) => {
    const far = len(a, b),
      G = blocks(),
      straight = way(G, a, b);
    if (!straight) return 1;
    /* 알아낸 가장자리들 { p, g a 에서 거기까지 트인 길의 길이 } · 아직 안 가 본 토막 [어디서, 어디로, 그리로 가면 모두 얼마]. 가장 짧을 것부터 가 본다 */ const N = [{ p: b }],
      from = [{ p: a, g: 0 }],
      Q = [],
      SEEN = new Set(),
      add = (r, x) => Q.push([r, x, r.g + len(r.p, x.p) + len(x.p, b)]),
      know = (L) => {
        for (const p of L) {
          const key = p.map((v) => Math.round(v * 10)).join();
          if (SEEN.has(key)) continue;
          SEEN.add(key);
          const x = { p };
          N.push(x);
          for (const r of from) add(r, x);
        }
      };
    know(straight.turns);
    for (let i = 0; Q.length; i++) {
      let j = 0;
      for (let q = 1; q < Q.length; q++) if (Q[q][2] < Q[j][2]) j = q;
      const [r, x, n] = Q.splice(j, 1)[0],
        left = around(n - far);
      /* 남은 길은 다 이만큼 넘게 돈다. 다 못 가 봤어도 그렇다 */ if (left <= Math.max(straight.pass, least) || i >= TRIES) return Math.max(straight.pass, left);
      if (x.g !== undefined) continue;
      const w = way(G, r.p, x.p);
      if (w) know(w.turns);
      else if (x === N[0]) return Math.max(straight.pass, left);
      else {
        x.g = r.g + len(r.p, x.p);
        from.push(x);
        for (const y of N) if (y.g === undefined) add(x, y);
      }
    }
    /* 갈 데를 다 가 봤다. 빈틈없이 막혔다 */ return straight.pass;
  };
  let at = '',
    M = new Map(); /* 두 데 → [남는 몫, 어디까지 따졌나]. 막는 것이 바뀌면 처음부터 */
  return (p, q, least = 1e-4) => {
    const [a, b] = (p[0] - q[0] || p[2] - q[2] || p[1] - q[1]) < 0 ? [p, q] : [q, p];
    if (len(a, b) < 0.05) return 1;
    if (at !== rev() || M.size > KEEP) {
      at = rev();
      M = new Map();
    }
    const key = a.join() + ' ' + b.join(),
      was = M.get(key);
    /* 덜 따진 것은 다시 센다. 따진 데까지에서는 답이 같다 */ if (was && (was[1] <= least || was[0] > was[1])) return was[0];
    const v = find(a, b, least);
    M.set(key, [v, least]);
    return v;
  };
};
