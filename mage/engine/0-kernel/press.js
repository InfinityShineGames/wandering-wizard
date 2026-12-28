// 못 견디는 만큼 0 ~ 100. 조금일 때는 거의 0이고 끝에서 가파르다. 문턱이 없다. 몸이 깨는 것도 마음이 고르는 것도 이 곡선 하나로 잰다. 세제곱은 사람이 하루에 마시고 먹는 횟수에 맞춰 고른 것이다. 잠정
// w 견디는 힘 -1 ~ 1(docs/NATURE.md 의 의지). 0과 끝은 누구에게나 같고 그 사이를 느끼는 만큼이 다르다: 못 견디는 몫 f 를 f(1 - w(1 - f)) 로 느낀다. w 가 0이면 f 그대로이고 1이면 f 의 제곱이다
export const press = (x, w = 0) => (x <= 0 ? 0 : x >= 100 ? 100 : ((v) => v * (1 - w + (w * v) / 100))((x * x * x) / 1e4));
// 몸이 모자라거나 상한 만큼 { 느낌: 0 ~ 100 }, wounds { 데: 0 ~ 100 } 이 깨우는 힘. 있는 동안 줄곧이고 다 더한다. 졸림과 지침은 자야 풀리는 것이라 깨우지 않고, 때는 몸이 모자란 것이 아니다
const CALM = ['sleepy', 'tired', 'dirt'];
export const stirs = (g, wounds) => [...Object.entries(g).filter(([n]) => !CALM.includes(n)), ...Object.entries(wounds)].reduce((s, [, v]) => s + press(v), 0);
