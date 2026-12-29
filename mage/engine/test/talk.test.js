// 말과 사람 사이의 장면. 진짜 마음과 진짜 법칙이다. 장면마다 까닭을 뒤집은 짝이 있다
import test from 'node:test';
import ok from 'node:assert/strict';
import { town, world, man, grip, lay, go, rest, give, carry, tub, inner } from './kit.js';
/* 지운 옛 갈래로 돌던 시험. 처음 기억을 지닌 새 마음으로 옮겨야 선다 */ const OLD = { skip: '서지 않음: 새 마음으로 옮길 것' };
const same = (a, b) => ok.equal(JSON.stringify(a), JSON.stringify(b));
const T0 = 36000,
  /* 집 둘. 첫째 집 뒤편에 빵이 있다 */ TWO = {
    homes: [
      [-4, -4],
      [5, 5],
    ],
  },
  bread = (n = 6, p = [-4, 0, -4], home = 0) => ({ kind: '빵', n, home, at: { p } });
const isAsk = (s) => !!s.c.want?.know,
  wants = (s) => s.c.want?.do && !s.c.not,
  nays = (s) => s.c.want?.do && s.c.not,
  by = (w, k) => w.said.filter((s) => s.by === k),
  loaves = (w) => w.T.all().filter((o) => o.kind === '빵'),
  ate = (w, k) =>
    loaves(w)
      .filter((o) => o.at.gut === w.k(k))
      .reduce((n, o) => n + o.n, 0);
test('13-2 말을 걸어도 대꾸하지 않을 수 있다. 하던 일은 그대로고, 건 사람은 한 번 더 말해 보고 그만둔다. 좋아하는 사이면 대꾸한다', () => {
  const run = (like) => {
    const w = town([
      { at: [0, 0, 0], heart: { lonely: 70 }, nature: { 말수: 0.9 }, likes: { 1: 40 } },
      { at: [1.5, 0, 0], likes: { 0: like }, heart: { lonely: 0 }, nature: { 말수: 0.2 } },
    ]);
    w.run(120);
    return w;
  };
  const a = run(-70);
  ok.equal(by(a, 1).length, 0);
  ok.ok(by(a, 0).length >= 1 && by(a, 0).length <= 2, String(by(a, 0).length));
  ok.ok(!a.mind(0).aims.some((x) => x.what === '이야기'), '이야기를 접었다');
  const b = run(40);
  ok.ok(by(b, 1).length >= 1);
  ok.ok(b.mind(0).heart.lonely < a.mind(0).heart.lonely, '대꾸를 들은 사람이 덜 외롭다');
});
test('배고픈 사람이 남의 집 빵을 써도 되느냐고 묻고, 된다고 하면 그만큼 가져가 먹고 빚을 적는다. 싫다고 하면 손대지 않는다', OLD, () => {
  const run = (like, hunger) => {
    const w = town(
      [
        { home: 0, at: [-4, 0, -2.5], likes: { 1: like } },
        { home: 1, at: [0, 0, 0], body: { hunger }, likes: { 0: 40 } },
      ],
      [bread()],
      TWO,
    );
    w.run(900);
    return w;
  };
  const a = run(60, 72);
  ok.ok(by(a, 1).some((s) => wants(s) && s.c.want.w === 'i' && s.c.want.x === '빵'));
  ok.ok(by(a, 0).some((s) => wants(s) && s.c.want.w === 'you'));
  ok.ok(ate(a, 1) > 0.5);
  const owe = a.mind(1).goods.owe;
  ok.ok(owe.length === 1 && owe[0].to === 0 && a.mind(0).goods.lent.some((o) => o.to === 1));
  ok.equal(a.mind(1).deeds.did.length, 0);
  const b = run(-30, 72);
  ok.ok(by(b, 0).some(nays));
  ok.equal(ate(b, 1), 0);
  ok.equal(loaves(b)[0].n, 6);
  ok.ok(b.mind(1).rel[0].like < 40, '마다하면 서운하다');
});
test('버그 7: 먹이러 갈지는 겉모습과 말로만 안다. 속의 배고픔이 달라도 겉이 같으면 주는 사람의 하루가 글자까지 같다', () => {
  const run = (hunger, silent) => {
    const w = town(
      [
        { home: 0, at: [-4, 0, -2.5], nature: { 인정: 0.9 }, likes: { 1: 60 } },
        { home: 1, at: [0, 0, 0], body: { hunger }, nature: { 겁: 1, 말수: 0, ...(silent ? { 정직: 1 } : {}) }, likes: { 0: -60 }, heart: { lonely: 0 } },
      ],
      [bread()],
      TWO,
    );
    w.run(200);
    return w;
  };
  const a = run(25),
    b = run(38),
    c = run(88);
  same(a.acts[0], b.acts[0]);
  ok.ok(!a.acts[0].some((x) => x.why === '걱정'));
  ok.ok(
    c.acts[0].some((x) => x.why === '걱정'),
    '여윈 것이 보이면 먹을 것을 가져간다',
  );
});
test('버그 10: 빚이 밀린 사람에게는 덜 내준다', () => {
  const run = (owed) => {
    const w = town(
      [
        { home: 0, at: [-4, 0, -2.5], likes: { 1: 45 }, nature: { 인정: 0.3 } },
        { home: 1, at: [0, 0, 0], body: { hunger: 78 }, likes: { 0: 40 } },
      ],
      [bread(8)],
      TWO,
    );
    /* 지난 이틀 넘게 돌려받지 못한 것이 둘 있다 */ if (owed) for (const n of [1, 2]) w.mind(0).goods.lent.push({ to: 1, x: '빵', n, t: T0 - 200000 });
    w.run(60);
    return by(w, 0)
      .filter((s) => s.c.want?.how === 'grip')
      .map((s) => (s.c.not ? 0 : s.c.want.n))[0];
  };
  ok.ok(run(0) > run(1), `${run(0)} ${run(1)}`);
});
// 1이 주인 없는 새 빵을 집어 간다. 0은 자다가 깬다 · 밖에서 본다
const theft = (정직, order) =>
  town(
    [
      { home: 0, at: [-3.2, 0, 1.2], nature: { 성미: 0.7, 겁: 0.1 }, likes: { 1: 10 } },
      { home: 1, at: [-3.4, 0, -2.6], body: { hunger: 92 }, nature: { 정직, 겁: 0, 인정: 0.2 }, likes: { 0: 0 } },
    ],
    [bread()],
    { ...TWO, order },
  );
test('버그 10: 남의 것을 가져가다 들키면 그 자리에서 따진다. 정직하지 않으면 아니라고 하고 정직하면 인정한다. 아니라고 하면 다음부터 못 믿는다', OLD, () => {
  const run = (J) => {
    const w = theft(0.1);
    /* 훔친 뒤의 마음만 바꾼다: 같은 일을 두고 정직만 다르다 */ w.run(6);
    w.mind(1).nature.정직 = J;
    w.mind(1).self.g.hunger = 30;
    w.run(120);
    return w;
  };
  const a = run(0.1),
    b = run(0.9),
    blame = (w) => by(w, 0).find((s) => s.c.feel <= -1 && s.c.of.took && s.c.of.w === 'you');
  ok.ok(blame(a) && blame(b));
  ok.ok(
    by(a, 1).some((s) => s.c.not && s.c.how === 'grip' && s.c.w === 'i'),
    '아니라고 한다',
  );
  ok.ok(
    by(b, 1).some((s) => s.c.feel <= -1 && s.c.of.w === 'i' && s.c.of.took),
    '제가 했다고 한다',
  );
  ok.ok(a.mind(0).liar[1] > 0 && !b.mind(0).liar[1]);
  ok.ok(a.mind(0).rel[1].sore > b.mind(0).rel[1].sore, '인정하고 사과하면 화가 풀린다');
  ok.ok(b.mind(1).goods.owe.some((o) => o.to === 0));
});
test('보는 눈이 없으면 정직한 사람은 묻거나 참고, 정직하지 않은 사람은 집는다. 그것을 못 본 주인은 모른다', OLD, () => {
  const run = (정직) => {
    const w = town(
      [
        { home: 0, at: [6, 0, -6], likes: { 1: 10 } },
        { home: 1, at: [-3.4, 0, -2.6], body: { hunger: 70 }, nature: { 정직, 겁: 0.1 }, likes: { 0: 0 } },
      ],
      [bread(), { kind: '벽', at: { p: [1, 0, -3.5], q: [0, 0.7071067811865476, 0, 0.7071067811865476] } }, { kind: '벽', at: { p: [1, 0, -6.5], q: [0, 0.7071067811865476, 0, 0.7071067811865476] } }],
      TWO,
    );
    w.run(700);
    return w;
  };
  ok.equal(run(0.05).mind(1).deeds.did.length, 1);
  ok.equal(run(1).mind(1).deeds.did.length, 0);
  ok.equal(run(0.05).mind(0).ev.length, 0);
});
test('버그 10: 싫은 소리는 남을 시켜 전하지 않는다. 다른 부탁은 그 사람 식구에게 맡긴다', () => {
  const run = (c) => {
    const w = town(
      [
        { home: 0, at: [0, 0, 0], likes: { 1: 60, 2: 30 }, nature: { 말수: 0.9 }, heart: { lonely: 60 } },
        { home: 1, at: [1.2, 0, 0], likes: { 0: 60 } },
        { home: 1, at: [7, 0, 7], likes: { 0: 30 } },
      ],
      [],
      TWO,
    );
    w.mind(0).talk.say.push({ to: 2, c, t: T0 - 7200, tried: T0 });
    w.run(60);
    return by(w, 0).some((s) => s.c.want?.do === 'say');
  };
  ok.equal(run({ feel: -1, of: { do: 'join', how: 'grip', w: 2, x: '빵', n: 1, took: 1 } }), false);
  ok.equal(run({ s: 'poor', w: 'me' }), true);
});
test('들은 이야기는 누구에게 몇 다리 건너 들었는지와 함께 남고, 못 믿는 사람의 말은 안 남는다', () => {
  const run = (like) => {
    const w = town(
      [
        { home: 0, at: [0, 0, 0], likes: { 1: 60 }, nature: { 말수: 1 }, heart: { lonely: 60 } },
        { home: 1, at: [1.2, 0, 0], likes: { 0: like, 2: 60 }, nature: { 말수: 1 } },
        { home: 2, at: [7, 0, 7], likes: { 1: 60 } },
        { home: 2, at: [-7, 0, 7] },
      ],
      [],
      {
        homes: [
          [-4, -4],
          [5, 5],
          [6, -6],
        ],
      },
    );
    /* 0은 어제 3이 제 집 빵을 가져가는 것을 보았다 */ w.mind(0).ev.push({ id: 900, f: { do: 'join', how: 'grip', w: 3, x: '빵', n: 3, p: [-4, 0, -4], t: T0 - 40000, own: 'h0', took: 1 }, t: T0 - 40000, sal: 60, d: [['h0', '재산', -18]], told: {}, hop: 0 });
    w.run(90);
    return w;
  };
  const a = run(60),
    e = a.mind(1).ev[0];
  ok.ok(e && e.f.w === 3 && e.src === 0 && e.hop === 0);
  ok.ok(a.mind(1).rel[3].like < 20, '들은 사람도 3을 다시 본다');
  ok.equal(run(-65).mind(1).ev.length, 0);
  ok.equal(e.f.own, 'h0', '누구네 것인지도 전해진다');
});
test('집에 있던 것이 없어지면 식구에게 먼저 묻고, 식구가 꺼내 썼으면 거기서 끝난다. 아무도 모르면 그 무렵 집 둘레에서 본 사람을 의심한다', () => {
  const run = (family) => {
    const w = town(
      [
        { home: 0, at: [-4, 0, 0.5], mate: 1, nature: { 성미: 0.6 }, likes: { 2: 0 } },
        { home: 0, mate: 0, at: [-5.5, 0, -0.5] },
        { home: 1, at: [2, 0, 3], likes: { 0: 0 } },
      ],
      [bread()],
      TWO,
    );
    w.run(10);
    const o = loaves(w)[0];
    w.own.things.do.lose(o.k, 6);
    if (family) w.mind(1).deeds.took.빵 = { n: 6, t: T0 - 60 };
    w.run(1500);
    return w;
  };
  const a = run(1),
    b = run(0),
    who = (w) => w.said.filter((s) => s.c.want?.know?.how === 'grip');
  ok.ok(who(a).length && who(b).length);
  ok.ok(
    who(a).every((s) => s.to !== 2 && s.by !== 2),
    '남에게는 묻지 않는다',
  );
  ok.ok(!a.said.some((s) => s.c.feel <= -1), '식구가 썼다고 하면 아무도 의심하지 않는다');
  ok.ok(b.said.some((s) => s.to === 2 && s.c.feel <= -1 && s.c.of.guess));
  ok.ok(
    by(b, 2).some((s) => s.c.not),
    '억울한 사람은 아니라고 한다',
  );
});
test('처음 보는 사람은 이름을 묻고, 들은 뒤에는 이름으로 부른다. 함께 산 사람은 처음부터 안다', () => {
  const w = town([
    { name: '한이', at: [0, 0, 0], nature: { 말수: 0.9 }, heart: { lonely: 60 } },
    { name: '두리', from: '먼 데', since: 0, at: [1.4, 0, 0], nature: { 말수: 0.8, 겁: 0 } },
  ]);
  ok.deepEqual(Object.keys(w.mind(0).who), []);
  w.run(90);
  ok.ok(w.said.some((s) => isAsk(s) && s.c.want.know.nm === '?'));
  ok.equal(w.mind(0).who[1].nm, '두리');
  ok.equal(w.mind(1).who[0].nm, '한이');
  const v = town([
    { name: '한이', at: [0, 0, 0] },
    { name: '두리', at: [5, 0, 0] },
  ]);
  ok.equal(v.mind(0).who[1].nm, '두리');
});
test('이튿날 빌린 것을 갚으러 간다. 하나뿐이면 안 간다', () => {
  const run = (n) => {
    const w = town(
      [
        { home: 0, at: [-4, 0, -2.5], likes: { 1: 40 } },
        { home: 1, at: [5, 0, 4], likes: { 0: 40 } },
      ],
      [bread(n, [5.5, 0, 5.5], 1)],
      TWO,
    );
    w.mind(1).goods.owe.push({ to: 0, x: '빵', n: 1, t: T0 - 80000 });
    w.mind(0).goods.lent.push({ to: 1, x: '빵', n: 1, t: T0 - 80000 });
    w.run(400);
    return w;
  };
  const a = run(6);
  ok.equal(a.mind(1).goods.owe.length, 0);
  ok.equal(a.mind(0).goods.lent.length, 0);
  ok.ok(loaves(a).some((o) => !o.at.p || Math.abs(o.at.p[0] - 5.5) > 1));
  ok.equal(run(1).mind(1).goods.owe.length, 1);
});
const AXE = { kinds: { 도끼: { mat: '나무', worth: 6, parts: [{ block: [0, 0.1, 0], h: [0.05, 0.1, 0.3] }] } } };
test('설계 2: 이 빠진 자국을 아는 주인은 남의 집에서도 제 도끼를 알아보고 도로 가져온다. 자국이 없으면 모르고, 잃었다는 말만 들은 낯선 사람도 모른다', () => {
  const run = (marks) => {
    const w = town(
        [
          { home: 0, at: [2, 0, 3.5], likes: { 1: 10 } },
          { home: 1, at: [5.5, 0, 6.5], likes: { 0: 10 } },
          { from: '먼 데', at: [3, 0, 6] },
        ],
        [{ kind: '도끼', home: 0, at: { p: [-4, 0, -4] }, ...(marks ? { marks } : {}) }],
        { ...TWO, more: AXE },
      ),
      o = w.T.all().find((x) => x.kind === '도끼');
    /* 아무도 못 본 사이에 1의 집에 와 있다 */ w.own.things.do.move(o.k, 1, o.at, { p: [4.2, 0, 4.2], q: [0, 0, 0, 1] }, o.k + 1, () => false);
    w.run(40);
    const back = w.T.all().find((x) => x.kind === '도끼').at.p;
    w.run(260);
    return { ...w, back };
  };
  const a = run({ chip: 1 }),
    b = run(),
    axe = (w) => w.T.all().find((x) => x.kind === '도끼').at.p;
  /* 갖다 둔 초에 본다. 그 뒤에 다투다 1이 도로 가져가기도 한다: 제집에서 본 것이라 저도 제 것으로 안다 */ ok.ok(Math.abs(a.back[0] + 4) < 1.5 && Math.abs(a.back[2] + 4) < 1.5, '제집에 도로 갖다 둔다');
  same([a.mind(0).deeds.did, a.mind(0).goods.owe], [[], []]);
  ok.ok(
    by(a, 0).some((s) => s.to === 1 && s.c.want?.know?.x === '도끼'),
    '누가 가져갔는지 못 보았으므로 그 집에 묻는다',
  );
  ok.ok(!by(a, 0).some((s) => s.c.feel <= -1 && s.c.of.x === '도끼'), '본 것이 없으면 나무라지 않는다');
  /* 곁에서 들은 낯선 사람은 그 도끼를 보고도 누구 것인지 모른다 */ ok.ok(a.log[2].some((v) => v.heard?.some((s) => JSON.stringify(s.c ?? '').includes('도끼'))));
  same([a.mind(2).tags, a.mind(2).deeds.found, by(a, 2).some((s) => s.c.feel <= -1)], [[], {}, false]);
  same([axe(b), b.said.some((s) => s.c.x === '도끼' || s.c.of?.x === '도끼')], [[4.2, 0, 4.2], false]);
});
test('설계 2: 바구니의 똑같은 빵 다섯 가운데 둘을 남이 제 것으로 바꿔 놓아도 모른다. 둘이 모자라면 안다', () => {
  const more = { kinds: { 바구니: { mat: '나무', holds: 40, opens: 1, parts: tub([0.2, 0.15, 0.2], 0.01) } } },
    run = (n) => {
      const w = town(
        [
          { home: 0, at: [-4, 0, 0.5], nature: { 말수: 1 } },
          { home: 1, at: [6, 0, 6] },
        ],
        [
          /* 속이 들여다보이는 데 */ { kind: '바구니', home: 0, at: { p: [-4, 0, -0.6] } },
          { kind: '빵', n: 5, home: 0, at: { in: 0 } },
        ],
        { ...TWO, more },
      );
      w.run(10);
      const o = loaves(w)[0];
      if (n !== null) w.own.things.do.lose(o.k, 2);
      if (n) w.own.things.do.gain({ kind: '빵', n }, o.at, 12345, () => false);
      w.run(900);
      /* 둘러볼 때마다 본 물건의 모습들 · 마음 */ return [JSON.stringify([...new Set(w.log[0].filter((v) => v.floor).flatMap((v) => v.things.map((o) => JSON.stringify(o))))]), JSON.stringify(w.mind(0))];
    };
  /* 옮겨진 것이 있는 칸은 다음 초에 다시 본다. 본 것은 같은 다섯이고 마음도 그대로다 */ same(run(2), run(null));
  ok.notEqual(run(0)[0], run(null)[0]);
});
const WOODS = { kinds: { 버섯: { mat: '날것', worth: 1, see: ['갈색', '갓'], parts: [{ block: [0, 0.03, 0], h: [0.05, 0.03, 0.05] }] }, 빵: { mat: '날것', worth: 1.5, see: ['갈색', '구수한 냄새'], parts: [{ block: [0, 0.04, 0], h: [0.08, 0.04, 0.08] }] } }, truth: { 버섯: inner(0.36, 400) } };
test('겪어 배우기: 먹고 앓으면 요 몇 시간에 먹은 가장 낯선 것을 탓한다. 남이 먹는 것을 보면 먹을 것인 줄 알고, 앓는다는 말을 들으면 안 먹는다', OLD, () => {
  const run = (ail) => {
    const w = town([{ at: [0, 0, 0], body: { hunger: 72 }, heart: { lonely: 50 }, nature: { 말수: 0.9, 겁: 0.1 } }, { at: [1.5, 0, 0] }], [{ kind: '버섯', n: 8, at: { p: [1, 0, 3] } }], { more: WOODS });
    /* 아까 빵도 먹었다 */ w.mind(0).bit.push({ x: '빵', t: T0 - 600 });
    w.run(400);
    if (ail) w.own.bodies.do.ail(w.k(0), ail);
    w.run(600);
    return w;
  };
  const a = run(50),
    b = run(0);
  ok.ok(a.T.all().some((o) => o.kind === '버섯' && o.at.gut));
  same([a.mind(0).eats.버섯.by, a.mind(0).eats.빵.ill], ['me', undefined]);
  same([b.mind(0).eats.버섯.ill, b.mind(0).eats.버섯.n > 0], [undefined, true]);
  ok.equal(b.mind(1).eats.버섯.src, 0, '곁에서 본 사람은 먹을 것인 줄 안다');
  const hear = (told) => {
    const w = town(
      [
        { at: [0, 0, 0], heart: { lonely: 60 }, nature: { 말수: 1 }, likes: { 1: 60 } },
        { at: [1.5, 0, 0], body: { hunger: 72 }, nature: { 겁: 0.1 }, likes: { 0: 60 } },
      ],
      [{ kind: '버섯', n: 8, at: { p: [3, 0, 3] } }],
      { more: WOODS },
    );
    if (told) w.mind(0).eats.버섯 = { h: 10, d: 1, ill: 1, by: 'me', hurt: 60, t: T0 - 4000, n: 1 };
    w.run(300);
    return [w.mind(1).eats.버섯?.by, w.T.all().some((o) => o.kind === '버섯' && o.at.gut === w.k(1))];
  };
  same(hear(1), [0, false]);
  same(hear(0), [undefined, true]);
});
const BED = (p, home) => ({ kind: '침대', home, at: { p } });
test('쓰러져 앓는 사람은 업어다 그 사람 집에 눕힌다. 성한 사람이 누워 자면 안 업는다. 못 들면 들 만한 사람을 부르고, 그 사람이 와서 업는다', () => {
  const run = (sick, strong, order) => {
    const w = town(
      [
        { home: 0, at: [0, 0, 0], strong, likes: { 1: 50 } },
        { home: 1, at: { p: [2, 0, 2.5], pose: 'lie', asleep: 1 }, body: { sleepy: 80, tired: 60 }, likes: { 0: 40 } },
        { home: 1, at: [-6, 0, 6], likes: { 0: 40, 1: 75 } },
      ],
      [BED([4, 0, 6], 1), BED([6, 0, 6], 1), BED([-5, 0, -5], 0)],
      { ...TWO, order },
    );
    if (sick) w.own.bodies.do.ail(w.k(1), sick);
    w.run(200);
    return w;
  };
  const abed = (w) => w.T.of(w.k(1)).at.on !== undefined && w.at(1)[2] === 6,
    why = (w, k) => w.acts[k].some((a) => a.why === '걱정');
  const a = run(60, 12),
    b = run(0, 12),
    c = run(60, 7);
  same([abed(a), abed(b), abed(c)], [true, false, true]);
  same([why(a, 0), why(b, 0)], [true, false]);
  ok.ok(by(c, 0).some((s) => s.to === 2 && s.c.s === 'ill' && s.c.p) && why(c, 2), '불러서 2가 온다');
  same(run(60, 7, [2, 1, 0]).at(1), c.at(1));
});
test('떠는 사람을 보면 우리 옷을 걸쳐 준다. 안 떨면 안 준다. 다친 사람은 안아 준다', () => {
  const run = (cold, hurt) => {
    const w = town(
      [
        { home: 0, at: [-3, 0, -2.5], likes: { 1: 60 } },
        { home: 1, at: [0, 0, 0], body: { cold }, likes: { 0: 60 } },
      ],
      [{ kind: '저고리', n: 2, home: 0, at: { p: [-4, 0, -4] } }],
      TWO,
    );
    if (hurt) w.own.bodies.do.hurt(w.k(1), 'arm', 30);
    w.run(120);
    return [w.T.worn(w.k(1)).length, w.log[1].some((v) => v.happened?.some((h) => h.touch && h.to.hand === 'me'))];
  };
  same(run(80), [1, true]);
  same(run(0), [0, false]);
  same(run(0, 1), [0, true]);
});
test('잘 데 없는 낯선 사람에게 묵고 가라고 한다. 남는 자리가 없으면 안 권하고, 집이 있는 사람과 한낮의 겁 많고 무뚝뚝한 사람은 안 따른다', () => {
  const run = (beds, nature, start = 61200) => {
    const w = town(
      [
        { name: '한이', home: 0, age: 40, at: [0, 0, 0], nature: { 말수: 0.9, 인정: 0.9, 겁: 0.1 }, heart: { lonely: 60 } },
        { name: '두리', from: '먼 데', at: [1.4, 0, 0], nature: { 말수: 0.8, 겁: 0.1, 믿음: 0.9, ...nature }, body: { tired: 40 } },
        { home: 0, at: [-3, 0, -3], likes: { 0: 60 } },
      ],
      Array.from({ length: beds }, (_, i) => BED([-5 + i * 1.1, 0, -5], 0)),
      { ...TWO, start },
    );
    w.run(150);
    return w;
  };
  const a = run(3),
    stay = (w) => by(w, 0).some((s) => s.c.want?.do === 'pose' && !s.c.not);
  same([stay(a), stay(run(2))], [true, false]);
  ok.ok(a.mind(1).home !== null && a.mind(1).bed !== null && a.mind(0).who[1].home === 0);
  const c = run(3, { 겁: 1, 믿음: 0, 인정: 0 }, T0);
  same([stay(c), c.mind(1).home], [true, null]);
});
test('잘 데 없는 사람은 저녁에 사람을 찾아가 재워 달라고 하고, 자리가 남는 집이면 거기 눕는다. 한낮이거나 제 집이 있으면 안 묻고, 자리가 없으면 거절당한다', OLD, () => {
  const run = (beds, start = 68400, home = null, body = { tired: 50, sleepy: 60 }) => {
    const w = town(
      [
        /* 말수도 적고 먼저 권할 줄도 모르지만 인정은 있다 */ { name: '한이', home: 0, age: 40, at: [-1, 0, -1], nature: { 말수: 0, 인정: 0.7, 겁: 0.6 } },
        { name: '두리', ...(home === null ? { from: '먼 데' } : { home }), at: { p: [4, 0, 1], dir: [-1, 0, -0.4] }, nature: { 말수: 0, 겁: 0.2 }, body },
        { home: 0, age: 9, at: [-3, 0, -3] },
      ],
      Array.from({ length: beds }, (_, i) => BED([-5 + i * 1.1, 0, -5], 0)),
      { ...TWO, start },
    );
    w.run(420);
    const asked = by(w, 1).some((s) => s.c.want?.do === 'pose' && s.c.want.w === 'i' && !s.c.not),
      p = w.T.at(w.k(1), w.own.time.read.now()).p;
    return [asked, w.mind(1).bed !== null, w.T.pose(w.k(1)) === 'lie', Math.abs(p[2] + 5) < 0.7 && p[0] < -2.2];
  };
  same(run(3), [true, true, true, true]);
  same(run(2).slice(0, 2), [true, false]);
  /* 잘 데 걱정은 어두워질 때가 가깝거나 졸릴 때 난다. 시각이 정하지 않는다 */ same([12, 13, 14.9].map((h) => run(3, h * 3600, null, {})[0]), [false, false, false]);
  same([run(3, 57600, null, {})[0], run(3, 46800)[0]], [true, true]);
  same(run(3, 68400, 1)[0], false);
});
test('우리 집에 자리가 없으면 자리가 남는 줄 아는 집으로 가 보라고 한다. 거기 가서 청받아 눕는다. 그런 집을 모르면 거절만 한다', OLD, () => {
  const run = (beds) => {
    const w = town(
      [
        { name: '한이', home: 0, age: 40, at: [-6.5, 0, 3], nature: { 말수: 0, 인정: 0.8, 겁: 0.6 } },
        { name: '두리', from: '먼 데', at: { p: [-4.6, 0, 3], dir: [-1, 0, 0] }, nature: { 말수: 0, 겁: 0.2 }, body: { tired: 50, sleepy: 60 } },
        { name: '세찬', home: 1, age: 50, at: { p: [6.6, 0, 6.4], dir: [0, 0, -1] }, nature: { 말수: 0, 인정: 0.8, 겁: 0.6 } },
      ],
      [BED([-5, 0, -5], 0), ...Array.from({ length: beds }, (_, i) => BED([6 - i * 1.1, 0, 4.6], 1))],
      { ...TWO, start: 68400 },
    );
    w.run(300);
    const p = w.T.at(w.k(1), w.own.time.read.now()).p;
    return [by(w, 0).some((s) => s.c.want?.do === 'go' && !s.c.not), by(w, 0).some((s) => s.c.want?.do === 'pose' && s.c.not), w.T.pose(w.k(1)) === 'lie' && Math.abs(p[2] - 4.6) < 0.7 && p[0] > 4];
  };
  same(run(2), [true, false, true]);
  same(run(1), [false, true, false]);
});
test('딴 데 있는 더 친한 이보다 눈앞의 사람에게 먼저 잘 데를 묻는다', () => {
  const w = town(
    [
      { name: '한이', home: 0, age: 40, at: [-1.5, 0, 0], nature: { 말수: 0, 인정: 0.7 } },
      { name: '두리', from: '먼 데', at: { p: [0, 0, 0], dir: [-1, 0, 0] }, nature: { 말수: 0, 겁: 0.2 } },
      { name: '세찬', home: 1, age: 50, at: [7, 0, 7], nature: { 말수: 0, 인정: 0.8 } },
    ],
    [],
    { ...TWO, start: 68400 },
  );
  const m = w.mind(1);
  m.who[2] = { f: 0, nm: '세찬' };
  m.rel[2] = { like: 70, sore: 0, no: -1e9, base: 70 };
  m.spot[2] = [[7, 0, 7], 68400];
  w.run(30);
  same(by(w, 1).find((s) => s.c.want?.do === 'pose')?.to, 0);
});
test('모르는 목소리가 나를 부르면 돌아보고, 얼굴을 보고 나서 대답한다. 캄캄해서 누구인지 안 보이면 대답하지 못한다', () => {
  const run = (start) => {
    const w = town(
      [
        { home: 0, at: [0, 0, 6], nature: { 말수: 0 } },
        { name: '두리', from: '먼 데', at: { p: [0, 0, 0], pose: 'sit' }, nature: { 말수: 0.5 } },
      ],
      [{ kind: '벽', at: { p: [0, 0, 3] } }],
      /* 담 너머에서 돌아 나와 이름을 묻는다 */ { ...TWO, start, force: { 0: [[go([3, 0, 4.5]), go([3, 0, 1.5])], { acts: [rest(30)], say: { to: { p: [0, 0, 0], face: 1 }, loud: 0.4, c: { want: { know: { w: 'you', nm: '?' } } } } }] } },
    );
    w.run(30);
    return by(w, 1).some((s) => s.c.nm === '두리' && s.c.w === 'i');
  };
  same([run(T0), run(7200)], [true, false]);
});
test('목소리를 딴 얼굴에 잘못 붙였어도, 그 얼굴이 혼자 말하는 것을 보면 고쳐 안다. 여럿이 붙어 섰으면 그대로 둔다', () => {
  const run = (z) => {
    const ask = (c) => ({ acts: [rest(20)], say: { to: { p: [0, 0, 0], face: 1 }, loud: 0.4, c } }),
      w = town(
        [
          { home: 0, at: { p: [0, 0, 2], dir: [0, 0, -1] } },
          { home: 0, at: { p: [0, 0, 0], dir: [0, 0, 1] } },
          { home: 0, at: { p: [z, 0, 2], dir: [0, 0, -1] } },
        ],
        [],
        { ...TWO, start: T0, force: { 0: [ask({ s: 'hunger', w: 'i' })], 1: [[rest(20)]], 2: [[rest(20)]] } },
      );
    w.mind(1).voices[0] = 2;
    w.run(6);
    return w.mind(1).voices[0];
  };
  same([run(4), run(0.5)], [0, 2]);
});
test('묵기로 한 집의 것을 꺼내 쓰다가 그런 줄 모르는 식구에게 나무람을 들으면, 누구네에 묵는다고 말한다. 그러면 그 사람도 안다. 그냥 가져간 이는 그러지 못한다', () => {
  const run = (guest) => {
    const w = town(
      [
        { name: '한이', home: 0, age: 40, at: [-6, 0, -2] },
        { name: '두리', from: '먼 데', at: [0, 0, 1.2], nature: { 정직: 1 } },
        { name: '세찬', home: 0, age: 40, at: [0, 0, 0] },
      ],
      Array.from({ length: 3 }, (_, i) => BED([-5 + i * 1.1, 0, -5], 0)),
      { ...TWO, start: T0, force: { 2: [{ acts: [rest(3)], say: { to: { p: [0, 0, 1.2], face: 1 }, loud: 0.3, c: { feel: -1, of: { do: 'join', how: 'grip', w: 'you', x: '통', n: 1, own: 'i', took: 1 } } } }] } },
    );
    const m = w.mind(1);
    Object.assign(m.who, { 0: { f: 0, nm: '한이', ...(guest ? { home: 1000 } : {}) } });
    if (guest) {
      Object.assign(m, { home: 1000, bed: 2 });
      m.homes[1000] = { p: [-2.8, 0, -5], r: 2.7, from: 0, to: -1 };
      m.deeds.took.통 = { n: 1, t: T0 - 5 };
    } else m.deeds.did.push({ x: '통', n: 1, t: T0 - 5 });
    w.run(25);
    return [by(w, 1).some((s) => s.c.own !== undefined && s.c.w === 'i'), by(w, 1).some((s) => s.c.not && s.c.how === 'grip'), w.mind(2).who[1].home ?? null];
  };
  same(run(1), [true, false, 0]);
  same(run(0), [false, false, null]);
});
test('아이는 곁의 아이를 쫓아가 손을 대고, 잡힌 아이가 되쫓는다. 어른은 안 그런다', () => {
  const run = (age) => {
    const w = town([
      { age, home: 0, at: [0, 0, 0], tall: 1.3, heart: { bored: 60 }, likes: { 1: 50 } },
      { age, home: 1, at: [2, 0, 1], tall: 1.3, heart: { bored: 60 }, likes: { 0: 50 } },
    ]);
    w.run(200);
    return [0, 1].map((k) => w.log[k].flatMap((v) => v.happened ?? []).filter((h) => h.touch && h.to.hand === 'me').length);
  };
  const a = run(9);
  ok.ok(a[0] > 0 && a[1] > 0, JSON.stringify(a));
  same(run(30), [0, 0]);
});
test('서운함이 성미를 넘으면 치고, 인정 있는 사람은 나중에 제가 잘못했다고 한다. 겁이 많으면 안 친다', () => {
  const run = (nature) => {
    const w = town(
      [
        { home: 0, at: [0, 0, 0], nature: { 성미: 0.8, 겁: 0.1, 인정: 0.8, ...nature }, likes: { 1: -20 } },
        { home: 1, at: [1.5, 0, 0], nature: { 성미: 0, 겁: 0.9 }, likes: { 0: 10 } },
      ],
      [],
      TWO,
    );
    w.mind(0).rel[1].sore = 70;
    w.run(400);
    return [w.log[1].some((v) => v.felt?.some((f) => f.what === 'hit')), by(w, 0).some((s) => s.c.feel <= -1 && s.c.of.do === 'force' && s.c.of.w === 'i')];
  };
  same(run({}), [true, true]);
  same(run({ 인정: 0.1 }), [true, false]);
  same(run({ 성미: 0, 겁: 1 }), [false, false]);
});
test('외로우면 좋아하는 사람을 찾아가 곁에 머물며 말한다. 외롭지 않으면 안 간다', () => {
  const run = (lonely) => {
    const w = town(
      [
        { home: 0, at: [-4, 0, -2], heart: { lonely }, nature: { 말수: 0.6 }, likes: { 1: 80 } },
        { home: 1, at: [5, 0, 4.5], likes: { 0: 60 } },
      ],
      [],
      TWO,
    );
    w.run(400);
    return w;
  };
  const a = run(80),
    b = run(5);
  same([a.acts[0].some((x) => x.why === '외로움'), b.acts[0].some((x) => x.why === '외로움')], [true, false]);
  ok.ok(a.said.length > 2 && a.mind(0).heart.lonely < 70);
});
test('소문은 두 다리를 건너면 두 다리로 남는다. 번호를 모두 새로 매겨도 말과 마음이 똑같다', () => {
  const run = (salt) => {
    const w = town(
      [
        { home: 0, at: [0, 0, 0], likes: { 1: 60 }, nature: { 말수: 1 }, heart: { lonely: 60 } },
        { home: 1, at: [1.2, 0, 0], likes: { 0: 60, 2: 60 }, nature: { 말수: 1 }, heart: { lonely: 60 } },
        { home: 1, at: [2.4, 0, 0], likes: { 1: 60, 0: -70 }, nature: { 말수: 1 }, heart: { lonely: 60 } },
        { home: 1, at: [-7, 0, 7] },
      ],
      [bread()],
      { ...TWO, salt },
    );
    w.mind(0).ev.push({ id: 900, f: { do: 'join', how: 'grip', w: 3, x: '빵', n: 3, p: [-4, 0, -4], t: T0 - 40000, own: 'h0', took: 1 }, t: T0 - 40000, sal: 60, d: [['h0', '재산', -18]], told: {}, hop: 0 });
    w.run(150);
    return w;
  };
  const a = run(0),
    b = run(5);
  const e = a.mind(1).ev.find((o) => o.f.w === 3 && o.f.x === '빵');
  same([e.src, e.hop], [0, 0]);
  /* 1이 그 이야기를 2에게 옮긴다 */ const v = town(
    [
      { home: 0, at: [-7, 0, -7] },
      { home: 1, at: [0, 0, 0], likes: { 2: 60 }, nature: { 말수: 1 }, heart: { lonely: 60 } },
      { home: 2, at: [1.2, 0, 0], likes: { 1: 60 } },
      { home: 0, at: [7, 0, -7] },
    ],
    [],
    {
      homes: [
        [-4, -4],
        [5, 5],
        [6, -6],
      ],
    },
  );
  v.mind(1).ev.push({ ...e, told: { 0: 1 } });
  v.run(150);
  same(
    v.mind(2).ev.map((o) => [o.f.w, o.src, o.hop]),
    [[3, 1, 1]],
  );
  same([a.said, a.mind(0), a.mind(1), a.mind(2)], [b.said, b.mind(0), b.mind(1), b.mind(2)]);
});
const once = (n, f) => {
  const done = {};
  return (m, v) => {
    if (m.me in n && !done[m.me]) f(m, v, (done[m.me] = 1));
  };
};
test('검토 18: 옮겨 놓는다고 임자가 바뀌지 않는다. 집어 온 도끼와 빌린 도끼는 제집에 놓아도 그 사람 것이고, 받은 도끼는 제 것이 된다', () => {
  const run = (how) => {
    const take = [[grip([-4, 0, -4], '도끼'), go([-3.4, 0, -2], [4, 0, 4]), lay(0, { p: [4.6, 0, 4.6] }), rest(60)]],
      w = town(
        [
          { home: 0, at: [-4, 0, -3], likes: { 1: 60 } },
          { home: 1, at: [-3.2, 0, -3.4], likes: { 0: 60 } },
        ],
        [{ kind: '도끼', home: 0, at: { p: [-4, 0, -4] }, marks: { chip: 1 } }],
        {
          ...TWO,
          more: AXE,
          force: how === '받음' ? { 0: [[grip([-4, 0, -4], '도끼'), give(0, 1, [-3.2, 0, -3.4])]] } : { 0: [[rest(200)]], 1: take },
          watch: once(how === '빌림' ? { 0: 1, 1: 1 } : {}, (m, v) => {
            if (m.me === 1) m.may.push({ x: '도끼', n: 1, w: 0, t: v.t });
            else {
              m.let[1] = { x: '도끼', t: v.t };
              m.goods.lent.push({ to: 1, x: '도끼', n: 1, t: v.t });
            }
          }),
        },
      );
    w.run(210);
    return w;
  };
  const axe = (w) => w.T.all().find((o) => o.kind === '도끼'),
    tags = (w) => [0, 1].map((k) => w.mind(k).tags.length),
    claims = (w) => by(w, 1).some((s) => s.c.feel <= -1 && s.c.of.w === 'you'),
    a = run('집음'),
    b = run('빌림'),
    c = run('받음');
  same(
    [tags(a), tags(b), tags(c)],
    [
      [1, 0],
      [1, 0],
      [0, 1],
    ],
  );
  same([a.mind(1).laid[0].own, b.mind(1).laid[0].own], [{ h: 0 }, { h: 0 }]);
  /* 도로 갖다 놓아도 가져갔던 사람이 제 것이라고 하지 않는다 */ const o = axe(a);
  a.own.things.do.move(o.k, 1, o.at, { p: [-4, 0, -4], q: [0, 0, 0, 1] }, 90001, () => false);
  a.run(4 * 3600);
  same([claims(a), a.acts[1].some((x) => x.why === '되찾기'), axe(a).at.p[0]], [false, false, -4]);
  /* 빌린 것은 하나뿐이어도 바로 그것을 돌려준다 */ for (const q of b.mind(1).goods.owe) q.t -= 80000;
  b.run(3600);
  same([axe(b).at.p[0] < 0, b.mind(1).goods.owe, b.mind(0).goods.lent, b.said.some((s) => s.c.feel <= -1)], [true, [], [], false]);
  /* 받은 것은 제집에 두고 쓴다 */ c.run(3600);
  same([axe(c).at.p[0] > 0, c.said.some((s) => s.c.feel <= -1)], [true, false]);
});
test('검토 18: 물었는데 말이 없더라는 것도 겪은 일이다. 다시 묻기까지가 점점 길어진다. 대답이 오면 그 마음이 풀린다', () => {
  const run = (like) => {
    const w = town(
      [
        { home: 0, at: [-4, 0, -2.5], likes: { 1: like }, nature: { 인정: 0.1 } },
        { home: 1, at: [0, 0, 0], body: { hunger: 85 }, nature: { 정직: 1 }, likes: { 0: 40 } },
      ],
      [bread(20)],
      TWO,
    );
    w.run(4 * 3600);
    return [
      by(w, 1)
        .filter((s) => wants(s))
        .map((s) => s.t - T0),
      w.mind(1).rel[0],
      by(w, 0).filter((s) => s.c.want?.do).length,
    ];
  };
  const [T, r, said] = run(-60),
    first = T.filter((t, i) => !i || t - T[i - 1] > 60),
    gaps = first.slice(1).map((t, i) => t - first[i]);
  same([said, r.mute.n], [0, first.length]);
  ok.ok(first.length > 1 && T.length <= 8 && gaps[0] > 1200, JSON.stringify(T));
  ok.ok(
    gaps.every((g, i) => !i || g > gaps[i - 1]),
    JSON.stringify(gaps),
  );
  ok.ok(r.like < 35, '말이 없던 사람에게 서운하다');
  const [U, q, yes] = run(60);
  ok.ok(U.length && yes && !q.mute);
});
test('검토 18: 자는 사람에게는 건네지 못한다. 곁에 두고 가고, 깬 뒤에 갖다 놨다고 말한다. 깨어 있으면 손에 건넨다', () => {
  const run = (asleep) => {
    const w = town(
      [
        { home: 0, at: [-4, 0, -2.5], likes: { 1: 60 }, nature: { 정직: 1 }, heart: { lonely: 0, bored: 0 } },
        { home: 1, at: asleep ? { p: [5, 0, 5], pose: 'lie', asleep: 1 } : [5, 0, 5], body: { sleepy: asleep ? 90 : 5 }, likes: { 0: 60 }, heart: { lonely: 0 } },
      ],
      [bread(8)],
      {
        ...TWO,
        watch: once({ 0: 1, 1: 1 }, (m, v) => m.goods[m.me ? 'lent' : 'owe'].push({ to: 1 - m.me, x: '빵', n: 1, t: v.t - 100000 })),
      },
    );
    w.run(1800);
    return w;
  };
  const near = (w) => loaves(w).some((o) => o.at.p && Math.abs(o.at.p[0] - 5) < 1.2 && Math.abs(o.at.p[2] - 5) < 1.2),
    went = (w) => w.acts[0].filter((x) => x.why === '빚').length,
    a = run(1),
    b = run(0);
  same([near(a), a.hands(0), a.mind(0).goods.owe, a.mind(1).goods.lent.length], [true, [], [], 1]);
  ok.ok(went(a) <= 4 && went(b) <= 4, `${went(a)} ${went(b)}`);
  same([b.mind(0).goods.owe, b.mind(1).goods.lent, by(b, 0).some((s) => s.c.how === 'lay' && s.c.p)], [[], [], false]);
  /* 깨면 말해 준다. 그제야 돌아온 줄 안다 */ for (let h = 0; h < 8 && a.own.bodies.read.of(a.k(1)).asleep; h++) a.run(3600);
  a.run(1800);
  ok.ok(by(a, 0).some((s) => s.to === 1 && s.c.how === 'lay' && s.c.to === 'you' && s.c.p));
  same(a.mind(1).goods.lent, []);
});
test('검토 18: 잔 동안은 외로움도 심심함도 안 쌓인다. 깨어 있으면 쌓인다', () => {
  const run = (asleep) => {
    const w = town([{ age: 9, at: asleep ? { p: [0, 0, 0], pose: 'lie', asleep: 1 } : [0, 0, 0], body: { sleepy: asleep ? 85 : 0 }, heart: { lonely: 0, bored: 0 } }]),
      sleeps = () => w.own.bodies.read.of(w.k(0)).asleep;
    let n = 0;
    while (n < 300 && (!asleep || sleeps())) {
      w.run(60);
      n++;
    }
    w.run(5);
    return [n, w.mind(0).heart];
  };
  const [n, a] = run(1),
    [, b] = run(0);
  ok.ok(n > 120 && a.lonely < 1 && a.bored < 1, JSON.stringify([n, a]));
  ok.ok(b.lonely > 10 && b.bored > 10, JSON.stringify(b));
});
test('검토 18: 써도 된다는 말은 말한 사람의 것에만 통한다. 사는 집을 모르는 남의 것까지 허락한 것이 아니다', OLD, () => {
  const run = (owner) => {
    const w = town(
      [
        { home: 0, at: [0.5, 0, 0], body: { hunger: 50 } },
        { from: '먼 데', at: [3, 0, 0] },
        { from: '먼 데', at: [-3, 0, 0] },
      ],
      [{ kind: '빵', n: 4, at: { p: [1, 0, 0] } }],
      {
        homes: [[-6, -6]],
        force: { 0: [[rest(3), grip([1, 0, 0], '빵', 2), rest(50)]], 1: [[rest(60)]], 2: [[rest(60)]] },
        watch: once({ 0: 1 }, (m, v) => {
          m.may = [{ x: '빵', n: 2, w: 1, t: v.t }];
          m.laid = [{ like: '빵', p: [1, 0, 0], w: owner, own: { w: owner }, t: v.t }];
        }),
      },
    );
    w.run(58);
    const m = w.mind(0);
    return [m.goods.owe.map((o) => o.to), m.deeds.did.map((o) => o.own)];
  };
  same(
    [run(1), run(2)],
    [
      [[1], []],
      [[], [2]],
    ],
  );
});
test('배고픈 이에게 갈 길이 없으면 먹을 것을 집지도 않고, 그 일은 한동안 접는다. 길이 있으면 가져다준다', OLD, () => {
  const run = (shut) => {
    const Q = [0, Math.SQRT1_2, 0, Math.SQRT1_2],
      walls = [{ p: [5, 0, 3.2] }, { p: [5, 0, 6.8] }, { p: [3.2, 0, 5], q: Q }, { p: [6.8, 0, 5], q: Q }].map((at) => ({ kind: '벽', at })),
      w = town(
        [
          { home: 0, at: [-4, 0, -2.6], nature: { 인정: 0.9 }, likes: { 1: 70 } },
          { home: 1, at: [5, 0, 5], body: { hunger: 90 }, likes: { 0: 60 } },
        ],
        [bread(8), ...(shut ? walls : [])],
        {
          ...TWO,
          watch: once({ 0: 1 }, (m, v) => {
            m.said[1] = { s: 'hunger', t: v.t };
            m.spot[1] = [[5, 0, 5], v.t];
            /* 벽이 있는 줄 안다. 모르면 가 보고 막힌다 */ m.on = m.on.map(() => 1);
          }),
        },
      );
    w.run(500);
    const took = w.log[0].flatMap((v) => v.did ?? []).filter((d) => d.how === 'grip' && d.got.length).length;
    return [took, w.acts[0].filter((x) => x.why === '걱정').length, ate(w, 1) > 0];
  };
  const a = run(1),
    b = run(0);
  ok.ok(a[0] === 0 && a[1] === 0 && !a[2], JSON.stringify(a));
  ok.ok(b[0] >= 1 && b[1] <= 5 && b[2], JSON.stringify(b));
});
test('검토 18: 써도 된다는 말만으로는 빌려준 것이 아니다. 가져가는 것을 보거나 가져갔다고 들어야 빚이 된다', () => {
  const run = (how) => {
    let gone = 0;
    const w = town(
      [
        { home: 0, at: [-4, 0, -2.5], likes: { 1: 60 }, body: { thirst: 0 } },
        { home: 1, at: [0, 0, 0], body: { hunger: 72 }, likes: { 0: 40 } },
      ],
      [bread(20)],
      TWO,
    );
    for (let i = 0; i < 40; i++) {
      w.run(1);
      if (how === '없어짐' && !gone && w.mind(0).let[1]) {
        gone = 1;
        const o = loaves(w)[0];
        w.own.things.do.lose(o.k, 20);
      }
    }
    const said = by(w, 0).some((s) => s.c.want?.w === 'you' && !s.c.not);
    w.run(400);
    return [said, w.mind(0).goods.lent.length, w.mind(1).goods.owe.length];
  };
  same(
    [run('가져감'), run('없어짐')],
    [
      [true, 1, 1],
      [true, 0, 0],
    ],
  );
});
test('검토 18: 누구에게 묻고 누구를 나무랄지를 얼굴 번호가 정하지 않는다', () => {
  const run = (flip) => {
    const two = [
        { name: '형', home: 1, at: [5.5, 0, 6.5], likes: { 0: 10 } },
        { name: '아우', home: 1, at: [6.8, 0, 6.8], likes: { 0: 10 } },
      ],
      w = town([{ name: '주인', home: 0, at: [2, 0, 3.5], likes: { 1: 10, 2: 10 } }, ...(flip ? two.reverse() : two)], [{ kind: '도끼', home: 0, at: { p: [-4, 0, -4] }, marks: { chip: 1 } }], { ...TWO, more: AXE }),
      o = w.T.all().find((x) => x.kind === '도끼');
    w.own.things.do.move(o.k, 1, o.at, { p: [4.2, 0, 4.2], q: [0, 0, 0, 1] }, o.k + 1, () => false);
    w.run(120);
    const who = (f) => w.land.known.faces[f].name;
    return [
      by(w, 0)
        .filter((s) => s.c.want?.know?.x === '도끼')
        .map((s) => who(s.to)),
      [1, 2].map((f) => [who(f), Math.round(w.mind(0).rel[f].like)]).sort(),
    ];
  };
  const a = run(0);
  ok.ok(a[0].length > 0);
  same(run(1), a);
});
test('검토 18: 인사와 안부는 못 본 동안과 모르는 만큼에서 나온다. 방금 본 사람에게는 묻지 않고, 며칠 만에 보면 반긴다. 시각은 상관없다', () => {
  const run = (ago, start) => {
    const w = town(
      [
        { home: 0, at: [0, 0, 0], nature: { 말수: 0.9 }, heart: { lonely: 60 }, likes: { 1: 50 } },
        { home: 1, at: [1.5, 0, 0], likes: { 0: 50 } },
      ],
      [bread(20), bread(20, [5, 0, 5], 1)],
      {
        ...TWO,
        start,
        watch: once({ 0: 1, 1: 1 }, (m, v) => {
          m.talk.met[1 - m.me] = v.t - ago;
          m.said[1 - m.me] = { s: 'well', t: v.t - ago };
        }),
      },
    );
    w.run(60);
    return [w.said.some((s) => s.c.feel === 0.5 && s.c.of.w === 'you'), w.said.some((s) => s.c.want?.know?.s === '?')];
  };
  for (const start of [25200, 50400])
    same(
      [run(3600, start), run(3 * 86400, start)],
      [
        [false, false],
        [true, true],
      ],
    );
});
test('검토 18: 업힌 사람이 깨면 내려선다. 앓는 사람은 업힌 채로 있는다. 붙든 손이 더 세면 못 빠져나온다', () => {
  const run = (sick) => {
    const w = town(
      [
        { home: 0, at: [0, 0, 0], likes: { 1: 60 } },
        { home: 0, at: { p: [0.6, 0, 0], pose: 'lie' }, body: { sick }, likes: { 0: 60 } },
      ],
      [],
      { ...TWO, force: { 0: [[rest(3), carry({ p: [0.6, 0, 0], face: 1 }), rest(200)]], 1: [[rest(8)]] } },
    );
    w.run(60);
    return [w.log[1].some((v) => v.self?.borne), w.T.of(w.k(1)).at.back === undefined, w.T.pose(w.k(1)) !== 'lie'];
  };
  same(
    [run(0), run(70)],
    [
      [true, true, true],
      [true, false, false],
    ],
  );
  const held = (strong) => {
    const w = world([man(1, [0, 0, 0], { strong: 12 }), man(2, [0.6, 0, 0], { strong, tall: 1.2, kg: 24, at: { pose: 'lie' } })], [], { 1: [[rest(1), grip([0.6, 0, 0], '사람'), rest(300)]], 2: [[rest(6), { act: { do: 'part', how: 'drop', what: { self: 1 }, dir: [1, 0] } }, rest(300)]] });
    w.run(5);
    const up = !!w.T.of(w.k(2)).at.hand;
    w.run(8);
    return [up, !w.T.of(w.k(2)).at.hand];
  };
  same(
    [held(4), held(11)],
    [
      [true, false],
      [true, true],
    ],
  );
});
test('남의 잠자리에는 허락 없이 눕기 꺼려진다. 손님은 남는 자리로 청받으면 거기 눕고, 자리가 없으면 바닥에 눕는다. 임자들은 저마다 제 자리에 눕는다', OLD, () => {
  const run = (beds) => {
    const w = town(
      [
        { name: '한이', home: 0, age: 40, at: [-0.5, 0, -1], nature: { 말수: 0.9, 인정: 0.9, 겁: 0.1 }, heart: { lonely: 60 }, body: { sleepy: 30, tired: 40 } },
        { name: '세이', home: 0, age: 38, at: [0.5, 0, -1.5], nature: { 말수: 0 }, body: { sleepy: 30, tired: 40 } },
        { name: '두리', from: '먼 데', age: 15, at: [-1.5, 0, -1.5], nature: { 말수: 0.6, 겁: 0.1, 믿음: 0.9, 정직: 0.8 }, body: { sleepy: 60, tired: 70 } },
      ],
      Array.from({ length: beds }, (_, i) => BED([-5.6 + i * 1.8, 0, -5], 0)),
      {
        ...TWO,
        start: 68400,
        watch: once({ 0: 1, 1: 1 }, (m) => {
          m.bed = m.me;
          m.kit[1 - m.me] = 1 - m.me;
          m.on = m.on.map(() => 1);
        }),
      },
    );
    w.run(3600);
    return [0, 1, 2].map((k) => (w.T.of(w.k(k)).at.on === undefined ? '바닥' : Math.round((w.at(k)[0] + 5.6) / 1.8)));
  };
  same(
    [run(3), run(2)],
    [
      [0, 1, 2],
      [0, 1, '바닥'],
    ],
  );
});
test('임자를 모르는 침대도 둘레에 살림이 있으면 누가 사는 데라 바닥에 눕고, 빈 데 홀로 놓인 침대면 거기 눕는다', OLD, () => {
  const run = (goods) => {
    const w = town(
      [{ from: '먼 데', at: [0, 0, 1], body: { sleepy: 85, tired: 60 } }],
      [
        { kind: '침대', at: { p: [-2, 0, -2] } },
        ...(goods
          ? [
              { kind: '함', at: { p: [-3.2, 0, -2.6] } },
              { kind: '통', at: { p: [-0.9, 0, -2.6] } },
              { kind: '잔', at: { p: [-3.2, 0, -1.6] } },
            ]
          : []),
      ],
      { ...TWO, start: 66600 },
    );
    w.run(600);
    return [w.T.pose(w.k(0)), w.T.of(w.k(0)).at.on === undefined ? '바닥' : '침대'];
  };
  same(
    [run(0), run(1)],
    [
      ['lie', '침대'],
      ['lie', '바닥'],
    ],
  );
});
test('누가 어디서 자는지는 함께 사는 사람만 처음부터 안다', () => {
  const w = town(
    [
      { home: 0, at: { bed: 0 } },
      { home: 0, at: { bed: 1 } },
      { home: 1, at: { bed: 2 } },
    ],
    [BED([-5.6, 0, -5], 0), BED([-3.8, 0, -5], 0), BED([5, 0, 5], 1)],
    TWO,
  );
  same([w.mind(0).kit, w.mind(1).kit, w.mind(2).kit], [{ 1: 1 }, { 0: 0 }, {}]);
});
test('사람 차례를 뒤섞어도, 저장해 이어도 말과 물건이 똑같다', () => {
  const run = (order) => {
    const w = theft(0.1, order);
    w.run(300);
    return [w.said.map((s) => JSON.stringify(s)).sort(), JSON.stringify(w.mind(0)), JSON.stringify(w.mind(1))];
  };
  same(run([0, 1]), run([1, 0]));
  for (const at of [2, 5, 9, 30]) {
    const a = theft(0.1);
    a.run(at);
    const b = town([{ home: 0 }, { home: 1 }], [bread()], { ...TWO, saved: a.save() });
    a.run(300);
    b.run(300);
    same(b.save(), a.save());
  }
});
