// 이름은 아무 일도 하지 않는다. 이름만 바꾼 쌍둥이가 무슨 일을 겪어도 글자까지 같고, 자료에 없던 것도 제 속만으로 끝까지 간다
// 아직 이름을 읽는 법칙은 「몇 단계」라고 적어 건너뛴다. 단계가 끝날 때마다 표시를 뗀다(docs/MATTER.md 6절)
import test from 'node:test';
import ok from 'node:assert/strict';
import fs from 'node:fs';
import { yard, one, live } from './yard.js';
import { load, LAND_NAMES } from '../0-land/load.js';
import { able, damp, free, manure, meal, mix, tint, warm } from '../0-kernel/stuff.js';
const near = (a, b, e = 1e-6, m = '') => ok.ok(Math.abs(a - b) <= e, `${a} ${b} ${m}`);
const DAY = 86400,
  STUFF = load('sky').truth.stuff;
// 이름표를 모두 뗀 것: 재질과 모양과 속과 겉의 거칠기만 남긴다
const BARE = { known: ['mat', 'parts', 'fill', 'per', 'flows', 'holds', 'opens', 'vol'], truth: ['of', 'grain', 'guard', 'leak', 'rub', 'hue'] },
  pick = (o, L) => Object.fromEntries(L.filter((n) => o?.[n] !== undefined).map((n) => [n, o[n]]));
// kind 를 name 이라 부르는 땅. bare 면 쓰임 같은 표시도 모두 뗀다
const twin = (L, kind, name, bare) => {
  const K = L.known.kinds[kind],
    T = L.truth.kinds[kind];
  return {
    known: { ...L.known, kinds: { ...L.known.kinds, [name]: bare ? pick(K, BARE.known) : K }, first: L.known.first.map((o) => (o.kind === kind ? { ...o, kind: name } : o)) },
    truth: { ...L.truth, kinds: { ...L.truth.kinds, [name]: bare ? pick(T, BARE.truth) : T } },
  };
};
const end = (L, sec, o = {}, f) => {
  const w = live(L, { plans: {}, ...o }),
    kg = w.kg();
  f?.(w);
  w.run(sec);
  near(w.kg(), kg, 1e-4);
  return w;
};
// 같은 땅에서 이름만 다른 둘을 살려 글자까지 견준다. how(사람의 차례)는 이름을 받는다
const same = (L, kind, sec, o, f) => {
  const say = (n) => (typeof o === 'function' ? o(n) : o),
    all = (n, l) => JSON.stringify(end(l, sec, say(n), (w) => f?.(w, n)).save().own),
    a = all(kind, L);
  for (const bare of [0, 1]) ok.equal(all('딴것', twin(L, kind, '딴것', bare)).replaceAll('딴것', kind), a, `${kind}${bare ? ' 표시를 뗀' : ''}`);
  return a;
};
const AIR = (d) => ({ day: d, night: d - 8, rain: -3 }),
  stove = (more, fuel = 1) => [{ kind: '화로', at: { p: [0, 0, 0] } }, { kind: '솥', at: { p: [-0.065, 0.619, 0] } }, ...more, ...(fuel ? [{ kind: '나뭇가지', n: fuel, at: { p: [-0.25, 0.08, 0], q: [0, 0.7071067811865476, 0, 0.7071067811865476] } }] : [])];
// 어디에 두나
const PUT = {
  볕: (kind) => ({ first: [{ kind, n: 1, at: { p: [0.1, 0, 0.1] } }] }),
  비: (kind) => ({ first: [{ kind, n: 1, at: { p: [0.1, 0, 0.1] } }], sky: '비', mm: 3 }),
  물속: (kind) => ({ first: [{ kind: '대야', at: { p: [0, 0, 0] } }, { kind: '강물', n: 6, at: { in: 0 } }, { kind, n: 1, at: { in: 0 } }] }),
  그늘: (kind) => ({ first: [{ kind: '자루', at: { p: [0, 0, 0] } }, { kind, n: 1, at: { in: 0 } }] }),
  /* 한낮의 볕 14W는 마 하나를 둘레보다 26도 덥힌다(겉 0.048㎡, 1도에 11W/㎡). 그래도 얼어 있을 만큼 춥게 */ 추위: (kind) => ({ first: [{ kind, n: 1, at: { p: [0.1, 0, 0.1] } }], air: AIR(-35) }),
  더위: (kind) => ({ first: [{ kind, n: 1, at: { p: [0.1, 0, 0.1] } }], air: AIR(38) }),
};
test('어디에 두든 이름만 다른 둘은 똑같이 마르고 젖고 썩는다', () => {
  for (const kind of ['마', '나물', '물고기', '빵', '갈대', '옷', '잡풀']) for (const n in PUT) same(yard('river', PUT[n](kind)), kind, DAY);
});
test('두는 데가 다르면 썩는 만큼이 다르다: 볕 · 비 · 물속 · 그늘 · 추위 · 더위', () => {
  for (const kind of ['마', '나물', '물고기']) {
    const R = Object.keys(PUT).map((n) => end(yard('river', PUT[n](kind)), 2 * DAY).all(kind)[0].s.rot ?? 0);
    ok.equal(new Set(R.map((v) => v.toFixed(6))).size, R.length, `${kind} ${R}`);
    const [sun, , , shade, cold, hot] = R;
    /* 잎은 더우면 썩기 앞에 말라 버린다 */ ok.ok(cold === 0 && shade > 0 && (kind === '나물' || hot > shade), `${kind} ${sun} ${R}`);
  }
});
test('마른 것은 안 썩고 젖으면 썩는다. 단것은 물을 붙들어 안 썩는다. 익으면 막던 것이 없어져 빨리 상한다', () => {
  const rot = (land, kind, s, n = 1, put = '그늘', day = 4) => {
    const o = PUT[put](kind);
    o.first = o.first.map((q) => (q.kind === kind ? { ...q, n, s } : q));
    return end(yard(land, o), day * DAY).all(kind)[0]?.s.rot ?? 0;
  };
  near(rot('sky', '밀'), 0);
  near(rot('sky', '꿀'), 0);
  /* 곰팡이는 옮은 만큼에서 시작해 갑절씩 는다. 처음 며칠은 안 보인다 */ ok.ok(rot('sky', '밀', { wet: 1 }, 1, '비', 10) > 0.05);
  near(rot('river', '갈대'), 0);
  /* 먹을 것이 적은 풀은 몇 주가 걸린다 */ const reed = [4, 12].map((d) => rot('river', '갈대', {}, 1, '비', d));
  ok.ok(reed[0] > 1e-5 && reed[1] > 3 * reed[0], String(reed));
  /* 밤에 축축하면 도로 조금 젖는다 */ ok.ok(rot('river', '나물', { sere: 0.99, dead: 1 }) < 0.2 * rot('river', '나물'));
  ok.ok(rot('river', '마', { set: 1, dead: 1 }) > 5 * rot('river', '마'));
  /* 얼었다 녹은 것은 제 껍질로 막지 못한다 */ ok.ok(rot('river', '마', { dead: 1 }) > 5 * rot('river', '마'));
});
/* 바람 없는 날. 바람 부는 한데서는 드러난 물낯과 솥이 열을 뺏겨 이 불로 덜 익는다 */ const CALM = { sky: { wind: 0.3 } };
test('솥에 굽고 끓여도 이름만 다른 둘은 똑같이 익고 탄다. 불이 없으면 날것이고, 두꺼운 것은 겉이 누레도록 속이 설다', () => {
  for (const kind of ['마', '나물']) {
    same(yard('brook', { bare: 1, ...CALM, first: stove([{ kind, n: 3, at: { in: 1 } }]) }), kind, 5400, { lit: 1 });
    same(yard('brook', { bare: 1, ...CALM, first: stove([{ kind, n: 3, at: { in: 1 } }, { kind: '개울물', n: 3, at: { in: 1 } }]) }), kind, 3600, { lit: 1 });
  }
  const run = (kind, sec, lit, more = []) => end(yard('brook', { bare: 1, ...CALM, first: stove([{ kind, n: 3, at: { in: 1 } }, ...more], 3) }), sec, { lit }).all(kind)[0]?.s ?? {};
  ok.equal(run('마', 5400, 0).set, undefined);
  /* 솥은 구멍 없는 덮개돌에 얹혀 있다. 돌 6.8cm를 열이 건너는 데 두께² ÷ 6 ÷ 빠르기(2.2 ÷ 2500 ÷ 850) = 740초가 먼저 든다 */ const early = run('마', 2240, 1),
    /* 김이 열을 가져가는 만큼 겉이 누레지는 것이 늦다 */ done = run('마', 7800, 1);
  ok.ok(early.set > 0.1 && early.set < 0.9 && early.core < 80, JSON.stringify(early));
  ok.ok(done.set > 0.99 && done.brown > 0.3 && done.sere > 0.1 && done.sere < 0.6, JSON.stringify(done));
  /* 물이 있으면 100도를 못 넘어 누렇게 되지 않는다 */ const boiled = run('나물', 5400, 1, [{ kind: '개울물', n: 4, at: { in: 1 } }]);
  ok.ok(boiled.set > 0.99 && !boiled.brown && !boiled.burnt, JSON.stringify(boiled));
  const dry = run('나물', 9000, 1);
  ok.ok(dry.sere > 0.5 && dry.brown > 0.1, JSON.stringify(dry));
});
const eat = (like, n = 1) => ({ act: { do: 'gulp', what: { hand: 0, like }, n } }),
  grip = (p, like, n = 1) => ({ act: { do: 'join', how: 'grip', what: { p, like }, n } });
test('먹으면 속에 든 만큼 배가 찬다. 이름만 다른 둘은 똑같고, 날것보다 익은 것이 더 차고, 썩은 것과 해로운 것은 앓게 한다', () => {
  const L = (land, kind, s) => yard(land, { first: [{ kind, n: 1, at: { p: [0.4, 0, 0] }, s }], people: [one(1, [0, 0, 0], { body: { hunger: 80, thirst: 60 } })] }),
    P = (n) => ({ plans: { 1: [[grip([0.4, 0, 0], n), eat(n), { act: { do: 'rest' }, for: 99999 }]] } }),
    run = (land, kind, s) => end(L(land, kind, s), 14400, P(kind)).own.bodies.read.all()[0];
  for (const kind of ['마', '물앵두']) same(L('river', kind), kind, 14400, P);
  const raw = run('river', '마'),
    done = run('river', '마', { set: 1 }),
    foul = run('river', '마', { set: 1, rot: 0.8 }),
    bad = run('river', '물앵두');
  ok.ok(raw.g.hunger - done.g.hunger > 8, `${raw.g.hunger} ${done.g.hunger}`);
  ok.ok(foul.sick > 15 && foul.g.hunger > done.g.hunger + 10 && done.sick < 1.5, `${foul.sick} ${done.sick}`);
  ok.ok(bad.sick > 30, String(bad.sick));
});
// 뱃속에 바로 넣고 가만히 있는 사람. 몸의 참값(모자란 기운)과 느낌을 함께 본다
const belly = (kind, n, s = {}, first = [], drops = 0) => {
  const w = live(yard('brook', { first, people: [one(1, [0, 0, 0], { body: { hunger: 50, thirst: 40 } })] }), { plans: { 1: [[{ act: { do: 'rest' }, for: 28800 }, { act: { do: 'part', how: 'drop', what: { gut: 1 } } }, ...Array(drops).fill([{ act: { do: 'rest' }, for: 14400 }, { act: { do: 'part', how: 'drop', what: { gut: 1 } } }]).flat(), { act: { do: 'rest' }, for: 9e5 }]] } }),
    k = w.k(1);
  if (n) w.bench.sub.submit([['things.gain', { kind, n, s }, { gut: k }, '넣음']], 0);
  return { w, k, g: () => w.own.bodies.read.of(k).g, /* 어림하기 앞의 느낌 */ feels: () => w.bench.from.feels.of(k), in: () => w.T.gut(k).reduce((m, o) => m + w.T.kg(o.k), 0) };
};
test('삼킨 것은 무엇이든 지나간다. 삭는 것은 기운이 되고, 안 삭는 것은 그대로 나온다', () => {
  for (const [kind, n] of [['흙', 1.5], ['재', 0.3], ['나뭇가지', 0.2], ['마', 2]]) {
    /* 큰창자를 지나는 데 하루쯤 걸리므로 마른 채로 버티는 마흔 시간 동안 네 시간마다 놓는다 */ const b = belly(kind, n, {}, [], 12),
      was = b.w.kg(),
      mine = (o) => o.kind === kind,
      inside = () => b.w.T.gut(b.k).filter(mine).reduce((m, o) => m + b.w.T.dry(o.k), 0),
      kg = inside(),
      left = [];
    for (let i = 0; i < 5; i++) {
      b.w.run(28800 + 20);
      left.push(inside());
    }
    near(b.w.kg(), was);
    const out = b.w.T.all().filter((o) => o.at.p && mine(o)).reduce((m, o) => m + b.w.T.dry(o.k), 0),
      say = `${kind} ${kg} → 나온 것 ${out}, 남은 것 ${left}`;
    /* 삭는 것은 제 모습으로 나오지 않는다. 안 삭는 것은 나온 것과 아직 지나는 것을 더하면 삼킨 만큼이고, 갈수록 덜 남는다 */ if (kind === '마') ok.ok(out === 0 && left.at(-1) < 1e-3, say);
    else ok.ok(Math.abs(out + left.at(-1) - kg) < 1e-6 && out > 0.7 * kg && left.every((v, i) => !i || v <= left[i - 1] + 1e-9), say);
  }
});
test('배가 부른 것은 찬 만큼 바로, 기운은 내려가며 온다. 흙과 물로도 잠깐 배가 덜 고프고, 기운 든 것은 오래 든든하다', () => {
  const run = (kind, n, s) => {
    const b = belly(kind, n, s),
      now = b.feels().hunger,
      lack = b.g().hunger;
    b.w.run(3 * 3600);
    return { now, lack, later: b.feels().hunger, real: b.g().hunger };
  };
  const [none, soil, water, yam] = [run('흙', 0), run('흙', 1.5), run('개울물', 0.8), run('마', 2, { set: 1, dead: 1 })],
    say = JSON.stringify({ none, soil, water, yam });
  /* 삼킨 바로 뒤: 참값은 그대로인데 느낌은 무엇으로 찼든 줄었다 */ for (const x of [soil, water, yam]) ok.ok(x.lack === none.lack && x.now < 0.75 * none.now, say);
  /* 세 시간 뒤: 흙과 물은 도로 고프고, 기운은 하나도 안 왔다. 찬 것을 삼켰으면 데우느라 떤 만큼은 더 태웠다(물 0.8kg을 22도 데우면 18kcal, 0.7점) */ for (const x of [soil, water]) ok.ok(x.later > 0.9 * none.later && x.real > none.real - 0.01 && x.real < none.real + 1, say);
  ok.ok(yam.now < 0.8 * water.now && yam.later < 0.7 * none.later && yam.real < none.real - 10, say);
});
// 자료에 없던 것 셋: 도토리(낟알), 칡(뿌리), 모시풀(풀). 재질은 있는 것이고 속만 새로 지었다
const NEW = {
  도토리: [{ mat: '낟알', flows: 1, fill: 0.7, vol: 1 / (980 * 0.7) }, { of: { 물: 0.4, 전분: 0.4, 당: 0.02, 단백질: 0.04, 기름: 0.03, 섬유: 0.08, 광물: 0.03 }, grain: 0.012, guard: 0.9, leak: 0.1 }],
  칡: [{ mat: '날것', parts: [{ rod: [[0, 0.05, -0.2], [0, 0.05, 0.2]], r: 0.05 }], fill: 0.6 }, { of: { 물: 0.68, 전분: 0.2, 당: 0.02, 단백질: 0.02, 섬유: 0.07, 광물: 0.01 }, guard: 0.9, leak: 0.003 }],
  모시풀: [{ mat: '생풀', parts: [{ block: [0, 0.05, 0], h: [0.1, 0.05, 0.4] }], fill: 0.1 }, { of: { 물: 0.8, 셀룰로스: 0.13, 섬유: 0.03, 단백질: 0.02, 광물: 0.02 }, grain: 0.002 }],
};
test('자료에 없던 것도 제 속만으로 익고 썩고 먹힌다', () => {
  for (const kind of ['도토리', '칡', '모시풀']) {
    const w = end(yard('brook', { kinds: NEW, bare: 1, ...CALM, first: stove([{ kind, n: 2, at: { in: 1 } }, { kind: '개울물', n: 5, at: { in: 1 } }], 2) }), 5400, { lit: 1 }),
      o = w.all(kind)[0];
    if (kind !== '모시풀') ok.ok(o.s.set > 0.95, kind + JSON.stringify(o.s));
    /* 배에 들어가 익은 만큼 힘이 된다. 실만 든 풀은 힘이 안 된다 */ const e = w.T.meal(o).kcal / w.T.formOf(kind).kg;
    ok.ok(kind === '모시풀' ? e < 200 : e > 800, `${kind} ${e}`);
    ok.ok((end(yard('brook', { kinds: NEW, ...PUT.비(kind) }), 4 * DAY).all(kind)[0].s.rot ?? 0) > 1e-6, kind);
  }
});
test('성분도 이름이 아니다: 성분과 재질의 이름을 모두 뜻 없는 글자로 바꿔도 하루가 글자까지 같다', () => {
  const L = yard('brook', { bare: 1, first: stove([{ kind: '마', n: 3, at: { in: 1 } }, { kind: '나물', at: { p: [2, 0, 0] } }, { kind: '옷', at: { p: [3, 0, 0] }, s: { wet: 1 } }]), people: [one(1, [0, 0, 3])] }),
    /* 늘어놓는 차례는 그대로 두고 이름만 바꾼다. 차례가 바뀌면 더하는 끝자리가 달라진다 */ names = (o, p) => ((A) => Object.fromEntries(Object.keys(o).map((n) => [n, p + String(A.indexOf(n)).padStart(3, '0') + p])))(Object.keys(o).sort()),
    S = names(L.truth.stuff, 's'),
    M = names(L.truth.mats, 'q'),
    /* mat 이라 적힌 칸의 말과, 재질과 성분의 표의 열쇠를 바꾼다 */ go = (v, k) => (Array.isArray(v) ? v.map((x) => go(x, k === 'leaky' ? 'mat' : '')) : typeof v === 'string' ? (k === 'mat' ? M[v] : k === 'lives' ? (S[v] ?? v) : v) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([n, x]) => [k === 'mats' ? M[n] : k === 'stuff' || k === 'of' || k === 'harms' ? (S[n] ?? n) : n, go(x, k === 'lives' && typeof x === 'string' ? 'lives' : n)])) : v),
    Q = { known: go(L.known, ''), truth: { ...go(L.truth, ''), turns: [] } },
    a = JSON.stringify(end({ known: L.known, truth: { ...L.truth, turns: [] } }, DAY / 2, { lit: 1 }).save().own),
    b = JSON.stringify(end(Q, DAY / 2, { lit: 1 }).save().own);
  const T = Object.fromEntries(Object.entries(S).map(([a, b]) => [b, a]));
  ok.equal(b.replace(/"(s\d{3}s)":/g, (_, n) => `"${T[n]}":`).replace(/"mat":"(q\d+q)"/g, (_, n) => `"mat":"${Object.keys(M).find((x) => M[x] === n)}"`), a);
});
// 한 성분에만 쓰이는 칸은 그 칸이 곧 이름이다. 까닭을 적은 것만 둔다
const LONE = { boils: '이 세계의 온도에서 김이 되는 성분은 물뿐이다. 술이나 기름을 끓이는 날에 는다', visc: '흐르는 성분도 물뿐이다. 녹은 밀랍과 기름이 흘러내리는 날에 는다' };
test('한 성분에만 쓰이는 칸이 없다. 둘을 반씩 섞은 새 성분은 두 끝 사이에 있다', () => {
  const N = {};
  for (const s in STUFF) for (const c in STUFF[s]) if (STUFF[s][c]) N[c] = (N[c] ?? 0) + 1;
  ok.deepEqual(Object.keys(N).filter((c) => N[c] < 2 && !LONE[c]), []);
  const half = (a, b) => Object.fromEntries([...new Set([...Object.keys(STUFF[a]), ...Object.keys(STUFF[b])])].map((c) => ((x, y) => [c, Array.isArray(x ?? y) ? (x && y ? x.map((v, i) => (v + y[i]) / 2) : (x ?? y)) : ((x ?? 0) + (y ?? 0)) / 2])(STUFF[a][c], STUFF[b][c])));
  for (const [a, b] of [['전분', '단백질'], ['당', '섬유'], ['기름', '섬유']]) {
    const T = { ...STUFF, 새것: half(a, b) },
      M = [a, '새것', b].map((n) => mix({ 물: 0.6, [n]: 0.4 }, T));
    for (const f of [(m) => meal(m, {}).kcal, (m) => meal(m, { set: 1 }).kcal, (m) => m.food, (m) => free(m, 0.3), (m) => m.heat, (m) => manure(m, { rot: 1 })]) {
      const [x, v, y] = M.map(f);
      ok.ok(v >= Math.min(x, y) - 1e-9 && v <= Math.max(x, y) + 1e-9, `${a} ${b} ${x} ${v} ${y} ${f}`);
    }
  }
});
// 겪은 만큼을 0에서 1까지 잘게 바꿔 본다. 한 칸 사이에 전체의 이만큼 넘게 튀면 역치가 숨은 것이다
test('겪은 만큼이 조금 바뀌면 결과도 조금 바뀐다: 튀는 데가 없다', () => {
  const N = 50,
    smooth = (what, f, most = 0.15) => {
      const V = Array.from({ length: N + 1 }, (_, i) => f(i / N)),
        all = Math.max(...V) - Math.min(...V);
      if (all < 1e-9) return;
      const top = Math.max(...V.slice(1).map((v, i) => Math.abs(v - V[i])));
      ok.ok(top <= most * all + 1e-9, `${what}: 한 칸에 ${(top / all).toFixed(2)}`);
    };
  for (const kind of ['마', '밀', '물고기', '갈대']) {
    const { truth } = load(kind === '밀' ? 'sky' : 'river'),
      m = mix(truth.kinds[kind].of ?? truth.mats.마른풀.of, truth.stuff);
    for (const s of ['set', 'rot', 'burnt', 'spent']) for (const g of ['kcal', 'taint', 'left']) smooth(`${kind} ${s} ${g}`, (v) => meal(m, { [s]: v }, 0.001)[g]);
    smooth(`${kind} 물 → 썩기`, (v) => damp(free(m, v)));
    if (m.sets.reduce((s, q) => s + q[3], 0) > 0.05) smooth(`${kind} 물 → 굳기`, (v) => able(m, 0.3 * v));
    for (const s of ['sere', 'rot', 'burnt']) for (const i of [0, 1, 2]) smooth(`${kind} ${s} 빛깔`, (v) => tint([0.8, 0.7, 0.4], { [s]: v })[i]);
  }
  smooth('따뜻함', (v) => warm(-20 + 90 * v), 0.2);
  /* 세계에서도: 한 시간 썩는 만큼 */ const hour = (s, v) => (end(yard('river', { first: [{ kind: '자루', at: { p: [0, 0, 0] } }, { kind: '마', n: 1, s: v ? { [s]: v } : {}, at: { in: 0 } }] }), 7200).all('마')[0].s.rot ?? 0) - (s === 'rot' ? v : 0),
    G = Array.from({ length: 21 }, (_, i) => i / 20);
  for (const s of ['wet', 'sere', 'dead', 'set', 'burnt']) {
    const V = G.map((v) => hour(s, v)),
      all = Math.max(...V) - Math.min(...V);
    if (all > 1e-9) ok.ok(Math.max(...V.slice(1).map((v, i) => Math.abs(v - V[i]))) < 0.35 * all, `${s} ${V.map((v) => v.toFixed(5))}`);
  }
});
// 물건의 이름마다 적은 칸의 수. 줄이는 것은 되지만 늘릴 수 없다. 줄였으면 이 수도 함께 내린다
const MOST = { turns: 11, use: 82, see: 73, worth: 113, rots: 0, chars: 0, eat: 0, alive: 33, tear: 30, stiff: 30, dull: 3, mill: 0, tie: 0, air: 18, cracks: 8, hearth: 9, pit: 9, takes: 0 };
test('이름마다 적은 법칙과 표시의 수가 늘지 않는다', () => {
  const N = Object.fromEntries(Object.keys(MOST).map((n) => [n, 0]));
  for (const l of LAND_NAMES) {
    const [K, T] = ['known', 'truth'].map((f) => JSON.parse(fs.readFileSync(new URL(`../0-land/${l}/${f}.json`, import.meta.url))));
    N.turns += T.turns?.length ?? 0;
    for (const o of [...Object.values(K.kinds), ...Object.values(T.kinds)]) for (const n in N) if (n !== 'turns' && o[n] !== undefined) N[n]++;
  }
  for (const n in MOST) ok.ok(N[n] <= MOST[n], `${n} ${MOST[n]} → ${N[n]}`);
  for (const n of ['ways', 'mice']) for (const l of LAND_NAMES) ok.equal(load(l).truth[n], undefined, `${l} ${n}`);
});
// 아직 이름을 읽는 일들. 받은 일을 바로 건네고 이름만 바꾼 것이 같은지 본다
const works = (land, first, kind, work, how = {}) => () => same(yard(land, { first }), kind, 60, how, (w, n) => w.bench.sub.submit([['things.turn', w.all(n)[0].k, { work }]], 0, '대역'));
const LAST = { skip: '3단계: 쪼개기 · 꼬기 · 거두기 · 씻기 · 벼리기가 아직 이름을 읽는다' },
  GROW = { skip: '4단계: 자라기가 아직 볕과 추위를 안 읽고 땅마다 다른 수를 읽는다' };
test('빻은 것과 이긴 것도 이름만 다르면 같다', () => {
  works('sky', [{ kind: '밀', n: 1, at: { p: [0, 0, 0] } }], '밀', { crush: 5e4 })();
  works('hill', [{ kind: '대야', at: { p: [0, 0, 0] } }, { kind: '메밀', n: 2.4, at: { in: 0 }, s: { fine: 126700 } }, { kind: '샘물', n: 1, at: { in: 0 } }], '메밀', { knead: 5e4 })();
});
test('자료에 없던 낟알도 빻아 이겨 구우면 익은 덩이가 된다. 빻지 않으면 덩이가 안 되고, 두꺼우면 겉이 타도록 속이 선다', () => {
  const make = (crush) => {
      const w = live(yard('hill', { kinds: { 도토리: NEW.도토리 }, first: [{ kind: '대야', at: { p: [0, 0, 0] } }, { kind: '도토리', n: 0.6, at: { in: 0 } }] }), { plans: {} }),
        of = () => w.all('도토리')[0],
        give = (work) => (w.bench.sub.submit([['things.turn', of().k, { work }]], 0, '대역'), w.run(1));
      /* 갓 딴 것은 물이 많아 안 부서진다. 말려서 빻는다 */ w.own.things.do.turn(of().k, { sere: 0.8 });
      if (crush) give({ crush });
      w.bench.sub.submit([['things.gain', { kind: '샘물', n: 0.2 }, of().at, '하늘이 내림']], 0);
      give({ knead: 3e4 });
      return of();
    },
    o = make(9e4);
  ok.ok(o.shape && !make(0).shape, JSON.stringify(o));
  /* 숯불 위에 얹는다. 겉이 100도일 때 가운데가 62도를 넘는 데 2.4cm는 16분, 4.8cm는 62분이다(반죽의 열이 번지는 빠르기 5.9e-8㎡/s). 그 사이에 본다 */ const bake = (h) => {
      const V = o.shape[0].h.reduce((a, b) => a * b),
        r = Math.sqrt(V / h),
        w = live(yard('brook', { bare: 1, kinds: { 도토리: NEW.도토리 }, first: [{ kind: '나뭇가지', n: 4, s: { burnt: 0.895 }, at: { p: [0, 0, 0] } }, { kind: '도토리', n: 1, at: { p: [0, 0.039, 0] }, s: o.s, of: o.of, shape: [{ block: [0, h, 0], h: [r, h, r], fill: 1 }] }] }), { plans: {}, lit: 1 });
      w.own.fire.do.light({ k: w.all('나뭇가지')[0].k, t: w.own.time.read.now(), ember: 1, W: 0 });
      w.run(1500);
      return w.all('도토리')[0].s;
    },
    [flat, thick] = [bake(0.012), bake(0.024)];
  ok.ok(flat.set > 0.6 && thick.set < flat.set - 0.2 && thick.brown > 1, JSON.stringify([flat, thick]));
});
test('쪼갠 것 · 꼰 것 · 벤 것 · 빤 것 · 벼린 것도 이름만 다르면 같다', LAST, () => {
  works('sky', [{ kind: '통나무', at: { p: [0, 0, 0] } }], '통나무', { split: 5e5 })();
  works('brook', [{ kind: '억새', at: { p: [0, 0, 0] } }], '억새', { rub: 1e6 })();
  works('brook', [{ kind: '대야', at: { p: [0, 0, 0] } }, { kind: '옷', at: { in: 0 }, marks: { soil: 1 } }, { kind: '개울물', n: 1, at: { in: 0 } }, { kind: '재', n: 0.1, at: { in: 0 } }], '옷', { rub: 1e5 })();
});
test('젖은 재료와 마른 재료에서 나온 것의 마른 무게가 같다', LAST, () => {});
test('두 풀의 성질을 맞바꾸면 자란 만큼도 맞바뀌고, 볕 · 물 · 추위 · 거름은 모든 풀에 든다', GROW, () => {});
