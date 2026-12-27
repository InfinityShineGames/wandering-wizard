// 순서는 어디에도 적혀 있지 않다: 바라는 것과 지금 보이는 것에서 다음 하나가 나온다. 사람 한둘을 세우고 짧게 흘린다
import test from 'node:test';
import ok from 'node:assert/strict';
import fs from 'node:fs';
await import('./lawland.js');
const { stage, at, home, run, pit, S, J, D, LAND, World, cellAt } = await import('./lawkit.js'),
  { siteOf } = await import('../sky/shell.js'),
  { digs } = await import('../sky/stuff.js'),
  sum = (W) => W.sea.cut.reduce((a, b) => a + b, 0) + (W.sea.lost ?? 0),
  now = (W) => W.base + W.log.length,
  did = (W, f, i = 0) => W.log.filter((e) => e.i >= i && f(e));
const know = (W, id, r, x, n) => {
    W.put(r, x, [{ n, made: [] }]);
    (W.p[id].mem.stock[r] ??= {})[x] = { n: W.has(r, x), t: W.t, top: n };
  },
  calm = (q) => Object.assign(q.g, { 허기: 5, 목마름: 5, 피로: 5, 추움: 0, 외로움: 0, 심심: 0, 신심: 0 }),
  all = (W, x) =>
    Object.keys(W.store).reduce((n, r) => n + W.has(r, x), 0) +
    W.p.reduce((n, q) => n + (q ? W.has('p' + q.id, x) : 0), 0) +
    (W.frames ?? []).reduce((n, f) => n + f.parts.filter((q) => q.x === x).length, 0) +
    (W.loads ?? []).filter((o) => o.x === x).length;
const SKY = new URL('../sky/', import.meta.url),
  ENGINE = fs
    .readdirSync(SKY)
    .filter((f) => f.endsWith('.js') && !/^(voice|names|labels|book|trail|ui|thingsui|tryui|scenes|strict|span_words|look)\.js$/.test(f));
test('순서를 통째로 하던 여섯과 그 표시가 엔진에 없다. 일의 이름도, 몇 번째인지도 없다', () => {
  for (const f of ENGINE) {
    const s = fs
      .readFileSync(new URL(f, SKY), 'utf8')
      .replace(/\/\/.*$/gm, '')
      .replace(/\/\*[\s\S]*?\*\//g, '');
    for (const n of [
      /do_bury/,
      /do_span/,
      /do_bail/,
      /do_dig\b/,
      /do_raise/,
      /\btote/,
      /\.towed\b/,
      /\bs\.(bury|span|bail|ditch|raise|pair)\b/,
      /\b(span|ditch|bail|bury): (k|ck|1|\+q)/,
      /(JOIN|WATER|J)\.as\b/,
      /\bphase\b|\bstage\b/,
    ])
      ok.ok(!n.test(s), `${f} ${n}`);
  }
});
// 막 겪은 사람 하나: 방에 물이 들었던 집
const wet = (h = 9, ids = [1]) => {
  const W = stage(h, ids),
    q = home(W, 1),
    H = LAND.HOMES.h1;
  (q.mem.flood ??= {}).h1 = { n: 3, t: W.t, d: 0.08, side: [-1, 0], out: [H.x - 4, H.z], low: [], lows: {} };
  q.mem.irk = { '~h1': { n: 6, t: W.t } };
  calm(q);
  return W;
};
test('같은 땅에 힘 주기에서 도랑도 무덤도 둑도 나온다. 흙은 늘거나 사라지지 않는다', () => {
  {
    const W = wet(),
      i = now(W);
    run(W, 90, () => {
      calm(W.p[1]);
      return did(W, (e) => e.dug, i).length > 7;
    });
    const L = did(W, (e) => e.a === '힘', i);
    ok.ok(L.length > 3 && L.every((e) => e.dir), '도랑');
    ok.ok(W.sea.cut.some((v) => v < -5000) && W.sea.cut.some((v) => v > 2000));
    ok.equal(sum(W), 0);
  }
  {
    const W = stage(10, [1, 3]),
      q = at(W, 1, -8, -5),
      d = at(W, 3, -7, -5);
    W.die(d, null, '머리');
    W.look(q);
    q.mem.gone = { ...(q.mem.gone ?? {}), 3: W.t };
    (q.mem.body ??= {})[3] = [d.x, d.z, W.t];
    const i = now(W);
    run(W, 400, () => {
      calm(q);
      return d.buried;
    });
    ok.ok(d.buried, '무덤');
    const L = did(W, (e) => e.w === 1 && ['잇기', '끊기', '힘', '이동'].includes(e.a), i);
    ok.ok(L.some((e) => e.a === '힘') && L.some((e) => e.a === '잇기' && e.x === 'p3') && L.some((e) => e.a === '끊기' && e.x === 'p3'));
    ok.equal(sum(W), 0);
    ok.ok(Math.max(...W.sea.cut) < 3000 && Math.min(...W.sea.cut) > -3000, '판 흙은 도로 덮였다');
  }
  {
    const W = stage(10, [1]),
      q = at(W, 1, -7, -5),
      c = cellAt(-6.5, -4),
      tool = Object.keys(S).sort((a, b) => digs(b) - digs(a))[0],
      L = [];
    W.put('p1', tool, [{ n: 1, made: [] }]);
    for (const u of [-1, 0, 1])
      L.push({
        a: '힘',
        with: tool,
        on: { xz: [-6.5 + u * 0.5, -4.5] },
        dir: [0, -0.5, 0.5],
        size: 1,
        til: W.sea.z(cellAt(-6.5 + u * 0.5, -4.5)) - 20000,
      });
    W.set(q, { why: '심심', s: L });
    run(W, 120, () => !q.plan.length);
    ok.ok(W.sea.cut[c] > 15000, '둑');
    ok.equal(sum(W), 0);
  }
});
// 화덕이 비에 젖는 것이 싫은 사람 하나와, 집에 있는 장대 · 억새 · 끈
const cook = (cords) => {
    const W = stage(8, [1]),
      q = home(W, 1);
    delete W.store.h1[J.cord.x];
    know(W, 1, 'h1', J.rod.x, 16);
    know(W, 1, 'h1', J.mat.x, 40);
    if (cords) know(W, 1, 'h1', J.cord.x, cords);
    else q.mem.stock.h1[J.cord.x] = { n: 0, t: W.t };
    q.sk[J.key] = 0.5;
    q.mem.irk = { 's:화덕': { n: 6, t: W.t } };
    calm(q);
    return W;
  },
  roof = (W) => W.frames?.find((f) => f.k === 's:화덕'),
  keep = (W) => () => {
    calm(W.p[1]);
    return !!roof(W)?.done;
  };
test('짓다가 끈이 떨어지면 꼬아 와서 하던 데서 이어 한다', () => {
  const W = cook(6),
    i = now(W);
  run(W, 900, keep(W));
  const f = roof(W),
    t = f.parts.map((q) => q.up);
  ok.ok(f.done, `조각 ${f.parts.length}`);
  const made = did(W, (e) => e.a === '바꿈' && e.out === J.cord.x && !e.raise, i).map((e) => e.t);
  ok.ok(made.length > 0 && t.some((v) => v < made[0]) && t.some((v) => v > made[0]), '끈을 꼬기 앞뒤로 조각이 놓였다');
  ok.ok(!f.parts.some((q) => q.sheet && !(q.ties > 0)));
  ok.ok(!JSON.stringify(W.p[1].goal ?? {}).match(/step|phase|stage/));
});
test('도중에 누가 조각을 치우면 다시 보고 그것부터 메운다', () => {
  const W = cook(40);
  let took = 0;
  run(W, 900, () => {
    calm(W.p[1]);
    const f = roof(W);
    if (!took && f?.parts.length === 5) {
      const j = f.parts.findLastIndex((q, i) => !f.parts.some((o) => o.rests.includes(i)));
      took = f.parts[j].a.join();
      W.loosen(f, j, null);
    }
    return !!f?.done;
  });
  const f = roof(W);
  ok.ok(took && f.done);
  ok.equal(f.parts.length, W.p[1].mem.pic['s:화덕'].parts.length);
});
test('다 지은 것에서 손을 떼도 서 있고, 매지 않고 손을 떼면 떨어진다', () => {
  const W = stage(10, [1]),
    q = at(W, 1, -7, -4.4),
    put = (x, a, b, o) => ({ a: '끊기', x, n: 1, to: { k: 'n:-7,-5', q: { x, r: J.rod.r, a, b, rests: [], from: [-7, -4.4], ...o }, on: [] } }),
    P = (deep) => put(J.rod.x, [-7, -deep, -5], [-7, 2, -5], { post: 1, deep });
  W.put('p1', J.rod.x, [{ n: 1, made: [] }]);
  siteOf('n:-7,-5');
  const push = (til) => ({ a: '힘', with: null, on: P(0.4).to, dir: [0, -1, 0], size: 1, til }),
    n0 = all(W, J.rod.x),
    f = (til) => {
      W.set(q, { why: '심심', s: [P(0.4), push(til), { a: '쉬기', n: 8 }] });
      run(W, 90, () => (calm(q), !q.plan.length));
      return W.frames?.find((o) => o.k === 'n:-7,-5')?.parts.length ?? 0;
    };
  ok.equal(f(0.05), 0, '얕게 박고 손을 떼면 넘어진다');
  ok.equal(all(W, J.rod.x), n0);
  W.put('p1', J.rod.x, [{ n: 1, made: [] }]);
  ok.equal(f(0.4), 1);
});
test('두 사람이 같은 들보를 저마다 쥐면 들리고, 옮기다 한 사람이 놓으면 그쪽이 떨어진다. 함께 들기라는 상태는 없다', () => {
  const W = stage(10, [1, 2]),
    a = at(W, 1, -9.6, -5),
    b = at(W, 2, -7.6, -5),
    x = J.big.x;
  W.put('s:널터', x, [{ n: 1, made: [], day: W.t, P: [[-8.6, 0.08, -5.6, 1, 0]] }]);
  a.at = b.at = 's:널터';
  const n0 = all(W, x),
    grip = { a: '잇기', how: '쥠', x, n: 1, from: 's:널터' },
    wait = (n) => ({ a: '쉬기', n });
  W.set(a, { why: '심심', s: [grip, wait(6), { a: '이동', xz: [-2, -2], r: 1 }, wait(30)] });
  W.set(b, { why: '정', s: [wait(3), grip, wait(14)] });
  run(W, 2);
  ok.ok(a.grip && !a.grip.up, '혼자서는 못 든다');
  run(W, 5);
  ok.ok(a.grip.up && b.grip === a.grip, '둘이 쥐면 들린다');
  const z = [b.x, b.z];
  run(W, 7);
  ok.ok(b.grip && Math.hypot(b.x - z[0], b.z - z[1]) > 1, '쥔 사람은 따라온다');
  const L = a.grip,
    e = L.by[2];
  run(W, 12, () => !b.grip);
  run(W, 1);
  ok.ok(a.grip === L && !L.up && L[e][1] < 0.5 && L[L.by[1]][1] > L[e][1] + 0.3, '놓은 쪽이 기운다');
  ok.ok(W.log.some((q) => q.a === '떨어짐' && q.x === x && q.w === 2));
  W.stop(a);
  ok.equal(all(W, x), n0);
  ok.equal(W.loads.length, 0);
});
test('사람을 드는 것도 같다: 둘이 쥐면 빨라지고, 앞사람이 놓으면 내려진다', () => {
  const far = (n) => {
    const W = stage(10, [1, 2, 3]),
      a = at(W, 1, -9, -5),
      b = at(W, 2, -8.6, -5.6),
      d = at(W, 3, -8.4, -5);
    Object.assign(d, { down: true, sick: 80, pose: '눕기' });
    const up = { a: '잇기', how: '얹음', x: 'p3', n: 1 },
      w = { a: '쉬기', n: 40, x: 'p3' };
    W.set(a, { why: '걱정', s: [up, { a: '쉬기', n: 2 }, { a: '이동', xz: [2, -9], r: 1 }, w] });
    if (n > 1) W.set(b, { why: '걱정', s: [up, w] });
    else W.set(b, { why: '쉼', s: [{ a: '쉬기', n: 99 }] });
    run(W, 8);
    const r = Math.hypot(d.x + 8.4, d.z + 5);
    ok.equal(d.carried, 1);
    W.stop(b);
    W.set(a, { why: '쉼', s: [{ a: '쉬기', n: 9 }] });
    run(W, 2);
    ok.equal(d.carried, 0);
    return r;
  };
  const one = far(1),
    two = far(2);
  ok.ok(two > one * 1.15, `${one} ${two}`);
});
test('도와 달라는 것은 말이다. 들은 사람은 제 마음에 따라 와서 쥔다', () => {
  const f = (like) => {
    const W = stage(10, [1, 3]),
      a = at(W, 1, -9.6, -5),
      b = at(W, 3, -8.8, -4.4),
      x = J.big.x;
    W.put('s:널터', x, [{ n: 1, made: [], day: W.t, P: [[-8.6, 0.08, -5.6, 1, 0]] }]);
    a.at = b.at = 's:널터';
    b.mem.rel[1].like = like;
    b.t = { ...b.t, 인정: like > 0 ? 0.6 : 0 };
    W.set(a, {
      why: '심심',
      s: [
        { a: '말', to: 3, loud: 0.5, c: { w: 1, want: { w: 3, a: '잇기', how: '쥠', x, from: 's:널터' } } },
        { a: '잇기', how: '쥠', x, n: 1, from: 's:널터' },
        { a: '쉬기', n: 60 },
      ],
    });
    run(W, 40, () => (calm(a), calm(b), a.grip?.up));
    return [!!b.grip, did(W, (e) => e.a === '말' && e.w === 3 && e.c.will).length];
  };
  ok.deepEqual(f(70), [true, 1]);
  ok.deepEqual(f(-60), [false, 0]);
});
test('방에 고인 물은 그릇에 담기는 만큼 떠서 문밖에 기울인다. 그릇이 크면 많이 뜬다', () => {
  const f = (x) => {
    const W = stage(10, [1]),
      q = home(W, 1),
      H = LAND.HOMES.h1;
    for (const y in S)
      if (S[y].holds > 0) {
        delete W.store.h1[y];
        if (q.mem.stock.h1[y]) q.mem.stock.h1[y].n = 0;
      }
    for (const y in W.store.h1) if (S[y].soak) delete W.store.h1[y];
    if (x) know(W, 1, 'h1', x, 1);
    for (let u = -1.5; u <= 1.5; u += 0.5) for (let v = -1; v <= 1; v += 0.5) W.sea.W[cellAt(H.x + u, H.z + v)] = 6000;
    W.sea.live = 1;
    W.floods();
    const i = now(W);
    run(W, 40, () => (calm(q), false));
    const L = did(W, (e) => e.w === 1 && e.pose === '기울이기', i);
    return [Math.max(0, ...L.map((e) => e.L)), L.filter((e) => e.L < 0).length, did(W, (e) => e.a === '힘' && e.wet, i).length];
  };
  const V = Object.keys(S)
      .filter((x) => S[x].holds > 0)
      .sort((a, b) => S[b].holds - S[a].holds),
    a = f(V[0]),
    b = f(V.at(-1)),
    c = f(null);
  ok.ok(a[0] <= S[V[0]].holds + 0.06 && b[0] <= S[V.at(-1)].holds + 0.06 && a[0] > b[0], JSON.stringify([a, b]));
  ok.ok(a[1] > 0 && b[1] > 0);
  ok.ok(c[0] === 0 && c[2] > 0, '그릇이 없으면 손으로 쓸어 낸다');
});
test('하던 도중에 저장했다 이으면 똑같이 이어 한다', () => {
  const W = cook(12);
  run(W, 260, () => (calm(W.p[1]), false));
  ok.ok(roof(W)?.parts.length > 0);
  const B = World.load(W.save()),
    n = W.log.length,
    tail = (w) => (w === W ? w.log.slice(n) : w.log).map((e) => [e.t, e.w, e.a, e.x ?? e.out, e.to, e.how]);
  for (const w of [W, B]) {
    w.weather = () => {};
    w.gate = () => {};
    run(w, 160);
  }
  ok.ok(tail(W).length > 8);
  ok.deepEqual(tail(B), tail(W));
  ok.equal(JSON.stringify(roof(B)), JSON.stringify(roof(W)));
});
test('덮은 것이 새면 높은 쪽을 떠받쳐 올린다: 얹힌 것이 함께 기울고, 느슨해진 데를 다시 두른다. 조각은 그대로다', () => {
  const W = cook(60),
    q = W.p[1],
    k = 's:화덕';
  q.sk[J.key] = 0;
  q.mem.craft = { tilt: 0.12, deep: 0.5, turns: 2 };
  run(W, 1500, keep(W));
  const f = roof(W);
  ok.ok(f.done);
  const n = f.parts.length,
    t = f.tilt,
    y = f.parts.filter((o) => o.sheet).map((o) => o.a[1]);
  f.drip = W.t;
  q.mem.craft.tilt = 0.38;
  q.mem.irk[k] = { n: 6, t: W.t };
  const i = now(W);
  f.done && run(W, 400, () => (calm(q), did(W, (e) => e.a === '지음' && e.s === '고침', i).length));
  ok.ok(did(W, (e) => e.a === '지음' && e.s === '고침', i).length, '고쳤다');
  ok.ok(f.tilt > t + 0.2, `${t} ${f.tilt}`);
  ok.equal(f.parts.length, n);
  ok.ok(did(W, (e) => e.a === '힘' && e.dir[1] > 0, i).length > 0 && did(W, (e) => e.a === '잇기' && e.how === '두름', i).length > 0);
  ok.equal(did(W, (e) => e.sit === 'off', i).length, 0, '풀지 않았다');
  ok.ok(f.parts.filter((o) => o.sheet).some((o, j) => o.a[1] > y[j] + 0.05));
});
test('헐린 벽은 흙을 한 짐씩 져다 쌓는다. 쌓은 만큼이 그대로 남아 다른 사람이 이어 쌓는다', () => {
  const W = stage(8, [1, 2]),
    k = 'u:h2',
    H = LAND.HOMES.h2,
    f = W.houseAt('h2'),
    j = f.parts.findIndex((o) => o.wall),
    x = f.parts[j].x,
    n = f.parts.length;
  W.gives(f, { i: j, q: f.parts[j], how: '부러짐', by: 'hit', k: 'break', F: 0 }, [], 0, null, null);
  ok.equal(f.parts.length, n - 1);
  W.put(k, x, [{ n: 90, made: [] }]);
  const go = (id, m, stop) => {
    const q = at(W, id, H.x + 3.4, H.z);
    q.mem.irk = { [k]: { n: 8, t: W.t } };
    run(W, m, () => (calm(q), stop?.()));
    W.stop(q);
    q.mem.irk = {};
  };
  go(1, 260);
  const o = f.parts.find((p) => p.grow !== undefined);
  ok.ok(o && o.grow > 3 && o.b[1] < f.parts.find((p) => p.wall && p !== o).b[1] - 0.2, '반쯤 쌓였다');
  const h = o.grow;
  W.p[1].away = 1;
  go(2, 700, () => o.grow === undefined || o.grow > h + 5);
  ok.ok(o.grow === undefined || o.grow > h + 5, `${h} → ${o.grow}`);
});
test('물길 가운데 쌓인 것을 걷으면 던진 쪽에 쌓인다. 부피는 그대로다', () => {
  const W = stage(8, [1]),
    q = at(W, 1, D.mid(2) - 5, 2),
    C = new Set();
  for (let x = D.mid(2) - 2.4; x < D.mid(2) + 2.4; x += 0.25) for (let z = 1; z < 3; z += 0.5) C.add(cellAt(x, z));
  W.running();
  W.heapIn([...C], '돌', 900);
  W.courses();
  W.staked();
  q.mem.deep = { k: 'c:w:2', z: 2, t: W.t, d: 1, v: 1 };
  q.mem.irk = { 'c:w:2': { n: 8, t: W.t } };
  q.mem.craft = { vent: 1 };
  const v = W.volume() + 0,
    n = W.clogs(2),
    st = () => Object.keys(W.store).reduce((a, r) => a + W.has(r, '돌'), 0),
    s0 = st();
  run(W, 200, () => (calm(q), W.clogs(2) < n - 0.3));
  ok.ok(W.clogs(2) < n - 0.3, `${n} ${W.clogs(2)}`);
  ok.ok(Math.abs(W.volume() + (st() - s0) * S.돌.vol - v) < 1e-6);
});
test('이은 사건은 모두 사람 말로 읽힌다', async () => {
  const { labelOf } = await import('../sky/labels.js'),
    { sentence } = await import('../sky/voice.js'),
    W = stage(8, [1, 2, 3]),
    i = now(W);
  home(W, 1);
  home(W, 2);
  W.p[1].mem.irk = { 's:화덕': { n: 6, t: W.t } };
  know(W, 1, 'h1', J.rod.x, 9);
  know(W, 1, 'h1', J.cord.x, 20);
  run(W, 200);
  for (const e of did(W, () => true, i)) {
    const s = e.a === '말' ? sentence(e) : labelOf(e).text;
    ok.ok(s && !/undefined|NaN|null|\[obj/.test(s), JSON.stringify(e) + ' ' + s);
  }
});
