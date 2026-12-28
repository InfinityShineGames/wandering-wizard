// 두 점 사이에서 소리가 얼마나 남나 0 ~ 1. 소리는 두 데를 잇는 여러 길로 온다. 길마다 가로막은 것을 지나온 만큼, 돌아온 만큼 여려지고, 가장 많이 남는 길이 정한다
// 지은 것이든 땅이든 길을 똑같이 막는다. 돌아갈 데는 막은 것의 가장자리에서 찾는다. 다 못 찾았으면 거기까지 간 만큼은 돌아야 한다
import { between } from '../../0-kernel/sight.js';
import { chord } from '../../0-kernel/heat.js';
import { around, layers } from '../../0-kernel/sound.js';
// 가장자리에서 이만큼 비켜 돈다. 그 곱절보다 좁은 틈으로는 돌아가지 못한다(m) · 땅은 이만큼마다 본다(m) · 길을 이만큼 뒤져 보고 그친다. 잠정
const PAD = 0.05,
  STEP = 0.5,
  TRIES = 60;
const len = (a, b) => Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1]) + (b[2] - a[2]) * (b[2] - a[2])),
  add = (a, d, s) => [a[0] + d[0] * s, a[1] + d[1] * s, a[2] + d[2] * s],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const make = ({ things, blocks, kinds, truth, ground }) => {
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
  return (p, q, least = 1e-4) => {
    const far = len(p, q),
      [a, b] = (p[0] - q[0] || p[2] - q[2] || p[1] - q[1]) < 0 ? [p, q] : [q, p];
    if (far < 0.05) return 1;
    const G = blocks(),
      SEEN = new Set(),
      /* [{ P 지나는 점들, n 길이, done 앞에서부터 트인 토막의 수 }] 짧은 것부터 */ Q = [{ P: [a, b], n: far, done: 0 }];
    let best = 0;
    for (let i = 0; Q.length; i++) {
      const o = Q.shift(),
        most = o.P.length > 2 ? around(o.n - far) : 1;
      if (most <= Math.max(best, least)) break;
      /* 다 못 뒤졌다. 남은 길은 적어도 이만큼은 돈다 */ if (i >= TRIES) return Math.max(best, most);
      let pass = 1,
        turns = null;
      for (let j = o.done; j + 1 < o.P.length; j++) {
        const w = way(G, o.P[j], o.P[j + 1]);
        if (!w) {
          if (!turns) o.done = j + 1;
          continue;
        }
        turns ??= w.turns;
        pass *= w.pass;
        if (turns !== w.turns) break;
      }
      best = Math.max(best, most * pass);
      if (!turns) break;
      for (const p of turns) {
        const P = [...o.P.slice(0, o.done + 1), p, ...o.P.slice(o.done + 1)],
          key = P.map((q) => q.map((v) => Math.round(v * 10)).join()).join(' ');
        if (SEEN.has(key)) continue;
        SEEN.add(key);
        Q.push({ P, n: P.slice(1).reduce((s, q, j) => s + len(P[j], q), 0), done: o.done });
      }
      Q.sort((x, y) => x.n - y.n || (JSON.stringify(x.P) < JSON.stringify(y.P) ? -1 : 1));
    }
    return best;
  };
};
