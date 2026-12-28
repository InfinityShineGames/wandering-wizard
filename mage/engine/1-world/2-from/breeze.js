// 그 자리에 바람이 얼마나 드나. 둘레 여덟 쪽 가운데 트인 만큼이다
import { between } from '../../0-kernel/sight.js';
const RAY = [[1, 0], [0.7071, 0.7071], [0, 1], [-0.7071, 0.7071], [-1, 0], [-0.7071, -0.7071], [0, -1], [0.7071, -0.7071]],
  /* 벽을 찾는 거리 · 바람막이가 되는 거리(m) · 재는 높이. 옛 엔진의 값 */ FAR = 9,
  LEE = 4.5,
  UP = 1.1,
  /* 바닥에 붙은 데의 바람의 몫. 잠정 */ LOW = 0.25;
export const make = ({ blocks, rev, sky, things, time, ground }) => {
  let was = -1,
    M = new Map();
  // 그 점에서 본 트인 몫 0 ~ 1. 반 미터 안은 같은 데로 본다
  const round = (p) => {
    if (was !== rev()) {
      was = rev();
      M = new Map();
    }
    const i = Math.floor(p[0] * 2) / 2 + 0.25,
      y = Math.floor(p[1] * 2) / 2 + 0.25,
      j = Math.floor(p[2] * 2) / 2 + 0.25,
      key = i + ' ' + y + ' ' + j;
    let v = M.get(key);
    if (v === undefined) M.set(key, (v = RAY.filter(([a, b]) => !between(blocks(), [i, y, j], [i + a * FAR, y, j + b * FAR], null, 0.999, 1)).length / 8));
    return v;
  };
  /* 거기 선 이의 가슴께에서 */ const open = (p) => round([p[0], p[1] + UP, p[2]]);
  // 그것의 겉을 스치는 공기 [x, y, z](m/s). 바람은 바닥 가까이에서 느리고, 그것이 움직이면(걷는 몸, 그 몸이 쥔 것, 떨어지는 것) 그만큼 더하거나 덜 스친다. 몸도 불도 젖은 것도 이 하나를 읽는다
  const flow = (k) => {
    const t = time.now(),
      a = things.at(k, t).p,
      f = things.form(k);
    let by = k;
    for (let o = things.of(by); !o.at.way && !o.at.p; o = things.of(by)) by = o.at.worn ?? o.at.back ?? o.at.hand?.[0] ?? o.at.on ?? o.at.in ?? o.at.hung ?? o.at.gut ?? o.at.twig;
    const m = things.of(by).at.way ? things.at(by, t + 1).p.map((x, i) => x - things.at(by, t).p[i]) : [0, 0, 0],
      h = a[1] + (f.lo[1] + f.hi[1]) / 2 - (ground.y(a[0], a[2]) ?? a[1]),
      w = sky.wind() * open(a) * Math.max(LOW, Math.min(1, LOW + 0.85 * h)),
      d = sky.blows(),
      n = Math.sqrt(d[0] * d[0] + d[1] * d[1]) || 1;
    return [(d[0] / n) * w - m[0], -m[1], (d[1] / n) * w - m[2]];
  };
  return {
    round,
    open,
    at: (p) => sky.wind() * open(p),
    /* 그것의 겉을 스치는 공기의 빠르기(m/s) */ over: (k) => {
      const [x, y, z] = flow(k);
      return Math.sqrt(x * x + y * y + z * z);
    },
    flow,
    // 바람이 불어오는 쪽을 무엇이 막았나. 저는 뺀다
    lee: (p, k) => {
      const d = sky.blows(),
        n = Math.sqrt(d[0] * d[0] + d[1] * d[1]) || 1;
      return !!between(blocks(), [p[0], Math.max(p[1], 0) + 0.3, p[2]], [p[0] - (d[0] / n) * LEE, Math.max(p[1], 0) + 0.3, p[2] - (d[1] / n) * LEE], (b) => b.k === k, 0.999, 1);
    },
  };
};
