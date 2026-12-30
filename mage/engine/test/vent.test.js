// 막힌 데의 공기는 하나의 공기다. 산소 · 김 · 연기 · 냄새와 온기가 거기 고이고, 트인 데로만 드나든다. 문을 여닫고, 불을 빼고, 벽을 치워 본다
import test from 'node:test';
import ok from 'node:assert/strict';
import { scene } from './kit4.js';
import { man, rest, pose } from './kit.js';
import { breath } from '../0-kernel/body.js';
const box = (mat, h) => ({ mat, parts: [{ block: [0, h[1], 0], h }] }),
  kinds = { 벽x: box('나무', [1.6, 1.2, 0.05]), 벽z: box('나무', [0.05, 1.2, 1.5]), 문벽: box('나무', [0.6, 1.2, 0.05]), 문: box('나무', [0.4, 1.2, 0.05]), 지붕: box('나무', [1.7, 0.03, 1.7]), 장작: { mat: '나무', parts: [{ rod: [[0, 0.04, -0.25], [0, 0.04, 0.25]], r: 0.04 }] }, 빨래: box('천', [0.5, 0.005, 0.5]), 고기: box('날것', [0.05, 0.03, 0.05]) },
  /* 안쪽 3 × 3 × 2.4m 의 방. 문은 +z 쪽에 난다 */ room = (door, z = 0) => [['벽x', 0, -1.55], ['벽z', -1.55, 0], ['벽z', 1.55, 0], ['문벽', -1, 1.55], ['문벽', 1, 1.55], ...(door ? [] : [['문', 0, 1.55]])].map(([kind, x, dz]) => ({ kind, at: { p: [x, 0, z + dz] } })).concat({ kind: '지붕', at: { p: [0, 2.4, z] } }),
  LOGS = [[0, 0], [0.09, 0], [0.045, 0.08]].map(([x, y]) => ({ kind: '장작', at: { p: [x, y, 0] } })),
  live = (first, { S = {}, light = [], T = 5, saved, people, plans } = {}) => scene(first, { people, plans, sky: { air: { day: T, night: T }, wind: 1, cover: 1, damp: 0.6 }, more: { kinds, top: { first: first.map((o) => ({ s: S[o.kind] ?? {}, ...o })) } }, light, saved }),
  FIRE = [['장작', 0], ['장작', 1], ['장작', 2]];
const air = (w, p) => w.bench.from.air(p),
  smoke = (w, p) => w.bench.from.room.holds(p, w.own.time.read.now())?.smells.smoke ?? 0,
  IN = [1, 1.2, 1],
  UP = [0, 2.2, 1.8],
  LOW = [0, 0.2, 1.8];
test('불 피운 방의 문을 열면 위로 더운 공기와 연기가 나가고 밑으로 찬 공기가 든다. 문을 닫으면 나가지 않고 안에 고인다', () => {
  const [on, off, cold] = [[1, FIRE], [0, FIRE], [1, []]].map(([door, light]) => {
    const w = live([...room(door), ...LOGS], { light });
    w.run(600);
    return w;
  });
  ok.ok(air(on, UP).T > 12 && air(on, LOW).T < 6, String([air(on, UP).T, air(on, LOW).T]));
  ok.ok(smoke(on, UP) > 1 && smoke(on, LOW) === 0, String([smoke(on, UP), smoke(on, LOW)]));
  ok.ok(air(on, UP).dir[2] > 0.2 && air(on, UP).dir[2] > air(on, LOW).dir[2] + 0.4, String([air(on, UP).dir, air(on, LOW).dir]));
  ok.ok(smoke(off, IN) > 5 * smoke(on, IN) && smoke(off, UP) === 0 && air(off, UP).T < 6, String([smoke(off, IN), smoke(on, IN)]));
  /* 불이 없으면 문이 열려도 아무것도 안 나간다 */ ok.ok(smoke(cold, IN) === 0 && Math.abs(air(cold, UP).T - 5) < 0.1);
});
test('꽉 막힌 방의 불은 산소를 다 쓰고 사그라들고, 문을 열어 두면 그대로 탄다', () => {
  const [on, off] = [1, 0].map((door) => {
      const w = live([...room(door), ...LOGS], { light: FIRE });
      w.run(1800);
      return w;
    }),
    W = (w) => w.fires().reduce((s, f) => s + f.W, 0);
  ok.ok(air(off, IN).o2 < 0.18 && air(on, IN).o2 > 0.2, String([air(off, IN).o2, air(on, IN).o2]));
  ok.ok(W(off) < 0.4 * W(on) && off.fires().every((f) => f.ember), String([W(off), W(on)]));
});
test('마른 물은 거기 공기에 고인다: 한데의 빨래가 가장 빨리 마르고 닫은 방의 것이 가장 더디다. 물은 어디로 갔는지 다 맞는다', () => {
  const [open, door, shut] = [[], room(1), room(0)].map((R) => {
      const w = live([...R, ...[-1, 0, 1].map((x) => ({ kind: '빨래', at: { p: [x, 0, 0] } }))], { S: { 빨래: { wet: 1 } }, T: 20 }),
        water = () => w.own.things.read.all().filter((o) => o.kind === '빨래').reduce((s, o) => s + (o.s.wet ?? 0) * w.own.things.read.sips(o.k), 0),
        was = water();
      w.run(7200);
      return { w, dry: was - water() };
    });
  ok.ok(open.dry > door.dry && door.dry > 1.3 * shut.dry, String([open.dry, door.dry, shut.dry]));
  const { w } = shut,
    held = w.own.airs.read.all().reduce((s, o) => s + o.damp * o.C.reduce((a, c) => a + w.bench.from.cells.size(c), 0), 0);
  ok.ok(Math.abs(held - shut.dry) < 0.05 * shut.dry, String([held, shut.dry]));
  ok.ok(air(w, IN).has > 1.5 * air(open.w, IN).has);
});
test('안문으로 이어진 옆방에는 옅게 번지고, 안문을 닫으면 안 번진다', () => {
  const by = (door) => {
    /* 첫 방의 문 너머에 둘째 방이 붙는다 */ const w = live([...room(door), ...room(0, 3.1).slice(1), ...LOGS], { light: FIRE });
    w.run(600);
    return [smoke(w, IN), smoke(w, [1, 1.2, 4])];
  };
  const [on, off] = [by(1), by(0)];
  ok.ok(on[1] > 1 && on[1] < on[0] && off[1] === 0 && off[0] > on[0], String([on, off]));
});
test('벽을 하나 치우면 고였던 연기가 흩어지고, 지붕을 치우면 방이 아니다', () => {
  const by = (kind) => {
      const w = live([...room(0), ...LOGS], { light: FIRE });
      w.run(600);
      const was = smoke(w, IN),
        o = w.find(kind);
      w.bench.sub.submit([['things.move', o.k, 1, o.at, { p: [6, 0, -6] }]], 0, '치운다');
      w.run(120);
      return [was, smoke(w, IN), w.bench.from.room.cell(IN)];
    },
    [wall, roof] = [by('벽x'), by('지붕')];
  ok.ok(wall[1] < 0.3 * wall[0] && wall[1] > 0 && wall[2], String(wall.slice(0, 2)));
  ok.ok(roof[0] > 100 && roof[1] === 0 && roof[2] === null, String(roof.slice(0, 2)));
});
test('저장해 이은 방의 공기는 그대로다', () => {
  const first = [...room(0), ...LOGS],
    a = live(first, { light: FIRE });
  a.run(300);
  const b = live(first, { saved: a.save() });
  a.run(300);
  b.run(300);
  ok.deepEqual(b.own.airs.read.all(), a.own.airs.read.all());
  ok.equal(air(b, IN).T, air(a, IN).T);
});
test('산소가 준 방에서는 입이 트여 있어도 숨이 모자란다. 밖으로 나오면 풀리고, 조금 준 것은 느끼지 못한다', () => {
  const by = (used, sec, out) => {
    const w = live(room(0), { T: 20, people: [man(1, [0, 0, 0])], plans: { 1: [[rest(1e6)]] } }),
      b = () => w.own.bodies.read.of(w.k(1)),
      C = w.bench.from.cells.of(IN).C;
    w.bench.sub.submit([['airs.turn', [{ C, used, damp: 0, smells: {} }]]], 0);
    w.run(sec);
    if (out) {
      w.bench.sub.submit([['things.move', w.k(1), 1, w.T.of(w.k(1)).at, { p: [0, 0, 4] }]], 0, '나온다');
      w.run(180);
    }
    return { v: breath(b().gasp, w.own.time.read.now()).v, alive: b().alive };
  };
  const [thin, thick, saved] = [by(0.7, 60), by(0.35, 600), by(0.7, 40, 1)];
  ok.ok(thin.v > 40 && thin.alive, JSON.stringify(thin));
  ok.ok(!by(0.7, 240).alive);
  ok.ok(thick.v === 0 && saved.alive && saved.v < 5, JSON.stringify([thick, saved]));
});
// 덮개는 크기만큼 가두고 트인 데로 샌다. 널의 크기도 지붕의 높이도 금이 아니다(검토 78-3 · 84)
const lids = (L, H = 2.4) => {
    const more = Object.fromEntries(L.map(([a, b], i) => ['덮' + i, box('나무', [1.6, 0.03, (b - a) / 2])])),
      walls = { 벽x: box('나무', [1.6, H / 2, 0.05]), 벽z: box('나무', [0.05, H / 2, 1.5]) },
      w = scene([['벽x', 0, -1.55], ['벽x', 0, 1.55], ['벽z', -1.55, 0], ['벽z', 1.55, 0]].map(([kind, x, z]) => ({ kind, at: { p: [x, 0, z] } })).concat(L.map(([a, b], i) => ({ kind: '덮' + i, at: { p: [0, H, (a + b) / 2] } })), LOGS), { sky: { air: { day: 5, night: 5 }, wind: 1, cover: 1, damp: 0.6 }, more: { kinds: { ...kinds, ...walls, ...more } }, light: FIRE });
    w.run(300);
    return air(w, [0.8, 0.3, -0.8]).T - 5;
  },
  strips = (n, open = 0, to = 1.6) => Array.from({ length: n }, (_, i) => [-1.6 + ((to + 1.6) * i) / n, -1.6 + ((to + 1.6) * (i + 1)) / n - open]);
test('조금 덮으면 조금, 많이 덮으면 많이 더워진다. 틈 없이 맞닿은 좁은 널은 넓은 널 하나와 같고, 틈은 틈만큼 샌다', () => {
  const part = [0, 0.25, 0.5, 0.75, 0.9, 1].map((s) => (s ? lids(strips(1, 0, -1.6 + 3.2 * s)) : lids([])));
  part.forEach((v, i) => ok.ok(!i || v > part[i - 1], String(part)));
  ok.ok(part[0] < 0.01 && part[1] < 0.2 * part[5], String(part));
  const [one, few, many] = [1, 16, 32].map((n) => lids(strips(n)));
  ok.ok(Math.abs(few - one) < 0.02 * one && Math.abs(many - one) < 0.02 * one, String([one, few, many]));
  const gap = [0.02, 0.05, 0.1].map((g) => lids(strips(16, g)));
  ok.ok(one > gap[0] && gap[0] > gap[1] && gap[1] > gap[2] && gap[2] > 1, String([one, ...gap]));
});
test('지붕의 높이에는 금이 없다: 낮은 지붕도 높은 지붕도 가두고, 높을수록 덜 덥다', () => {
  const L = [1, 1.08, 1.2, 2.4, 9, 11, 20].map((H) => lids(strips(1), H));
  L.forEach((v, i) => ok.ok(v > 5 && (!i || v < L[i - 1]), String(L)));
  ok.ok(L[0] - L[1] < 0.1 * L[0] && L[4] - L[5] < 0.25 * L[4], String(L));
});
test('사람이 데우고 적시는 공기는 그 몸 둘레의 것이다. 발치의 통 밑 틈에는 고이지 않는다. 짝: 닫힌 방에서는 둘레의 공기가 더워지고 눅눅해진다', () => {
  const sits = (first) => {
      const w = live(first, { T: 26, people: [man(1, [0, 0, 0], { body: { hunger: 20, thirst: 20, tired: 5, sleepy: 5, gut: 0 } })], plans: { 1: [[pose('sit'), rest(1e8)]] } });
      w.run(3600);
      const a = w.bench.from.air(w.k(1));
      return [w.own.bodies.read.of(w.k(1)).g.heat, a.T, a.has];
    },
    [bare, pot, shut] = [[], [{ kind: '양동이', at: { p: [0, 0, 0.35] } }], room(false)].map(sits);
  /* 통은 하늘을 조금 가려 더위 1 이 안 되게 다르다. 둘레의 공기는 같다 */ bare.forEach((v, i) => ok.ok(Math.abs(pot[i] - v) < [1, 0.05, 0.02][i], String([bare, pot])));
  ok.ok(shut[1] > bare[1] + 0.3 && shut[2] > bare[2] + 0.02, String([bare, shut]));
});
test('막힌 데의 김은 둘레의 공기보다 세게 누르지 못하고, 맺히는 물은 그 공기에 든 것까지다. 넘친 김은 밀려 나가고 물은 다 맞는다. 조금 든 김은 그대로 고인다', () => {
  const run = (kg, x = 0.1) => {
    /* 작은 틈: 널 넷과 뚜껑으로 막은 30cm 상자. 찬 돌이 그 속에 있다 */ const K = { 옆x: box('나무', [0.17, x, 0.01]), 옆z: box('나무', [0.01, x, 0.15]), 뚜껑: box('나무', [0.2, 0.01, 0.2]), 돌멩: box('돌', [0.05, 0.03, 0.05]) },
      w = scene([['옆x', 0, 0, -0.16], ['옆x', 0, 0, 0.16], ['옆z', -0.16, 0, 0], ['옆z', 0.16, 0, 0], ['뚜껑', 0, 2 * x, 0], ['돌멩', 0, 0, 0]].map(([kind, ...p]) => ({ kind, at: { p } })), { sky: { air: { day: 15, night: 15 }, wind: 0.2, cover: 1, damp: 0.6 }, more: { kinds: K } }),
      T = w.own.things.read,
      p = [0, x, 0],
      now = w.own.time.read.now,
      v = w.bench.from.room.cell(p);
    ok.ok(v && v.V < 0.1, JSON.stringify(v?.V));
    w.run(60);
    const all = () => T.total() + w.own.ground.read.total(),
      was = all(),
      gone = () => Object.values(w.bench.sub.outside()).reduce((a, b) => a + b, 0),
      g0 = gone();
    w.own.airs.do.steam(v.C[0], kg);
    const L = [];
    for (let i = 0; i < 5; i++) {
      w.run(60);
      L.push(w.bench.from.room.has(p, now()));
    }
    const s = T.of(T.all().find((o) => o.kind === '돌멩').k).s;
    ok.ok(Math.abs(all() - was - (gone() - g0)) < 1e-6);
    return { top: Math.max(...L), heat: s.heat, dry: w.bench.from.room.has([3, 1, 3], now()) };
  };
  const [none, some, much] = [0, 1e-5, 2].map((kg) => run(kg));
  ok.ok(much.top < 102 && much.heat < 100, JSON.stringify([none, some, much]));
  ok.ok(some.top > none.top && some.top < 5 && Math.abs(some.heat - none.heat) < 0.5, JSON.stringify([none, some, much]));
});
