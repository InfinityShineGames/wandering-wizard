// 떨림. 부딪치고 쏟아지고 쓸리며 잃은 힘의 한 몫이 떨림이 된다. 공기로 퍼지면 소리이고, 땅과 단단한 것을 타고 와 살에 닿으면 흔들림이다. 무엇이 부딪혔는지는 모른다
const sqrt = Math.sqrt,
  /* 소리의 빠르기(m/s) · 공기의 무게(kg/㎥) */ SOUND = 340,
  AIR = 1.2,
  /* 소리로 나가는 힘 1W의 세기. 여느 말소리 1e-5W가 0.3이다(say.js 의 자) · 귀가 한데 모아 듣는 동안(초) */ LOUD = 3e4,
  EAR = 0.125,
  /* 단번에 서면, 같은 부피의 공기가 그 빠르기로 지녔을 힘의 이만큼이 소리가 된다. 소리가 제 너비를 지나는 것보다 천천히 서면 세제곱으로 준다(Westcott · Jeyapalan, Richards 의 부딪힘 소리) */ STOP = 0.7,
  /* 쏟아진 물이 물이나 바닥을 치며 잃은 힘 가운데 소리가 되는 몫: 너비 1m로 한 분에 120L가 1m 떨어질 때(19.6W) 곁 1.1m에서 74dB(Galbrun · Ali 2013) · 바닥에 쓸리기만 하는 물은 거품이 안 일어 훨씬 조용하다. 잠정 */ POUR = 1e-5,
  SLIDE = 1e-8,
  /* 부딪힌 힘 가운데 단단한 것을 타고 떨림으로 가는 몫. 쇠구슬이 콘크리트 덩이에서 0.2 ~ 2%(Farin 등 2015) */ SHAKES = 0.01,
  /* 살은 1초에 100번이 넘는 떨림을 그만큼 덜 안다(Hz) · 흙은 이보다 빠른 떨림을 거의 못 보낸다. 잠정 */ SKIN = 100,
  SOIL = 30;
// 살이 흔들림을 아는 끝(m/s²). 0.01 r.m.s. 의 꼭대기(Parsons · Griffin 1988, 2 ~ 100Hz)
export const FEEL = 0.014;
// 부딪혀 서는 데 드는 동안(초). 함께 가던 m kg 이 둥근 반지름 round 로 hard Pa 를 뭉갠다(Johnson 1985, 무르게 눌리는 부딪힘)
export const stops = (m, hard, round) => 1.571 * sqrt(m / (6.283 * Math.max(0.002, Math.min(0.3, round)) * Math.max(1, hard)));
// 한 번 부딪힌 것 { J 잃은 힘, m 함께 가던 무게, dens 그 무게(kg/㎥), hard 둘 가운데 무른 쪽, round, wet 물이거나 물에 } → { loud 소리의 세기, hz 떨리는 빠르기 }
export const knocks = ({ J, m, dens, hard, round, wet }) => {
  const t = stops(m, hard, round),
    x = SOUND * t;
  return { loud: ((LOUD * J) / EAR) * (wet ? POUR : ((AIR / dens) * STOP) / (1 + (x * x * x * dens) / m)), hz: 1 / (2 * t) };
};
// 갈라지며 놓인 힘. 갈라짐은 소리만큼 빨라서 단번에 선 것과 같다
export const bursts = (J, dens) => ((LOUD * J) / EAR) * (AIR / dens) * STOP;
// 부러지는 막대가 휘어 지녔던 힘(J). 겉이 hold Pa 까지 당겨진 막대는 고르게 당겨진 것의 아홉에 하나를 지닌다. V 부피(㎥)
export const bent = ({ hold, stiff }, V) => (hold && stiff ? (hold * hold * V) / (18 * stiff) : 0);
// 1초에 W 만큼 잃으며 이어서 나는 소리. 쏟아지는 물 · 쓸려 흐르는 물
export const pours = (W) => LOUD * POUR * W;
export const slides = (W) => LOUD * SLIDE * W;
// 한 걸음에 온몸이 잃는 힘(J). 1.25m/s 에서 1kg에 0.205J(Kuo · Donelan · Ruina 의 재기), 빠르기의 세제곱쯤으로 는다
export const treads = (kg, v) => (0.205 * kg * v * v * v) / 1.953;
// 땅이 흔들리는 빠르기(m/s). J 만큼 때린 데에서 x m. 무거운 추를 떨어뜨려 잰 것의 위 끝 92·(√(톤 × m) ÷ x)^1.7 mm/s (TRL 429, 2000). 여기서는 1.75제곱
export const rolls = (J, x) => ((r) => 0.092 * r * sqrt(r) * sqrt(sqrt(r)))(sqrt(J / 9810) / Math.max(0.5, x));
// 재질이 바뀌는 데를 지나는 몫. a b 는 저마다 √(뻣뻣함 × 무게)
export const crosses = (a, b) => (4 * a * b) / ((a + b) * (a + b));
// J 만큼 맞은 kg 짜리가 떠는 빠르기(m/s)와 그 거꾸로
export const shivers = (J, kg) => sqrt((2 * SHAKES * J) / kg);
export const struck = (v, kg) => (v * v * kg) / (2 * SHAKES);
// 머리를 댄 데가 v m/s 로 떨 때 귀에 들리는 세기. 귀를 막은 공기가 함께 떤다(415v Pa). 들리는 문턱 0.02가 30dB
export const bone = (v) => 0.02 * ((v * 415) / 6.3e-4) * ((v * 415) / 6.3e-4);
// v m/s 로 1초에 hz 번 떠는 것의 가장 큰 가속도(m/s²). soil 흙을 타고 온 것 · 그 가운데 살이 아는 만큼
export const jolts = (v, hz, soil) => 6.283 * (soil ? Math.min(SOIL, hz) : hz) * v;
export const feels = (v, hz, soil) => jolts(v, Math.min(SKIN, hz), soil);
