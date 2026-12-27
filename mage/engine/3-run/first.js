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
  const all = (q.since ?? 0) >= 2; /* 두 해를 산 사람은 온 땅의 큰 것을 안다. 잠정 */
  /* 간밤에 어느 화덕에 불씨를 묻었는지는 거기 산 사람이 안다. 얼마나 갈지는 어림이다 */ const start = truth.start ?? 0,
    embers = {};
  for (const e of truth.embers ?? []) {
    const p = known.first[e.of]?.at.p,
      h = p && known.first.findIndex((o) => known.kinds[o.kind].pit && o.at.p && Math.abs(o.at.p[0] - p[0]) < 0.6 && Math.abs(o.at.p[2] - p[2]) < 0.6);
    if (h >= 0 && knows(p)) embers[h] = { t: start - 21600, until: start + Math.round(14400 * off('불씨')) };
  }
  return mind.born({
    more: { embers },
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
