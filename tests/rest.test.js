// 놓인 것의 물리와 그것을 겪은 사람. 정확한 시각이 아니라 무엇이 무엇 때문에 달라지는지를 본다
globalThis.LAND = 'river'; import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const { Phys, makeBody } = await import('../sky/phys.js'), { start, bodyOf, CLOTH } = await import('../sky/rest.js'), { World } = await import('../sky/world.js'), { trail, find } = await import('../sky/trail.js');
const REF = Object.keys(CLOTH)[0], C = CLOTH[REF], on = (L, wind = null) => start({ ref: REF, P: null, on: [1, 1, 1, 1], wind, B: L.map(([x, dx, dz, up = 0.12], i) => [String(i), x, [C.at[0] + dx, C.at[1] + up, C.at[2] + dz], [0, 0, 0, 1], [0, 0, 0]]) }).settle(8), up = (b) => b.p[1] > C.at[1] * 0.42, land = (x, at, o) => { const p = new Phys(o); p.add(makeBody(x, bodyOf(x), at)); return p.settle(5); };
test('천은 빵을 받치고 돌은 받치지 못한다. 무게 말고는 다른 것이 없다', () => {
  assert.ok(on([['빵', 0.2, 0]]).B.every(up)); for (const [dx, dz] of [[0, 0], [0.4, 0.1], [-0.4, -0.1], [0.2, -0.15]]) assert.ok(!up(on([['돌', dx, dz]]).B[0]), `돌 ${dx} ${dz}`);
  const f = on([['빵', -0.4, 0], ['돌', 0.3, 0]]); assert.ok(!up(f.B[1]));
});
test('짐이 늘수록 매듭이 받는 힘이 커지고, 넘으면 풀린다', () => { const F = (L) => Math.max(...on(L).cloth.ties.map((t) => (t.on ? t.f : 99))); const a = F([]), b = F([['빵', 0, 0]]), c = F([['빵', -0.4, 0], ['빵', 0, 0], ['빵', 0.4, 0]]); assert.ok(a < b && b < c, `${a} ${b} ${c}`); });
test('둥근 것은 비탈을 구르고 납작한 것은 멈춘다', () => { const g = { ground: (x) => (x > 0 ? 0 : x * 0.35), top: 9 }; assert.ok(land('열매', [-0.3, 0.1, 0], g).B[0].p[0] < -2); assert.ok(land('그릇', [-0.3, 0.1, 0], g).B[0].p[0] > -0.8); });
test('높은 데서 떨어진 달걀과 그릇은 깨지고, 살며시 놓으면 멀쩡하다', () => { for (const x of ['달걀', '그릇']) { assert.ok(land(x, [0, 1, 0]).ev.some((e) => e.s === '깨짐'), x); assert.ok(!land(x, [0, bodyOf(x).size.at(x === '달걀' ? 0 : 1) + 0.02, 0]).ev.length, x); } assert.ok(!land('돌', [0, 1, 0]).ev.length); });
test('바람은 가벼운 것을 날리고, 돌로 누른 것은 덜 날린다', () => { const w = { v: 11, d: [0.8, 0.6], seed: 1 }; assert.ok(on([['마른 나물', 0, 0], ['마른 나물', 0.3, 0.1]], w).B.some((b) => !up(b))); assert.ok(up(on([['자갈', 0, 0]], w).B[0])); });
test('같은 처음이면 끝도 똑같다', () => { const a = on([['빵', -0.4, 0], ['돌', 0.3, 0]]), b = on([['빵', -0.4, 0], ['돌', 0.3, 0]]); assert.deepEqual(a.B.map((q) => [q.p, q.q]), b.B.map((q) => [q.p, q.q])); });
test('몸들은 서로 파고들지 않는다', () => { const p = new Phys({}); for (let i = 0; i < 6; i++) p.add(makeBody(i, bodyOf('빵'), [0.02 * i, 0.1 + i * 0.16, 0])); p.settle(6); for (const a of p.B) for (const b of p.B) if (a !== b) assert.ok(Math.hypot(...a.p.map((v, i) => v - b.p[i])) > 0.09); });
const W = new World(4); const L = []; for (let i = 0; i < 1440 * 9; i++) { W.step(); if (i % 60 === 0) for (const p of W.p) if (p) assert.ok(Number.isFinite(p.x + p.z), `${p.id} 자리`); while (L.length < W.base + W.log.length) L.push(W.log[L.length - W.base]); }
test('마을에서 저절로: 무거운 것을 널다 떨어뜨리고, 본 사람은 그것을 다시 널지 않는다', () => {
  const F = L.filter((e) => e.a === '떨어짐' && e.how === '무게'); assert.ok(F.length >= 2); const know = {}; for (const e of L) { if (e.a === '앎' && (e.how === '못 버팀' || e.how === '못 버틴다고 들음')) know[e.w + e.x] ??= e.i; if (e.a === '떨어짐' && e.how === '무게' && e.w) assert.ok(!(know[e.w + e.x] < e.i - 400), `${e.w} ${e.x} 알고도 또`); }
  assert.ok(L.some((e) => e.a === '바꿈' && e.p === '천 매기'));
});
test('떨어진 것은 사라지지 않고 떨어진 자리에 있다', () => { const S = W.store[REF] ?? {}; for (const x in S) for (const l of S[x]) if (l.q) { assert.ok(l.at.every(Number.isFinite)); assert.ok(trail(l).some((h) => /떨어졌|날렸/.test(h.text))); assert.equal(find(W, l.k).l, l); } });
test('보관했다 다시 열어도 똑같이 산다', () => { const a = World.load(W.save()), n = W.base + W.log.length; for (let i = 0; i < 1500; i++) { a.step(); W.step(); } const cut = (w) => w.log.slice(n - w.base); assert.equal(JSON.stringify(cut(a)), JSON.stringify(cut(W))); assert.equal(JSON.stringify(a.linen), JSON.stringify(W.linen)); });
test('마을 하나가 다른 마을의 천을 건드리지 않는다', () => { const A = new World(23); while (A.t < 1200) A.step(); const O = new World(1); while (O.t < 1200) O.step(); const B = new World(23); while (B.t < 1200) B.step(); assert.equal(JSON.stringify(A.log), JSON.stringify(B.log)); assert.ok(!A.linen || A.linen !== B.linen); });
test('물리는 이름도 사람도 모른다', () => { const s = fs.readFileSync(new URL('../sky/phys.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, ''); assert.ok(!/돌|빵|천'|STUFF|land\.js|Math\.(sin|cos|pow|random|hypot)|\*\*/.test(s)); });
