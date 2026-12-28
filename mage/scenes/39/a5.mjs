// 처음 기억 도구가 무엇을 재나
import { make, states } from '../../tools/raise.mjs';
import { load } from '../../engine/0-land/load.js';
const say = console.log, land = 'hill', R = make(land), G = R.groups(), { truth: T, known: K } = load(land);
const turnsOf = (n) => T.turns.filter((r) => n in r.of).map((r) => (r.heat ? '데움' : r.air ? '볕' : '일') + '>' + Object.keys(r.to ?? { [r.clean ?? '떨어짐']: 1 }));
say('묶음', G.length, '물건', Object.keys(K.kinds).length);
const mix = G.filter((g) => new Set(g.all.map((n) => JSON.stringify([turnsOf(n), T.kinds[n]?.rots, T.kinds[n]?.chars, T.kinds[n]?.eat && Object.keys(T.kinds[n].eat), T.kinds[n]?.air, !!T.kinds[n]?.alive, !!T.kinds[n]?.hearth]))).size > 1);
say('한 묶음인데 이름마다 법칙이 다른 묶음', mix.length); for (const g of mix.slice(0, 9)) say(' ', g.key, '대표', g.like, '|', g.all.map((n) => n + '[' + turnsOf(n) + (T.kinds[n]?.alive ? ' 산' : '') + (T.kinds[n]?.hearth ? ' 화덕' : '') + ']').join(' '));
// 마를 숯불 위와 곁에 두 시간. 이 땅의 법으로는 40분에 구운 마가 된다
const coal = { like: K.first[T.embers[0].of].kind, burnt: 0.8, lit: 1 };
say('숯', coal.like);
for (const [n, put] of [['마', { gap: 0 }], ['마', { over: 1 }]]) { const r = R.trial({ a: { like: n }, b: coal, put, sec: 7200 }); say(n, JSON.stringify(put), JSON.stringify(r.slice(0, 3)), '…', JSON.stringify(r.at(-1))); }
const f = R.trial({ a: { like: '화로' }, b: { ...coal }, put: { gap: 0 }, sec: 600 }); say('화로', JSON.stringify(f.slice(0, 3)));
const me = R.trial({ a: { like: 'me' }, b: coal, put: { gap: 0.5 }, sec: 3600 }); say('몸 + 숯', JSON.stringify(me.at(0)), JSON.stringify(me.at(-1)));
const me2 = R.trial({ a: { like: 'me' }, sec: 3600 }); say('몸 홀로', JSON.stringify(me2.at(-1)));
