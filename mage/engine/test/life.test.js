// 처음 기억으로 사는 하루. 검토가 찾은 짝을 여기에 남긴다. 아직 안 되는 것은 todo 로 두고, 되면 떼어 낸다(떼지 않으면 떨어진다)
import test from 'node:test';
import ok from 'node:assert/strict';
import fs from 'node:fs';
import { world, man, rest } from './kit.js';
import { wild, ground } from './kit4.js';
import { credit } from '../2-mind/credit.js';
import { day, eve, tale, gulp, spots, scat, kindsOf } from './lives.js';
const LIVED = JSON.parse(fs.readFileSync(new URL('./lived.json', import.meta.url)));
/* 아직 안 되는 짝. 되기 시작하면 떨어져서 표시를 떼게 한다 */ const yet = (name, f) =>
  test('아직: ' + name, () => {
    let done = 0;
    try {
      f();
      done = 1;
    } catch (e) {
      if (e.code !== 'ERR_ASSERTION') throw e;
    }
    ok.ok(!done, '이제 된다. yet 을 test 로 바꾼다');
  });
const id = (w) => tale(w).id,
  same = [2, 3, 4],
  /* 밤이 추워지더라고 아는 저녁 */ chill = (l) => l.body.forEach((r) => r.pose && r.sky === '밤' && (r.l.find((x) => x.what === 'cold').rate = 6)),
  no = (l) => (l.body = l.body.filter((r) => r.gap === undefined)),
  night = (f = () => {}, o) =>
    eve((l) => {
      chill(l);
      f(l);
    }, o);
// 검토 42 · 까닭인 앎이 바뀌면 하는 일도 바뀐다
const DAYS = {
  '구운 마가 배를 안 채운다': (l) => (l.body = l.body.filter((r) => !(r.b === 1 && r.do === 'gulp'))),
  '물이 목을 안 축인다': (l) => (l.body = l.body.filter((r) => !(same.includes(r.b) && r.do === 'gulp'))),
  '구운 마를 먹으면 앓는다': (l) => gulp(l, 1).push({ what: 'sick', rate: 22.5, for: 14400 }),
  '물을 마시면 앓는다': (l) => same.forEach((i) => gulp(l, i).push({ what: 'sick', rate: 22.5, for: 14400 })),
  '양동이에 물이 안 담긴다': (l) => (l.hands = l.hands.filter((h) => h.in === undefined)),
  '돌 곁에 있으면 목이 안 마르다': (l) => l.body.push({ b: 23, gap: 0.6, l: [{ what: 'thirst', rate: -60, for: 3600 }] }),
  '침대 위에 누우면 더 배긴다': (l) => l.body.filter((r) => r.b === 23 && r.under).forEach((r) => (r.l = [{ what: 'sore', rate: 40, for: 14400 }])),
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
  if (id(night((l) => l.things.forEach((r) => delete r.back), by)) === id(night(() => {}, by))) dull.push('덮으면 오래가더라를 지움');
  if (bare === was) dull.push('불 곁이 안 따뜻하다');
  if (id(night((l) => l.body.forEach((r) => r.gap !== undefined && r.l.push({ what: 'hurt', rate: 80, for: 3600 })))) === was) dull.push('불 곁은 다친다');
  if (id(night((l) => (no(l), l.body.find((r) => r.b === 27 && r.over).l.push({ what: 'cold', rate: -60, for: 14400 })), cloth)) === id(night(no, cloth))) dull.push('옷을 덮으면 따뜻하다');
  if (id(night((l) => (no(l), gulp(l, 1).push({ what: 'cold', rate: -60, for: 14400 })))) === bare) dull.push('먹으면 추위가 풀린다');
  if (id(night((l) => (no(l), l.body.forEach((r) => r.pose === 'sit' && (r.l.find((x) => x.what === 'cold').rate = -60))))) === bare) dull.push('앉으면 추위가 풀린다');
  ok.deepEqual(dull, []);
});
// 검토 43
test('흩뜨린 장면 열에서 굶거나 목말라 헤매지 않고 하루를 산다', () => {
  const bad = [];
  for (let s = 0; s < 10; s++) {
    const w = scat(spots(s));
    for (let h = 0; h < 24; h++) {
      w.run(3600);
      const { hunger, thirst } = w.mind(1).self.g;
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
const live = (days, K = {}) => {
  let sore = 60;
  for (const { eat = 0, stand, min } of days) {
    const was = { sore },
      cues = [...(eat ? [{ key: '먹기', x: eat, s: 1 }] : []), { key: stand ? '서기' : '앉기', x: min / 60, s: 0.15 }].map((c) => ({ ...c, b: K[c.key] }));
    sore = Math.max(0, Math.min(100, sore + (stand ? -1 : 0.3) * min));
    for (const [k, g, v] of credit(cues, was, { sore }, 0.4)) K[k] = { ...K[k], [g]: v };
    if (sore < 30) sore = 60;
  }
  return K;
};
const both = { eat: 1, stand: 1, min: 5 };
test('사람은 잘못 알 수 있다: 서서 먹고 나서 등이 편해지면 먹은 덕인 줄 안다', () => {
  ok.ok(live([both]).먹기.sore < -1);
});
test('늘 함께 겪으면 그 믿음이 굳는다(민간요법)', () => {
  const K = live(Array(30).fill(both));
  ok.ok(K.먹기.sore < -4, JSON.stringify(K));
});
test('「아닌데?」를 겪으면 고쳐 안다: 앉아서 먹었는데 그대로이고, 안 먹고 섰는데 편해지면 선 덕으로 옮겨 간다', () => {
  const K = live(Array(30).fill(both)),
    was = K.먹기.sore;
  live([{ eat: 1, min: 5 }], K);
  ok.ok(K.먹기.sore > was * 0.8, '한 번 겪으면 약해진다');
  live(Array(8).fill([{ eat: 1, min: 5 }, { stand: 1, min: 15 }, { min: 15 }, both]).flat(), K);
  ok.ok(K.먹기.sore > -1.5 && K.서기.sore < -30, JSON.stringify(K));
});
test('나뭇가지가 길어도 한 번 댄 것은 댄 것이다: 길이를 1.5배까지 바꿔도 거듭 쥐지 않는다', () => {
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
test('물을 마시면 크게 앓는다고 아는 사람은 물을 긷지도 않는다', () => {
  const t = tale(day((l) => l.body.filter((r) => r.do === 'gulp' && same.includes(r.b)).forEach((r) => r.l.push({ what: 'sick', rate: (90 * 3600) / r.l[0].for, for: r.l[0].for }))));
  ok.equal(t.n['gulp:개울물'] ?? 0, 0);
  ok.equal(t.n['lay:개울물'] ?? 0, 0);
});
