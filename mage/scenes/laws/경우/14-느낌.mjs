// 14 느낌의 경우 다섯. node scenes/laws/경우/14-느낌.mjs [이름 …]
import { go, r, K, B, place, open } from './함께.mjs';
import { lab } from './8-스밈.mjs';
import { man, rest, pose } from '../../../engine/test/kit.js';
const all = (w, kind) => w.T.all().filter((o) => o.kind === kind), SKY = { wind: 0.3, damp: 5, cover: 1, air: { day: 24, night: 24 } };
const sleeper = (key, p, body = {}, x = {}) => ({ ...man(key, p, { ...x, at: { pose: 'lie', asleep: 1, slept: x.slept ?? 600 } }), body: { hunger: 10, thirst: 10, tired: 60, sleepy: x.deep ?? 80, gut: 0, ...body } });
const up = (w, k = 1) => (w.own.bodies.read.of(w.k(k)).asleep ? '잠' : '깸');
const talker = (loud, d, at = 5) => [man(2, [0, 0, d]), [[rest(at)], { acts: [rest(200)], why: '말', say: { to: { p: [0, 0, 0], face: 1 }, loud, c: { s: 'well', w: 'i' } } }]];
const run = ({ body = {}, deep, slept, loud, d = 1, h = 1, sec = 60, init, more = [] }) => { const T = loud ? talker(loud, d) : null, w = lab(more, { h, sky: SKY, people: [sleeper(1, [0, 0, 0], body, { deep, slept }), ...(T ? [T[0]] : [])], plans: { 1: [[rest(1e6)]], ...(T ? { 2: T[1] } : {}) } }); init?.(w); /* 깼다가 곧 다시 잠드는 것도 깬 것이다 */ for (let t = 0; t < sec; t += loud || sec < 10 ? 1 : 20) { w.run(loud || sec < 10 ? 1 : 20); if (up(w) === '깸') return '깸'; if (loud && t > 14) break; } return '잠'; };
export const S = {
  // 크게 닿는다. 귀 옆 고함, 팔의 화상, 목마름 90. 나와야 하는 것: 고함과 화상은 늘, 목마름 90은 졸음 40에서 깨운다(이기는 쪽). 졸음 80에서는 목마름 90이 못 깨운다(「깊이 덮였다」, 지는 쪽)
  '크게닿는다': () => [80, 60, 40, 25].map((deep) => ({ 잠의깊이: deep, 고함_1m: run({ loud: 1, d: 1, deep }), 고함_둘이서: run({ loud: 1, d: 1, deep, body: { cold: 50 } }), 화상: run({ sec: 5, deep, init: (w) => { w.bench.sub.submit([['bodies.hurt', w.k(1), 'arm', 30]], w.k(1)); } }), 목마름90: run({ body: { thirst: 90 }, sec: 200, deep }), 목마름100: run({ body: { thirst: 100 }, sec: 200, deep }), 아무일없음: run({ sec: 200, deep }) })),
  // 작게 닿는다. 방 건너의 속삭임, 이불에 앉은 파리만 한 것, 배고픔 10
  '작게닿는다': () => [80, 25].map((deep) => ({ 잠의깊이: deep, 속삭임_6m: run({ loud: 0.1, d: 6, deep }), 콩한알이_몸에: run({ deep, sec: 60, init: (w) => { w.own.things.do.gain({ kind: '콩', n: 1, s: {} }, { p: [0, 0.4, 0], q: [0, 0, 0, 1] }, 9002); } }), 배고픔10: run({ body: { hunger: 10 }, sec: 200, deep }) })),
  // 비슷하다 가. 첫잠이 든 이와 새벽녘의 이에게 같은 소리를 세기마다. 나와야 하는 것: 새벽녘의 이가 더 여린 소리에 깬다
  '비슷하다-잠의깊이': () => [['첫잠', 80, 1, 600], ['새벽녘', 22, 5, 21600]].map(([n, deep, h, slept]) => [n, [0.1, 0.13, 0.16, 0.25, 0.5, 1].map((loud) => [loud, run({ loud, d: 1.5, deep, h, slept })])]),
  // 비슷하다 나. 작은 느낌 셋이 한꺼번에. 나와야 하는 것: 새벽녘(졸음 35)에는 하나씩은 못 깨우고 셋이면 깨운다. 첫잠(70)에서는 셋이어도 못 깨운다
  '비슷하다-셋': () => { const one = (g, deep) => run({ body: g, deep, sec: 180 }); return [70, 35].flatMap((deep) => [55, 65, 75].map((v) => [deep, v, '추위만', one({ cold: v }, deep), '배김만', one({ sore: v }, deep), '목마름만', one({ thirst: v }, deep), '셋다', one({ cold: v, sore: v, thirst: v }, deep)])); },
  // 까닭을 뒤집는다. 톱밥으로 배를 채운 이와 빈 배의 이(기운은 둘 다 92만큼 모자란다). 나와야 하는 것: 덜 고프게 느끼는 쪽이 덜 깬다
  '까닭을뒤집는다': () => [0, 1].map((dust) => { const w = lab([], { h: 1, sky: SKY, kinds: { 톱밥: { mat: '날것', flows: 1 } }, truth: { 톱밥: { of: { 셀룰로스: 1 }, leak: 0.01 } }, people: [sleeper(1, [0, 0, 0], { hunger: 92 }, { deep: 50 })], plans: { 1: [[rest(1e6)]] } }); if (dust) w.own.things.do.gain({ kind: '톱밥', n: 1, s: {} }, { gut: w.k(1) }, 9003); const f = r(w.bench.sense.near(w.k(1)).self.g.hunger); let at = null; for (let i = 0; i < 60 && at === null; i++) { w.run(60); if (up(w) === '깸') at = i + 1; } return [dust ? '톱밥으로찬배' : '빈배', '느끼는배고픔', f, '깬때_분', at]; }),
  // 기준만 바꾼다. 같은 빵 하나를 본 아이와 어른. 눈이 건네는 것과, 삼키면 얼마나 찰 줄 아나. 나와야 하는 것: 아이에게 한 끼가 넘고 어른에게 반 끼다
  '기준만바꾼다': () => [['아이', 18, 1.1], ['어른', 63, 1.7], ['큰어른', 100, 1.9]].map(([n, kg, tall]) => { const w = place({ put: [{ kind: '마', at: { p: [0.6, 0, 0] } }], who: { p: [0, 0, 0], kg, tall, body: { hunger: 60 } } }), o = open(w), s = o.B.things(o.m).find((q) => q.like === '마'), v = w.log[1].filter((x) => x.things).at(-1); return [n, '눈이건넨것', v?.things.filter((q) => q.i === 0 || q.like === '마'), '한개에_풀릴줄아는배고픔', r(o.R.eats(o.m, s.kin)?.hunger), '정말', r(-(100 / (40 * kg)) * o.A.trust(s.kin) * w.T.meal({ kind: '마', n: 1, s: {} }).kcal)]; }),
};
if (process.argv[1].includes('14-')) await go(S);
