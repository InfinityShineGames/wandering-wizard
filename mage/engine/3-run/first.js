// 처음 기억을 심는다. 참을 읽고 마음에 쓰는 곳은 여기 하나뿐이고, 도는 동안에는 부르지 않는다
import { chance } from '../0-kernel/rand.js';
import { boxOf, bounds, heap, moved, NOTURN } from '../0-kernel/shape.js';
import { catches, clear, points, FAR } from '../0-kernel/sight.js';
// 선 사람의 눈높이(m)
const EYE = 1.55;
export const make = ({ known, truth, mind, from }) => {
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
      if (eyes.some((e) => P.some((p) => near(e, p) < FAR && catches(near(e, p), WIDE[j], 1) && (!from || clear(from.blocks(), e, p, L))))) S.add(j);
    });
    SEEN.set(key, S);
    return S;
  };
  // 처음에 불씨가 묻힌 화덕들 처음 표의 몇째
  const EMBERS = (truth.embers ?? []).flatMap((e) => {
    const p = known.first[e.of]?.at.p,
      h = p ? known.first.findIndex((o) => known.kinds[o.kind].pit && o.at.p && Math.abs(o.at.p[0] - p[0]) < 0.6 && Math.abs(o.at.p[2] - p[2]) < 0.6) : -1;
    return h < 0 ? [] : [h];
  });
  return (q, i) => {
    const eats = {},
      off = (what) => 0.85 + 0.3 * chance(q.key, '어림', what);
    /* 먹어 본 것. 그 땅에서 온 사람은 그 땅의 것이고, 다른 데서 온 사람은 제가 아는 것이다 */ for (const like of q.knows?.eaten ?? truth.common?.eaten ?? []) {
      const e = truth.kinds[like]?.eat;
      if (e) eats[like] = { h: Math.round(((e.kcal ?? 0) / truth.unit.kcal) * off(like) * 10) / 10, d: Math.round((e.L ?? 0) * truth.unit.sip * off(like + ' L') * 10) / 10, ...(e.raw ? { raw: 1 } : {}) };
    }
    /* 다니는 데에서 본 것을 안다. 얼마나 오래 살았는지는 묻지 않는다: 가 본 데가 말한다 */ const places = (q.roams ?? []).map((k) => known.places[k]).map((o) => ({ p: o.p, r: o.r ?? 1.5 })),
      L = [...places, ...(q.at.bed === undefined ? [] : [{ p: known.first[q.at.bed].at.p, r: 1 }])].map(seen),
      on = known.first.map((_, j) => (L.some((S) => S.has(j)) ? 1 : 0));
    /* 간밤에 어느 화덕에 불씨를 묻었는지는 그 화덕을 보고 사는 사람이 안다. 얼마나 갈지는 어림이다 */ const start = truth.start ?? 0,
      embers = {};
    for (const h of EMBERS) if (on[h]) embers[h] = { t: start - 21600, until: start + Math.round(14400 * off('불씨')) };
    return mind.born({
      more: { embers },
      me: q.face ?? i,
      tall: q.tall,
      nature: { 부지런: 0.5, 겁: 0.5, 성미: 0.5, ...q.nature },
      curious: 0.4 + 0.5 * chance(q.key, '호기심'),
      bed: q.at.bed ?? null,
      start: truth.start ?? 0,
      eats,
      lure: truth.common?.lure ?? {},
      /* 이름을 아는 것. 늘 보고 살면서 먹지 않았으면 먹는 것이 아닌 줄 안다 */ names: q.knows?.names ?? truth.common?.kinds ?? [],
      places,
      on,
    });
  };
};
