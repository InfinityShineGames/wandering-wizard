// 까닭을 뒤집은 짝: 같은 장면에서 까닭 하나만 바꾸면 하는 일이 달라져야 한다. 달라지지 않으면 판단이 아니라 박아 둔 것이다
import test from 'node:test';
import ok from 'node:assert/strict';
await import('./lawland.js');
const { stage, at, run, J, D } = await import('./lawkit.js');
const M = await import('../sky/mind.js');
const x = J.big.x,
  grip = { a: '잇기', how: '쥠', x, n: 1, from: 's:널터' },
  wait = (n) => ({ a: '쉬기', n }),
  asks = (W, w) => W.log.filter((e) => e.a === '말' && e.w === w && e.c?.want?.know?.to === '?').length;
// 둘이 들보를 맞들고 저마다 dx 쪽으로 가려 한다. 나이와 몸이 힘을 정한다
const pull = (ids, to, age, like = [50, 50], n = 6) => {
  const W = stage(10, ids),
    Q = ids.map((id, i) => at(W, id, -9.6 + 2 * i, -5));
  W.put('s:널터', x, [{ n: 1, made: [], day: W.t, P: [[-8.6, 0.08, -5.6, 1, 0]] }]);
  Q.forEach((q, i) => {
    q.at = 's:널터';
    q.age = age[i];
    q.mem.rel[ids[1 - i]].like = like[i];
    q.mem.rel[ids[1 - i]].sore = like[i] < 0 ? 60 : 0;
    q.t = { ...q.t, 인정: like[i] < 0 ? 0 : 0.6 };
    W.set(q, { why: '심심', v: 12, s: [wait(1), grip, wait(6 - i), { a: '이동', xz: to[i], r: 1 }, wait(40)] });
  });
  run(W, 30, () => Q.every((q) => q.path));
  ok.ok(Q[0].grip?.up && Q[1].grip === Q[0].grip, '둘이 함께 들고 있다');
  const L = Q[0].grip,
    c = () => (L.a[0] + L.b[0]) / 2,
    c0 = c();
  run(W, n);
  return { W, Q, dx: c() - c0, L };
};
const W1 = [-19, -5],
  E1 = [1, -5];
test('함께 든 것은 힘을 더한 쪽으로 간다. 센 사람을 바꾸면 가는 쪽이 바뀌고, 번호를 바꿔도 그대로다', () => {
  const strong = (a) => M.strong({ ...stage(10, [1]).p[1], age: a });
  ok.ok(strong(30) > strong(72) * 1.15, `${strong(30)} ${strong(72)}`);
  for (const ids of [
    [1, 2],
    [2, 1],
  ]) {
    const A = pull(ids, [W1, E1], [30, 72], undefined, 3),
      B = pull(ids, [W1, E1], [72, 30], undefined, 3);
    ok.ok(A.dx < -0.25, `${ids} 서쪽이 센데 ${A.dx}`);
    ok.ok(B.dx > 0.25, `${ids} 동쪽이 센데 ${B.dx}`);
  }
});
test('약한 둘이 뜻을 모으면 센 하나를 끌고 간다. 가장 센 사람의 길로 가는 것이 아니다', () => {
  const W = stage(10, [1, 2, 3]),
    age = [30, 68, 67],
    to = [W1, E1, E1],
    Q = [1, 2, 3].map((id, i) => at(W, id, -9.8 + 1.2 * i, -5));
  W.put('s:널터', x, [{ n: 1, made: [], day: W.t, P: [[-8.6, 0.08, -5.6, 1, 0]] }]);
  Q.forEach((q, i) => {
    q.at = 's:널터';
    q.age = age[i];
    W.set(q, { why: '심심', v: 40, s: [wait(1), grip, wait(6 - i), { a: '이동', xz: to[i], r: 1 }, wait(40)] });
  });
  ok.ok(M.strong(Q[0]) > M.strong(Q[1]) && M.strong(Q[1]) + M.strong(Q[2]) > M.strong(Q[0]) * 1.1, `${Q.map(M.strong)}`);
  run(W, 30, () => Q.every((q) => q.path));
  const L = Q[0].grip,
    c0 = (L.a[0] + L.b[0]) / 2;
  run(W, 4);
  ok.ok((L.a[0] + L.b[0]) / 2 > c0 + 0.1, `${c0} ${(L.a[0] + L.b[0]) / 2}`);
});
test('둘이 업은 사람: 하나가 그만두면 남은 사람이 마저 업거나 함께 내려놓는다. 빈 몸으로 업은 줄 알고 걷지 않는다', () => {
  for (const age of [30, 12]) {
    const W = stage(10, [1, 2, 3]),
      a = at(W, 1, -9, -5),
      b = at(W, 2, -8.6, -5.6),
      d = at(W, 3, -8.4, -5);
    b.age = age;
    Object.assign(d, { down: true, sick: 80, pose: '눕기' });
    const up = { a: '잇기', how: '얹음', x: 'p3', n: 1 },
      hold = { a: '쉬기', n: 60, x: 'p3' };
    W.set(a, { why: '걱정', s: [up, hold] });
    W.set(b, { why: '걱정', s: [up, { ...hold, n: 8 }, { a: '이동', xz: [-2, -9], r: 1 }, hold] });
    run(W, 5);
    W.set(a, { why: '쉼', s: [wait(60)] });
    for (let i = 0; i < 15; i++) {
      run(W, 1);
      const far = Math.hypot(b.x - d.x, b.z - d.z);
      ok.ok(!b.bear || (d.carried === 2 && far < 0.1), `나이 ${age} ${i}분: 업은 줄 아는데 ${far}`);
      ok.ok(!d.carried || W.p[d.carried].bear === 3, `${d.carried}`);
    }
  }
});
test('둘이 업은 사람을 하나가 내려놓아도, 혼자 들 수 있는 사람은 그대로 업고 간다. 따르기로 한 사람은 끝까지 손을 떼지 않는다', () => {
  const scene = (like) => {
    const W = stage(10, [1, 2, 3]),
      a = at(W, 1, -9, -5),
      b = at(W, 2, -8.6, -5.6),
      d = at(W, 3, -8.4, -5);
    a.age = b.age = 30;
    Object.assign(d, { down: true, sick: 80, pose: '눕기' });
    b.mem.rel[1].like = like;
    b.t = { ...b.t, 인정: like > 0 ? 0.6 : 0 };
    const up = { a: '잇기', how: '얹음', x: 'p3', n: 1 },
      hold = { a: '쉬기', n: 60, x: 'p3' };
    W.set(a, { why: '걱정', v: 99, s: [up, { ...hold, n: 3 }, { a: '이동', xz: [-19, -5], r: 1 }, hold] });
    W.set(b, { why: '걱정', v: 12, s: [up, { ...hold, n: 3 }, { a: '이동', xz: [1, -5], r: 1 }, hold] });
    /* 놓은 뒤에 걱정이 되어 다시 붙드는 것은 그 사람의 새 판단이다. 놓는 때까지만 본다 */     for (let i = 0; i < 22 && (!i || b.bear || i < 6); i++) {
      run(W, 1);
    }
    run(W, b.bear ? 0 : 2);
    return { a, b, d };
  };
  const kind = scene(90),
    cold = scene(-80);
  ok.equal(kind.a.bear, 3);
  ok.equal(kind.b.bear, 3, '따르는 사람은 계속 업고 있다');
  ok.equal(cold.b.bear, 0);
  ok.equal(cold.a.bear, 3, '남은 사람은 혼자 업는다');
  ok.ok(Math.hypot(cold.a.x - cold.d.x, cold.a.z - cold.d.z) < 0.1);
});
test('깔린 것을 치울 때 보고만 있는 사람의 힘은 보태지지 않는다', () => {
  const same = (help) => {
    const W = stage(10, [1, 2, 3]),
      a = at(W, 1, -9, -5),
      b = at(W, 2, -8, -5.5),
      s = { a: '잇기', how: '얹음', x: 'p3', n: 1 };
    a.plan = [s];
    b.plan = [help ? { ...s } : wait(9)];
    return W.sameDeed(b, s);
  };
  ok.equal(same(1), true);
  ok.equal(same(0), false);
});
test('뜻이 같으면 함께 가고 묻지 않는다. 뜻이 다르면 묻고, 좋아하면 따라가고 싫으면 놓는다', () => {
  const same = pull([1, 2], [E1, E1], [30, 30]);
  ok.ok(same.dx > 1.5, `${same.dx}`);
  ok.equal(asks(same.W, 1) + asks(same.W, 2), 0);
  const kind = pull([1, 2], [W1, E1], [30, 72], [50, 90], 12),
    cold = pull([1, 2], [W1, E1], [30, 72], [50, -80], 12);
  ok.equal(asks(kind.W, 2), 1, '끌리는 사람은 어디로 가는지 한 번 묻는다');
  ok.ok(kind.Q[1].grip && kind.Q[1].whom === 1, '좋아하는 사람이면 제 갈 데를 두고 따라간다');
  ok.ok(!cold.Q[1].grip, '싫은 사람이면 손을 놓는다');
});
test('비스듬히 갈리면 누구의 길도 아닌 사이로, 남은 힘만큼 천천히 간다', () => {
  const N1 = [-9, -17],
    { W, Q } = pull([1, 2], [W1, N1], [30, 30], undefined, 0),
    p = [Q[0].x + Q[1].x, Q[0].z + Q[1].z].map((v) => v / 2);
  run(W, 3);
  const d = [(Q[0].x + Q[1].x) / 2 - p[0], (Q[0].z + Q[1].z) / 2 - p[1]];
  ok.ok(d[0] < -0.4 && d[1] < -0.4, `${d}`);
  const both = pull([1, 2], [W1, W1], [30, 30], undefined, 3);
  ok.ok(Math.hypot(...d) < Math.abs(both.dx) * 0.9, `${Math.hypot(...d)} ${both.dx}`);
});
test('셋이 들어도, 어느 쪽 끝을 쥐어도 들보의 길이는 그대로다', async () => {
  const { KIND } = await import('../sky/stuff.js'),
    half = KIND(x).half;
  for (const who of [
    [1, 2],
    [1, 2, 3],
    [3, 2, 1],
  ]) {
    const W = stage(10, who),
      Q = who.map((id, i) => at(W, id, -10 + 1.2 * i, -5));
    W.put('s:널터', x, [{ n: 1, made: [], day: W.t, P: [[-8.6, 0.08, -5.6, 1, 0]] }]);
    Q.forEach((q, i) => {
      q.at = 's:널터';
      W.set(q, { why: '심심', v: 12, s: [wait(1), grip, wait(6 - i), { a: '이동', xz: E1, r: 1 }, wait(40)] });
    });
    run(W, 25, () => Q.every((q) => q.grip?.moved && q.grip === Q[0].grip));
    const L = Q[0].grip;
    ok.equal(Object.keys(L?.by ?? {}).length, who.length, `${who}: 정말로 다 함께 들고 있다`);
    for (let i = 0; i < 5 && L; i++) {
      run(W, 1);
      ok.ok(Math.abs(Math.hypot(L.a[0] - L.b[0], L.a[2] - L.b[2]) - 2 * half) < 0.02, `${who} ${JSON.stringify([L.a, L.b])}`);
    }
  }
});
test('다 와서 한 뼘 남아도 멈춰 서 있지 않는다', () => {
  for (let k = 0; k < 24; k++) {
    const { W, Q } = pull([1, 2], [[-13 - k * 0.07, -5], [-13 - k * 0.07, -5]], [30, 30], undefined, 0);
    ok.ok(run(W, 25, () => !Q[0].path && !Q[1].path) < 25, `${k} ${JSON.stringify(Q.map((q) => [q.x, q.path]))}`);
  }
});
test('한 뼘 넘는 데서 외친 말도 닿고, 안 들릴 데면 나가지 않는다', () => {
  const say = (d) => {
    const W = stage(10, [1, 2]),
      a = at(W, 1, -9.6, -5),
      b = at(W, 2, -9.6 + d, -5);
    W.say(a, { to: 2, c: { x, at: 's:널터', n: 1 } });
    run(W, 4);
    return W.log.filter((e) => e.a === '말' && e.w === 1).map((e) => e.loud);
  };
  const near = say(2),
    far = say(9);
  ok.equal(near.length, 1);
  ok.equal(far.length, 1);
  ok.ok(far[0] > near[0], `${far} ${near}`);
});
// 한 사람이 이어 묶은 것을 세우고 있고, 다른 사람은 그것이 버티지 못함을 겪어 안다
const watch = (o = {}) => {
  const W = stage(10, [1, 2]),
    z = 0,
    a = at(W, 1, ...(o.far ? [-19, -17] : [D.mid(z) - 4, z + 1])),
    b = at(W, 2, D.mid(z) - 3, z),
    k = 'c:w:0',
    mid = D.mid(z),
    rod = (x0, x1, more) => ({ x: J.rod?.x ?? x, a: [x0, 0.1, z], b: [x1, 0.1, z], r: 0.05, rests: [-1], ties: 0, run: 1, ...more });
  W.frames = [{ k, z, ref: 's:널터', by: 2, t: W.t, wet: 0, done: 0, parts: [rod(mid - 2.5, mid + 0.4), rod(mid - 0.4, mid + 2.5, o.plain ? {} : { lash: 0 })] }];
  if (!o.fresh) (a.mem.craft ??= {}).nolash = 1;
  else delete a.mem.craft?.nolash;
  if (o.known) (b.mem.craft ??= {}).nolash = 1;
  else delete b.mem.craft?.nolash;
  if (!o.unseen) (a.mem.hands ??= {})[k] = { 2: W.t };
  if (o.both) (a.mem.told ??= {})['2nolash'] = 1;
  W.ponder(a);
  return a.mem.say.filter((s) => s.to === 2 && s.c.lore?.[0] === 'nolash').length;
};
test('겪어 아는 사람만, 눈으로 볼 때만, 상대가 모른다고 여길 때만 말한다. 상대의 속은 모른다', () => {
  ok.equal(watch(), 1);
  ok.equal(watch({ fresh: 1 }), 0, '겪은 적이 없으면 할 말이 없다');
  ok.equal(watch({ far: 1 }), 0, '멀어서 안 보이면 모른다');
  ok.equal(watch({ plain: 1 }), 0, '이어 묶은 데가 없으면 걱정하지 않는다');
  ok.equal(watch({ both: 1 }), 0, '함께 겪은 사람이면 알겠거니 한다');
  ok.equal(watch({ unseen: 1 }), 0, '누가 하는 일인지 못 봤으면 말할 상대가 없다');
  ok.equal(watch({ known: 1 }), 1, '상대가 이미 알아도 나는 그것을 모르니 말한다');
});
