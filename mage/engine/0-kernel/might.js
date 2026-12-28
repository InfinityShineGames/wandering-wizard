// 몸이 낼 수 있는 힘. 손과 팔과 다리가 이 하나를 나눠 쓴다. 여느 어른의 여느 날이 1이다
// 앓은 만큼, 추운 만큼, 온종일 일한 만큼, 못 먹은 만큼 준다. 자거나 숨진 몸은 힘을 안 낸다
const /* 다 지친 하루의 끝에 잃는 몫. 먼 길을 달린 뒤 힘껏의 힘이 넷에 하나쯤 준다. 잠정 */ WEARY = 0.25,
  /* 몸이 끝까지 식었을 때 잃는 몫. 찬물에 식은 손의 힘에서. 잠정 */ NUMB = 0.3,
  /* 지닌 기운이 다했을 때. 여러 달 굶어 몸이 넷에 하나 준 사람의 손아귀 힘이 24% 줄었다(미네소타 굶주림 실험). 하루 이틀 굶은 것은 그보다 덜하다. 잠정 */ STARVED = 0.1,
  /* 못 쓰게 다친 팔다리에 남는 몫은 셋이다 */ MAIMED = 0.7,
  /* 힘을 잰 값들은 여느 날의 사람에게서 나왔다: 고단함 20, 허기 40 */ DAILY = (1 - WEARY * 0.2) * (1 - STARVED * 0.4);
export const fit = (b) => (b.alive && !b.asleep ? (b.strong * (1 - b.sick / 100) * (1 - (WEARY * b.g.tired) / 100) * (1 - (NUMB * b.g.cold) / 100) * (1 - (STARVED * b.g.hunger) / 100)) / DAILY : 0);
// 그 팔다리(arm · leg)가 다쳐서 남은 몫
export const limb = (b, part) => 1 - MAIMED * Math.min(1, (b.wounds[part] ?? 0) / 100);
// 거기 지금 아픈 만큼 0 ~ 1. 아프면 힘이 저절로 풀린다: 구부리는 살을 등골이 먼저 놓게 한다. 무엇이 아프게 하는지는 묻지 않는다
export const winces = (b, part) => Math.min(1, Math.max(0, ...Object.values(b.sear ?? {}).map((x) => (x.w === part ? x.p : 0)), ...b.felt.map((f) => (f.what === 'pain' && f.where === part ? f.n / 100 : 0))));
