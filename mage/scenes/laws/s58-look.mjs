// 카드 없이 들어온 앎의 법칙: 모습이 멀수록 덜 믿기(apart · near). 엔진마다 돌려 견준다
import { yard, RAW } from '../45/kit.mjs';
const r = (x) => Math.round(x * 100) / 100;
let A;
globalThis.PROBE = (m, X) => (A ??= X.A);
yard({ n: 1, food: ['익은 마'], H: 3 / 3600 });
const L = { 그대로: {}, '젖음 1/4': { wet: 0.25 }, '젖음 1/2': { wet: 0.5 }, 젖음: { wet: 1 }, '탐 1/3': { burnt: 0.34 }, 탐: { burnt: 1 }, 쪼그라듦: { thin: 1 }, 누렇게: { toast: 1 }, 썩은내: { foul: 1 }, 김: { steam: 1 }, 불: { lit: 2 }, 빛깔: { hue: [0.2, 0.7, 0.2] } };
for (const like of ['마', '옷', '나뭇가지']) console.log(like, JSON.stringify(Object.entries(L).map(([n, look]) => { const k = A.kin({ like, n: 1, look }); return [n, RAW.look[A.base(k.i)].like, '믿음', r(A.trust(k.i))]; })));
