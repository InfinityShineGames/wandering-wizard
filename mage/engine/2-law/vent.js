// 막힌 데의 공기. 드나드는 만큼 바깥이나 이웃한 칸과 섞이고, 타는 불과 숨 쉬는 몸이 산소를 쓰고, 마른 물과 나온 냄새와 연기가 고인다. 무엇이 냈는지는 모른다: 1㎥ 에 바깥보다 얼마나 더 들었나만 바뀐다
// 드나드는 빠르기는 2-from/room 이 센다(바람과 안팎의 온도 차). 칸이 갈리거나 이어지면 속은 부피대로 나뉘었다가 더해진다
import { sum } from '../0-kernel/heat.js';
import { emits } from '../0-kernel/nose.js';
import { BREATH } from '../1-world/2-from/burn.js';
export const needs = {
  read: ['airs.all', 'airs.of', 'airs.up', 'things.all', 'time.now', 'from.cells', 'from.room', 'from.scents'],
  submit: ['airs.turn', 'sky.rise'],
};
const /* 이웃한 칸끼리 서로 맞을 때까지 푸는 횟수 */ TURNS = 30,
  /* 이보다 옅은 것은 바깥과 같다: 겨우 맡는 진하기의 백에 하나, 쓴 산소는 만에 하나, 김은 1㎥ 에 0.01g */ FAINT = 0.01,
  FRESH = 1e-4,
  DRY = 1e-5;
export const make = (read, submit) => {
  const { airs, things, time, from } = read;
  return {
    run: (T) => {
      const t = time.now(),
        L = from.cells.all(),
        UP = airs.up();
      if (!airs.all().length && !L.length && !UP.length) return;
      const I = new Map(L.map((v, i) => [v.k, i])),
        at = (p) => ((q) => (q ? [I.get(q.v.k), q.w] : [-1, 0]))(from.room.keeps(p)),
        /* 무엇이 → 칸마다 1초에 드는 것들 */ S = new Map(),
        put = (n, [i, w], v) => void (i >= 0 && (S.get(n) ?? S.set(n, L.map(() => [])).get(n))[i].push(v * w));
      for (const f of from.room.warms(t)) if (f.burns) put('used', at(f.p), f.burns / BREATH);
      const OF = new Map(L.flatMap((v, i) => v.C.map((c) => [c, i])));
      for (const [c, kg] of UP) put('damp', [OF.get(c) ?? -1, 1], kg / T);
      for (const o of things.all()) {
        const l = from.scents.of(o.k),
          p = l && from.scents.vent(o.k, t),
          i = p ? at(p) : [-1, 0];
        if (i[0] >= 0) for (const [n, v] of Object.entries(l)) put('~' + n, i, emits(v));
      }
      const held = (o, n) => (n[0] === '~' ? o.smells[n.slice(1)] : o[n]) ?? 0;
      for (const o of airs.all()) for (const n of ['used', 'damp', ...Object.keys(o.smells).map((n) => '~' + n)]) if (held(o, n) && !S.has(n)) S.set(n, L.map(() => []));
      const Q = S.size ? L.map((v) => from.room.drafts(v, t)) : [];
      // 한 가지를 푼다. 끝난 때의 진하기로 드나드므로 간격이 길어도 넘치지 않는다
      const X = new Map(
        [...S].map(([n, s]) => {
          const x0 = L.map((v) => sum(v.C.map((c) => ((o) => (o ? from.cells.size(c) * held(o, n) : 0))(airs.of(c)))) / v.V),
            x = [...x0];
          for (let j = 0; j < TURNS; j++) L.forEach((v, i) => (x[i] = (v.V * x0[i] + T * (sum(s[i]) + sum(Q[i].D.map(([k, q]) => q * x[I.get(k)])))) / (v.V + T * (Q[i].out + sum(Q[i].D.map((q) => q[1]))))));
          /* 넘치게 누르는 김은 둘레와 비길 때까지 밀려 나간다. 트인 데가 없으면 그대로 고인다 */ if (n === 'damp') L.forEach((v, i) => (({ most, Q }) => Q && (x[i] = most + ((x[i] - most) * v.V) / (v.V + T * Q)))(from.room.pushes(v, x[i], t)));
          return [n, x];
        }),
      );
      const of = (n, i, least) => ((v) => (Math.abs(v) > least ? v : 0))(X.get(n)?.[i] ?? 0),
        names = [...S.keys()].filter((n) => n[0] === '~').sort(),
        A = L.map((v, i) => ({ C: v.C, used: Math.min(1, of('used', i, FRESH)), damp: of('damp', i, DRY), smells: Object.fromEntries(names.map((n) => [n.slice(1), of(n, i, FAINT)]).filter((x) => x[1])) })).filter((o) => o.used || o.damp || Object.keys(o.smells).length);
      /* 고인 김 밖의 것은 하늘로 갔다 */ const water = (B, V) => sum(B.map((o, i) => o.damp * V(o, i))),
        gone = sum(UP.map((x) => x[1])) + water(airs.all(), (o) => sum(o.C.map(from.cells.size))) - water(A, (o) => L[OF.get(o.C[0])].V);
      if (A.length || airs.all().length || UP.length) submit([['airs.turn', A], ...(Math.abs(gone) > 1e-12 ? [['sky.rise', gone]] : [])], 0);
    },
  };
};
