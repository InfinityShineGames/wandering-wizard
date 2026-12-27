// 졸음과 하루의 리듬. 잠은 둘로 정해진다: 깨어 있던 만큼 쌓인 졸음과 몸의 시계
// 근거: 수면의 두 과정 모형(Borbély · Daan · Beersma 1984). 졸음은 깨어 있으면 18.2시간의 빠르기로 위쪽 끝에 다가가고, 자면 4.2시간의 빠르기로 0에 다가간다
// 문턱에 몸의 시계를 싣는 모양은 그 모형의 것이고, 수(8 · 14 · 10 · 45)는 해 뜰 녘에 깨고 저녁에 자는 마을에 맞춘 잠정이다
import { DAWN } from './day.js';
import { chance } from './rand.js';
const RISE = 18.2 * 60,
  FALL = 4.2 * 60;
// 한 분에 달라지는 만큼. s 0 ~ 100
export const drift = (s, asleep, age) => (asleep ? -s / FALL : ((100 - s) / RISE) * (age < 16 ? 1 + (0.35 * (16 - Math.max(4, age))) / 12 : 1));
// 몸의 시계 0(가장 가라앉은 새벽) ~ 1. 바닥은 동트기 한 시간쯤 앞이고, 이르고 늦음은 타고난다. h 시
export const clock = (key, h) => {
  const low = DAWN[0] - 1 + 3 * (chance(key, '몸의 시계') - 0.5),
    d = Math.abs(((h - low + 36) % 24) - 12),
    x = d / 12;
  return x * x * (3 - 2 * x);
};
// 자다가 여기까지 풀리면 깬다. 아침이 되면 오른다
const low = (c) => 8 + 14 * c;
export const wakes = (s, c) => s < low(c);
// 가만히 누우면 여기부터 잠든다. 저녁에 가장 높아서 해가 지자마자 잠들지 않는다
const high = (c) => low(c) + 10 + 45 * c * c;
export const dozes = (s, c) => s > high(c);
// 느끼는 졸림 0 ~ 100. 45면 누우면 잠든다
export const SLEEPY = 45;
export const felt = (s, c) => Math.min(100, (SLEEPY * s) / high(c));
