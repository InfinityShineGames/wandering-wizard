// 검토 38(대원칙, 48번)이 남기는 짝. 74068b3 에서 모두 떨어진다. node --test r38/pairs.test.mjs
// 앞을 멀리 보는 사람은 성미 0.2, 여느 사람은 0.5 다
import test from 'node:test';
import ok from 'node:assert/strict';
import { credit } from '../../engine/2-mind/credit.js';
import { yard, line, RAW } from './kit.mjs';
const stone = RAW.look.findIndex((l) => l.like === '돌');
test('먹을 것이 눈앞에 예순 개 있는 사람은 아끼느라 끝까지 굶지 않는다', () => {
  const h = yard({ n: 30, H: 24, who: { nature: { 성미: 0.2 } } }).mind(1).self.g.hunger;
  ok.ok(h < 95, `배고픔 ${h}`);
});
test('볼일이 소용없다고 잘못 안 사람도 급함이 끝까지 차면 다시 해 본다', () => {
  const w = yard({ n: 4, H: 24, mut: (l) => l.body.filter((r) => r.do === 'part').forEach((r) => r.l.forEach((x) => (x.rate = -0.9))) });
  ok.ok(w.mind(1).self.g.full > 95 || line(w).part, '장면이 틀렸다: 급하지 않았다');
  ok.ok((line(w).part ?? 0) > 0, `급함 ${w.mind(1).self.g.full}, 볼일 ${line(w).part ?? 0}번`);
});
test('먹어도 배가 안 찬다고 잘못 안 사람도 끝까지 굶으면 먹어 본다', () => {
  const w = yard({ n: 4, H: 36, mut: (l) => l.body.filter((r) => r.do === 'gulp').forEach((r) => (r.l = r.l.filter((x) => x.what !== 'hunger'))) }),
    n = (line(w)['gulp:마'] ?? 0) + (line(w)['gulp:구운 마'] ?? 0);
  ok.ok(n > 0, `배고픔 ${w.mind(1).self.g.hunger}, 먹은 것 ${n}번`);
});
test('급하지도 않은 볼일을 하루 반에 서른 번 넘게 보지 않는다', () => {
  const n = line(yard({ n: 6, H: 36 })).part;
  ok.ok(n <= 30, `${n}번`);
});
test('곁에 있으면 추워진다고 아는 사람도 다친다고 아는 사람처럼 거기서 비켜난다', () => {
  const far = (what) => {
    const w = yard({ H: 2, h: 10, n: 1, food: ['마'], mut: (l) => l.body.push(...[0.4, 0.8].map((gap) => ({ b: stone, gap, l: [{ what, rate: 60, for: 3600 }] }))), who: { p: [-3, 0.4, 2], body: { hunger: 0, thirst: 0, tired: 30, sleepy: 70, cold: 20 } }, more: [{ kind: '돌', at: { p: [-2.4, 0, 2] } }] }),
      p = w.mind(1).self.p;
    return Math.hypot(p[0] + 2.4, p[2] - 2);
  };
  const [a, b] = ['hurt', 'cold'].map(far);
  ok.ok(a < 1 || b > 1, `다친다고 알면 ${a.toFixed(2)}m, 추워진다고 알면 ${b.toFixed(2)}m`);
});
test('잠깐 한 것이 한 시간에 백 넘게 바꾼다고 믿지 않는다', () => {
  const { know } = credit([{ key: 'w', x: 0.01, one: 1, b: {}, n: {}, held: 0 }], { tired: 5 }, { tired: 2 }, { h: 0.01, idle: { tired: 6 }, doubt: 0.6 });
  ok.ok(know.every(([, , v]) => Math.abs(v) <= 100), JSON.stringify(know));
});
