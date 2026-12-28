// 몸 밑. 앉거나 누운 몸이 어디에 서고 무엇에 얼마나 받쳐지나. 몸의 길이와 너비를 짚어 그 밑의 면을 본다: 앉는 것과 눕는 것이 따로 있지 않고, 몸이 얹힐 만한 면이 있을 뿐이다
import { spanAt, spin, boxOf, moved, overlap, NOTURN } from '../../0-kernel/shape.js';
import { fills } from '../../0-kernel/drape.js';
// 이 높이까지는 올라앉는다(m) · 이만큼 낮은 데는 몸이 닿은 것이다 · 몸은 이만큼 눌려 비집고 든다. 잠정
const RISE = 0.2,
  CLOSE = 0.06,
  SQUEEZE = 0.1;
export const make = ({ things, bodies, ground, kinds, truth, time }) => {
  const matOf = (o, i) => truth.mats[things.form(o.k).parts[i]?.mat ?? kinds[o.kind].mat];
  // 짚어 볼 점들 [옆 -1~1, 앞뒤 -1~1, 몸에서 잰 점]. 누운 몸은 머리에서 발까지 다섯 데, 앉은 몸은 엉덩이의 아홉 데
  const probes = (s) => {
    const long = Math.abs(s.rod[1][2] - s.rod[0][2]) / 2;
    return (long ? [-1, -0.5, 0, 0.5, 1] : [-1, 0, 1]).flatMap((v) => [-1, 0, 1].map((u) => [u, v, [u * s.r * 0.7, 0, v * (long ? long * 0.9 : s.r * 0.7)]]));
  };
  // 이 몸 k 가 모양 s 로 세계의 (p, q)에 있으면 { y 몸의 밑면, share 정말 받쳐진 몫, soft 무른 겉 켜의 두께, holds 몸이 넘어지지 않고 얹히나, by 가장 많이 받친 것, laps 단단한 것에 파고든 깊이, into 밑이 아니라 몸이 들어설 데에 있는 것들 }. 밑에 아무것도 없으면 null. feet 발로 선 몸은 발밑의 높이 그대로다
  const at = (k, s, p, q = NOTURN, feet) => {
    const t = time.now(),
      top = p[1] + RISE,
      /* 지금 내 위에 얹힌 것은 내가 움직이면 흘러내린다 */ mine = things.still(k) ? Math.max(...things.boxes(k, t).map((b) => b.c[1] + b.e[1])) : null,
      load = (o) => o.at.on === k || (mine !== null && Math.abs(Math.min(...things.boxes(o.k, t).map((b) => b.c[1] - b.e[1])) - mine) < 0.03),
      near = things.near(p, 1.1, t).filter((o) => o.k !== k && !bodies.of(o.k) && things.still(o.k) && !things.form(o.k).flows && o.at.hung === undefined && o.at.twig === undefined && !load(o)),
      B = near.flatMap((o) => {
        const f = things.form(o.k),
          /* 발에 밟히는 부스러기는 몸을 들어 올리지 않는다 */ big = f.hi[1] - f.lo[1] > RISE / 2 || Math.min(f.hi[0] - f.lo[0], f.hi[2] - f.lo[2]) > RISE;
        return big ? things.boxes(o.k, t).map((b, i) => ({ b, m: matOf(o, i), k: o.k })) : [];
      }),
      P = probes(s).map(([u, v, l]) => {
        const d = spin(q, l),
          x = p[0] + d[0],
          z = p[2] + d[2],
          g = ground.y(x, z),
          L = B.map(({ b, m, k }) => ({ s: spanAt(b, x, z), m, k }))
            .filter((c) => c.s && c.s[1] <= top)
            .sort((a, b) => b.s[1] - a.s[1]);
        let soft = 0,
          y = g;
        if (L.length && (g === null || L[0].s[1] > g)) {
          y = L[0].s[1];
          /* 무른 켜가 이어진 데까지 */ for (const c of L) {
            if (!c.m?.soft || c.s[1] < y - soft - 0.01) break;
            soft = Math.max(soft, y - c.s[0]);
          }
        } else L.length = 0;
        return { u, v, y, soft, solid: L.length > 0, k: L[0]?.k ?? 0 };
      }).filter((c) => c.y !== null);
    if (!P.length) return null;
    const mid = P.filter((c) => !c.u && !c.v)[0],
      /* 땅은 기울어도 몸을 따라 받친다. 단단한 것은 가장 높은 데가 받친다 */ y = feet ? p[1] : Math.max(mid?.y ?? -Infinity, ...P.filter((c) => c.solid).map((c) => c.y)),
      earth = mid && !mid.solid && mid.y === y,
      /* 땅에 누운 몸은 곧은 막대다: 가운데를 사이에 둔 가장 높은 두 데에 걸친다. rise 가운데의 높이, tilt 몸이 기운 만큼. 비탈은 고른 것이다 */ tops = [...P.reduce((M, c) => M.set(c.v, Math.max(M.get(c.v) ?? -Infinity, c.y)), new Map())],
      rise = Math.max(...tops.flatMap(([a, h]) => tops.filter(([b]) => a <= 0 && b >= 0).map(([b, k]) => (a === b ? h : h - ((k - h) * a) / (b - a))))),
      slope = (side) => tops.filter(([v]) => v * side > 0).map(([v, h]) => (h - rise) / v),
      tilt = Math.max(...slope(1), Math.min(0, ...slope(-1))),
      line = (c) => (earth ? rise + tilt * c.v : y),
      meets = (c, least) => Math.abs(c.y - line(c)) <= Math.max(least, fills(c.soft)),
      on = P.filter((c) => meets(c, earth ? 0 : CLOSE)),
      /* 그 줄이 얹혔나: 가운데가 닿았거나 양옆이 닿았다. 한쪽 옆구리만 걸친 몸은 굴러 떨어진다 */ held = (v) => [[0], [-1, 1]].some((U) => U.every((u) => P.some((c) => c.u === u && c.v === v && meets(c, CLOSE)))),
      me = moved(boxOf(s), [p[0], y, p[2]], q),
      /* 디디거나 깔 것이 아니라 몸이 들어설 데를 차지한 것 */ into = near.filter((o) => things.boxes(o.k, t).every((b) => b.c[1] - b.e[1] > y + RISE) && things.boxes(o.k, t).some((b, i) => !matOf(o, i)?.soft && overlap(b, me) > SQUEEZE)).map((o) => o.k),
      /* 무른 것에는 파묻힌다 */ laps = near.filter((o) => !into.includes(o.k)).reduce((n, o) => Math.max(n, ...things.boxes(o.k, t).map((b, i) => (matOf(o, i)?.soft ? 0 : overlap(b, me)))), 0);
    const by = new Map();
    for (const c of on) by.set(c.k, (by.get(c.k) ?? 0) + 1);
    return {
      y,
      by: [...by].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] ?? 0,
      share: on.length / probes(s).length,
      soft: on.length ? on.reduce((a, c) => a + c.soft, 0) / on.length : 0,
      /* 앉은 몸은 가운데가, 누운 몸은 가운데와 그 양쪽(어깨와 허벅지)이 다 얹혀야 한다. 발과 머리끝은 나가 있어도 된다 */ holds: (s.rod[0][2] === s.rod[1][2] ? [0] : [-0.5, 0, 0.5]).every(held),
      laps,
      into,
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
    SQUEEZE,
  };
};
