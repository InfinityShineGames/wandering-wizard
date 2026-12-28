// 힘을 주고, 함께 들고, 던지고, 파는 장면. 까닭을 뒤집은 짝을 함께 둔다
import test from 'node:test';
import ok from 'node:assert/strict';
import { world, man, go, grip, rest, drop, lay, force, pose } from './kit.js';
import { more } from './tools.js';
import { yard, one as body, live } from './yard.js';
const D = [0, -1, 0],
  near = (p, q, d = 0.05) => p.every((v, i) => Math.abs(v - q[i]) < d),
  one = (w, kind) => w.T.all().find((o) => o.kind === kind),
  at = (w, kind) => w.T.at(one(w, kind).k, w.own.time.read.now()).p,
  felt = (w, k) => (w.log[k] ?? []).flatMap((v) => v.felt ?? []),
  end = (p, x) => [p[0] + x, p[1], p[2]];
const TILL = { till: { give: 1 } };
// 들보 하나를 저마다 제 자리에서 쥔다. till 이라 모자라면 붙들고 기다린다
const take = (x, kind, r) => ({ act: { do: 'join', how: 'grip', what: { p: [0, 0, 0.5], like: kind, at: [x, 2 * r, 0.5] }, n: 1 }, ...TILL, for: 60 });
const three = ({ plans, kind = '들보', r = 0.12, order = [1, 2, 3], salt, saved, x = {} }) => {
  const P = { 1: man(1, [-1.8, 0, 0], x[1]), 2: man(2, [0, 0, 0], x[2]), 3: man(3, [1.8, 0, 0], x[3]) };
  return world(order.map((k) => P[k]), [{ kind, at: { p: [0, 0, 0.5] } }], plans, { more, salt, saved });
};
const carry = (to, kind, r, last = []) => Object.fromEntries([1, 2, 3].map((k) => [k, [[take([-1.8, 0, 1.8][k - 1], kind, r), rest(3), go([[-1.8, 0, 1.8][k - 1], 0, to[k - 1]]), ...last]]]));
test('혼자 못 드는 들보는 붙들고 있다가, 힘이 다 모인 초에 함께 들린다', () => {
  const plans = carry([4, 4, 4], '들보', 0.12);
  plans[2] = [[rest(5), ...plans[2][0]]];
  const w = three({ plans });
  w.run(4);
  ok.ok(one(w, '들보').at.p, '둘이 80kg까지 드는데 101kg이다');
  w.run(4);
  ok.equal(one(w, '들보').at.hand.length, 3);
  w.run(20);
  ok.ok(near(at(w, '들보'), [0, at(w, '들보')[1], 4.4], 0.15), '셋과 함께 갔다 ' + at(w, '들보'));
  /* 짝: 셋째가 여린 아이면 끝내 안 들리고 무거운 줄 느낀다 */ const c = three({ plans, x: { 2: { tall: 1.1, kg: 18, strong: 3, age: 6 } } });
  c.run(100);
  ok.ok(one(c, '들보').at.p && felt(c, 1).some((f) => f.what === 'heavy'));
});
test('13-3 셋이 들보를 들고 가다 둘이 다른 쪽으로 가면 하나가 끌려간다. 사람의 차례와 번호를 바꿔도 같다', () => {
  const S = new Set(),
    R = [];
  for (const [order, salt] of [
    [[1, 2, 3], 0],
    [[3, 1, 2], 1],
    [[2, 3, 1], 7],
  ]) {
    const w = three({ plans: carry([6, 6, -6], '들보', 0.12), order, salt });
    w.run(16);
    R.push(w);
    S.add(JSON.stringify([1, 2, 3].map((k) => w.at(k)).concat([at(w, '들보')])));
  }
  ok.equal(S.size, 1, [...S].join('\n'));
  const w = R[0];
  ok.ok(w.at(3)[2] > -0.8, '셋째는 제 쪽으로 못 갔다 ' + w.at(3));
  ok.ok(w.at(1)[2] > 2 && at(w, '들보')[2] > 1, '들보는 둘의 쪽으로 갔다');
  ok.ok(felt(w, 3).some((f) => f.what === 'pull' && f.dir[1] > 0.5), '끌리는 쪽을 느낀다');
  /* 짝: 하나가 둘보다 세면 거꾸로다 */ const s = three({ plans: carry([6, 6, -6], '들보', 0.12), x: { 3: { strong: 48 } } });
  s.run(16);
  ok.ok(at(s, '들보')[2] < 0.2, at(s, '들보').join());
});
test('13-3 하나가 손을 놓았을 때 남은 둘이 버티면 들려 있고, 못 버티면 그 초에 떨어져 밑에 있던 사람이 다친다', () => {
  const run = (kind, r) => {
    const plans = carry([0, 0, 0], kind, r);
    for (const k of [1, 2, 3]) plans[k] = [[plans[k][0][0], ...(k === 2 ? [rest(20), drop(0)] : []), rest(1000)]];
    const P = [man(1, [-1.8, 0, 0]), man(2, [0, 0, 0]), man(3, [1.8, 0, 0]), man(4, [0.9, 0, 0.5], { body: { hunger: 0, thirst: 0, tired: 0, sleepy: 0, gut: 0 } })];
    plans[4] = [[rest(3), pose('lie', [0.9, 0, 1.2], [0, 1]), rest(1000)]];
    const w = world(P, [{ kind, at: { p: [0, 0, 0.5] } }], plans, { more });
    return w;
  };
  const a = run('들보', 0.12);
  a.run(15);
  ok.equal(one(a, '들보').at.hand?.length, 3);
  a.run(15);
  ok.ok(!one(a, '들보').at.hand && at(a, '들보')[1] < 0.4, '101kg을 둘이 못 든다');
  ok.ok(felt(a, 4).some((f) => f.what === 'hit') && Object.keys(a.own.bodies.read.of(a.k(4)).wounds).length, JSON.stringify([felt(a, 4), at(a, '들보')]));
  ok.ok(felt(a, 1).some((f) => f.what === 'heavy'));
  const b = run('서까래', 0.07);
  b.run(30);
  ok.deepEqual(one(b, '서까래').at.hand.length, 2, '34kg은 둘이 든다');
  ok.ok(!felt(b, 4).some((f) => f.what === 'hit'));
});
// 베기
const LOG = { p: [0, 0.06, 0.5], like: '장대', at: [0, 0.14, 0.5] },
  chop = force(LOG, D, 1, 0, { with: 0, ...TILL });
const chops = (tools, waits = [], opt) => {
  const X = [-0.6, 0.6, 1.2],
    P = [man(1, [-0.4, 0, 0]), man(2, [0.4, 0, 0]), man(3, [0.7, 0, 0.8])].slice(0, tools.length);
  return world(P, [{ kind: '널', at: { p: [0, 0, 0.5] } }, { kind: '장대', at: { p: [0, 0.06, 0.5] } }, ...tools.map((kind, i) => ({ kind, at: { p: [X[i], 0, 0] } }))], Object.fromEntries(tools.map((kind, i) => [i + 1, [[grip([X[i], 0, 0], kind), ...(waits[i] ? [rest(waits[i])] : []), chop, drop(0), rest(3000)]]])), { more, ...opt });
};
const broke = (w, most = 600) => {
  for (let i = 0; i < most; i++) {
    w.run(1);
    if (w.T.all().filter((o) => o.kind === '장대').length > 1) return i + 1;
  }
  return Infinity;
};
const spent = (w, k) => w.did(k).find((d) => d.do === 'force')?.sec;
// 대야의 가루와 물을 맨손으로 함께 친다. 셋째는 늦게 온다
const knead = (n, late) => {
  const at = [[0, 0, 0.6], [0, 0, -0.6], [0.6, 0, 0]],
    L = at.slice(0, n).map((p, i) => body(i + 1, p, { dir: [-p[0], -p[2]], skill: { 굽기: 1 } })),
    press = { act: { do: 'force', with: null, on: { p: [0, 0, 0], like: '메밀' }, dir: D, size: 1 }, till: { give: 0 } },
    w = live(yard('hill', { first: [{ kind: '대야', at: { p: [0, 0, 0] } }, { kind: '메밀', n: 2.4, at: { in: 0 }, s: { fine: 126700 } }, { kind: '샘물', n: 1, at: { in: 0 } }], people: L }), { plans: Object.fromEntries(L.map((q) => [q.key, [[...(q.key === 3 ? [rest(late)] : []), press, rest(9)]]])) }),
    kg = w.kg();
  w.run(4000);
  ok.ok(w.all('메밀')[0].shape, '덩이로 섰다');
  ok.ok(Math.abs(w.kg() - kg) < 1e-5, '치는 동안 무게는 같다');
  return L.map((q) => w.did(q.key).find((d) => d.do === 'force').sec);
};
// 받침 위의 장대를 도끼로 함께 벤다
const hew = (n, late) => {
  const w = chops(Array(n).fill('도끼'), [0, 0, late]),
    kg = () => w.T.all().filter((o) => o.kind === '장대').reduce((s, o) => s + w.T.kg(o.k), 0),
    was = kg();
  ok.ok(broke(w) < Infinity);
  w.run(3);
  ok.ok(Math.abs(kg() - was) < 1e-6, '갈라져도 무게는 같다');
  return Array.from({ length: n }, (_, i) => spent(w, i + 1));
};
test('13-10 둘이 함께 두드리면 받은 일이 더해져 쌓인다. 셋째가 늦게 거들면 그만큼 일찍, 모두 같은 초에 끝나고 앞의 둘은 처음부터 센다. 베는 것도 치대는 것도 같다', () => {
  /* 이기는 일은 되어 가며 단단함이 달라져 꼭 반은 아니다 */ for (const [work, late, slack] of [
    [hew, 60, 0],
    [knead, 100, 0.05],
  ]) {
    const [a] = work(1, late),
      [b, c] = work(2, late),
      [d, e, f] = work(3, late);
    ok.equal(b, c);
    ok.ok(Math.abs(b - a / 2) <= 1 + slack * a, `${a} ${b}`);
    ok.equal(d, e);
    ok.ok(Math.abs(f + late - d) <= 1 + slack * a, `${f} ${d}`);
    ok.ok(Math.abs(d - (late + ((b - late) * 2) / 3)) <= 2 + slack * a, `${b} ${d}`);
  }
  /* 짝: 날이 없는 것으로는 안 갈린다 */ ok.equal(broke(chops(['뭉툭'])), Infinity);
});
test('베다 만 데는 그대로 남아 다른 사람이 이어 벤다. 가운데에서 저장해 이어도 같다', () => {
  const a = chops(['도끼', '도끼'], [0, 0]);
  a.run(80);
  const cut = one(a, '장대').s.work;
  ok.ok(Object.keys(cut).some((k) => k.startsWith('cut')), JSON.stringify(cut));
  const S = a.save(),
    b = chops(['도끼', '도끼'], [0, 0], { saved: S });
  a.run(200);
  b.run(200);
  ok.equal(JSON.stringify(b.save().own), JSON.stringify(a.save().own));
});
test('던진 돌은 날아가 맞은 사람을 다치게 하고, 그 초에 비켜선 사람은 안 맞는다', () => {
  const run = (moves, size = 1) => {
    const w = world([man(1, [0, 0, 0]), man(2, [0, 0, 4], { dir: [0, -1] })], [{ kind: '돌멩이', at: { p: [0, 0, 0.4] } }], { 1: [[grip([0, 0, 0.4], '돌멩이'), force({ hand: 0 }, [0, 0.12, 1], size, 1, { let: 1 }), rest(50)]], 2: [[rest(1), ...(moves ? [go([3, 0, 4])] : []), rest(50)]] }, { more });
    w.run(12);
    return w;
  };
  const a = run(0);
  ok.ok(felt(a, 2).some((f) => f.what === 'hit' && f.n > 3), JSON.stringify(felt(a, 2)) + at(a, '돌멩이'));
  ok.ok(!felt(run(1), 2).some((f) => f.what === 'hit'));
  ok.ok(at(run(1), '돌멩이')[2] > at(run(1, 0.2), '돌멩이')[2] + 0.5, '세게 던지면 멀리 간다');
});
test('무거운 함은 세게 밀어야 밀리고, 둘이 밀면 약하게 밀어도 밀린다', () => {
  const push = (sizes) => {
    const w = world(sizes.map((_, i) => man(i + 1, [i ? 0.2 : -0.2, 0, -0.5])), [{ kind: '함', at: { p: [0, 0, 0] } }], Object.fromEntries(sizes.map((s, i) => [i + 1, [[force({ p: [0, 0, 0], like: '함', at: [i ? 0.15 : -0.15, 0.2, -0.2] }, [0, 0, 1], s, 5)]]])), { more: { kinds: { 함: { mat: '나무', parts: [{ block: [0, 0.2, 0], h: [0.3, 0.2, 0.2] }], fill: 1 } } } });
    w.run(12);
    return at(w, '함')[2];
  };
  ok.ok(push([1]) > 0.1, '' + push([1]));
  ok.ok(Math.abs(push([0.4])) < 0.02);
  ok.ok(push([0.6, 0.6]) > 0.1);
});
test('버그 4: 둘이 한 데를 파고 쌓아도, 쌓던 데를 도로 파도 흙의 합이 같다. 넓은 날이 더 떠낸다', () => {
  const dig = (tool, size = 1) => {
    const w = world([man(1, [0, 0, 0]), man(2, [0, 0, 1.6], { dir: [0, -1] })], [{ kind: tool, at: { p: [0.3, 0, 0.2] } }, { kind: tool, at: { p: [0.3, 0, 1.4] } }], { 1: [[grip([0.3, 0, 0.2], tool), force({ p: [0, 0, 0.8] }, [1, -1, 0], size, 200, { with: 0 })]], 2: [[grip([0.3, 0, 1.4], tool), force({ p: [0, 0, 0.8] }, [1, -1, 0], size, 120, { with: 0 }), force({ p: [0.9, 0, 0.9] }, [-1, -1, 0], size, 90, { with: 0 })]] }, { more }),
      g = w.own.ground.read,
      kg = g.total() + w.T.total();
    w.run(230);
    const H = Array.from({ length: g.N * g.N }, (_, c) => g.dug(c));
    /* 땀과 숨처럼 몸에서 드나든 것은 장부에 있다 */ ok.ok(Math.abs(g.total() + w.T.total() - kg - Object.values(w.bench.sub.outside()).reduce((a, b) => a + b, 0)) < 1e-6);
    ok.ok(Math.abs(H.reduce((s, v) => s + v, 0)) < 1e-9);
    return H.filter((v) => v < 0).reduce((s, v) => s - v, 0);
  };
  const a = dig('삽');
  ok.ok(a > 0.01, '' + a);
  ok.ok(dig('돌멩이') < a / 3);
  ok.ok(dig('삽', 0.4) < a);
});
test('말뚝의 머리를 치면 땅에 박힌다. 세게 칠수록 깊다. 보는 사람은 깊이를 모른다(버그 8)', () => {
  const drive = (size, sec) => {
    const w = world([man(1, [0, 0, 0]), man(2, [2, 0, 0.6], { dir: [-1, 0] })], [{ kind: '말뚝', at: { p: [0, 0, 0.5] } }, { kind: '망치', at: { p: [0.4, 0, 0] } }], { 1: [[grip([0.4, 0, 0], '망치'), force({ p: [0, 0, 0.5], like: '말뚝', at: [0, 1.2, 0.5] }, D, size, sec, { with: 0 }), rest(9)]], 2: [[rest(1000)]] }, { more });
    w.run(sec + 3);
    return w;
  };
  const a = -at(drive(1, 60), '말뚝')[1],
    b = -at(drive(0.4, 60), '말뚝')[1];
  ok.ok(a > 0.1 && a > b * 1.2, `${a} ${b}`);
});
test('맨손으로 치면 얼굴을 가리키든 점을 가리키든 같은 부딪힘이다. 상처는 세기와 맞은 데에서 나오고, 여린 주먹은 자국만 남긴다. 약한 매도 거듭 맞으면 쌓인다', () => {
  const hit = (on, size, x = {}) => {
    const w = world([man(1, [0, 0, 0], x), man(2, [0, 0, 0.7], { dir: [0, -1] })], [], { 1: [[force(on, [0, 0, 1], size)], [rest(50)]], 2: [[rest(50)]] }, { more });
    w.run(3);
    return [w.own.bodies.read.of(w.k(2)).wounds, felt(w, 2).filter((f) => f.what === 'hit').map((f) => [f.where, f.n])];
  };
  const face = hit({ p: [0, 0, 0.7], face: 2 }, 1);
  ok.deepEqual(face, hit({ p: [0, 0, 0.7], like: '사람' }, 1));
  ok.ok(face[1].length === 1 && face[1][0][1] > 5, JSON.stringify(face));
  ok.ok(hit({ p: [0, 0, 0.7], face: 2 }, 0.3)[1][0][1] < face[1][0][1]);
  ok.ok(hit({ p: [0, 0, 0.7], face: 2 }, 0.3)[0].body < 1);
  /* 짝: 머리를 치면 다친다. 어른 둘 몫의 힘이면 몸도 다친다 */ ok.ok(hit({ p: [0, 0, 0.7], like: '사람', at: [0, 1.6, 0.53] }, 1)[0].head > 20);
  ok.ok(hit({ p: [0, 0, 0.7], face: 2 }, 1, { strong: 24 })[0].body > 3);
  /* 같은 매를 여러 번: 저마다는 작아도 쌓이고, 쌓인 것이 한 번 세게 맞은 것보다 크지는 않다 */ const many = (n, J) => {
    const w = world([man(1, [0, 0, 3])], [], { 1: [[rest(900)]] }, { more });
    for (let i = 0; i < n; i++) {
      w.bench.sub.submit([['blows.put', { on: w.k(1), p: [0, 1.2, 3], dir: [0, 0, 1], J, P: 0, hard: Infinity, part: 'body' }]]);
      w.run(2);
    }
    return w.own.bodies.read.of(w.k(1)).wounds.body ?? 0;
  };
  ok.ok(many(1, 12) > 1 && many(1, 12) < 8, String(many(1, 12)));
  ok.ok(many(10, 12) > 5 * many(1, 12) && many(10, 12) < many(1, 120), [many(10, 12), many(1, 120)].join());
  /* 짝: 토닥이는 것은 백 번이어도 상처가 아니다 */ ok.ok(many(100, 1) < 1, String(many(100, 1)));
});
test('긴 것의 한쪽 끝만 쥐면 먼 끝이 땅에 끌린다. 가운데를 쥐거나 두 끝을 쥐면 반듯이 들린다', () => {
  const run = (X, kind = '서까래', r = 0.07) => {
    const w = world(X.map((x, i) => man(i + 1, [x, 0, 0])), [{ kind, at: { p: [0, 0, 0.5] } }], Object.fromEntries(X.map((x, i) => [i + 1, [[take(x, kind, r), rest(3), go([x, 0, 3]), rest(900)]]])), { more });
    w.run(20);
    const o = one(w, kind),
      b = w.T.boxes(o.k, w.own.time.read.now())[0];
    ok.equal(o.at.hand?.length, X.length);
    return { low: b.c[1] - b.e[1], high: b.c[1] + b.e[1], z: b.c[2], w };
  };
  const tip = run([1.8]);
  ok.ok(Math.abs(tip.low) < 0.06 && tip.high > 0.9, JSON.stringify([tip.low, tip.high]));
  ok.ok(tip.z > 2, '끌고 간다 ' + tip.z);
  ok.ok(felt(tip.w, 1).some((f) => f.what === 'heavy'));
  ok.ok(run([1, 1.8]).low < 0.06, '둘이 한쪽에만 서도 같다');
  for (const X of [[0], [-1.8, 1.8], [-1, 1.8]]) ok.ok(run(X).low > 0.6, X.join());
  ok.ok(run([0.6, 1.2, 1.8], '들보', 0.12).low < 0.06);
});
test('셋이 저마다 다른 쪽으로 가도 막대는 굳은 하나다. 쥔 데에서 팔이 닿는 만큼 안에 있다', () => {
  const run = (X, to) => {
    const w = world(X.map((x, i) => man(i + 1, [x, 0, 0])), [{ kind: '서까래', at: { p: [0, 0, 0.5] } }], Object.fromEntries(X.map((x, i) => [i + 1, [[take(x, '서까래', 0.07), rest(3), go([x + to[i][0], 0, to[i][1]]), rest(900)]]])), { more });
    let far = 0;
    for (let t = 0; t < 25; t++) {
      w.run(1);
      const o = one(w, '서까래');
      if (!o.at.g) continue;
      const q = w.T.at(o.k, w.own.time.read.now());
      /* 서까래는 x 쪽으로 누웠다가 도니, 제 쪽을 상자에서 읽는다 */ const v = w.T.boxes(o.k, w.own.time.read.now())[0].v;
      for (const [h, g] of o.at.g) {
        const p = w.T.at(h, w.own.time.read.now()).p,
          s = g[0] * (Math.sign(v[0]) || 1);
        far = Math.max(far, Math.sqrt((q.p[0] + v[0] * s - p[0]) ** 2 + (q.p[2] + v[2] * s - p[2]) ** 2));
      }
    }
    return far;
  };
  ok.ok(run([-1.8, 0, 1.8], [[-4, 0], [0, 4], [4, 0]]) < 0.75);
  ok.ok(run([-1.8, -0.6, 0.6, 1.8], [[0, 4], [0, 4], [0, 4], [0, -4]]) < 0.75);
});
test('혼자 쥔 가는 막대는 꺾이고 굵은 것은 안 꺾인다. 함께 쥔 것을 당기면 겨룬다', () => {
  const bend = (kind, x = {}) => {
    const w = world([man(1, [0, 0, 0], x)], [{ kind, at: { p: [0, 0, 0.5] } }], { 1: [[grip([0, 0, 0.5], kind), force({ hand: 0 }, [0, -1, 0], 1), rest(50)]] }, { more: { ...more, kinds: { ...more.kinds, 잔가지: { mat: '나무', parts: [{ rod: [[-0.4, 0.008, 0], [0.4, 0.008, 0]], r: 0.008 }] } } } });
    w.run(4);
    return w.T.all().filter((o) => o.kind === kind).length;
  };
  ok.equal(bend('잔가지'), 2);
  ok.equal(bend('장대'), 1);
  ok.equal(bend('잔가지', { tall: 1, strong: 0.5, kg: 14, age: 4 }), 1);
});
test('함께 든 긴 들보는 벽에 걸리고 남의 몸을 민다. 비켜 가면 지나간다', () => {
  const run = (first, who = [], x = 0) => {
    const P = [man(1, [-1.8, 0, 0]), man(2, [0, 0, 0]), man(3, [1.8, 0, 0]), ...who],
      w = world(P, [{ kind: '들보', at: { p: [0, 0, 0.5] } }, ...first], Object.fromEntries([1, 2, 3].map((k) => [k, [[take([-1.8, 0, 1.8][k - 1], '들보', 0.12), go([[-1.8, 0, 1.8][k - 1] + x, 0, 6])], [rest(9000)]]]).concat([[9, [[rest(9000)]]]])), { more: { ...more, kinds: { ...more.kinds, 담장: { mat: '나무', parts: [{ block: [0, 1, 0], h: [0.3, 1, 0.1] }] } } } });
    w.run(14);
    return w;
  };
  /* 담장은 두 사람 사이에 있어 몸은 안 걸리고 들보만 걸린다 */ const wall = run([{ kind: '담장', at: { p: [0.9, 0, 3] } }]);
  ok.ok(wall.at(1)[2] < 2.6 && at(wall, '들보')[2] < 2.9, wall.at(1).join() + ' ' + at(wall, '들보'));
  ok.ok(felt(wall, 1).some((f) => f.what === 'blocked'));
  ok.ok(run([]).at(1)[2] > 5.9);
  const man9 = run([], [man(9, [0.9, 0, 3], { dir: [0, -1] })]);
  ok.ok(at(man9, '들보')[2] < 2.9 && felt(man9, 9).some((f) => f.what === 'push' && f.dir[1] > 0.9), at(man9, '들보').join() + JSON.stringify(felt(man9, 9)));
  /* 짝: 낮은 담이면 그 위로 지나간다 */ ok.ok(run([{ kind: '받침', at: { p: [0.9, 0, 3] } }]).at(1)[2] > 5.9);
});
// 낸 부딪힘들. 적바림에서 읽는다
const blows = (w, by) =>
  w.own.ledger.read
    .lines()
    .flatMap((l) => (l.ops ?? []).map(([f, b]) => ({ ...b, f, t: l.t })))
    .filter((b) => b.f === 'blows.put' && b.J > 0 && (by === undefined || b.by === w.k(by)));
test('팔이 되돌아오는 때마다 한 번 친다. 10초를 하나로 내든 열로 나눠 내든 맞은 수와 상처가 같다', () => {
  const run = (sec, n, { tool, gap = 0 } = {}) => {
    const hit = () => [/* 물러서지 않을 만큼만 */ force({ face: 2, p: [0, 0, 0.6] }, [0, 0, 1], 0.2, sec, tool ? { with: 0 } : {}), ...(gap ? [rest(gap)] : [])],
      w = world([man(1, [0, 0, 0]), man(2, [0, 0, 0.6], { dir: [0, -1] })], tool ? [{ kind: tool, at: { p: [0.3, 0, 0.1] } }] : [], { 1: [[...(tool ? [grip([0.3, 0, 0.1], tool)] : []), ...Array.from({ length: n }, hit).flat(), rest(99)]] }, { more });
    w.run(sec * n + gap * n + 5);
    /* 고단함을 언제 적느냐로 뒷매가 만분의 일쯤 다르다 */ return [blows(w, 1).length, JSON.stringify(Object.entries(w.own.bodies.read.of(w.k(2)).wounds).map(([n, v]) => [n, v.toPrecision(3)]))];
  };
  for (const tool of [undefined, '망치']) {
    const a = run(10, 1, { tool });
    ok.equal(a[0], 5);
    for (const [sec, n] of [[5, 2], [2, 5], [1, 10]]) ok.deepEqual(run(sec, n, { tool }), a, [tool, sec, n].join());
  }
  /* 짝: 사이마다 1초를 쉬면 팔이 그동안 되돌아와 낸 만큼 다 친다 */ ok.equal(run(1, 10, { gap: 1 })[0], 10);
});
test('놓인 것을 옆으로 치는 것도 사람을 치는 것과 같은 부딪힘이다. 맨손과 연장, 세고 여림을 가르는 데가 없다', () => {
  const run = (size, { tool, on = '함' } = {}) => {
    const body = on === 2,
      w = world([man(1, [0, 0, 0]), ...(body ? [man(2, [0, 0, 0.6], { dir: [0, -1] })] : [])], [...(body ? [] : [{ kind: on, at: { p: [0, 0, 0.7] } }]), ...(tool ? [{ kind: tool, at: { p: [0.4, 0, 0.1] } }] : [])], { 1: [[...(tool ? [grip([0.4, 0, 0.1], tool)] : []), force(body ? { face: 2, p: [0, 0, 0.6] } : { p: [0, 0, 0.7], like: on }, [0, 0, 1], size, 1, tool ? { with: 0 } : {}), rest(9)]] }, { more });
    w.run(6);
    return blows(w, 1)[0];
  };
  /* 세기는 끊기는 데 없이 커진다. 앞에서는 맨손이면 0.6까지 아무 일도 없다가 거기서 갑자기 쳤다 */ let was = 0;
  for (const size of [0.1, 0.3, 0.59, 0.61, 1]) {
    const b = run(size);
    ok.ok(b?.J > was, size + ' ' + b?.J);
    ok.ok(Math.abs(b.J / size / run(1).J - 1) < 0.05, size + ' ' + b.J);
    was = b.J;
  }
  /* 같은 손과 같은 연장이면 몸에도 물건에도 같은 단단함과 거의 같은 세기로 닿는다 */ for (const tool of [undefined, '망치']) {
    const a = run(0.8, { tool }),
      b = run(0.8, { tool, on: 2 });
    ok.equal(a.hard, b.hard);
    ok.ok(a.J <= b.J && a.J > 0.7 * b.J, [tool, a.J, b.J].join());
  }
  /* 짝: 연장이 무거우면 더 세다 */ ok.ok(run(0.8, { tool: '망치' }).J > 1.5 * run(0.8).J);
});
test('휘두른 것도 던진 것도 떨어진 것도 제 겉의 단단함으로 닿는다. 짚단은 살보다 무르고 돌은 단단하다', () => {
  const kinds = { ...more.kinds, 짚단: { mat: '마른풀', parts: [{ block: [0, 0.1, 0], h: [0.2, 0.1, 0.2] }], fill: 0.4 }, 돌덩이: { mat: '돌', parts: [{ block: [0, 0.03, 0], h: [0.1, 0.03, 0.05] }] } },
    mats = { ...more.mats, 마른풀: { soft: 1, dens: 150, hard: 8e6, pile: { hard: 3e4, solid: 1500 } }, 돌: { dens: 2500, hard: 1e9, hold: 6e6, stiff: 5.2e10 } };
  const run = (tool, thrown) => {
    const w = world([man(1, [0, 0, 0]), man(2, [0, 0, thrown ? 1.2 : 0.6], { dir: [0, -1] })], [{ kind: tool, at: { p: [0.3, 0, 0.1] } }], { 1: [[grip([0.3, 0, 0.1], tool), thrown ? force({ hand: 0 }, [0, 0.05, 1], 1, 1, { let: 1 }) : force({ face: 2, p: [0, 0, 0.6] }, [0, 0, 1], 1, 1, { with: 0 }), rest(99)]] }, { more: { ...more, kinds, mats } });
    w.run(6);
    const b = blows(w).filter((x) => x.on === w.k(2));
    return { hard: b[0]?.hard, J: b.reduce((s, x) => s + x.J, 0), hurt: Object.values(w.own.bodies.read.of(w.k(2)).wounds).reduce((s, v) => s + v, 0) };
  };
  for (const tool of ['짚단', '돌덩이']) ok.equal(run(tool, 0).hard, run(tool, 1).hard, tool);
  ok.ok(run('짚단', 0).hard < 1e5 && run('돌덩이', 0).hard > 1e8);
  /* 짝: 세기가 비슷해도 짚단은 멍도 안 들고 돌은 다치게 한다 */ const a = run('짚단', 0),
    b = run('돌덩이', 0);
  ok.ok(a.J > 0.4 * b.J && a.hurt < 0.05 * b.hurt, JSON.stringify([a, b]));
});
