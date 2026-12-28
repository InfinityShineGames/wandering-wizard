// 덕 돌리기만 떼어: 두 시간 앞에 똑같이 겪은 것 둘(먹은 것, 곁의 돌). 나중에 20 앓는다. 누구를 탓하나. held 는 life.js 의 cue 가 주는 그대로
import { credit } from '../../engine/2-mind/credit.js';
const o = { h: 1, idle: { sick: 0 }, doubt: 0.6 }, say = (t, C) => { const r = credit(C, { sick: 0 }, { sick: 20 }, o); console.log(t, r.know.map(([k, , v]) => k + ' ' + v.toFixed(2)).join(' | ')); };
say('지금(곁의 것은 서른 번 겪은 셈, 먹은 것은 처음)', [{ key: 'l e 0', x: 1, one: 3, n: {} }, { key: 'l n 18 0.4', x: 1, one: 3, n: {}, held: 30, like: 1 }]);
say('둘 다 처음이면', [{ key: 'l e 0', x: 1, one: 3, n: {} }, { key: 'l n 18 0.4', x: 1, one: 3, n: {} }]);
say('곁의 것만 있으면(지금)', [{ key: 'l n 18 0.4', x: 1, one: 3, n: {}, held: 30, like: 1 }]);
