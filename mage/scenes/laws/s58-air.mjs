// 이 엔진의 하늘은 몇 시간이나 이어지나. 땅마다 두 해를 반 시간씩 돌려, 지금과 n 시간 뒤가 닮은 만큼(상관)을 잰다. 때에 딸린 몫(그 시각의 평균)은 뺀다
import { calm, pass, coverOf, rainOf, windOf, heatOf } from '../../engine/0-kernel/air.js';
import { darkAt } from '../../engine/0-kernel/day.js';
import { load } from '../../engine/0-land/load.js';
let s = 12345;
const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
for (const land of ['brook', 'hill', 'river', 'sky']) {
  const A = load(land).truth.sky, DAYS = 730, L = [];
  if (!A) { console.log(land, '하늘 자료 없음'); continue; }
  let S = calm(A);
  for (let i = 0; i < DAYS * 48; i++) {
    const h = (i / 2) % 24, high = 1 - darkAt(h), T = heatOf(S, A.air, high), sun = high * (1 - coverOf(S)) * (1 - S.mist);
    S = pass(S, A, { T, sun, more: 0 }, 0.5, () => (rnd() + rnd() + rnd() - 1.5) * 2);
    L.push({ 비: rainOf(S) > 0 ? 1 : 0, 비양: rainOf(S), 바람: windOf(S).v, 구름: coverOf(S), 안개: S.mist, 볕: high * (1 - coverOf(S)) * (1 - S.mist) });
  }
  const out = {};
  for (const q of ['비', '비양', '바람', '구름', '안개', '볕']) {
    const M = Array.from({ length: 48 }, (_, k) => { const X = L.filter((_, i) => i % 48 === k).map((o) => o[q]); return X.reduce((a, b) => a + b, 0) / X.length; }),
      D = L.map((o, i) => o[q] - M[i % 48]), v = D.reduce((a, b) => a + b * b, 0) / D.length,
      c = (lag) => { let t = 0; for (let i = 0; i + lag < D.length; i++) t += D[i] * D[i + lag]; return t / (D.length - lag) / v; };
    let half = 1; while (half < 200 && c(half) > 0.5) half++;
    out[q] = { 평균: Math.round((L.reduce((a, o) => a + o[q], 0) / L.length) * 100) / 100, 반이되는시간: half / 2, 두시간뒤: Math.round(c(4) * 100) / 100, 여섯시간뒤: Math.round(c(12) * 100) / 100 };
  }
  /* 비 한 번이 이어지는 시간 */ const R = []; let n = 0; for (const o of L) { if (o.비) n++; else if (n) { R.push(n / 2); n = 0; } }
  R.sort((a, b) => a - b);
  console.log(land, JSON.stringify(out), '비 한 번(시간) 가운데', R[R.length >> 1], '열에 아홉', R[Math.floor(R.length * 0.9)], '번', R.length);
}
