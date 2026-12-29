// 검토 71 R: 데는 깊이의 셈만. node scenes/71/sear-kernel.mjs <R 의 mage 폴더>
const root = process.argv[2] ?? decodeURIComponent(new URL('../..', import.meta.url).pathname).replace(/\/$/, '');
const { deep, face, aches, dies } = await import(root + '/engine/0-kernel/sear.js');
const S = { T: 33.7, e: Math.sqrt(0.4 * 1000 * 3500), lead: 0.4 }, f = (v) => +v.toFixed(3);
const fire = (q) => ({ T: 15, R: 1 / 12, q });
console.log('쬐는 불, 한결같이: q(W/㎡) → 얼굴 온도와 깊이(1이 살갗 두께) 10초 · 1분 · 10분 · 2시간');
for (const q of [500, 1000, 1500, 2000, 2500, 3000, 5000, 10000, 20000]) console.log(q, f(face(fire(q), S, 1e5)), [10, 60, 600, 7200].map((s) => f(deep(fire(q), S, s))).join(' '));
console.log('막힘 없이 닿은 쇠(e 13400): 도 → 1초 · 10초 · 1분 · 1시간');
for (const T of [40, 43, 45, 48, 52, 60, 70, 100, 300]) console.log(T, f(face({ T, e: 13400, R: 0 }, S, 1e5)), [1, 10, 60, 3600].map((s) => f(deep({ T, e: 13400, R: 0 }, S, s))).join(' '));
console.log('찬 쪽');
for (const T of [0, -1, -5, -20, -60]) console.log(T, [1, 10, 60, 3600].map((s) => f(deep({ T, e: 13400, R: 0 }, S, s))).join(' '));
// 법칙(2-law/sear.js one)이 세는 꼴 그대로: 처음 닿은 때부터 지금까지를 「앞에 센 것과 지금의 가운데」로 센다
const walk = (Q, step) => { let was = null, u = 0; for (let t = 0; t <= Q.length; t += step) { const q = Q[Math.min(t, Q.length - 1)]; if (was !== null) { const v = deep(fire((was + q) / 2), S, Math.max(1, t)); if (v - u > 1e-4) u = v; } was = q; } return f(u); };
const flat = (q, n) => Array(n).fill(q);
console.log('두 시간을 1.4kW 앞에 앉았다가 한 분만 3kW:', walk([...flat(1400, 7200), ...flat(3000, 60), ...flat(1400, 120)], 60), '| 그 한 분만:', walk([...flat(3000, 60), ...flat(1400, 120)], 60), '| 두 시간만:', walk(flat(1400, 7200), 60));
console.log('두 시간 1.9kW 뒤 5초만 4kW(5초마다 셈):', walk([...flat(1900, 7200), ...flat(4000, 5), ...flat(1900, 60)], 5), '| 5초만:', walk([...flat(4000, 5), ...flat(1900, 60)], 5));
const ramp = Array.from({ length: 600 }, (_, i) => 1000 + i * 10);
console.log('10분에 걸쳐 1kW에서 7kW로: 1초마다 셈', walk(ramp, 1), '10초마다', walk(ramp, 10), '한 분마다', walk(ramp, 60));
