// 눈 · 코 · 살에 무엇이 닿나. 그릇 속도 높은 데도 같은 눈길이고, 김은 물이 떠날 때 나고, 냄새는 가까이서만 난다(docs/SIGHT.md)
import test from 'node:test';
import ok from 'node:assert/strict';
import { land, man, rest, go, tub, town } from './kit.js';
import { make as common } from '../2-mind/common.js';
import { make as memory } from '../2-mind/memory.js';
import { scene } from './kit4.js';
import { LAND_NAMES, load } from '../0-land/load.js';
const JAR = (H, r = 0.1) => ({ mat: '나무', holds: 4 * r * r * H * 800, opens: 1, parts: tub([r, H / 2, r], 0.01) }),
  STAND = (h, r = 0.3) => ({ mat: '나무', parts: [{ block: [0, h / 2, 0], h: [r, h / 2, r] }] }),
  look = (first, { sky = {}, kinds = {}, people = [], x = {}, turn, start = 39600, mats, truth, sec = 1 } = {}) => {
    const w = scene(first, { sky: { wind: 1, ...sky }, people: [man(1, [0, 0, 0], x), ...people], plans: { 1: [[rest(1e6)]], 2: [[rest(1e6)]] }, more: { kinds, mats, truth, top: { start } } });
    w.run(sec);
    turn?.(w);
    return { w, all: w.bench.sense.round(w.k(1)), at: (i) => w.bench.sense.round(w.k(1)).things.find((o) => o.i === i), self: () => w.bench.sense.near(w.k(1)) };
  };
const jar = (H, z, n, o = {}) => look([{ kind: '독', at: { p: [0, 0, z] } }, ...(n ? [{ kind: '콩', n, at: { in: 0 } }] : []), ...(o.more ?? [])], { ...o, kinds: { 독: JAR(H, o.r), ...o.kinds } }).at(0).look ?? {};
test('그릇 속은 눈길이 입을 지나 닿아야 보인다. 멀면 벽에 가리고, 다가가 굽히면 보이고, 키보다 높으면 다가가도 안 보인다', () => {
  ok.ok(!jar(0.3, 6, 40).in && jar(0.3, 6, 40).deep);
  ok.equal(jar(0.3, 0.7, 40).in[0].like, '콩');
  ok.ok(!jar(2, 0.7, 40).in && jar(2, 0.7, 40).deep);
  /* 가득 차면 멀리서도 보인다 */ const full = Math.floor((0.18 * 0.18 * 0.29) / 8e-6) - 8;
  ok.ok(jar(0.3, 2.5, full).in && !jar(0.3, 2.5, 40).in);
  /* 넓은 입은 같은 데서 속이 보인다 */ ok.ok(jar(0.3, 1.6, 40, { r: 0.3 }).in && !jar(0.3, 1.6, 40).in);
  /* 빈 속을 보면 비었다고 안다. 못 본 것과 다르다 */ ok.ok(!jar(0.3, 0.7, 0).deep && !jar(0.3, 0.7, 0).in && jar(0.3, 6, 0).deep);
  /* 앉은 눈은 낮아서 못 본다 */ ok.ok(!jar(0.7, 0.9, 40, { r: 0.3, x: { at: { pose: 'sit' } } }).in && jar(0.7, 0.9, 40, { r: 0.3 }).in);
});
test('눈보다 높은 데 놓인 작은 것도 가리는 것이 없으면 보이고, 널 하나로 가리면 안 보인다', () => {
  const box = { mat: '나무', parts: [{ block: [0, 0.15, 0], h: [0.2, 0.15, 0.2] }] },
    see = (h, more = []) => !!look([{ kind: '단', at: { p: [0, 0, 3] } }, { kind: '궤', at: { p: [0, h, 3] } }, ...more], { kinds: { 단: STAND(h), 궤: box, 가림: { mat: '나무', parts: [{ block: [0, 1.6, 0], h: [1, 1.6, 0.03] }] } } }).at(1);
  for (const h of [0.6, 1.2, 1.9, 2.6]) ok.ok(see(h) && !see(h, [{ kind: '가림', at: { p: [0, 0, 1.5] } }]), String(h));
});
test('김은 겉의 물이 찬 공기에 닿을 때 난다. 마른 것은 아무리 뜨거워도 김이 없고, 같은 물도 공기가 더우면 김이 안 보인다', () => {
  const steam = (s, air, kind = '돌') => !!look([{ kind, at: { p: [0, 0, 2] } }], { sky: { air: { day: air, night: air - 6 } }, turn: (w) => ((o) => w.own.things.do.turn(o.k, { ...s, heat: (s.heat ?? air) - o.s.heat }))(w.T.all().find((o) => o.kind === kind)) }).at(0)?.look?.steam;
  ok.ok(!steam({ heat: 300 }, 15) && !steam({ heat: 60 }, 15));
  ok.ok(steam({ heat: 60, wet: 1 }, 15) && !steam({ wet: 1 }, 15));
  ok.ok(steam({ heat: 40, wet: 1 }, 5) && !steam({ heat: 40, wet: 1 }, 34));
  /* 마른 돌이 뜨거운 것은 곁의 살이 안다 */ const warm = (heat, z) => look([{ kind: '바위', at: { p: [0, 0, z] } }], { kinds: { 바위: { mat: '돌', parts: [{ block: [0, 0.3, 0], h: [0.3, 0.3, 0.3] }] } }, turn: (w) => w.own.things.do.turn(w.T.all().find((o) => o.kind === '바위').k, { heat }) }).self().weather.warm;
  ok.ok(warm(300, 0.8) > 0 && warm(300, 0.8) > warm(300, 3) && warm(20, 0.8) === 0, [warm(300, 0.8), warm(300, 3)].join());
});
test('냄새는 가까이서만 난다. 속이 안 보이는 그릇에서도 나고, 겉모습의 낱말에는 코와 손으로 아는 것이 없다', () => {
  const o = { kinds: { 과일: { mat: '날것', parts: [{ block: [0, 0.05, 0], h: [0.05, 0.05, 0.05] }] } }, truth: { 과일: { smell: { 단내: 0.3 } } } },
    at = (z, x = {}) => look([{ kind: '과일', at: { p: [0, 0, z] } }], { ...o, ...x }).at(0)?.look?.smell;
  ok.ok(!at(2.5));
  ok.ok(at(0.3, { x: { at: { pose: 'sit' } } })?.단내 > 0, JSON.stringify(look([{ kind: '과일', at: { p: [0, 0, 0.3] } }], { ...o, x: { at: { pose: 'sit' } } }).all.things));
  const deep = look([{ kind: '독', at: { p: [0, 0, 0.6] } }, { kind: '과일', at: { in: 0 } }], { ...o, kinds: { ...o.kinds, 독: JAR(1.45) } }).at(0).look;
  ok.ok(deep.deep && !deep.in && deep.smell.단내 > 0, JSON.stringify(deep));
  for (const l of LAND_NAMES) {
    const { known, truth } = load(l),
      nose = new Set([...Object.values(truth.kinds), ...Object.values(truth.mats)].flatMap((k) => Object.keys(k.smell ?? {})));
    ok.ok(nose.size > 1);
    for (const [n, K] of Object.entries(known.kinds)) for (const w of K.see ?? []) ok.ok(!nose.has(w), `${l} ${n} ${w}`);
  }
});
test('냄새는 눈과 상관없이 공기가 나른다. 어두워도 벽 너머여도 나고, 많을수록 진하고, 바람이 불면 불어 가는 쪽에서만 난다', () => {
  const fruit = { mat: '날것', parts: [{ block: [0, 0.05, 0], h: [0.05, 0.05, 0.05] }] },
    wall = { mat: '나무', parts: [{ block: [0, 1.1, 0], h: [1.4, 1.1, 0.06] }] },
    F = (x, z, o = {}) => ({ kind: '과일', at: { p: [x, 0, z] }, ...o }),
    nose = (L, o = {}) => {
      const r = look(L, { kinds: { 과일: fruit, 벽: wall, 독: JAR(0.8, 0.25) }, x: { at: { pose: 'sit' } }, sky: { wind: 0 }, turn: (w) => w.T.all().filter((o) => o.kind === '과일').forEach((o) => w.own.things.do.turn(o.k, { rot: 0.6 })), ...o });
      return [r.w.bench.from.scents.at([0, 0.78, 0], r.w.k(1)).foul ?? 0, r.all.smells.foul ?? 0, r.all.things.some((o) => o.look?.smell?.foul)];
    },
    day = nose([F(0, 1.5)]),
    night = nose([F(0, 1.5)], { start: 82800 });
  /* 같은 냄새인데 눈앞의 것에는 낮에만 붙는다 */ ok.ok(day[0] > 1 && night[0] === day[0] && night[1] === day[1] && day[2] && !night[2], JSON.stringify([day, night]));
  const [far, more, hid, pot] = [nose([F(0, 4)]), nose([F(0, 4, { n: 9 })]), nose([F(0, 1.5), { kind: '벽', at: { p: [0, 0, 0.8] } }]), nose([{ kind: '독', at: { p: [0, 0, 1.5] } }, { kind: '과일', at: { in: 0 } }])];
  ok.ok(far[0] < day[0] && Math.abs(more[0] / far[0] - 9) < 0.01 && more[1] > far[1], JSON.stringify([far, more]));
  ok.ok(hid[0] > 0 && hid[0] < day[0] && pot[0] > 0);
  const wind = (x, v) => nose([F(x, 0, { n: 9 })], { sky: { wind: v }, sec: 1300 })[0];
  ok.ok(wind(-1.2, 0.5) > 1 && wind(1.2, 0.5) === 0 && wind(1.2, 0) > 1, [wind(-1.2, 0.5), wind(1.2, 0.5), wind(1.2, 0)].join());
});
test('살은 공기가 찬지 더운지를 제 몸만큼 안다. 가벼운 몸은 더 빨리 식고, 입으면 덜 식고, 불의 빛은 하늘의 밝기가 아니다', () => {
  /* 갓 입은 옷은 차다. 데워질 때까지 둔다 */ const chill = (T, x = {}) => look([], { sky: { air: { day: T, night: T - 6 } }, x, sec: 1200 }).self().weather.chill,
    L = [2, 14, 30, 38].map((T) => chill(T));
  /* 벗고 가만히 있는 몸은 30도 언저리에서 덥지도 춥지도 않다 */ ok.ok(L[0] > L[1] && L[1] > 100 && Math.abs(L[2]) < 40 && L[3] < -40, L.join());
  ok.ok(chill(14, { kg: 35 }) > chill(14, { kg: 90 }) && chill(14, { clad: [{ kind: '옷' }] }) < chill(14));
  /* 조금 다른 날은 같게 느낀다 */ ok.equal(chill(14), chill(14.3));
  const night = (light) => {
    const w = scene([{ kind: '짚단', at: { p: [0, 0, 1.6] } }], { sky: { wind: 1 }, people: [man(1, [0, 0, 0])], plans: { 1: [[rest(1e6)]] }, light, more: { top: { start: 82800 } } });
    w.run(121);
    return w.bench.sense.near(w.k(1));
  };
  const [a, b] = [night([]), night([['짚단']])];
  ok.ok(b.light > 2 * a.light && a.weather.light === b.weather.light, JSON.stringify([a.light, b.light, a.weather, b.weather]));
});
// 진짜 기억으로
/* 제 집의 독이다. 남의 것이면 들여다보기 앞에는 속을 모른다(검토 60-8) */ const home = (H, z, n, x = {}) => town([{ at: [0, 0, 0], home: 0 }], [{ kind: '독', at: { p: [0, 0, z] }, home: 0 }, { kind: '콩', n, at: { in: 0 }, home: 0 }], { homes: [[0, 0]], more: { kinds: { 독: JAR(H) } }, start: 39600, ...x });
test('못 본 속은 알던 대로 둔다. 멀리서 흘끗 보고 비었다고 고쳐 적지 않고, 들여다보면 고친다', () => {
  for (const [z, knows] of [[5, 1], [0.7, 0]]) {
    const w = home(0.3, z, 40);
    w.run(2);
    const k = w.T.all().find((o) => o.kind === '콩').k;
    ok.ok(w.mind(0).look[0].in?.some((o) => o.like === '콩'));
    w.own.things.do.lose(k, 40);
    w.run(700);
    ok.equal(!!w.mind(0).look[0].in?.some((o) => o.like === '콩' && o.n > 0), !!knows, String(z));
  }
});
test('높은 단 위의 것이 없어져도 보면 안다. 가려서 못 보면 있는 줄로 안다', () => {
  for (const hid of [0, 1]) {
    const w = town([{ at: [0, 0, 0] }], [{ kind: '단', at: { p: [0, 0, 3] } }, { kind: '받침', at: { p: [0, 2.1, 3] } }, ...(hid ? [{ kind: '가림', at: { p: [0, 0, 1.5] } }] : [])], { more: { kinds: { 단: STAND(2.1), 가림: { mat: '나무', parts: [{ block: [0, 1.6, 0], h: [1, 1.6, 0.03] }] } } }, start: 39600, force: { 0: Array.from({ length: 9 }, () => [rest(300)]) } }),
      m = w.bench.minds.get(w.k(0)).save();
    m.on[1] = 1;
    w.run(2);
    ok.equal(w.mind(0).on[1], 1);
    w.own.things.do.lose(w.T.all().find((o) => o.kind === '받침').k, 1);
    w.run(600);
    ok.equal(w.mind(0).on[1], hid);
  }
});
// 눈은 늘 떠 있다. 눈에 들 것이 달라진 초에 그 칸만 다시 보고, 기억은 이번에 새로 적은 것만 돌려준다
const BREAD = { mat: '나무', parts: [{ block: [0, 0.05, 0], h: [0.1, 0.05, 0.1] }] },
  BEAN = { mat: '나무', parts: [{ block: [0, 0.004, 0], h: [0.004, 0.004, 0.004] }] },
  SCREEN = { mat: '나무', parts: [{ block: [0, 1.6, 0], h: [0.03, 1.6, 2] }] },
  KINDS = { 빵: BREAD, 콩알: BEAN, 가림: SCREEN };
test('가는 길 옆에 생긴 것은 다음 초에 그 칸만 보아 안다. 가림 너머에 생긴 것과 먼 데 생긴 콩알은 모르고, 아무 일도 없으면 다시 보지 않는다. 서 있어도 같다', () => {
  /* 두 초 뒤에 put 에 kind 가 생긴다. 그 뒤 sec 초 동안 받은 둘러봄들 */ const after = (put, { wall, kind = '빵', plan = [[go([0, 0, 7])]], sec = 1 } = {}) => {
    const w = scene(wall ? [{ kind: '가림', at: { p: [0.8, 0, -3] } }] : [], { people: [man(1, [0, 0, -7])], plans: { 1: plan }, more: { kinds: KINDS, top: { start: 39600 } } });
    w.run(2);
    const n = w.log[1].length;
    if (put) w.own.things.do.gain({ kind, n: 1 }, { p: put }, 900001);
    w.run(sec);
    return w.log[1].slice(n).filter((v) => v.floor);
  };
  const has = (L) => L.some((v) => v.things.some((o) => o.like === '빵' || o.like === '콩알'));
  for (const plan of [[[go([0, 0, 7])]], [[rest(1000)]]]) {
    const z = plan[0][0].act.do === 'go' ? -3 : -6,
      side = after([1.5, 0, z], { plan });
    /* 그 칸 하나만 보았다 */ ok.deepEqual([side.length, side[0]?.floor.length, has(side)], [1, 1, true], JSON.stringify(side));
    ok.equal(after(null, { plan, sec: 200 }).length, 0);
    ok.equal(has(after([1.5, 0, -3], { plan, wall: 1, sec: 3 })), false);
    ok.equal(has(after([6, 0, z], { plan, kind: '콩알', sec: 3 })), false);
  }
});
test('가던 길 4m 앞의 것이 없어지거나 딴 데로 옮겨지면, 무엇이 그랬든 다음 초에 그것이 있던 칸을 본다', () => {
  for (const how of ['lose', 'move']) {
    const w = scene([{ kind: '빵', at: { p: [0.5, 0, 0] } }], { people: [man(1, [0, 0, -7])], plans: { 1: [[go([0, 0, 7])]] }, more: { kinds: KINDS, top: { start: 39600 } } });
    w.run(2);
    const n = w.log[1].length,
      o = w.T.all().find((x) => x.kind === '빵');
    if (how === 'lose') w.own.things.do.lose(o.k, 1);
    else w.own.things.do.move(o.k, 1, o.at, { p: [-6, 0, -7.5] });
    w.run(1);
    const L = w.log[1].slice(n).filter((v) => v.floor);
    /* 있던 칸의 바닥이 보이고 거기 빵은 없다 */ ok.deepEqual([L.length, L[0]?.floor.length >= 1, L.some((v) => v.things.some((x) => x.i === 0))], [1, true, false], how + JSON.stringify(L));
  }
});
test('걸어가는 동안 보이게 된 것은 다 둘러보면 보일 바로 그 초에 눈에 든다. 그 앞에는 안 든다', () => {
  const w = scene([{ kind: '빵', at: { p: [1, 0, 7] } }], { people: [man(1, [0, 0, -7])], plans: { 1: [[go([0, 0, 5])]] }, more: { kinds: KINDS, top: { start: 39600 } } }),
    got = () => w.log[1].some((v) => v.floor && v.things.some((o) => o.i === 0)),
    could = () => w.bench.sense.round(w.k(1)).things.some((o) => o.i === 0),
    L = [];
  for (let s = 1; s <= 8; s++) {
    w.run(1);
    L.push([could(), got(), w.did(1).length]);
  }
  /* 처음에는 멀어서 안 보이고, 닿기 앞에 보인다 */ ok.deepEqual([L[0][0], L.findIndex((x) => x[0]) > 0, L.find((x) => x[0])[2]], [false, true, 0], JSON.stringify(L));
  for (const [a, b] of L) ok.equal(b, a, JSON.stringify(L));
});
test('기억은 둘러볼 때마다 이번에 새로 적은 것만 돌려준다: 새로 보인 것, 없어진 것, 알던 구간을 벗어난 것. 그대로면 비어 있다', () => {
  /* 받은 둘러봄마다 진짜 기억에 적어 보고 돌려받은 것 [초, 새로 적은 것] */ const live = (first, plan, turn, { sec = 12, at = [0, 0, 0] } = {}) => {
    let M = null;
    const out = [],
      w = town([{ at }], first, { more: { kinds: KINDS }, start: 39600, force: { 0: plan }, watch: (m, v) => {
        if (!v.floor) return;
        M ??= memory(common(w.land.known));
        out.push([v.t - 39600, M.round(structuredClone(m), structuredClone(v))]);
      } });
    for (let s = 1; s <= sec; s++) {
      w.run(1);
      turn?.(w, s);
    }
    return out;
  };
  const lose = (w, kind) => ((o) => w.bench.sub.submit([['things.lose', o.k, o.n, o.at, '시험']]))(w.T.all().find((o) => o.kind === kind));
  /* 선 채로: 5초에 곁에 빵이 생기고 9초에 없어진다. 그 다음 초마다 그것 하나만 */ ok.deepEqual(
    live([{ kind: '가림', at: { p: [1, 0, 3] } }], [[rest(1000)]], (w, s) => {
      if (s === 5) w.own.things.do.gain({ kind: '빵', n: 1 }, { p: [1.5, 0, 1] }, 900001);
      if (s === 9) lose(w, '빵');
    }),
    [[1, [{ i: 0 }]], [6, [{ id: 1 }]], [10, [{ id: 1 }]]],
  );
  /* 처음부터 있던 것이 없어진다 */ ok.deepEqual(live([{ kind: '가림', at: { p: [1, 0, 3] } }], [[rest(1000)]], (w, s) => s === 5 && lose(w, '가림')), [[1, [{ i: 0 }]], [6, [{ i: 0 }]]]);
  /* 아무 일도 없다: 넉 분 뒤에 다시 둘러보아도 새로 적은 것이 없다 */ ok.deepEqual(live([{ kind: '가림', at: { p: [1, 0, 3] } }], [[rest(1000)]], null, { sec: 500 }).map((x) => x[1]), [[{ i: 0 }], [], []]);
  /* 속까지 본 빈 독은 그 뒤에 속이 안 보여도 빈 줄 아는 그대로다. 볼 때마다 새것으로 뒤집히지 않는다. 같은 둘러봄에서 독의 모습만 바꿔 기억에 차례로 적는다 */ {
    let M = null,
      R = null;
    const w = town([{ at: [0, 0, 0] }], [{ kind: '독', at: { p: [0, 0, 1.5] } }], { more: { kinds: { 독: JAR(0.9) } }, start: 39600, force: { 0: [[rest(1000)]] }, watch: (m, v) => {
      if (!v.floor || R) return;
      M = memory(common(w.land.known));
      const mine = structuredClone(m),
        see = (look) => M.round(mine, { ...structuredClone(v), things: [look ? { i: 0, look } : { i: 0 }] });
      R = [see({ deep: 1 }), see(null), see({ deep: 1 }), see(null), mine.look[0].deep];
    } });
    w.run(2);
    /* 처음 봄 · 속을 처음 봄 · 그 뒤로는 그대로 */ ok.deepEqual(R, [[{ i: 0 }], [{ i: 0 }], [], [], undefined]);
  }
  /* 세계의 하나는 기억에도 한 줄이다: 제 손이 0.12m 위를 겨누어 놓은 줄과 그 자리에 「없더라」로 남은 줄이 있을 때 그것을 보면, 놓은 줄이 본 자리로 고쳐지고 없더라는 줄은 지워진다 */ {
    let R = null;
    const w = town([{ at: [0, 0, 0] }], [{ kind: '가림', at: { p: [1, 0, 3] } }, { kind: '빵', at: { p: [1.5, 0, 1] } }], { more: { kinds: KINDS }, start: 39600, force: { 0: [[rest(1000)]] }, watch: (m, v) => {
      if (!v.floor || R) return;
      const mine = structuredClone(m),
        seen = { ...structuredClone(v), things: [{ like: '빵', p: [1.5, 0, 1], q: [0, 0, 0, 1], look: {} }] };
      mine.more = [
        { id: 1, like: '빵', p: [1.5, 0, 1], q: [0, 0, 0, 1], look: {}, n: 0, t: v.t - 60 },
        { id: 2, like: '빵', p: [1.5, 0.12, 1], put: [1.5, 0.12, 1], q: [0, 0, 0, 1], look: {}, n: 1, t: v.t, from: v.t },
      ];
      mine.nid = 3;
      memory(common(w.land.known)).round(mine, seen);
      R = mine.more.map((o) => [o.id, o.n, o.p]);
    } });
    w.run(2);
    ok.deepEqual(R, [[2, 1, [1.5, 0, 1]]]);
  }
  /* 14m 앞의 콩알 300개 더미로 걸어간다. 멀리서 거칠게 어림한 수를 가까이서 곱게 보아도 알던 수가 그 구간 안이면 새로 적지 않는다 */ const walk = live([{ kind: '콩알', n: 300, at: { p: [0.5, 0, 7] } }], [[go([0, 0, 6])]], null, { at: [0, 0, -7] }).filter((x) => x[1].length);
  ok.deepEqual(walk.map((x) => x[1]), [[{ i: 0 }]], JSON.stringify(walk));
});
test('움직이는 것은 몸이든 물건이든 빠르기와 언제 닿을지가 눈에 든다. 비껴 가는 것은 빠르기만, 위에서 오는 것도 같고, 감은 눈에는 없다', () => {
  const sees = (p, v, asleep, lies) => {
    const { w, self } = look([{ kind: '공', at: { p: [6, 0, 6] } }], { kinds: { 공: { mat: '돌', parts: [{ rod: [[-0.2, 0.3, 0], [0.2, 0.3, 0]], r: 0.3 }] } } }),
      o = w.T.all().find((q) => q.kind === '공'),
      t = w.own.time.read.now();
    if (asleep) w.bench.sub.submit([['bodies.sleep', w.k(1), t]]);
    if (lies) w.bench.sub.submit([['things.shape', w.k(1), w.bench.from.up(w.k(1), 'lie')]]);
    w.bench.sub.submit([['things.move', o.k, 1, o.at, { way: [p.map((x, i) => x - v[i]), p], from: t - 1, v: Math.hypot(...v), end: t + 1, q: [0, 0, 0, 1], falls: 1, go: { v, w: [0, 0, 0] } }]]);
    return self().movers;
  };
  const [a] = sees([0, 0, 6], [0, 0, -3]);
  ok.deepEqual([a.like, a.v, a.soon], ['공', [0, -3], 2]);
  const [b] = sees([3, 0, 6], [0, 0, -3]);
  ok.deepEqual([b.v, b.soon], [[0, -3], undefined]);
  ok.equal(sees([0, 0, 6], [0, 0, 3])[0].soon, undefined, '멀어지는 것');
  /* 바로 위에서 오는 것은 누워 위를 보는 이의 눈에만 든다 */ ok.equal(sees([0, 12, 0], [0, -6, 0], 0, 1)[0].soon, 2, '위에서 오는 것');
  ok.deepEqual([sees([0, 12, 0], [0, -6, 0]), sees([0, 0, 6], [0, 0, -3], 0, 1).length, sees([6, 0, 0], [-3, 0, 0], 0, 1).length], [[], 0, 1], '선 이의 머리 위 · 누운 이의 머리맡 · 누운 이의 옆');
  /* 등 뒤에서 오는 것은 못 본다. 옆은 100도까지 */ const at = (deg) => ((x, z) => sees([6 * x, 0, 6 * z], [-3 * x, 0, -3 * z]).length)(Math.sin((deg * Math.PI) / 180), Math.cos((deg * Math.PI) / 180));
  ok.deepEqual([0, 60, 95, -95, 110, -110, 180].map(at), [1, 1, 1, 1, 0, 0, 0]);
  ok.equal(sees([0, 0, 6], [0, 0, -3], 1).length, 0);
});
test('고개를 안 돌리고 본 것으로는 등 뒤의 것을 없어졌다고 여기지 않는다. 눈에 드는 데서 안 보이면 없어진 줄 안다', () => {
  const { w } = look([{ kind: '빵', at: { p: [0, 0, 3] } }, { kind: '빵', at: { p: [0, 0, -3] } }]),
    k = w.k(1),
    M = memory(common(land([{ kind: '빵', at: { p: [0, 0, 3] } }, { kind: '빵', at: { p: [0, 0, -3] } }]).known)),
    m = { t: 0, tall: 1.7, on: [0, 0], look: {}, gone: {}, more: [], folk: {}, dim: [], when: {}, smelt: {}, nid: 1, self: w.bench.sense.near(k).self },
    see = (only) => (M.round(m, structuredClone(w.bench.sense.round(k, only))), [...m.on]);
  ok.deepEqual(see(), [1, 1]);
  const C = new Set(w.T.all().filter((o) => o.kind === '빵').map((o) => w.bench.from.see.cell(o.k, 0)));
  for (const o of w.T.all().filter((o) => o.kind === '빵')) w.bench.sub.submit([['things.lose', o.k, 1, o.at, '시험']]);
  ok.deepEqual(see(C), [0, 1], '앞의 것만');
  ok.deepEqual(see(), [0, 0], '둘러보면 다');
});
test('걷는 이는 한 초 동안 지나온 길에서 눈에 든 것을 본다. 처음부터 등 뒤에 있던 것과 가려 있던 것과 멈춰 선 이의 등 뒤의 것은 못 본다', () => {
  const pass = (at, { from = 0, wall } = {}) => {
    const { w } = look([{ kind: '빵', at: { p: at } }, ...(wall ? [{ kind: '가림', at: { p: wall } }] : [])], { kinds: { 가림: { mat: '나무', parts: [{ block: [0, 1.2, 0], h: [0.03, 1.2, 3] }] } } }),
      k = w.k(1),
      t = w.own.time.read.now(),
      b = w.T.all().find((o) => o.kind === '빵').k;
    /* 1.3m 를 걸어 z=1.3 에 와 있다. from 이 1.3 이면 거기 내내 서 있었다 */ w.bench.sub.submit([['things.move', k, 1, w.T.of(k).at, from === 1.3 ? { p: [0, 0, 1.3], q: [0, 0, 0, 1] } : { way: [[0, 0, from], [0, 0, 5]], from: t - 1, v: 1.3 - from }]]);
    return w.bench.sense.round(k, new Set([w.bench.from.see.cell(b, t)])).things.filter((o) => o.i === 0).length;
  };
  ok.deepEqual([pass([1.65, 0, 0.7]), pass([-1.65, 0, 0.7])], [1, 1], '지나친 것');
  ok.equal(pass([1.65, 0, 2.5]), 1, '아직 앞에 있는 것');
  ok.equal(pass([1.65, 0, -1]), 0, '처음부터 등 뒤');
  ok.equal(pass([1.65, 0, 0.7], { wall: [0.8, 0, 0.7] }), 0, '벽 너머');
  ok.equal(pass([1.65, 0, 0.7], { from: 1.3 }), 0, '멈춰 선 이의 등 뒤');
});
