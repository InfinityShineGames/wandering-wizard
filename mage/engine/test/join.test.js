// 묶고 붙이고 풀고, 받치고 무너지고 깔리는 장면. 까닭을 뒤집은 짝을 함께 둔다
import { calm } from '../0-kernel/air.js';
import { steady } from './skies.js';
import test from 'node:test';
import ok from 'node:assert/strict';
import { world, man, go, grip, rest, drop, pose, wind, stick, peel, force } from './kit.js';
import { more } from './tools.js';
import { ground as hills, wild } from './kit4.js';
import { drag, balance } from '../0-kernel/strain.js';
import { make as currentsOf } from '../1-world/2-from/currents.js';
const all = (w, kind) => w.T.all().filter((o) => o.kind === kind),
  one = (w, kind) => all(w, kind)[0],
  at = (w, o) => w.T.at((typeof o === 'string' ? one(w, o) : o).k, w.own.time.read.now()).p,
  felt = (w, k) => (w.log[k] ?? []).flatMap((v) => v.felt ?? []),
  move = (w, kind, p) => w.bench.sub.submit([['things.move', one(w, kind).k, 1, one(w, kind).at, { p }]]);
const quiet = (w) => !w.T.ways().some((k) => !w.own.bodies.read.of(k));
// 가운데 사람이 장대를 들고 있는 동안 양쪽에서 기둥에 묶고, 다 묶으면 손을 놓는다. sec 이만큼만 감고 매듭을 안 짓는다, hit { size, tool 망치로 } 놓은 뒤에 장대를 내리친다
const frame = ({ rope = '끈', turns, sec, hit, until = 440 } = {}) => {
  const tie = (x) => [[rest(2), grip([x * 1.3, 0, 0.1], rope), wind(0, [x, 0.975, 0.3], turns ? { turns } : {}, sec ? { for: sec } : {})], [rest(9000)]],
    w = world(
      [man(1, [0, 0, 0]), man(2, [-1.4, 0, 0.5]), man(3, [1.4, 0, 0.5])],
      [{ kind: '기둥', at: { p: [-1, 0, 0.36] } }, { kind: '기둥', at: { p: [1, 0, 0.36] } }, { kind: '장대', at: { p: [0, 0, 0.5] } }, { kind: rope, at: { p: [-1.3, 0, 0.1] } }, { kind: rope, at: { p: [1.3, 0, 0.1] } }, { kind: '망치', at: { p: [0.4, 0, -0.1] } }],
      { 1: [[grip([0, 0, 0.5], '장대'), rest(400), drop(0), ...(hit?.tool ? [grip([0.4, 0, -0.1], '망치')] : []), ...(hit ? [force({ p: [0, 0.935, 0.3], like: '장대', at: [0, 0.98, 0.3] }, [0, -1, 0], hit.size, 9, hit.tool ? { with: 0 } : {})] : []), rest(9000)]], 2: tie(-1), 3: tie(1) },
      { more },
    );
  w.run(until);
  return { y: at(w, '장대')[1], ties: w.own.joins.read.all().length, marks: all(w, rope).map((o) => Object.keys(o.marks ?? {}).join()).join() };
};
const HUNG = { y: 0.935, ties: 2, marks: ',' },
  like = (a, b) => ok.ok(Math.abs(a.y - b.y) < 0.01 && a.ties === b.ties && a.marks === b.marks, JSON.stringify([a, b]));
test('설계 3: 감은 끈은 매듭이 끝을 문 만큼 버틴다. 매듭을 지으면 손을 놓아도 있고, 감다 말면 장대의 무게에 미끄러져 풀린다', () => {
  like(frame({ until: 500 }), HUNG);
  /* 끝을 무는 것이 없으면 늘어진 나머지의 무게뿐이다. 감긴 자국만 남고 끈은 성하다 */ like(frame({ sec: 100 }), { y: 0, ties: 0, marks: 'bent,bent' });
});
test('버그 14: 버티는 힘은 감은 각만큼 곱으로 는다. 한 번 감은 것은 어른이 힘껏 누르면 풀리고 세 번 감은 것은 망치로 쳐도 버틴다', () => {
  like(frame({ turns: 1 }), HUNG);
  like(frame({ turns: 1, hit: { size: 0.6 } }), HUNG);
  ok.ok(frame({ turns: 1, hit: { size: 1 } }).y < 0.6);
  for (const tool of [0, 1]) like(frame({ hit: { size: 1, tool } }), HUNG);
});
test('더 감아도 가닥이 끊기는 힘은 못 넘는다: 삭은 끈은 장대는 매달고 있다가 어른이 누르면 풀리지 않고 끊어진다', () => {
  like(frame({ rope: '노끈' }), HUNG);
  like(frame({ rope: '노끈', hit: { size: 0.6 } }), { y: 0, ties: 0, marks: 'frayed,frayed' });
});
test('감다 말면 감은 데까지 남고, 다른 사람이 풀면 감았던 그 끈이 손에 온다(버그 6). 저장해 이어도 같다', () => {
  const F = [{ kind: '장대', at: { p: [0, 0, 0.5] } }, { kind: '장대', at: { p: [0, 0.08, 0.5], q: [0, 0.7071, 0, 0.7071] } }, { kind: '띠', at: { p: [0.4, 0, 0.1] } }, { kind: '끈', at: { p: [-0.4, 0, 0.1] } }],
    plans = { 1: [[grip([0.4, 0, 0.1], '띠'), wind(0, [0, 0.08, 0.5], {}, { for: 100 }), rest(9000)]], 2: [[rest(200), grip([0, 0, 0.5], '장대'), rest(2)], [peel({ p: [0, 0.08, 0.5], like: '띠' }), rest(9000)]] },
    make = (saved) => world([man(1, [0, 0, 0]), man(2, [0, 0, 1], { dir: [0, -1] })], F, plans, { more, saved });
  const w = make();
  w.run(150);
  const j = w.own.joins.read.all()[0];
  ok.ok(j.by.turns > 1 && j.by.turns < 3 && one(w, '띠').at.hung !== undefined, JSON.stringify(j));
  const b = make(w.save());
  for (const x of [w, b]) x.run(400);
  ok.equal(JSON.stringify(b.save().own), JSON.stringify(w.save().own));
  ok.ok(felt(w, 2).some((f) => f.what === 'stuck'), '매인 것은 들리지 않는다');
  ok.deepEqual(w.show('띠')[0][1].hand, [2]);
  ok.ok(w.show('끈')[0][1].p, '다른 끈은 그대로다');
  ok.equal(w.own.joins.read.all().length, 0);
});
test('무른 것만 붙는다. 젖은 흙은 기둥에 붙고 마른 흙은 도로 손에 있다. 붙은 것은 연장으로 뗀다', () => {
  for (const wet of [1, 0]) {
    const w = world([man(1, [0, 0, 0])], [{ kind: '기둥', at: { p: [0, 0, 0.5] } }, { kind: '진흙', n: 0.4, at: { p: [0.4, 0, 0.1] } }, { kind: '망치', at: { p: [-0.4, 0, 0.1] } }], { 1: [[grip([0.4, 0, 0.1], '진흙', 0.4), stick(0, [0, 0.9, 0.42]), rest(20), grip([-0.4, 0, 0.1], '망치'), peel({ p: [0, 0.9, 0.42], like: '진흙' }), rest(9)], [rest(9000)]] }, { more });
    w.own.things.do.turn(one(w, '진흙').k, { wet });
    w.run(15);
    if (!wet) {
      ok.ok(one(w, '진흙').at.hand && felt(w, 1).some((f) => f.what === 'loose'));
      continue;
    }
    ok.ok(Math.abs(at(w, '진흙')[1] - 0.9) < 0.01 && w.own.joins.read.all().length === 1);
    w.run(40);
    ok.ok(at(w, '진흙')[1] < 0.05 && !w.own.joins.read.all().length, at(w, '진흙').join());
  }
});
// 마른 골짜기에 걸친 널
const N = 32,
  gap = { y: Array.from({ length: N * N }, (_, i) => (Math.abs(((i % N) + 0.5) * 0.5 - 8) < 1 ? -160 : 0)) },
  board = (th, r = 0.04) => ({ ...more, kinds: { ...more.kinds, 버팀목: { mat: '나무', parts: [{ rod: [[0, 0, 0], [0, 1.6, 0]], r }] }, 다리널: { mat: '나무', parts: [{ block: [0, th, 0], h: [1.5, th, 0.35] }] } } });
const cross = (th, x = {}, prop) => {
  const w = world([man(1, [-3, 0, 0], x)], [{ kind: '다리널', at: { p: [0, 0, 0] } }, ...(prop ? [{ kind: '버팀목', at: { p: [0, -1.6, 0] } }] : [])], { 1: [[go([3, 0, 0])], [rest(9000)]] }, { more: board(th), ground: gap });
  w.run(12);
  return w;
};
test('설계 3: 걸친 널은 이름 없이 다리다. 얇으면 어른이 지날 때 부러져 함께 떨어지고, 아이는 지나간다. 가운데를 받치면 어른도 지난다', () => {
  const thick = cross(0.03);
  ok.ok(Math.abs(thick.at(1)[0] - 3) < 0.05 && all(thick, '다리널').length === 1);
  const thin = cross(0.004);
  ok.ok(all(thin, '다리널').length > 1 && thin.at(1)[1] < -1 && thin.own.bodies.read.of(thin.k(1)).wounds.leg > 0, JSON.stringify(thin.at(1)));
  ok.ok(felt(thin, 1).some((f) => f.what === 'hit'));
  const kid = cross(0.004, { tall: 1.1, kg: 18, strong: 3, age: 6 });
  ok.ok(kid.at(1)[0] > 2.5 && all(kid, '다리널').length === 1, kid.at(1).join());
  const prop = cross(0.004, {}, 1);
  ok.ok(prop.at(1)[0] > 2.5 && all(prop, '다리널').length === 1, prop.at(1).join());
});
test('받치던 것을 빼면 그 위의 것이 떨어진다. 넓게 받친 것은 하나가 빠져도 서 있다', () => {
  const pull = (X) => {
    const w = world([man(1, [X[0], 0, -0.6])], [...X.map((x) => ({ kind: '받침', at: { p: [x, 0, 0] } })), { kind: '널', at: { p: [0, 0.4, 0] } }, { kind: '잔', at: { p: [0.9, 0.46, 0] } }], { 1: [[{ act: { do: 'join', how: 'grip', what: { p: [X[0], 0, 0], like: '받침', at: [X[0], 0.2, -0.2] }, n: 1 } }, go([X[0], 0, -3])]] }, { more });
    w.run(10);
    ok.ok(quiet(w));
    return [at(w, '널')[1], at(w, '잔')[1]];
  };
  const two = pull([-1, 1]);
  ok.ok(two[0] < 0.35, two.join());
  const three = pull([-1.2, -0.4, 1]);
  ok.ok(Math.abs(three[0] - 0.4) < 0.02 && three[1] > 0.4, three.join());
});
test('13-12 · 버그 13: 누운 몸 위의 들보는 아무도 들지 않으면 그대로 있다. 혼자는 못 일어나고, 남이 치우면 일어난다', () => {
  const under = (kind, r, help) => {
    const w = world([man(1, [0, 0, 0]), man(2, [-1.6, 0, 1.1], { dir: [0, -1], strong: 24 }), man(3, [1.6, 0, 1.1], { dir: [0, -1], strong: 24 })], [{ kind, at: { p: [0, 0, 2.5] } }], { 1: [[pose('lie', [0, 0, 0], [0, 1]), rest(10), pose('stand'), rest(1)], [rest(60), pose('stand')], [rest(9000)]], ...(help ? Object.fromEntries([2, 3].map((k) => [k, [[rest(30), { act: { do: 'join', how: 'grip', what: { p: [0, 0.28, 0.3], like: kind, at: [k === 2 ? -1.6 : 1.6, 0.28 + 2 * r, 0.3] }, n: 1 }, till: { give: 1 }, for: 20 }, go([k === 2 ? -1.6 : 1.6, 0, 3]), rest(9000)]]])) : {}) }, { more });
    w.run(5);
    move(w, kind, [0, 0.2805, 0.3]);
    w.run(20);
    return w;
  };
  const a = under('들보', 0.12);
  ok.ok(Math.abs(at(a, '들보')[1] - 0.28) < 0.01 && one(a, '들보').at.p, JSON.stringify(one(a, '들보').at));
  ok.equal(a.T.pose(a.k(1)), 'lie');
  ok.ok(felt(a, 1).some((f) => f.what === 'press' && f.n > 90));
  a.run(3600);
  ok.ok(Math.abs(at(a, '들보')[1] - 0.28) < 0.01 && a.T.pose(a.k(1)) === 'lie');
  const b = under('들보', 0.12, 1);
  b.run(70);
  ok.equal(b.T.pose(b.k(1)), 'stand', JSON.stringify([one(b, '들보').at, felt(b, 2)]));
  /* 짝: 가벼운 것이면 제가 밀치고 일어난다 */ const c = under('장대', 0.04);
  ok.equal(c.T.pose(c.k(1)), 'stand');
  ok.ok(at(c, '장대')[1] < 0.1);
});
test('세워 둔 발은 센 바람에 넘어가고, 여린 바람에는 선다. 벽 뒤에 있으면 센 바람에도 선다', () => {
  const blow = (v, lee) => {
    const w = world([man(1, [5, 0, 5])], [{ kind: '발', at: { p: [0, 0.6, 0] } }, ...(lee ? [{ kind: '돌담', at: { p: [0, 0, -1.5] } }] : [])], {}, { more: { ...more, kinds: { ...more.kinds, 발: { mat: '나무', parts: [{ block: [0, 0.4, 0], h: [0.9, 1, 0.05] }], fill: 0.1 }, 돌담: { mat: '돌', parts: [{ block: [0, 1.2, 0], h: [2, 1.2, 0.5] }] } } } });
    w.own.sky.do.turn(calm(steady({ wind: v, to: [0, 1] })));
    w.run(200);
    /* 땅 끝까지 굴러갔으면 없다 */ return one(w, '발') ? w.T.at(one(w, '발').k, 0).q : [1, 0, 0, 0];
  };
  const up = (q) => Math.abs(q[0]) + Math.abs(q[2]) < 0.05;
  ok.ok(!up(blow(16)), blow(16).join());
  ok.ok(up(blow(3)));
  ok.ok(up(blow(16, 1)));
});
// 문질림으로만 멎어 있는 상자. slope 1m 에 오르는 높이, blow 바람. 세 분을 살고 change 만큼 달라진 뒤 열 분 동안 간 거리(m). 땅 끝까지 갔으면 9
const slid = ({ h, fill, slope = 0, blow = 0, change }) => {
  const a = Math.atan(slope) / 2,
    w = world([man(1, [-7, -7 * slope, -7])], [{ kind: '짐', at: { p: [0, 0, 0], q: [0, 0, Math.sin(a), Math.cos(a)] } }], { 1: [[rest(1e6)]] }, { ground: hills((x) => 100 * slope * x), more: { ...wild(null, { top: { sky: steady({ wind: blow }) } }), kinds: { 짐: { mat: '나무', parts: [{ block: [0, h[1], 0], h, fill }] } } } }),
    x = () => (one(w, '짐') ? at(w, '짐')[0] : 9);
  w.run(180);
  const x0 = x(),
    { k } = one(w, '짐');
  w.own.things.do.turn(k, change(w.T.kg(k), w.T.made(w.T.of(k))));
  w.run(600);
  return Math.abs(x() - x0);
};
test('바람에 문질림으로 겨우 선 것은 조금 가벼워지면 제때 밀린다. 덜 가벼워지면 그대로 선다', () => {
  /* 21m/s, 16kg. 21.5m/s 까지 버틴다: 제곱의 비로 스물에 하나쯤 남았다 */ const dries = (f) => slid({ h: [0.15, 0.5, 0.6], fill: 0.08, blow: 21, change: (kg, of) => ({ of: { [Object.keys(of).sort((a, b) => of[b] - of[a])[0]]: -f * kg } }) }),
    [little, much] = [dries(0.05), dries(0.08)];
  ok.ok(little < 0.01 && much > 0.05, `${little} ${much}`);
});
test('비탈에 문질림으로 겨우 선 것은 바람이 없어도 젖어 미끄러워지면 제때 미끄러진다. 덜 젖거나 덜 기울면 그대로 선다', () => {
  const wets = (slope, wet) => slid({ h: [0.5, 0.15, 0.5], fill: 0.3, slope, change: () => ({ wet }) }),
    L = [wets(0.65, 0.2), wets(0.65, 0.1), wets(0.5, 0.2)];
  ok.ok(L[0] > 1 && L[1] < 0.01 && L[2] < 0.01, L.join());
});
test('13-6 흐르는 물은 걸친 통나무를 민다. 느리면 그대로 있고 빠르면 떠내려간다(물이 흐르는 빠르기는 물 묶음이 넣는다)', () => {
  const w = world([man(1, [5, 0, 5])], [{ kind: '서까래', at: { p: [0, 0, 0] } }], {}, { more, ground: { water: Array(N * N).fill(30), wet: Array(N * N).fill('물') } }),
    k = one(w, '서까래').k,
    F = (v) => currentsOf({ things: w.T, ground: w.own.ground.read, sky: w.own.sky.read, hold: { boxes: (i) => w.T.boxes(i, 0).map((b, n) => ({ ...b, i: n, round: true })) }, clear: () => true, stream: () => [0, v], sunk: w.bench.from.sunk ? { sunk: w.bench.from.sunk } : 0, kinds: more.kinds })(k),
    stays = (v) => {
      const f = w.bench.from.frame([k], { push: F(v).map(([p, x]) => [k, p, [x[0], 0, x[2]]]) }),
        r = balance(f.P, f.L);
      return !r.moves[0];
    };
  ok.ok(F(1)[0][1][2] > 0 && F(2)[0][1][2] > 3.9 * F(1)[0][1][2]);
  ok.ok(stays(0.3) && !stays(2.5));
  ok.ok(drag(w.T.boxes(k, 0)[0], { rho: 1000, v: [0, 0, 0], fill: 1 })[1] > 0, '잠긴 만큼 뜬다');
});
test('버그 8: 겉에 보이는 것만 온다. 몇 번 감겼는지는 오고 얼마나 단단한지는 안 온다. 땅속의 길이는 오지 않는다', () => {
  const see = (deep, firm) => {
    const w = world([man(1, [0, 0, 0])], [{ kind: '널', at: { p: [0, 0, 6] } }, { kind: '끈', at: { p: [0, 0, 5] } }], { 1: [[rest(9000)]] }, { more, look: 1 }),
      S = w.bench.sub;
    for (const [x, d] of [
      [0.5, deep],
      [0.6, 0],
    ])
      S.submit([['things.gain', { kind: '말뚝', n: 1, shape: [{ rod: [[0, -d, 0], [0, 1.2, 0]], r: 0.04 }] }, { p: [x, 0, 2] }, 'x']]);
    const [a, b] = all(w, '말뚝').sort((p, q) => p.at.p[0] - q.at.p[0]),
      r = one(w, '끈');
    S.submit([['things.move', r.k, 1, r.at, { hung: a.k, on: a.k, p: [0.04, 0.6, 0] }], ['joins.tie', { a: a.k, pa: [0.04, 0.6, 0], b: b.k, pb: [-0.06, 0.6, 0], by: { k: { of: 0 }, turns: 3 }, firm }]]);
    w.run(3);
    const v = w.bench.sense.round(w.k(1));
    return v.things.filter((o) => ['말뚝', '끈'].includes(o.like));
  };
  const a = see(0.3, 0.9);
  ok.ok(a.some((o) => o.like === '끈' && o.look.winds === 3), JSON.stringify(a));
  ok.ok(a.some((o) => o.shape));
  ok.equal(JSON.stringify(see(0.9, 0.4)), JSON.stringify(a));
  ok.ok(!JSON.stringify(a).includes('firm'));
});
test('낮은 턱에 모서리만 걸친 것은 한 번 미끄러져 내려앉고 끝난다. 놓였다 떨어졌다를 되풀이하지 않는다', () => {
  for (const over of [0.002, 0.004, 0.01, 0.03]) {
    const w = world([man(1, [3, 0, 3])], [{ kind: '굽', at: { p: [0, 0, 0] } }, { kind: '빵', at: { p: [0.33 - over, 0.0525, 0.1], q: [0, 0.2298, 0, 0.9732] } }], {}, { more: { ...more, kinds: { ...more.kinds, 굽: { mat: '나무', parts: [{ block: [0, 0.026, 0], h: [0.25, 0.026, 0.25] }] } } } });
    move(w, '빵', [0.33 - over, 0.0521, 0.1]);
    w.run(8);
    w.own.ledger.do.take();
    w.run(20);
    ok.ok(quiet(w) && !w.own.ledger.do.take().some((l) => l.why === 'fall'), over + ' ' + JSON.stringify(one(w, '빵').at));
  }
});
test('걷는 이의 무게는 다리를 지나 받치는 데까지 간다. 매듭이 끝을 느슨하게 문 끈은 어른이 가운데를 밟을 때 풀려 떨어지고, 아이는 지나간다', () => {
  /* 가운데 기둥 옆에 가로대를 묶고, 두 널이 그 위에서 만난다 */ const more2 = { ...more, kinds: { ...more.kinds, 반널: { mat: '나무', parts: [{ block: [0, 0.03, 0], h: [1, 0.03, 0.3] }] }, 깊은기둥: { mat: '나무', parts: [{ rod: [[0, -0.8, 0], [0, 1.55, 0]], r: 0.08 }] }, 가로대: { mat: '나무', parts: [{ block: [0, 0.05, 0], h: [0.1, 0.05, 0.5] }] } } };
  const run = (x, pull) => {
    /* 처음부터 두 번 감겨 있다. pull 매듭이 끝을 무는 힘(N) */ const joins = [-0.42, 0.42].map((z, i) => ({ a: i, pa: [0.08, 1.55, 0], b: 2, pb: [-0.1, 0.05, z], by: { k: 5 + i, turns: 2 } })),
      w = world([man(1, [-3, 0, 0], x)], [{ kind: '깊은기둥', at: { p: [0, -1.6, -0.42] } }, { kind: '깊은기둥', at: { p: [0, -1.6, 0.42] } }, { kind: '가로대', at: { p: [0.18, -0.1, 0] } }, { kind: '반널', at: { p: [-0.83, 0, 0] } }, { kind: '반널', at: { p: [1.19, 0, 0] } }, { kind: '끈', at: { hung: 0, p: [0.08, -0.05, -0.42] } }, { kind: '끈', at: { hung: 1, p: [0.08, -0.05, 0.42] } }], { 1: [[rest(3), go([3, 0, 0])], [rest(9000)]] }, { more: { ...more2, joins, top: { joins: [pull, pull] } }, ground: gap });
    w.run(14);
    return w;
  };
  const strong = run({}, 150);
  ok.ok(strong.at(1)[0] > 2.5 && strong.own.joins.read.all().length === 2, strong.at(1).join());
  /* 두 번이면 끝을 무는 힘의 마흔다섯 배라 337N씩 버틴다. 널과 가로대의 무게가 벌써 146N씩 걸려 있고, 가운데를 밟으면 어른은 309N씩, 아이는 88N씩 더 싣는다 */ const weak = run({}, 7.5);
  ok.ok(weak.own.joins.read.all().length < 2 && weak.at(1)[1] < -0.5, weak.at(1).join() + ' ' + weak.own.joins.read.all().length);
  const kid = run({ tall: 1.1, kg: 18, strong: 3, age: 6 }, 7.5);
  ok.ok(kid.at(1)[0] > 2.5 && kid.own.joins.read.all().length === 2, kid.at(1).join());
});
test('얇은 돌판은 무거운 것을 얹으면 부러져 두 조각이 되고, 본 사람에게 조각으로 보인다. 두꺼운 것은 그대로다', () => {
  const run = (th) => {
    const w = world([man(1, [0, 0, 3])], [{ kind: '굄', at: { p: [-1.4, 0, 0] } }, { kind: '굄', at: { p: [1.4, 0, 0] } }, { kind: '얇은판', at: { p: [0, 0.5, 0] } }, { kind: '큰돌', at: { p: [0, 0.5 + 2 * th, 0] } }], { 1: [[rest(9000)]] }, { more: { ...more, kinds: { ...more.kinds, 굄: { mat: '돌', parts: [{ block: [0, 0.25, 0], h: [0.15, 0.25, 0.4] }] }, 얇은판: { mat: '돌', parts: [{ plate: [0, th, 0], u: [1, 0, 0], v: [0, 0, 1], a: 1.5, b: 0.4, th }] }, 큰돌: { mat: '돌', parts: [{ block: [0, 0.2, 0], h: [0.2, 0.2, 0.2] }] } } } });
    w.bench.sub.submit([['things.move', one(w, '큰돌').k, 1, one(w, '큰돌').at, { p: [0, 0.505 + 2 * th, 0] }]]);
    w.run(20);
    return all(w, '얇은판').length;
  };
  /* 부러진 도막이 떨어진 돌에 또 깔리면 더 깨진다 */ const [thin, thick] = [run(0.012), run(0.08)];
  ok.ok(thin >= 2 && thick === 1, [thin, thick].join());
});
test('이은 뼈대는 기둥을 빼면 무너지되 곧 멎고, 옆으로 기어가지 않는다', () => {
  const K = { ...more.kinds, 얕은기둥: { mat: '나무', parts: [{ rod: [[0, -0.05, 0], [0, 2, 0]], r: 0.07 }] }, 긴보: { mat: '나무', parts: [{ rod: [[-1.2, 0.05, 0], [1.2, 0.05, 0]], r: 0.05 }] } },
    Q = [0, 0.7071068, 0, 0.7071068],
    moving = (w) => w.T.all().filter((o) => o.at.way && o.kind !== '사람').length,
    /* 무게중심의 자리 */ mid = (w) => {
      const L = [...all(w, '얕은기둥'), ...all(w, '긴보')],
        kg = L.reduce((s, o) => s + w.T.kg(o.k), 0);
      return [0, 1, 2].map((i) => L.reduce((s, o) => s + w.T.kg(o.k) * w.T.boxes(o.k, w.own.time.read.now())[0].c[i], 0) / kg);
    };
  const w = world([man(1, [0, 0, 6])], [...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => ({ kind: '얕은기둥', at: { p: [x, 0, z] } })), ...[-1, 1].map((z) => ({ kind: '긴보', at: { p: [0, 2, z] } })), ...[-1, 1].map((x) => ({ kind: '긴보', at: { p: [x, 2.1, 0], q: Q } }))], { 1: [[rest(9000)]] }, { more: { ...more, kinds: K } }),
    post = (x, z) => all(w, '얕은기둥').find((o) => Math.abs(at(w, o)[0] - x) < 0.1 && Math.abs(at(w, o)[2] - z) < 0.1);
  for (const b of all(w, '긴보')) {
    const a = w.T.at(b.k, 0),
      side = Math.abs(a.q[1]) > 0.1;
    for (const e of [-1, 1]) w.bench.sub.submit([['joins.tie', { a: b.k, b: post(side ? a.p[0] : e, side ? -e : a.p[2]).k, pa: [e, 0.05, 0], pb: [0, a.p[1] + 0.05, 0], by: { fit: 1 }, firm: 1 }]]);
  }
  w.run(30);
  ok.equal(moving(w), 0);
  const drop = (o) => w.bench.sub.submit([...w.own.joins.read.of(o.k).map((j) => ['joins.untie', j.i]), ['things.lose', o.k, 1, o.at, '시험']]);
  drop(post(-1, -1));
  w.run(20);
  drop(all(w, '얕은기둥')[0]);
  w.run(45);
  const c = mid(w);
  ok.ok(c[1] < 1.2, '무너졌다 ' + c);
  ok.equal(moving(w), 0);
  ok.ok(Math.abs(c[0]) < 1.2 && Math.abs(c[2]) < 1.2, '제자리 둘레다 ' + c);
  w.run(120);
  ok.deepEqual(mid(w), c);
});
test('걸쳐 놓은 널은 떨어진 것에 맞아도 휜다. 부러지는 데 드는 일보다 세면 부러지고, 땅에 누운 널은 안 부러진다', () => {
  const run = (kg, h, th, up = 0.8) => {
    const K = { ...more.kinds, 걸친널: { mat: '나무', parts: [{ block: [0, th, 0], h: [1, th, 0.2] }] }, 굄돌: { mat: '돌', parts: [{ block: [0, up / 2, 0], h: [0.05, up / 2, 0.3] }] }, 짐돌: { mat: '돌', parts: [{ block: [0, 0.1, 0], h: [0.1, 0.1, 0.1] }], fill: kg / 20 } },
      w = world([man(1, [0, 0, 5])], [...(up ? [-0.95, 0.95].map((x) => ({ kind: '굄돌', at: { p: [x, 0, 0] } })) : []), { kind: '걸친널', at: { p: [0, up, 0] } }, { kind: '짐돌', at: { p: [3, 0, 0] } }], { 1: [[rest(900)]] }, { more: { ...more, kinds: K } });
    w.run(1);
    move(w, '짐돌', [0, up + 2 * th + h, 0]);
    w.run(8);
    return all(w, '걸친널').length;
  };
  /* 손셈: 34MPa에서 부러지기까지 삼키는 일이 두께 2cm는 108J, 5cm는 271J */ ok.deepEqual([run(10, 0.5, 0.01), run(30, 0.6, 0.01), run(20, 0.8, 0.025), run(30, 2, 0.025)], [1, 2, 1, 2]);
  ok.equal(run(30, 0.6, 0.01, 0), 1);
});
test('놓여 있던 가벼운 것이 떨어진 것에 옆으로 맞으면 함께 갈 만큼만 받는다. 무거운 것은 거의 그대로고 친 것이 튄다', () => {
  const run = (kg) => {
    const K = { ...more.kinds, 놓인것: { mat: '나무', parts: [{ block: [0, 0.05, 0], h: [0.05, 0.05, 0.05] }], fill: kg / 0.56 }, 날아온것: { mat: '돌', parts: [{ block: [0, 0.05, 0], h: [0.05, 0.05, 0.05] }], fill: 0.8 } },
      w = world([man(1, [0, 0, 5])], [{ kind: '놓인것', at: { p: [0, 0, 0] } }, { kind: '날아온것', at: { p: [-0.6, 0.02, 0] } }], { 1: [[rest(900)]] }, { more: { ...more, kinds: K } }),
      o = one(w, '날아온것');
    w.bench.sub.submit([['things.move', o.k, 1, o.at, { way: [o.at.p], from: 36000, v: 0, end: 36001, q: [0, 0, 0, 1], falls: 1, go: { v: [6, 0, 0], w: [0, 0, 0] } }]]);
    let fast = 0;
    for (let i = 0; i < 6; i++) {
      w.run(1);
      fast = Math.max(fast, Math.sqrt((one(w, '놓인것').at.go?.v ?? [0]).reduce((s, v) => s + v * v, 0)));
    }
    return { fast, x: at(w, '놓인것')[0], me: at(w, '날아온것')[0] };
  };
  const light = run(0.1),
    heavy = run(60);
  ok.ok(light.fast < 12 && light.x > 0.3, JSON.stringify(light));
  ok.ok(heavy.x < 0.1 && heavy.me < 0, JSON.stringify(heavy));
});
// 쥔 것을 그 바람에 다섯 분 안에 놓치나. n 쥔 사람 수, 팔을 다친 만큼 · 앓는 만큼, lee 바람을 막는 담
const HELD = { 덮개: { mat: '나무', parts: [{ block: [0, 0.7, 0], h: [0.6, 0.7, 0.01] }], fill: 0.05 }, 무거운덮개: { mat: '나무', parts: [{ block: [0, 0.7, 0], h: [0.6, 0.7, 0.01] }], fill: 0.5 }, 쪽널: { mat: '나무', parts: [{ block: [0, 0.2, 0], h: [0.1, 0.2, 0.01] }] }, 돌담: { mat: '돌', parts: [{ block: [0, 1.5, 0], h: [2, 1.5, 0.2] }] } },
  loses = (kind, v, { n = 1, strong = 12, other = strong, arm = 0, sick = 0, lee } = {}) => {
    const P = [man(1, [0, 0, 0], { strong }), ...(n > 1 ? [man(2, [1, 0, 0.4], { strong: other })] : [])],
      w = world(P, [{ kind, at: { p: [0, 0, 0.4] } }, ...(lee ? [{ kind: '돌담', at: { p: [0, 0, -1.5] } }] : [])], Object.fromEntries(P.map((_, i) => [i + 1, [[grip([0, 0, 0.4], kind), rest(9000)]]])), { more: { ...more, top: { ...more.top, sky: steady({ wind: v, to: [0, 1] }) }, kinds: { ...more.kinds, ...HELD } } });
    w.run(10);
    ok.equal(one(w, kind).at.hand?.length, n, '쥐었다');
    const b = w.own.bodies.read.all()[0];
    if (arm) w.own.bodies.do.hurt(b.k, 'arm', arm);
    if (sick) w.own.bodies.do.ail(b.k, sick);
    w.run(300);
    return !one(w, kind)?.at.hand;
  },
  /* 놓치기 시작하는 바람(m/s) */ gale = (x, kind = '덮개') => [3, 5, 7, 9, 11, 13, 15, 18, 21, 25, 30, 36, 43, 52, 62, 75, 90].find((v) => loses(kind, v, x)) ?? Infinity;
test('쥔 것이 받는 힘이 쥔 손들이 버티는 힘을 넘으면 놓친다: 센 바람, 넓은 것, 무거운 것일수록 먼저. 여럿이 쥐면 합쳐 버틴다', () => {
  /* 하늘의 바람은 10m 높이의 값이다. 0.7m 높이의 덮개에는 ln(1 + 0.7 / 0.03) / ln(1 + 10 / 0.03) = 0.55 만 든다 */ const alone = gale(),
    there = alone * 0.55;
  ok.ok(there > 9 && there < 36, String(alone));
  ok.ok(gale({ strong: 6 }) < alone && gale({ strong: 24 }) > alone);
  ok.ok(gale({ arm: 90 }) < alone && gale({ sick: 70 }) < alone);
  ok.ok(gale({ n: 2 }) > alone);
  /* 여린 손과 센 손이 함께 쥐면 둘을 더한 만큼이다 */ ok.equal(gale({ n: 2, strong: 6, other: 18 }), gale({ n: 2 }));
  ok.ok(gale({}, '무거운덮개') < alone);
  ok.deepEqual([loses('쪽널', 25), loses('덮개', 25, { lee: 1 })], [false, false]);
});
test('처음부터 허공에 놓인 것도 떨어진다. 밑에 받치는 것이 있거나 매달려 있으면 그대로다. 사람도 같다', () => {
  const K = { ...more.kinds, 덩이: { mat: '돌', parts: [{ block: [0, 0.1, 0], h: [0.1, 0.1, 0.1] }] }, 단: { mat: '돌', parts: [{ block: [0, 0.5, 0], h: [0.3, 0.5, 0.3] }] } },
    put = (first, people = [man(1, [0, 0, 6])]) => {
      const w = world(people, first, Object.fromEntries(people.map((_, i) => [i + 1, [[rest(900)]]])), { more: { ...more, kinds: K } });
      return w;
    };
  for (const h of [0.1, 1, 6]) {
    const w = put([{ kind: '덩이', at: { p: [0, h, 0] } }]);
    ok.ok(one(w, '덩이').at.way, '세운 초에 벌써 떨어지기 시작한다');
    const b = put([{ kind: '덩이', at: { p: [0, h, 0] } }]).save();
    w.run(5);
    ok.ok(Math.abs(at(w, '덩이')[1]) < 0.02, h + ' ' + at(w, '덩이'));
    ok.ok(JSON.stringify(b).includes('"falls":1'), '저장해도 떨어지는 중이다');
  }
  /* 짝: 같은 높이라도 단 위면 그대로다. 단을 허공에 두면 둘이 함께 내려온다 */ const a = put([{ kind: '단', at: { p: [0, 0, 0] } }, { kind: '덩이', at: { p: [0, 1, 0] } }]);
  a.run(5);
  ok.equal(at(a, '덩이')[1], 1);
  const c = put([{ kind: '단', at: { p: [0, 2, 0] } }, { kind: '덩이', at: { p: [0, 3, 0] } }]);
  c.run(6);
  ok.ok(at(c, '단')[1] < 0.35 && at(c, '덩이')[1] < 1.1, [at(c, '단'), at(c, '덩이')].join(' '));
  const d = put([], [man(1, [0, 3, 0]), man(2, [2, 0, 0])]),
    y = (k) => d.at(k)[1];
  d.run(4);
  ok.ok(Math.abs(y(1)) < 0.02 && y(2) === 0, [y(1), y(2)].join());
  const hurt = (k) => Object.values(d.own.bodies.read.of(d.k(k)).wounds).reduce((s, v) => s + v, 0);
  ok.ok(hurt(1) > 1 && hurt(2) === 0, [hurt(1), hurt(2)].join());
});
test('저에게서 잰 몸에 도로 기댄 짐은 그 몸에서 잰 것으로 적히지 않는다. 땅에서 잰 몸에 얹힌 짐은 그 몸에서 잰다', () => {
  const run = (rides) => {
    const w = world([man(1, [0, 0, 0], { at: { pose: 'lie' } })], [{ kind: '짐', at: { p: [0, 0.28, 0] } }], { 1: [[rest(99)]] }, { more: { kinds: { 짐: { mat: '돌', parts: [{ block: [0, 0.1, 0], h: [0.15, 0.1, 0.15], fill: 0.2 }] } }, mats: { 돌: { dens: 2500 } } } }),
      k = w.T.all().find((o) => o.kind === '짐').k,
      me = w.k(1),
      a = w.T.at(k, 0),
      b = w.T.at(me, 0);
    if (rides) w.bench.sub.submit([['things.move', me, 1, w.T.of(me).at, w.T.seat(k, b.p, b.q, 0)]]);
    return w.bench.from.seat(k, a.p, a.q).on === me;
  };
  ok.deepEqual([run(0), run(1)], [true, false]);
});
