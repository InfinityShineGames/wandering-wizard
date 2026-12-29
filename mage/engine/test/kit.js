// 시험이 함께 쓰는 작은 세계: 평평한 16m 땅과 물건 몇 가지, 정해 둔 차례만 내는 대역 마음
import './line.js';
import { build } from '../3-run/build.js';
import { make as mindOf } from '../2-mind/mind.js';
import { make as firstOf } from '../3-run/first.js';
import matter from '../0-land/matter.json' with { type: 'json' };
const block = (c, h, x = {}) => [{ block: c, h, ...x }];
// 바닥과 네 벽(뚜껑). 담기는 것은 이 모양에서만 나온다. w · h · d 겉의 반 크기, th 널의 두께
export const tub = ([w, h, d], th, lid) => [
  { block: [0, th / 2, 0], h: [w, th / 2, d] },
  ...[1, -1].flatMap((s) => [
    { block: [s * (w - th / 2), h, 0], h: [th / 2, h, d] },
    { block: [0, h, s * (d - th / 2)], h: [w - th, h, th / 2] },
  ]),
  ...(lid ? [{ block: [0, 2 * h + th / 2, 0], h: [w, th / 2, d] }] : []),
];
export const kinds = {
  벽: { mat: '나무', parts: block([0, 1.2, 0], [2, 1.2, 0.08]) },
  상: { mat: '나무', parts: block([0, 0.35, 0], [0.5, 0.35, 0.3], { fill: 0.1 }) },
  널: { mat: '나무', parts: block([0, 0.03, 0], [1.5, 0.03, 0.2]) },
  침대: { mat: '나무', use: ['눕는다'], parts: block([0, 0.2, 0], [0.45, 0.2, 1], { fill: 0.2 }) },
  받침: { mat: '나무', parts: block([0, 0.2, 0], [0.2, 0.2, 0.2], { fill: 0.1 }) },
  빵: { mat: '날것', worth: 1.5, parts: block([0, 0.04, 0], [0.08, 0.04, 0.08]) },
  콩: { mat: '날것', parts: block([0, 0.01, 0], [0.01, 0.01, 0.01]) },
  잔: { mat: '나무', worth: 1, holds: 0.5, opens: 1, parts: tub([0.04, 0.05, 0.04], 0.004) },
  통: { mat: '나무', holds: 10, opens: 1, parts: tub([0.1025, 0.15, 0.1025], 0.01) },
  함: { mat: '나무', holds: 60, parts: tub([0.3, 0.2, 0.2], 0.02, 1) },
  물: { mat: '물', flows: 1 },
  뒷거름: { mat: '거름', flows: 1 },
  오줌: { mat: '물', flows: 1 },
  저고리: { mat: '천', worth: 2, use: ['입는다'], parts: block([0, 0.02, 0], [0.2, 0.02, 0.15]) },
  자루: { mat: '천', parts: block([0, 0.2, 0], [0.2, 0.2, 0.2], { fill: 0.3 }) },
  기름: { mat: '기름', flows: 1 },
  사람: { mat: '살', parts: [{ rod: [[0, 0, 0], [0, 1.7, 0]], r: 0.17, fill: 0.4 }] },
};
export const mats = { 나무: { dens: 560, c: 1700, lead: 0.12, sip: 0.35, wick: 0.0033, hard: 3e7, limp: 0.6, hold: 34e6, stiff: 9e9, across: { hold: 4e6, stiff: 6e8 }, takes: { deep: 0.006, th: [0, 0.0025], wd: [0.08], lean: [0.85, 1] } }, 날것: { dens: 600, hard: 2e5 }, 물: { dens: 1000, hard: 200, of: { 물: 1 } }, 살: { tight: 1, dens: 1000, sip: 0.004, wick: 0.05, hard: 3e5, lead: 0.4, c: 3500, ...matter.mats.살 }, 기름: matter.mats.기름, 거름: { dens: 1000, hard: 1e4, c: 3500, lead: 0.4, sip: 0.25, wick: 0.04 }, 흙: { dens: 1600, hard: 1.4e6, limp: 0.2, earth: 1, hold: 6e5, stiff: 2e8, sip: 0.25, wick: 0.04, takes: { deep: 0.05, th: [0, 0.01], pan: 0.02, lean: [0.4, 1] } }, 천: { dens: 300, sip: 1, wick: 1, hard: 2e7, pile: { hard: 2e4, solid: 1500 }, soft: 1, ply: 0.0015, bends: 0.03, lead: 0.04, c: 1300 } };
// 속: 시험의 빵 하나는 800kcal에 물 0.1L, 콩 한 알은 5kcal. 껍질이 다 막아 마르지도 썩지도 않는다
const { stuff } = matter;
export const inner = (kg, kcal, L = 0) => ({ of: { 물: L / kg, 당: kcal / 4000 / kg, 셀룰로스: 1 - L / kg - kcal / 4000 / kg }, guard: 1, leak: 0 });
// 시험이 밖에서 불을 놓으면 그것은 붙을 만큼 뜨겁다. 찬 채로 타는 것은 없다
export const hot = (w) => {
  const { fire, things } = w.bench.own,
    light = fire.do.light;
  fire.do.light = (o) => {
    const T = things.read.of(o.k).s.heat;
    /* 엔진이 옮겨 붙인 것(from)은 엔진이 센 그대로 둔다 */ if (o.from === undefined && T < 300) things.do.turn(o.k, { heat: 600 - T });
    light(o);
  };
  return w;
};
export const land = (first = [], ground = {}, more = {}) => {
  const N = 32,
    C = 0.5,
    n = N * N,
    P = 80;
  return {
    known: { kinds: { ...kinds, ...more.kinds }, body: '사람', uses: { lie: '눕는다', sit: '앉는다', wear: '입는다' }, first, joins: more.joins ?? [], places: [], plants: [], faces: [], ways: [], ground: { N, C, y: Array(n).fill(0), water: Array(n).fill(0), wet: Array(n).fill(null), soil: Array(n).fill('흙'), /* 하늘에서 오고 쏟아져 고인 물 */ rain: '물', path: { N: P, C: 0.2, way: Array(P * P).fill(10), wall: Array(P * P).fill(0) }, ...ground }, ...more.known },
    truth: { start: 36000, why: { body: '몸이 씀', off: '땅 끝으로 떨어짐', rain: '하늘이 내림', come: '물이 실어 옴', gone: '물에 떠나감', deep: '스며듦', air: '마름', burn: '탐', soil: '흙이 됨', rot: '썩음', wear: '닳음' }, skills: { tie: '묶기', dig: '파기', cut: '썰기' }, bare: { w: 0.5, th: 0.02, wd: 0.08, pan: 0.012, mat: '살' }, mats: { ...mats, ...more.mats }, turns: [], dung: more.dung ?? '뒷거름', urine: '오줌', grease: '기름', stuff, kinds: { 뒷거름: { of: matter.kinds.뒷거름.of }, 오줌: matter.kinds.오줌, 빵: inner(1.2288, 800, 0.1), 콩: inner(0.0048, 5), ...more.truth }, first: [], joins: [], people: [], common: { eaten: ['빵', '콩', '물'] }, ...more.top, ground: { mat: '흙', grip: 6200, digs: 300000, damp: 0.4, soils: {}, ...more.top?.ground } },
  };
};
export const man = (key, p, { at, ...x } = {}) => ({ key, face: key, sex: 'm', age: 30, tall: 1.7, kg: 63, strong: 12, body: { hunger: 40, thirst: 40, tired: 20, sleepy: 8, gut: 0 }, at: { p, dir: x.dir ?? [0, 1], ...at }, ...x });
// plans { 열쇠: [차례, …] }. 앞 차례가 끝나면 다음 차례를 낸다. log 에 받은 것이 쌓인다
export const world = (people, first, plans, { ground, more, think, saved, look = 0, salt, seed } = {}) => {
  const log = {},
    minds = {
      born: (q) => ({ key: q.key, plans: plans[q.key] ?? [], n: 0 }),
      receive: (m, v) => {
        (log[m.key] ??= []).push(v);
        if (v.floor) return { look: 0, think: 0 };
        return { look, think: !v.self.act || (think?.(m, v) ?? false) ? 1 : 0 };
      },
      judge: (m) => {
        const a = m.plans[m.n++];
        return !a ? { acts: [{ act: { do: 'rest' }, for: 100000 }], why: '끝' } : Array.isArray(a) ? { acts: a, why: '대본' } : a;
      },
    },
    w = hot(build(land(first, ground, more), { strict: true, people, minds, ...(saved ? { saved } : {}), ...(salt ? { salt } : {}), ...(seed ? { seed } : {}) })),
    { own } = w.bench,
    T = own.things.read;
  const k = (key) => own.bodies.read.all().find((b) => b.key === key).k;
  return {
    ...w,
    own,
    T,
    log,
    k,
    // 그 종류의 물건마다 [수, 자리]. 사람의 번호는 열쇠로
    show: (kind) =>
      T.all()
        .filter((o) => o.kind === kind)
        .map((o) => {
          const who = (h) => own.bodies.read.of(h)?.key ?? T.of(h)?.kind,
            a = o.at;
          return [Math.round(o.n * 1000) / 1000, a.hand ? { hand: a.hand.map(who).sort() } : a.gut ? { gut: who(a.gut) } : a.in ? { in: who(a.in) } : a.worn ? { worn: who(a.worn) } : a.back ? { back: who(a.back) } : { p: T.at(o.k, own.time.read.now()).p.map((v) => Math.round(v * 100) / 100), ...(a.on ? { on: who(a.on) } : {}) }];
        }),
    did: (key) => (log[key] ?? []).flatMap((v) => v.did ?? []),
    at: (key) => T.at(k(key), own.time.read.now()).p,
    /* 몸이 지닌 기운(kcal): 당과 기름과 살 */ fuel: (key) => (({ now, lives }) => (({ A }, L) => A.fuel * L.kcal + A.store * L.rich + A.meat * L.lean)(now(k(key)), lives()))(w.bench.from.flesh),
    save: () => JSON.parse(JSON.stringify(w.save())),
  };
};
// 자주 쓰는 몸짓
export const go = (...path) => ({ act: { do: 'go', path, pace: 0.3 } }),
  grip = (p, like, n = 1, x = {}) => ({ act: { do: 'join', how: 'grip', what: { p, like }, n }, ...x }),
  lay = (i, to, n) => ({ act: { do: 'join', how: 'lay', what: { hand: i }, to, ...(n ? { n } : {}) } }),
  gulp = (what, n = 1) => ({ act: { do: 'gulp', what, n } }),
  pose = (p, at, dir) => ({ act: { do: 'pose', pose: p, ...(at ? { at } : {}), ...(dir ? { dir } : {}) } }),
  drop = (i = 0) => ({ act: { do: 'part', how: 'drop', what: { hand: i } } }),
  // 힘. on 가리킴, dir 쪽, with 쥔 것의 몇째나 null
  force = (on, dir, size, sec, x = {}) => ({ act: { do: 'force', with: x.with === undefined ? null : { hand: x.with }, on, dir, size }, ...(sec ? { for: sec } : {}), ...(x.let ? { let: 1 } : {}), ...(x.till ? { till: x.till } : {}) }),
  // 감기 · 붙이기 · 떼기. wind 의 p 는 묶을 점
  wind = (i, p, x = {}, y = {}) => ({ act: { do: 'join', how: 'wind', what: { hand: i }, to: { p }, ...x }, ...y }),
  stick = (i, p, x = {}) => ({ act: { do: 'join', how: 'stick', what: { hand: i }, to: { p }, ...x } }),
  peel = (what, x = {}) => ({ act: { do: 'part', how: 'peel', what, ...x } }),
  rest = (sec) => ({ act: { do: 'rest' }, for: sec });
export const give = (i, face, p, n, sec = 20) => ({ act: { do: 'join', how: 'lay', what: { hand: i }, to: { hand: { p, face } }, ...(n ? { n } : {}) }, for: sec }),
  wear = (i = 0) => ({ act: { do: 'join', how: 'lay', what: { hand: i }, to: { worn: 1 } } }),
  carry = (what) => ({ act: { do: 'join', how: 'lay', what, to: { back: 1 } } }),
  touch = (face, p) => ({ act: { do: 'join', how: 'lay', what: { self: 1 }, to: { hand: { p, face } } } }),
  tug = (i = 0, size = 1) => ({ act: { do: 'force', with: null, on: { hand: i }, dir: [0, 0, -1], size } });
// 진짜 마음을 가진 사람들의 작은 마을. L [{ name, age, home, kids, mate, at, nature, body, likes, since, … }] 의 몇째가 얼굴이다
// homes [[x, z], …] 집마다 반지름 2.6m의 자리. first 의 것 가운데 home 이 적힌 것이 그 집의 것이다. said 에 한 말이, log 에 받은 것이 쌓인다
export const town = (L, first = [], { homes = [], ground, more, saved, order, start, watch, salt, force } = {}) => {
  const F = [...first].sort((a, b) => (a.home ?? 99) - (b.home ?? 99)),
    l = land(F.map(({ home, ...o }) => o), ground, more);
  l.known.faces = L.map((q, i) => ({ name: q.name ?? '가' + i, home: q.home ?? null, sex: q.sex ?? 'm', age: q.age ?? 30, ...(q.kids ? { kids: q.kids } : {}), ...(q.mate !== undefined ? { mate: q.mate } : {}) }));
  l.known.places = homes.map(([x, z], h) => {
    const I = F.map((o, i) => (o.home === h ? i : -1)).filter((i) => i >= 0);
    return { home: h, p: [x, 0, z], r: 2.6, first: [I[0] ?? 0, I.at(-1) ?? -1] };
  });
  if (start) l.truth.start = start;
  l.truth.people = L.map((q, i) => ({ ...man(q.key ?? 1000 + i * 77, q.at?.length ? q.at : [0, 0, i], { ...(q.at?.length ? {} : { at: q.at }) }), since: 30, ...q, face: i, nature: { 부지런: 0.5, 정직: 0.8, 인정: 0.5, 믿음: 0.3, 말수: 0.5, 성미: 0.4, 겁: 0.4, ...q.nature }, body: { hunger: 20, thirst: 10, tired: 10, sleepy: 5, gut: 0, ...q.body }, heart: { lonely: 20, bored: 10, faith: 0, ...q.heart }, at: q.at?.length ? { p: q.at, dir: q.dir ?? [0, 1] } : (q.at ?? { p: [0, 0, i], dir: [0, 1] }) }));
  const M = mindOf(l.known),
    B = firstOf({ ...l, mind: M }),
    said = [],
    log = {},
    acts = {},
    run = {},
    minds = {
      born: B,
      receive: (m, v) => {
        (log[m.me] ??= []).push(v);
        watch?.(m, v);
        return M.receive(m, v);
      },
      judge: (m) => {
        /* force { 얼굴: [차례, …] } 시험이 정해 둔 몸짓. 다 하고 나면 제 마음대로 한다. 그동안에도 보고 듣고 기억한다 */ const Q = force?.[m.me];
        if (run[m.me] && m.self.act) return { keep: 1, why: '대본' };
        run[m.me] = !!Q?.length;
        if (run[m.me]) return ((q) => (Array.isArray(q) ? { acts: q, why: '대본' } : { ...q, why: '대본' }))(Q.shift());
        const r = M.judge(m);
        if (r.say) said.push({ t: m.t, by: m.me, to: r.say.to?.face ?? r.say.to, c: r.say.c });
        if (!r.keep) (acts[m.me] ??= []).push({ t: m.t, why: r.why, acts: r.acts });
        return r;
      },
    },
    P = order ? order.map((i) => l.truth.people[i]) : l.truth.people,
    w = hot(build(l, { strict: true, people: P, minds, ...(salt ? { salt } : {}), ...(saved ? { saved } : {}) })),
    T = w.bench.own.things.read,
    k = (f) => w.bench.own.bodies.read.all().find((b) => b.face === f).k;
  return {
    ...w,
    own: w.bench.own,
    T,
    said,
    log,
    acts,
    k,
    land: l,
    mind: (f) => w.bench.minds.get(k(f)).save(),
    // 그 사람의 손에 든 것
    hands: (f) => T.held(k(f)).map((o) => [o.kind, o.n]),
    at: (f) => T.at(k(f), w.bench.own.time.read.now()).p,
    save: () => JSON.parse(JSON.stringify(w.save())),
  };
};
