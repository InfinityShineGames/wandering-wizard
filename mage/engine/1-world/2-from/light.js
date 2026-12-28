// 이 자리에 어느 쪽에서 얼마나 빛이 오나. 해와 하늘과 뜨거운 겉이 모두 여기서 하나다. 볕의 데움도, 그늘도, 눈의 밝기도, 달군 쇠의 빛도 이것에 묻는다
// 겉끼리 주고받는 열은 여기서 안 센다(열의 법칙). 여기는 해와 하늘에서 오는 것과, 사이에 가린 몫과, 보이는 빛만 준다
import { daylight, dusk, eyes, falls, FLAME, glows, LUMENS, sunAt } from '../../0-kernel/light.js';
import { gist } from '../../0-kernel/gist.js';
import { crosses } from '../../0-kernel/sight.js';
import { ways } from './covers.js';
const /* 해는 이만큼마다 한 칸 옮겨 간다(초). 그사이의 그늘은 그대로다. 잠정 */ STEP = 600,
  /* 해를 가리는 것을 찾는 거리(m). 잠정 */ FAR = 40,
  /* 해가 하늘에서 차지하는 넓이(1m 앞에 옮겨 놓은 ㎡). 지름이 반 도다 */ DISC = 6.8e-5,
  /* 다 덮인 데에도 문틈과 되비침으로 드는 몫. 창이 작은 방의 안쪽이 바깥의 백에 하나쯤이다. 잠정 */ LEAK = 0.01,
  /* 붙들어 두는 점의 수. 넘으면 버리고 다시 센다. 답은 그대로다 */ KEEP = 4000;
export const make = ({ things, time, sky, covers, between, fires, hots }) => {
  let S = null,
    L = Object.freeze([]),
    was = '';
  // 지금의 볕 { to 해로 가는 쪽, sun 마주 본 겉에 오는 곧은 볕(W/㎡), sky 트인 데 누운 겉에 하늘에서 오는 것(W/㎡), lux 하늘이 내는 밝기 }
  const now = () => {
    const t = Math.floor(time.now() / STEP),
      v = sky.veil();
    if (S && S.t === t && S.v === v) return S;
    const s = sunAt((((t + 0.5) * STEP) % 86400) / 3600),
      d = daylight(s.up, v);
    return (S = { t, v, to: s.to, ...d, lux: LUMENS * d.sky + dusk(s.deg, v) });
  };
  // 이 점에서 해가 얼마나 보이나 0 ~ 1
  const shade = (p, but) => (now().sun ? between.passes(p, [0, 1, 2].map((i) => p[i] + now().to[i] * FAR), { sky: DISC, till: 1, only: 'still', but }) : 0);
  // 스스로 빛나는 것들 [{ k, p, lm 내는 보이는 빛, A 그 겉(㎡) }]. 타든 달궈졌든 온도가 같으면 같은 빛이다. 눈에 띄게 달라질 때만 새 목록을 준다
  const lamps = () => {
    const M = [];
    for (const f of fires()) if (f.shows) ((A) => M.push({ k: f.k, p: f.p, A, lm: f.ember ? glows(things.of(f.k).s.heat ?? 0) * A : FLAME * f.W }))(Math.max(0.05, f.site.bare));
    for (const h of hots()) M.push({ k: h.k, p: h.p, A: h.A, lm: glows(things.of(h.k).s.heat) * h.A });
    const N = M.filter((o) => o.lm > 1e-3).map((o) => ({ ...o, p: o.p.map((v) => Math.round(v * 5) / 5), lm: gist(o.lm, 1, 1) })),
      key = JSON.stringify(N);
    if (key !== was) {
      was = key;
      L = Object.freeze(N);
    }
    return L;
  };
  // 불빛이 나는 점
  const wick = (o) => [o.p[0], o.p[1] + 0.1, o.p[2]];
  const bright = (p) => {
    const { sun, lux } = now();
    let v = LUMENS * sun * shade(p) + lux * (1 - covers(p)) + LEAK * (LUMENS * sun + lux);
    const more = [];
    for (const o of lamps()) {
      const q = wick(o),
        d = Math.sqrt((q[0] - p[0]) * (q[0] - p[0]) + (q[1] - p[1]) * (q[1] - p[1]) + (q[2] - p[2]) * (q[2] - p[2])),
        w = o.lm * falls(o.A, d);
      /* 벌써 있는 빛의 백에 하나도 안 되는 것은 표가 안 난다. 저를 담은 화덕에는 안 막힌다. 움직이는 몸의 그늘은 아직 안 센다 */ if (w > 0.01 * v) more.push(w * between.passes(p, q, { sky: o.A / Math.max(0.04, d * d), but: o.k, till: 0.98, only: 'still' }));
    }
    return more.sort((a, b) => a - b).reduce((s, x) => s + x, v);
  };
  // 이 점의 밝기(lx). 같은 점을 거듭 물으므로 붙들어 두고, 하늘이나 불이 달라지면 버리고, 그 점에서 해와 하늘과 불로 가는 길을 스친 것이 있으면 그 점만 다시 센다
  let M = new Map(),
    C = [];
  const lux = (p) => {
    const N = [now(), lamps(), between.changed()];
    if (C[0] !== N[0] || C[1] !== N[1]) M = new Map();
    else if (C[2] !== N[2]) {
      const L = between.since(C[2]);
      if (!L) M = new Map();
      else {
        const { sun, to } = N[0];
        for (const [key, o] of M) if (L.some((b) => ways(o.p).some((q) => crosses(b, o.p, q)) || (sun && crosses(b, o.p, [0, 1, 2].map((i) => o.p[i] + to[i] * FAR))) || N[1].some((l) => crosses(b, o.p, wick(l))))) M.delete(key);
      }
    }
    C = N;
    const key = p.join();
    let o = M.get(key);
    if (!o) {
      if (M.size > KEEP) M = new Map();
      M.set(key, (o = { p: [...p], v: bright(p) }));
    }
    return o.v;
  };
  return {
    now,
    shade,
    lamps,
    // n 쪽을 보는 겉 1㎡ 에 해와 하늘에서 오는 것(W). but 빼고 볼 것(그 겉의 임자)
    on: (p, n, but) => {
      const { to, sun, sky: S } = now(),
        c = n[0] * to[0] + n[1] * to[1] + n[2] * to[2];
      return (sun && c > 0 ? sun * c * shade(p, but) : 0) + S * (1 - covers(p)) * 0.5 * (1 + n[1]);
    },
    // 트인 데의 밝기를 눈이 느끼는 만큼 0 ~ 1
    outside: () => eyes(LUMENS * now().sun + now().lux),
    lux,
    // 스스로 내는 빛(겉 1㎡ 의 lm). 빛나지 않으면 0
    shine: (k) => {
      const o = lamps().find((o) => o.k === k);
      return o ? o.lm / o.A : 0;
    },
  };
};
