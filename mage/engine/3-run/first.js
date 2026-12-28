// 처음 기억을 심는다. 참을 읽고 마음에 쓰는 곳은 여기 하나뿐이고, 도는 동안에는 부르지 않는다
import { chance } from '../0-kernel/rand.js';
import { boxOf, bounds, heap, moved, NOTURN } from '../0-kernel/shape.js';
import { make as things } from '../1-world/1-own/things.js';
import { chord } from '../0-kernel/heat.js';
import { LURE, points as worth } from '../0-kernel/body.js';
import { catches, points, FAR } from '../0-kernel/sight.js';
// 선 사람의 눈높이(m)
const EYE = 1.55;
export const make = ({ known, truth, mind, from }) => {
  /* 생김새마다 삼키면 얼마나 되는지만 묻는다. 놓인 것은 없다 */ const { meal } = things({ known, truth }).read;
  // 물건의 크기(m). 여러 사람이 같은 것을 묻는다
  const parts = (o) => o.shape ?? known.kinds[o.kind].parts ?? [heap((o.n ?? 1) * (known.kinds[o.kind].vol ?? 0.001))],
    boxes = (o) => parts(o).map((b) => moved(boxOf(b), o.at.p, o.at.q ?? NOTURN)),
    near = (a, b) => Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]) + (a[2] - b[2]) * (a[2] - b[2]));
  const WIDE = known.first.map((o) => {
    const b = bounds(parts(o).map(boxOf));
    return Math.max(0.1, b.hi[0] - b.lo[0], b.hi[1] - b.lo[1], b.hi[2] - b.lo[2]);
  });
  /* 놓인 것마다 상자들과 눈이 가는 점들 */ const SPOT = known.first.map((f) => (f.at.p ? ((L) => [L, points(L)])(boxes(f)) : null));
  // 그 다니는 데를 거닐며 낮에 보이는 것들. 큰 것은 멀리서도, 작은 것은 가까이서만 보이고, 벽 너머는 안 보인다. 가운데와 둘레 네 점에서 둘러본다
  const SEEN = new Map();
  const seen = (o) => {
    const key = JSON.stringify([o.p, o.r]);
    if (SEEN.has(key)) return SEEN.get(key);
    const S = new Set(),
      eyes = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) => [o.p[0] + x * o.r, o.p[1] + EYE, o.p[2] + z * o.r]);
    SPOT.forEach((f, j) => {
      if (!f) return;
      const [L, P] = f;
      /* 어느 눈에서도 멀어서 안 보일 것은 먼저 뺀다 */ if (near(o.p, P[0]) - o.r - EYE > FAR || !catches(Math.max(0.3, near(o.p, P[0]) - o.r - EYE - WIDE[j]), WIDE[j], 1)) return;
      const shown = (e) => {
        if (!from) return P.some((p) => near(e, p) < FAR && catches(near(e, p), WIDE[j], 1));
        const r = from.see.shown(e, L, WIDE[j], j);
        return r !== null && catches(r, 1, 1);
      };
      if (eyes.some((e) => P.some((p) => near(e, p) < FAR) && shown(e))) S.add(j);
    });
    SEEN.set(key, S);
    return S;
  };
  // 처음에 살아 있던 불씨마다 그것을 가장 많이 둘러싼 것. 처음 표의 몇째
  const AROUND = [[1, 0], [0.7071, 0.7071], [0, 1], [-0.7071, 0.7071], [-1, 0], [-0.7071, -0.7071], [0, -1], [0.7071, -0.7071]],
    EMBERS = (truth.embers ?? []).flatMap((e) => {
      const p = known.first[e.of]?.at.p;
      let h = -1,
        most = 0;
      if (p)
        known.first.forEach((o, i) => {
          if (i === e.of || !SPOT[i] || (known.kinds[o.kind].flows && !o.shape) || Math.abs(o.at.p[0] - p[0]) > 0.6 || Math.abs(o.at.p[2] - p[2]) > 0.6) return;
          const n = AROUND.filter(([x, z]) => SPOT[i][0].some((b) => chord(b, [p[0], p[1] + 0.02, p[2]], [x, 0, z], 0.9))).length;
          if (n > most) {
            most = n;
            h = i;
          }
        });
      return h < 0 ? [] : [h];
    });
  return (q, i) => {
    /* 겪은 것은 제 몸으로 겪은 만큼이다 */ const P = worth(q.kg),
      eats = {},
      off = (what) => 0.85 + 0.3 * chance(q.key, '어림', what);
    /* 먹어 본 것. 그 땅에서 온 사람은 그 땅의 것이고, 다른 데서 온 사람은 제가 아는 것이다 */ for (const like of q.knows?.eaten ?? truth.common?.eaten ?? []) {
      if (!known.kinds[like]) continue;
      /* 늘 먹던 꼴로: 익혀야 삭는 것은 익힌 것으로 안다. 이름 하나에 값 하나인 옛 마음이 읽는다 */ const e = meal({ kind: like, n: 1, s: { set: 1 } }),
        r = meal({ kind: like, n: 1 });
      eats[like] = { h: Math.round(e.kcal * P.kcal * off(like) * 10) / 10, d: Math.round(e.L * P.L * off(like + ' L') * 10) / 10, ...(r.kcal < 0.7 * e.kcal ? { raw: 1 } : {}) };
    }
    /* 다니는 데에서 본 것을 안다. 얼마나 오래 살았는지는 묻지 않는다: 가 본 데가 말한다 */ const places = (q.roams ?? []).map((k) => known.places[k]).map((o) => ({ p: o.p, r: o.r ?? 1.5 })),
      L = [...places, ...(q.at.bed === undefined ? [] : [{ p: known.first[q.at.bed].at.p, r: 1 }])].map(seen),
      on = known.first.map((_, j) => (L.some((S) => S.has(j)) ? 1 : 0));
    /* 간밤에 어느 화덕에 불씨를 묻었는지는 그 화덕을 보고 사는 사람이 안다. 얼마나 갈지는 어림이다 */ const start = truth.start ?? 0,
      embers = {};
    for (const h of EMBERS) if (on[h]) embers[h] = { t: start - 21600, until: start + Math.round(14400 * off('불씨')) };
    // 함께 살아온 사이는 서로의 얼굴과 이름과 사는 집을 안다. 다른 땅에서 온 사람과는 서로 하나도 모른다. 사이는 자료에 적힌 것, 없으면 식구 75 이웃 20(옛 엔진 mind.rel)
    const folks = () => {
      const F = known.faces,
        A = truth.people,
        me = q.face ?? i,
        my = F[me] ?? {},
        lodge = (k) => (A[k]?.since ?? 9) < 2,
        kin = (k) => (my.home !== undefined && my.home !== null && F[k].home === my.home && !lodge(k) && !lodge(me)) || my.kids?.includes(k) || F[k].kids?.includes(me) || my.mate === k,
        who = {},
        rel = {},
        voices = {},
        homes = {},
        kit = {};
      F.forEach((f, k) => {
        if (k === me || !A[k] || !!A[k].from !== !!q.from) return;
        const mine = kin(k),
          like = q.likes?.[k] ?? (mine ? 75 : 20);
        who[k] = { f: 0, nm: f.name, told: 1, ...(f.home === null || f.home === undefined ? {} : { home: f.home }), ...(mine ? { kin: 1 } : {}), ...(f.age < 14 ? { young: 1 } : {}), ...(my.kids?.includes(k) ? { mine: 1 } : {}), ...(f.kids?.includes(me) || (mine && f.age > (my.age ?? 30) + 25) ? { elder: 1 } : {}) };
        rel[k] = { like, sore: 0, no: -1e9, base: mine ? 75 : 20 };
        voices[A[k].face ?? k] = k;
        for (const n of A[k].mine ?? []) kit[n] = k;
      });
      for (const n of q.mine ?? []) kit[n] = 'me';
      /* 누가 어디서 자는지는 함께 사는 사람이 안다 */ F.forEach((f, k) => {
        if (k !== me && A[k]?.at.bed !== undefined && my.home !== null && my.home !== undefined && f.home === my.home) kit[A[k].at.bed] = k;
      });
      /* 어느 집이 어디이고 거기 있던 것이 무엇인지는 이 땅에 산 사람이 안다 */ if (!q.from) for (const o of known.places) if (o.home !== undefined) homes[o.home] = { p: o.p, r: o.r, from: o.first[0], to: o.first[1] };
      return { nm: my.name ?? null, age: q.age ?? my.age ?? 30, home: my.home ?? null, who, rel, voices, homes, kit, heart: q.heart ? { lonely: q.heart.lonely, bored: q.heart.bored } : {} };
    };
    return mind.born({
      more: { ...folks(), embers },
      me: q.face ?? i,
      tall: q.tall,
      nature: q.nature,
      bed: q.at.bed ?? null,
      start: truth.start ?? 0,
      eats,
      lure: LURE,
      /* 먹어 본 것은 냄새도 안다 */ smelt: Object.fromEntries(Object.keys(eats).flatMap((like) => ((s) => (s ? [[like, s]] : []))(truth.kinds[like]?.smell))),
      /* 이름을 아는 것. 늘 보고 살면서 먹지 않았으면 먹는 것이 아닌 줄 안다 */ names: q.knows?.names ?? truth.common?.kinds ?? [],
      places,
      on,
    });
  };
};
