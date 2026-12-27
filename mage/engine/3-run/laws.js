// 어떤 법칙이 있고 어떤 차례로 부르나. 법칙 하나를 더하는 것은 불러오는 한 줄과 아래 한 줄이다
import * as go from '../2-law/go.js';
import * as grip from '../2-law/grip.js';
import * as drop from '../2-law/drop.js';
import * as gulp from '../2-law/gulp.js';
import * as pose from '../2-law/pose.js';
import * as rest from '../2-law/rest.js';
import * as live from '../2-law/live.js';
import * as fall from '../2-law/fall.js';
import * as slack from '../2-law/slack.js';
// 묶음마다 제 자리에 불러오는 줄을 더한다
// 말과 사이:
import * as give from '../2-law/give.js';
import * as bear from '../2-law/bear.js';
import * as touch from '../2-law/touch.js';
import * as tug from '../2-law/tug.js';
import * as hit from '../2-law/hit.js';
import * as deed from '../2-law/deed.js';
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
  /* 놓기에 담기와 붓기까지. 안에서 lay 를 부른다 */ 'join.lay': pour,
  'part.drop': drop,
  gulp,
  pose,
  rest,
  // 말과 사이:
  'join.give': give,
  'join.bear': bear,
  'join.touch': touch,
  'force.tug': tug,
  'force.hit': hit,
  // 힘과 이어짐:
  // 물과 불:
  // 만들기와 자람:
  'part.void': dung.act,
  'join.wash': bathe,
  // 병과 짐승:
};
// 얹기는 받는 것이 바닥과 그릇이면 lay, 사람의 손이면 give, 몸과 등이면 bear, 제 몸에 끼얹으면 wash, 얹는 것이 제 몸이면 touch 다. 제 몸에서 놓는 것은 void 다. 맨손의 힘은 함께 쥔 것에 걸면 tug, 사람에게 쓰면 hit 다
export const lawOf = (g) => {
  if (g.do === 'join' && g.how === 'lay') return g.what?.self ? 'join.touch' : g.to?.hand ? 'join.give' : g.what?.back !== undefined || g.to?.worn || g.to?.back ? 'join.bear' : g.to?.self ? 'join.wash' : 'join.lay';
  if (g.do === 'part' && g.what?.self) return 'part.void';
  if (g.do === 'force' && !g.with && (g.on?.hand !== undefined || g.on?.face !== undefined)) return g.on.hand !== undefined ? 'force.tug' : 'force.hit';
  return g.how ? `${g.do}.${g.how}` : g.do;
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
  ['deed', deed],
  // 힘과 이어짐:
  // 물과 불:
  // 만들기와 자람:
  ['turn', turn],
  // 병과 짐승:
];
