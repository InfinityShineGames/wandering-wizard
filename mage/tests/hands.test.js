// 손: 잇기 · 끊기 · 삼키기 · 자세 · 쉬기 · 맨손의 힘. 사람 한둘을 세우고 짧게 흘린다. 반대쪽에서도 같은 일이 나면 지어낸 것이다
globalThis.LAND = 'sky';
import test from 'node:test';
import ok from 'node:assert/strict';
import fs from 'node:fs';
const { stage, at, home, run, field, S, LAND, World, J } = await import('./lawkit.js'),
  { grab, don, shoulder, loose, swallow, posed, ease, shove, sit, squat, lie } = await import('../sky/limbs.js'),
  { labelOf } = await import('../sky/labels.js'),
  { steals } = await import('../sky/names.js');
const did = (W, f) => W.log.filter(f),
  ends = (W, r, x) => W.has(r, x),
  /* 시킨 것만 한다. 마음이 딴 일을 고르지 않게 하고, 한 걸음씩 되나 안 되나를 본다 */ alone = (W) => {
    W.look = () => [];
    W.sense = () => {};
    W.speak = () => {};
    return W;
  },
  play = (W, q, s, n = 25) => {
    W.set(q, { why: '시킴', s });
    for (let i = 0; i < n && q.plan.length; i++) W.act(q);
    return W;
  },
  EMPTY = field(3, -1); // 막힌 것 없는 빈 땅

test('엔진 파일에 옛 행동 셋이 없고, 이름을 붙이는 파일을 부르지 않는다', () => {
  const dir = new URL('../sky/', import.meta.url),
    OUT = /^(voice|labels|book|trail|ui|thingsui|tryui|scenes|strict|span_words|names|look|view|beyond|verbs)\.js$/;
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.js') && !OUT.test(f))) {
    const t = fs.readFileSync(new URL(f, dir), 'utf8');
    for (const w of ['옮김', '닿음']) ok.ok(!t.includes(w), `${f}: ${w}`);
    ok.ok(!/['"`]쉼['"`]|쉼:/.test(t), `${f}: 쉼`);
    ok.ok(!/from '\.\/(names|labels)\.js'/.test(t), `${f} 가 이름을 부른다`);
  }
  for (const f of ['world.js', 'hands.js', 'mind.js']) ok.ok(!/BELFRY|종탑|'s:/.test(fs.readFileSync(new URL(f, dir), 'utf8')), f);
});
test('자리의 빵은 쥐어야 삼킬 수 있다', () => {
  const W = alone(stage(12, [1])),
    q = home(W, 1);
  W.put('h1', '빵', [{ n: 3, made: [] }]);
  q.g.허기 = 70;
  play(W, q, [swallow('빵', 1)]);
  ok.equal(q.g.허기, 70);
  play(W, q, [grab('빵', 1, 'h1'), swallow('빵', 1)]);
  ok.ok(q.g.허기 < 45);
  ok.deepEqual(
    did(W, (e) => e.w === 1 && ['잇기', '삼키기'].includes(e.a)).map((e) => [e.a, e.how, e.x, e.n, e.from]),
    [
      ['잇기', '쥠', '빵', 1, 'h1'],
      ['삼키기', undefined, '빵', 1, undefined],
    ],
  );
});
test('사람을 드는 것과 물건을 드는 것은 같은 길이다: 들리는지는 무게와 힘과 방식에서만 나온다', () => {
  const heavy = J.big.x,
    f = (age, what, how) => {
      const W = alone(stage(12, [1, 3])),
        q = at(W, 1, ...EMPTY),
        r = W.nearRef(...EMPTY);
      q.age = age;
      q.at = r;
      const p = at(W, 3, EMPTY[0] + 0.9, EMPTY[1]);
      p.age = 8;
      p.down = true;
      p.sick = 70;
      if (what !== 'p3') W.put(r, what, [{ n: 1, made: [], P: [[EMPTY[0] + 0.7, 0.13, EMPTY[1], 1, 0]] }]);
      play(W, q, [{ a: '잇기', how, x: what, n: 1, ...(what === 'p3' ? {} : { from: r }) }]);
      const e = did(W, (e) => e.a === '잇기' && e.w === 1)[0];
      return e && !(q.grip && !q.grip.up) /* 쥐었어도 땅에서 안 떨어지면 든 것이 아니다 */ ? [e.how, e.x, e.n, W.backs(q) > 0] : null;
    };
  ok.ok(S[heavy].w > 20);
  for (const x of ['p3', heavy]) {
    ok.deepEqual(f(35, x, '얹음'), ['얹음', x, 1, true], `어른이 ${x}`);
    ok.equal(f(7, x, '얹음'), null, `아이가 ${x}`);
  }
  ok.equal(f(35, heavy, '쥠'), null, '한 손에는 너무 무겁다');
  ok.deepEqual(f(35, 'p3', '쥠'), ['쥠', 'p3', 1, false], '붙들기만 하면 무게가 실리지 않는다');
});
test('업은 사람은 따라오고, 놓으면 거기 눕는다', () => {
  const W = alone(stage(12, [1, 3])),
    q = at(W, 1, -13.4, -9.4),
    p = at(W, 3, -12.5, -9.4);
  p.down = true;
  p.sick = 70;
  W.p[3].home = 'h1';
  play(W, q, [shoulder('p3'), { a: '이동', to: 'h1' }, loose('p3', 1, 'h1')], 60);
  ok.equal(p.carried, 0);
  ok.equal(W.nook(p), 'h1');
  ok.ok(p.inbed);
  ok.deepEqual(
    did(W, (e) => e.a === '끊기').map((e) => [e.x, e.to]),
    [['p3', 'h1']],
  );
});
const line = (what, size = 1, age = 35) => {
  const W = alone(stage(12, [1, 2, 3])),
    q = at(W, 1, ...EMPTY),
    r = W.nearRef(...EMPTY),
    cord = J.cord.x,
    x0 = EMPTY[0] + 0.8;
  at(W, 2, EMPTY[0] - 3, EMPTY[1]);
  const p = at(W, 3, x0, EMPTY[1]);
  if (what !== 'p3') p.away = 1;
  q.at = r;
  q.age = age;
  W.put('p1', cord, [{ n: 1, made: [] }]);
  if (what !== 'p3') W.put(r, what, [{ n: 1, made: [], P: [[x0, 0.1, EMPTY[1], 1, 0]] }]);
  play(W, q, [{ a: '잇기', how: '맴', x: cord, n: 1, on: what === 'p3' ? 'p3' : { ref: r, x: what } }]);
  const k = W.ropes.at(-1).k;
  ok.equal(ends(W, 'p1', cord), 0, '줄은 매인 채 손을 떠났다');
  /* 물러서서 당긴다 */ q.x = EMPTY[0] - 1.6;
  q.clasp = k;
  W.p[2].mem.heard = null;
  W.do_push(q, shove(k, size));
  const o =
    what === 'p3'
      ? [p.x]
      : (W.store[W.nearRef(x0, EMPTY[1])]?.[what]?.[0]?.P[0] ??
        Object.values(W.store)
          .flatMap((B) => B[what] ?? [])
          .find((l) => l.P)?.P[0]);
  return { W, moved: x0 - o[0], heard: !!W.p[2].mem.heard, q, k };
};
test('종이 아니어도 줄로 이어진 것은 당기면 끌려오고, 재질만큼 소리 난다', () => {
  const iron = Object.keys(S).find((x) => S[x].mat.dens > 7000 && S[x].w < 3),
    cloth = Object.keys(S).find((x) => S[x].dress);
  const a = line(iron),
    b = line(cloth),
    c = line('p3');
  ok.ok(a.moved > 0.2 && a.heard, `쇠 ${a.moved} ${a.heard}`);
  ok.ok(b.moved > 0.2 && !b.heard, `천 ${b.moved} ${b.heard}`);
  ok.ok(c.moved > 0.05, `사람 ${c.moved}`);
  ok.ok(line('p3', 0.2, 8).moved === 0, '아이가 살짝 당겨서는 어른이 꿈쩍하지 않는다');
});
test('종은 줄을 쥐고 당겨야 울리고, 쥐지 않거나 힘이 모자라면 울리지 않는다', () => {
  const r = LAND.GROUND.ROPES[0],
    f = (s, age = 35) => {
      const W = alone(stage(12, [1, 2])),
        q = at(W, 1, r.end[0], r.end[2] + 0.5),
        far = at(W, 2, -13, 10);
      q.at = r.ref;
      q.age = age;
      far.mem.bell = undefined;
      play(W, q, s);
      return far.mem.bell === W.t;
    },
    pull = shove(r.k, 1);
  ok.ok(f([grab(r.k, 1, r.ref), pull, loose(r.k, 1, r.ref)]));
  ok.ok(!f([pull]));
  ok.ok(!f([grab(r.k, 1, r.ref), shove(r.k, 0.2)], 7));
});
test('남의 것을 쥐어도 세계는 막지도 몰래라고 적지도 않는다. 본 사람과 임자의 기억만 달라진다', () => {
  const f = (let1, sly) => {
    const W = stage(12, [1, 5]),
      own = W.p[1],
      p = W.p[5];
    W.act = () => {};
    home(W, 1);
    p.at = 'h1';
    [p.x, p.z] = W.around(p, LAND.HOMES[own.home].x, LAND.HOMES[own.home].z);
    p.at = own.home;
    delete W.act;
    if (let1) own.mem.let = { 5: { x: '빵', t: W.t - 30 } };
    W.put(own.home, '빵', [{ n: 4, made: [] }]);
    const like = M0(own, 5);
    p.plan = [grab('빵', 2, own.home, sly ? { sly: true } : {})];
    p.g.허기 = 95;
    for (let i = 0; i < 20 && p.plan.length; i++) W.act(p);
    const e = did(W, (e) => e.a === '잇기' && e.w === 5)[0];
    return {
      e,
      got: W.has('p5', '빵'),
      saw: own.mem.ev.find((v) => v.e.a === '잇기' && v.e.w === 5)?.e,
      less: M0(own, 5) < like,
      knows: p.mem.did.length,
    };
  };
  const M0 = (me, q) => me.mem.rel[q]?.like ?? 0;
  const a = f(0, 1),
    b = f(1, 0);
  for (const o of [a, b]) {
    ok.equal(o.got, 2);
    for (const k of ['sly', 'own', 'ok']) ok.ok(!(k in o.e), k);
  }
  ok.ok(a.saw?.sly && a.less && a.knows === 1, JSON.stringify(a.saw));
  ok.ok(!b.saw?.sly && !b.less && b.knows === 0);
});
test('허락 없이 집으려다 그 집 사람이 보고 있으면 손을 거두고, 몹시 주리면 그래도 집는다', () => {
  const f = (hungry, there) => {
    const W = alone(stage(12, there ? [1, 5] : [5])),
      p = W.p[5];
    delete W.look;
    if (there) home(W, 1);
    p.at = 'h1';
    [p.x, p.z] = W.around(p, LAND.HOMES.h1.x, LAND.HOMES.h1.z);
    p.g.허기 = hungry;
    W.put('h1', '빵', [{ n: 4, made: [] }]);
    play(W, p, [grab('빵', 2, 'h1', { sly: true })]);
    return W.has('p5', '빵');
  };
  ok.deepEqual([f(45, 1), f(45, 0), f(99, 1)], [0, 2, 2]);
});
test('씻는 것은 물 받을 것 앞에서 하고, 그것이 없는 데서도 씻긴다', async () => {
  const { OUTER } = await import('../sky/solid.js'),
    f = (inn) => {
      const W = alone(stage(12, [1])),
        q = inn ? home(W, 1) : at(W, 1, ...EMPTY);
      q.grime = 80;
      W.put('p1', '물', [{ n: 1, made: [] }]);
      play(W, q, [loose('물', 1, 'b1')]);
      return [q.grime, Math.min(...OUTER.filter((o) => o.wash).map((o) => Math.hypot(o.x - q.x, o.z - q.z))) < 0.9];
    };
  ok.deepEqual(f(1), [0, true]);
  ok.deepEqual(f(0), [0, false]);
});
test('훔치기라는 이름은 기록을 읽는 쪽에서만 붙는다', () => {
  const V = LAND.PEOPLE,
    w = V.findIndex((p) => p && p.home !== 1),
    e = { t: 900, w, a: '잇기', how: '쥠', x: '빵', n: 1, from: 'h1' },
    o = V.findIndex((p) => p && (p.home || 1) === 1),
    yes = { t: 880, w: o, a: '말', to: w, tone: '승낙', c: { a: '끊기', x: '빵', n: 1 } };
  ok.equal(labelOf(e, [e]).name, '훔치기');
  ok.notEqual(labelOf(e, [yes, e]).name, '훔치기');
  ok.notEqual(labelOf(e).name, '훔치기');
  ok.ok(steals([e], 0, V) && !steals([yes, e], 1, V));
});
test('일하는 자리에 놓은 것은 놓은 사람이 물건에 남는다. 남은 가려서 손대지 않을 뿐 막히지 않는다', () => {
  const ref = 's:화덕',
    f = (id, sly) => {
      const W = alone(stage(12, [1, 5])),
        q = at(W, 1, ...W.slot(W.p[1], ref));
      q.at = ref;
      W.put('p1', '채소', [{ n: 3, made: [] }]);
      const b = { ref };
      play(W, q, [loose('채소', 3, ref, { b })]);
      ok.equal(W.store[ref].채소[0].hand, 1);
      W.t += 10; /* 막 손대던 참은 지났다 */
      const p = id === 1 ? q : at(W, id, ...W.slot(W.p[id], ref));
      p.at = ref;
      p.g.허기 = 99;
      play(W, p, [grab('채소', 3, ref, { off: W.store[ref].채소[0].at, ...(sly ? { sly: true } : {}) })]);
      const e = did(W, (e) => e.a === '잇기' && e.w === id)[0];
      return [W.has('p' + id, '채소'), e?.back];
    };
  ok.deepEqual(f(1), [3, 1], '제가 놓은 것을 도로 집는다');
  ok.deepEqual(f(5), [0, undefined], '남의 것인 줄 알면 고르지 않는다');
  ok.deepEqual(f(5, 1), [3, undefined], '마음먹으면 집어진다');
});
test('건네려면 받는 사람이 깨어 있고, 손이 남고, 받을 마음이 있어야 한다', () => {
  const f = (g) => {
    const W = alone(stage(12, [1, 3])),
      q = at(W, 1, ...EMPTY),
      p = at(W, 3, EMPTY[0] + 1, EMPTY[1]);
    W.put('p1', '밀', [{ n: 2, made: [] }]);
    p.age = 30;
    g(p, W);
    play(W, q, [loose('밀', 2, 'p3')]);
    return W.has('p3', '밀');
  };
  ok.equal(
    f(() => {}),
    2,
  );
  ok.equal(
    f((p) => (p.sleep = 1)),
    0,
  );
  ok.equal(
    f((p, W) => W.put('p3', '통나무', [{ n: 2, made: [] }])),
    0,
  );
  ok.equal(
    f((p) => (p.mem.rel[1] = { like: -80, sore: 90, no: 0 })),
    0,
  );
});
test('먹여 주면 받은 사람이 삼키고, 놓아 버리면 땅에 떨어진다', () => {
  const W = alone(stage(12, [1, 3])),
    q = at(W, 1, ...EMPTY),
    p = at(W, 3, EMPTY[0] + 1, EMPTY[1]);
  p.down = true;
  p.sick = 70;
  p.g.목마름 = 90;
  W.put('p1', '물', [{ n: 1, made: [] }]);
  play(W, q, [loose('물', 1, 'm3')]);
  ok.ok(p.g.목마름 < 60);
  ok.deepEqual(
    did(W, (e) => ['끊기', '삼키기'].includes(e.a)).map((e) => [e.w, e.a, e.to, e.by]),
    [
      [1, '끊기', 'm3', undefined],
      [3, '삼키기', undefined, 1],
    ],
  );
  W.put('p1', '도끼', [{ n: 1, made: [] }]);
  play(W, q, [loose('도끼', 1)]);
  ok.equal(W.has('p1', '도끼'), 0);
  ok.ok(
    Object.values(W.store)
      .flatMap((B) => B.도끼 ?? [])
      .some((l) => l.fall && Math.hypot(l.at[0] - q.x, l.at[2] - q.z) < 1.2 && l.at[1] < 0.3),
  );
});
test('쥔 물을 기울이면 그 자리의 땅으로 흐르고, 손에서 없어진 만큼 땅에 있다', () => {
  const W = alone(stage(12, [1])),
    q = at(W, 1, ...EMPTY),
    was = W.sea.W.reduce((a, b) => a + b, 0),
    wet = () => W.sea.W.reduce((a, b) => a + b, 0) - was;
  W.put('p1', '물', [{ n: 4, made: [] }]);
  play(W, q, [posed('기울이기', null, { x: '물', n: 3 })]);
  ok.equal(W.has('p1', '물'), 1);
  const a = wet();
  ok.ok(a > 0);
  play(W, q, [posed('기울이기', null, { x: '물', n: 1 })]);
  ok.ok(Math.abs(wet() - (a * 4) / 3) < a * 0.02, `${a} ${wet()}`);
  W.put('p1', '물', [{ n: 1, made: [] }]);
  play(W, q, [posed('기울이기', null, { x: '물', xz: [q.x + 4, q.z] })]);
  ok.equal(W.has('p1', '물'), 1, '팔이 닿지 않는 데로는 못 붓는다');
});
test('볼일은 쪼그려 쉬는 동안 몸이 비우는 것이고, 앉아 쉬어서는 비지 않는다', () => {
  const f = (s) => {
    const W = alone(stage(12, [1])),
      q = home(W, 1);
    q.gut = 80;
    play(W, q, s('h1'), 40);
    return q.gut;
  };
  ok.ok(f((h) => squat(h, 4)) < 5);
  ok.equal(
    f((h) => sit(h, 12)),
    80,
  );
});
test('누워 쉬면 깊어져 잠들고, 앉아서는 잠들지 않는다. 덜리는 피로는 자세와 받침에서 나온다', () => {
  const f = (s, inn) => {
    const W = stage(23, [1]);
    W.sense = () => {};
    const q = inn ? home(W, 1) : at(W, 1, ...EMPTY);
    q.g.피로 = 60;
    q.wokeAt = W.t - 300; /* 갓 깬 사람이라 앉아서도 덜리는 피로가 있다 */
    W.set(q, { why: '시킴', s });
    for (let i = 0; i < 12; i++) W.act(q);
    const a = q.g.피로;
    for (let i = 0; i < 60; i++) W.body(q);
    return [!!q.sleep, a - q.g.피로];
  };
  const bed = f(lie('h1'), 1),
    floor = f(lie(null)),
    seat = f(sit(null, 200)),
    up = f([ease(200)]);
  ok.deepEqual([bed[0], floor[0], seat[0], up[0]], [true, true, false, false]);
  ok.ok(bed[1] > floor[1] && floor[1] > seat[1] && seat[1] > 0 && up[1] < 0, [bed, floor, seat, up].join(' / '));
});
test('밀친 세기만큼 다치고, 쥔 것으로 치면 그 무게와 날만큼 더 다친다', () => {
  const f = (size, x) => {
    const W = alone(stage(12, [1, 3])),
      q = at(W, 1, ...EMPTY),
      p = at(W, 3, EMPTY[0] + 1, EMPTY[1]);
    p.age = 30;
    if (x) W.put('p1', x, [{ n: 1, made: [] }]);
    play(W, q, [shove('p3', size, { with: x ?? null })]);
    ok.equal(did(W, (e) => e.a === '힘' && e.on === 'p3').length, 1);
    return p.sick;
  };
  const a = f(0.3),
    b = f(1),
    c = f(1, '도끼');
  ok.ok(a <= b && b < c && c > 20, `${a} ${b} ${c}`);
});
test('안아 주면 둘 다 덜 외롭고, 손을 풀면 이어진 것이 끊긴다', () => {
  const W = alone(stage(12, [1, 3])),
    q = at(W, 1, ...EMPTY),
    p = at(W, 3, EMPTY[0] + 1, EMPTY[1]);
  p.g.외로움 = q.g.외로움 = 50;
  W.set(q, { why: '시킴', s: [don('p3'), loose('p3', 1)] });
  ok.equal(W.do_join(q, q.plan.shift()), true);
  ok.equal(q.clasp, 'p3');
  ok.ok(p.g.외로움 < 25 && q.g.외로움 < 40);
  W.act(q);
  ok.equal(q.clasp, null);
});
test('잡힌 아이가 되쫓으면 잡은 아이는 달아난다. 제자리에서 번갈아 잡기만 하지 않는다', () => {
  const [i, j] = LAND.PEOPLE.map((p, i) => (p && p.age < 12 && p.age > 5 ? i : 0)).filter(Boolean),
    W = stage(11, [i, j]),
    a = at(W, i, ...EMPTY),
    b = at(W, j, EMPTY[0] + 3, EMPTY[1]);
  for (const q of [a, b]) {
    q.g.심심 = 95;
    q.mem.rel[q === a ? j : i] = { like: 60, sore: 0, no: -1e9 };
  }
  W.set(a, { why: '심심', key: '놀이', whom: j, s: [{ a: '이동', to: 'p' + j, run: 1 }, grab('p' + j, 1), loose('p' + j, 1)] });
  run(W, 30);
  const c = did(W, (e) => e.a === '잇기' && /^p/.test(e.x)).length,
    f = did(W, (e) => e.a === '이동' && e.after).length;
  ok.ok(c >= 2 && f >= c / 2, `잡음 ${c} 달아남 ${f}`); /* 잡히면 달아난다. 한 분 안에서는 되잡히기도 한다 */
});
test('줄을 매고 쥔 채로 저장했다 이으면 똑같이 산다', () => {
  const { W, q } = line(Object.keys(S).find((x) => S[x].mat.dens > 7000 && S[x].w < 3));
  for (const k of ['look', 'sense', 'speak', 'weather', 'gate']) delete W[k];
  W.p[1].clasp = W.ropes.at(-1).k;
  W.set(W.p[2], { why: '시킴', s: [...sit(null, 30)] });
  void q;
  const A = World.load(W.save()),
    n = W.base + W.log.length;
  ok.deepEqual(A.ropes, W.ropes);
  run(W, 240);
  run(A, 240);
  ok.equal(JSON.stringify(A.log), JSON.stringify(W.log.slice(n - W.base)));
  void posed;
});
