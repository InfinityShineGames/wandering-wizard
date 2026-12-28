// 무엇부터 하나. 다 늘어놓아 본 것과 같은 답인가. 잃는 것이 0 아래로 가는 일이 섞여도, 일이 여섯이 넘어도
import './line.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { rank } from '../2-mind/rank.js';
const roll = (s) => () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648,
  gap = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2),
  HERE = [0, 0];
// 그 차례로 하면 잃는 것 모두. 꼭 할 것이 다 끝나면 거기서 멈춘다
const sum = (R, legs) => {
  let t = 0, s = 0, p = HERE, left = R.filter((c) => !c.may).length;
  for (const c of R) {
    if (!left) break;
    const D = c.go ? Math.max(0, c.D - legs(HERE, c.go)) + legs(p, c.go) : c.D;
    s += c.loss(c.stay ? t : t + D);
    t += D;
    p = c.end ?? c.go ?? p;
    if (!c.may) left--;
  }
  return s;
};
const all = (L) => (L.length < 2 ? [L] : L.flatMap((c, i) => all([...L.slice(0, i), ...L.slice(i + 1)]).map((r) => [c, ...r])));
// 잃는 것의 꼴 셋: 늦을수록 가파르게, 어느 때가 지나면 한꺼번에, 늦을수록 도로 나은 것
const some = (r, n, far) => Array.from({ length: n }, (_, i) => {
  const k = r() * 100, at = 5 + r() * 60, kind = Math.floor(r() * 3), go = far ? [r() * 30 - 15, r() * 30 - 15] : undefined;
  return { i, D: 1 + r() * 30 + (go ? gap(HERE, go) : 0), go, ...(r() < 0.3 ? { stay: 1 } : {}), ...(r() < 0.2 ? { may: 1 } : {}), loss: kind === 0 ? (t) => (k * t * t) / 900 : kind === 1 ? (t) => (t > at ? k * 5 : 0) : (t) => (k * t * (t - 40)) / 400 };
});
test('다 늘어놓아 본 것 가운데 가장 덜 잃는 차례다. 늦을수록 나은 일이 섞여 있어도 그렇다', () => {
  const r = roll(7);
  let below = 0;
  for (let k = 0; k < 120; k++) {
    const L = some(r, 2 + (k % 5), false), best = Math.min(...all(L).map((R) => sum(R, gap)));
    if (best < 0) below++;
    assert.ok(Math.abs(sum(rank(L, gap, HERE), gap) - best) < Math.max(1, Math.abs(best)) * 0.02, `${k}: ${sum(rank(L, gap, HERE), gap)} 과 ${best}`);
  }
  assert.ok(below > 20, '잃는 것이 0 아래인 장면이 섞여 있어야 한다');
});
test('일이 여덟이어도 어느 하나 빼지 않는다: 급한 것이 여섯째에 있어도 맨 앞에 온다', () => {
  const L = Array.from({ length: 8 }, (_, i) => ({ i, D: 10, loss: i === 6 ? (t) => (t > 12 ? 1000 : 0) : (t) => t * (i + 1) * 0.1 }));
  assert.equal(rank(L, gap, HERE)[0].i, 6);
});
test('다음 일까지는 앞일을 마친 데에서 간다: 가는 길에 있는 것을 먼저 한다', () => {
  const near = { n: '가까운 것', D: 5 + 1, go: [5, 0], loss: (t) => t },
    far = { n: '먼 것', D: 20 + 1, go: [20, 0], loss: (t) => t },
    /* 짝: 가까운 것이 반대쪽이면 */ back = { ...near, n: '반대쪽', go: [-5, 0] };
  assert.equal(rank([far, near], gap, HERE)[0].n, '가까운 것');
  assert.equal(sum([near, far], gap), 6 + 22);
  assert.equal(sum([back, far], gap), 6 + 6 + 26);
  /* 급한 것이 멀리 있고 가까운 것이 반대쪽이면 먼 것부터, 같은 쪽이면 들렀다 간다 */ const late = { ...far, loss: (t) => (t > 24 ? 500 : 0) };
  assert.equal(rank([late, near], gap, HERE)[0].n, '가까운 것');
  assert.equal(rank([late, back], gap, HERE)[0].n, '먼 것');
});
