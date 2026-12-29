// 묻고 씻긴다. 젖고 무른 것이 닿으면 겉에 한 켜가 옮아 붙고, 묻은 것은 닿은 것과 나눠 가지고, 물에 잠기면 떨어진다. 마르면 안 옮는다
// 무엇이 묻었는지도 누구에게 묻었는지도 묻지 않는다: 물기와 알갱이와 닿은 넓이뿐이다
export const needs = {
  read: ['things.of', 'things.all', 'things.at', 'things.kg', 'things.form', 'things.grain', 'things.soaked', 'things.still', 'things.worn', 'things.visc', 'time.now', 'ground.cellOf', 'ground.damp', 'ground.runny', 'from.bonds', 'from.smears', 'from.sunk', 'from.mantle'],
  submit: ['things.move', 'things.gain', 'things.lose', 'ground.feed'],
  on: ['things.place'],
};
// 이보다 적게 옮는 것은 세지 않는다(kg) · 가만히 잠긴 것에서 1초에 스치는 물(kg/㎡). 잠정
const LEAST = 1e-4,
  LAP = 0.01;
export const make = (read, submit, truth, known) => {
  const { things, time, ground, from } = read,
    { smears, bonds } = from,
    SOIL = Object.keys(known.kinds).find((k) => known.kinds[k].flows && known.kinds[k].mat === truth.ground.mat),
    dense = (k) => smears.on(k) / smears.area(k),
    wet = (k) => things.of(k).s.wet ?? 0;
  // 딴 데서 와 땅을 디디거나 누른 것의 겉. 물 고인 데의 흙은 다 젖었다
  const lands = (moved) => {
    for (const k of new Set(moved.flatMap((m) => (m.from && things.of(m.k) && things.still(m.k) && !things.form(m.k).flows ? [m.k] : []))))
      for (const h of [k, ...things.worn(k).map((o) => o.k)]) {
        const S = bonds.earth(h),
          p = S && SOIL && things.at(h, time.now()).p,
          c = p ? ground.cellOf(p[0], p[2]) : -1,
          n = c < 0 ? 0 : S * smears.film(SOIL, truth.mats[truth.ground.mat].grain, ground.runny(c) ? 1 : ground.damp(c), wet(h)) - smears.on(h);
        if (n > LEAST) submit([['things.gain', { kind: SOIL, n, s: { heat: from.mantle.earth() } }, { smear: h }, truth.why.soil]], h);
      }
  };
  return {
    run: (T, names) => {
      if (names) return lands(T);
      const t = time.now(),
        Q = [],
        /* 묻힐 것(무더기와 벌써 묻은 것)과 거기 닿은 것만 본다 */ H = new Set();
      for (const o of things.all()) {
        if (o.at.smear !== undefined) H.add(o.at.smear);
        const d = o.at.smear ?? (o.at.gut === undefined && o.at.twig === undefined && things.form(o.k).flows && things.visc(o.k) === undefined ? o.k : null);
        if (d !== null) for (const x of bonds.mates(d)) H.add(x.k);
      }
      for (const k of H) {
        const h = things.of(k);
        if (things.form(k).flows) continue;
        const have = smears.on(h.k),
          /* 한 켜가 차면 더 안 붙는다 */ take = (film, S) => film * S - have;
        for (const x of bonds.mates(h.k)) {
          const o = things.of(x.k);
          if (things.form(x.k).flows) {
            if (things.visc(x.k) !== undefined) continue;
            const n = Math.min(o.n, take(smears.film(o.kind, things.grain(x.k), things.soaked(x.k), wet(h.k)), /* 무더기는 한쪽 겉으로만 닿는다 */ Math.min(x.C, bonds.skin(x.k) / 2)));
            if (n > LEAST) Q.push([n, [x.k, { smear: h.k }], h.k]);
          } else {
            /* 묻은 것은 덜 묻은 쪽으로, 두 겉이 같아질 때까지 */ const d = dense(x.k) - dense(h.k);
            if (d <= 0) continue;
            for (const s of smears.of(x.k)) {
              const u = things.grain(s.k),
                full = smears.film(s.kind, u, 1),
                n = ((s.n * d) / dense(x.k) / smears.area(x.k) / 2) * x.C * Math.min(1, smears.film(s.kind, u, things.soaked(s.k), wet(h.k)) / full);
              if (n > LEAST) Q.push([n, [s.k, { smear: h.k }], h.k]);
            }
          }
        }
        if (have > 0) {
          const W = from.sunk(h.k),
            A = W.reduce((s, x) => s + x.A, 0);
          if (A > 0) for (const s of smears.of(h.k)) Q.push([0, [s.k, null, W[0].in, s.n * smears.washed(h.k, LAP * T * A)], h.k]);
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
