// 땅 위에 덮인 공기 한 덩이. 이름은 없고 저마다 이어지는 양뿐이다: 기압, 기압이 기운 쪽, 물기, 뭉친 만큼, 구름이 된 물, 안개가 된 물
// 비바람도, 바람 없는 비도, 마른 바람도, 구름만 낀 날도 이 양들이 함께 움직인 데서 나온다. 비와 안개와 맑음은 그것을 보고 붙이는 말이다
const sqrt = Math.sqrt,
  cl = (x, a, b) => Math.max(a, Math.min(b, x)),
  /* 날씨 덩이가 지나는 빠르기(100km/시간): 10m/s · 덩이 하나의 크기가 지나는 동안과, 기압이 여느 값으로 돌아오는 동안(시간) */ PASS = 0.36,
  LONG = 18,
  FILL = 72,
  /* 기압이 100km에 1hPa 기울면 땅 가까이에 부는 바람(m/s). 높은 데서 8.3이고 거친 땅이 열에 넷만 남긴다 · 낮은 데는 더 촘촘히 기운다: 이만큼(hPa) 낮으면 두 배 */ BLOWS = 3.3,
  DEEP = 40,
  /* 물기가 바뀌는 데와, 뭉친 덩이 하나가 지나는 데 드는 동안(시간) */ SOAK = 48,
  CELL = 6,
  /* 기압이 이만큼(hPa) 낮으면 솟는 힘이 1이다 · 마른 공기는 더 솟아야 엉긴다: 이슬점이 여느 기온보다 10도 낮으면 이만큼 · 솟는 힘 1이 이슬점 10도의 공기에서 한 시간에 엉기게 하는 물(mm), 센 덩이일수록 곱으로. 옛 하늘에서 비 오던 몫과 세기에 맞춘 것이다. 잠정 */ LOW = 11,
  LID = 4,
  LIFT = 16,
  /* 이슬점 10도의 공기가 몰려들며 대는 물의 끝(mm/시간). 아무리 솟아도 드는 것보다 더 엉길 수는 없다. 잠정 */ FEED = 60,
  /* 구름이 이만큼(mm)이면 하늘을 다 덮는다. 비는 훨씬 두꺼워야 온다 */ VEIL = 0.25,
  /* 다 덮인 하늘이 하루의 기온 차이를 줄이는 몫. 흐린 날의 차이는 맑은 날의 열에 넷이다 */ SHADE = 0.6,
  /* 구름이 이만큼(mm) 넘으면 넘은 것이 떨어진다 · 한 시간에 떨어지는 몫 · 둘레의 마른 공기에 도로 스미는 몫(Kessler 1969의 모양) */ HOLD = 1,
  FALL = 1.5,
  FADE = 1.45,
  /* 떨어지다 땅에 닿기 앞에 마르는 만큼(mm/시간) */ VIRGA = 0.1,
  /* 땅과 물과 풀에서 오르는 김이 땅 가까운 공기의 이슬점을 그 땅의 밤 기온 쪽으로 끌어올리는 몫. 여느 땅의 이슬점은 새벽 기온쯤이다(FAO 56) · 이만큼(mm/시간) 오는 비는 떨어지며 말라 땅 가까운 공기를 거의 다 적신다 */ RISE = 0.7,
  DRENCH = 1,
  /* 맑고 잔잔한 밤에 땅 가까운 공기가 둘레보다 더 식는 만큼(도) · 이 바람(m/s)이면 위의 공기와 섞여 안 식는다 · 이슬점 밑으로 1도 식은 공기가 한 시간에 안개로 내놓는 몫 · 볕과 바람이 걷는 몫 */ SINK = 4,
  STIR = 4,
  MIST = 0.06,
  BURN = 0.8,
  MIX = 0.04;
// 물기: 이슬점 q 의 공기가 머금은 물. 10도에서 1이고 10도마다 두 배쯤
export const vapor = (q) => Math.max(0.05, 1 + 0.067 * (q - 10) + 0.0022 * (q - 10) * (q - 10));
// 땅 가까운 공기의 이슬점. T 기온, night 그 땅의 밤 기온
export const dewOf = (S, T, night) => {
  const d = Math.min(T, S.q + RISE * Math.max(0, night - S.q));
  return d + Math.min(1, rainOf(S) / DRENCH) * Math.max(0, T - 0.8 - d);
};
// 구름이 하늘을 덮은 몫
export const coverOf = (S) => cl(S.cloud / VEIL, 0, 1);
export const rainOf = (S) => Math.max(0, FALL * (S.cloud - HOLD) - VIRGA);
// 부는 쪽과 빠르기. 공기는 높은 데서 낮은 데로 곧장 가지 않고 돌아 흐르며, 땅에 쓸려 조금 낮은 쪽으로 든다
export const windOf = (S) => {
  const [x, z] = S.g,
    k = BLOWS * (1 + Math.max(0, -S.p) / DEEP),
    v = [k * (0.5 * x - 0.866 * z), k * (0.866 * x + 0.5 * z)],
    n = sqrt(v[0] * v[0] + v[1] * v[1]);
  return { v: n, dir: n > 1e-6 ? [v[0] / n, v[1] / n] : [1, 0] };
};
// 바람도 구름도 없는 공기 · 그 땅의 여느 날
export const STILL = Object.freeze({ g: Object.freeze([0, 0]), p: 0, q: 10, lump: 0, cloud: 0, mist: 0 });
export const calm = (A) => ({ ...STILL, g: [...A.steep.mean], p: A.press ?? 0, q: A.damp.mean, ...A.start });
// 기온. 구름이 덮은 만큼 낮에는 덜 데워지고 밤에는 덜 식는다. high 해의 높이 0~1
export const heatOf = (S, air, high) => (air.day + air.night) / 2 + (air.day - air.night) * (high - 0.5) * (1 - SHADE * coverOf(S));
// h 시간 뒤의 공기. A 그 땅의 하늘 { air: { day, night }, steep: { mean, spread }, damp: { mean, spread }, lumps, press }, T 지금 기온, sun 볕 0~1, more 물기가 더 드는 철(도), roll(이름) 가운데 0 폭 1의 우연
export const pass = (S, A, { T, sun, more = 0 }, h, roll) => {
  /* 여느 값으로 돌아가며 흔들리는 양 */ const sway = (x, mean, spread, long, what) => ((r) => mean + (x - mean) * r + spread * sqrt(1 - r * r) * roll(what))(1 - h / long),
    g = S.g.map((x, i) => sway(x, A.steep.mean[i], A.steep.spread, LONG, '기운 ' + i)),
    /* 기운 채로 지나가므로 여기의 기압이 오르내린다 */ usual = A.press ?? 0,
    p = S.p - h * (PASS * (S.g[0] - A.steep.mean[0]) + (S.p - usual) / FILL),
    q = sway(S.q, A.damp.mean + more, A.damp.spread, SOAK, '물기'),
    lump = sway(S.lump, 0, 1, CELL, '덩이'),
    /* 낮은 데서 솟고, 덩이는 저마다 솟고, 마른 만큼은 솟아도 엉기지 않는다 */ rises = Math.max(0, -p / LOW + A.lumps * Math.max(0, lump) - (LID * Math.max(0, (A.air.day + A.air.night) / 2 - q)) / 10),
    lifts = LIFT * rises * rises,
    made = (vapor(q) * lifts * FEED) / (lifts + FEED),
    /* 넘은 것은 떨어지고 나머지는 스민다 */ falls = S.cloud > HOLD ? FALL : 0,
    cloud = (S.cloud + h * (made + falls * HOLD)) / (1 + h * (FADE + falls)),
    wind = windOf({ g, p }).v,
    under = T - SINK * (1 - Math.min(1, cloud / VEIL)) * Math.max(0, 1 - wind / STIR) * (1 - sun),
    mist = cl((S.mist + h * MIST * Math.max(0, dewOf({ q, cloud }, T, A.air.night) - under)) / (1 + h * (BURN * sun + MIX * wind)), 0, 1);
  return { g, p, q, lump, cloud, mist };
};
