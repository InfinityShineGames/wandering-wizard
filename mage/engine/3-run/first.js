// 처음 기억을 심는다. 참을 읽고 마음에 쓰는 곳은 여기 하나뿐이고, 도는 동안에는 부르지 않는다
import { chance } from '../0-kernel/rand.js';
import { boxOf, bounds } from '../0-kernel/shape.js';
import { catches, FAR } from '../0-kernel/sight.js';
export const make = ({ known, truth, mind }) => {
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
      /* 어느 집이 어디이고 거기 있던 것이 무엇인지는 이 땅에 산 사람이 안다 */ if (!q.from) for (const o of known.places) if (o.home !== undefined) homes[o.home] = { p: o.p, r: o.r, from: o.first[0], to: o.first[1] };
      return { nm: my.name ?? null, age: q.age ?? my.age ?? 30, home: my.home ?? null, who, rel, voices, homes, kit, heart: q.heart ? { lonely: q.heart.lonely, bored: q.heart.bored } : {} };
    };
    return mind.born({
      more: folks(),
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
    });
  };
};
