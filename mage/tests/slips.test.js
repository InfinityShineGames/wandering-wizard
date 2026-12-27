// 적대적 검토에서 나온 잘못이 되살아나지 않는지. 시험마다 어느 검토에서 나왔는지 적는다
import './lawland.js';
import test from 'node:test';
import ok from 'node:assert/strict';
const { stage, at, home, run, lay, pit, U, cellAt, S, LAND } = await import('./lawkit.js');
const M = await import('../sky/mind.js'),
  { STREAM: D } = await import('../sky/stream.js'),
  { isFuel } = await import('../sky/stuff.js'),
  { bodyOf } = await import('../sky/tops.js'),
  { floats } = await import('../sky/body3.js'),
  { ways } = await import('../sky/matter.js');
const EMPTY = [-14, -12],
  heart = (W, q) => M.heart(q, W.view(q, W.look(q))),
  count = (W, x) => Object.values(W.store).reduce((n, r) => n + (r[x] ?? []).reduce((m, l) => m + l.n, 0), 0);
test('5차: 물이 쓸어 가는 것은 물에 잠긴 바로 그것이다. 마른 땅에 놓인 같은 물건은 그대로 있다', () => {
  const W = stage(10, [1]),
    x = Object.keys(S).find((k) => !bodyOf(k).pour && floats(k) && (bodyOf(k).per ?? 1) === 1 && bodyOf(k).size[1] > 0.02 && S[k].w < 9 && !LAND.STUFF[k].soak);
  let z = 0,
    d = 0;
  for (let q = -12; q < 12; q += 0.5) if (W.deepAt(D.mid(q), q) > d) [d, z] = [W.deepAt(D.mid(q), q), q];
  const m = D.mid(z),
    ref = W.nearRef(m, z);
  for (const r in W.store) delete W.store[r][x];
  for (const q of W.p) if (q) delete q.hand[x];
  lay(W, ref, x, 1, [m + 5, W.soilY(m + 5, z), z]);
  lay(W, ref, x, 1, [m, W.soilY(m, z), z]);
  W.t = Math.ceil(W.t / 5) * 5;
  W.sweeps();
  ok.equal(count(W, x), 1);
  ok.equal(W.run.afloat?.length ?? 0, 1);
  const l = W.store[ref][x][0];
  ok.ok(Math.abs((l.at ?? l.P[0])[0] - m) > 3, '남은 것은 마른 땅의 것이다');
});
test('5차: 땅 파기를 거들어도 한 삽보다 깊이 지나치지 않는다', () => {
  const go = (both) => {
      const W = stage(10, [1, 2]),
        a = at(W, 1, EMPTY[0] - 0.8, EMPTY[1]),
        b = at(W, 2, EMPTY[0] + 0.8, EMPTY[1]),
        c = cellAt(...EMPTY),
        y = W.topOf(c),
        x = LAND.JOIN.tool.dig;
      a.age = b.age = 30;
      b.t = { ...b.t, 인정: 1 };
      M.rel(b, 1).like = 90;
      for (const q of [a, b]) W.put('p' + q.id, x, [{ n: 1, made: [] }]);
      W.set(a, { why: '살림', v: 99, s: [{ a: '힘', with: x, on: { xz: EMPTY }, dir: [0, -0.7, 0.9], size: 1, til: y - 0.05 * U }] });
      let n = 0;
      for (let i = 0; i < 60; i++) {
        W.step();
        const k = both && a.doing && !b.doing && heart(W, b).find((o) => o.s?.[0]?.a === '힘' && o.whom === 1);
        if (k) n += W.set(b, k) === false ? 0 : 1;
      }
      return [(y - W.topOf(c)) / U, n];
    },
    [one] = go(0),
    [two, n] = go(1);
  ok.ok(Math.abs(one - 0.05) < 0.005, one + '');
  ok.ok(n > 0, '곁에서 거들었다');
  ok.ok(two < 0.075, two + '');
});
test('5차: 손에 든 것에 붙은 불은 놓은 뒤에도 그것을 태운다', () => {
  const W = stage(10, [1]),
    me = at(W, 1, ...EMPTY),
    x = Object.keys(S).find((k) => S[k].mat?.heat && isFuel(k));
  W.put('p1', x, [{ n: 1, made: [] }]);
  let o = null;
  W.each((k) => {
    if (k.held === me && k.x === x) o = k;
  });
  o.p = o.spot([EMPTY[0], 0, EMPTY[1]]);
  W.kindle(o, null);
  ok.equal(me.hand[x], undefined);
  W.burning();
  ok.equal(W.blaze.length, 1);
});
test('5차: 낮잠에서 깼다고 단식을 다시 하지 않는다', () => {
  const eat = (nap) => {
    const W = stage(13.5, [1]),
      q = home(W, 1);
    q.age = 40;
    q.t = { ...q.t, 믿음: 1 };
    q.g.허기 = 50;
    q.risen = W.t - 510;
    q.prayed = W.t - 410;
    q.wokeAt = nap ? W.t - 5 : q.risen;
    return heart(W, q).find((k) => k.why === '허기').v;
  };
  ok.equal(eat(1), eat(0));
});
test('5차: 쓰러져 누운 사람에게 함께 들자고 하지 않는다', () => {
  const f = (down) => {
    const W = stage(10, [1, 2]),
      me = at(W, 1, -13, -12),
      q = at(W, 2, -14, -12);
    if (down) Object.assign(q, { down: true, pose: '눕기', sick: 40, mien: { ...(q.mien ?? {}), ill: 40 } });
    M.rel(me, 2).like = 80;
    return M.handsOf(me, W.view(me, W.look(me))).mate(me);
  };
  ok.equal(f(0), 2);
  ok.notEqual(f(1), 2);
});
test('5차: 멀리서 자는 식구는 남이 마친 일과 갚은 빚을 모른다', () => {
  const W = stage(10, [1, 2]),
    a = at(W, 1, ...EMPTY),
    b = home(W, 2);
  b.sleep = 1;
  b.mem.st = { 's:널터': { 어지름: 77 } };
  W.st['s:널터'] = { 어지름: 3 };
  const r = ways().find((w) => w.key);
  W.learn(a, r, true, 0.3, 0.3, { w: 1, a: '바꿈', at: 's:널터', ok: true, xz: [...EMPTY] });
  ok.equal(b.mem.st['s:널터'].어지름, 77);
});
test('5차: 남의 참 솜씨가 아니라 내가 아는 솜씨로 누구에게 말할지 고른다', () => {
  const W = stage(10, [1, 2, 3]),
    me = home(W, 1);
  const pick = (real, known) => {
    me.mem.say = [];
    me.mem.deft = {};
    for (const i of [2, 3]) {
      for (const k in W.p[i].sk) W.p[i].sk[k] = 0;
      me.mem.deft[i] = {};
    }
    for (const k in me.sk) me.sk[k] = 0;
    W.p[real].sk['끈 꼬기'] = 0.9;
    me.mem.deft[known]['끈 꼬기'] = 0.9;
    W.short(me, 'h1', '끈');
    return me.mem.say.at(-1)?.to;
  };
  ok.equal(pick(2, 3), 3);
  ok.equal(pick(3, 2), 2);
});
test('6차: 자다 깬 사람도 오는 비를 보면 안다', () => {
  const W = stage(2, [1], '비'),
    q = home(W, 1);
  q.mem.dry = 5;
  q.mem.rain = -1e9;
  W.dry = 0;
  run(W, 8);
  ok.equal(q.mem.dry, 0);
});
test('6차: 달아나는 사람은 말을 걸어도 대꾸하려고 서지 않는다', () => {
  const W = stage(10, [1, 2]),
    a = at(W, 1, ...EMPTY),
    b = at(W, 2, EMPTY[0] + 2, EMPTY[1]);
  b.plan = [{ a: '이동', to: b.home, run: 1, flee: 1 }];
  b.path = [[EMPTY[0] + 6, EMPTY[1]]];
  ok.equal(W.heeds(b, a), false);
  b.path = null;
  b.plan = [];
  ok.equal(W.heeds(b, a), true);
});
test('6차: 길에서 본 사람을 내가 있는 데에 있다고 답하지 않는다', async () => {
  const T = await import('../sky/talk.js'),
    W = stage(10, [1, 2, 3]),
    me = home(W, 1),
    q = home(W, 2);
  me.mem.seen[3] = { t: W.t - 50, at: null, x: 15, z: -15 };
  const r = T.hear(me, { w: 2, a: '말', to: 1, c: { w: 2, want: { know: { w: 3, at: '?' } } } }, W.view(me, W.look(me)));
  void q;
  ok.equal(r.c.at, '?');
});
test('6차: 지붕이 새는 것은 보이는 사람만 안다', () => {
  const [x, z] = EMPTY,
    { rod, mat } = LAND.JOIN,
    pole = (a, b, rests, o) => ({ x: rod.x, r: rod.r, a, b, rests, ties: 3, q: 1, up: 1, w: 1, on: [], ...o });
  // 덜 기울어 새는 지붕 하나를 세우고 비를 맞힌다. near 만 그 곁에 있고 나머지는 제집에 있다
  const seen = (near, tilt) => {
    const W = stage(10, [1, 2, 3], '비'),
      P = [
        [-1, -0.7],
        [1, -0.7],
        [-1, 0.7],
        [1, 0.7],
      ].map(([a, b]) => pole([x + a, -0.4, z + b], [x + a, 1.6, z + b], [], { post: 1, deep: 0.4, ties: 0 }));
    for (const s of [-0.7, 0.7]) P.push(pole([x - 1.4, 1.63, z + s], [x + 1.4, 1.63, z + s], s < 0 ? [0, 1] : [2, 3], { bar: 1 }));
    for (let i = 0; i < 5; i++) P.push(pole([x - 0.8 + i * 0.4, 1.7, z - 1.2], [x - 0.8 + i * 0.4, 1.7, z + 1.2], [4, 5], { slope: 1 }));
    for (let i = 0; i < 3; i++) {
      const u = x - 0.8 + i * 0.8;
      P.push({ x: mat.x, sheet: 1, p: [u, 1.78, z], a: [u, 1.78, z - 0.5], b: [u, 1.78, z + 0.5], rests: [6 + i], ties: 2, q: 1, up: 1, w: 1, on: [] });
    }
    W.frames = [{ k: 'n:-14,-12', ref: 'n:-14,-12', free: 1, over: 1, wet: 0.5, done: 1, tilt, dir: [0, 1], g: { cx: x, cz: z }, parts: P }];
    W.fv = (W.fv ?? 0) + 1;
    for (const id of [1, 2, 3]) id === near ? at(W, id, x + 2, z) : home(W, id);
    run(W, 12, () => W.log.some((e) => e.s === '샘'));
    ok.equal(W.frames.length, 1, '지붕은 서 있다');
    return [1, 2, 3].filter((id) => W.p[id].mem.ev.some((v) => v.e.s === '샘'));
  };
  ok.deepEqual(seen(1, 0.1), [1]);
  ok.deepEqual(seen(3, 0.1), [3]);
  ok.deepEqual(seen(1, 0.6), [], '넉넉히 기울면 새지 않는다');
});
test('7차: 줄 것이 없어진 것을 들은 사람은 더 기다리지 않는다', () => {
  const W = stage(10, [1, 3]),
    a = at(W, 1, ...EMPTY),
    b = at(W, 3, EMPTY[0] + 1, EMPTY[1]);
  a.wait = { t: W.t, c: {}, w: 3 };
  W.acts(b, a, { give: { x: '마', n: 99, to: 1 } });
  ok.equal(a.wait.done, false);
  a.wait = { t: W.t, c: {}, w: 2 };
  W.acts(b, a, { give: { x: '마', n: 99, to: 1 } });
  ok.equal(a.wait.done, undefined, '다른 사람을 기다리는 것은 그대로다');
});
test('7차: 도막은 어디에 있든 저장하고 이으면 다시 안다', async () => {
  const { recut } = await import('../sky/stuff.js'),
    { STUFF } = LAND,
    b = Object.keys(STUFF).find((x) => STUFF[x].mat && bodyOf(x)?.form === 'log' && !x.includes('~'));
  delete STUFF[b + '~137'];
  recut(JSON.stringify({ loads: [{ x: b + '~137' }], p: [{ mem: { pic: { k: { parts: [{ x: b + '~61' }] } } } }] }));
  ok.ok(STUFF[b + '~137'].w > 0 && STUFF[b + '~61'].w > 0);
});
test('7차: 물길에 부은 것을 걷다가 그만두어도 하나도 없어지지 않는다', () => {
  const x = Object.keys(S).find((k) => S[k].vol && k === '돌'),
    all = (W) => W.volume() / S[x].vol + count(W, x) + Object.values(W.p).reduce((n, q) => n + (q ? (q.hand[x] ?? []).reduce((m, l) => m + l.n, 0) : 0), 0);
  for (const cut of [2, 3, 5, 6]) {
    const W = stage(10, [1]),
      m = D.mid(2),
      e = D.half(2),
      p = [m - e + 0.3, 2],
      q = at(W, 1, m - e - 0.5, 2);
    W.running();
    W.heapIn([cellAt(...p)], x, 4);
    const n = all(W);
    W.set(q, { why: '불편', v: 99, s: [{ a: '힘', with: null, on: { xz: p }, dir: [-0.9, 0.3, 0], size: 1, til: -9e9 }] });
    for (let i = 0; i < cut; i++) {
      Object.assign(q.g, { 허기: 5, 목마름: 5, 피로: 5 });
      W.step();
    }
    W.stop(q);
    ok.ok(Math.abs(all(W) - n) < 1e-6, `${cut}분 ${n} → ${all(W)}`);
  }
});
test('7차: 그릇에 든 물은 집어도 그릇에 있고, 놓으면 그 자리에 쏟아진다', async () => {
  const { holdsOf } = await import('../sky/stuff.js'),
    x = Object.keys(S).find((k) => holdsOf(k) >= 5),
    W = stage(10, [1]),
    q = at(W, 1, ...EMPTY),
    ref = W.nearRef(...EMPTY);
  for (const r in W.store) delete W.store[r][x];
  lay(W, ref, x, 1, [EMPTY[0], W.soilY(...EMPTY), EMPTY[1]]).fill = 4;
  const [l] = W.take(ref, x, 1);
  ok.equal(l.fill, 4);
  W.put('p1', x, [l]);
  const c = cellAt(q.x, q.z),
    w = W.sea.W[c];
  W.take('p1', x, 1);
  ok.ok(W.sea.W[c] > w);
});
test('7차: 벽 너머로는 물을 쓸어 보내지 못한다', () => {
  const W = stage(10, [1]),
    q = home(W, 1),
    H = LAND.HOMES[q.home];
  let hit = null;
  for (let u = -4; u <= 4 && !hit; u += 0.25) for (let v = -4; v <= 4; v += 0.25) if (W.split(H.x + u, H.z + v, H.x + u + 1, H.z + v)) hit = [H.x + u, H.z + v];
  ok.ok(hit, '벽이 있다');
  [q.x, q.z] = hit;
  ok.equal(W.wipes(q, { a: '힘', on: { wet: hit }, dir: [1, 0, 0], size: 1, n: 3 }), false);
});
test('7차: 반 개가 상하면 반 개만 상한 것이 된다', () => {
  const W = stage(10, [1]),
    x = Object.keys(S).find((k) => S[k].rot && S[k].h && S[k].to === undefined),
    ref = 'h1';
  for (const r in W.store) for (const k in W.store[r]) if (S[k]?.rot || k === LAND.SPOIL) delete W.store[r][k];
  W.put(ref, x, Array.from({ length: 60 }, () => ({ n: 0.5, made: [] })));
  W.pick = () => 0;
  W.dawnless();
  ok.ok(Math.abs(count(W, x) + count(W, LAND.SPOIL) - 30) < 1e-6, count(W, x) + ' + ' + count(W, LAND.SPOIL));
});
test('8차: 두 번에 나눠 쥔 것이 바람에 채이거나 불이 붙어도 다 남는다', () => {
  const x = Object.keys(S).find((k) => S[k].mat?.heat && isFuel(k)),
    all = (W) => count(W, x) + (W.p[1].hand[x] ?? []).reduce((n, l) => n + l.n, 0),
    W = stage(10, [1]),
    q = at(W, 1, ...EMPTY);
  for (const r in W.store) delete W.store[r][x];
  W.put('p1', x, [{ n: 2, made: [] }]);
  W.put('p1', x, [{ n: 3, made: [] }]);
  let o = null;
  W.each((k) => {
    if (k.held === q && k.x === x) o ??= k;
  });
  W.torn(q, { x, l: { n: 5 } }, 20, [1, 0, 0]);
  ok.equal(all(W), 5);
});
test('8차: 고인 물에 무거운 것이 떨어져도 물은 늘지 않는다', () => {
  const W = stage(10, [1]),
    c = cellAt(...EMPTY),
    sum = () => W.sea.W.reduce((a, b) => a + b, 0);
  W.sea.W[c] = 0.04 * U;
  const n = sum();
  W.splash([EMPTY[0], W.soilY(...EMPTY), EMPTY[1]], 9e4, 0.04);
  ok.ok(sum() <= n + 2, `${n} → ${sum()}`);
  ok.ok(W.sea.W[c] < 0.04 * U, '튀었다');
});
test('8차: 떨어진 그릇의 물은 땅에 쏟아지고, 떨어진 나무는 젖은 채다', async () => {
  const { holdsOf } = await import('../sky/stuff.js'),
    W = stage(10, [1]),
    pot = Object.keys(S).find((k) => holdsOf(k) >= 5),
    wood = Object.keys(S).find((k) => S[k].mat?.heat && isFuel(k)),
    sum = () => W.sea.W.reduce((a, b) => a + b, 0),
    n = sum();
  W.dropAt(pot, { n: 1, made: [], k: 9001, fill: 5 }, [EMPTY[0], W.soilY(...EMPTY) + 1, EMPTY[1]], '놓침', 1);
  ok.ok(sum() > n, '쏟아졌다');
  const o = W.dropAt(wood, { n: 1, made: [], k: 9002, wet: 0.9 }, [EMPTY[0] + 2, W.soilY(...EMPTY) + 1, EMPTY[1]], '놓침', 1);
  ok.equal(o.l.wet, 0.9);
});
test('8차: 시험 무대에서도 바람은 숫자다', () => {
  for (let h = 0; h < 10; h++) ok.ok(stage(h, [1]).windv() >= 7);
});
test('8차: 한 짐이 못 되게 남은 흙 앞에서 헛손질하지 않는다', () => {
  const W = stage(10, [1]),
    m = D.mid(2),
    e = D.half(2),
    p = [m - e + 0.3, 2],
    q = at(W, 1, m - e - 0.5, 2);
  W.running();
  W.heapIn([cellAt(...p)], '돌', 2);
  const s = { a: '힘', with: null, on: { xz: p }, dir: [-0.9, 0.3, 0], size: 1, til: W.topOf(cellAt(...p)) - 0.01 * U };
  let n = 0;
  while (W.scoops(q, s) === undefined && n++ < 60);
  ok.ok(n < 3, n + '분');
});

test('9차: 키를 넘는 물에서는 떠서 버티고, 힘이 다하면 숨진다. 나갈 데가 있으면 나온다', () => {
  const live = (deep, water, down) => {
    const W = stage(11, [1]),
      me = at(W, 1, ...EMPTY);
    me.age = 30;
    if (down) {
      me.down = true;
      me.sick = 60;
    }
    pit(W, ...EMPTY, 1.5, deep, water);
    let under = 0;
    const n = run(W, 240, () => {
      if (!me.dead && W.wetAt(me.x, me.z) > 1.6 && !me.swim && me.g.피로 >= 100) under++;
      return me.dead || W.wetAt(me.x, me.z) < 0.5;
    });
    return { dead: !!me.dead, n, under };
  };
  const out = live(2.2, 2),
    held = live(4, 2),
    limp = live(2.2, 2, 1);
  ok.equal(out.dead, false);
  ok.ok(out.n < 12, '가장자리로 나온다 ' + out.n);
  ok.equal(held.dead, true, '나갈 데가 없으면 끝내 잠긴다');
  ok.ok(held.n > 15 && held.n < 120 && held.under < 8, JSON.stringify(held));
  ok.equal(limp.dead, true);
  ok.ok(limp.n < 10, '쓰러진 사람은 뜨지 못한다 ' + limp.n);
});
test('9차: 묶음에 불이 붙으면 난 열만큼만 탄다. 두 묶음이면 붙은 쪽이 떨어진다', () => {
  const W = stage(10, [1]),
    me = at(W, 1, ...EMPTY),
    x = Object.keys(S).find((k) => S[k].mat?.heat && isFuel(k) && !bodyOf(k).pour && (bodyOf(k).per ?? 1) === 1);
  me.hand[x] = [
    { n: 2, made: [1], k: 9001 },
    { n: 3, made: [2], k: 9002 },
  ];
  let o = null;
  W.each((k) => {
    if (k.held === me && k.x === x && k.l.k === 9002) o = k;
  });
  o.p = o.spot([EMPTY[0], 0, EMPTY[1]]);
  const each = S[x].w * S[x].mat.heat,
    all = count(W, x);
  W.kindle(o, null);
  ok.equal(me.hand[x].reduce((n, l) => n + l.n, 0), 2, '붙지 않은 묶음은 손에 있다');
  ok.equal(me.hand[x][0].k, 9001);
  const b = W.blaze[0],
    l = W.store[b.ref][x].find((q) => q.k === b.lot);
  ok.ok(Math.abs(b.J0 / each - l.n) < 0.01, `${b.J0 / each} ${l.n}`);
  ok.equal(count(W, x), all + 3, '떨어진 셋이 땅에 있다');
});
