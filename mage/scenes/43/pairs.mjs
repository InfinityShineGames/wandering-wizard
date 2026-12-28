// 검토 33의 짝. 지금은 모두 떨어진다. engine/test/life.test.js 로 옮길 때 가져오는 길만 './' 로 바꾼다
import test from 'node:test';
import ok from 'node:assert/strict';
import fs from 'node:fs';
import { home } from '../../engine/test/home.js';
import { day, tale } from '../../engine/test/lives.js';
import { load } from '../../engine/0-land/load.js';
import { world, man, rest } from '../../engine/test/kit.js';
import { wild, ground } from '../../engine/test/kit4.js';
const LIVED = JSON.parse(fs.readFileSync(new URL('../../engine/test/lived.json', import.meta.url)));
test('몸이 느끼는 것은 모두 처음 기억에도 있다: 맨몸으로 앉아 있으면 달라지는 느낌이 겪은 줄에 다 나온다', () => {
  const w = world([man(1, [0, 0, 0])], [], { 1: [[{ act: { do: 'pose', pose: 'sit' } }, rest(7200)]] }, { ground: ground(), more: wild(null) }),
    g0 = { ...w.own.bodies.read.of(w.k(1)).g };
  w.run(7200);
  const g = w.own.bodies.read.of(w.k(1)).g,
    knows = new Set(LIVED.body.filter((r) => r.pose === 'sit').flatMap((r) => r.l.map((x) => x.what)));
  ok.deepEqual(Object.keys(g).filter((n) => Math.abs(g[n] - g0[n]) > 5 && !knows.has(n)), []);
});
test('먹는 동안 저절로 달라진 것을 먹은 덕으로 알지 않는다: 배긴 것이 삼켜서 풀린다고 배우지 않는다', () => {
  const w = day(() => {}, { H: 20 });
  ok.deepEqual(Object.entries(w.mind(1).know).filter(([, e]) => e.sore < 0), []);
});
const K = load('brook').known.kinds,
  B = load('brook').truth,
  pick = (l) => Object.fromEntries(l.map((k) => [k, K[k]])),
  one = (F, { body, bed, start, g = ground(), own = {}, mut = () => {}, H }) => {
    const lived = structuredClone(LIVED);
    mut(lived);
    const w = home([man(1, [0, 0, 0], { at: { bed }, nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5 }, body: { tired: 5, sleepy: 5, gut: 0, ...body } })], F, { ground: g, start: start * 3600, more: { kinds: { ...pick(['마', '구운 마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙']), ...own }, truth: B.kinds, ground: { soils: { 흙: { in: 7, hold: 24, film: 0.6 }, 뻘: { in: 0, hold: 5, film: 0.6 } } }, known: { lived } } });
    return { w, go: () => (w.run(H * 3600), w) };
  };
test('나뭇가지가 조금 길어도 한 번 댄 것은 댄 것이다: 길이를 1에서 1.5배로 바꿔도 쥔 수가 열을 넘지 않는다', () => {
  for (const long of [1, 1.15, 1.5]) {
    const parts = K.나뭇가지.parts.map((p) => ({ ...p, rod: p.rod.map(([x, y, z]) => [x * long, y, z * long]) })),
      { w, go } = one([{ kind: '나뭇가지', at: { p: [1.5, 0, -1.5] } }, ...[0, 1, 2, 3, 4, 5].map((i) => ({ kind: '나뭇가지', at: { p: [3 + i * 0.25, 0, -1.5] } })), { kind: '침대', at: { p: [-2, 0, 0] } }, { kind: '구운 마', at: { p: [2, 0, 1] } }, { kind: '재', n: 2, at: { p: [2.2, 0, -1.2] } }], { body: { hunger: 5, thirst: 5, cold: 45 }, bed: 7, start: 20, own: { 나뭇가지: { ...K.나뭇가지, parts } }, H: 5 }),
      k = w.T.all().find((q) => q.kind === '나뭇가지').k;
    w.own.things.do.state?.(k, { burnt: 0.8 });
    w.own.fire.do.light({ k, t: w.own.time.read.now() });
    const n = tale(go()).n['grip:나뭇가지'] ?? 0;
    ok.ok(n <= 10, `길이 ${long}배: ${n}번 쥐었다`);
  }
});
test('물을 나르다 말고 마를 가지러 가며 물통을 내려놓지 않는다: 하루에 물통을 네 번 넘게 쥐지 않는다', () => {
  const S = {x0:4.036,z0:2.352,bed:[4.357,-4.374],pot:[-6.43,-3.115],cooked:[-3.811,-2.207],raw:[5.231,-5.772]},
    IN = (x, z) => x > S.x0 && x < S.x0 + 2 && z > S.z0 - 2.5 && z < S.z0 + 2.5,
    g = ground((x, z) => (IN(x, z) ? -60 : 0), (x, z) => (IN(x, z) ? 55 : 0));
  g.wet = g.water.map((v) => (v > 0 ? '개울물' : null));
  g.soil = g.water.map((v) => (v > 0 ? '뻘' : '흙'));
  g.rain = '개울물';
  const at = ([x, z], i = 0) => ({ p: [x + i * 0.3, 0, z] }),
    { go } = one([{ kind: '침대', at: at(S.bed) }, ...[0, 1, 2].map((i) => ({ kind: '구운 마', at: at(S.cooked, i) })), ...[0, 1, 2, 3, 4].map((i) => ({ kind: '마', at: at(S.raw, i) })), { kind: '양동이', at: at(S.pot) }], { g, body: { hunger: 20, thirst: 15 }, bed: 0, start: 6, H: 24 });
  const n = tale(go()).n['grip:양동이'];
  ok.ok(n <= 4, `물통을 ${n}번 쥐었다`);
});
test('물을 마시면 크게 앓는다고 아는 사람은 물을 긷지도 않는다', () => {
  const t = tale(day((l) => l.body.filter((r) => r.do === 'gulp' && [2, 3, 4].includes(r.b)).forEach((r) => r.l.push({ what: 'sick', rate: (90 * 3600) / r.l[0].for, for: r.l[0].for }))));
  ok.equal(t.n['gulp:개울물'] ?? 0, 0);
  ok.equal(t.n['lay:개울물'] ?? 0, 0);
});
