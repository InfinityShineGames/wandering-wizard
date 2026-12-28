// 검토 24가 깨뜨린 장면. 진짜 마음이 산다
import test from 'node:test';
import ok from 'node:assert/strict';
import { world, man, grip, gulp, lay, pose, rest } from './kit.js';
import { load } from '../0-land/load.js';
import { build } from '../3-run/build.js';
import { make as foods } from '../2-mind/food.js';
import { live, door, side } from './live.js';
import { turn, clock, drift, shine, wakes, dozes, NOON } from '../0-kernel/sleep.js';
/* 지운 옛 갈래로 돌던 시험. 처음 기억을 지닌 새 마음으로 옮겨야 선다 */ const OLD = { skip: '서지 않음: 새 마음으로 옮길 것' };
const body = (x) => ({ hunger: 5, thirst: 5, tired: 10, sleepy: 8, gut: 0, ...x }),
  // 길이 2·len 너비 2·w 복도의 양 끝에서 마주 온다
  meet = (len, w, a, b, x = 0) => live([goer(1, [x, 0, -len - 1], '빵', a), goer(2, [0, 0, len + 1], '떡', b)], [...door(-len, w), ...door(len, w), ...side(w + 0.08, -len, len), ...side(-w - 0.08, -len, len), { kind: '빵', at: { p: [0, 0, len + 3] } }, { kind: '떡', at: { p: [0, 0, -len - 3] } }]),
  goer = (key, p, eat, 성미) => man(key, p, { knows: { eaten: [eat] }, nature: { 성미 }, dir: [0, p[2] > 0 ? -1 : 1], body: body({ hunger: 60 }) });
test('복도에서 똑바로 마주 온 둘은 저마다 제 쪽 벽으로 붙고 몸을 틀어 지나간다. 길이 · 너비 · 성미가 어떻든', OLD, () => {
  for (const len of [1, 1.5, 2, 3, 4])
    for (const half of [0.33, 0.35, 0.4, 0.45, 0.6])
      for (const [a, b] of [[0.5, 0.5], [1, 1], [0, 1]]) {
        const w = meet(len, half, a, b);
        w.run(90);
        ok.ok(w.at(1)[2] > len && w.at(2)[2] < -len, JSON.stringify([len, half, a, b, w.at(1), w.at(2)]));
        ok.ok((w.stuck[1] ?? 0) + (w.stuck[2] ?? 0) < 4);
      }
});
test('누군지 모를 사람이 지나가고 나면 그 자리는 빈 줄로 안다. 누워 있던 자리는 한동안 찬 줄로 안다', () => {
  const run = (lies) => {
    const w = live([man(1, [2.5, 0, 0], { dir: [-1, 0], body: body() }), man(2, [0, 0, 0], { body: body() })], [], { start: 75600, force: { 1: [[rest(3600)]], 2: [[...(lies ? [pose('lie')] : [{ act: { do: 'go', path: [[0, 0, -7]], pace: 0.3 } }]), rest(3600)]] } });
    w.run(400);
    return w.mind(1).dim.filter((q) => Math.abs(q.p[2]) < 1).length;
  };
  ok.equal(run(0), 0);
  ok.equal(run(1), 1);
});
test('문간에 앉거나 선 사람은 누가 지나가려 하면 비켜 준다. 급한 일이 있어 못 비키는 짝에서는 못 지나간다', OLD, () => {
  for (const p of ['sit', 'stand']) {
    const w = live([goer(1, [0, 0, -4], '빵', 0.5), man(2, [0, 0, 0], { nature: { 성미: 0.5 }, body: body() })], [...door(0, 0.35), { kind: '빵', at: { p: [0, 0, 5] } }], { force: { 2: [[...(p === 'sit' ? [pose('sit', undefined, [1, 0])] : []), rest(800)]] } });
    w.run(120);
    ok.ok(w.at(1)[2] > 0.5, p + JSON.stringify(w.at(1)));
    ok.ok(w.stuck[1] < 5, String(w.stuck[1]));
  }
});
test('어두워 누군지 몰라도 몸이 누워 있으면 그 침대로 가지 않는다. 비어 있으면 가까운 데로 간다', OLD, () => {
  for (const full of [1, 0]) {
    const beds = [{ kind: '침대', at: { p: [0, 0, 0] } }, { kind: '침대', at: { p: [5, 0, 4] } }],
      w = live([man(1, [2.5, 0, 0], { dir: [-1, 0], body: body({ sleepy: 85 }) }), ...(full ? [man(2, [0, 0, 0], { at: { bed: 0, asleep: 1 }, body: body({ sleepy: 95 }) })] : [])], beds, { start: 73800 });
    w.run(900);
    ok.equal(w.pose(1), 'lie');
    ok.equal(w.at(1)[0] > 4, !!full, JSON.stringify(w.at(1)));
    ok.equal(w.did(1).filter((d) => d.do === 'pose' && d.no).length, 0);
  }
});
test('둘이 쥔 빵을 혼자 못 삼켰다고 빵을 못 먹는 것으로 알지 않는다', OLD, () => {
  const bread = (p) => ({ kind: '빵', at: { p } }),
    w = live([man(1, [-0.5, 0, 0], { body: body({ hunger: 70 }) }), man(2, [0.5, 0, 0], { body: body() })], [bread([0, 0, 0.3]), bread([-3, 0, 2]), bread([-3, 0, 2.5])], { force: { 1: [[grip([0, 0, 0.3], '빵'), gulp({ hand: 0, like: '빵' })]], 2: [[grip([0, 0, 0.3], '빵'), rest(3600)]] } });
  w.run(1800);
  ok.ok(!w.mind(1).eats.빵.no);
  ok.ok(w.did(1).some((d) => d.do === 'gulp' && d.n > 0));
});
test('몸의 시계는 본 빛을 따라간다. 밤에 깨어 불 곁에 있고 낮에 눈을 감으면 며칠에 걸쳐 뒤집힌다', () => {
  const low = (sun) => Array.from({ length: 48 }, (_, i) => i / 2).reduce((b, h) => (clock(7, h, sun) < clock(7, b, sun) ? h : b), 0),
    live = (lit) => {
      let sun = NOON;
      for (let m = 0; m < 14 * 1440; m++) {
        const d = shine(sun, (m / 60) % 24, lit((m / 60) % 24), 1);
        sun = [sun[0] + d[0], sun[1] + d[1]];
      }
      return low(sun);
    };
  const day = live((h) => (h > 6 && h < 19 ? 1 : 0)),
    night = live((h) => (h > 20 || h < 5 ? 1 : 0));
  ok.ok(day > 1 && day < 6, String(day));
  ok.ok(night > 12 && night < 20, String(night));
  ok.ok(Math.abs(turn(0)[0] - 1) < 1e-9 && Math.abs(turn(6)[0]) < 1e-9 && Math.abs(turn(6)[1] - 1) < 1e-9);
});
test('새벽에 깬 사람이 곧바로 다시 잠들지 않고, 이틀을 새워도 며칠 뒤에는 제때로 돌아온다', () => {
  let s = 40,
    sl = 0;
  const L = [];
  for (let m = 0; m < 14 * 1440; m++) {
    const t = m / 60 + 7,
      h = t % 24,
      c = clock(3, h);
    s += drift(s, sl, 30);
    if (!sl && (t < 96 || t > 144) && (h > 19 || h < 7) && dozes(s, c)) {
      sl = 1;
      L.push({ from: t });
    } else if (sl && wakes(s, c)) {
      sl = 0;
      L.at(-1).to = t;
    }
  }
  ok.ok(L.every((o, i) => !i || o.from - L[i - 1].to > 11), JSON.stringify(L));
  const a = L[2],
    b = L.at(-2);
  ok.ok(Math.abs((a.from % 24) - (b.from % 24)) < 0.7 && Math.abs(a.to - a.from - b.to + b.from) < 0.5, JSON.stringify(L));
});
test('늘 보고 살면서 안 먹는 것은 배고파도 안 깨문다. 처음 보는 것은 닮은 것에 비춰 짐작한다', () => {
  const L = load('river'),
    M = [...build(L).bench.minds.values()].map((m) => m.save()),
    F = foods({ kinds: L.known.kinds }),
    yona = M.find((m) => !m.eats.강물),
    mara = M[0];
  for (const like of ['들꽃', '갈대', '나뭇가지']) ok.equal(F.eff(mara, like), null, like);
  /* 단내는 맡아 보아야 끌린다 */ ok.equal(F.eff({ ...mara, names: [] }, '들꽃'), null);
  ok.ok(F.eff({ ...mara, names: [], smelt: { ...mara.smelt, 들꽃: { 단내: 0.4 } } }, '들꽃'));
  ok.ok(F.eff(yona, '강물').d > 5 && F.eff(yona, '강물').sure < 1);
  ok.equal(F.eff(yona, '돌'), null);
});
test('먹어 보면 짐작이 몸으로 안 것으로 바뀐다', () => {
  const w = live([man(1, [0, 0, 0], { knows: { eaten: ['콩'], names: [] }, body: body({ hunger: 70 }) })], [{ kind: '떡', at: { p: [0, 0, 0.5] } }], { force: { 1: [[grip([0, 0, 0.5], '떡'), gulp({ hand: 0, like: '떡' })]] } });
  w.run(900);
  /* 아는 것은 열량의 참값(32)이 아니라 배가 찬 만큼 느낀 것이다 */ const { h, n } = w.mind(1).eats.떡;
  ok.ok(n === 1 && h > 40, JSON.stringify(w.mind(1).eats));
});
test('벽 너머와 남의 집 안의 작은 것은 처음부터 알지 못한다. 사람마다 아는 것이 다르다', () => {
  const L = load('river'),
    M = [...build(L).bench.minds.values()].map((m) => m.save()),
    n = M.map((m) => m.on.reduce((a, b) => a + b, 0));
  ok.equal(Math.min(...n), 0);
  ok.ok(Math.max(...n) < L.known.first.filter((o) => o.at.p).length * 0.9, JSON.stringify(n));
  ok.ok(new Set(n).size > 4);
});
test('가리킨 데가 찼으면 옆의 빈 데에 놓는다. 제 발밑에도 놓는다. 온통 찼으면 못 놓는다', () => {
  const kinds = { 넓은상: { mat: '나무', parts: [{ block: [0, 0.35, 0], h: [0.6, 0.35, 0.3] }] }, 병: { mat: '나무', parts: [{ block: [0, 0.1, 0], h: [0.05, 0.1, 0.05] }] } },
    run = (bottles, to) => {
      const w = world([man(1, [0, 0, 0])], [{ kind: '넓은상', at: { p: [0, 0, 0.6] } }, ...bottles.map((p) => ({ kind: '병', at: { p } })), { kind: '빵', at: { p: [0.5, 0, 0] } }], { 1: [[grip([0.5, 0, 0], '빵'), lay(0, { p: to })]] }, { more: { kinds } });
      w.run(10);
      return w.show('빵')[0][1];
    };
  const row = [0.35, 0.5, 0.65, 0.8].map((z) => [0, 0.7, z]);
  const a = run(row, [0, 0.7, 0.5]);
  ok.ok(a.on === '넓은상' && Math.abs(a.p[0]) > 0.09, JSON.stringify(a));
  ok.ok(run([], [0, 0, 0]).p[1] < 0.1);
  const all = Array.from({ length: 9 }, (_, i) => -0.52 + i * 0.13).flatMap((x) => [0.36, 0.49, 0.62, 0.75, 0.88].map((z) => [x, 0.7, z]));
  ok.ok(run(all, [0, 0.7, 0.5]).hand);
});
test('함께 든 것을 같은 데에 함께 놓으면 거기 놓인다', () => {
  const w = world([man(1, [-0.6, 0, 0]), man(2, [0.6, 0, 0])], [{ kind: '빵', at: { p: [0, 0, 0] } }], { 1: [[grip([0, 0, 0], '빵'), rest(3), lay(0, { p: [0, 0, 0.5] })]], 2: [[grip([0, 0, 0], '빵'), rest(3), lay(0, { p: [0, 0, 0.5] })]] });
  w.run(12);
  const [, at] = w.show('빵')[0];
  ok.ok(at.p && Math.abs(at.p[2] - 0.5) < 0.02, JSON.stringify(at));
});
test('나란히 놓인 것 가운데 하나를 집으면 그것이 없어진 줄 안다. 옆의 것은 그대로 있는 줄 안다', () => {
  const w = live([man(1, [0, 0, 0], { body: body() })], [-0.2, 0, 0.2].map((x) => ({ kind: '빵', at: { p: [x, 0, 0.5] } })), { force: { 1: [[grip([0.2, 0, 0.5], '빵')], [rest(60)]] } });
  w.run(5);
  ok.deepEqual(w.mind(1).on, [1, 1, 0]);
});
test('곁의 밥은 덜 배고파도 먹고 먼 밥은 더 배고파야 간다. 배고픔에 문턱이 없다', OLD, () => {
  const when = (z) => {
    const w = live([man(1, [0, 0, 0], { body: body({ hunger: 30 }) })], [{ kind: '빵', at: { p: [0, 0, z] } }]);
    for (let t = 0; t < 8 * 3600; t += 300) {
      w.run(300);
      if (w.did(1).some((d) => d.do === 'gulp')) return t;
    }
    return Infinity;
  };
  const a = when(0.6),
    b = when(7);
  ok.ok(a < b && b < Infinity, JSON.stringify([a, b]));
});
test('걸어서 닿는 데부터 찾아 나가 벽 너머 안 보이던 밥을 찾는다', OLD, () => {
  const w = live([goer(1, [0, 0, -6], '빵', 0.5)], [...door(-5, 0.35), ...door(5, 0.35), ...side(0.43, -5, 5), ...side(-0.43, -5, 5), { kind: '빵', at: { p: [0, 0, 7] } }]);
  w.run(1800);
  ok.ok(w.did(1).some((d) => d.do === 'gulp' && d.n > 0), JSON.stringify(w.at(1)));
});
test('누운 데서 일어설 틈이 없으면 저기가 막힌 것으로 적지 않는다', () => {
  const box = [[0, 0, 0.75], [0, 0, -0.75]].map((p) => ({ kind: '담', at: { p } })),
    w = live([man(1, [0, 0, 0], { body: body({ thirst: 70 }) })], [...side(1.05, -1, 1), ...side(-1.05, -1, 1), ...box, { kind: '통', at: { p: [0, 0, 5] } }, { kind: '물', n: 3, at: { in: 8 } }], { force: { 1: [[pose('lie', undefined, [1, 0])]] } });
  w.run(30);
  ok.ok(!w.mind(1).fails.some((f) => f.do === 'way'), JSON.stringify(w.mind(1).fails));
});
