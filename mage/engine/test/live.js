// 작은 땅에 진짜 마음을 놓는다. force { 열쇠: [차례, …] } 이면 그 차례를 먼저 내고, 다 하면 제가 고른다
import { hot, land } from './kit.js';
import { build } from '../3-run/build.js';
import { make as mindOf } from '../2-mind/mind.js';
import { make as firstOf } from '../3-run/first.js';
const kinds = {
  담: { mat: '나무', parts: [{ block: [0, 1.2, 0], h: [0.5, 1.2, 0.08] }] },
  떡: { mat: '날것', parts: [{ block: [0, 0.04, 0], h: [0.08, 0.04, 0.08] }] },
};
// 너비 2·half 의 문이 난 벽(z 에)과 옆벽(x 에)
export const door = (z, half) => [0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => [1, -1].map((s) => ({ kind: '담', at: { p: [s * (half + 0.5 + i), 0, z] } }))),
  side = (x, z0, z1) => Array.from({ length: Math.ceil(z1 - z0) }, (_, i) => ({ kind: '담', at: { p: [x, 0, z0 + 0.5 + i], q: [0, Math.SQRT1_2, 0, Math.SQRT1_2] } }));
export const live = (people, first, { force = {}, start, salt, saved, ground = {}, more = {} } = {}) => {
  const L = land(first, ground, { ...more, kinds: { ...kinds, ...more.kinds } });
  L.truth.kinds.떡 = L.truth.kinds.빵;
  if (start) L.truth.start = start;
  const M = mindOf(L.known),
    F = firstOf({ ...L, mind: M }),
    key = new Map(people.map((q, i) => [q.face ?? i, q.key])),
    left = structuredClone(force),
    stuck = {},
    did = {};
  const minds = {
    born: F,
    receive: (m, v) => {
      const k = key.get(m.me);
      if (!v.floor) {
        stuck[k] = (stuck[k] ?? 0) + v.felt.filter((f) => f.what === 'blocked').length;
        (did[k] ??= []).push(...v.did);
      }
      return M.receive(m, v);
    },
    judge: (m) => {
      const Q = left[key.get(m.me)];
      /* 시킨 것의 마지막 묶음도 하는 동안에는 시킨 대로다. 다 하면 제가 고른다 */ if (m.doing?.what === '대본' && m.self.act && !m.why.done) return { keep: 1, why: '대본' };
      if (!Q?.length) return M.judge(m);
      m.why = {};
      m.doing = { what: '대본', key: {}, v: 0, acts: Q.shift(), t: m.t };
      return { acts: m.doing.acts, why: '대본' };
    },
  };
  const w = hot(build(L, { strict: true, people: people.map((q) => ({ nature: { 성미: 0.5 }, ...q })), minds, salt, ...(saved ? { saved } : {}) })),
    { own } = w.bench,
    T = own.things.read,
    k = (x) => own.bodies.read.all().find((b) => b.key === x).k;
  return { ...w, /* 이 세계를 세운 자료(들여다보는 도구가 읽는다) */ land: L, own, T, stuck, did: (x) => did[x] ?? [], k, at: (x) => T.at(k(x), own.time.read.now()).p, pose: (x) => T.pose(k(x)), mind: (x) => w.bench.minds.get(k(x)).save() };
};
