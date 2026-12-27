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
// 물과 불:
// 만들기와 자람:
import * as turn from '../2-law/turn.js';
import * as bake from '../2-law/bake.js';
import * as dry from '../2-law/dry.js';
import * as rot from '../2-law/rot.js';
import * as grow from '../2-law/grow.js';
import * as dung from '../2-law/dung.js';
import * as bathe from '../2-law/bathe.js';
import * as wear from '../2-law/wear.js';
import * as pour from '../2-law/pour.js';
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
  // 물과 불:
  // 만들기와 자람:
  'part.drop.self': dung.act,
  'join.lay.self': bathe,
  'join.lay.in': pour,
  'join.lay.p': pour,
  // 병과 짐승:
};
// 같은 방식이라도 어디에 하는지로 법칙이 갈리면 「방식.자리」로 적는다: 제 몸에(self) · 속에(in) · 남의 손에(hand) …. 없으면 방식의 법칙이다
export const lawOf = (g) => {
  const n = g.how ? `${g.do}.${g.how}` : g.do,
    to = g.what?.self ? 'self' : g.to && Object.keys(g.to)[0];
  return to && ACTS[`${n}.${to}`] ? `${n}.${to}` : n;
};
// 저절로 되는 느린 것. 60초마다 이 차례로
export const SLOW = [
  // 하늘:
  // 땅의 물:
  // 바람과 받침:
  // 불:
  // 익고 탐:
  ['bake', bake],
  ['dry', dry],
  // 썩음:
  ['rot', rot],
  // 자람:
  ['grow', grow],
  ['dung', dung],
  ['wear', wear],
  ['live', live],
  // 병과 짐승:
];
// 무엇이 바뀌면 불리는 것. needs.on 에 적힌 것이 바뀐 초에
export const REACT = [
  ['slack', slack],
  ['fall', fall],
  // 말과 사이:
  // 힘과 이어짐:
  // 물과 불:
  // 만들기와 자람:
  ['turn', turn],
  // 병과 짐승:
];
