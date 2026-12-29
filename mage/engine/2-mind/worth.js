// 값의 자. 못 견디는 만큼을 때로 쌓은 넓이 하나로 얻는 것과 드는 것을 다 잰다(docs/MIND.md 5-3). 때는 분이다
import { ln } from '../0-kernel/num.js';
import { press } from '../0-kernel/press.js';
export { press };
const slope = (x, w = 0) => ((3 * x * x) / 1e4) * (1 - w + (w * x * x * x) / 5e5),
  /* press 를 0부터 v 까지 쌓은 넓이 */ under = (v, w) => ((v * v * v * v) / 4e4) * (1 - w + (w * v * v * v) / 1.75e6),
  root4 = (v) => Math.sqrt(Math.sqrt(v)),
  /* 내다보는 끝(분). 한 해 */ END = 525600;
// x 에서 시작해 분마다 r 씩 오르는 느낌을 n 분 견디는 넓이
export const pile = (x, r, n, w = 0) => {
  if (!(n > 0)) return 0;
  /* 해(다침 · 앓음)는 100을 넘어 쌓인다. 느껴지는 것은 100까지라, 넘은 만큼은 끝에 머무는 때가 된다 */ if (x > 100) return ((k) => 100 * k + pile(100, r, n - k, w))(r < 0 ? Math.min(n, (100 - x) / r) : n);
  const a = Math.max(0, x),
    b = Math.max(0, Math.min(100, x + r * n));
  /* 끝까지 오르거나 다 풀린 뒤로는 그대로다 */ if (Math.abs(b - a) < 1e-9) return a > 0 ? press(a, w) * n : 0;
  const k = Math.min(n, (b - a) / r);
  return ((under(b, w) - under(a, w)) * k) / (b - a) + (n > k ? press(b, w) * (n - k) : 0);
};
// 끝이 어디인지는 모른다. x 만큼 찼을 때 벌써 끝일 것 같은 만큼 0 ~ 1. 끝으로 갈수록 가파르게 는다. 여덟 제곱은 잠정(80이면 여섯에 하나, 90이면 다섯에 둘)
export const edge = (x) => {
  const v = Math.max(0, Math.min(100, x)) / 100,
    q = v * v * v * v;
  return q * q;
};
// 그것을 때로 쌓은 넓이. 견디는 힘은 여기에도 같은 꼴로 걸린다
export const brim = (x, r, n, w = 0) => {
  if (!(n > 0)) return 0;
  const a = Math.max(0, Math.min(100, x)),
    b = Math.max(0, Math.min(100, x + r * n)),
    p = edge(a),
    q = edge(b);
  if (Math.abs(b - a) < 1e-9) return p * (1 - w + w * p) * n;
  const k = Math.min(n, (b - a) / r),
    f = q * b * ((1 - w) / 9 + (w * q) / 17) - p * a * ((1 - w) / 9 + (w * p) / 17);
  return (f * k) / (b - a) + q * (1 - w + w * q) * (n - k);
};
// 한 번 채우는 데 K 가 들고 느낌이 분마다 r 씩 오를 때 가장 싸게 사는 법 { at 그때의 느낌, every 몇 분마다, c 분마다 드는 것 }
// 그때의 못 견디는 만큼이 곧 c 다. 지금 못 견디는 것이 c 를 넘으면 갈 때다
const cycle = (K, r, w) => {
  if (!(r > 0) || !(K > 0)) return { at: 0, every: Infinity, c: 0 };
  let at = Math.min(100, root4((4e4 * K * r) / (3 * (w > 0 ? Math.max(0.02, 1 - w) : 1))));
  /* 견디는 힘이 있으면 at × press(at) - 넓이 = K r 인 데를 몇 번 다가가며 찾는다 */ if (w)
    for (let i = 0; i < 6; i++) {
      const p = press(at, w);
      at = Math.max(1e-3, Math.min(100, at + (K * r - at * p + under(at, w)) / Math.max(1e-6, at * slope(at, w))));
    }
  const every = at / r;
  return { at, every, c: K / every + under(at, w) / at };
};
// 한 번 채울 때마다 해가 함께 온다고 믿을 때. bad [[한 번에 오는 해, 더 나빠질 데가 남은 만큼(분마다)], …]. 앓는 것도 다치는 것도 저마다 끝이 있어서, 자주 해서 줄곧 그런 것보다 더 잃지는 않는다. 둘 가운데 싼 쪽
export const tour = (K, bad, r, w = 0) => {
  const B = bad.reduce((s, [b]) => s + b, 0),
    a = cycle(K + B, r, w);
  if (!(B > 0)) return a;
  const b = cycle(K, r, w),
    c = b.c + bad.reduce((s, [q, room]) => s + Math.min(q / b.every, room), 0);
  return c < a.c ? { ...b, c } : a;
};
// 1분 걷는 데 드는 것: 오른 지침이 다음 잠까지, 그리고 그 잠이 풀 때까지 남아 못 견디는 만큼 + 타고난 귀찮음. left 잠까지 남은 분
// up 걸으면 서 있을 때보다 분마다 더 지치는 만큼, down 누워 자면 분마다 풀리는 만큼. 둘 다 겪은 줄에서 온다(lore 의 bare)
export const toil = (tired, left, lazy, up, down, w = 0) => lazy + slope(tired, w) * Math.max(0, up) * (left + (down > 0 ? tired / down / 2 : left));
// 지금부터 t 분 뒤까지의 앞날을 다 더한 무게. 먼 앞날일수록 1 / (1 + 때/H) 로 가볍다. 사람은 이렇게 깎아 본다(쌍곡선 할인). 끝은 한 해
export const weight = (t, H) => H * ln(1 + Math.min(t, END) / H);
export const ALL = END;
