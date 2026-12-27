// 처음 기억을 심는다. 참을 읽고 마음에 쓰는 곳은 여기 하나뿐이고, 도는 동안에는 부르지 않는다
import { chance } from '../0-kernel/rand.js';
import { floorCells } from '../0-kernel/sight.js';
export const make = ({ known, truth, mind }) => (q, i) => {
  const eats = {},
    off = (what) => 0.85 + 0.3 * chance(q.key, '어림', what);
  for (const like of q.eaten ?? truth.common?.eaten ?? []) {
    const e = truth.kinds[like]?.eat;
    if (e) eats[like] = { h: Math.round(((e.kcal ?? 0) / truth.unit.kcal) * off(like) * 10) / 10, d: Math.round((e.L ?? 0) * truth.unit.sip * off(like + ' L') * 10) / 10, ...(e.raw ? { raw: 1 } : {}) };
  }
  /* 다니는 데와 그 둘레만 안다. 여기서 오래 산 사람은 본 것이 많을 뿐이다 */ const places = (q.roams ?? []).map((k) => known.places[k]).map((o) => ({ p: o.p, r: o.r ?? 1.5 })),
    home = q.at.bed === undefined ? null : known.first[q.at.bed].at.p,
    knows = (p) => (home && (p[0] - home[0]) * (p[0] - home[0]) + (p[2] - home[2]) * (p[2] - home[2]) < 64) || places.some((o) => (p[0] - o.p[0]) * (p[0] - o.p[0]) + (p[2] - o.p[2]) * (p[2] - o.p[2]) < (o.r + 6) * (o.r + 6));
  // 다니는 데의 바닥은 처음 때에 본 것으로 적는다
  const seen = (knows) => {
    const half = (known.ground.N * known.ground.C) / 2,
      { NN, mid } = floorCells(half, () => 0),
      W = {};
    for (let c = 0; c < NN; c++) if (knows([mid(c)[0], 0, mid(c)[1]])) W[c] = truth.start ?? 0;
    return W;
  };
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
  const all = (q.since ?? 0) >= 2; /* 두 해를 산 사람은 온 땅의 큰 것을 안다. 잠정 */
  return mind.born({
    more: folks(),
    me: q.face ?? i,
    tall: q.tall,
    nature: { 부지런: 0.5, 겁: 0.5, 성미: 0.5, ...q.nature },
    curious: 0.4 + 0.5 * chance(q.key, '호기심'),
    bed: q.at.bed ?? null,
    start: truth.start ?? 0,
    eats,
    places,
    /* 온 땅의 큰 것을 아는 사람은 물가도 안다. 아니면 다니는 데의 물가만 */ ...(all ? { old: 1 } : { when: seen(knows) }),
    on: known.first.map((o) => (o.at.p && (all || knows(o.at.p)) ? 1 : 0)),
  });
};
