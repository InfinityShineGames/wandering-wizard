// 땅 위에 덮인 공기 한 덩이. 이름은 없고 저마다 이어지는 양뿐이다: 기압, 기압이 기운 쪽, 바깥 공기의 물기, 솟는 덩이, 여기 공기에 든 물과 구름이 된 물과 안개가 된 물
// 물은 생기지도 없어지지도 않는다. 땅에서 오른 물과 바깥에서 실려 온 물이 들고, 내린 물이 나간다. 비와 안개와 맑음은 그것을 보고 붙이는 말이다
// 책의 비: 서울의 5월(한낮 23.6도, 한밤 13.5도, 습도 60%)은 한 달에 104mm, 7월(습도 76%)은 414mm(1991 ~ 2020 평년값), 뭍에서 비가 오는 때는 열둘에 하나(8%, Trenberth · Zhang 2018).
// 여기서는 같은 기온의 판판한 땅에 습도 60%면 92mm에 7.9%, 78%면 367mm이고, 습도 43%면 16mm다. 땅에서 오르는 물을 하루 3mm쯤으로 두고 2000일을 센 값
import { steamy } from './stuff.js';
const sqrt = Math.sqrt,
  cl = (x, a, b) => Math.max(a, Math.min(b, x)),
  /* 날씨 덩이가 지나는 빠르기(100km/시간): 10m/s · 덩이 하나가 지나는 동안과, 기압이 여느 값으로 돌아오는 동안(시간) */ PASS = 0.36,
  LONG = 18,
  FILL = 72,
  /* 기압이 100km에 1hPa 기울면 땅 가까이에 부는 바람(m/s). 높은 데서 8.3이고 거친 땅이 열에 넷만 남긴다 · 낮은 데는 더 촘촘히 기운다: 이만큼(hPa) 낮으면 두 배 */ BLOWS = 3.3,
  DEEP = 40,
  /* 바깥 공기의 물기가 바뀌는 데와, 솟는 덩이 하나가 지나는 데 드는 동안(시간) */ SOAK = 48,
  CELL = 6,
  /* 비구름 떼가 물기를 끌어 오는 너비(km). 바람이 이만큼 불어 지나면 공기가 다 갈린다. 아래 「책의 비」로 PLUME · HOLD 와 함께 잡았다 */ WIDE = 100,
  /* 공기에 든 물은 이 높이(km)마다 셋에 하나로 준다 · 땅 가까운 켜의 두께(km) */ TALL = 2.5,
  LOW = 0.3,
  /* 두 켜가 한 시간에 섞이는 몫: 바람 1m/s마다 · 볕이 다 들 때 */ STIRS = 0.1,
  HEAVE = 1.5,
  /* 공기를 100m 올리면 1도 식고, 이슬점과 1도 벌어진 만큼 125m를 올려야 엉긴다(Espy) */ LIFTS = 125,
  /* 기압이 1hPa 낮으면 솟는 빠르기(m/s): 바람이 낮은 데로 모여 든다. 여느 저기압(-20)에서 5cm/s · 비탈을 타고 부는 바람이 공기 기둥을 올리는 몫. 잠정 */ PUMP = 2.5e-3,
  CLIMB = 0.1,
  /* 여느 덩이가 볕 아래에서 솟는 높이(m)와 밤에 남는 몫 · 덩이 하나가 솟았다 스러지는 동안(초, Byers · Braham 1949의 20 ~ 30분) */ PLUME = 1700,
  NIGHT = 0.15,
  TURN = 1500,
  /* 엉기는 물은 열을 내놓아 덩이를 더 솟게 한다. 1㎥에 든 물 1g마다 이만큼 더 빠르다. 잠정 */ WARMS = 0.3,
  /* 구름이 이만큼(mm)이면 하늘을 다 덮는다. 비는 훨씬 두꺼워야 온다 */ VEIL = 0.25,
  /* 다 덮인 하늘이 하루의 기온 차이를 줄이는 몫. 흐린 날의 차이는 맑은 날의 열에 넷이다 */ SHADE = 0.6,
  /* 구름이 이만큼(mm) 넘으면 넘은 것이 떨어진다 · 한 시간에 떨어지는 몫 · 둘레의 공기가 메말랐을 때 도로 스미는 몫(Kessler 1969의 모양) · 이보다 가는 것(mm/시간)은 떠 있다 */ HOLD = 1.3,
  FALL = 1.5,
  FADE = 3,
  FINE = 0.1,
  /* 맑고 잔잔한 밤에 땅 가까운 공기가 둘레보다 더 식는 만큼(도) · 이 바람(m/s)이면 위의 공기와 섞여 안 식는다 · 넘친 물이 한 시간에 안개가 되는 몫 · 볕과 바람이 한 시간에 걷는 몫 · 안개가 이만큼(mm)이면 짙다(1㎥에 0.1g) */ SINK = 4,
  STIR = 4,
  MIST = 0.02,
  BURN = 3,
  MIX = 0.1,
  THICK = 0.03;
// 물이 가득 찬 T 도 공기 1㎥에 든 물(g) · 그만큼 든 T 도 공기의 이슬점
const holds = (T) => (2167 * steamy(T)) / (T + 273),
  dews = (g, T) => 100 * (sqrt(sqrt(sqrt(Math.max(1e-9, (g * (T + 273)) / 2167) / 0.28868))) - 1.098);
// 이슬점이 q 인 공기 기둥에 든 물(mm)
export const column = (q) => holds(q) * TALL;
// 땅 가까운 공기의 이슬점. T 기온보다 높을 수 없다
export const dewOf = (S, T) => Math.min(T, dews(S.low / LOW, T));
// 구름이 하늘을 덮은 몫 · 한 시간에 내리는 비(mm) · 안개가 짙은 몫
export const coverOf = (S) => cl(S.cloud / VEIL, 0, 1);
export const rainOf = (S) => S.rain;
export const fogOf = (S) => cl(S.mist / THICK, 0, 1);
// 부는 쪽과 빠르기. 공기는 높은 데서 낮은 데로 곧장 가지 않고 돌아 흐르며, 땅에 쓸려 조금 낮은 쪽으로 든다
export const windOf = (S) => {
  const [x, z] = S.g,
    k = BLOWS * (1 + Math.max(0, -S.p) / DEEP),
    v = [k * (0.5 * x - 0.866 * z), k * (0.866 * x + 0.5 * z)],
    n = sqrt(v[0] * v[0] + v[1] * v[1]);
  return { v: n, dir: n > 1e-6 ? [v[0] / n, v[1] / n] : [1, 0] };
};
// 이슬점 q 의 공기가 덮은 그 땅의 여느 날
const over = (q) => ({ q, V: column(q), low: holds(q) * LOW, lump: 0, cloud: 0, mist: 0, rain: 0, came: 0 });
export const calm = (A) => ({ g: [...A.steep.mean], p: A.press ?? 0, ...over(A.damp.mean), ...A.start });
// 바람도 구름도 없는 공기
export const STILL = Object.freeze({ g: Object.freeze([0, 0]), p: 0, ...over(10) });
// 기온. 구름이 덮은 만큼 낮에는 덜 데워지고 밤에는 덜 식는다. high 해의 높이 0~1
export const heatOf = (S, air, high) => (air.day + air.night) / 2 + (air.day - air.night) * (high - 0.5) * (1 - SHADE * coverOf(S));
// h 시간 뒤의 공기. A 그 땅의 하늘 { steep: { mean, spread }, damp: { mean, spread }, press }, T 지금 기온, high 해의 높이 0~1, up 그동안 땅과 물건에서 오른 물(mm), tilt 땅이 오르는 쪽과 기울기, more 물기가 더 드는 철(도), roll(이름) 가운데 0 폭 1의 우연
export const pass = (S, A, { T, high, up = 0, tilt = [0, 0], more = 0 }, h, roll) => {
  /* 여느 값으로 돌아가며 흔들리는 양 */ const sway = (x, mean, spread, long, what) => ((r) => mean + (x - mean) * r + spread * sqrt(1 - r * r) * roll(what))(1 - h / long),
    g = S.g.map((x, i) => sway(x, A.steep.mean[i], A.steep.spread, LONG, '기운 ' + i)),
    /* 기운 채로 지나가므로 여기의 기압이 오르내린다 */ usual = A.press ?? 0,
    p = S.p - h * (PASS * (S.g[0] - A.steep.mean[0]) + (S.p - usual) / FILL),
    q = sway(S.q, A.damp.mean + more, A.damp.spread, SOAK, '물기'),
    lump = sway(S.lump, 0, A.lumps ?? 1, CELL, '덩이'),
    /* 구름 밑에 드는 볕과, 안개까지 지나 땅을 데우는 볕 */ lit = high * (1 - coverOf(S)),
    sun = lit * (1 - fogOf(S)),
    { v, dir } = windOf({ g, p }),
    /* 바깥 공기가 갈아든다 */ f = Math.min(1, (h * v * 3.6) / (A.wide ?? WIDE)),
    V0 = S.V + f * (column(q) - S.V),
    L0 = Math.max(0, S.low + f * (holds(q) * LOW - S.low) + up),
    /* 두 켜가 섞인다 */ k = h * (STIRS * v + HEAVE * sun),
    m = ((L0 - (V0 * LOW) / TALL) * k) / (1 + k),
    L1 = L0 - m,
    V1 = V0 + m,
    /* 낮은 데서, 비탈에서, 볕에 데워져 솟는다. 이슬점까지 식을 만큼은 올라야 엉긴다 */ far = LIFTS * (T - dewOf({ low: L1 }, T)),
    slow = Math.max(0, PUMP * Math.max(0, -p) + CLIMB * v * (dir[0] * tilt[0] + dir[1] * tilt[1])) * Math.max(0, 1 - far / (1000 * TALL)),
    fast = (Math.max(0, PLUME * Math.max(0, lump) * (NIGHT + (1 - NIGHT) * sun) - far) / TURN) * (1 + WARMS * holds(dewOf({ low: L1 }, T))),
    turned = 1 - 1 / (1 + (3.6 * h * (slow + fast)) / TALL),
    made = V1 * turned,
    came = f * (column(q) - S.V + holds(q) * LOW - S.low),
    /* 넘은 것은 떨어지고 나머지는 둘레가 마른 만큼 도로 스민다 */ fade = FADE * Math.max(0, 1 - V1 / column(T)),
    held = (falls) => (S.cloud + made + h * falls * HOLD) / (1 + h * (fade + falls)),
    wet = FALL * (held(FALL) - HOLD) > FINE,
    cloud = held(wet ? FALL : 0),
    fell = wet ? h * FALL * (cloud - HOLD) : 0,
    /* 떨어지다 마른 공기에 도로 든다. 땅 가까운 켜가 마른 만큼의 몫이다 */ full = holds(T) * LOW,
    back = Math.max(0, Math.min(full - L1, (fell * (full - L1)) / full)),
    /* 밤에 식어 넘친 물은 안개가 되고, 볕과 바람이 걷는다 */ under = T - SINK * (1 - Math.min(1, cloud / VEIL)) * Math.max(0, 1 - v / STIR) * (1 - sun),
    fogs = (Math.max(0, L1 + back - holds(under) * LOW) * h * MIST) / (1 + h * MIST),
    clears = S.mist * (1 - 1 / (1 + h * (BURN * lit + MIX * v)));
  return { g, p, q, V: V1 - made + h * fade * cloud, low: L1 + back - fogs + clears, lump, cloud, mist: S.mist + fogs - clears, rain: (fell - back) / h, came };
};
