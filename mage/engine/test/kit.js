// 시험이 함께 쓰는 작은 세계: 평평한 16m 땅과 물건 몇 가지, 정해 둔 차례만 내는 대역 마음
import { build } from '../3-run/build.js';
const block = (c, h, x = {}) => [{ block: c, h, ...x }];
export const kinds = {
  벽: { mat: '나무', parts: block([0, 1.2, 0], [2, 1.2, 0.08]) },
  상: { mat: '나무', parts: block([0, 0.35, 0], [0.5, 0.35, 0.3], { fill: 0.1 }) },
  널: { mat: '나무', parts: block([0, 0.03, 0], [1.5, 0.03, 0.2]) },
  침대: { mat: '나무', use: ['눕는다'], parts: block([0, 0.2, 0], [0.45, 0.2, 1], { fill: 0.2 }) },
  받침: { mat: '나무', parts: block([0, 0.2, 0], [0.2, 0.2, 0.2], { fill: 0.1 }) },
  빵: { mat: '날것', parts: block([0, 0.04, 0], [0.08, 0.04, 0.08]) },
  콩: { mat: '날것', parts: block([0, 0.01, 0], [0.01, 0.01, 0.01]) },
  잔: { mat: '나무', holds: 0.5, opens: 1, parts: block([0, 0.05, 0], [0.04, 0.05, 0.04], { fill: 0.3 }) },
  통: { mat: '나무', holds: 10, opens: 1, parts: block([0, 0.15, 0], [0.12, 0.15, 0.12], { fill: 0.15 }) },
  함: { mat: '나무', holds: 60, parts: block([0, 0.2, 0], [0.3, 0.2, 0.2], { fill: 0.2 }) },
  물: { mat: '물', flows: 1 },
  사람: { mat: '살', parts: [{ rod: [[0, 0, 0], [0, 1.7, 0]], r: 0.17, fill: 0.4 }] },
};
export const mats = { 나무: { dens: 560, sip: 0.35, hard: 3e7, limp: 0.6, hold: 34e6, stiff: 9e9, takes: { deep: 0.006, th: [0, 0.0025], wd: [0.08], lean: [0.85, 1] } }, 날것: { dens: 600, hard: 2e5 }, 물: { dens: 1000, hard: 200 }, 살: { dens: 1000, sip: 0.05, hard: 3e5 }, 흙: { dens: 1600, hard: 1.4e6, limp: 0.2, earth: 1, hold: 6e5, sip: 0.25, takes: { deep: 0.05, th: [0, 0.01], pan: 0.02, lean: [0.4, 1] } } };
export const land = (first = [], ground = {}, more = {}) => {
  const N = 32,
    C = 0.5,
    n = N * N,
    P = 80;
  return {
    known: { kinds: { ...kinds, ...more.kinds }, body: '사람', uses: { lie: '눕는다', sit: '앉는다' }, first, joins: more.joins ?? [], places: [], plants: [], faces: [], ways: [], ground: { N, C, y: Array(n).fill(0), water: Array(n).fill(0), wet: Array(n).fill(null), soil: Array(n).fill('흙'), path: { N: P, C: 0.2, way: Array(P * P).fill(10), wall: Array(P * P).fill(0) }, ...ground } },
    truth: { start: 36000, unit: { kcal: 25, sip: 34 }, why: { body: '몸이 씀', off: '땅 끝으로 떨어짐' }, skills: { tie: '묶기', dig: '파기', cut: '썰기' }, bare: { w: 0.5, th: 0.02, wd: 0.08, pan: 0.012, mat: '살' }, ground: { mat: '흙', grip: 6200, digs: 300000, damp: 0.4, soils: {} }, mats: { ...mats, ...more.mats }, kinds: { 빵: { eat: { kcal: 800, L: 0.1 } }, 콩: { eat: { kcal: 5 } }, 물: { eat: { L: 1 } }, ...more.truth }, first: [], joins: [], people: [], common: { eaten: ['빵', '콩', '물'] } },
  };
};
export const man = (key, p, x = {}) => ({ key, face: key, sex: 'm', age: 30, tall: 1.7, kg: 63, strong: 12, body: { hunger: 40, thirst: 40, tired: 20, sleepy: 8, gut: 0 }, at: { p, dir: x.dir ?? [0, 1], ...(x.at ?? {}) }, ...x });
// plans { 열쇠: [차례, …] }. 앞 차례가 끝나면 다음 차례를 낸다. log 에 받은 것이 쌓인다
export const world = (people, first, plans, { ground, more, think, saved, look = 0, salt } = {}) => {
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
    w = build(land(first, ground, more), { strict: true, people, minds, ...(saved ? { saved } : {}), ...(salt ? { salt } : {}) }),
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
          return [Math.round(o.n * 1000) / 1000, a.hand ? { hand: a.hand.map(who).sort() } : a.gut ? { gut: who(a.gut) } : a.in ? { in: who(a.in) } : { p: T.at(o.k, own.time.read.now()).p.map((v) => Math.round(v * 100) / 100), ...(a.on ? { on: who(a.on) } : {}) }];
        }),
    did: (key) => (log[key] ?? []).flatMap((v) => v.did ?? []),
    at: (key) => T.at(k(key), own.time.read.now()).p,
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
