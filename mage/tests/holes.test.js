// 망가뜨려도 아무 시험이 떨어지지 않던 법칙들(9차 검토). 장면마다 까닭 하나만 뒤집은 짝을 둔다. 몸 · 물건 · 기록 · 물의 높이로만 잰다
import './lawland.js';
import test from 'node:test';
import ok from 'node:assert/strict';
const { stage, at, home, run, go, lay, pit, D, LAND } = await import('./lawkit.js');
const EMPTY = [-14, -12],
  SPOILT = LAND.SPOIL,
  DIG = LAND.JOIN.tool.dig,
  // 집 h1 의 네 벽이 선 데. 문은 남쪽 벽 가운데에 있다
  WEST = -9.1,
  EAST = -3.7,
  NORTH = -12.75,
  SOUTH = -8.05,
  MIDZ = -10.4,
  still = (W, id) => W.set(W.p[id], { why: '숨 돌림', v: 99, s: [{ a: '자세', pose: '앉기' }, { a: '쉬기', n: 9999 }] }),
  spread = (W) => W.log.filter((e) => e.a === '번짐');
// 집 한 채를 통째로 치운다. 땅과 사람과 물건은 그대로이고 벽과 지붕만 없다
const raze = (W, h = 'h1') => {
  W.stood = W.stood.filter((f) => f.own !== h);
  W.fv = (W.fv ?? 0) + 1;
};

test('허기는 안 먹으면 오르고 먹으면 내린다. 자는 사람보다 힘쓰는 사람이 더 오른다', () => {
  const after = (how) => {
    const W = stage(14, [1]),
      q = at(W, 1, EMPTY[0] - 0.8, EMPTY[1]),
      rest = { a: '쉬기', n: 999 };
    q.g.허기 = 40;
    if (how === '먹음') W.put('p1', '구운 마', [{ n: 2, made: [] }]);
    if (how === '힘') W.put('p1', DIG, [{ n: 1, made: [] }]);
    /* 삽질은 한 자리가 다 파이면 옆으로 옮긴다 */ let k = 0;
    const next = () => ({ a: '힘', with: DIG, on: { xz: [EMPTY[0], EMPTY[1] + 0.5 * k++] }, dir: [0, -0.7, 0.9], size: 1, til: -9e6 }),
      plan = () => ({ 쉼: [rest], 먹음: [{ a: '삼키기', x: '구운 마', n: 2 }, rest], 힘: [next()] })[how];
    if (how === '잠') Object.assign(q, { sleep: 1, slept: W.t, pose: '눕기' });
    else W.set(q, { why: '살림', v: 99, s: plan() });
    let busy = 0;
    run(W, 45, () => {
      if (how === '힘' && !q.doing && !q.plan.length) W.set(q, { why: '살림', v: 99, s: plan() });
      if (q.doing) busy++;
    });
    if (how === '힘') ok.ok(busy > 30, '줄곧 힘을 썼다 ' + busy);
    if (how === '잠') ok.ok(q.sleep, '내내 잤다');
    return q.g.허기 - 40;
  };
  const sat = after('쉼'),
    fed = after('먹음'),
    slept = after('잠'),
    toiled = after('힘'),
    all = JSON.stringify({ sat, fed, slept, toiled });
  ok.ok(sat > 0 && slept > 0, all);
  ok.ok(fed < 0, all);
  ok.ok(toiled > slept * 1.2, all);
});

test('불이 옮으면 그 불을 지핀 사람이 기록에 남는다. 지핀 사람이 바뀌면 이름도 바뀐다', () => {
  const by = (id) => {
    const W = stage(9, [id]),
      q = home(W, id);
    q.g.허기 = 66;
    ok.ok(run(W, 90, () => W.heaps.some((h) => h.fire > 0)) < 90, '제 손으로 불을 지폈다');
    const h = W.heaps.find((o) => o.fire > 0);
    lay(W, h.ref, '억새', 4, [h.at[0] - 0.1, h.at[1], h.at[2]], 0);
    run(W, 25, () => spread(W).length);
    return spread(W)[0]?.by;
  };
  ok.equal(by(1), 1);
  ok.equal(by(2), 2);
});

test('비가 오면 한데 선 사람은 젖고 지붕 밑 사람은 안 젖는다', () => {
  const wet = (sky, roof = 1) => {
    const W = stage(10, [1, 2], sky),
      a = at(W, 1, ...EMPTY),
      b = home(W, 2);
    if (!roof) raze(W);
    run(W, 20, () => {
      still(W, 1);
      still(W, 2);
    });
    return [a.wet, b.wet];
  };
  const [out, inn] = wet('비');
  ok.ok(out > 10 && inn === 0, `${out} ${inn}`);
  ok.deepEqual(wet('맑음'), [0, 0], '맑으면 둘 다 마른 채다');
  ok.ok(wet('비', 0)[1] > 10, '같은 자리라도 지붕이 없으면 젖는다');
});

test('벽 너머에서는 말과 부르는 소리가 덜 들린다. 벽을 치우면 같은 자리에서 들린다', () => {
  const heard = (wall) => {
    const W = stage(10, [1, 2, 3]),
      a = at(W, 1, WEST - 0.6, MIDZ),
      b = at(W, 2, WEST + 1.7, MIDZ),
      c = at(W, 3, WEST - 2.9, MIDZ);
    if (!wall) raze(W);
    still(W, 2);
    still(W, 3);
    W.say(a, { to: 3, c: { x: '마', at: 'h1', low: true, n: 0 } });
    run(W, 6, () => W.log.some((e) => e.a === '말' && e.w === 1));
    const e = W.log.find((o) => o.a === '말' && o.w === 1);
    ok.ok(e.seen.includes(3), '트인 데 있는 사람은 듣는다');
    const talk = e.seen.includes(2);
    /* 스물다섯 걸음 밖에서 쓰러진 사람이 소리친다 */ at(W, 1, WEST - 5, 14);
    Object.assign(at(W, 3, 17, MIDZ), { sick: 80, down: true, pose: '눕기' });
    delete b.mem.seen[3];
    run(W, 30, () => still(W, 2));
    ok.ok(W.log.some((o) => o.w === 3 && o.s === '부름'), '소리쳤다');
    void c;
    return [talk, !!b.mem.seen[3]?.down];
  };
  ok.deepEqual(heard(1), [false, false]);
  ok.deepEqual(heard(0), [true, true]);
});

test('기억이 넘치면 오래되고 약한 것부터 밀려난다. 넘치지 않으면 약한 것도 남는다', () => {
  const kept = (later, first) => {
    const W = stage(11, [2, 3]),
      q = at(W, 2, -4, 6),
      p = at(W, 3, -4.5, 6.5),
      see = (x, n) => W.emit({ w: 3, a: '잇기', how: '쥠', x, n, from: 's:물가' });
    q.at = p.at = 's:물가';
    q.mem.ev = [];
    for (const [x, n, day] of first) {
      const t = W.t;
      W.t += day * 1440;
      see(x, n);
      W.t = t;
    }
    W.t += 8 * 1440;
    for (let i = 0; i < later; i++) see('산열매', 30);
    return Object.fromEntries(first.map(([x]) => [x, q.mem.ev.some((v) => v.e.x === x)]));
  };
  /* 셋째 값은 며칠째에 보았나. 두 가지를 다 뒤집어 보아 물건이나 본 차례 때문이 아님을 가린다 */ ok.deepEqual(kept(20, [['장대', 9, 0], ['나물', 5, 0]]), { 장대: true, 나물: true }, '넘치지 않으면 다 남는다');
  ok.deepEqual(kept(69, [['장대', 9, 0], ['나물', 5, 0]]), { 장대: true, 나물: false }, '같은 날 것이면 약한 쪽이 밀린다');
  ok.deepEqual(kept(69, [['나물', 5, 7], ['들꽃', 5, 0]]), { 나물: true, 들꽃: false }, '같은 세기면 오래된 쪽이 밀린다');
  ok.deepEqual(kept(69, [['나물', 5, 0], ['들꽃', 5, 7]]), { 나물: false, 들꽃: true }, '날을 바꾸면 밀리는 쪽도 바뀐다');
});

test('서운함과 정은 날이 가면 옅어진다. 날이 안 가면 그대로다', () => {
  const after = (days) => {
    const W = stage(23.5, []),
      [a, b] = [W.p[1].mem.rel, W.p[2].mem.rel];
    Object.assign(a[3], { like: 90, sore: 60 });
    Object.assign(b[3], { like: -60, sore: 60 });
    run(W, days ? days * 1440 : 20);
    return [a[3].sore, a[3].like, b[3].like];
  };
  const now = after(0),
    one = after(1),
    three = after(3);
  ok.deepEqual(now, [60, 90, -60]);
  ok.ok(now[0] > one[0] && one[0] > three[0] && three[0] > 0, `서운함 ${now[0]} ${one[0]} ${three[0]}`);
  ok.ok(now[1] > one[1] && one[1] > three[1] && three[1] > 0, `정 ${now[1]} ${one[1]} ${three[1]}`);
  ok.ok(now[2] < one[2] && one[2] < three[2] && three[2] < 0, `미움 ${now[2]} ${one[2]} ${three[2]}`);
});

// 불에서 바람이 가는 쪽(1)과 오는 쪽(-1)으로 억새를 저만큼 떼어 놓고, 어디까지 옮나를 본다
const reach = (sky, turned = 0) => {
  let w = null;
  const far = (s) => {
    let m = 0;
    for (const d of [0.4, 0.6, 0.8, 1.2]) {
      const W = stage(12, [], sky);
      W.turned += turned;
      w = W.windway();
      W.heaps.push({ ref: 's:화덕', at: [-7, 0.1, 0.6], fire: 300, lit: 1, by: {}, burn: {}, hands: {}, who: 1, last: W.t, h0: 12, kind: '화로' });
      lay(W, 's:화덕', '억새', 2, [-7 + w[0] * d * s, 0, 0.6 + w[1] * d * s], 0);
      run(W, 8, () => spread(W).length);
      if (!spread(W).length) break;
      m = d;
    }
    return m;
  };
  return { with: far(1), against: far(-1), w };
};
test('바람 부는 날 불은 바람이 가는 쪽으로 더 멀리 옮는다', () => {
  const calm = reach('맑음'),
    windy = reach('바람'),
    back = reach('바람', 28);
  const all = JSON.stringify({ calm, windy, back });
  ok.ok(calm.with > 0 && calm.with === calm.against, '잔잔하면 양쪽이 같다 ' + all);
  ok.ok(windy.with > windy.against, all);
  ok.ok(back.w[0] === -windy.w[0] && back.w[1] === -windy.w[1], '바람이 돌았다 ' + all);
  ok.ok(back.with > back.against, all);
});

test('벽이 불길을 막는다. 벽을 치우면 같은 자리의 억새에 옮는다', () => {
  const burnt = (wall) => {
    const W = stage(12, []);
    if (!wall) raze(W);
    W.heaps.push({ ref: 's:화덕', at: [WEST - 0.25, 0.2, MIDZ], fire: 300, lit: 1, by: {}, burn: {}, hands: {}, who: 1, last: W.t, h0: 12, kind: '화로' });
    const l = lay(W, 'h1', '억새', 3, [WEST + 0.2, 0.1, MIDZ], 0),
      o = lay(W, 's:화덕', '억새', 3, [WEST - 0.7, 0, MIDZ], 0);
    run(W, 10);
    return [l, o].map((q) => !Object.values(W.store).some((r) => r.억새?.includes(q)) || (W.blaze ?? []).some((b) => b.lot === q.k));
  };
  ok.deepEqual(burnt(1), [false, true], '벽 안쪽은 성하고 바깥쪽은 탄다');
  ok.deepEqual(burnt(0), [true, true]);
});

test('벽이 물을 막는다. 네 벽 어느 쪽이든 벽을 치우면 밖으로 더 나간다', () => {
  const out = (wall, [x, z], [dx, dz]) => {
    const W = stage(10, []);
    if (!wall) raze(W);
    pit(W, x - dx * 0.4, z - dz * 0.4, 0, 0, 0.3);
    let top = 0;
    run(W, 6, () => {
      let n = 0;
      for (let u = 0.5; u < 3; u += 0.5) for (let v = -2; v <= 2; v += 0.5) n += W.wetAt(x + dx * u + dz * v, z + dz * u + dx * v);
      top = Math.max(top, n);
    });
    return top;
  };
  for (const [name, p, d] of [
    ['서', [WEST, MIDZ], [-1, 0]],
    ['동', [EAST, MIDZ], [1, 0]],
    ['북', [-6.4, NORTH], [0, -1]],
    ['남', [-8, SOUTH], [0, 1]],
  ]) {
    const a = out(1, p, d),
      b = out(0, p, d);
    ok.ok(b > 0 && a < b * 0.7, `${name}쪽 벽 있음 ${a} 없음 ${b}`);
  }
});

test('짐을 많이 진 사람이 같은 물에서 더 위험하다', () => {
  const sunk = (n) => {
    const W = stage(12, [1], '비');
    W.run.up = ((9 * 60) / D.lag) * 20;
    W.pour = 60;
    run(W, 3);
    const q = at(W, 1, D.mid(2), 2);
    q.g.피로 = 20;
    q.sick = 0;
    if (n) W.put('p1', '돌', [{ n, made: [] }]);
    const d = W.wetAt(q.x, q.z);
    run(W, 1);
    ok.ok(q.dead || W.log.some((e) => e.s === '빠짐' && e.w === 1), '물에 빠졌다');
    return { d, bad: q.dead ? 100 : q.sick };
  };
  const [bare, one, two] = [0, 1, 2].map(sunk),
    all = JSON.stringify([bare, one, two]);
  ok.ok(bare.d === one.d && one.d === two.d, all);
  ok.ok(bare.bad < one.bad && one.bad < two.bad, all);
});

test('무른 것 위에 떨어지면 덜 다친다', () => {
  const fell = (x) => {
    const W = stage(23, [1]);
    pit(W, -7, -5, 0.75, 3);
    run(W, 6);
    if (x) for (let a = -7.9; a < -6; a += 0.3) for (let b = -5.6; b < -4.3; b += 0.3) lay(W, 's:널터', x, 1, [a, -3, b]);
    const q = at(W, 1, -9.8, -5);
    go(W, q, -4.2, -5);
    run(W, 12, () => q.sick > 0);
    ok.ok(W.log.some((e) => e.how === '추락'), '떨어졌다');
    return q.sick;
  };
  const bare = fell(),
    soft = fell('억새'),
    hard = fell('돌');
  ok.ok(soft < bare * 0.8 && soft < hard * 0.8, `맨땅 ${bare} 억새 ${soft} 돌 ${hard}`);
  ok.ok(hard > bare * 0.9, `단단한 것은 덜어 주지 않는다 ${bare} ${hard}`);
});

test('먹을 것은 날이 가면 상한다. 돌은 상하지 않는다', () => {
  const left = (x, days) => {
    const W = stage(23.5, []);
    /* 이것 하나만 든 곳간 */ W.store.h1 = {};
    W.put('h1', x, [{ n: 60, made: [] }]);
    run(W, days ? days * 1440 : 20);
    return [x, SPOILT].map((k) => (W.store.h1[k] ?? []).reduce((n, l) => n + l.n, 0));
  };
  const now = left('산열매', 0),
    one = left('산열매', 1),
    three = left('산열매', 3),
    all = JSON.stringify([now, one, three]);
  ok.deepEqual(now, [60, 0]);
  ok.ok(one[0] < 60 && three[0] < one[0] && three[1] > one[1] && one[1] > 0, all);
  ok.deepEqual(left('돌', 3), [60, 0]);
});
