import { make } from '../../tools/raise.mjs';
const R = make('brook'), K = R.K.kinds, ember = R.K.first[R.B.embers[0].of].kind, coal = { like: ember, burnt: 0.8, lit: 1 }, S = (r) => JSON.stringify([...r.slice(0, 4), '…', r.at(-1)]);
console.log(Object.keys(K).join(' '));
const ash = Object.keys(K).find((n) => n === '재'), water = Object.keys(K).find((n) => n === '개울물');
console.log('재로 덮고 6시간 뒤 걷기', S(R.trial({ a: coal, b: { like: ash, n: 0.6 }, put: { over: 1 }, sec: 22200, away: 21600, step: 300 })));
for (const n of [0.4, 2, 8]) console.log('숯 곁의 물', n, 'L', S(R.trial({ a: coal, b: { like: water, n }, put: { gap: 0 }, sec: 3600 })));
console.log('양동이 쥐기', JSON.stringify(R.hand({ like: '양동이' })), '양동이에 물 뜨기', JSON.stringify(R.hand({ like: water }, { like: '양동이' })));
for (const n of ['돌', '옷', '침대']) if (K[n]) console.log('덮고 눕기', n, S(R.trial({ a: { like: 'me', body: { hunger: 50, cold: 40 } }, b: { like: n }, put: { over: 1 }, pose: 'lie', sky: '밤', sec: 7200 })));
