// 눈 · 코 · 살에 무엇이 닿나. 그릇 속도 높은 데도 같은 눈길이고, 김은 물이 떠날 때 나고, 냄새는 가까이서만 난다(docs/SIGHT.md)
import test from 'node:test';
import ok from 'node:assert/strict';
import { man, rest, tub, town } from './kit.js';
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
