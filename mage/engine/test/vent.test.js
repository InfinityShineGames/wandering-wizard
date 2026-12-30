// 막힌 데의 공기는 하나의 공기다. 산소 · 김 · 연기 · 냄새와 온기가 거기 고이고, 트인 데로만 드나든다. 문을 여닫고, 불을 빼고, 벽을 치워 본다
import test from 'node:test';
import ok from 'node:assert/strict';
import { scene } from './kit4.js';
import { man, rest, pose, tub } from './kit.js';
import { breath } from '../0-kernel/body.js';
import { canopy } from '../0-kernel/heat.js';
import { steamy } from '../0-kernel/steam.js';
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
  /* 불이 없으면 문이 열려도 아무것도 안 나간다. 흐린 낮빛이 지붕을 조금(1도) 데운다 */ ok.ok(smoke(cold, IN) === 0 && Math.abs(air(cold, UP).T - 5) < 0.3);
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
test('막힌 방에서 젖은 흙벽이 마르면 공기가 다 찬 데서 멎는다. 오래 두어도 넘치거나 뒤집히지 않는다. 짝: 문을 열어 두면 덜 찬다', () => {
  const K = { ...kinds, 칸막이: box('흙', [1.4, 1.18, 0.1]) },
    IT = [0, 2.38, 0],
    /* 20도의 공기가 다 찼을 때의 누름(kPa) */ FULL = 2.34,
    [shut, open, many] = [[false, [0]], [true, [0]], [false, [-1.2, -0.7, -0.2, 0.3, 0.8, 1.3]]].map(([door, Z]) => {
      const first = [...room(door), ...Z.map((z) => ({ kind: '칸막이', at: { p: [0, 0, z] }, s: { wet: 0.9 } }))],
        w = scene(first, { sky: { air: { day: 20, night: 20 }, wind: 1, cover: 1, damp: 0.6 }, more: { kinds: K, top: { first } } }),
        L = [];
      for (let i = 0; i < 8; i++) w.run(1800), L.push(w.bench.from.air(IT).has);
      return L;
    });
  /* 여섯이 함께 말라도 같다 */ for (const L of [shut, many]) ok.ok(L.every((v) => v > 0.6 * FULL && v < 1.1 * FULL), String(L));
  ok.ok(open.at(-1) < shut.at(-1) - 0.1, String([open, shut]));
});
test('벽 없는 지붕 밑은 지붕에 붙은 얇은 켜만 덥다. 켜는 불이 셀수록 뜨겁고, 지붕이 넓을수록 얇고, 높을수록 덜 뜨겁다. 불이 없으면 바깥과 같다', () => {
  const at = (W, H = 1, rim = 4) => canopy({ W, H, rim }),
    [small, mid, big] = [3e3, 3e4, 3e5].map((W) => at(W));
  ok.ok(big.d > 3 * mid.d && mid.d > 3 * small.d && small.d > 5, JSON.stringify([small, mid, big]));
  const [s, m, l] = [0.4, 4, 40].map((rim) => at(3e4, 1, rim).h);
  ok.ok(s > 2 * m && m > 2 * l && m < 0.4, String([s, m, l]));
  ok.ok(at(3e4, 10).d < 0.1 * mid.d && at(0).d === 0);
  /* 정말 놓아 보면: 너비 1m 와 4m 지붕 밑에서 앉은 이의 높이는 바깥과 같고, 지붕에 붙은 데는 덥다 */ const roof = (s, n) => {
    const w = scene([{ kind: '덮', at: { p: [0, 1, 0] } }, ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => ({ kind: '대', at: { p: [a * (s - 0.06), 0, b * (s - 0.06)] } })), ...LOGS], { sky: { air: { day: 5, night: 5 }, wind: 1, cover: 1, damp: 0.6 }, more: { kinds: { ...kinds, 덮: box('나무', [s, 0.03, s]), 대: box('나무', [0.05, 0.5, 0.05]) } }, light: FIRE.slice(0, n) });
    w.run(300);
    return [0.5, 0.99].map((y) => air(w, [0.6 * s, y, 0]).T - 5);
  };
  const [one, wide, none] = [roof(0.5, 3), roof(2, 3), roof(0.5, 0)];
  ok.ok(one[0] < 0.1 && wide[0] < 0.1 && one[1] > 20 && wide[1] > 20 && none[1] < 0.1, String([one, wide, none]));
});
test('볕에 데워진 벽은 속의 공기를 데운다. 벽이 열 배 두꺼우면 덜 출렁이고, 볕이 없으면 안 데워진다. 젖은 것이 든 속의 공기는 제 온도에 찬 만큼을 안 넘는다', () => {
  const by = (th, cover = 0) => {
      const w = scene([{ kind: '궤', at: { p: [0, 0, 0] } }, { kind: '걸레', at: { in: 0 }, s: { wet: 1 } }], { sky: { air: { day: 20, night: 20 }, wind: 0.2, cover, damp: 0.6 }, more: { kinds: { 궤: { mat: '흙', parts: tub([0.4, 0.3, 0.4], th, 1) }, 걸레: box('천', [0.1, 0.005, 0.1]) } } }),
        L = [];
      for (let i = 0; i < 12; i++) {
        w.run(7200);
        const p = [0, 0.3, 0],
          t = w.own.time.read.now();
        L.push([w.bench.from.room.at(p, t), w.bench.from.room.has(p, t)]);
      }
      return L;
    },
    top = (L) => Math.max(...L.map((x) => x[0]));
  const [thin, one, thick, dim] = [by(0.002), by(0.02), by(0.19), by(0.02, 1)];
  ok.ok(top(thin) > 25 && top(one) > 25 && top(thick) < top(one) - 3 && top(dim) < top(one) - 5, String([thin, one, thick, dim].map(top)));
  /* 통의 바깥 겉은 바깥 공기에 식는다. 땅의 칸 넷에 걸쳐 놓아도 볕에 60도를 안 넘는다 */ ok.ok(top(one) < 60, String(top(one)));
  for (const L of [thin, one, thick]) for (const [T, has] of L) ok.ok(has < 1.05 * steamy(T), String(L));
});
test('막힌 상자에 달군 돌과 물그릇을 두면 김은 있던 물을 안 넘고, 공기는 돌보다 안 뜨겁고, 열은 저절로 안 는다. 돌이 뜨거울수록, 상자가 작을수록 김이 세게 누른다. 물이 많으면 천천히 데워져 덜 누른다', () => {
  const run = (hot, kg, litre, open = 0) => {
      const s = Math.cbrt(litre / 1000) / 2,
        K = { 옆x: box('돌', [s + 0.02, s, 0.01]), 옆z: box('돌', [0.01, s, s]), 뚜껑: box('돌', [s + 0.02, 0.01, s + 0.02]), 돌멩: box('돌', [0.025, 0.05, 0.07]), 종지: { mat: '돌', parts: tub([0.053, 0.055, 0.053], 0.003) } },
        L = [['옆x', 0, 0, -s - 0.01], ['옆x', 0, 0, s + 0.01], ['옆z', -s - 0.01, 0, 0], ...(open ? [] : [['옆z', s + 0.01, 0, 0]]), ['뚜껑', 0, 2 * s, 0], ['돌멩', 0.056, 0, 0], ['종지', -0.026, 0, 0]].map(([kind, ...p]) => ({ kind, at: { p: [p[0] + 0.25, p[1], p[2] + 0.25] }, ...(kind === '돌멩' ? { s: { heat: hot, core: hot } } : {}) })),
        first = [...L, { kind: '물', n: kg, at: { in: L.length - 1 } }],
        w = scene(first.map(({ s, ...o }) => o), { sky: { air: { day: 15, night: 15 }, wind: 0.2, cover: 1, damp: 0.6 }, more: { kinds: K, top: { first } } }),
        T = w.own.things.read,
        p = [0.25, 1.8 * s, 0.25],
        R = w.bench.from.room,
        now = w.own.time.read.now,
        water = () => T.all().filter((o) => o.kind === '물').reduce((a, o) => a + o.n, 0),
        most = () => Math.max(15, ...T.all().map((o) => Math.max(o.s.heat, o.s.core ?? 0))),
        V = R.cell(p)?.V;
      let top = 0,
        air = 0;
      for (let i = 0; i < 20; i++) {
        const had = most();
        w.run(60);
        const has = R.has(p, now()),
          at = R.at(p, now()),
          say = JSON.stringify([hot, kg, litre, i, has, at, most(), water(), V]);
        ok.ok(at <= had + 0.5 && most() <= had + 0.5, '공기나 물건이 저를 데우는 것보다 뜨겁다 ' + say);
        ok.ok(((has - 1.1) * V) / 0.4615 / (at + 273) <= kg - water() + 1e-4, '김이 준 물보다 많다 ' + say);
        top = Math.max(top, has);
        air = Math.max(air, at);
      }
      return { top, air };
    },
    M = [100, 300, 800].map((hot) => [0.01, 0.1, 1].map((kg) => [5, 100].map((L) => run(hot, kg, L)))),
    say = JSON.stringify(M);
  for (const i of [0, 1, 2]) for (const j of [0, 1]) ok.ok(!i || M[i][1][j].top > M[i - 1][1][j].top, '돌 ' + say);
  ok.ok(M[2][1][0].top > M[2][1][1].top && M[2][0][0].top > M[2][2][0].top, '상자와 물 ' + say);
  /* 짝: 한 쪽을 트면 둘레의 공기보다 세게 못 누른다 */ const wide = run(800, 0.1, 5, 1);
  ok.ok(wide.top < 102 && wide.air < M[2][1][0].air, JSON.stringify(wide));
  if (process.env.SAY) console.log(M.map((A) => A.map((B) => B.map((x) => x.top.toFixed(1) + '/' + x.air.toFixed(0)).join(' ')).join(' | ')).join('\n'), wide);
});
