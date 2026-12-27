// 처음 서 있는 포기들과 저절로 나는 데. 자료의 「한 자리에서 하루에 얼마나 나나」를 포기마다의 몫으로 나눈다. 세계를 세울 때 한 번 부른다
import { heightAt } from '../0-land/height.js';
import { chance } from '../0-kernel/rand.js';
export const make = ({ known, truth }, no) => {
  const { N, C, water } = known.ground,
    /* 물에 사는 것은 잠겨도 시들지 않는다 */ deep = (p) => water[Math.floor((p[2] + (N * C) / 2) / C) * N + Math.floor((p[0] + (N * C) / 2) / C)] > 0;
  const P = known.plants ?? [],
    L = P.map((o, i) => ({ kind: o.kind, p: o.p, ...(o.of === undefined ? {} : { of: no[o.of] }), gives: [], bud: {}, moist: 0.8, ...(deep(o.p) ? { wades: 1 } : {}), ...truth.plants?.[i] })),
    /* 그 포기의 그것이 달리는 데. 처음에 달려 있던 데이고, 없으면 같은 포기들이 다는 데만큼 떨어진 데다 */ hung = {},
    rich = (g) => (g.poor ? { poor: g.poor } : {});
  for (const o of known.first)
    if (o.at.twig !== undefined) {
      const b = P[o.at.twig],
        H = (hung[b.kind + ' ' + o.kind] ??= { by: {}, off: o.at.p.map((v, i) => v - b.p[i]), q: o.at.q });
      (H.by[o.at.twig] ??= []).push({ p: o.at.p, ...(o.at.q ? { q: o.at.q } : {}) });
    }
  const spots = (i, kind) => {
    const H = hung[P[i].kind + ' ' + kind];
    return H?.by[i] ?? [{ p: P[i].p.map((v, j) => v + (H?.off[j] ?? 0)), ...(H?.q ? { q: H.q } : {}) }];
  };
  for (const g of truth.grow ?? []) {
    if (g.water || g.into !== undefined) continue; /* 물은 땅과 하늘의 일이다 */
    const n = g.plants?.length ?? 1,
      /* 다 함께 여물지 않게 처음 여문 몫은 저마다 다르다 */ bud = (i) => chance(0, '여문 몫', i, g.kind),
      one = { kind: g.kind, day: (g.day ?? 0) / n, wet: (g.wet ?? g.day ?? 0) / n, max: (g.max ?? 1e9) / n, ...(g.s ? { s: g.s } : {}), ...rich(g) };
    if (!g.plants) {
      const at = g.at ?? [known.first[g.near].at.p[0], known.first[g.near].at.p[2]],
        herd = g.each ? truth.beasts.filter((b) => b.kind === g.each).length : 0;
      L.push({ p: [at[0], heightAt(known.ground, ...at), at[1]], r: g.r ?? 1, moist: 0.8, bud: { [g.kind]: 0.5 }, gives: [{ ...one, ...(herd ? { day: herd * g.starved, wet: herd * g.starved, max: 3 * herd, eats: { ...g.eats, day: herd * (g.fed - g.starved) } } : {}) }] });
      continue;
    }
    for (const i of g.plants) {
      const o = L[i],
        F = truth.fields?.find((f) => f.plants?.includes(i)),
        dry = g.dry && { times: g.dry.times, ...(g.dry.worst ? { worst: g.dry.worst } : {}) };
      if (F?.tired) Object.assign(o, { poor: F.tired, tires: F.day });
      if (dry) o.dry = dry;
      if (g.gives) o.crop = { day: g.grown, gives: Object.entries(g.gives).map(([kind, n]) => ({ kind, n, spots: spots(i, kind) })), wears: g.wears, ...rich(g) };
      else {
        o.gives.push({ ...one, spots: spots(i, g.kind) });
        o.bud[g.kind] = bud(i);
      }
      if (g.weeds) {
        o.weeds = g.weeds;
        o.bud[g.weeds.kind] = chance(0, '여문 몫', i, g.weeds.kind) * 0.9;
      }
    }
  }
  return { plants: L.slice(0, P.length), spots: L.slice(P.length) };
};
