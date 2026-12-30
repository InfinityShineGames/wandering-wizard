// 몸 밑. 앉거나 누운 몸이 어디에 서고 무엇에 얼마나 받쳐지나. 몸의 길이와 너비를 짚어 그 밑의 면을 본다: 앉는 것과 눕는 것이 따로 있지 않고, 몸이 얹힐 만한 면이 있을 뿐이다
import { spanAt, spin, boxOf, moved, overlap, lowOver, NOTURN } from '../../0-kernel/shape.js';
import { cushions, press } from '../../0-kernel/drape.js';
import { matters } from '../../0-kernel/grid.js';
import { astride } from '../../0-kernel/body.js';
// 이만큼 낮은 데는 몸이 닿은 것이다(m) · 이 높이까지는 올라앉는다: 더 높은 데 있는 것은 몸이 들어설 데에 있는 것이다 · 어깨를 틀어 제 반 굵기의 이만큼까지 비집고 든다. 잠정
const CLOSE = 0.06;
export const RISE = 0.2,
  SQUEEZE = 0.6;
export const make = ({ things, bodies, ground, kinds, truth, time }) => {
  const gives = (o, i) => cushions(truth.mats[things.form(o.k).parts[i]?.mat ?? kinds[o.kind].mat], o.s);
  // 짚어 볼 점들 [옆 -1~1, 앞뒤 -1~1, 몸에서 잰 점]. 누운 몸은 머리에서 발까지 다섯 데, 앉은 몸은 엉덩이의 아홉 데
  const probes = (s) => {
    const long = Math.abs(s.rod[1][2] - s.rod[0][2]) / 2;
    return (long ? [-1, -0.5, 0, 0.5, 1] : [-1, 0, 1]).flatMap((v) => [-1, 0, 1].map((u) => [u, v, [u * s.r * 0.7, 0, v * (long ? long * 0.9 : s.r * 0.7)]]));
  };
  // 이 몸 k 가 모양 s 로 세계의 (p, q)에 있으면 { y 몸의 밑면, share 무게가 고르게 나뉜 몫, sink 묻힌 깊이, holds 몸이 넘어지지 않고 얹히나, by 가장 많이 받친 것, laps 옆의 단단한 것과 남의 몸에 파고든 몫(비집고 들 수 있는 만큼이 1) }. 밑에 아무것도 없으면 null. feet 발로 선 몸은 발밑의 높이 그대로다
  const at = (k, s, p, q = NOTURN, feet) => {
    const t = time.now(),
      top = p[1] + RISE,
      /* 지금 내 위에 얹힌 것은 내가 움직이면 흘러내린다 */ mine = things.still(k) ? Math.max(...things.boxes(k, t).map((b) => b.c[1] + b.e[1])) : null,
      load = (o) => o.at.on === k || (mine !== null && Math.abs(Math.min(...things.boxes(o.k, t).map((b) => b.c[1] - b.e[1])) - mine) < 0.03),
      all = things.near(p, 1.1, t).filter((o) => o.k !== k && things.still(o.k) && !things.form(o.k).flows && o.at.hung === undefined && !load(o)),
      B = all.filter((o) => !bodies.of(o.k)).flatMap((o) => things.boxes(o.k, t).map((b, i) => ({ b, m: gives(o, i), k: o.k }))),
      P = probes(s).map(([u, v, l]) => {
        const d = spin(q, l),
          x = p[0] + d[0],
          z = p[2] + d[2],
          g = ground.y(x, z),
          L = B.map(({ b, m, k }) => ({ s: spanAt(b, x, z), m, k }))
            .filter((c) => c.s && c.s[1] <= top)
            .sort((a, b) => b.s[1] - a.s[1]);
        let deep = 0,
          y = g;
        if (L.length && (g === null || L[0].s[1] > g)) {
          y = L[0].s[1];
          /* 맞붙어 쌓인 데까지. 돌도 제 밑의 짚에 꺼진다 */ let low = y;
          for (const c of L) {
            if (c.s[1] < low - 0.01) break;
            deep += c.m * Math.max(0, low - c.s[0]);
            low = Math.min(low, c.s[0]);
          }
        } else L.length = 0;
        return { u, v, y, deep, solid: L.length > 0, k: L[0]?.k ?? 0 };
      }).filter((c) => c.y !== null);
    if (!P.length) return null;
    const mid = P.filter((c) => !c.u && !c.v)[0],
      /* 땅이든 널이든 솟은 데부터 눌려 받는다 */ { F, share, sink, line } = press(P.map((c) => [c.v, c.y, c.deep]), { n: probes(s).length, kg: things.load(k), r: s.r, long: Math.abs(s.rod[1][2] - s.rod[0][2]) }),
      /* 몸의 밑면은 정말 받치는 것 가운데 가장 높은 데다 */ y = feet ? p[1] : Math.max(mid?.y ?? -Infinity, ...P.filter((c, i) => c.solid && F[i] > 0).map((c) => c.y)),
      /* 그 줄이 얹혔나: 가운데가 닿았거나 양옆이 닿았다. 한쪽 옆구리만 걸친 몸은 굴러 떨어진다 */ held = (v) => [[0], [-1, 1]].some((U) => U.every((u) => P.some((c) => c.u === u && c.v === v && c.y > line(v) - CLOSE))),
      me = moved(boxOf(s), [p[0], y, p[2]], q),
      /* 무른 것에는 파묻히고, 위에 있는 것은 일어서며 민다(rise). 발로 선 몸은 작은 것을 비켜 딛고, 두 다리 사이에 드는 것은 거기 둔다 */ laps = all
        .filter((o) => !feet || (matters(things.form(o.k)) && !astride(s, bodies.of(k).tall, things.boxes(o.k, t), [p[0], y, p[2]])))
        .reduce((n, o) => Math.max(n, ...things.boxes(o.k, t).map((b, i) => (lowOver(b, me) > y + RISE ? 0 : ((1 - gives(o, i)) * overlap(b, me)) / (SQUEEZE * s.r)))), 0);
    const by = new Map();
    P.forEach((c, i) => by.set(c.k, (by.get(c.k) ?? 0) + F[i]));
    return {
      y,
      by: [...by].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] ?? 0,
      share,
      sink,
      /* 앉은 몸은 가운데가, 누운 몸은 가운데와 그 양쪽(어깨와 허벅지)이 다 얹혀야 한다. 발과 머리끝은 나가 있어도 된다 */ holds: (s.rod[0][2] === s.rod[1][2] ? [0] : [-0.5, 0, 0.5]).every(held),
      laps,
    };
  };
  return {
    at,
    // 지금 앉거나 누운 몸의 밑. 들렸거나 떨어지는 중이면 null
    of: (k) => {
      if (!things.still(k)) return null;
      const w = things.at(k, time.now());
      return at(k, things.of(k).shape[0], w.p, w.q);
    },
  };
};
