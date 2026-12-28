// 사이 하나(c)의 셋째 후보: 겪은 일을 걸린 만큼의 무게로 센다. node scenes/people/tie.mjs
// 정 = a + (1 - a) n/(n + N), n 은 함께 지낸 날(한 해에 반으로 흐려진다)
// 겪은 일 하나: 걸린 만큼 w(하루 사는 값으로 나눈 날), 나를 쳐 준 일이면 +, 안 그럴 수 있었는데 안 쳐 준 일이면 - (나쁜 일은 B 곱절로 남는다). 서른 날에 반으로 흐려진다
// s = (좋음 - B 나쁨) / (좋음 + B 나쁨 + 1), c = max(0, 정 + (s < 0 ? 정 : 1 - 정) × s × |s|^0)
const D = 2238, N = 60, a = 0.15;
const run = (days, share, daily, B = 3) => {
  let n = 0, g = 0, b = 0;
  const out = {};
  for (let t = 1; t <= days; t++) {
    n = n * 0.5 ** (1 / 365) + share;
    g *= 0.5 ** (1 / 30); b *= 0.5 ** (1 / 30);
    for (const [x, every, from = 1, to = 1e9] of daily) if (t % every === 0 && t >= from && t <= to) x > 0 ? (g += x) : (b -= x);
    if ([1, 10, 40, 365, 1200, 7300].includes(t)) { const w = a + ((1 - a) * n) / (n + N), s = (g - B * b) / (g + B * b + 1); out[t] = Math.max(0, s < 0 ? w * (1 + s) : w + (1 - w) * s * 0.5).toFixed(2); }
  }
  return JSON.stringify(out);
};
const hit = (x) => { let s = 0; for (let t = 0, y = x; y > 0; t++, y -= 30 / 1440) s += (y * y * y) / 1e4; return s / D; };
console.log('다침 20 · 40 · 60은 며칠치', hit(20).toFixed(2), hit(40).toFixed(2), hit(60).toFixed(2));
const water = 500 / D;
for (const [k, share, ev] of [
  ['한 집에 살기만', 1, []], ['한 마을 두 시간', 1 / 12, []],
  ['날마다 때린다(20)', 1, [[-hit(20), 1]]], ['날마다 때리고 먹인다', 1, [[-hit(20), 1], [150 / D, 1]]],
  ['첫날 크게 때리고 그 뒤로 나눔', 1, [[-hit(60), 1, 1, 1], [150 / D, 1]]],
  ['갚을 수 있는데 안 갚는다(날마다 물)', 1 / 12, [[-water, 1]]], ['누워서 못 갚는다', 1 / 12, []], ['갚는다', 1 / 12, [[water, 1]]],
  ['한 해 산 이가 심부름 세 번 마다함(363~365)', 1, [[-water, 1, 363, 365]]], ['한 해 산 이가 한 번 크게 다치게 함(365)', 1, [[-hit(60), 1, 365, 365]]],
  ['열흘에 한 번 다투는 부부(서로 해 줌)', 1, [[-hit(30), 10], [300 / D, 1]]],
]) console.log(k, run(7300, share, ev));
for (const B of [1, 2, 3, 5]) console.log('나쁜 일 곱절', B, '때리고 먹임', run(365, 1, [[-hit(20), 1], [150 / D, 1]], B), '부부', run(365, 1, [[-hit(30), 10], [300 / D, 1]], B));
