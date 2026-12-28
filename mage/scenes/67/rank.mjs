// 검토 67: 고르기(rank)가 정말 가장 덜 잃는 차례를 찾나. 다 늘어놓아 본 것과 견준다. node scenes/67/rank.mjs
// 짐작(돌리기 앞): 일이 여섯 안팎이면 거의 맞고, 걷는 길이 서로 다르면 가끔 놓친다(묶음과 마지막 일마다 길 하나만 남기는데 걸린 때가 다를 수 있다). 32개가 넘으면 자리가 겹친다
import { rank } from '../../engine/2-mind/rank.js';
let seed = 7;
const R = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648),
  legs = (a, b) => (Math.hypot(a[0] - b[0], a[2] - b[2]) * 1.25) / 1.35 / 60,
  P0 = [0, 0, 0],
  total = (O, p0) => {
    let t = 0, p = p0, s = 0;
    for (const c of O) {
      const D = c.go ? Math.max(0, c.D - legs(p0, c.go)) + legs(p, c.go) : c.D;
      s += c.loss(c.stay ? t : t + D);
      t += D;
      p = c.end ?? c.go ?? p;
    }
    return s;
  },
  /* 꼭 할 것이 다 든 차례 가운데 가장 덜 잃는 것 */ brute = (Q) => {
    let best = Infinity;
    const go = (O, L) => {
      if (L.every((c) => c.may) && O.length && !O.at(-1).may) best = Math.min(best, total(O, P0));
      for (const c of L) if (!L.every((q) => q.may)) go([...O, c], L.filter((q) => q !== c));
    };
    go([], Q);
    return best;
  },
  cut = (O) => { let i = O.length; const m = O.filter((c) => !c.may).length; let n = 0; for (let j = 0; j < O.length; j++) { if (!O[j].may) n++; if (n === m) { i = j + 1; break; } } return O.slice(0, i); };
for (const far of [5, 60, 400]) {
  let miss = 0, first = 0, worst = 0;
  const N = 400;
  for (let q = 0; q < N; q++) {
    const n = 3 + Math.floor(R() * 4),
      Q = Array.from({ length: n }, (_, i) => {
        const a = R() * 40 - 6, k = R() * 0.3, go = R() < 0.7 ? [R() * far, 0, R() * far] : undefined;
        return { i, D: (go ? legs(P0, go) : 0) + R() * 15, go, end: go && R() < 0.4 ? [R() * far, 0, R() * far] : undefined, stay: R() < 0.3 ? 1 : undefined, may: R() < 0.2 ? 1 : undefined, loss: (t) => a * t + k * t * t };
      });
    if (Q.every((c) => c.may)) continue;
    const b = brute(Q), r = total(cut(rank(Q, legs, P0)), P0);
    if (r > b + 0.01 * Math.abs(b) + 0.5) { miss++; worst = Math.max(worst, (r - b) / Math.abs(b)); }
  }
  console.log(`일 3~6개, 흩어진 넓이 ${far}m: ${N}번 가운데 1% 넘게 더 잃는 차례를 고른 것 ${miss}번, 가장 크게 ${(worst * 100).toFixed(1)}%`);
}
for (const n of [8, 12, 20, 31, 33, 40]) {
  const Q = Array.from({ length: n }, (_, i) => ({ i, D: 1 + ((i * 7) % 11), loss: (t) => (1 + i) * t }));
  const t0 = Date.now(), r = rank(Q, legs, P0), ms = Date.now() - t0;
  /* 잃는 것이 곧게 늘면 정답을 안다: 한 분에 잃는 것 ÷ 걸리는 분이 큰 것부터 */ const best = [...Q].sort((a, b) => (1 + b.i) / b.D - (1 + a.i) / a.D);
  console.log(`일 ${n}개: ${ms}ms, 첫째 ${r[0].i}(정답 ${best[0].i}), 잃는 것 ${Math.round(total(r, P0))}(정답 ${Math.round(total(best, P0))}), 든 것 ${new Set(r).size}`);
}
