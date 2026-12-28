// 하루의 밝기. 해 뜨고 지는 시각은 누구나 아는 것이라 하늘의 소유자와 마음이 함께 쓴다. 지금 엔진의 값
const DAWN = [5, 6.3];
const DUSK = [18, 19.6];
/* 해가 땅끝에 걸리는 때(시). 어스름의 한가운데다 */ export const RISE = (DAWN[0] + DAWN[1]) / 2,
  SET = (DUSK[0] + DUSK[1]) / 2;
// 시(0~24) → 어두운 만큼 0 ~ 1
export const darkAt = (h) => (h < DAWN[0] || h >= DUSK[1] ? 1 : h < DAWN[1] ? (DAWN[1] - h) / (DAWN[1] - DAWN[0]) : h > DUSK[0] ? (h - DUSK[0]) / (DUSK[1] - DUSK[0]) : 0);
