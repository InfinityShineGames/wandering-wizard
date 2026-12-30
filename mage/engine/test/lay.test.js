// 대기 하나에서 나오는 것들: 담기 · 걸치기 · 덮기 · 지기 · 붓기 · 받치기. 표시 없이 모양과 무게와 재질만 바꿔 가며 본다. 짝마다 까닭을 뒤집는다
import test from 'node:test';
import ok from 'node:assert/strict';
import { world, man, tub, grip, lay, rest, wear, pose, carry } from './kit.js';
import { scene, ground } from './kit4.js';
import { load } from '../0-land/load.js';
import { more as tools } from './tools.js';
import { yard, live, one } from './yard.js';
import { bodyShape, astride } from '../0-kernel/body.js';
import { hollow } from '../0-kernel/hollow.js';
import { leaf, wraps } from '../0-kernel/drape.js';
import { boxOf, moved, overlap, spin } from '../0-kernel/shape.js';
const L = (parts, q, grain) => hollow(parts.map((p) => moved(boxOf(p), [0, 0, 0], q)), grain)?.L ?? 0,
  /* 옆으로 a(코사인), b(사인의 반)만큼 기운 쪽 */ lean = (s) => [0, 0, s, Math.sqrt(1 - s * s)],
  bin = tub([0.12, 0.15, 0.12], 0.01),
  cloth = (a) => ({ mat: '천', parts: [{ block: [0, 0.02, 0], h: [0.15, 0.02, 0.15], fill: (a * 0.0015) / (0.3 * 0.3 * 0.04), layers: a / 0.09 }] }),
  pour = (what, to, n) => ({ act: { do: 'join', how: 'lay', what, to, ...(n ? { n } : {}) } });
test('담는 것은 모양이다: 바닥과 네 벽이 있으면 담기고, 하나라도 없으면 안 담긴다. 낮은 벽까지만 차고, 기운 만큼 덜 담긴다', () => {
  const full = L(bin);
  ok.ok(Math.abs(full - 0.22 * 0.22 * 0.29 * 1000) < 0.5, String(full));
  for (let i = 0; i < bin.length; i++) ok.equal(L(bin.filter((_, j) => j !== i)), 0, '빠진 조각 ' + i);
  /* 한 벽을 반으로 낮추면 거기까지만 찬다 */ const low = bin.map((p, i) => (i === 1 ? { block: [p.block[0], 0.08, 0], h: [p.h[0], 0.08, p.h[2]] } : p));
  ok.ok(Math.abs(L(low) / full - 0.15 / 0.29) < 0.03, String(L(low) / full));
  /* 기울수록 덜 담긴다. 누우면 없다 */ const T = [0, 0.1, 0.2, 0.35, 0.5].map((s) => L(bin, lean(s)));
  for (let i = 1; i < T.length; i++) ok.ok(T[i] < T[i - 1] - 0.5, String(T));
  ok.equal(L(bin, lean(Math.SQRT1_2)), 0);
  /* 뚜껑을 덮으면 속은 있어도 위로 트인 데가 없다 */ const shut = hollow(tub([0.12, 0.15, 0.12], 0.01, 1).map(boxOf));
  ok.ok(shut.mouth === 0 && Math.abs(shut.L - full) < 0.5, JSON.stringify(shut));
});
test('틈으로는 그보다 작은 것만 샌다: 바닥의 틈을 넓혀 가면 물이 먼저 새고, 큰 것은 남는다', () => {
  const slit = (w) => [{ block: [-0.06 - w / 4, 0.005, 0], h: [0.06 - w / 4, 0.005, 0.12] }, { block: [0.06 + w / 4, 0.005, 0], h: [0.06 - w / 4, 0.005, 0.12] }, ...bin.slice(1)];
  const holds = [0.002, 0.012, 0.03, 0.08].map((w) => [0.005, 0.02, 0.06].map((g) => (L(slit(w), undefined, g) > 1 ? 1 : 0)));
  ok.deepEqual(holds, [[1, 1, 1], [0, 1, 1], [0, 0, 1], [0, 0, 0]]);
});
test('널 다섯을 이어 만든 통도 통이다. 이음이 없거나 바닥을 빼면 물이 그대로 땅으로 간다', () => {
  const P = tub([0.2, 0.15, 0.2], 0.02),
    name = (i) => '널' + i,
    run = ({ skip, loose }) => {
      const I = [0, 1, 2, 3, 4].filter((i) => i !== skip),
        F = [...I.map((i) => ({ kind: name(i), at: { p: [0.6, 0, 0.3] } })), { kind: '양동이', at: { p: [-0.5, 0, 0.3] } }, { kind: '물', n: 5, at: { in: I.length } }],
        joins = loose ? [] : I.slice(1).map((_, j) => ({ a: 0, b: j + 1, pa: [0, 0.01, 0], pb: [0, 0.01, 0], by: { fit: 1 } })),
        w = scene(F, { people: [man(1, [0, 0, 0])], plans: { 1: [[grip([-0.5, 0, 0.3], '양동이'), pour({ hand: 0, in: '물' }, { p: [0.6, 0.3, 0.3] }), rest(500)]] }, more: { joins, kinds: Object.fromEntries(P.map((p, i) => [name(i), { mat: '나무', parts: [p] }])) } });
      w.run(30);
      ok.ok(w.even() < 1e-6);
      return w.T.all().filter((o) => o.kind === '물' && o.at.in !== undefined && w.T.of(o.at.in).kind !== '양동이').reduce((s, o) => s + o.n, 0);
    };
  ok.ok(run({}) > 4.9);
  ok.equal(run({ skip: 0 }), 0);
  ok.equal(run({ loose: 1 }), 0);
});
test('그릇 위에 부으면 속으로 들고, 곁에 부으면 땅으로 간다. 넘치게 부으면 넘친 만큼만 땅으로 간다. 국도 같다', () => {
  const run = (x, n, like = '물') => {
    const w = scene([{ kind: '통', at: { p: [x, 0, 0.4] } }, { kind: '양동이', at: { p: [-0.5, 0, 0.3] } }, { kind: like, n, at: { in: 1 } }], { people: [man(1, [0, 0, 0])], plans: { 1: [[grip([-0.5, 0, 0.3], '양동이'), pour({ hand: 0, in: like }, { p: [0.4, 0.35, 0.4] }), rest(500)]] }, more: { kinds: { 통: { mat: '나무', parts: tub([0.1, 0.1, 0.1], 0.01) } } } });
    w.run(40);
    ok.ok(w.even() < 1e-6);
    const k = w.find('통').k;
    return [w.T.in(k).reduce((s, o) => s + o.n, 0), w.T.cave(k).L];
  };
  for (const like of ['물', '국']) {
    ok.equal(run(0.4, 3, like)[0], 3);
    ok.equal(run(0.9, 3, like)[0], 0);
  }
  const [in0, all] = run(0.4, 9);
  ok.ok(Math.abs(in0 - all) < 0.05, `${in0} ${all}`);
});
test('무르고 넓은 것은 걸쳐진다. 손수건은 어깨에 안 걸리고, 넓을수록 오래 걸리고, 같은 크기의 널은 안 감긴다', () => {
  const run = (a, mat) => {
    const w = world([man(1, [0, 0, 0])], [{ kind: '감', at: { p: [0.4, 0, 0] } }], { 1: [[grip([0.4, 0, 0], '감'), wear()], [rest(900)]] }, { more: { kinds: { 감: { ...cloth(a), ...(mat ? { mat } : {}) } } } });
    w.run(60);
    const d = w.did(1).find((x) => x.how === 'lay');
    return [w.show('감')[0][1].worn ? 1 : 0, d?.sec];
  };
  const R = [0.05, 0.3, 1.2, 3.6].map((a) => run(a));
  ok.deepEqual(R.map((r) => r[0]), [0, 1, 1, 1]);
  ok.ok(R[1][1] < R[2][1] && R[2][1] < R[3][1], JSON.stringify(R));
  ok.equal(run(1.2, '나무')[0], 0);
});
test('누운 사람 위에 덮으면 몸 위에 있고, 일어나면 흘러내린다. 자는 사람은 가벼운 것에는 안 깨고 무거운 것에는 깬다', () => {
  const run = (kind, up) => {
    const w = world([man(1, [0.6, 0, 0], { dir: [-1, 0] }), man(2, [0, 0, 0], { at: { pose: 'lie', asleep: up ? 0 : 1 }, body: { hunger: 20, thirst: 20, tired: 60, sleepy: 90, gut: 0 } })], [{ kind, at: { p: [1, 0, 0] } }], { 1: [[grip([1, 0, 0], kind), lay(0, { worn: { p: [0, 0, 0], face: 2 } }), rest(900)]], 2: [[rest(up ? 20 : 9000), pose('stand'), rest(900)]] }, { more: { kinds: { 짐: { mat: '나무', parts: [{ block: [0, 0.1, 0], h: [0.1, 0.1, 0.1] }] } } } });
    w.run(15);
    const o = w.T.all().find((x) => x.kind === kind),
      on = o.at.on === w.k(2);
    const wakes = !w.own.bodies.read.of(w.k(2)).asleep;
    w.run(20);
    return [on, wakes, w.T.at(w.T.all().find((x) => x.kind === kind).k, 0).p[1] > 0.2];
  };
  ok.deepEqual(run('저고리', 0), [true, false, true]);
  ok.deepEqual(run('짐', 0), [true, true, true]);
  ok.deepEqual(run('저고리', 1), [true, true, false]);
});
test('들고 누우면 배 위에 있다. 팔이 지치면 배에 내려앉고 가벼우면 쥔 채고, 일어서면 흘러내린다. 떨어진 짐을 등에 깔고는 못 눕는다', () => {
  const run = (kg, who = {}) => {
    const w = world([man(1, [0, 0, 0], who)], [{ kind: '짐', at: { p: [0.6, 0, 0] } }], { 1: [[grip([0.6, 0, 0], '짐'), pose('lie'), rest(3600), pose('stand'), rest(5), pose('lie'), rest(900)]] }, { more: { kinds: { 짐: { mat: '나무', parts: [{ block: [0, 0.1, 0], h: [0.12, 0.1, 0.12], fill: kg / (560 * 0.24 * 0.24 * 0.2) }] } } } }),
      me = w.k(1),
      k = w.T.all().find((x) => x.kind === '짐').k,
      S = new Set();
    let deep = 0;
    for (let t = 0; t < 3700; t++) {
      w.run(1);
      const o = w.T.of(k),
        now = w.own.time.read.now(),
        lies = w.T.pose(me) === 'lie';
      if (o.at.p || o.at.hand) S.add(`${lies ? '누워' : '서서'} ${o.at.hand ? '쥠' : o.at.on === me ? '몸 위' : '땅'}`);
      /* 배 위의 짐만 본다. 떨어진 뒤 다시 누우면 발치에 눌려 끼는 만큼은 된다 */ if (lies && !o.at.way && t < 3604) for (const a of w.T.boxes(k, now)) for (const b of w.T.boxes(me, now)) deep = Math.max(deep, overlap(a, b));
    }
    return [[...S].join(' · '), deep < 0.03, w.T.pose(me)];
  };
  /* 배 위에 있던 것은 발치로 내려가 있어 도로 누울 수 있다 */ ok.deepEqual(run(15), ['서서 땅 · 서서 쥠 · 누워 쥠 · 누워 몸 위 · 누워 땅', true, 'lie']);
  ok.deepEqual(run(15, { tall: 1.2 })[1], true);
  /* 짝: 가벼우면 내려놓지 않는다 */ ok.deepEqual(run(0.4), ['서서 땅 · 서서 쥠 · 누워 쥠', true, 'lie']);
  /* 누울 데에 짐이 있으면 못 눕고, 비켜 있으면 눕는다 */ const down = (z) => {
    const w = world([man(1, [0, 0, 0])], [{ kind: '짐', at: { p: [0, 0, z] } }], { 1: [[rest(1), pose('lie'), rest(900)]] }, { more: { kinds: { 짐: { mat: '나무', parts: [{ block: [0, 0.1, 0], h: [0.12, 0.1, 0.12] }] } } } });
    w.run(9);
    return w.T.pose(w.k(1));
  };
  ok.deepEqual([down(-0.5), down(-1.2)], ['stand', 'lie']);
});
test('밑의 것이 가면 위의 것은 받치는 동안만 함께 간다. 사람이든 들린 널이든 쓰러지는 기둥이든 같다', () => {
  const box = (mat, h) => ({ mat, parts: [{ block: [0, h[1], 0], h }] }),
    kinds = { 짐: box('나무', [0.12, 0.1, 0.12]), 긴널: box('나무', [1.4, 0.02, 0.15]), 조약돌: box('돌', [0.04, 0.03, 0.04]), 기둥: { mat: '나무', parts: [{ rod: [[0, 0, 0], [0, 1.2, 0]], r: 0.12 }] } },
    more = { ...tools, kinds: { ...tools.kinds, ...kinds } },
    go = (p) => ({ act: { do: 'go', path: [p], pace: 0.5 } }),
    of = (w, kind) => w.T.all().find((o) => o.kind === kind),
    at = (w, kind) => w.T.at(of(w, kind).k, w.own.time.read.now()).p;
  /* 일어선 그 초에 걷기 시작해도 짐은 누웠던 데에 떨어진다 */ const a = world([man(1, [0, 0, 0], { at: { pose: 'lie' } })], [{ kind: '짐', at: { p: [5, 0, 5] } }], { 1: [[rest(3), pose('stand'), go([4, 0, 0]), rest(99)]] }, { more }),
    k = of(a, '짐');
  a.bench.sub.submit([['things.move', k.k, 1, k.at, { on: a.k(1), p: [0, 0.28, 0.1], q: [0, 0, 0, 1] }]]);
  a.run(20);
  const low = Math.min(...a.T.boxes(of(a, '짐').k, a.own.time.read.now()).map((b) => b.c[1] - b.e[1]));
  ok.ok(Math.abs(at(a, '짐')[0]) < 0.6 && low < 0.05 && a.T.at(a.k(1), 0).p[0] > 3 && of(a, '짐').at.on !== a.k(1), JSON.stringify(of(a, '짐').at));
  /* 한 끝을 들어 기운 널: 껄끄러우면 돌이 얹혀 가고, 미끄러우면 흘러내린다 */ const drag = (rub, x = -1.3) => {
    const w = world([man(1, [-1.7, 0, 0], { dir: [1, 0] })], [{ kind: '긴널', at: { p: [0, 0, 0] } }, { kind: '조약돌', at: { p: [0.6, 0.04, 0] } }], { 1: [[{ act: { do: 'join', how: 'grip', what: { p: [0, 0, 0], like: '긴널', at: [x, 0.03, 0] }, n: 1 } }, go([-5, 0, 0]), rest(99)]] }, { more: { ...more, truth: { ...more.truth, 긴널: { rub }, 조약돌: { rub } } } });
    w.run(20);
    return [!!of(w, '긴널').at.hand, of(w, '조약돌').at.on === of(w, '긴널').k];
  };
  ok.deepEqual([drag(0.6), drag(0.2)], [[true, true], [true, false]]);
  /* 쓰러지는 기둥 위의 돌도 떨어진다 */ const w = world([man(1, [5, 0, 0])], [{ kind: '기둥', at: { p: [0, 0, 0] } }, { kind: '조약돌', at: { p: [0, 1.2, 0] } }], { 1: [[rest(99)]] }, { more });
  w.run(2);
  ok.ok(at(w, '조약돌')[1] > 1.1);
  w.bench.sub.submit([['blows.put', { on: of(w, '기둥').k, p: [0.12, 1.1, 0], dir: [-1, 0, 0], J: 60, P: 30, E: 60, round: 0.05, hard: 1e7 }]]);
  w.run(6);
  ok.ok(at(w, '조약돌')[1] < 0.35, String(at(w, '조약돌')));
});
test('일어서는 몸은 낼 수 있는 힘으로 위의 것을 민다: 그냥 얹힌 널은 들리고, 못 박은 널은 거인이면 부러뜨리고, 약한 못은 빠지고, 다 버티면 못 일어난다', () => {
  const box = (mat, h) => ({ mat, parts: [{ block: [0, h[1], 0], h }] }),
    up = ({ tall = 1.7, kg = 63, th = 0.02, nail, strong = 12 * (tall / 1.7) * (tall / 1.7), what = 'stand' }) => {
      const /* 누운 몸 바로 위 */ top = 2 * bodyShape('lie', tall, kg, 1000)[0].r + 0.001,
        w = world([man(1, [0, 0, 0], { tall, kg, strong, dir: [0, 1], at: { pose: 'lie' } })], [{ kind: '판자', at: { p: [0, top, 0] } }, ...(nail ? [-0.9, 0.9].map((x) => ({ kind: '말뚝', at: { p: [x, 0, 0] } })) : [])], { 1: [[rest(2), pose(what), rest(2), pose(what), rest(60)]] }, { more: { ...tools, kinds: { ...tools.kinds, 판자: box('나무', [1, th / 2, 0.15]), 말뚝: { mat: '나무', parts: [{ rod: [[0, -0.8, 0], [0, 1, 0]], r: 0.06 }] } } } }),
        of = (kind) => w.T.all().filter((o) => o.kind === kind);
      if (nail) for (const s of [0, 1]) w.bench.sub.submit([['joins.tie', { a: of('판자')[0].k, pa: [s ? 0.9 : -0.9, th / 2, 0], b: of('말뚝')[s].k, pb: [0, top + th / 2, 0], by: { fit: 1 }, firm: nail }]], 0);
      w.run(12);
      return [w.T.pose(w.k(1)), of('판자').length, w.own.joins.read.all().length];
    },
    giant = { tall: 3.4, kg: 504 },
    /* 끼운 이음은 여린 쪽의 허리 넓이만큼 버틴다: 2cm 널이면 24000N. 못 하나가 12750N과 127N을 버티게 적는다 */ NAIL = 0.53,
    WEAK = 0.0053;
  ok.deepEqual(up({}), ['stand', 1, 0]);
  ok.deepEqual(up({ nail: NAIL }), ['lie', 1, 2]);
  ok.deepEqual(up({ nail: WEAK }), ['stand', 1, 0]);
  const broke = up({ ...giant, nail: NAIL });
  ok.ok(broke[0] === 'stand' && broke[1] > 1, broke.join());
  /* 못이 안 빠질 만큼 세도, 꺾인 두 쪽은 못에서 돌아가 비킨다 */ ok.deepEqual(up({ ...giant, nail: 1 }), ['stand', 2, 2]);
  ok.deepEqual(up({ nail: 1, th: 0.05 }), ['lie', 1, 2]);
  /* 짝: 거인도 두꺼운 널은 못 부순다. 아이도 가벼운 널은 든다 */ ok.deepEqual(up({ ...giant, nail: NAIL, th: 0.06 }), ['lie', 1, 2]);
  ok.deepEqual(up({ tall: 1.1, kg: 18 }), ['stand', 1, 0]);
});
test('일어서는 몸을 누르는 것은 무게다. 짚이든 천이든 널이든 들 만하면 발치로 흘러내리고 머리를 안 다친다. 못 들 만하면 못 일어난다', () => {
  const up = (mat, dens, kg) => {
    const w = world([man(1, [0, 0, 0], { dir: [0, 1], at: { pose: 'lie' } })], [{ kind: '덮개', at: { p: [0, 0.281, 0] } }], { 1: [[rest(2), pose('stand'), rest(60)]] }, { more: { ...tools, mats: { ...tools.mats, 짚더미: { dens: 150, hard: 8e6 }, 이불: { dens: 300, hard: 8e6 } }, kinds: { ...tools.kinds, 덮개: { mat, parts: [{ block: [0, kg / dens / 8 / 0.54, 0], h: [0.6, kg / dens / 8 / 0.54, 0.9] }] } } } });
    w.run(14);
    const o = w.T.all().filter((x) => x.kind === '덮개');
    return [w.T.pose(w.k(1)), Math.max(...o.map((x) => w.T.at(x.k, w.own.time.read.now()).p[1])) > 0.2, !!w.own.bodies.read.of(w.k(1)).wounds.head];
  };
  for (const [mat, dens] of [['짚더미', 150], ['이불', 300], ['나무', 560]]) ok.deepEqual([3, 20, 60, 300].map((kg) => up(mat, dens, kg)), [['stand', false, false], ['stand', false, false], ['lie', true, false], ['lie', true, false]], mat);
});
test('비스듬히 기댄 것도 몸 위를 덮으면 밀린다: 한 끝이 땅에 닿은 가벼운 가리개는 밀고 일어나고, 돌로 된 것 밑에서는 못 일어난다', () => {
  const under = (mat, x = 0.1) => {
    const w = world([man(1, [x, 0, 0], { dir: [0, 1], at: { pose: 'lie' } })], [{ kind: '가리개', at: { p: [0, 0, 0] } }], { 1: [[rest(2), pose('stand'), rest(60)]] }, { more: { ...tools, kinds: { ...tools.kinds, 가리개: { mat, parts: [{ block: [0, 0.4, 0], h: [0.6, 0.01, 0.6], q: [0, 0, 0.342, 0.94] }, { block: [0.42, 0.37, 0], h: [0.02, 0.37, 0.5] }] } } } }),
      k = w.T.all().find((o) => o.kind === '가리개').k,
      at = () => w.T.at(k, w.own.time.read.now()).p,
      p = at();
    w.run(12);
    return [w.T.pose(w.k(1)), at().some((v, i) => Math.abs(v - p[i]) > 0.05)];
  };
  ok.deepEqual(under('나무'), ['stand', true]);
  ok.deepEqual(under('돌'), ['lie', false]);
  /* 짝: 그 옆에 누웠으면 안 건드리고 일어난다 */ ok.deepEqual(under('돌', -1), ['stand', false]);
});
test('곁의 낮은 통은 다리 옆에 두고 일어선다. 같은 통이 다리보다 높은 데 있으면 몸통에 걸려 밀리고 물이 쏟아진다. 그 높이는 다리 길이를 따른다', () => {
  /* 위로 벌어진 여덟 널 통(brook 의 양동이). 벌어진 옆널의 윗부분이 선 몸에 겹친다. 하루에서 14kg 통이 반 미터를 날던 그 자리다 */ const { 양동이 } = load('brook').known.kinds,
    run = (up, tall = 1.7) => {
      const w = scene([{ kind: '통', at: { p: [-0.08, up, 0.27] } }, { kind: '물', n: 5, at: { in: 0 } }, ...(up ? [{ kind: '받침', at: { p: [-0.08, 0, 0.3] } }] : [])], {
        people: [man(1, [-0.7, 0, 0.1], { tall, at: { pose: 'lie' } })],
        plans: { 1: [[rest(1), { act: { do: 'pose', pose: 'stand', at: [0, 0, 0] } }, rest(20)]] },
        more: { mats: { 마른풀: { dens: 300, hard: 1e5 } }, kinds: { 통: 양동이, 받침: { mat: '나무', parts: [{ block: [0, up / 2, 0], h: [0.1, up / 2, 0.1] }] } } },
      });
      w.run(20);
      const L = w.T.all().filter((o) => o.kind === '통'),
        p = w.T.at(L[0].k, w.own.time.read.now()).p;
      return { on: w.T.pose(w.k(1)), far: Math.hypot(p[0] + 0.08, p[1] - up, p[2] - 0.27), in: w.T.all().filter((o) => o.kind === '물' && o.at.in === L[0].k).reduce((s, o) => s + o.n, 0) };
    },
    low = run(0),
    high = run(0.6);
  /* 짝: 통의 꼭대기가 0.65m 쯤이면 다리가 긴 이는 옆에 두고 서고, 다리가 짧은 아이는 몸통으로 민다 */ const [kid, big] = [1.1, 1.7].map((tall) => run(0.35, tall));
  ok.ok(big.far < 0.02 && big.in > 4.9 && kid.far > 0.05, JSON.stringify([kid, big]));
  ok.ok(low.on === 'stand' && low.far < 0.02 && low.in > 4.9, JSON.stringify(low));
  ok.ok(high.far > 0.05 && high.in < 4, JSON.stringify(high));
});
test('선 몸은 두 다리 사이에 들어가는 통이면 거기 두고 서고, 넓거나 높으면 못 선다. 드는 만큼은 다리 길이에서 나온다', () => {
  /* 자세의 이름을 떼어도 같은 답이다: 모양만 읽는다 */ const fits = (pose, tall, wide, high) => {
      const { pose: _, ...s } = bodyShape(pose, tall, 63 * (tall / 1.7) ** 3, 1000)[0];
      return +astride(s, tall, [boxOf({ block: [0, high / 2, 0], h: [wide / 2, high / 2, wide / 2] })], [0, 0, 0]);
    },
    all = (pose, tall) => [0.2, 0.4, 0.8].map((w) => [0.1, 0.3, 0.6].map((h) => fits(pose, tall, w, h)).join('')).join(' ');
  ok.deepEqual([1.1, 1.7, 2.6].map((t) => all('stand', t)), ['100 000 000', '110 100 000', '111 110 100']);
  /* 짝: 앉은 몸은 사이가 없다 */ ok.equal(all('sit', 2.6), '000 000 000');
  /* 너비와 높이의 열 배와 십분의 일 */ ok.deepEqual([[0.02, 0.3], [2, 0.3], [0.2, 0.03], [0.2, 3]].map(([w, h]) => fits('stand', 1.7, w, h)), [1, 0, 1, 0]);
  /* 정말 그 자리에 서 보면 같다 */ const up = (tall, wide) => {
    const w = world([man(1, [0.9, 0, 0], { tall, at: { pose: 'sit' } })], [{ kind: '짐', at: { p: [0, 0, 0] } }], { 1: [[rest(1), pose('stand', [0, 0, 0]), rest(900)]] }, { more: { mats: { 돌: { dens: 2500 } }, kinds: { 짐: { mat: '돌', parts: [{ block: [0, 0.15, 0], h: [wide / 2, 0.15, wide / 2] }] } } } });
    w.run(6);
    const p = w.T.at(w.k(1), w.own.time.read.now()).p;
    return w.T.pose(w.k(1)) === 'stand' && Math.hypot(p[0], p[2]) < 0.1 && p[1] < 0.05;
  };
  ok.deepEqual([[1.1, 0.27], [1.7, 0.27], [1.7, 0.4], [2.6, 0.4]].map((q) => up(...q)), [false, true, false, true]);
});
test('민 만큼 저도 눌린다: 꿈쩍 않는 바위 밑에서 일어서려 하면 겨우 버티던 침상이 부러진다', () => {
  const box = (mat, h) => ({ mat, parts: [{ block: [0, h[1], 0], h }] }),
    bed = (th, act) => {
      const w = world([man(1, [0, 0.2 + th, 0], { dir: [0, 1], at: { pose: 'lie' } })], [...[-1.2, 1.2].map((z) => ({ kind: '굄', at: { p: [0, 0, z] } })), { kind: '널침상', at: { p: [0, 0.2, 0] } }, { kind: '바위', at: { p: [0, 0, 0] } }], { 1: [[rest(3), ...(act ? [pose('stand')] : []), rest(60)]] }, { more: { ...tools, kinds: { ...tools.kinds, 널침상: box('나무', [0.3, th / 2, 1.3]), 굄: box('돌', [0.4, 0.1, 0.08]), 바위: { mat: '돌', parts: [{ block: [0, 0.75, 0], h: [1.4, 0.12, 1.2] }, { block: [-1.2, 0.315, 0], h: [0.15, 0.315, 1.2] }, { block: [1.2, 0.315, 0], h: [0.15, 0.315, 1.2] }] } } } });
      w.run(9);
      return w.T.all().filter((o) => o.kind === '널침상').length;
    };
  ok.equal(bed(0.006, 0), 1);
  ok.ok(bed(0.006, 1) > 1);
  /* 짝: 두꺼운 침상은 그 힘까지 버틴다 */ ok.equal(bed(0.02, 1), 1);
});
test('무거운 것을 얹으면 누운 사람이 못 일어난다. 가벼우면 일어난다', () => {
  const run = (kg) => {
    const w = world([man(1, [0, 0, 0], { at: { pose: 'lie' } })], [{ kind: '짐', at: { p: [0, 0.28, 0] } }], { 1: [[rest(3), pose('stand'), rest(900)]] }, { more: { kinds: { 짐: { mat: '나무', parts: [{ block: [0, 0.1, 0], h: [0.12, 0.1, 0.12], fill: kg / (560 * 0.24 * 0.24 * 0.2) }] } } } });
    w.run(10);
    return w.T.pose(w.k(1));
  };
  ok.deepEqual([2, 20, 60, 200].map(run), ['stand', 'stand', 'lie', 'lie']);
});
test('옮기는 데 드는 때는 무게와 거리에서 나온다', () => {
  const run = (fill, far) => {
    const w = world([man(1, [0, 0, 0], { strong: 24 })], [{ kind: '짐', at: { p: [0, 0, 0.4] } }], { 1: [[grip([0, 0, 0.4], '짐'), lay(0, { p: [far, 0, 0] })], [rest(900)]] }, { more: { kinds: { 짐: { mat: '돌', parts: [{ block: [0, 0.1, 0], h: [0.14, 0.1, 0.14], fill }] } }, mats: { 돌: { dens: 2500 } } } });
    w.run(20);
    return w.did(1).find((x) => x.how === 'lay').sec;
  };
  ok.ok(run(0.02, 0.6) < run(1, 0.6), `${run(0.02, 0.6)} ${run(1, 0.6)}`);
  /* 지는 것도 같다: 무거운 사람이 더 걸린다 */ const up = (kg) => {
    const w = world([man(1, [0, 0, 0]), man(2, [0.5, 0, 0], { kg, at: { pose: 'lie' } })], [], { 1: [[carry({ p: [0.5, 0, 0], face: 2 })], [rest(900)]], 2: [[rest(900)]] });
    w.run(20);
    return w.did(1)[0].sec;
  };
  ok.ok(up(20) < up(65), `${up(20)} ${up(65)}`);
});
test('몸의 가운데와 그 양쪽이 얹혀야 눕는다. 물가의 턱에 걸쳐서는 못 눕고, 발만 나간 것과 고른 비탈은 된다', () => {
  /* x 가 edge 를 넘으면 60cm 낮다. 몸은 +x 로 눕는다 */ const lies = (g, x = 0) => {
    const w = world([man(1, [x, 0, 0], { dir: [1, 0] })], [], { 1: [[pose('lie'), rest(900)]] }, { ground: ground(g) });
    w.run(6);
    return [w.T.pose(w.k(1)), Math.round(10 * (w.bench.from.under.of(w.k(1))?.share ?? 0)) / 10];
  };
  ok.equal(lies((x) => (x > 0.15 ? -60 : 0))[0], 'stand');
  ok.equal(lies((x) => (x > -0.15 ? -60 : 0))[0], 'stand');
  const [toe, share] = lies((x) => (x > 0.6 ? -60 : 0), -0.2);
  ok.ok(toe === 'lie' && share > 0.6 && share < 1, String([toe, share]));
  ok.deepEqual(lies((x) => 20 * x), ['lie', 1]);
  ok.deepEqual(lies(() => 0), ['lie', 1]);
});
test('등 밑의 돌은 크기로 걸러지지 않는다: 높을수록 이어져 더 배기고, 밑에 무른 것이 두꺼울수록 돌이 꺼져 덜 배긴다. 무거운 몸은 더 깊이 묻힌다', () => {
  const lies = (h, straw = 0, kg = 63) => {
    const w = world([man(1, [0, straw + h, 0], { kg, dir: [0, 1], at: { pose: 'lie' } })], [...(straw ? [{ kind: '깐짚', at: { p: [0, 0, 0] } }] : []), ...(h ? [{ kind: '돌', at: { p: [0, straw, 0] } }] : [])], { 1: [[rest(9999)]] }, { more: { kinds: { 돌: { mat: '돌', parts: [{ block: [0, h / 2, 0], h: [0.09, h / 2, 0.09] }] }, 깐짚: { mat: '마른풀', parts: [{ block: [0, straw / 2, 0], h: [0.6, straw / 2, 1], fill: 0.4 }] } }, mats: { 돌: { dens: 2500, hard: 1e9 }, 마른풀: { dens: 150, hard: 8e6 } } } });
    w.run(1);
    return w.bench.from.under.of(w.k(1));
  };
  const H = [0, 0.02, 0.04, 0.06, 0.08, 0.099, 0.101].map((h) => lies(h).share);
  ok.ok(H.every((v, i) => !i || v <= H[i - 1] + 1e-9) && H[1] < 0.95 && H[2] < 0.6 && Math.abs(H[6] - H[5]) < 0.02, H.join());
  const S = [0, 0.02, 0.06, 0.15].map((d) => lies(0.05, d).share);
  ok.ok(S.every((v, i) => !i || v > S[i - 1]), S.join());
  const [K, D] = [0.05, 0].map((h) => [20, 63, 200].map((kg) => lies(h, 0, kg)));
  ok.ok(K.every((u, i) => !i || u.share > K[i - 1].share) && D.every((u, i) => !i || u.sink > D[i - 1].sink), JSON.stringify([K, D]));
});
test('작은 것에 걸터앉은 이도 제자리에서 일어선다. 선 발은 걸을 때처럼 그것을 비켜 딛는다', () => {
  const up = (r) => {
    const w = world([man(1, [0.25, 0, 0], { dir: [1, 0] })], [{ kind: '가지단', at: { p: [0, 0, 0] } }], { 1: [[pose('sit', [0.05, 0, 0.3]), rest(3), pose('stand'), rest(900)]] }, { more: { kinds: { 가지단: { mat: '나무', parts: [{ rod: [[0, r, -0.36], [0, r, 0.36]], r }] } } } });
    w.run(4);
    const sat = w.T.pose(w.k(1));
    w.run(6);
    return [sat, w.T.pose(w.k(1))];
  };
  ok.deepEqual([0.08, 0.1].map(up), [['sit', 'stand'], ['sit', 'stand']]);
});
test('누름에는 끝이 있다: 솟은 데에 걸쳐도 눌려 들어가며 곁이 함께 받는다. 솟은 만큼 이어져 더 배긴다', () => {
  /* 가운데 한 줄만 cm 만큼 솟은 땅에 길게 눕는다. 쪽을 거꾸로 해도 같다 */ const lies = (cm, dir = [0, 1]) => {
    const w = world([man(1, [0, cm / 100, 0], { dir, at: { pose: 'lie' } })], [], { 1: [[rest(9999)]] }, { ground: ground((x, z) => (Math.abs(z) < 0.3 ? cm : 0)) });
    w.run(1800);
    return [w.bench.from.under.of(w.k(1)).share, w.own.bodies.read.of(w.k(1)).g.sore];
  };
  const L = [0, 1, 2, 3, 5].map((cm) => lies(cm));
  L.slice(1).forEach((x, i) => ok.ok(x[0] < L[i][0] && x[1] > L[i][1], JSON.stringify(L)));
  /* 2cm 문턱에서 갑자기 갈리지 않는다 */ ok.ok(L.slice(1).every((x, i) => x[0] > 0.6 * L[i][0]), JSON.stringify(L));
  /* 5cm 솟은 한 줄에 걸쳐도 다섯에 하나보다는 넓게 받는다 */ ok.ok(L[4][0] > 0.2);
  ok.deepEqual(lies(3, [0, -1]), L[3]);
});
test('편한 만큼은 바닥에서 나온다: 짚을 깐 땅과 맨땅, 침대와 돌, 몸보다 짧은 돌. 네 시간 자고 난 지침과 배김이 다르다', () => {
  const nap = (first, y = 0) => {
    const s = scene(first, { people: [man(1, [0, y, 0], { at: { pose: 'lie', asleep: 1 }, body: { hunger: 10, thirst: 10, tired: 80, sleepy: 90, gut: 0 } })], plans: { 1: [[rest(99999)]] }, more: { kinds: { 자리: { mat: '마른풀', parts: [{ block: [0, 0.05, 0], h: [0.4, 0.05, 0.9], fill: 0.4 }] }, 반너럭: { mat: '돌', parts: [{ block: [0, 0.2, 0], h: [0.5, 0.2, 0.45] }] }, 너럭: { mat: '돌', parts: [{ block: [0, 0.2, 0], h: [0.5, 0.2, 1] }] }, 침상: { mat: '나무', parts: [{ block: [0, 0.14, 0], h: [0.4, 0.14, 0.95] }, { block: [0, 0.34, 0], h: [0.4, 0.06, 0.95], mat: '마른풀', fill: 0.4 }] } } } });
    s.run(4 * 3600);
    const g = s.own.bodies.read.all()[0].g;
    return { tired: g.tired, sleepy: g.sleepy, sore: g.sore };
  };
  const bare = nap([]),
    straw = nap([{ kind: '자리', at: { p: [0, 0, 0] } }], 0.1),
    half = nap([{ kind: '반너럭', at: { p: [0, 0, 0] } }], 0.4),
    rock = nap([{ kind: '너럭', at: { p: [0, 0, 0] } }], 0.4),
    bed = nap([{ kind: '침상', at: { p: [0, 0, 0] } }], 0.4),
    less = (a, b, why) => ok.ok(a.tired < b.tired - 1 && a.sleepy < b.sleepy - 1 && /* 누운 몸은 뒤척여 넷에 하나만 눌리므로 배기는 차이는 작다 */ a.sore < b.sore - 0.5, why + ' ' + JSON.stringify([a, b]));
  less(straw, bare, '짚과 맨땅');
  less(bed, rock, '침대와 돌');
  /* 머리와 다리가 나가면 남은 데가 더 눌린다 */ less(rock, half, '긴 돌과 짧은 돌');
  /* 재질이 달라도 똑같이 딱딱하고 반반하면 배기는 만큼은 같다. 차가운 것은 열이 센다 */ ok.ok(Math.abs(rock.sore - bare.sore) < 1, JSON.stringify([rock, bare]));
  ok.equal(bed.sore, 0);
});
test('눕는 데는 이름이 아니라 몸이 얹힐 만한 면이다: 걸상과 단단한 것 속에는 못 눕고, 낮은 널과 상 위에는 눕는다', () => {
  const run = (kind, at) => {
    const w = world([man(1, [0, 0, 0])], [{ kind, at: { p: [0.95, 0, 0] } }], { 1: [[pose('lie', at, [1, 0]), rest(900)]] }, { more: { kinds: { 걸상: { mat: '나무', parts: [{ block: [0, 0.2, 0], h: [0.16, 0.2, 0.16] }] }, 긴상: { mat: '나무', parts: [{ block: [0, 0.2, 0], h: [0.7, 0.2, 0.3] }] } } } });
    w.run(10);
    return [w.T.pose(w.k(1)), Math.round(w.at(1)[1] * 100) / 100];
  };
  ok.deepEqual(run('긴상', [0.95, 0.4, 0]), ['lie', 0.4]);
  ok.deepEqual(run('널', [0.95, 0.06, 0]), ['lie', 0.06]);
  ok.deepEqual(run('걸상', [0.95, 0.4, 0]), ['stand', 0]);
  ok.deepEqual(run('긴상', [0.95, 0, 0]), ['stand', 0]);
});
test('제 바닥으로 선 돌의 처마에 머리가 스쳐도 돌을 진 것이 아니다. 몸에 정말 얹힌 돌은 무거우면 못 일어난다', () => {
  const mats = { 돌: { dens: 2500 } };
  /* 앉은 키 0.88m, 처마 밑 0.85m, 처마는 몸에 5cm 걸린다 */ const w = world([man(1, [0, 0, 0])], [{ kind: '처마돌', at: { p: [0, 0, 0.75] } }], { 1: [[pose('sit', [0, 0, 0], [0, 1]), pose('stand'), rest(900)]] }, { more: { kinds: { 처마돌: { mat: '돌', parts: [{ block: [0, 0.425, 0], h: [0.5, 0.425, 0.4] }, { block: [0, 0.95, 0], h: [0.6, 0.1, 0.6] }] } }, mats } });
  w.run(3);
  ok.equal(w.T.pose(w.k(1)), 'sit');
  ok.equal(w.bench.from.burden(w.k(1)), 0);
  w.run(5);
  ok.equal(w.T.pose(w.k(1)), 'stand');
  const under = (fill) => {
    const w = world([man(1, [0, 0, 0])], [{ kind: '판돌', at: { p: [0, 0, 3] } }], { 1: [[pose('lie', [0, 0, 0], [1, 0]), rest(10), pose('stand'), rest(900)]] }, { more: { kinds: { 판돌: { mat: '돌', parts: [{ block: [0, 0.05, 0], h: [0.3, 0.05, 0.3], fill }] } }, mats } });
    w.run(5);
    const o = w.T.all().find((x) => x.kind === '판돌'),
      b = w.T.boxes(w.k(1), 0)[0];
    w.bench.sub.submit([['things.move', o.k, 1, o.at, { p: [b.c[0], b.c[1] + b.e[1], b.c[2]], q: [0, 0, 0, 1] }]], 0);
    w.run(20);
    return w.T.pose(w.k(1));
  };
  ok.equal(under(1), 'lie');
  ok.equal(under(0.1), 'stand');
});
test('기운 그릇의 것은 넘치는 만큼 쏟아지고, 세게 떨어질수록 더 튀어 나온다', () => {
  const left = (q, h = 0, n = 6) => {
    const s = scene([{ kind: '통', at: { p: [0, 0, 0] } }, { kind: '물', n, at: { in: 0 } }], { more: { kinds: { 통: { mat: '나무', parts: bin } } } }),
      o = s.find('통');
    s.run(1);
    s.bench.sub.submit([['things.move', o.k, 1, o.at, h ? { way: [[0, h, 0], [0, 0, 0]], from: 36001, v: h, end: 36002, q, falls: 1 } : { p: [0, 0.15, 0], q }]], 0);
    s.run(1);
    s.run(4);
    ok.ok(s.even() < 1e-6);
    return s.T.in(o.k).reduce((a, x) => a + x.n, 0);
  };
  const up = [0, 0, 0, 1];
  ok.equal(left(up), 6);
  ok.equal(left(lean(0.62)), 0);
  const F = [0.2, 0.8, 2].map((h) => left(up, h));
  ok.ok(F[0] > F[1] && F[1] > F[2], String(F));
});
void ground;
test('몸에 둘리는 것은 두께와 뻣뻣함과 크기에서 나온다: 천 · 가죽 · 짚 거적 · 얇은 껍질은 둘리고 널은 안 둘린다. 두께를 열 배로 하면 가죽도 안 둘린다', () => {
  const M = { 가죽살: { dens: 900, stiff: 5e7, hard: 5e7 }, 껍질: { dens: 500, stiff: 1e9, hard: 1e7 }, 짚: { dens: 150, hard: 8e6, pile: { hard: 3e4, solid: 1500 } }, 나무: { dens: 560, stiff: 9e9, hard: 3e7 }, 천: { dens: 300, hard: 5e4, pile: { hard: 2e4, solid: 1500 } } },
    on = (mat, th, wide = 0.6, x = {}) => wraps(leaf([{ block: [0, th / 2, 0], h: [wide, th / 2, wide], ...x }]), M[mat], 0.17, 1.72);
  ok.deepEqual([on('천', 0.0015), on('가죽살', 0.002), on('짚', 0.02), on('껍질', 0.0003), on('나무', 0.01)], [true, true, true, true, false]);
  /* 두께의 열 배와 십분의 일 */ ok.deepEqual([on('가죽살', 0.02), on('가죽살', 0.0002), on('짚', 0.2), on('나무', 0.0001)], [false, true, false, true]);
  /* 뻣뻣함의 열 배 · 어깨보다 좁은 것 · 갠 것은 편 것과 같다 */ ok.equal(wraps(leaf([{ block: [0, 0.001, 0], h: [0.6, 0.001, 0.6] }]), { ...M.가죽살, stiff: 5e8 }, 0.17, 1.72), false);
  ok.equal(on('천', 0.0015, 0.1), false);
  const [flat, folded] = [leaf([{ block: [0, 0, 0], h: [0.6, 0.00075, 0.6] }]), leaf([{ block: [0, 0, 0], h: [0.15, 0.012, 0.15], layers: 16 }])];
  ok.ok(Math.abs(flat.A - folded.A) < 1e-9 && Math.abs(flat.th - folded.th) < 1e-9, JSON.stringify([flat, folded]));
  /* 손에 든 것을 정말 둘러 본다 */ const put = (mat, th) => {
    const w = world([man(1, [0, 0, 0])], [{ kind: '것', at: { p: [0, 0, 0.6] } }], { 1: [[grip([0, th, 0.6], '것'), wear(0)], [rest(900)]] }, { more: { mats: M, kinds: { 것: { mat, parts: [{ block: [0, th / 2, 0], h: [0.4, th / 2, 0.4] }] } } } });
    w.run(30);
    return w.T.all().find((o) => o.kind === '것').at.worn === w.k(1);
  };
  ok.deepEqual([put('가죽살', 0.002), put('짚', 0.02), put('껍질', 0.0003), put('나무', 0.01)], [true, true, true, false]);
});
test('일어서며 드는 것은 몸이 들어설 데에 있는 것뿐이다. 침대 곁에 비스듬히 누웠든 발만 그 밑에 넣었든 비켜 서면 침대는 그대로고, 그 밑에서 바로 서면 들 만한 침대만 뒤집힌다', () => {
  /* 같은 모양에 무게만 x 배. 그대로의 침대는 59kg 이다 */ const { 침대 } = load('brook').known.kinds,
    up = (x, at, dir, to) => {
      const w = live(yard('brook', { people: [one(1, [2.5, 0, 2.5])], first: [{ kind: '침대', at: { p: [0, 0, 0] } }], kinds: { 침대: [{ ...침대, parts: 침대.parts.map((o) => ({ ...o, fill: x })) }, {}] } }), { plans: { 1: [[pose('lie', [2.5, 0, 2.5], dir), rest(20)], [pose('stand', to), rest(900)]] } }),
        [k, [o]] = [w.k(1), w.all('침대')];
      w.run(8);
      w.bench.sub.submit([['things.move', k, 1, w.T.of(k).at, { p: at, q: w.T.at(k, 0).q }]], 0);
      w.run(40);
      const p = w.T.at(o.k, w.own.time.read.now());
      return `${w.T.pose(k)} ${Math.hypot(p.p[0], p.p[2]) > 0.05 || spin(p.q, [0, 1, 0])[1] < 0.99 ? '감' : '그대로'}`;
    },
    bed = (at, dir, to) => [0.1, 1, 10].map((x) => up(x, at, dir, to));
  /* 마당에서 56kg 침대를 1.6m 날린 그 자리: 비스듬한 몸을 싸는 네모만 침대에 걸린다 */ ok.deepEqual(bed([0.438, 0, 1.0745], [0.9261, -0.3773], [0.5, 0, 1.1]), ['stand 그대로', 'stand 그대로', 'stand 그대로']);
  ok.deepEqual(bed([0.1, 0, 1.4], [0, 1], [0.1, 0, 1.4]), ['stand 그대로', 'stand 그대로', 'stand 그대로']);
  ok.deepEqual(bed([0.1, 0, 0.5], [0, 1], [0.1, 0, 0.5]), ['stand 감', 'stand 감', 'lie 그대로']);
});
