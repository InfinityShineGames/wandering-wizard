// 뱃속의 셈. 삼킨 것은 무엇이든 배에서 내려간다. 내려가며 삭을 것은 삭아 기운과 물이 되고, 안 삭는 것은 그대로 나간다
// 배에 든 것의 반이 내려가는 동안: 맹물 열다섯 분, 씹어 삼킨 것 한 시간 반(한 분에 내려가는 몫). 잠정
import { AIRLESS, damp, festers, warm } from './stuff.js';
const SIPS = 0.046,
  CHEWED = 0.0077,
  /* 기운이 든 것은 그 기운이 한 분에 이만큼(kcal) 넘게 내려가지 않게 붙들려 있다. 60kg 어른이 2 ~ 4 라고 알려진 것의 가운데(Hunt · Stubbs 1975). 잠정 */ GIVES = 3,
  /* 배가 다 차면 배고픔이 이만큼 눌리고, 넷에 하나가 찼을 때 그 반을 넘는다. 풍선 400mL 로도 덜 먹지만 배고픔이 없어지지는 않는다는 것에서(Geliebter 1988). 잠정 */ FILLS = 0.5,
  HALF = 0.25,
  /* 기운이 내려가고 있으면 그만큼 더 눌린다. 창자가 지금 지나는 기운을 느낀다. 잠정 */ FEEDS = 0.5,
  /* 입과 목과 배를 적신 물은 스미기 앞에도 목마름을 이만큼까지 누른다 · 배의 이 몫일 때 반. 잠정 */ WETS = 0.6,
  DAMP = 0.1;
/* 안 삭은 것이 큰창자를 지나는 동안(초): 오른쪽 11.3시간과 왼쪽 11.4시간(성한 73명, Metcalf 1987). 곧은창자 앞까지다 */ export const COLON = 22.7 * 3600;
/* 큰창자의 균이 먹은 것이 낼 열 가운데 몸이 얻는 몫. 나머지는 균의 몸과 숨이 된다. 녹말 1g(17.5kJ)에서 8kJ쯤으로 친다(교과서의 값을 기억으로 적음). 잠정 */ const GIFT = 0.5;
// 큰창자의 것 하나가 sec 초 동안 삭은 만큼. 썩는 셈 그대로다: 거기의 온도 T, 자유로운 물 a, 닿지 않는 숨. m 속(stuff.js mix), s 상태, kg 싱싱할 때의 무게 → { rot, clean, ate 없어진 무게(kg), J 몸이 얻는 열 }
export const brews = (m, s, kg, T, a, sec) => {
  const { rot, clean } = festers(s, true, m.food * damp(a) * warm(T) * AIRLESS, sec);
  return { rot, clean, ate: kg * m.wanes * rot, J: GIFT * kg * rot * m.rows.map(([x, q]) => (q.feeds > 0 ? x * (q.heat ?? 0) : 0)).sort((a, b) => a - b).reduce((v, x) => v + x, 0) };
};
// 배에 든 것마다 한 분에 내려가는 몫. L [{ water 든 물의 몫 0 ~ 1, kcal 낼 기운 }], size 그 몸이 쓰는 빠르기(60kg 이 1)
export const passes = (L, size) => {
  const all = L.map((x) => x.kcal).sort((a, b) => a - b).reduce((s, v) => s + v, 0);
  return L.map((x) => 1 / (1 / (CHEWED + (SIPS - CHEWED) * x.water * x.water) + (x.kcal > 0 ? all / (GIVES * size) : 0)));
};
// 몸이 쓰는 빠르기. 몸무게의 4분의 3제곱, 60kg 이 1
export const size = (kg) => ((r) => Math.sqrt(r * Math.sqrt(r)))(kg / 60);
// 지금 내려가고 있는 기운이 가장 빠를 때의 몇 몫인가 0 ~ 1
export const feeding = (L, size) => passes(L, size).map((v, i) => (v * L[i].kcal) / (GIVES * size)).sort((a, b) => a - b).reduce((s, v) => s + v, 0);
const eased = (v, half) => (v / (v + half)) * (1 + half);
// 느끼는 배고픔: 모자란 기운(0 ~ 100)을 배가 찬 만큼(0 ~ 1)과 지금 내려가는 기운(0 ~ 1)이 누른다. 무엇으로 찼는지, 앞으로 얼마나 낼지는 모른다
export const hungry = (lack, belly, flow) => lack * (1 - FILLS * eased(Math.min(1, belly), HALF)) * (1 - FEEDS * Math.min(1, flow));
// 느끼는 목마름: 모자란 물을 배에 든 물(배의 몫 0 ~ 1)이 누른다
export const thirsty = (lack, wet) => lack * (1 - WETS * eased(Math.min(1, wet), DAMP));
