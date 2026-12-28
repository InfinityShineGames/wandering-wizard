// 뱃속의 셈. 삼킨 것은 무엇이든 배에서 내려간다. 내려가며 삭을 것은 삭아 기운과 물이 되고, 안 삭는 것은 그대로 나간다
// 배에 든 것의 반이 내려가는 동안: 맹물 열다섯 분, 씹어 삼킨 것 한 시간 반(한 분에 내려가는 몫). 잠정
const SIPS = 0.046,
  CHEWED = 0.0077,
  /* 기운이 든 것은 그 기운이 한 분에 이만큼(kcal) 넘게 내려가지 않게 붙들려 있다. 60kg 어른이 2 ~ 4 라고 알려진 것의 가운데(Hunt · Stubbs 1975). 잠정 */ GIVES = 3,
  /* 배가 다 차면 배고픔이 이만큼 눌리고, 넷에 하나가 찼을 때 그 반을 넘는다. 풍선 400mL 로도 덜 먹지만 배고픔이 없어지지는 않는다는 것에서(Geliebter 1988). 잠정 */ FILLS = 0.5,
  HALF = 0.25,
  /* 기운이 내려가고 있으면 그만큼 더 눌린다. 창자가 지금 지나는 기운을 느낀다. 잠정 */ FEEDS = 0.5,
  /* 입과 목과 배를 적신 물은 스미기 앞에도 목마름을 이만큼까지 누른다 · 배의 이 몫일 때 반. 잠정 */ WETS = 0.6,
  DAMP = 0.1;
/* 똥은 뱃속의 균이 반쯤 삭인 것이다. 잠정 */ export const TURNED = 0.5;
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
