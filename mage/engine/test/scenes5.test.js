// 검토 24가 깨뜨린 장면. 진짜 마음이 산다
import test from 'node:test';
import ok from 'node:assert/strict';
import { man, grip, gulp, pose, rest } from './kit.js';
import { live, door, side } from './live.js';
import { turn, clock, drift, shine, wakes, dozes, NOON } from '../0-kernel/sleep.js';
const body = (x) => ({ hunger: 5, thirst: 5, tired: 10, sleepy: 8, gut: 0, ...x }),
  goer = (key, p, eat, 성미) => man(key, p, { knows: { eaten: [eat] }, nature: { 성미 }, dir: [0, p[2] > 0 ? -1 : 1], body: body({ hunger: 60 }) }),
  hall = (w) => [...door(-3, w), ...door(3, w), ...side(w + 0.08, -3, 3), ...side(-w - 0.08, -3, 3)];
test('70cm 복도에서 마주친 둘은 몸을 틀어 지나간다. 성미가 같아도 된다', () => {
  for (const [a, b] of [[0.5, 0.5], [1, 1], [0, 0], [0, 1]]) {
    const w = live([goer(1, [0, 0, -4], '빵', a), goer(2, [0, 0, 4], '떡', b)], [...hall(0.35), { kind: '빵', at: { p: [0, 0, 6] } }, { kind: '떡', at: { p: [0, 0, -6] } }]);
    w.run(90);
    ok.ok(w.at(1)[2] > 3 && w.at(2)[2] < -3, JSON.stringify([a, b, w.at(1), w.at(2)]));
    ok.ok((w.stuck[1] ?? 0) + (w.stuck[2] ?? 0) < 4);
  }
});
test('문간에 앉거나 선 사람은 누가 지나가려 하면 비켜 준다. 급한 일이 있어 못 비키는 짝에서는 못 지나간다', () => {
  for (const p of ['sit', 'stand']) {
    const w = live([goer(1, [0, 0, -4], '빵', 0.5), man(2, [0, 0, 0], { nature: { 성미: 0.5 }, body: body() })], [...door(0, 0.35), { kind: '빵', at: { p: [0, 0, 5] } }], { force: { 2: [[...(p === 'sit' ? [pose('sit', undefined, [1, 0])] : []), rest(800)]] } });
    w.run(120);
    ok.ok(w.at(1)[2] > 0.5, p + JSON.stringify(w.at(1)));
    ok.ok(w.stuck[1] < 5, String(w.stuck[1]));
  }
});
test('어두워 누군지 몰라도 몸이 누워 있으면 그 침대로 가지 않는다. 비어 있으면 가까운 데로 간다', () => {
  for (const full of [1, 0]) {
    const beds = [{ kind: '침대', at: { p: [0, 0, 0] } }, { kind: '침대', at: { p: [5, 0, 4] } }],
      w = live([man(1, [2.5, 0, 0], { dir: [-1, 0], body: body({ sleepy: 85 }) }), ...(full ? [man(2, [0, 0, 0], { at: { bed: 0, asleep: 1 }, body: body({ sleepy: 95 }) })] : [])], beds, { start: 73800 });
    w.run(900);
    ok.equal(w.pose(1), 'lie');
    ok.equal(w.at(1)[0] > 4, !!full, JSON.stringify(w.at(1)));
    ok.equal(w.did(1).filter((d) => d.do === 'pose' && d.no).length, 0);
  }
});
test('둘이 쥔 빵을 혼자 못 삼켰다고 빵을 못 먹는 것으로 알지 않는다', () => {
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
