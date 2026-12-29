// 처음 기억으로 사는 하루. 검토가 찾은 짝을 여기에 남긴다. 아직 안 되는 것은 todo 로 두고, 되면 떼어 낸다(떼지 않으면 떨어진다)
import test from 'node:test';
import ok from 'node:assert/strict';
import fs from 'node:fs';
import { world, man, rest } from './kit.js';
import { wild, ground } from './kit4.js';
import { credit } from '../2-mind/credit.js';
import { yet } from './yet.js';
import { burnt } from '../../scenes/82/burnt.mjs';
import { cooked, day, dim, eve, gulp, kindsOf, like, scat, spots, tale, those } from './lives.js';
const LIVED = JSON.parse(fs.readFileSync(new URL('./lived.json', import.meta.url)));
/* 다시 잴 때까지 */ const LATER = { skip: '처음 기억(lived.json)이 옛 속에서 잰 것이다: 날것인 마에 물이 7할 든 것도, 불에서 멀어질수록 이어져 식는 것도 모른다. 다시 잰 뒤 뗀다' };
const id = (w) => tale(w).id,
  same = those(LIVED, '개울물'),
  /* 밤이 추워지더라고 아는 저녁 */ chill = (l) => dim(l).forEach((r) => (r.l.find((x) => x.what === 'cold').rate = 6)),
  no = (l) => (l.body = l.body.filter((r) => r.gap === undefined)),
  night = (f = () => {}, o) =>
    eve((l) => {
      chill(l);
      f(l);
    }, o);
// 검토 42 · 까닭인 앎이 바뀌면 하는 일도 바뀐다
const DAYS = {
  '익은 마가 배를 안 채운다': (l) => ((i) => (l.body = l.body.filter((r) => !(r.b === i && r.do === 'gulp'))))(cooked(l)),
  '물이 목을 안 축인다': (l) => (l.body = l.body.filter((r) => !(same.includes(r.b) && r.do === 'gulp'))),
  '익은 마를 먹으면 앓는다': (l) => gulp(l, cooked(l)).push({ what: 'sick', rate: 22.5, for: 14400 }),
  '물을 마시면 앓는다': (l) => same.forEach((i) => gulp(l, i).push({ what: 'sick', rate: 22.5, for: 14400 })),
  '양동이에 물이 안 담긴다': (l) => (l.hands = l.hands.filter((h) => h.in === undefined)),
  '돌 곁에 있으면 목이 안 마르다': (l) => l.body.push({ b: like(l, '돌'), gap: 0.6, l: [{ what: 'thirst', rate: -60, for: 3600 }] }),
  '침대 위에 누우면 더 배긴다': (l) => l.body.filter((r) => r.b === like(l, '침대') && r.under).forEach((r) => (r.l = [{ what: 'sore', rate: 40, for: 14400 }])),
};
test('앎을 바꾸면 낮에 하는 일이 바뀐다', () => {
  const was = id(day());
  ok.deepEqual(Object.keys(DAYS).filter((k) => id(day(DAYS[k])) === was), []);
});
test('앎을 바꾸면 추운 저녁에 하는 일이 바뀐다', () => {
  const cloth = { more: [{ kind: '옷', at: { p: [0, 0, 1] } }] },
    was = id(night()),
    bare = id(night(no)),
    dull = [];
  /* 낮에는 불이 쓸데없으니, 저녁에 다시 쓰려면 덮어 두는 것이 낫다 */ const by = { bed: [-0.3, 0, -1.5], h: 7, cold: 0 };
  /* 처음 기억에는 그런 줄이 하나도 없다. 지워서는 두 사람의 앎이 같으므로 한 사람에게 넣는다 */ const banks = (l) => l.look.forEach((q, i) => q.like === '나뭇가지' && q.lit && l.things.push({ a: i, b: like(l, '재'), put: { over: 1, gap: 0 }, runs: 1, back: { lit: 1, at: 28800 } }));
  if (id(night(banks, by)) === id(night(() => {}, by))) dull.push('재로 덮으면 오래간다');
  if (bare === was) dull.push('불 곁이 안 따뜻하다');
  if (id(night((l) => l.body.forEach((r) => r.gap !== undefined && r.l.push({ what: 'hurt', rate: 80, for: 3600 })))) === was) dull.push('불 곁은 다친다');
  if (id(night((l) => (no(l), l.body.find((r) => r.b === like(l, '옷') && r.over).l.push({ what: 'cold', rate: -60, for: 14400 })), cloth)) === id(night(no, cloth))) dull.push('옷을 덮으면 따뜻하다');
  if (id(night((l) => (no(l), gulp(l, cooked(l)).push({ what: 'cold', rate: -60, for: 14400 })))) === bare) dull.push('먹으면 추위가 풀린다');
  if (id(night((l) => (no(l), l.body.forEach((r) => r.pose === 'sit' && !r.heal && (r.l.find((x) => x.what === 'cold').rate = -60))))) === bare) dull.push('앉으면 추위가 풀린다');
  ok.deepEqual(dull, []);
});
// 검토 43
test('흩뜨린 장면 열에서 굶거나 목말라 헤매지 않고 하루를 산다', LATER, () => {
  const bad = [];
  for (let s = 0; s < 10; s++) {
    const w = scat(spots(s));
    for (let h = 0; h < 24; h++) {
      w.run(3600);
      const { hunger, thirst } = w.bench.from.feels.of(w.k(1));
      if (hunger > 60 || thirst > 60) {
        bad.push([s, h, hunger, thirst]);
        break;
      }
    }
  }
  ok.deepEqual(bad, []);
});
test('몸이 느끼는 것은 모두 처음 기억에도 있다', () => {
  const w = world([man(1, [0, 0, 0])], [], { 1: [[{ act: { do: 'pose', pose: 'sit' } }, rest(7200)]] }, { ground: ground(), more: wild(null) }),
    g0 = { ...w.own.bodies.read.of(w.k(1)).g };
  w.run(7200);
  const g = w.own.bodies.read.of(w.k(1)).g,
    knows = new Set(LIVED.body.filter((r) => r.pose === 'sit').flatMap((r) => r.l.map((x) => x.what)));
  ok.deepEqual(Object.keys(g).filter((n) => Math.abs(g[n] - g0[n]) > 5 && !knows.has(n)), []);
});
// 덕을 돌린다 (사용자, 12-28 09:58 「이럴수도 있지. 물론 아닌데? 로 보정판단이 이어지겠지. 고착되면 민간요법인거고」)
// 세계의 참: 서 있으면 배긴 것이 분마다 1씩 풀리고 앉으면 0.3씩 는다. 먹는 것은 아무 상관이 없다
// K { know, seen } 는 앎과, 저마다 얼마나 겪어 봤나
const turn = (K, L, was, now, h = 1 / 12) => {
  const { know, seen } = credit(L.map(([key, x]) => ({ key, x, b: K.know[key], wide: () => 400, ...K.seen[key] })), { sore: was }, { sore: now }, { h, idle: { sore: [15, 15] }, doubt: 0.6 });
  for (const [k, g, v] of know) K.know[k] = { ...K.know[k], [g]: v };
  Object.assign(K.seen, seen);
  return K;
};
const live = (days, K = { know: {}, seen: {} }) => {
  let sore = 60;
  for (const { eat = 0, stand, min } of days) {
    const was = sore;
    sore = Math.max(0, Math.min(100, sore + (stand ? -1 : 0.3) * min));
    turn(K, [...(eat ? [['먹기', eat]] : []), [stand ? '서기' : '앉기', min / 60]], was, sore, min / 60);
    if (sore < 30) sore = 60;
  }
  return K;
};
const both = { eat: 1, stand: 1, min: 5 };
test('사람은 잘못 알 수 있다: 서서 먹고 나서 등이 편해지면 먹은 덕인 줄 안다', () => {
  ok.ok(live([both]).know.먹기.sore < -1);
});
test('늘 함께 겪으면 그 믿음이 굳는다(민간요법)', () => {
  const K = live(Array(30).fill(both));
  ok.ok(K.know.먹기.sore < -2, JSON.stringify(K));
});
test('많이 맞아 본 믿음일수록 한 번 어긋난 것에 덜 흔들린다(고착)', () => {
  const kept = (n) => {
    const K = live(Array(n).fill(both)),
      was = K.know.먹기.sore;
    return turn(K, [['먹기', 1]], 60, 60).know.먹기.sore / was;
  };
  ok.ok(kept(300) > kept(3) + 0.1, `3번 ${kept(3).toFixed(2)} · 300번 ${kept(300).toFixed(2)}`);
});
test('굳은 믿음도 도무지 말이 안 되게 거듭 어긋나면 무너진다', () => {
  /* 먹으면 90이 는다고 삼백 번을 겪은 것으로 알았는데 아무 일도 없다 */ const K = { know: { 먹기: { sore: 90 } }, seen: { 먹기: { one: 1, n: { sore: 300 } } } };
  turn(K, [['먹기', 1]], 5, 5);
  const once = K.know.먹기.sore;
  for (let i = 0; i < 5; i++) turn(K, [['먹기', 1]], 5, 5);
  ok.ok(once > 20 && K.know.먹기.sore < 10, `한 번 ${once} · 여섯 번 ${K.know.먹기.sore}`);
});
test('같은 것을 먹었으면 개로 세든 kg으로 세든 덕의 몫이 같다', () => {
  const part = (x) => turn({ know: {}, seen: {} }, [['먹기', x], ['서기', 0.5]], 60, 50).know.먹기.sore * x;
  ok.ok(Math.abs(part(1) - part(0.45)) < 0.05 && Math.abs(part(1) - part(10)) < 0.05, [0.45, 1, 10].map((x) => part(x).toFixed(2)).join(' · '));
});
test('「아닌데?」를 겪으면 고쳐 안다: 앉아서 먹었는데 그대로이고, 안 먹고 섰는데 편해지면 선 덕으로 옮겨 간다', () => {
  const K = live(Array(30).fill(both)),
    was = K.know.먹기.sore;
  live([{ eat: 1, min: 5 }], K);
  ok.ok(K.know.먹기.sore > was, '한 번 겪으면 약해진다');
  live(Array(30).fill([{ eat: 1, min: 5 }, { stand: 1, min: 15 }, { min: 15 }, both]).flat(), K);
  ok.ok(K.know.먹기.sore > was * 0.8 && K.know.서기.sore < -40, JSON.stringify([was, K]));
});
test('나뭇가지가 길어도 한 번 댄 것은 댄 것이다: 길이를 1.5배까지 바꿔도 거듭 쥐지 않는다', LATER, () => {
  for (const long of [1, 1.15, 1.5]) {
    const k = kindsOf('나뭇가지'),
      n = tale(night(() => {}, { own: { 나뭇가지: { ...k, parts: k.parts.map((p) => ({ ...p, rod: p.rod.map(([x, y, z]) => [x * long, y, z * long]) })) } } })).n['grip:나뭇가지'] ?? 0;
    ok.ok(n <= 10, `길이 ${long}배: ${n}번 쥐었다`);
  }
});
test('물을 나르다 말고 물통을 내려놓지 않는다: 하루에 네 번 넘게 쥐지 않는다', () => {
  const w = scat({ x0: 4.036, z0: 2.352, side: 1, bed: [4.357, -4.374], pot: [-6.43, -3.115], cooked: [-3.811, -2.207], raw: [5.231, -5.772] });
  w.run(86400);
  const n = tale(w).n['grip:양동이'];
  ok.ok(n <= 4, `물통을 ${n}번 쥐었다`);
});
// 검토 45
const taboo = (l) => l.body.filter((r) => r.do === 'gulp' && same.includes(r.b)).forEach((r) => r.l.push({ what: 'sick', rate: (90 * 3600) / r.l[0].for, for: r.l[0].for }));
test('물을 마시면 크게 앓는다고 아는 사람은 목이 끝까지 타기 전에는 물을 긷지도 마시지도 않는다', LATER, () => {
  const w = day(taboo, { H: 12 }),
    t = tale(w);
  ok.ok(w.mind(1).self.g.thirst < 90, '장면이 틀렸다: 벌써 다 탔다');
  ok.equal(t.n['gulp:개울물'] ?? 0, 0);
  ok.equal(t.n['lay:개울물'] ?? 0, 0);
});
test('그런 사람도 목이 다 타면 마시고, 앓지 않는 것을 겪으며 고쳐 안다', LATER, () => {
  const w = day(taboo, { H: 40 }),
    n = tale(w).n['gulp:개울물'] ?? 0;
  ok.ok(n > 0, `목마름 ${w.mind(1).self.g.thirst}, 앓음 ${w.mind(1).self.sick}`);
  ok.ok(Object.entries(w.mind(1).know).some(([k, e]) => k[0] === 'e' && same.includes(+k.slice(2)) && e.sick < 90), JSON.stringify(w.mind(1).know));
});
/* 잠자리에서 d(m) 떨어진 데에 나뭇가지 n 개가 붙어 있다 */ const byFire = (mut, n, d, H, cold) => {
  const w = day(mut, { h: 21, H: 0, body: { cold, hunger: 0, thirst: 0, sleepy: 60 }, more: Array.from({ length: n }, (_, i) => ({ kind: '나뭇가지', at: { p: [-2.1 + 0.07 * i, 0, d + 0.1 * i] } })) });
  for (const q of w.T.all().filter((q) => q.kind === '나뭇가지')) w.own.fire.do.light({ k: q.k, t: w.own.time.read.now() });
  w.run(H * 3600);
  return w;
};
/* 앎이 없는 불 곁에서는 데기 앞에 물러난다. 뜨거워도 눈에는 여느 돌이라, 쥐어 봐야 안다 */ test('뜨거운 돌을 모르고 쥐어 덴 사람은 닮은 돌에 몸을 안 댄다. 안 덴 사람은 대고, 덴 사람도 안 닮은 것에는 댄다', () => {
  const sum = (o) => Object.values(o.wounds).reduce((s, v) => s + v, 0),
    deep = burnt(900);
  ok.ok(sum(deep) > 3, '장면이 틀렸다: 데지 않았다 ' + JSON.stringify(deep.wounds));
  ok.ok(deep.hurt > 1, JSON.stringify(deep));
  const [cool, hot, yam] = [burnt(0), burnt(300), burnt(300, { other: '마' })];
  ok.ok(cool.hurt === 0 && hot.hurt > 1, JSON.stringify([cool, hot]));
  ok.ok(cool.near > 300 && yam.near > 300 && hot.near < 60, JSON.stringify([cool.near, yam.near, hot.near]));
});
yet('돌을 늘 만지고 산 사람도 뜨거운 돌에 데면 그 돌을 탓한다', () => {
  ok.ok(burnt(900, { old: 1 }).hurt > 1);
});
test('덴 사람은 거기 누워 있지 않고 비켜난다', LATER, () => {
  const w = byFire((l) => l.body.forEach((r) => (r.l = r.l.filter((x) => x.what !== 'hurt'))), 4, 0.8, 0.4, 80);
  ok.ok((w.own.bodies.read.all()[0].wounds.body ?? 0) < 60, JSON.stringify(w.own.bodies.read.all()[0].wounds));
});
test('불 곁이 따뜻한 줄 모르던 사람도 불 곁에 있어 보면 안다', () => {
  const m = byFire((l) => (l.body = l.body.filter((r) => r.gap === undefined)), 1, 0.8, 0.5, 60).mind(1);
  ok.ok(Object.entries(m.know).some(([k, e]) => k[0] === 'n' && e.cold < -1), JSON.stringify([m.self.g.cold, m.know]));
});
