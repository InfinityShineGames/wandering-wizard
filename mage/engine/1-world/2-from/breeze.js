// 그 점을 스치는 바람. 한 자리의 바람은 여기서 한 번만 센다: 하늘의 바람 × 바닥에서 높은 만큼 × 불어오는 쪽이 트인 만큼, 거기에 스스로 움직이는 빠르기를 뺀다
// 몸도 불도 젖은 것도 떠 있는 것도 땅의 물도 이 하나를 읽는다. 무엇이 읽는지는 모른다
import { between } from '../../0-kernel/sight.js';
const RAY = [[1, 0], [0.7071, 0.7071], [0, 1], [-0.7071, 0.7071], [-1, 0], [-0.7071, -0.7071], [0, -1], [0.7071, -0.7071]],
  /* 가린 것을 찾는 거리(m). 옛 엔진의 값 */ FAR = 9,
  /* 바닥에 붙은 데의 바람의 몫과, 1m 높아질 때마다 느는 몫. 1m 가까이에서 하늘의 바람이 된다. 잠정 */ LOW = 0.25,
  RISE = 0.85,
  /* 한 분 사이에 몰아치는 바람은 가운데 바람의 이만큼 세다(잰 값 1.3 ~ 1.5의 밑). 잠정 */ GUST = 1.25,
  /* 붙들어 두는 점의 수. 넘으면 버리고 다시 센다. 답은 그대로다 */ KEEP = 20000;
export const make = ({ blocks, rev, sky, things, time, ground }) => {
  let was = -1,
    M = new Map();
  // 여덟 쪽 가운데 트인 쪽들(비트). k 저는 저를 안 가린다
  const free = (p, k) => {
    if (was !== rev() || M.size > KEEP) {
      was = rev();
      M = new Map();
    }
    const key = p.join() + (k ? ' ' + k : '');
    let v = M.get(key);
    if (v === undefined) M.set(key, (v = RAY.reduce((s, [a, b], i) => (between(blocks(), p, [p[0] + a * FAR, p[1], p[2] + b * FAR], k ? (x) => x.k === k : null, 0.999, 1) ? s : s | (1 << i)), 0)));
    return v;
  };
  // 불어 가는 쪽 d 의 바람이 그 점에 드는 몫 0 ~ 1. 불어오는 쪽이 막힌 것이 가장 크고, 불어 가는 쪽이 막힌 것은 거의 안 든다
  const share = (p, k, d) => {
    const v = free(p, k);
    return RAY.reduce((s, [a, b], i) => (v & (1 << i) ? s + 1 - a * d[0] - b * d[1] : s), 0) / RAY.length;
  };
  // 점 p 를 스치는 공기 { v [x, y, z](m/s), wind 그 빠르기, gust 몰아칠 때 }. k 거기 있는 것(저를 가리지 않는다), go 그것이 가는 빠르기, sky 하늘의 바람을 바꿔 물을 때
  const wind = (p, { k, go, v = sky.wind(), d = sky.blows() } = {}) => {
    const n = Math.sqrt(d[0] * d[0] + d[1] * d[1]) || 1,
      u = [d[0] / n, d[1] / n],
      h = p[1] - Math.max(ground.y(p[0], p[2]) ?? p[1], ground.level(p[0], p[2]) ?? -Infinity),
      w = v > 0 ? v * share(p, k, u) * Math.max(LOW, Math.min(1, LOW + RISE * h)) : 0,
      a = [u[0] * w - (go?.[0] ?? 0), -(go?.[1] ?? 0), u[1] * w - (go?.[2] ?? 0)],
      fast = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
    return { v: a, wind: fast, gust: go ? fast + w * (GUST - 1) : w * GUST };
  };
  // 그것의 가운데를 스치는 공기. 걷는 몸, 그 몸이 쥔 것, 떨어지는 것은 가는 만큼 더하거나 덜 스친다
  const on = (k) => {
    const t = time.now(),
      a = things.at(k, t).p,
      f = things.form(k);
    let by = k;
    for (let o = things.of(by); !o.at.way && !o.at.p; o = things.of(by)) by = o.at.worn ?? o.at.back ?? o.at.hand?.[0] ?? o.at.on ?? o.at.in ?? o.at.hung ?? o.at.gut ?? o.at.twig;
    return wind([a[0], a[1] + (f.lo[1] + f.hi[1]) / 2, a[2]], { k, ...(things.of(by).at.way ? { go: things.at(by, t + 1).p.map((x, i) => x - things.at(by, t).p[i]) } : {}) });
  };
  return { wind, on };
};
