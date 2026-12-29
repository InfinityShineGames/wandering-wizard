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
import * as deed from '../2-law/deed.js';
// 힘과 이어짐:
import * as strain from '../2-law/strain.js';
import * as harm from '../2-law/harm.js';
import * as aside from '../2-law/aside.js';
import * as force from '../2-law/force.js';
import * as sever from '../2-law/sever.js';
import * as carry from '../2-law/carry.js';
import * as wind from '../2-law/wind.js';
import * as stick from '../2-law/stick.js';
import * as peel from '../2-law/peel.js';
// 물과 불:
import * as weather from '../2-law/weather.js';
import * as flow from '../2-law/flow.js';
import * as burn from '../2-law/burn.js';
import * as heat from '../2-law/heat.js';
import * as wet from '../2-law/wet.js';
import * as chill from '../2-law/chill.js';
import * as reflex from '../2-law/reflex.js';
import * as sear from '../2-law/sear.js';
import * as skin from '../2-law/skin.js';
import * as puddle from '../2-law/puddle.js';
import * as tip from '../2-law/tip.js';
import * as leak from '../2-law/leak.js';
import * as swim from '../2-law/swim.js';
import * as vent from '../2-law/vent.js';
import * as breath from '../2-law/breath.js';
import * as drift from '../2-law/drift.js';
import * as blow from '../2-law/blow.js';
import * as slip from '../2-law/slip.js';
// 만들기와 자람:
import * as mash from '../2-law/mash.js';
import * as turn from '../2-law/turn.js';
import * as twist from '../2-law/twist.js';
import * as bake from '../2-law/bake.js';
import * as rot from '../2-law/rot.js';
import * as grow from '../2-law/grow.js';
import * as smear from '../2-law/smear.js';
import * as wear from '../2-law/wear.js';
// 병과 짐승:
// 몸짓의 이름 → 법칙. 잇기는 쥐기 · 대기 · 감기 · 붙이기, 끊기는 놓기 · 떼기의 방식이 있다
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
  // 만들기와 자람:
  // 병과 짐승:
};
// 몸짓마다 법칙은 하나다. 무엇을 어디에 하느냐로 가르지 않는다
export const lawOf = (g) => (g.how ? `${g.do}.${g.how}` : g.do);
// 저절로 되는 느린 것. 60초마다 이 차례로
export const SLOW = [
  // 하늘:
  ['weather', weather],
  // 땅의 물:
  ['flow', flow],
  ['leak', leak],
  /* 떠서 버틴 일을 먼저 센다. 힘이 다한 몸은 그 분에 물이 데려가고(drift), 태운 것은 그 분의 몸이 읽는다(live) */ ['swim', swim],
  ['drift', drift],
  ['wet', wet],
  /* 젖은 만큼 묻는다 */ ['smear', smear],
  // 바람과 받침:
  ['strain', strain],
  ['blow', blow],
  // 불:
  ['burn', burn],
  ['heat', heat],
  ['vent', vent],
  ['sear', sear],
  // 익고 탐:
  ['bake', bake],
  // 썩음:
  ['rot', rot],
  // 자람:
  ['grow', grow],
  ['wear', wear],
  ['live', live],
  /* 버티는 팔 */ ['carry', carry],
  // 물과 불: 몸이 식고 데고 젖는다
  ['chill', chill],
  ['slip', slip],
  ['breath', breath],
  ['skin', skin],
  // 병과 짐승:
];
// 무엇이 바뀌면 불리는 것. needs.on 에 적힌 것이 바뀐 초에
export const REACT = [
  ['slack', slack],
  ['fall', fall],
  ['swim', swim],
  ['breath', breath],
  // 말과 사이:
  ['deed', deed],
  // 힘과 이어짐:
  ['sever', sever],
  ['aside', aside],
  ['strain', strain],
  ['slip', slip],
  ['harm', harm],
  ['carry', carry],
  // 물과 불:
  ['tip', tip],
  ['puddle', puddle],
  ['smear', smear],
  ['burn', burn],
  /* 살을 다시 세기 앞에: 다시 세면 오른 만큼이 지워진다 */ ['reflex', reflex],
  ['sear', sear],
  ['skin', skin],
  // 만들기와 자람:
  ['turn', turn],
  ['twist', twist],
  ['mash', mash],
  ['grow', grow],
  // 병과 짐승:
];
