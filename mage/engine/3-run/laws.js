// 어떤 법칙이 있고 어떤 차례로 부르나. 법칙 하나를 더하는 것은 불러오는 한 줄과 아래 한 줄이다
import * as go from '../2-law/go.js';
import * as grip from '../2-law/grip.js';
import * as lay from '../2-law/lay.js';
import * as drop from '../2-law/drop.js';
import * as gulp from '../2-law/gulp.js';
import * as pose from '../2-law/pose.js';
import * as rest from '../2-law/rest.js';
import * as live from '../2-law/live.js';
import * as fall from '../2-law/fall.js';
import * as slack from '../2-law/slack.js';
// 묶음마다 제 자리에 불러오는 줄을 더한다
// 말과 사이:
// 힘과 이어짐:
import * as strain from '../2-law/strain.js';
import * as harm from '../2-law/harm.js';
import * as force from '../2-law/force.js';
import * as sever from '../2-law/sever.js';
import * as carry from '../2-law/carry.js';
import * as wind from '../2-law/wind.js';
import * as stick from '../2-law/stick.js';
import * as peel from '../2-law/peel.js';
// 물과 불:
// 만들기와 자람:
// 병과 짐승:
// 몸짓의 이름 → 법칙. 쥐기 · 얹기 · 놓기는 방식으로 갈린다. 묶음마다 제 자리에 한 줄씩 더한다
export const ACTS = {
  go,
  'join.grip': grip,
  'join.lay': lay,
  'part.drop': drop,
  gulp,
  pose,
  rest,
  // 말과 사이:
  // 힘과 이어짐:
  force,
  'join.wind': wind,
  'join.stick': stick,
  'part.peel': peel,
  // 물과 불:
  // 만들기와 자람:
  // 병과 짐승:
};
export const lawOf = (g) => (g.how ? `${g.do}.${g.how}` : g.do);
// 저절로 되는 느린 것. 60초마다 이 차례로
export const SLOW = [
  // 하늘:
  // 땅의 물:
  // 바람과 받침:
  ['strain', strain],
  // 불:
  // 익고 탐:
  // 썩음:
  // 자람:
  ['live', live],
  // 병과 짐승:
];
// 무엇이 바뀌면 불리는 것. needs.on 에 적힌 것이 바뀐 초에
export const REACT = [
  ['slack', slack],
  ['fall', fall],
  // 말과 사이:
  // 힘과 이어짐:
  ['sever', sever],
  ['strain', strain],
  ['harm', harm],
  ['carry', carry],
  // 물과 불:
  // 만들기와 자람:
  // 병과 짐승:
];
