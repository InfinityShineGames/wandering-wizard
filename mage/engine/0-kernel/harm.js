// 부딪히면 무엇이 얼마나 상하나. 떨어진 들보도 던진 돌도 휘두른 막대도 넘어진 몸도 여기를 지난다. 아는 것은 받은 세기(J)와 두 겉의 단단함뿐이다
const sqrt = Math.sqrt;
// 그 부위가 반쯤 상하는 세기(J). 머리는 이마 쪽 머리뼈에 금이 가는 22 ~ 24J(Verschueren 등, PubMed 17970621). 나머지는 옛 harm.js, 잠정
export const TOUGH = { head: 23, body: 90, arm: 40, leg: 70 },
  /* 몸무게 가운데 그 부위의 몫(Dempster 1955) */ SHARE = { head: 0.08, body: 0.5, arm: 0.1, leg: 0.32 };
// 숨이 멎는 만큼 · 일어서지 못하는 앓음. 옛 harm.js hurt.js, 잠정
export const FATAL = 0.9,
  DOWN = 66,
  /* 살이 눌렸다 되돌아오며 삼키는 세기: 그 부위가 반쯤 상하는 세기의 이만큼. 이보다 약한 매는 거의 다 삼키고 센 매는 거의 못 삼킨다. 사이에 끊기는 데가 없어, 약한 매도 거듭 맞으면 쌓인다. 옛 엔진이 0.15 밑의 상처를 버리던 자리(0.15 ÷ 0.85), 잠정 */ SPRINGY = 0.18,
  /* 이보다 얕은 상처의 앓음은 상처만큼 옅다 */ SLIGHT = 0.15;
export const dent = (part, J) => ((J / (TOUGH[part] + J)) * J * J) / (J * J + SPRINGY * SPRINGY * TOUGH[part] * TOUGH[part]),
  pile = (w = 0, v = 0) => 1 - (1 - w) * (1 - v);
export const vital = (W) => Math.max(W.head ?? 0, W.body ?? 0),
  limbs = (W) => Math.max(W.arm ?? 0, W.leg ?? 0);
// 상처가 몸 전체를 얼마나 앓게 하나(0 ~ 96). W 는 0 ~ 1
export const illOf = (W) => {
  const v = vital(W);
  return Math.max(v ? Math.min(96, 12 * Math.min(1, v / SLIGHT) + 92 * v * v + 34 * v) : 0, 40 * limbs(W));
};
// 부딪힌 둘 가운데 내가 삼키는 몫. 무른 쪽이 눌리며 삼킨다. 맞은 것이 천이면 천이 삼키고 돌이면 내가 삼킨다
export const share = (mine, other) => other / (other + mine);
// 몸의 어디인가. h 발에서 잰 높이 ÷ 키, side 가운데에서 옆으로 벗어난 만큼(m)
export const partAt = (h, side = 0) => (h > 0.87 ? 'head' : h < 0.47 ? 'leg' : side > 0.17 && h < 0.85 ? 'arm' : 'body');
// 부서지기까지 삼키는 세기(J). 재질이 버티는 힘과 무게에서 나온다. 버티는 힘이 적히지 않은 무른 것은 부서지지 않는다. 옛 harm.js bearJ, 잠정
export const bearJ = (mat, kg, hold = mat.hold) => (hold ? (hold / (mat.dens * 600)) * kg : Infinity);
// 두 발로 내려설 때 다리가 받아 삼키는 높이(m). 깨어 있을 때만. 사람이 다치지 않고 뛰어내리는 높이가 이쯤이다. 잠정
export const LAND = 1.2;
// 높이 h 에서 떨어진 몸의 부위마다 받는 세기. pose 선 몸은 발부터, 누운 몸은 온몸으로 닿는다. soft 땅이 삼키고 남은 몫
export const plunge = (kg, h, pose, awake, soft) => {
  const E = (part, m) => kg * SHARE[part] * 9.8 * Math.max(0, m) * soft;
  if (pose === 'stand' || pose === 'sit') return { leg: E('leg', h - (awake ? LAND : 0)), body: E('body', (h - (awake ? 2 * LAND : 0)) * 0.3), head: E('head', (h - (awake ? 3 * LAND : 0)) * 0.3) };
  return { body: E('body', h * 0.5), head: E('head', h), leg: E('leg', h * 0.3), arm: E('arm', h) };
};
// 받침 하나 없이 얹힌 무게(N)를 몸이 버티는 만큼. 제 몸무게의 한 배 반까지는 숨을 쉰다. 잠정
export const bears = (kg) => 1.5 * kg * 9.8;
// 뻣뻣함 k(N/m)인 것이 J 를 받아 멈출 때 가장 셀 때의 힘(N). 막대는 휘는 뻣뻣함 48EI/L³(두 끝을 받침)이나 3EI/L³(한 끝만 박힘)
export const peak = (J, k) => sqrt(2 * J * k);
// 두 데에 걸친 막대나 판을 그 사이에서 누를 때의 뻣뻣함(N/m). a b 는 누른 데에서 두 받침까지. 받친 데 가까이는 거의 안 휜다(3EIL/a²b²)
export const spanOf = ({ stiff, r, wide, th, a, b }) => (3 * stiff * (r ? (3.14159 * r * r * r * r) / 4 : (4 / 3) * wide * th * th * th) * (a + b)) / Math.max(1e-12, a * a * b * b);
export const springOf = ({ stiff, r, l, post }) => ((post ? 3 : 48) * stiff * 3.14159 * r * r * r * r) / 4 / (8 * l * l * l);
