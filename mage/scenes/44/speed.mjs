// 고르기(judge) 한 번에 드는 시간. node scenes/44/speed.mjs <물건 수> <시간> [종류]
const { L, place } = await import('./lib.mjs');
const N = +(process.argv[2] ?? 0), S = L.spots(0), r = (() => { let s = 7; return () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648; })();
const what = (process.argv[4] ?? '돌,나뭇가지,마').split(','), more = Array.from({ length: N }, (_, i) => ({ kind: what[i % what.length], at: { p: [r() * 14 - 7, 0, r() * 14 - 7] } }));
const w = place(S, { raw: 5, more }); const JT = [], h = w.bench.minds.get(w.k(1)), judge = h.judge, t0 = performance.now(); h.judge = (...a) => { const t = performance.now(), r = judge(...a); JT.push(performance.now() - t); return r; };
w.run(+(process.argv[3] ?? 1) * 3600); const T = JT.sort((a, b) => a - b);
console.log(N, '물건', '고르기', T.length, '번 가운데값', T[T.length >> 1]?.toFixed(1), '아흔째', T[Math.floor(T.length * 0.9)]?.toFixed(1), '가장', T.at(-1)?.toFixed(1), 'ms 합', T.reduce((a, b) => a + b, 0).toFixed(0), '온 시간', ((performance.now() - t0) / 1000).toFixed(1) + 's');
