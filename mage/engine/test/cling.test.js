// 큰 법칙 4 붙듦의 경우(docs/BIG.md). 맞닿은 겉은 닿은 넓이와 누르는 힘과 사이에 낀 것만큼 붙들고, 그보다 세게 당기면 떨어진다
// @kind 까닭을 뒤집은 짝: 사이에 낀 물의 양만, 붙는 성분만, 알갱이만, 전체의 양만 바꾼다
import test from 'node:test';
import ok from 'node:assert/strict';
import { yard, one, live } from './yard.js';
const near = (a, b, e = 1e-6) => ok.ok(Math.abs(a - b) <= e, `${a} ${b}`);
// 대야에 가루와 물을 넣고 이긴다. by 가 J 면 일을 바로 건네고, 사람이면 맨손으로 더 할 일이 없을 때까지 누른다. 나온 것의 꼴 { form, high, Pa, knit, sec }
const mash = (kind, n, water, { land = 'sky', s = {}, J = 4e4 * n, hand, kinds } = {}) => {
  const sea = land === 'sky' ? '물' : '샘물',
    push = { act: { do: 'force', with: null, on: { p: [0, 0, 0], like: kind }, dir: [0, -1, 0], size: 1 }, till: { give: 0 }, for: 3000 },
    w = live(yard(land, { kinds, first: [{ kind: '대야', at: { p: [0, 0, 0] } }, { kind, n, at: { in: 0 }, s }, ...(water ? [{ kind: sea, n: water, at: { in: 0 } }] : [])], people: hand ? [one(1, [0, 0, 0.6], { dir: [0, -1] })] : [] }), { plans: hand ? { 1: [[push, { act: { do: 'rest' }, for: 9 }]] } : {} }),
    kg = w.kg();
  if (!hand) w.bench.sub.submit([['things.turn', w.all(kind)[0].k, { work: { knead: J } }]], 0, '대역');
  w.run(hand ? 3100 : 1);
  near(w.kg(), kg);
  const o = w.all(kind)[0],
    knit = o.s.knit ?? 0;
  /* 섰으면 덩이다. 안 선 것 가운데 물이 속을 다 불리고도 남았으면 흐르고, 물이 모자라 드문드문 붙었으면 부스러진다 */ return { form: o.shape ? '선다' : w.T.soaked(o.k) > 1 ? '흐른다' : '부스러진다', high: o.shape ? 2 * o.shape[0].h[1] : 0, Pa: w.T.stands(o.k), knit, sec: hand ? w.did(1).find((d) => d.do === 'force').sec : 0 };
};
const FLOUR = { s: { fine: 126700 } },
  SOIL = { land: 'hill' };
test('사이에 낀 것만 바꾼다: 밀가루 1kg에 물을 0.1, 0.5, 1kg. 부스러지고, 덩이로 서고, 흐른다. 흙도 같은 식이다', () => {
  for (const hand of [0, 1]) {
    const f = [0, 0.1, 0.5, 1].map((w) => mash('밀', 1, w, { ...FLOUR, hand })),
      e = [0, 0.05, 0.2, 0.5].map((w) => mash('흙', 1, w, { ...SOIL, hand })),
      say = JSON.stringify([f, e]);
    for (const L of [f, e])
      ok.deepEqual(
        L.map((o) => o.form),
        ['부스러진다', '부스러진다', '선다', '흐른다'],
        say,
      );
    /* 손으로 1kg을 이기는 데 십 분에서 반 시간이다 */ if (hand) ok.ok([f[2], e[2]].every((o) => o.sec > 600 && o.sec < 1800), say);
  }
});
test('붙은 힘은 물이 느는 대로 이어져 세지다가 알맞은 데서 가장 세고, 그 뒤로 이어져 물러진다. 어느 물에서 갑자기 바뀌지 않는다', () => {
  for (const [kind, o, most] of [
    ['밀', FLOUR, 1.2],
    ['흙', SOIL, 0.6],
  ]) {
    const L = Array.from({ length: 31 }, (_, i) => mash(kind, 1, (most * i) / 30, o)),
      P = L.map((q) => q.Pa),
      top = P.indexOf(Math.max(...P)),
      say = kind + JSON.stringify(L.map((q) => [q.form, Math.round(q.Pa)]));
    /* 오르막과 내리막이 하나씩이다 */ ok.ok(P.every((v, i) => !i || (i <= top ? v >= P[i - 1] : v <= P[i - 1])), say);
    /* 가장 많이 뛴 두 눈금 사이를 잘게 나누면 뛴 만큼도 잘아진다 */ const at = P.reduce((s, v, i) => (i && Math.abs(v - P[i - 1]) > Math.abs(P[s] - P[s - 1]) ? i : s), 1),
      F = Array.from({ length: 9 }, (_, i) => mash(kind, 1, (most * (at - 1 + i / 8)) / 30, o).Pa),
      jump = Math.max(...F.map((v, i) => (i ? Math.abs(v - F[i - 1]) : 0)));
    ok.ok(jump < 0.4 * Math.abs(P[at] - P[at - 1]), `${kind} ${F}`);
    /* 부스러지다가, 서다가, 흐른다. 차례가 섞이지 않는다 */ ok.match(L.map((q) => q.form[0]).join(''), /^부+선+흐+$/, say);
  }
});
test('양을 열 배로, 십분의 일로 해도 단단함은 같고 큰 덩이만 제 무게에 퍼진다', () => {
  /* 대야가 넘치지 않는 만큼까지 */ const L = [0.03, 0.3, 3].map((n) => mash('밀', n, 0.75 * n, FLOUR)),
    say = JSON.stringify(L);
  for (const o of L) ok.ok(o.form === '선다' && Math.abs(o.Pa / L[1].Pa - 1) < 1e-3, say);
  /* 부피가 열 배면 키는 2.15배다. 0.3kg까지는 그렇고 3kg은 못 미친다 */ near(L[1].high / L[0].high, 2.154, 0.02);
  ok.ok(L[2].high < 1.8 * L[1].high, say);
});
test('붙는 성분이 없거나 껍질에 갇혀 있으면 물이 알맞아도 안 붙는다', () => {
  ok.equal(mash('재', 1, 0.2, SOIL).knit, 0);
  /* 통밀 낟알 */ ok.equal(mash('밀', 1, 0.5).form, '부스러진다');
  ok.ok(mash('밀', 1, 0.5).knit < 0.5 * mash('밀', 1, 0.5, FLOUR).knit);
});
// 땅에 1m 박힌 비탈널(deg 도)에 짐을 놓고 5초 뒤 [짐이 간 거리, 널이 간 거리](m). wet 널의 젖은 몫, own 짐의 젖은 몫, straw 사이에 짚을 깐다, man 짐 대신 이만한 무게의 사람이 선다(kg). 그때는 1분 뒤
const slide = (deg, { wet = 0, own = 0, mat = '나무', fill = 1, straw = 0, land = 'sky', man = 0 } = {}) => {
  const a = (deg * 3.14159265) / 180,
    q = [0, 0, Math.sin(a / 2), Math.cos(a / 2)],
    o = [0, 1.5 * Math.sin(a) + 0.05, 0],
    up = (d) => [o[0] - d * Math.sin(a), o[1] + d * Math.cos(a), 0],
    legs = [-1.2, 1.2].flatMap((s) => [-0.5, 0.5].map((z) => ((l) => ({ rod: [[s, 0.02, z], [s - Math.sin(a) * l, 0.02 - Math.cos(a) * l, z]], r: 0.05 }))(o[1] + s * Math.sin(a) + 1))),
    kinds = { 비탈널: [{ mat: '나무', parts: [{ block: [0, 0.05, 0], h: [1.5, 0.05, 0.6] }, ...legs] }, {}], 짐: [{ mat, fill, parts: [{ block: [0, 0.1, 0], h: [0.12, 0.1, 0.12] }] }, {}], 깔개: [{ mat: '마른풀', parts: [{ block: [0, 0.01, 0], h: [0.5, 0.01, 0.4] }] }, {}] },
    w = live(yard(land, { kinds, first: [{ kind: '비탈널', at: { p: o, q }, s: { wet } }, ...(straw ? [{ kind: '깔개', at: { p: up(0.1), q } }] : []), ...(man ? [] : [{ kind: '짐', at: { p: up(0.1 + 0.02 * straw), q }, s: { wet: own } }])], people: man ? [one(1, up(0.1 + 0.02 * straw), { kg: man })] : [] }), { plans: { 1: [[{ act: { do: 'rest' }, for: 999 }]] } }),
    at = (k) => w.T.at(k === '짐' && man ? w.k(1) : w.all(k)[0].k, w.own.time.read.now()).p,
    A = [at('짐'), at('비탈널')];
  w.run(man ? 60 : 5);
  return [at('짐'), at('비탈널')].map((p, i) => Math.hypot(...p.map((v, n) => v - A[i][n])));
};
test('붙든다, 미끄러진다: 거친 만큼 0.6인 나무 비탈은 31도 언저리에서 미끄러진다. 젖으면 일찍 미끄러지고, 마른 짚을 깔면 다시 선다. 무게가 열 배여도, 이름이 달라도 같다', () => {
  const go = (d, o) => {
      const [x, board] = slide(d, o);
      ok.ok(board < 0.01, `박힌 널은 그대로다 ${d} ${JSON.stringify(o)} ${board}`);
      return x > 0.05;
    },
    /* [처지, 서 있을 기울기, 미끄러질 기울기] */ L = [
      [{}, 30, 34],
      [{ fill: 10 }, 30, 34],
      [{ mat: '쇠', fill: 0.07 }, 30, 34],
      [{ wet: 0.5 }, 26, 31],
      [{ wet: 1 }, 23, 28],
      [{ wet: 1, own: 1 }, 15, 20],
      [{ wet: 1, own: 1, fill: 10 }, 15, 20],
      [{ wet: 1, straw: 1 }, 28, 36],
    ];
  for (const [o, stays, goes] of L) ok.deepEqual([go(stays, o), go(goes, o)], [false, true], JSON.stringify([o, stays, goes]));
});
test('선 사람도 통과 같은 셈으로 미끄러진다: 마른 널에서는 서고, 젖으면 미끄러지고, 짚을 깔면 선다. 몸무게와는 상관없다', () => {
  const L = [
      [20, {}, false],
      [28, {}, false],
      [36, {}, true],
      [15, { wet: 1 }, false],
      [28, { wet: 1 }, true],
      [28, { wet: 1, straw: 1 }, false],
    ],
    say = [];
  for (const kg of [63, 20])
    for (const [deg, o, goes] of L) {
      const far = slide(deg, { ...o, man: kg })[0];
      say.push([deg, JSON.stringify(o), kg, far]);
      ok.equal(far > 0.3, goes, JSON.stringify(say.at(-1)));
    }
});
test('이은 둘은 물속에서도 벌어지지 않는다: 쇠가 무거우면 나무째 가라앉고, 가벼우면 나무에 매달려 떠 있다', () => {
  const water = Array.from({ length: 144 }, (_, i) => [-2.75 + 0.5 * (i % 12), -2.75 + 0.5 * Math.floor(i / 12), 190]),
    run = (kg) => {
      const L = yard('sky', { water, kinds: { 토막: [{ mat: '나무', parts: [{ block: [0, 0.12, 0], h: [0.12, 0.12, 0.5] }] }, {}], 추: [{ mat: '속 빈 쇠', parts: [{ block: [0, 0.1, 0], h: [0.1, 0.1, 0.1] }] }, {}] }, first: [{ kind: '토막', at: { p: [0.25, -0.5, 0.25] } }, { kind: '추', at: { p: [0.25, -0.26, 0.25] } }] }),
        /* 부피는 8L 그대로 두고 무게만 바꾼다 */ w = live({ ...L, truth: { ...L.truth, mats: { ...L.truth.mats, '속 빈 쇠': { ...L.truth.mats.쇠, dens: kg / 0.008 } } } }, { plans: {} }),
        [a, b] = ['토막', '추'].map((k) => w.all(k)[0].k),
        spot = (k, p) => w.bench.from.spot(k, p);
      w.bench.sub.submit([['joins.tie', { a: b, pa: [0, 0, 0], b: a, pb: [0, 0.24, 0], by: { fit: 1 }, firm: 1 }]], 0, '대역');
      return [5, 55, 60].map((s) => {
        w.run(s);
        ok.equal(w.own.joins.read.of(a).length, 1);
        return { apart: Math.hypot(...spot(b, [0, 0, 0]).map((v, i) => v - spot(a, [0, 0.24, 0])[i])), y: w.T.at(a, w.own.time.read.now()).p[1] };
      });
    };
  /* 나무는 32kg에 58L, 쇠상자는 8L라 쇠가 34kg이면 물과 똑같은 무게다. 가벼우면 뜨고(1), 같으면 있던 깊이에 머물고(0), 무거우면 가라앉는다(-1) */ for (const [kg, goes] of [[5, 1], [26, 1], [34, 0], [42, -1], [62, -1]]) {
    const L = run(kg),
      y = L.at(-1).y,
      say = kg + JSON.stringify(L);
    ok.ok(L.every((o) => o.apart < 0.1), say);
    ok.equal(y < -1 ? -1 : y > -0.4 ? 1 : 0, goes, say);
  }
});
test('깨 보기: 토막 셋을 이은 뗏목은 나란히 떠 있고, 물가의 말뚝에 맨 토막은 매인 데를 안 떠난다', () => {
  const water = Array.from({ length: 144 }, (_, i) => [-2.75 + 0.5 * (i % 12), -2.75 + 0.5 * Math.floor(i / 12), 190]),
    kinds = { 토막: [{ mat: '나무', parts: [{ block: [0, 0.12, 0], h: [0.12, 0.12, 0.5] }] }, {}], 말뚝: [{ mat: '나무', parts: [{ rod: [[0, -1, 0], [0, 0.6, 0]], r: 0.06 }] }, {}] },
    run = (first, ties) => {
      const w = live(yard('sky', { water, kinds, first }), { plans: {} }),
        K = ['토막', '말뚝'].flatMap((k) => w.all(k).map((o) => o.k));
      w.bench.sub.submit(ties.map(([a, pa, b, pb]) => ['joins.tie', { a: K[a], pa, b: K[b], pb, by: { fit: 1 }, firm: 1 }]), 0, '대역');
      w.run(180);
      return { apart: ties.map(([a, pa, b, pb]) => (([p, q]) => Math.hypot(...p.map((v, i) => v - q[i])))([w.bench.from.spot(K[a], pa), w.bench.from.spot(K[b], pb)])), y: K.map((k) => w.T.at(k, w.own.time.read.now()).p[1]), joins: w.own.joins.read.all().length };
    },
    raft = run([-0.25, 0, 0.25].map((x) => ({ kind: '토막', at: { p: [x, -0.4, 0.25] } })), [[0, [0.125, 0.12, 0], 1, [-0.125, 0.12, 0]], [1, [0.125, 0.12, 0], 2, [-0.125, 0.12, 0]]]),
    moor = run([{ kind: '토막', at: { p: [2.8, -0.3, 0.25] } }, { kind: '말뚝', at: { p: [3.3, 0, 0.25] } }], [[0, [0.12, 0.2, 0], 1, [-0.38, -0.1, 0]]]),
    say = JSON.stringify([raft, moor]);
  ok.ok(raft.apart.every((v) => v < 0.1) && raft.joins === 2 && Math.max(...raft.y) - Math.min(...raft.y) < 0.1 && raft.y[0] > -0.6, say);
  ok.ok(moor.apart[0] < 0.15 && moor.joins === 1, say);
});
test('땅에서도 같다: 완만한 비탈에는 서고 문질림보다 가파른 비탈에서는 미끄러져 내려간다. 눕든 숨지든 같다. 턱의 가장자리에 선 사람은 안 미끄러진다', () => {
  const run = (y, x = 0.25, { pose, dead } = {}) => {
    const dips = Array.from({ length: 1024 }, (_, i) => [-7.75 + 0.5 * (i % 32), -7.75 + 0.5 * Math.floor(i / 32), y(-7.75 + 0.5 * (i % 32))]),
      h = -y(Math.floor(x / 0.5) * 0.5 + 0.25) / 100,
      w = live(yard('sky', { dips, people: [one(1, [x, h, 0.25], pose ? { at: { p: [x, h, 0.25], dir: [0, 1], pose } } : {})] }), { plans: { 1: [[{ act: { do: 'rest' }, for: 999 }]] } }),
      at = () => w.T.at(w.k(1), w.own.time.read.now()).p,
      p = at();
    if (dead) w.own.bodies.do.die(w.k(1), w.own.time.read.now(), '대역');
    w.run(60);
    return Math.hypot(at()[0] - p[0], at()[2] - p[2]);
  };
  /* 살과 흙은 √(0.6 × 0.7) = 0.65 */ ok.deepEqual([0.3, 0.55].map((s) => run((x) => 100 * s * (x + 8)) > 0.05), [false, false]);
  /* 선 이는 발끝을 박아 눌린 만큼 편평하게 딛는다. 누운 이보다 가파른 데까지 선다 */ ok.ok(run((x) => 80 * (x + 8)) < 0.05);
  ok.ok(run((x) => 120 * (x + 8)) > 1);
  for (const how of [{ pose: 'lie' }, { pose: 'lie', dead: 1 }]) ok.deepEqual([0.3, 0.55, 0.8].map((s) => run((x) => 100 * s * (x + 8), 0.25, how) > 1), [false, false, true], JSON.stringify(how));
  /* 2.5m 구덩이의 가장자리. 위에서도 바닥에서도 선다 */ for (const x of [-0.05, -0.25, 0.05, 0.25]) ok.ok(run((v) => (v > 0 ? 250 : 0), x) < 0.6, String(x));
});
test('떨어진다: 벽에 붙인 덩이는 붙은 넓이와 제 지금 세기만큼 버틴다. 묽게 이긴 것이 먼저 떨어지고, 마르면 버틴다', () => {
  // kind 1kg에 water kg을 부어 이겨 돌벽 옆에 area ㎡만큼 붙인다. dry 그 뒤 속의 물이 빠진 몫. 5초 뒤 버티고 있나
  const run = (kind, water, area, { dry = 0, land = 'sky', s = {} } = {}) => {
    const w = live(yard(land, { kinds: { 벽: [{ mat: '돌', parts: [{ block: [0, 0.6, 0], h: [0.05, 0.6, 0.5] }] }, {}] }, first: [{ kind: '벽', at: { p: [3, 0, 0] } }, { kind: '대야', at: { p: [0, 0, 0] } }, { kind, n: 1, at: { in: 1 }, s }, { kind: land === 'sky' ? '물' : '샘물', n: water, at: { in: 1 } }] }), { plans: {} }),
      go = (ops) => (w.bench.sub.submit(ops, 0, '대역'), w.run(1)),
      o = () => w.all(kind)[0];
    go([['things.turn', o().k, { work: { knead: 4e4 } }]]);
    if (dry) w.own.things.do.turn(o().k, { sere: dry });
    const h = o().shape[0].h,
      wall = w.all('벽')[0].k;
    go([['things.move', o().k, 1, o().at, { p: [2.95 - h[0], 0.6, 0] }], ['joins.tie', { a: o().k, pa: [h[0], h[1], 0], b: wall, pb: [-0.05, 0.6 + h[1], 0], by: { glue: 1, area }, firm: 1 }]]);
    w.run(5);
    return w.T.at(o().k, w.own.time.read.now()).p[1] > 0.55;
  };
  /* 1.5kg에 15N이다. 되직한 반죽(4.2kPa)은 40㎠, 묽은 반죽(0.7kPa)은 그 여섯 배가 있어야 버틴다 */ const flour = { s: { fine: 126700 } };
  const A = [run('밀', 0.5, 0.008, flour), run('밀', 0.5, 0.001, flour), run('밀', 0.7, 0.008, flour), run('밀', 0.7, 0.05, flour)].join();
  ok.equal(A, 'true,false,false,true', A);
  /* 마르면 같은 넓이로 버틴다. 흙도 같다 */ const B = [run('밀', 0.7, 0.001, { ...flour, dry: 0.9 }), run('흙', 0.2, 0.001, { land: 'hill' }), run('흙', 0.2, 0.001, { land: 'hill', dry: 0.9 })].join();
  ok.equal(B, 'true,false,true', B);
});
// 겉이 rub 인 널 바닥(4m × 3m, 높이 6cm)에서 하는 일. wet 바닥의 젖은 몫
const onFloor = (rub, { people, first = [], plans, wet = 0, kinds = {} }) => live(yard('sky', { kinds: { 바닥: [{ mat: '나무', parts: [{ block: [0, 0.03, 0], h: [2, 0.03, 1.5] }] }, { rub }], ...kinds }, first: [{ kind: '바닥', at: { p: [0, 0, 0] }, s: { wet } }, ...first], people }), { plans }),
  here = (w, k) => w.T.at(k, w.own.time.read.now()).p;
test('발이 땅을 미는 만큼만 걷는다: 여느 바닥에서는 제 빠르기로 가고, 미끄러울수록 이어져 느려지고, 얼음 같은 데서는 거의 못 나아간다. 무거워도 같다', () => {
  const far = (rub, { kg = 63, wet = 0 } = {}) => {
      const w = onFloor(rub, { wet, people: [one(1, [-1.8, 0.06, 0], { kg, dir: [1, 0] })], plans: { 1: [[{ act: { do: 'go', path: [[1.8, 0.06, 0]], pace: 0.3 } }, { act: { do: 'rest' }, for: 999 }]] } });
      w.run(3);
      return here(w, w.k(1))[0] + 1.8;
    },
    L = [6, 0.6, 0.1, 0.05, 0.02, 0.005, 0.0005].map((r) => far(r)),
    say = JSON.stringify(L);
  ok.ok(L[0] > 2.5 && Math.abs(L[0] - L[1]) < 1e-9, say);
  ok.ok(L.every((v, i) => !i || v <= L[i - 1] + 1e-9) && L.at(-3) < 0.7 * L[0] && L.at(-1) < 0.1, say);
  ok.ok(Math.abs(far(0.02, { kg: 100 }) - far(0.02)) < 1e-6);
});
test('바닥이 달라지는 데에서 걸음이 달라진다: 마른 땅을 걷다가 미끄러운 널에 들면 느려지고, 지나면 도로 빨라진다', () => {
  const run = (rub) => {
    const w = onFloor(rub, { people: [one(1, [-4, 0, 0], { dir: [1, 0] })], plans: { 1: [[{ act: { do: 'go', path: [[4, 0, 0]], pace: 0.3 } }, { act: { do: 'rest' }, for: 999 }]] } }),
      X = [];
    for (let i = 0; i < 60; i++) {
      w.run(1);
      X.push(here(w, w.k(1))[0]);
    }
    const v = X.map((x, i) => (i ? x - X[i - 1] : x + 4)),
      on = (a, b) => ((L) => L.reduce((s, q) => s + q, 0) / Math.max(1, L.length))(v.filter((_, i) => X[i] > a && X[i] < b));
    return { before: on(-4, -2.4), mid: on(-1.4, 1.4), end: X.at(-1), late: Math.max(...v.filter((_, i) => X[i] > 2.6 && X[i] < 3.9)) };
  };
  const a = run(0.6),
    b = run(0.02),
    say = JSON.stringify([a, b]);
  ok.ok(Math.abs(a.mid - a.before) < 0.2 * a.before && b.mid < 0.6 * b.before && b.late > 1.5 * b.mid && b.end > 3.9, say);
});
test('제가 민 힘을 발이 못 버티면 제가 밀린다: 미끄러운 바닥에서 무거운 돌을 밀면 돌은 그대로이고 사람이 물러난다. 껄끄러운 바닥에서는 안 물러난다', () => {
  const run = (rub, kg = 63, size = 0.6) => {
    const w = onFloor(rub, { kinds: { 큰돌: [{ mat: '돌', parts: [{ block: [0, 0.35, 0], h: [0.3, 0.35, 0.3] }] }, { rub: 6 }] }, first: [{ kind: '큰돌', at: { p: [0.9, 0.06, 0] } }], people: [one(1, [0.1, 0.06, 0], { kg, dir: [1, 0] })], plans: { 1: [[{ act: { do: 'force', with: null, on: { p: [0.9, 0.06, 0], like: '큰돌', at: [0.6, 0.6, 0] }, dir: [1, 0, 0], size }, for: 5 }, { act: { do: 'rest' }, for: 99 }]] } }),
      p = here(w, w.k(1)),
      q = here(w, w.all('큰돌')[0].k);
    w.run(6);
    return [p[0] - here(w, w.k(1))[0], here(w, w.all('큰돌')[0].k)[0] - q[0]];
  };
  const L = [6, 0.6, 0.06, 0.006].map((r) => run(r)),
    say = JSON.stringify([L, run(0.06, 30), run(0.06, 63, 0.1)]);
  ok.ok(L[0][0] < 0.02 && L[1][0] < 0.02 && L[3][0] > 0.3 && L[3][0] >= L[2][0] && L.every((x) => Math.abs(x[1]) < 0.02), say);
  /* 가벼운 이가 더 밀리고, 살살 밀면 안 밀린다 */ ok.ok(run(0.06, 30)[0] > L[2][0] && run(0.06, 63, 0.1)[0] < 0.02, say);
});
test('등이 다 못 받친 짐만 땅에 끌리고, 끄는 힘은 짐의 겉과 제 발이 정한다: 매끈하면 무거워도 끌고, 거칠면 버거운 만큼 못 끈다', () => {
  const run = (kg, load, floor = 0.6) => {
    const w = onFloor(floor, { kinds: { 짐: [{ mat: '돌', fill: kg / 160, parts: [{ block: [0, 0.2, 0], h: [0.2, 0.2, 0.2] }] }, { rub: load }] }, first: [{ kind: '짐', at: { p: [1.5, 0.06, 1] } }], people: [one(1, [-1, 0.06, 0], { dir: [1, 0] })], plans: { 1: [[{ act: { do: 'rest' }, for: 2 }, { act: { do: 'go', path: [[1, 0.06, 0]], pace: 0.3 } }, { act: { do: 'rest' }, for: 999 }]] } }),
      k = w.all('짐')[0];
    w.bench.sub.submit([['things.move', k.k, 1, k.at, { back: w.k(1) }]], 0, '대역');
    w.run(60);
    return here(w, w.k(1))[0] > -0.9;
  };
  const row = (load, floor) => [30, 65, 100, 160].map((kg) => (run(kg, load, floor) ? 1 : 0)).join('');
  /* 매끈한 짐 · 여느 짐 · 줄칼 같은 짐. 40kg까지는 등이 받쳐 겉이 어떻든 간다 */ const say = [row(0.006), row(0.6), row(6)].join();
  ok.equal(say, '1111,1110,1100', say);
  /* 바닥이 얼음 같으면 짐도 발도 함께 미끄러워 될 것은 그대로 된다 */ ok.equal(row(0.6, 0.006), '1110', row(0.6, 0.006));
});
test('비탈에서는 오르막이 느리고 내리막은 막히지 않는다. 문질림보다 가파르면 못 오르고 미끄러져 내려온다', () => {
  const run = (s, up) => {
    const dips = Array.from({ length: 1024 }, (_, i) => [-7.75 + 0.5 * (i % 32), -7.75 + 0.5 * Math.floor(i / 32), 100 * s * (8 + (-7.75 + 0.5 * (i % 32)))]),
      from = up ? 2.25 : -2.25,
      w = live(yard('sky', { dips, people: [one(1, [from, -s * (8 + from), 0.25], { dir: [up ? -1 : 1, 0] })] }), { plans: { 1: [[{ act: { do: 'go', path: [[-from, -s * (8 - from), 0.25]], pace: 0.3 } }, { act: { do: 'rest' }, for: 999 }]] } });
    w.run(3);
    return Math.abs(w.T.at(w.k(1), w.own.time.read.now()).p[0] - from);
  };
  /* 살과 흙은 0.65 */ const L = [0.1, 0.4, 0.55, 0.62, 0.8].map((s) => [run(s, 1), run(s, 0)]),
    say = JSON.stringify(L);
  ok.ok(/* 내리막은 막히지 않으나 가파를수록 더디다: 몸을 버티며 내린다. 산길의 식(Tobler 1993, 평지에 견줘 기울기 0.55에 0.21 · 0.8에 0.09)보다 더디지는 않다 */ L.every(([a, b], i) => b > [2.2, 1.4, 1.1, 1, 0.8][i] && b < 2.8 && a <= b + 0.05 && (!i || b <= L[i - 1][1]) && (!i || a <= L[i - 1][0] + 1e-9)), say);
  ok.ok(L[0][0] > 1.5 && L[3][0] < 0.5 * L[0][0] && L[4][0] < 0.05, say);
});
// 기울기 s 의 비탈 10m 를 여느 쪽으로 걸어 다 가는 데 드는 초. path 가 가운데 점들이면 길을 그렇게 나눠 준다. 다 못 가면 null
const climb = (s, { pace = 0.3, up = 1, cuts = 0, soak = 0 } = {}) => {
  const y = (x) => -s * (8 - x),
    dips = Array.from({ length: 1024 }, (_, i) => ((x) => [x, -7.75 + 0.5 * Math.floor(i / 32), -100 * y(x)])(-7.75 + 0.5 * (i % 32))),
    [a, b] = up ? [-5, 5] : [5, -5],
    w = live(yard('sky', { dips, people: [one(1, [a, y(a), 0.25], { dir: [up ? 1 : -1, 0] })], ...(soak ? { sky: { rain: 20, wind: 1 } } : {}) }), { plans: { 1: [[{ act: { do: 'rest' }, for: soak + 1 }, { act: { do: 'go', path: Array.from({ length: cuts + 1 }, (_, i) => a + ((b - a) * (i + 1)) / (cuts + 1)).map((x) => [x, y(x), 0.25]), pace } }, { act: { do: 'rest' }, for: 9999 }]] } });
  w.run(soak + 1);
  for (let t = 1; t < 400; t++) {
    w.run(1);
    if (Math.abs(here(w, w.k(1))[0] - b) < 0.05) return t;
  }
  return null;
};
test('오르막 10m에 드는 초는 기울기를 따라 이어져 는다. 발이 조금 모자란다고 서지 않는다. 젖은 땅에서도 같다', () => {
  /* 물기 0.4인 흙과 살의 문질림 0.62, 걸음에 드는 0.17 √(빠르기)에서: 1.35m/s 걸음은 기울기 0.42부터 느려진다 */ const L = [0, 0.1, 0.2, 0.3, 0.4, 0.6, 0.67, 0.73].map((s) => climb(s)),
    say = JSON.stringify(L);
  ok.ok(L.every((v) => v !== null) && /* 오르는 만큼 더 걸린다. 산길의 식(Tobler 1993)이 평지에 견줘 말하는 때의 넷에 다섯 안쪽 */ L.slice(1, 5).every((v, i) => v > L[0] && v < 1.25 * L[0] * [1.42, 2.01, 2.86, 4.06][i]), say);
  ok.ok(L.every((v, i) => !i || v >= L[i - 1]) && L[5] < 2.5 * L[4] && L[6] < 4 * L[5] && L[7] > 1.5 * L[6], say);
  /* 뛰면 더 일찍 느려지되 걷는 것보다 늦지는 않다 */ const R = [0.2, 0.3, 0.45].map((s) => climb(s, { pace: 1 }));
  ok.ok(R[0] <= 6 && R[1] <= 8 && R[2] <= L[5] + 1, JSON.stringify(R));
  const W = [0.05, 0.1, 0.15, 0.2].map((s) => climb(s, { soak: 1800 }));
  ok.ok(W[1] <= W[0] + 4 && W[2] < 2.5 * W[0] && W[3] < 8 * W[0], JSON.stringify(W));
});
// 85-8: 강기슭(기울기 0.5)에서 물 묻은 땅의 문질림(0.32)만으로는 못 올라, 씻으러 든 열둘이 도로 못 나왔다
test('물에 든 이는 무른 기슭으로는 걸어 나오고, 단단한 기슭으로는 못 나온다. 완만하면 단단해도 나온다', () => {
  // s 기슭의 기울기, D 물의 깊이, soft 땅의 단단함에 곱하는 수. 25초 뒤 뭍에 있나
  const out = (s, D, soft) => {
    const at = (x) => Math.min(D, s * (x - 0.75)),
      water = Array.from({ length: 1024 }, (_, i) => [-7.75 + 0.5 * (i % 32), -7.75 + 0.5 * Math.floor(i / 32)]).flatMap(([x, z]) => (at(x) > 0 ? [[x, z, Math.round(100 * at(x))]] : [])),
      L = yard('sky', { water, people: [one(1, [5.75, -at(5.75), 0.25], { dir: [-1, 0] })] }),
      M = L.truth.mats[L.truth.ground.mat];
    L.truth.mats = { ...L.truth.mats, [L.truth.ground.mat]: { ...M, hard: M.hard * soft } };
    const w = live(L, { plans: { 1: [[{ act: { do: 'go', path: [[-1, 0, 0.25]], pace: 0.3 } }, { act: { do: 'rest' }, for: 999 }]] } });
    w.run(60);
    return here(w, w.k(1))[0] < 0.5 ? 1 : 0;
  };
  const say = JSON.stringify([0.8, 1.2].map((D) => [[0.5, 0.1], [0.5, 1], [0.5, 10], [0.15, 10]].map(([s, k]) => out(s, D, k))));
  ok.equal(say, '[[1,1,0,1],[1,1,0,1]]', say);
});
test('떠 있던 몸은 다리가 닿는 깊이면 선다. 더 깊으면 못 선다', () => {
  const L = [0.6, 0.8, 1.6].map((D) => {
    const water = Array.from({ length: 1024 }, (_, i) => [-7.75 + 0.5 * (i % 32), -7.75 + 0.5 * Math.floor(i / 32), 100 * D]),
      w = live(yard('sky', { water, people: [one(1, [0.25, -D, 0.25], { at: { p: [0.25, -D, 0.25], dir: [0, 1], pose: 'lie' } })] }), { plans: { 1: [[{ act: { do: 'rest' }, for: 5 }, { act: { do: 'pose', pose: 'stand' } }, { act: { do: 'rest' }, for: 999 }]] } });
    w.run(20);
    return w.T.pose(w.k(1));
  });
  ok.equal(L.join(), 'stand,stand,crawl');
});
test('길을 어떻게 떼어 주든 든 초가 같다', () => {
  for (const s of [0.2, 0.45, 0.5]) {
    const L = [0, 1, 4, 19].map((cuts) => climb(s, { cuts }));
    ok.ok(Math.max(...L) - Math.min(...L) <= 2, s + ' ' + JSON.stringify(L));
  }
});
// 검토 81의 뒤: 침대 끝널(3cm)에 선 이가 한 뼘 옆의 요를 비탈로 알아 한 발도 못 떼고, 1초마다 같은 걸음을 57번 다시 골랐다
test('턱은 비탈이 아니다: 얇은 테두리에 선 몸은 네 쪽 어디로든 발을 뗀다. 같은 높이를 정말 비탈로 오르면 문질림보다 가파른 데서는 못 오른다', () => {
  const rim = { mat: '나무', parts: [{ block: [0, 0.2, 0], h: [1, 0.2, 1] }, ...[1, -1].map((s) => ({ block: [0, 0.14, s * 1.015], h: [1, 0.14, 0.015] }))] },
    ramp = (s) => ({ mat: '나무', parts: [{ plate: [0, 0.3, 0], u: [0, s / Math.hypot(1, s), 1 / Math.hypot(1, s)], v: [1, 0, 0], a: 1, b: 1, th: 0.01 }] }),
    go = (kind, p, d) => {
      const w = live(yard('sky', { kinds: { 틀: [rim, {}], 비탈: [ramp(kind), {}] }, first: [{ kind: kind ? '비탈' : '틀', at: { p: [0, 0, 0] } }], people: [one(1, p)] }), { plans: { 1: [[{ act: { do: 'go', path: [[p[0] + d[0], p[1], p[2] + d[1]]], pace: 0.3 } }, { act: { do: 'rest' }, for: 999 }]] } });
      const a = w.T.at(w.k(1), w.own.time.read.now()).p;
      w.run(2);
      const b = w.T.at(w.k(1), w.own.time.read.now()).p;
      return Math.hypot(b[0] - a[0], b[2] - a[2]);
    },
    L = [1.015, -1.015].flatMap((z) => [[0, 0.8], [0, -0.8], [0.8, 0], [-0.8, 0]].map((d) => go(0, [0, 0.28, z], d))),
    R = [0.3, 0.9].map((s) => go(s, [0, 0.31, 0], [0, 0.4])),
    say = JSON.stringify([L, R]);
  ok.ok(L.every((v) => v > 0.3), say);
  ok.ok(R[0] > 0.3 && R[1] < 0.05, say);
});
