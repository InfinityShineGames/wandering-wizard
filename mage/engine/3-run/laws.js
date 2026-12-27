// 어떤 법칙이 있고 어떤 차례로 부르나. 법칙 하나를 더하는 것은 여기 한 줄이다
import * as go from '../2-law/go.js';
import * as grip from '../2-law/grip.js';
import * as lay from '../2-law/lay.js';
import * as drop from '../2-law/drop.js';
import * as gulp from '../2-law/gulp.js';
import * as pose from '../2-law/pose.js';
import * as rest from '../2-law/rest.js';
import * as live from '../2-law/live.js';
import * as fall from '../2-law/fall.js';
// 몸짓의 이름 → 법칙. 쥐기 · 얹기 · 놓기는 방식으로 갈린다
export const ACTS = { go, 'join.grip': grip, 'join.lay': lay, 'part.drop': drop, gulp, pose, rest };
export const lawOf = (g) => (g.how ? `${g.do}.${g.how}` : g.do);
// 저절로 되는 느린 것. 60초마다 이 차례로. 하늘 → 땅의 물 → 바람과 받침 → 불 → 익고 탐 → 썩음 → 자람 → 몸
export const SLOW = [['live', live]];
// 무엇이 바뀌면 불리는 것. needs.on 에 적힌 것이 바뀐 초에
export const REACT = [['fall', fall]];
