// 검토 45(대원칙)가 남기는 짝. 07a7fea 에서 모두 떨어진다. 되면 life.test.js 로 옮긴다. node --test scenes/45/pairs.mjs
import test from 'node:test';
import ok from 'node:assert/strict';
import { credit } from '../../engine/2-mind/credit.js';
import { eve, day, gulp, tale } from '../../engine/test/lives.js';
import { RAW, name, yard, line } from './kit.mjs';
const turn = (K, L, was, now) => {
  for (const [k, g, v] of credit(L.map(([key, x, s]) => ({ key, x, s, b: K[key] })), { sore: was }, { sore: now }, 0.4)) K[k] = { ...K[k], [g]: v };
  return K;
};
const kept = (n) => {
  const K = {};
  for (let i = 0; i < n; i++) turn(K, [['먹기', 1, 1], ['서기', 5 / 60, 0.15]], 60, 55);
  const was = K.먹기.sore;
  return turn(K, [['먹기', 1, 1]], 60, 60).먹기.sore / was;
};
test('많이 맞아 본 믿음일수록 한 번 어긋난 것에 덜 흔들린다(고착)', () => {
  ok.ok(kept(300) > kept(3) + 0.1, `3번 ${kept(3).toFixed(2)} · 300번 ${kept(300).toFixed(2)}`);
});
test('같은 것을 먹었으면 개로 세든 kg으로 세든 덕의 몫이 같다', () => {
  const part = (x) => turn({}, [['먹기', x, 1], ['서기', 0.5, 0.15]], 60, 50).먹기.sore * x;
  ok.ok(Math.abs(part(1) - part(0.45)) < 0.05 && Math.abs(part(1) - part(10)) < 0.05, [0.45, 1, 10].map((x) => part(x).toFixed(2)).join(' · '));
});
test('불에 덴 사람은 불이 다치게 한다는 것을 안다', () => {
  const w = eve((l) => l.body.forEach((r) => (r.l = r.l.filter((x) => x.what !== 'hurt'))), { cold: 60, H: 3 }),
    m = w.mind(1);
  ok.ok(Object.keys(m.self.wounds).length > 0, '장면이 틀렸다: 데지 않았다');
  ok.ok(Object.values(m.know).some((e) => e.hurt > 0), JSON.stringify([m.self.wounds, m.know]));
});
/* 불 곁의 줄이 없는 사람이 불에서 0.9m 에 누워 추위가 풀렸다 */ const lone = (mut) =>
  yard({ mut, h: 21, H: 3, n: 1, who: { p: [-2.2, 0, 2], body: { cold: 60, hunger: 0, thirst: 0, sleepy: 60 } }, more: [{ kind: '나뭇가지', at: { p: [-1.9, 0, 2.9] } }], init: (w) => w.own.fire.do.light({ k: w.T.all().find((q) => q.kind === '나뭇가지').k, t: w.own.time.read.now() }) });
test('불 곁이 따뜻한 줄 모르던 사람도 불 곁에 있어 보면 안다', () => {
  const w = lone((l) => (l.body = l.body.filter((r) => r.gap === undefined))),
    m = w.mind(1);
  ok.ok(Object.keys(m.know).some((k) => k[0] === 'n'), `추위 ${m.self.g.cold}, 앎 ${JSON.stringify(Object.fromEntries(Object.entries(m.know).map(([k, e]) => [name(k), e])))}`);
});
test('물을 마시면 앓는다고 알아도, 목이 다 타면 마셔 보고 고쳐 안다', () => {
  const w = day((l) => [2, 3, 4].forEach((i) => gulp(l, i).push({ what: 'sick', rate: 22.5, for: 14400 })), { H: 40 });
  ok.ok((tale(w).n['gulp:개울물'] ?? 0) > 0, `목마름 ${w.mind(1).self.g.thirst}, 앓음 ${w.mind(1).self.sick}`);
});
test('같은 구운 마라도 무게가 열다섯 배 다르면 하루 뒤 배고픔이 다르다', () => {
  const size = (s) => (K) => (K['구운 마'].parts = K['구운 마'].parts.map((p) => ({ ...p, rod: p.rod?.map((q) => q.map((v) => v * s)), ...(p.r ? { r: p.r * s } : {}), ...(p.block ? { block: p.block.map((v) => v * s), h: p.h.map((v) => v * s) } : {}) }))),
    [a, b] = [0.6, 1.5].map((s) => yard({ kinds: size(s), food: ['구운 마'], n: 8, H: 12 }).mind(1).self.g.hunger);
  ok.ok(Math.abs(a - b) > 3, `0.6배 ${a} · 1.5배 ${b}`);
});
test('힘이 모자라 못 옮긴 물통을 하루에 네 번 넘게 다시 쥐지 않는다', () => {
  const n = line(yard({ who: { strong: 3 }, n: 8, H: 16 }))['grip:양동이'];
  ok.ok(n <= 4, `${n}번 쥐었다`);
});
