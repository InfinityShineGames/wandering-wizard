// 힘은 하나다: 무엇으로 · 무엇에 · 방향 · 크기. 같은 힘을 연장과 재질만 바꿔 주면 결과가 달라진다. 무엇이 되는지는 닿은 것의 재질이 정한다
import test from 'node:test';
import ok from 'node:assert/strict';
import fs from 'node:fs';
globalThis.LAND = 'sky';
const { stage, at, run, LAND, cellAt } = await import('./lawkit.js'),
  L = await import('../sky/land.js'),
  { ways } = await import('../sky/matter.js'),
  { prized } = await import('../sky/mind.js');
const DOWN = [0, -1, 0],
  PULL = [0, 0, -1],
  KNEAD = [0, -0.7, 0.7],
  src = (f) => fs.readFileSync(new URL('../sky/' + f, import.meta.url), 'utf8');
// 사람 하나를 그 자리에 세우고, 놓인 것과 쥔 것만 바꿔 같은 힘을 준다. 되기까지 걸린 시간(분)을 돌려준다. 하루(1440분)를 넘으면 안 되는 것이다
const push = (ref, lay, x, on, dir, { hot = 0, plot, size = 1, mins = 9 } = {}) => {
  const W = stage(10, [12]),
    q = at(W, 12, LAND.SPOTS[ref].x, LAND.SPOTS[ref].z),
    b = { ref };
  q.at = ref;
  if (plot) {
    const i = W.plots.findIndex((p) => p.own === q.home);
    Object.assign(W.plots[i], plot);
    b.i = i;
  }
  const h = W.heap(q, b);
  if (hot) Object.assign(h, { fire: 300, lit: 12 });
  for (const y in lay) W.put(ref, y, [{ n: lay[y], made: [], at: h.at, own: q.home, day: W.t }]);
  if (x) W.put('p12', x, [{ n: 1, made: [] }]);
  [q.x, q.z] = [h.at[0] + 0.6, h.at[2]];
  const s = { a: '힘', with: x, on, dir, size, b };
  q.plan = [s];
  q.why = '시험';
  let r;
  for (let i = 0; i < mins; i++) if ((r = W.do_force(q, s)) !== undefined) break;
  return { t: r === false || !q.doing ? (r === true ? 1 : Infinity) : q.doing.all, W, q, h, r };
};
const dig = (x, dir = DOWN, wet) => {
  const W = stage(10, [12]);
  run(W, 1);
  const q = at(W, 12, 1.6, 8.4),
    c = cellAt(1.6, 9);
  if (wet !== undefined) W.sea.damp = () => wet;
  if (x) W.put('p12', x, [{ n: 1, made: [] }]);
  const z0 = W.sea.z(c),
    s = { a: '힘', with: x, on: { xz: [1.6, 9] }, dir, size: 1, til: z0 - 40000 },
    sum = () => W.sea.cut.reduce((n, v) => n + v, 0) + (W.sea.lost ?? 0),
    all = sum();
  q.plan = [s];
  for (let i = 0; i < 40; i++) if (W.do_force(q, s) !== undefined) break;
  ok.equal(sum(), all, '흙은 늘거나 사라지지 않는다');
  return (z0 - W.sea.z(c)) / 1000; // cm
};

test('땅: 괭이로는 깊이 파이고, 도끼로는 서툴게 파이고, 맨손으로는 거의 안 파인다. 젖은 흙은 손으로도 판다', () => {
  const hoe = dig('괭이'),
    axe = dig('도끼'),
    hand = dig(null);
  ok.ok(dig('괭이', [1, -1, 0]) > 5, '당겨서 옆에 쌓는다');
  ok.ok(hoe > axe * 2.5 && axe > hand * 4 && hand < 2, `${hoe} ${axe} ${hand}`);
  ok.ok(dig(null, DOWN, 0.95) > hand * 5, '젖은 흙');
});
test('풀: 낫으로 가장 빨리 베이고, 도끼와 괭이로도 서툴게 베이고, 맨손으로는 안 된다', () => {
  const f = (x) => push('s:밀밭', {}, x, '밭', PULL, { plot: { sown: true, g: 100 } }).t,
    [a, b, c, d] = ['낫', '도끼', '괭이', null].map(f);
  ok.ok(a < b && b < c && c < d, `${a} ${b} ${c} ${d}`);
  ok.ok(c < Infinity, '괭이로도 벨 수는 있다');
  ok.ok(d > 1440, '맨손');
});
test('마른 나무: 도끼로 쪼개지고, 괭이로는 여러 배 걸리고, 망치와 맨손으로는 안 쪼개진다', () => {
  const f = (x) => push('s:장작터', { 통나무: 1 }, x, '통나무', DOWN).t,
    [a, b, c, d] = ['도끼', '괭이', '망치', null].map(f);
  ok.ok(a < 200 && b > a * 4 && b < Infinity, `${a} ${b}`);
  ok.ok(c > 1440 && d > 1440, `${c} ${d}`);
});
test('반죽: 맨손으로 뭉쳐지고, 도끼로는 갈라질 뿐이다', () => {
  const f = (x) => push('s:화덕', { 가루: 4, 물: 1 }, x, '가루', KNEAD).t;
  ok.ok(f(null) < 90);
  ok.ok(f('도끼') > 1440);
});
test('쇠: 달군 쇠는 망치에 눌리고 식은 쇠는 튕긴다. 달궈도 맨손으로는 안 된다', () => {
  const lay = { '무딘 도끼': 1, 쇠: 1 },
    f = (x, hot) => push('s:대장간', lay, x, '쇠', DOWN, { hot }).t;
  ok.ok(f('망치', 1) < 150, String(f('망치', 1)));
  ok.ok(f('망치', 0) > 1440, '식은 쇠');
  ok.ok(f(null, 1) > 1440, '맨손');
});
test('방향이 다르면 같은 연장도 듣지 않는다', () => {
  const f = (d) => push('s:장작터', { 통나무: 1 }, '도끼', '통나무', d).t;
  ok.ok(f(PULL) > f(DOWN) * 5);
});
test('약하게 치면 오래 걸린다. 크기가 절반이면 곱절보다 더 든다', () => {
  const f = (z) => push('s:장작터', { 통나무: 1 }, '도끼', '통나무', DOWN, { size: z }).t;
  ok.ok(f(0.5) > f(1) * 1.9);
});
test('서 있는 것은 단단함과 넓이로 받는다: 낟알은 돌 위에서 돌로 찧으면 부서지고, 흙 위에서는 땅에 박힌다. 자리 이름은 상관없다', () => {
  const stone = push('s:방앗간', { 밀: 7 }, '돌', '밀', DOWN).t,
    soil = push('s:광장', { 밀: 7 }, '돌', '밀', DOWN).t;
  ok.ok(stone < 1440 && soil > stone * 5, `돌 위 ${stone} 흙 위 ${soil}`);
  const mill = push('s:방앗간', { 밀: 7 }, null, '밀', PULL).t;
  ok.ok(mill < 260, `도는 돌짝 ${mill}`);
  ok.ok(push('s:장작터', { 밀: 7 }, null, '밀', PULL).t > 1440, '돌짝이 없으면 맨손으로는 못 간다');
});
test('쥐고 있지 않은 것으로는 힘을 줄 수 없다', () => {
  const { q, W, h } = push('s:장작터', { 통나무: 1 }, null, '통나무', DOWN);
  ok.equal(W.do_force(q, { a: '힘', with: '도끼', on: '통나무', dir: DOWN, size: 1, b: { ref: 's:장작터', at: h.at } }), false);
});

const know = (W, id, r, x, k) => {
  (W.p[id].mem.stock[r] ??= {})[x] = { n: k, t: W.t, top: k };
};
const { make } = await import('../sky/mind.js');
test('마음은 해 본 대로 고른다. 늘 쓰던 것이 없으면 닮은 것을 집고, 해 보고 안 들으면 그렇게 기억한다', () => {
  const W = stage(9, [18]),
    q = at(W, 18, -5.6, -3.4),
    w = ways().find((k) => k.out === '장작');
  q.at = 's:장작터';
  ok.equal(prized(q, w.name), '도끼');
  know(W, 18, 's:장작터', '통나무', 2);
  const plan = () => make(q, w, W.view(q, []), 1, 60)?.s.find((s) => s.a === '힘')?.with;
  ok.equal(plan(), '도끼');
  for (const r in q.mem.stock) for (const x of ['도끼', '무딘 도끼']) delete q.mem.stock[r][x];
  know(W, 18, 's:장작터', '무딘 도끼', 1);
  const next = plan();
  ok.equal(next, '무딘 도끼', '날이 닮은 것을 먼저 집어 본다');
  const { q: p } = push('s:장작터', { 통나무: 1 }, '망치', '통나무', DOWN, { mins: 14 });
  ok.ok(p.mem.how[w.name].t.망치 < 0.05, JSON.stringify(p.mem.how[w.name]));
});
test('불은 뜨거운 것에서 온다: 불씨가 있으면 대기만 하고, 죽었으면 마른 나무를 비벼 낸다. 젖은 나무는 비벼도 안 붙는다', () => {
  const f = (live, wet) => {
    const W = stage(10, [12]),
      ref = 's:화덕',
      q = at(W, 12, -6.4, 2.2),
      b = { ref };
    q.at = ref;
    W.ember = { [ref]: live ? W.t + 100 : 0 };
    const h = W.heap(q, b);
    W.put(ref, L.FUEL, [{ n: 1, made: [], at: h.at, own: q.home, day: W.t, wet }]);
    W.put('p12', L.FUEL, [{ n: 1, made: [] }]);
    const touch = { a: '잇기', how: '얹음', hot: 1, b },
      rub = { a: '힘', with: L.FUEL, on: L.FUEL, dir: [0, 0, 1], size: 1, b };
    const go = (s) => {
      q.plan = [s];
      let r;
      for (let i = 1; i <= 45; i++) if ((r = s.a === '힘' ? W.do_force(q, s) : W.do_join(q, s)) !== undefined) return r ? i : 0;
      return 0;
    };
    return [go(touch), h.fire > 0 ? 0 : go(rub), h.fire > 0];
  };
  const a = f(1, 0),
    b = f(0, 0),
    c = f(0, 0.6);
  ok.ok(a[0] > 0 && a[0] < 8 && a[2], String(a));
  ok.ok(b[0] === 0 && b[1] > a[0] && b[2], String(b));
  ok.ok(!c[2], String(c));
});
test('엔진 파일에 힘의 이름이 없다. 자료에도 힘의 이름표와 자리 표가 없다', () => {
  const N = ['섞음', '누름', '침', '팜', '벰', '후림', '벼림', '치댐', '거둠', '이음', '품', '엮음', '불', '던짐', '얹음', '열', '절로'];
  for (const f of ['world', 'mind', 'matter', 'force', 'stuff', 'heat', 'needs', 'feel', 'land', 'keep']) {
    const s = src(f + '.js')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/[^\n]*/g, '');
    for (const n of N) if (n !== '얹음') ok.ok(!s.includes(`'${n}'`), `${f} ${n}`);
    ok.ok(!/\b(FORCE|TOOLS|LIGHT)\b/.test(s), f);
  }
  for (const l of ['sky', 'hill', 'river', 'brook']) ok.ok(!/\b(FORCE|TOOLS)\b/.test(src(`lands/${l}.js`)), l);
  for (const r of L.TURNS) ok.ok(!('by' in r), JSON.stringify(r.of ?? r.on));
});
// ---- 이어지는 것: 하다 말고, 거들고, 무뎌지고, 보고 배우고, 저장했다 잇는다
const { World } = await import('./lawkit.js');
const reap = (ids = [12]) => {
  const W = stage(9, ids),
    q = at(W, 12, 19.5, 2),
    i = W.plots.findIndex((p) => p.own === q.home);
  q.at = 's:밀밭';
  Object.assign(W.plots[i], { sown: true, g: 100 });
  W.know(q);
  const w = ways().find((k) => k.r.on === '밭' && k.goods),
    k = make(q, w, W.view(q, W.look(q)), 1, 60);
  W.set(q, { ...k, v: 999 });
  return { W, q, w, i };
};
const count = (W, x) => Object.keys(W.store).reduce((n, r) => n + W.has(r, x), 0) + W.p.reduce((n, p) => n + (p ? W.has('p' + p.id, x) : 0), 0);
test('하다 말아도 쥔 연장은 집어 온 데로 돌아간다', () => {
  const { W, q } = reap(),
    n = count(W, '낫');
  run(W, 60, () => q.doing?.n > 5);
  ok.ok(W.has('p12', '낫') === 1, '손에 쥐고 한다');
  W.stop(q);
  run(W, 240, () => W.has('p12', '낫') < 1);
  ok.equal(W.has('p12', '낫'), 0);
  ok.equal(W.has('s:밀밭', '낫'), n);
});
test('둘이 하면 빨라진다. 연장이 없는 사람도 붙들어 준다', () => {
  const f = (two) => {
    const { W, q } = reap(two ? [12, 13] : [12]);
    run(W, 40, () => q.doing);
    if (two) {
      const o = at(W, 13, q.x + 0.5, q.z + 0.5);
      o.at = q.at;
      const d = q.doing;
      W.set(o, {
        why: '정',
        whom: 12,
        v: 999,
        s: [{ a: '힘', with: null, on: d.s.on, dir: d.s.dir, size: 1, aid: 12, b: { ref: d.at, at: d.spot, i: d.i } }],
      });
    }
    const t = W.t;
    run(W, 400, () => W.log.some((e) => e.a === '바꿈' && e.w === 12));
    const e = W.log.find((k) => k.a === '바꿈' && k.w === 12);
    return [W.t - t, e?.by ?? []];
  };
  const [a] = f(0),
    [b, by] = f(1);
  ok.ok(b < a * 0.92, `${a} ${b}`);
  ok.deepEqual(by, [13]);
});
test('쓰다 무뎌진 것은 무딘 채로 제자리에 놓인다. 수는 줄지 않는다', () => {
  const { W, q } = reap(),
    n = count(W, '낫');
  const pick = W.pick;
  W.pick = function (m, k, w) {
    return k === 92 ? 0 : pick.call(this, m, k, w);
  };
  run(W, 400, () => q.why !== '살림' || !q.plan.length);
  ok.equal(count(W, '낫'), n - 1);
  ok.equal(count(W, '무딘 낫'), 1);
  ok.equal(W.has('p12', '무딘 낫'), 0, '들고 가지 않는다');
});
test('곁에서 본 아이는 무엇으로 어떻게 하는지 안다', () => {
  const { W, q, w } = reap([12, 14]),
    kid = at(W, 14, 17.4, 2);
  kid.at = 's:밀밭';
  const name = w.name;
  ok.equal(kid.mem.how?.[name], undefined);
  run(W, 60, () => {
    W.set(kid, { why: '쉼', v: 999, s: [{ a: '쉼', pose: '앉기', n: 9999 }] });
    return q.doing?.n > 2;
  });
  ok.ok(kid.mem.how?.[name]?.t.낫 > 0.4, JSON.stringify(kid.mem.how));
});
test('일하는 가운데 저장했다 이어도 한 줄도 다르지 않다', () => {
  const { W, q } = reap();
  run(W, 60, () => q.doing?.n > 20);
  const A = World.load(W.save());
  A.weather = W.weather;
  A.gate = W.gate;
  const n = W.log.length;
  run(W, 200);
  run(A, 200);
  ok.equal(JSON.stringify(A.log), JSON.stringify(W.log.slice(n)));
});
