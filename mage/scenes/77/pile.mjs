// 검토 77. 온도와 물기가 조금 다른 것을 한 무더기로: 넣는 차례에 따라 다른가, 열과 물이 맞나, 저장해 이으면 고르는 무더기가 같은가. 셈만(세계를 안 만든다). node scenes/77/pile.mjs
import { load } from '../../engine/0-land/load.js';
import { make } from '../../engine/1-world/1-own/things.js';
const L = load('brook'), D = { known: L.known, truth: L.truth };
const bag = Object.keys(L.known.kinds).find((k) => k === '바구니') ?? '양동이';
const T0 = () => { const T = make(D); T.do.gain({ kind: bag, n: 1 }, { p: [0, 0, 0] }, 1); return T; };
const sum = (T) => { const M = T.read.all().filter((o) => o.kind === '마'); return { 무더기: M.map((o) => `${o.n}개 ${o.s.heat.toFixed(2)}도 물기 ${(o.s.wet ?? 0).toFixed(4)}`).sort().join(' | '), 열kJ: +(M.reduce((s, o) => s + T.read.warmth(o.k) * o.s.heat, 0) / 1000).toFixed(6), 겉물kg: +M.reduce((s, o) => s + (o.s.wet ?? 0) * T.read.sips(o.k), 0).toFixed(9), kg: +T.read.total().toFixed(9) }; };
const put = (S) => { const T = T0(); let k = 10, W = 0, Q = 0; for (const [n, heat, wet] of S) { T.do.gain({ kind: '마', n, s: { heat, ...(wet ? { wet } : {}) } }, { p: [3 + k, 0, 0] }, k); W += (wet ?? 0) * T.read.sips(k); Q += T.read.warmth(k) * heat; k++; } for (let i = 10; i < k; i++) { const o = T.read.of(i); T.do.move(i, o.n, o.at, { in: 1 }, 100 + i); } return { ...sum(T), 앞열: +(Q / 1000).toFixed(6), 앞물: +W.toFixed(9) }; };
const perm = (A) => (A.length < 2 ? [A] : A.flatMap((x, i) => perm([...A.slice(0, i), ...A.slice(i + 1)]).map((P) => [x, ...P])));
console.log('그릇', bag);
for (const S of [[[2, 10], [2, 25], [2, 40]], [[2, 10, 0], [2, 10, 0.015], [2, 10, 0.03]], [[1, 5], [1, 24.9]], [[1, 5], [1, 25.1]]]) { console.log(JSON.stringify(S)); for (const P of perm(S)) console.log('  ', P.map((x) => x.slice(1).join('도/')).join(' → '), JSON.stringify(put(P))); }
// 저장해 잇기: 무더기 둘이 다 합칠 만할 때 어느 것과 합치나. 앞의 것을 한 번 데운다(turn)
{ const go = (cut) => { let T = T0(); T.do.gain({ kind: '마', n: 2, s: { heat: 10 } }, { in: 1 }, 20); T.do.gain({ kind: '마', n: 2, s: { heat: 35 } }, { in: 1 }, 11); T.do.turn(20, { heat: 1 }); if (cut) { const S = JSON.parse(JSON.stringify(T.save())); T = T0(); T.load(S); } T.do.gain({ kind: '마', n: 1, s: { heat: 23 } }, { in: 1 }, 30); return sum(T).무더기; }; const [a, b] = [go(0), go(1)]; console.log(a === b ? '이어도 같다' : '이으면 다르다', a, '//', b); }
