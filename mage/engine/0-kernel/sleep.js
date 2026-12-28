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
/* 몸의 시계를 반만큼 미는 밝기(lx, Zeitzer 외 2000). light 는 눈이 느끼는 만큼이다 */ const HALF = 100;
export const shine = (sun, h, light, min) => {
  const [a, b] = turn(h),
    lux = luxOf(light),
    k = (min * (lux < Infinity ? lux / (lux + HALF) : 1)) / SLOW;
  return [(a - sun[0]) * k, (b - sun[1]) * k];
};
// 몸의 시계 -1(가장 가라앉은 때) ~ 1. 바닥은 빛의 한가운데에서 열다섯 시간 뒤이고(해가 뜨기 두어 시간 앞), 이르고 늦음은 타고난다
const LAG = 15;
export const clock = (key, h, sun = NOON) => {
  const n = Math.sqrt(sun[0] * sun[0] + sun[1] * sun[1]) || 1,
    [a, b] = turn(h - LAG - 3 * (chance(key, '몸의 시계') - 0.5));
  return -(a * sun[0] + b * sun[1]) / n;
};
// 견디기 어려운 것이 잠을 막는 만큼. 저마다 이만큼 찼을 때 졸음 50 어치를 막고, 끝으로 갈수록 가파르다(네 제곱). 여럿이면 더한다. 잠정
const STIR = { thirst: 85, full: 85, hunger: 92, sore: 60, cold: 70 };
export const stir = (g) =>
  Object.keys(STIR).reduce((s, n) => {
    const v = (g[n] ?? 0) / STIR[n];
    return s + 50 * v * v * v * v;
  }, 0);
// 자다가 여기까지 풀리면 깬다. 견디기 어려운 만큼 일찍 깬다
export const wakes = (s, c, up = 0) => s < DOWN + SWING * c + up;
// 가만히 누우면 여기부터 잠든다. 견디기 어려운 만큼 더 졸려야 한다
const high = (c) => UP + SWING * c;
export const dozes = (s, c, up = 0) => s > high(c) + up;
// 느끼는 졸림 0 ~ 100. 45면 누우면 잠든다
export const SLEEPY = 45;
export const felt = (s, c) => Math.min(100, (SLEEPY * s) / high(c));
