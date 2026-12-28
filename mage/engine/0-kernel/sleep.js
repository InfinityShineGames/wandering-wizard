// 졸음과 하루의 리듬. 잠은 둘로 정해진다: 깨어 있던 만큼 쌓인 졸음과 몸의 시계
// 수면의 두 과정 모형(Borbély 1982 · Daan · Beersma · Borbély 1984). 수도 그 연구의 것이다: 졸음은 깨어 있으면 18.2시간의 빠르기로 위쪽 끝에 다가가고 자면 4.2시간의 빠르기로 0에 다가간다.
// 문턱은 위가 0.67, 아래가 0.17이고 둘 다 몸의 시계를 따라 0.1씩 오르내린다. 여기서는 100을 곱해 쓴다
import { luxOf } from './light.js';
import { chance } from './rand.js';
const RISE = 18.2 * 60,
  FALL = 4.2 * 60,
  UP = 67,
  DOWN = 17,
  SWING = 10;
// 한 분에 달라지는 만큼. s 0 ~ 100
export const drift = (s, asleep, age) => (asleep ? -s / FALL : ((100 - s) / RISE) * (age < 16 ? 1 + (0.35 * (16 - Math.max(4, age))) / 12 : 1));
// 하루를 한 바퀴로 볼 때의 쪽 [가로, 세로]. 코사인을 거듭제곱 셋으로 어림한다(1% 안. 기기마다 같게)
const wave = (h) => {
  const x = Math.abs((((h + 12) % 24) + 24) % 24 - 12) / 12;
  return 1 - 2 * x * x * (3 - 2 * x);
};
export const turn = (h) => [wave(h), wave(h - 6)];
// 몸의 시계는 빛이 맞춘다. sun 은 그동안 눈에 든 빛의 쪽을 천천히 평균한 것이다: 낮에 깨어 있는 사람은 한낮을, 밤에 불 곁에서 일하는 사람은 한밤을 가리킨다
// 사흘쯤에 걸쳐 옮아 간다. 잠정
const SLOW = 3 * 1440;
export const NOON = [-1, 0];
// 눈에 든 빛(light 눈이 느끼는 만큼 0 ~ 1)이 몸을 얼마나 깨우나 0 ~ 1. 보는 것과 다른 길이라 훨씬 밝아야 한다: 초 하나의 빛으로 볼 수는 있어도 몸은 거의 밤인 줄 안다
// 100lx 에서 반이다(시계를 미는 것: Zeitzer 외 2000). 졸음을 버티게 하는 것도 같은 만큼으로 둔다: Cajochen 외 2000이 그렇다고 기억하나 원문을 확인하지 못했다. 잠정
const HALF = 100,
  glare = (light) => ((lux) => (lux < Infinity ? lux / (lux + HALF) : 1))(luxOf(light));
export const shine = (sun, h, light, min) => {
  const [a, b] = turn(h),
    k = (min * glare(light)) / SLOW;
  return [(a - sun[0]) * k, (b - sun[1]) * k];
};
// 몸의 시계 -1(가장 가라앉은 때) ~ 1. 바닥은 빛의 한가운데에서 열다섯 시간 뒤이고(해가 뜨기 두어 시간 앞), 이르고 늦음은 타고난다
const LAG = 15;
export const clock = (key, h, sun = NOON) => {
  const n = Math.sqrt(sun[0] * sun[0] + sun[1] * sun[1]) || 1,
    [a, b] = turn(h - LAG - 3 * (chance(key, '몸의 시계') - 0.5));
  return -(a * sun[0] + b * sun[1]) / n;
};
// 깨우는 것 stir(못 견디는 만큼을 다 더한 것)은 졸음이 안 덮은 몫만큼만 들린다. 졸음은 쌓일수록 무엇이든 덮는다: 끝까지 졸리면 아무것도 못 깨운다(깊은 잠일수록 바깥에 덜 답한다, Borbély)
const heard = (s, stir) => stir * (1 - s / 100);
// 자다가 여기까지 풀리면 깬다. 견디기 어려운 만큼 일찍 깬다
export const wakes = (s, c, stir = 0) => s < DOWN + SWING * c + heard(s, stir);
// 깨어 있는 몸이 잠들지 않고 버티는 만큼은 눈에 든 빛(light 0 ~ 1)과 머리를 세운 높이(up 0 ~ 1, 키의 몫)에서 온다. 둘 다 없이 어두운 데 누우면 이만큼만 남는다
// 줄곧 누워 있게 하면 위의 문턱이 내려가 여러 번 나눠 자고(Daan · Beersma · Borbély 1984), 서 있으면 뇌파가 덜 졸리다. 낮에 어두운 데 눕힌 어른은 12분이면 잠든다(110무리의 평균 11.7분). 그때의 졸음이 40 언저리다. 잠정
const LEFT = 0.3;
const high = (c, light = 1, up = 1) => DOWN + SWING * c + (UP - DOWN) * (1 - (1 - LEFT) * (1 - glare(light)) * (1 - up));
export const dozes = (s, c, stir = 0, light = 1, up = 1) => s > high(c, light, up) + heard(s, stir);
// 느끼는 졸림 0 ~ 100. 45면 누우면 잠든다
export const SLEEPY = 45;
export const felt = (s, c) => Math.min(100, (SLEEPY * s) / high(c));
