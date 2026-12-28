// 값의 자. 못 견디는 만큼을 때로 쌓은 넓이 하나로 얻는 것과 드는 것을 다 잰다(docs/MIND.md 5-3). 때는 분이다
// 못 견디는 만큼 0 ~ 100. 조금일 때는 거의 0이고 끝에서 가파르다. 문턱이 없다. 세제곱은 사람이 하루에 마시고 먹는 횟수에 맞춰 고른 것이다. 잠정
// w 견디는 힘 -1 ~ 1(docs/NATURE.md 의 의지). 0과 끝은 누구에게나 같고 그 사이를 느끼는 만큼이 다르다: 못 견디는 몫 f 를 f(1 - w(1 - f)) 로 느낀다. w 가 0이면 f 그대로이고 1이면 f 의 제곱이다
export const press = (x, w = 0) => (x <= 0 ? 0 : x >= 100 ? 100 : ((v) => v * (1 - w + (w * v) / 100))((x * x * x) / 1e4));
const slope = (x, w = 0) => ((3 * x * x) / 1e4) * (1 - w + (w * x * x * x) / 5e5),
  /* press 를 0부터 v 까지 쌓은 넓이 */ under = (v, w) => ((v * v * v * v) / 4e4) * (1 - w + (w * v * v * v) / 1.75e6),
  root4 = (v) => Math.sqrt(Math.sqrt(v)),
  /* 내다보는 끝(분). 한 해 */ END = 525600;
// 자연로그. 기기마다 답이 같도록 더하기와 곱하기로만 센다
const ln = (x) => {
  let n = 0;
  for (; x > 1.5; x /= 2) n++;
  const y = (x - 1) / (x + 1),
    z = y * y;
  return n * 0.6931471805599453 + 2 * y * (1 + z * (1 / 3 + z * (1 / 5 + z * (1 / 7 + z / 9))));
};
// x 에서 시작해 분마다 r 씩 오르는 느낌을 n 분 견디는 넓이
export const pile = (x, r, n, w = 0) => {
  if (!(n > 0)) return 0;
  const a = Math.max(0, x),
    b = Math.max(0, Math.min(100, x + r * n));
  /* 끝까지 오르거나 다 풀린 뒤로는 그대로다 */ return Math.abs(b - a) < 1e-9 ? press(a, w) * n : ((k) => ((under(b, w) - under(a, w)) * k) / (b - a) + press(b, w) * (n - k))(Math.min(n, (b - a) / r));
};
// 끝이 어디인지는 모른다. x 만큼 찼을 때 벌써 끝일 것 같은 만큼 0 ~ 1. 끝으로 갈수록 가파르게 는다. 여덟 제곱은 잠정(80이면 여섯에 하나, 90이면 다섯에 둘)
export const edge = (x) => ((v) => ((q) => q * q)(v * v * v * v))(Math.max(0, Math.min(100, x)) / 100);
// 그것을 때로 쌓은 넓이. 견디는 힘은 여기에도 같은 꼴로 걸린다
export const brim = (x, r, n, w = 0) => {
  if (!(n > 0)) return 0;
  const a = Math.max(0, Math.min(100, x)),
    b = Math.max(0, Math.min(100, x + r * n)),
    g = (v) => ((e) => e * (1 - w + w * e))(edge(v)),
    f = (v) => ((e) => e * v * ((1 - w) / 9 + (w * e) / 17))(edge(v));
  return Math.abs(b - a) < 1e-9 ? g(a) * n : ((k) => ((f(b) - f(a)) * k) / (b - a) + g(b) * (n - k))(Math.min(n, (b - a) / r));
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
