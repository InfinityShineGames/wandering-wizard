// 처음 기억을 심는다. 참을 읽고 마음에 쓰는 곳은 여기 하나뿐이고, 도는 동안에는 부르지 않는다
import { chance } from '../0-kernel/rand.js';
import { boxOf, bounds } from '../0-kernel/shape.js';
import { catches, FAR } from '../0-kernel/sight.js';
import { make as craftsOf } from './crafts.js';
export const make = ({ known, truth, mind }) => {
  const crafts = craftsOf({ known, truth });
  // 물건의 크기(m). 여러 사람이 같은 것을 묻는다
  const WIDE = known.first.map((o) => {
    const b = bounds((o.shape ?? known.kinds[o.kind].parts ?? []).map(boxOf));
    return Math.max(0.1, b.hi[0] - b.lo[0], b.hi[1] - b.lo[1], b.hi[2] - b.lo[2]);
  });
  return (q, i) => {
    const eats = {},
      off = (what) => 0.85 + 0.3 * chance(q.key, '어림', what);
    /* 먹어 본 것. 그 땅에서 온 사람은 그 땅의 것이고, 다른 데서 온 사람은 제가 아는 것이다 */ for (const like of q.knows?.eaten ?? truth.common?.eaten ?? []) {
      const e = truth.kinds[like]?.eat;
      if (e) eats[like] = { h: Math.round(((e.kcal ?? 0) / truth.unit.kcal) * off(like) * 10) / 10, d: Math.round((e.L ?? 0) * truth.unit.sip * off(like + ' L') * 10) / 10, ...(e.raw ? { raw: 1 } : {}) };
    }
    /* 다니는 데에서 낮에 보이는 것을 안다. 큰 것은 멀리서도, 작은 것은 가까이서만 본다. 얼마나 오래 살았는지는 묻지 않는다: 가 본 데가 말한다 */ const places = (q.roams ?? []).map((k) => known.places[k]).map((o) => ({ p: o.p, r: o.r ?? 1.5 })),
      eyes = [...places, ...(q.at.bed === undefined ? [] : [{ p: known.first[q.at.bed].at.p, r: 1.5 }])],
      knows = (p, wide) =>
        eyes.some((o) => {
          const d = Math.max(0.3, Math.sqrt((p[0] - o.p[0]) * (p[0] - o.p[0]) + (p[2] - o.p[2]) * (p[2] - o.p[2])) - o.r);
          return d < FAR && catches(d, wide, 1);
        });
    return mind.born({
      me: q.face ?? i,
      tall: q.tall,
      nature: { 부지런: 0.5, 겁: 0.5, 성미: 0.5, ...q.nature },
      curious: 0.4 + 0.5 * chance(q.key, '호기심'),
      bed: q.at.bed ?? null,
      start: truth.start ?? 0,
      eats,
      lure: truth.common?.lure ?? {},
      places,
      on: known.first.map((o, j) => (o.at.p && knows(o.at.p, WIDE[j]) ? 1 : 0)),
      /* 갈래마다 제 처음 기억 */ more: {
        // 만들기와 자람: 아는 하는 법과 솜씨, 집과 식구
        ...crafts({ ...q, face: q.face ?? i }),
      },
    });
  };
};
