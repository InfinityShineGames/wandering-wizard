// 만들기와 자람의 시험이 쓰는 작은 마당: 평평한 16m 땅에 진짜 땅 자료의 물건과 변하는 법. 마음은 대본이거나 진짜다
import { load } from '../0-land/load.js';
import { build } from '../3-run/build.js';
import { make as mindOf } from '../2-mind/mind.js';
import { make as firstOf } from '../3-run/first.js';
import { embers } from './stand.js';
const N = 32,
  C = 0.5,
  P = 80,
  flat = (v) => Array(N * N).fill(v);
// 땅 자료 하나를 빌려 물건과 사람만 새로 놓는다. o { first, plants, grow, fields, places, faces, people, water(칸 → 깊이 cm), start, common(누구나 아는 것) }
export const yard = (name, o = {}) => {
  const { known, truth } = load(name),
    water = flat(0),
    wet = flat(null),
    y = flat(0),
    kind = Object.keys(known.kinds).find((k) => known.kinds[k].use?.includes(known.uses.drink) && known.kinds[k].use?.includes(known.uses.wash));
  for (const [x, z, d] of o.water ?? []) {
    const c = Math.floor((z + 8) / C) * N + Math.floor((x + 8) / C);
    y[c] = -d;
    water[c] = d;
    wet[c] = kind;
  }
  return {
    known: { ...known, first: o.first ?? [], joins: [], plants: o.plants ?? [], places: o.places ?? [], faces: o.faces ?? (o.people ?? []).map(() => ({ home: 0 })), ground: { N, C, y, water, wet, soil: flat('풀'), path: { N: P, C: 0.2, way: Array(P * P).fill(10), wall: Array(P * P).fill(0) } } },
    truth: { ...truth, common: { ...truth.common, ...o.common }, start: o.start ?? 32400, first: (o.first ?? []).map((q) => (q.s ? { s: q.s } : {})), joins: [], people: o.people ?? [], plants: (o.plants ?? []).map((q) => q.t ?? {}), grow: o.grow ?? [], fields: o.fields ?? [], beasts: [], rots: { ...truth.rots } },
  };
};
export const one = (key, p, x = {}) => ({ key, face: x.face ?? key - 1, sex: 'm', age: 30, tall: 1.7, kg: 63, strong: 12, nature: { 부지런: 0.7, 겁: 0.4, 성미: 0.4 }, skill: {}, since: 30, roams: [], ...x, body: { hunger: 20, thirst: 5, tired: 10, sleepy: 5, gut: 0, dirt: 10, ...x.body }, at: { p, dir: x.dir ?? [0, 1], ...(x.at ?? {}) } });
// plans { 열쇠: [차례, …] } 면 대본, 없으면 진짜 마음. saved 로 잇는다
// acts { 열쇠: [차례, …] } 는 몸만 대본이고 기억은 진짜다 · taught 는 그 사람이 하는 법을 배운 땅. 없으면 여기다
export const live = (L, { plans, saved, salt, lit = 0, seed = 1, taught = L, acts = {} } = {}) => {
  const log = {},
    mind = mindOf(L.known),
    born = plans ? null : firstOf({ ...L, truth: { ...L.truth, turns: taught.truth.turns }, mind });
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
  if (lit && !saved) embers(w, L);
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
