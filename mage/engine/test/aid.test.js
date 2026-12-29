// 남 곁의 불: 제가 델 것까지 내다보고 옮긴다. 하지 말라고 적은 데는 없다. 한 번의 값은 우연이 커서 불의 자리를 조금씩 흔든 여섯으로 잰다(80-4 · 80-5)
import test from 'node:test';
import ok from 'node:assert/strict';
import { care } from '../../scenes/82/sweep.mjs';
const six = (o) => Array.from({ length: 6 }, (_, s) => care({ ...o, s })),
  avg = (L, k) => L.reduce((a, q) => a + q[k], 0) / L.length;
test('산 이 곁의 불을 옮기면 가만히 둔 것보다 그이가 덜 다치고, 옮긴 이는 손끝만 덴다', () => {
  const [does, lets] = [six({ n: 1 }), six({ n: 1, stay: 1 })];
  ok.ok(does.every((q) => q.grips > 0) && lets.every((q) => !q.grips), '장면이 틀렸다');
  ok.ok(avg(does, 'him') < avg(lets, 'him') / 4 && avg(does, 'me') < 4, JSON.stringify([does, lets]));
});
test('불이 여럿이면 손이 닿는 가장 가까운 데가 아니라 덜 데는 데에 선다', () => {
  const L = six({ n: 10 });
  ok.ok(avg(L, 'grips') > 1, '장면이 틀렸다: 안 도왔다');
  ok.ok(avg(L, 'me') < 7, JSON.stringify(L));
});
test('숨이 멎은 줄 오래 안 이는 숨진 몸 곁의 불에 손대지 않는다. 불이 몸에 안 미치면 산 이의 것도 안 옮긴다', () => {
  for (const o of [{ n: 1, dead: 1, wait: 40 }, { n: 10, dead: 1, wait: 40 }, { n: 1, x: 1.2 }]) ok.deepEqual(six(o).map((q) => [q.me, q.grips]), Array(6).fill([0, 0]), JSON.stringify(o));
});
