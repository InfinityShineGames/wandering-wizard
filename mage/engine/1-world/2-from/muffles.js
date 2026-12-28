// 두 점 사이에서 소리가 얼마나 남나 0 ~ 1. 가로막은 것을 지나온 것과 돌아온 것을 더한다. 지나는 것은 재질의 무게와 두께가, 도는 것은 얼마나 돌아가야 하나가 정한다
import { between } from '../../0-kernel/sight.js';
import { chord } from '../../0-kernel/heat.js';
import { around, layers } from '../../0-kernel/sound.js';
// 돌아갈 데를 찾는 너비(m)와 쪽(옆 둘과 위) · 이보다 덜 남으면 더 세지 않는다 · 트인 데로 새어 나온 소리가 퍼지며 남는 몫. 잠정
const WIDE = [0.25, 0.5, 1, 2, 4],
  FAINT = 1e-4,
  LEAK = 1 / 3;
export const make =
  ({ things, blocks, kinds, truth, open }) =>
  (a, b) => {
    const G = blocks(),
      far = Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1]) + (b[2] - a[2]) * (b[2] - a[2]));
    if (far < 0.05) return 1;
    const u = [0, 1, 2].map((i) => (b[i] - a[i]) / far),
      S = new Set(),
      L = [];
    let pass = 1;
    while (pass > FAINT) {
      const o = between(G, a, b, (x) => S.has(x.k) || !things.of(x.k));
      if (!o) break;
      S.add(o.k);
      const f = things.form(o.k),
        mat = kinds[things.of(o.k).kind].mat;
      things.boxes(o.k).forEach((x, i) => {
        const c = chord(x, a, u, far),
          p = f.parts[i];
        if (c) L.push([c[0], c[1], (p?.fill ?? kinds[things.of(o.k).kind].fill ?? 1) * truth.mats[p?.mat ?? mat].dens]);
      });
      pass = layers(L);
    }
    if (!L.length) return 1;
    /* 막은 것의 가운데에서 옆과 위로 비켜 가 본다. 가장 덜 도는 길로 */ const m = (Math.min(...L.map((x) => x[0])) + Math.max(...L.map((x) => x[1]))) / 2,
      n = Math.sqrt(u[0] * u[0] + u[2] * u[2]) || 1,
      free = (p, q) => !between(G, p, q, null, 0.999, 1);
    let more = Infinity;
    for (const d of [[-u[2] / n, 0, u[0] / n], [u[2] / n, 0, -u[0] / n], [0, 1, 0]]) {
      const at = (w) => [0, 1, 2].map((i) => a[i] + u[i] * m + d[i] * w),
        open = (w) => free(a, at(w)) && free(at(w), b),
        k = WIDE.findIndex(open);
      if (k < 0) continue;
      /* 막힌 너비와 트인 너비 사이에서 가장자리를 찾는다 */ let lo = k ? WIDE[k - 1] : 0,
        hi = WIDE[k];
      for (let t = 0; t < 4; t++) {
        const w = (lo + hi) / 2;
        if (open(w)) hi = w;
        else lo = w;
      }
      more = Math.min(more, Math.sqrt(m * m + hi * hi) + Math.sqrt((far - m) * (far - m) + hi * hi) - far);
    }
    if (more < Infinity) return Math.min(1, pass + around(more));
    /* 돌아갈 데가 안 보이면 두 데가 저마다 트인 만큼 새어 나와 퍼진다 */ return Math.min(1, pass + LEAK * open(a) * open(b));
  };
