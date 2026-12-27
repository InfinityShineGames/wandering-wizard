// 움직이기 시작한 것들과 그 둘레를 굳은 몸의 계산(0-kernel/tumble.js)에 넣을 모양으로 만든다
import { solid } from '../../0-kernel/tumble.js';
import { firmness } from '../../0-kernel/force.js';
import { spin } from '../../0-kernel/shape.js';
// 부드러운 것이 뭉쳐 있을 때의 단단함(Pa). 짚단과 갠 옷. 잠정
const LIMP = 2e4,
  /* 이 둘레 안의 움직이는 것은 함께 푼다(m) */ NEAR = 2.5;
export const make = ({ things, joins, bodies, ground, kinds, truth, time, hold }) => {
  const mu = (k) => truth.kinds[things.of(k).kind]?.rub ?? 0.6;
  // 겉의 단단함(Pa). 0은 땅
  const hard = (k, i = 0) => {
    if (!k) return firmness(truth.mats[truth.ground.mat], truth.ground.damp ?? 0.4);
    const o = things.of(k),
      m = truth.mats[things.form(k).parts[i]?.mat ?? kinds[o.kind].mat];
    return m.soft ? LIMP : firmness(m, o.s.wet ?? 0, o.s.heat ?? 20);
  };
  const back = (q, v) => spin([-q[0], -q[1], -q[2], q[3]], v);
  // 움직이는 것 k 의 굳은 몸. 자리와 빠르기는 at 에 있다
  const body = (k, t, go) => {
    const o = things.of(k),
      w = things.at(k, t),
      f = things.form(k),
      K = truth.kinds[o.kind] ?? {},
      g = hold.inner(k),
      b = solid({
        boxes: f.boxes.map((x, i) => ({ c: [...x.c], h: x.h, u: x.u, v: x.v, w: x.w, round: !!f.parts[i]?.rod, m: g.ms[i] })),
        kg: things.kg(k) + things.kept(k).filter((c) => c.at.on === undefined).reduce((s, c) => s + things.load(c.k), 0),
        p: w.p,
        q: w.q,
        v: go?.v,
        w: go?.w,
        rub: K.rub ?? 0.6,
        bounce: K.bounce ?? 0.1,
        roll: K.roll ?? 0.6,
      });
    if (go?.sunk) b.sunk = 1;
    b.k = k;
    return b;
  };
  // 움직이는 것들을 서로 닿을 만한 무리로. 다른 무리의 결과는 이것에 달리지 않는다
  const flocks = (ks, t) => {
    const L = ks.map((k) => {
        const w = things.at(k, t),
          v = things.of(k).at.go?.v ?? [0, 0, 0];
        return { k, p: w.p, r: things.form(k).reach + things.form(k).wide / 2 + Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) + NEAR / 2 };
      }),
      G = L.map((_, i) => i),
      top = (i) => {
        while (G[i] !== i) i = G[i];
        return i;
      };
    for (let i = 0; i < L.length; i++)
      for (let j = i + 1; j < L.length; j++) {
        const x = L[i].p[0] - L[j].p[0],
          z = L[i].p[2] - L[j].p[2],
          r = L[i].r + L[j].r;
        if (x * x + z * z < r * r || joins.of(L[i].k).some((n) => n.a === L[j].k || n.b === L[j].k)) G[top(j)] = top(i);
      }
    const R = new Map();
    /* 번호가 아니라 놓인 데의 차례로 */ const name = (o) => JSON.stringify([o.p, things.of(o.k).kind]);
    L.forEach((o, i) => (R.get(top(i)) ?? R.set(top(i), []).get(top(i))).push(o));
    return [...R.values()].map((g) => g.map((o) => [name(o), o.k]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1])).map((x) => x[1]));
  };
  // 한 무리의 계산에 넣을 것. t 초에서 시작한다. moving 이면 그 초부터 다음 초까지 사람들이 간 만큼을 안다. go 는 번호마다의 빠르기
  const scene = (ks, t, { go = () => null, walked = 0 } = {}) => {
    const B = ks.map((k) => body(k, t, go(k))),
      I = new Map(ks.map((k, i) => [k, i])),
      S = [],
      had = new Set(ks);
    for (const b of B) {
      const v = Math.sqrt(b.v[0] * b.v[0] + b.v[1] * b.v[1] + b.v[2] * b.v[2]);
      for (const o of things.near(b.p, b.R + v + 0.6, t)) {
        if (had.has(o.k) || (!things.still(o.k) && !bodies.of(o.k)) || kinds[o.kind].flows || o.at.hung !== undefined || o.at.twig !== undefined) continue;
        had.add(o.k);
        const s = { k: o.k, boxes: things.boxes(o.k, t), rub: mu(o.k) };
        if (walked && o.at.way) {
          const p = things.at(o.k, t).p,
            q = things.at(o.k, t + 1).p;
          s.go = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
        }
        S.push(s);
      }
    }
    S.sort((a, b) => a.boxes[0].c[0] - b.boxes[0].c[0] || a.boxes[0].c[2] - b.boxes[0].c[2] || a.k - b.k);
    const T = [],
      seen = new Set();
    for (const k of ks)
      for (const j of joins.of(k)) {
        if (seen.has(j.i)) continue;
        seen.add(j.i);
        const at = (n, p) => {
            const b = B[n];
            return [p[0] - b.c[0], p[1] - b.c[1], p[2] - b.c[2]];
          },
          a = I.has(j.a) ? I.get(j.a) : -1,
          b = I.has(j.b) ? I.get(j.b) : -1,
          far = (n, p) => (n ? hold.spot(n, p) : p);
        if (a >= 0) T.push({ i: j.i, a, b, pa: at(a, j.pa), pb: b >= 0 ? at(b, j.pb) : far(j.b, j.pb) });
        else T.push({ i: j.i, a: b, b: -1, pa: at(b, j.pb), pb: far(j.a, j.pa) });
      }
    for (const b of B) if (b.sunk) T.push({ a: B.indexOf(b), b: -1, pa: back(b.q, go(b.k).root.map((v, i) => v - b.p[i])), pb: go(b.k).root });
    return { B, S, T, y: ground.y };
  };
  return { scene, flocks, hard, body };
};
