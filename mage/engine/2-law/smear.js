// 묻고 씻긴다. 젖고 무른 것이 닿으면 겉에 한 켜가 옮아 붙고, 묻은 것은 닿은 것과 나눠 가지고, 물에 잠기면 떨어진다. 마르면 안 옮는다
// 무엇이 묻었는지도 누구에게 묻었는지도 묻지 않는다: 물기와 알갱이와 닿은 넓이뿐이다
export const needs = {
  read: ['things.of', 'things.all', 'things.at', 'things.kg', 'things.form', 'things.grain', 'things.soaked', 'things.still', 'things.worn', 'things.fluid', 'things.apart', 'things.binds', 'time.now', 'ground.cellOf', 'ground.damp', 'ground.runny', 'from.bonds', 'from.smears', 'from.sunk', 'from.mantle'],
  submit: ['things.move', 'things.gain', 'things.lose', 'ground.feed'],
  on: ['things.place'],
};
// 이보다 적게 옮는 것은 세지 않는다(kg) · 가만히 잠긴 것에서 1초에 스치는 물(kg/㎡). 잠정
const LEAST = 1e-4,
  LAP = 0.01;
import { clings } from '../0-kernel/mash.js';
export const make = (read, submit, truth, known) => {
  const { things, time, ground, from } = read,
    { smears, bonds } = from,
    SOIL = Object.keys(known.kinds).find((k) => !known.kinds[k].parts && known.kinds[k].mat === truth.ground.mat),
    dense = (k) => smears.on(k) / smears.area(k),
    /* 켜를 이루는 알갱이(kg). 묻은 것이 젖거나 말라 무게가 달라져도 켜는 그대로다 */ coat = (k) => smears.of(k).map((o) => o.n).sort((a, b) => a - b).reduce((s, n) => s + n, 0),
    wet = (k) => things.of(k).s.wet ?? 0,
    /* 켜가 겉을 당기는 가장 센 힘(Pa). 제 조각끼리 붙은 힘이 이것보다 셀수록 덜 떨어져 나와 묻는다 */ pull = (d) => clings(d ?? smears.PASTE, 0.5),
    /* 당기는 힘이 알갱이의 무게를 못 이기면 도로 떨어진다. 굵을수록 그렇다 */ gives = (k) => ((d, dens) => ((p) => (p / (p + things.binds(k))) * Math.max(0, 1 - (dens * 9.8 * d) / p))(clings(d, 0.5)))(things.grain(k) ?? smears.PASTE, truth.mats[known.kinds[things.of(k).kind].mat].dens),
    /* 켜를 지닐 수 있는 몫. 제 조각이 켜보다 여리게 붙은 겉(물, 마른 가루)은 켜와 함께 흩어져 섞일 뿐이다 */ bears = (k, p) => ((B) => (B > p ? 1 - p / B : 0))(things.binds(k));
  // 땅에 닿은 겉이 그 땅의 흙에서 받을 한 켜(kg). 물 고인 데의 흙은 다 젖었다
  const soil = (k) => {
    const p = SOIL && things.at(k, time.now()).p,
      c = p ? ground.cellOf(p[0], p[2]) : -1,
      film = c < 0 ? 0 : smears.film(SOIL, truth.mats[truth.ground.mat].grain, ground.runny(c) ? 1 : ground.damp(c), wet(k));
    return film > 0 ? film * bonds.earth(k) * bears(k, pull(truth.mats[truth.ground.mat].grain)) : 0;
  };
  // 땅의 흙이 묻는다. 방금 놓였든 벌써 놓여 있었든 한 켜가 찰 때까지다
  const lands = (L) => {
    for (const k of L) {
      for (const h of [k, ...things.worn(k).map((o) => o.k)]) {
        const n = soil(h) - coat(h);
        if (n > LEAST) submit([['things.gain', { kind: SOIL, n, s: { heat: from.mantle.earth() } }, { smear: h }, truth.why.soil]], h);
      }
    }
  };
  return {
    run: (T, names) => {
      if (names) return lands(new Set(T.flatMap((m) => (things.of(m.k) && things.still(m.k) ? [m.k] : []))));
      lands(things.all().flatMap((o) => (things.still(o.k) ? [o.k] : [])));
      const t = time.now(),
        Q = [],
        /* 묻힐 것(알갱이가 든 것과 벌써 묻은 것)과 거기 닿은 것만 본다 */ H = new Set();
      for (const o of things.all()) {
        if (o.at.smear !== undefined) H.add(o.at.smear);
        const d = o.at.smear ?? (o.at.gut === undefined && o.at.twig === undefined && things.apart(o.k, LEAST) > 0 && things.fluid(o.k) < 1 ? o.k : null);
        if (d !== null) for (const x of bonds.mates(d)) H.add(x.k);
      }
      for (const k of H) {
        const h = things.of(k);
        const have = coat(h.k);
        /* 흙과 가루에 닿은 데의 켜. 거기는 덮여 있어 물이 못 씻는다 */ let kept = things.still(h.k) || h.at.worn !== undefined ? soil(h.k) : 0;
        for (const x of bonds.mates(h.k)) {
          const o = things.of(x.k);
          if (things.apart(x.k, LEAST) > 0) {
            const full = x.C * gives(x.k) * bears(h.k, pull(things.grain(x.k))) * smears.film(o.kind, things.grain(x.k), things.soaked(x.k), wet(h.k), things.fluid(x.k)),
              /* 한 켜가 차면 더 안 붙는다 */ n = things.apart(x.k, Math.min(o.n, full - have));
            kept = Math.max(kept, full);
            if (n > LEAST) Q.push([n, [x.k, { smear: h.k }], h.k]);
          } else {
            /* 묻은 것은 덜 묻은 쪽으로, 두 겉이 같아질 때까지 */ const d = dense(x.k) - dense(h.k);
            if (d <= 0) continue;
            for (const s of smears.of(x.k)) {
              const u = things.grain(s.k),
                full = smears.film(s.kind, u, 1),
                n = bears(h.k, pull(u)) * ((s.n * d) / dense(x.k) / smears.area(x.k) / 2) * x.C * Math.min(1, smears.film(s.kind, u, things.soaked(s.k), wet(h.k)) / full);
              if (n > LEAST) Q.push([n, [s.k, { smear: h.k }], h.k]);
            }
          }
        }
        if (have - kept > LEAST) {
          const W = from.sunk(h.k),
            A = W.reduce((s, x) => s + x.A, 0);
          if (A > 0) for (const s of smears.of(h.k)) Q.push([0, [s.k, null, W[0].in, s.n * (1 - kept / have) * smears.washed(h.k, LAP * T * A)], h.k]);
        }
      }
      /* 낸 차례가 번호를 타지 않게 많은 것부터 */ for (const [n, q, k] of Q.sort((a, b) => b[0] - a[0])) {
        const o = things.of(q[0]);
        if (!o) continue;
        if (q[1]) submit([['things.move', o.k, Math.min(n, o.n), o.at, q[1]]], k);
        else submit(smears.off(o, Math.min(o.n, o.n - q[3] < LEAST ? o.n : q[3]), things.at(o.k, t).p, q[2]), k);
      }
    },
  };
};
