// 정 · 앙심 · 외로움의 수가 축에서 나오면 사람마다 어떻게 갈리나(docs/NATURE.md 5절). 엔진에는 아직 없다. node scenes/nature/tie.mjs
// 앞의 모형은 scenes/people/tie.mjs. 모든 축이 0.5면 거기의 값과 같다
const D = 2250;
export const knobs = (q) => {
  const { 인정: h, 겁: f, 고집: s, 말수: t, 정직: j } = { 인정: 0.5, 겁: 0.5, 고집: 0.5, 말수: 0.5, 정직: 0.5, ...q };
  return { /* 처음 보는 이를 위하는 만큼 */ a: 0.3 * h, /* 정이 반쯤 드는 날 */ N: 60 * (1.5 - h), /* 나쁜 일이 좋은 일의 몇 곱절로 남나 */ B: 1 + 4 * f, /* 겪은 일이 반으로 흐려지는 날 */ half: 30 * (0.25 + 1.5 * s), /* 미움의 끝 */ low: 0.3 * (1 - h), /* 외로움의 끝 */ lone: 10 + 40 * t, j };
};
// days 날, share 하루에 함께 있는 몫, ev [[걸린 날치(나쁘면 음수), 며칠마다, 언제부터, 언제까지], …] → 날마다의 c
export const tie = (q, days, share, ev) => {
  const k = knobs(q),
    r = 0.5 ** (1 / k.half),
    L = [];
  let n = 0,
    g = 0,
    b = 0;
  for (let t = 1; t <= days; t++) {
    n = n * 0.5 ** (1 / 365) + share;
    g *= r;
    b *= r;
    for (const [x, every, from = 1, to = 1e9] of ev) if (t % every === 0 && t >= from && t <= to) x > 0 ? (g += x) : (b -= x);
    const w = k.a + ((1 - k.a) * n) / (n + k.N),
      s = (g - k.B * b) / (g + k.B * b + 1);
    L.push(s < 0 ? w + s * (w + k.low) : w + ((1 - w) * s) / 2);
  }
  return L;
};
const hit = (x) => {
  let s = 0;
  for (let y = x; y > 0; y -= 30 / 1440) s += (y * y * y) / 1e4;
  return s / D;
};
if (process.argv[1].endsWith('nature/tie.mjs')) {
  const P = { '모두 가운데': {}, '품는 이(인정 0.2 · 겁 0.8 · 고집 0.8)': { 인정: 0.2, 겁: 0.8, 고집: 0.8 }, '안 품는 이(인정 0.8 · 겁 0.2 · 고집 0.2)': { 인정: 0.8, 겁: 0.2, 고집: 0.2 } },
    E = [
      ['한 해를 함께 살기만', 365, 1, [], [1, 40, 365]],
      ['날마다 때리고 먹인다', 365, 1, [[-hit(20), 1], [150 / D, 1]], [40, 365]],
      ['한 해 산 이가 크게 다치게 하고(365일째) 그 뒤로 아무 일 없다', 730, 1, [[-hit(60), 1, 365, 365]], [364, 365, 395, 455, 730]],
      ['이웃이 물을 세 번 마다한다(100일째부터)', 200, 1 / 12, [[-500 / D, 1, 100, 102]], [99, 102, 132, 200]],
    ];
  for (const [e, days, share, ev, at] of E) {
    console.log(e);
    for (const [p, q] of Object.entries(P)) console.log('  ', p, at.map((t) => `${t}일 ${tie(q, days, share, ev)[t - 1].toFixed(2)}`).join(' · '));
  }
  console.log('외로움의 끝', [0.1, 0.5, 0.9].map((t) => `말수 ${t} → ${knobs({ 말수: t }).lone}`).join(' · '));
}
