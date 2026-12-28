// 만들기와 자람의 시험이 쓰는 작은 마당: 평평한 16m 땅에 진짜 땅 자료의 물건과 변하는 법. 마음은 대본이거나 진짜다
import { load } from '../0-land/load.js';
import { build } from '../3-run/build.js';
import { make as mindOf } from '../2-mind/mind.js';
import { make as firstOf } from '../3-run/first.js';
import { spin, NOTURN } from '../0-kernel/shape.js';
const N = 32,
  C = 0.5,
  P = 80,
  flat = (v) => Array(N * N).fill(v);
// 화덕마다 간밤의 숯을 재에 묻어 둔다. 그 땅의 자료에 적힌 불씨 그대로다
const banked = ({ known, truth }, first, bare) => {
  const e = truth.embers[0].of;
  return first.flatMap((o) => {
    const K = known.kinds[o.kind].pit;
    if (!K || !o.at.p) return [];
    const s = spin(o.at.q ?? NOTURN, K.p),
      p = o.at.p.map((v, i) => v + s[i]);
    return [{ kind: known.first[e].kind, shape: known.first[e].shape, at: { p }, s: truth.first[e].s, coal: 1 }, ...(bare ? [] : [{ kind: truth.ash, n: 0.6, at: { p } }])];
  });
};
// 바뀌지 않는 하늘. 맑음 · 비(시간당 mm) · 바람(여느 바람 부는 날의 몇 곱)
const still = (is, mm = 5, gale = 1, air) => ({ start: is, rain: { start: 0, stop: 0, fogAfter: 0, mm: [{ of: 1, from: mm, to: mm }] }, fog: { from: 0, to: 0, start: 0, clears: 24, stop: 0 }, wind: { start: 0, stop: 0, strong: [{ of: 1, times: gale }] }, spell: { days: 8, times: [1] }, air });
// 자료에 없던 물건을 지어 넣는다. { 이름: [겉, 속] }
const more = (L, K = {}) => ({ known: { ...L.known, kinds: { ...L.known.kinds, ...Object.fromEntries(Object.entries(K).map(([n, v]) => [n, v[0]])) } }, truth: { ...L.truth, kinds: { ...L.truth.kinds, ...Object.fromEntries(Object.entries(K).map(([n, v]) => [n, v[1]])) } } });
// 땅 자료 하나를 빌려 물건과 사람만 새로 놓는다. o { first, plants, grow, fields, places, faces, people, water(칸 → 깊이 cm), dips(물 없는 웅덩이 cm), start, common(누구나 아는 것), sky(하늘. 없으면 맑음), mm, gale, air(기온 { day, night, rain }), bare(숯이 드러나 있다), kinds(지어 넣을 물건 { 이름: [겉, 속] }) }
export const yard = (name, o = {}) => {
  const { known, truth } = more(load(name), o.kinds),
    first = [...(o.first ?? []), ...banked({ known, truth }, o.first ?? [], o.bare)],
    water = flat(0),
    wet = flat(null),
    y = flat(0),
    kind = Object.keys(known.kinds).find((k) => known.kinds[k].use?.includes(known.uses.drink) && known.kinds[k].use?.includes(known.uses.wash));
  for (const [x, z, d] of o.dips ?? []) y[Math.floor((z + 8) / C) * N + Math.floor((x + 8) / C)] = -d;
  for (const [x, z, d] of o.water ?? []) {
    const c = Math.floor((z + 8) / C) * N + Math.floor((x + 8) / C);
    y[c] = -d;
    water[c] = d;
    wet[c] = kind;
  }
  return {
    known: { ...known, first: first.map(({ coal, of, ...q }) => q), joins: [], plants: o.plants ?? [], places: o.places ?? [], faces: o.faces ?? (o.people ?? []).map(() => ({ home: 0 })), ground: { ...known.ground, waters: [], N, C, y, water, wet, soil: flat('풀'), path: { N: P, C: 0.2, way: Array(P * P).fill(10), wall: Array(P * P).fill(0) } } },
    truth: { ...truth, sky: still(o.sky ?? '맑음', o.mm, o.gale, o.air ?? truth.sky.air), /* 물길과 두레박은 그 땅의 것이라 두고, 흙의 성질은 그대로 쓴다 */ ground: { ...Object.fromEntries(['mat', 'soils', 'damp', 'digs', 'grip', 'hand'].map((n) => [n, truth.ground[n]])), draws: [] }, common: { ...truth.common, ...o.common }, start: o.start ?? 32400, first: first.map((q) => ({ ...(q.s ? { s: q.s } : {}), ...(q.of ? { of: q.of } : {}) })), embers: first.flatMap((q, i) => (q.coal ? [{ of: i }] : [])), joins: [], people: o.people ?? [], plants: (o.plants ?? []).map((q) => q.t ?? {}), grow: o.grow ?? [], fields: o.fields ?? [], beasts: [], rots: { ...truth.rots } },
  };
};
export const one = (key, p, x = {}) => ({ key, face: x.face ?? key - 1, sex: 'm', age: 30, tall: 1.7, kg: 63, strong: 12, nature: { 부지런: 0.7, 겁: 0.4, 성미: 0.4 }, skill: {}, since: 30, roams: [], ...x, body: { hunger: 20, thirst: 5, tired: 10, sleepy: 5, gut: 0, dirt: 10, ...x.body }, at: { p, dir: x.dir ?? [0, 1], ...(x.at ?? {}) } });
// plans { 열쇠: [차례, …] } 면 대본, 없으면 진짜 마음. saved 로 잇는다
// acts { 열쇠: [차례, …] } 는 몸만 대본이고 기억은 진짜다
export const live = (L, { plans, saved, salt, lit = 0, seed = 1, acts = {} } = {}) => {
  const log = {},
    mind = mindOf(L.known),
    born = plans ? null : firstOf({ ...L, mind });
  const minds = plans
    ? {
        born: (q) => ({ key: q.key, plans: plans[q.key] ?? [], n: 0 }),
        receive: (m, v) => ((log[m.key] ??= []).push(v), { look: 0, think: v.floor ? 0 : v.self.act ? 0 : 1 }),
        judge: (m) => ((a) => (a ? { acts: a, why: '대본' } : { acts: [{ act: { do: 'rest' }, for: 100000 }], why: '끝' }))(m.plans[m.n++]),
      }
    : {
        born,
        receive: (m, v) => ((log[m.me] ??= []).push(v), mind.receive(m, v)),
        judge: (m) => {
          const A = acts[m.me + 1],
            r = A ? { acts: A[(m.n = (m.n ?? 0) + 1) - 1] ?? A.at(-1), why: '대본' } : mind.judge(m);
          (log.why ??= []).push([m.me, m.t, r.keep ? '=' : '', r.why, r.keep ? null : r.acts]);
          return r;
        },
      };
  const w = build(L, { strict: true, minds, seed, salt, ...(saved ? { saved } : {}) }),
    { own } = w.bench,
    T = own.things.read;
  /* lit 가 0이면 간밤에 불씨가 죽었다. 사람은 아직 모른다 */ if (!lit && !saved)
    for (const e of own.fire.read.all()) {
      own.fire.do.out(e.k);
      own.things.do.turn(e.k, { heat: -(T.of(e.k).s.heat ?? 0) });
    }
  const k = (key) => own.bodies.read.all().find((b) => b.key === key).k;
  return {
    ...w,
    own,
    T,
    log,
    k,
    all: (kind) => T.all().filter((o) => o.kind === kind),
    many: (kind) => Math.round(T.all().reduce((n, o) => (o.kind === kind ? n + o.n : n), 0) * 1000) / 1000,
    did: (key) => (log[key] ?? []).flatMap((v) => v.did ?? []),
    kg: () => T.total() + own.ground.read.total() - Object.values(w.bench.sub.outside()).reduce((a, b) => a + b, 0),
    save: () => JSON.parse(JSON.stringify(w.save())),
  };
};
