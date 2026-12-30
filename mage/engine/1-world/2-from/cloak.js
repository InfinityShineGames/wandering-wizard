// 겉의 둘레를 무엇이 얼마나 감쌌나. 겉의 조각마다 곧게 나가 무엇에 얼마 만에 닿고 얼마나 두꺼운지를 본다
// 불을 덮은 재도, 화덕의 돌벽도, 자는 사람 위의 천도, 곁에 누운 몸도 묻는 것은 틈과 두께와 재질뿐이다
import { boxOf, heap, spanAt } from '../../0-kernel/shape.js';
import { droops } from '../../0-kernel/drape.js';
import { pores } from '../../0-kernel/seep.js';
import { chord, depth, stills } from '../../0-kernel/heat.js';
const /* 물이 열을 나르는 빠르기(W/m·도, 공학 표) · 얹은 천이 늘어져 닿는 틈(m) */ WET = 0.6,
  HANG = 0.02,
  /* 닿았을 수 있는 것을 고르는 거리(m) */ CLOSE = 0.12,
  /* 발이나 장작단의 조각 굵기(m). 잠정 */ COARSE = 0.01,
  /* 입은 것 한 겹 밑에 갇힌 공기가 막는 만큼(㎡·도/W). 얇은 옷 한 겹이 0.2 ~ 0.25 clo 다 */ LAYER = 0.03;
export const make = ({ things, joins, bodies, known, truth }) => {
  const { kinds } = known,
    mat = (o) => truth.mats[kinds[o.kind].mat],
    plain = (m) => ({ lead: m?.lead ?? 0.2, c: m?.c ?? 1000, dens: m?.dens ?? 1000 }),
    EARTH = plain(truth.mats[truth.ground?.mat]);
  // 열에 대한 물성. 머금은 물의 부피만큼 열이 잘 지난다
  const of = (o) => {
    const m = mat(o),
      /* 1도 데우는 열은 섞을 때와 데울 때가 하나다: 든 물까지 마른 무게로 나눈 것 */ p = { ...plain(m), visc: things.visc(o.k), c: things.warmth(o.k) / Math.max(1e-9, things.dry(o.k)) },
      /* 섞여 들어간 물도 머금은 물과 같이 열을 나른다 */ w = (o.s.wet ?? 0) * (m.sip ?? 0) + (o.of ? Math.max(0, things.mix(o).sap - things.mix(o.kind).sap) : 0);
    return w ? { ...p, lead: p.lead + (WET * w * p.dens) / 1000 } : p;
  };
  // 공기가 그 사이로 지나는 올이나 알갱이의 굵기(m). 짠 것은 실이 아니라 실 속의 올이다. 알갱이로 안 된 것(발, 장작단)은 조각의 굵기
  const mesh = (k) => mat(things.of(k)).mesh ?? things.grain(k) ?? COARSE;
  // 열이 스며야 하는 세 쪽의 반 두께(m). 저절로 섞이는 것은 섞이지 않는 켜만큼만
  const halves = (k) => {
    const s = stills(of(things.of(k)));
    return things.form(k).half.map((h) => Math.min(h, s));
  };
  // 두께 thick 를 공기가 지나는 길 [바로 지나는 몫, 번져 가는 길이]. 뻣뻣한 조각을 쌓은 것(장작단, 돌담)은 틈이 넓어 바람이 지나고, 가루와 부드러운 올은 틈이 잘아 번지기만 한다. 젖은 구멍은 막혔다
  const airs = (o, fill, thick) => {
    const m = mat(o),
      f = Math.min(1, fill);
    if (!pores(m) && !things.form(o.k).flows) return [(1 - f) * (1 - f), 0];
    const w = Math.max(0, 1 - f * (1 - ((m.sip ?? 0) * (1 - (o.s.wet ?? 0)) * (m.dens ?? 1000)) / 1000));
    return w < 1e-3 ? [0, 0] : [1, thick / (w * Math.sqrt(w))];
  };
  // 겉 조각들 { a 가운데, n 쪽, S 넓이, d 거기서 가운데까지의 두께 }. 긴 면은 셋으로 가른다
  const faces = (k, t) => {
    const f = things.form(k),
      L = [];
    things.boxes(k, t).forEach((b, i) => {
      const X = [
          [b.u, b.h[0]],
          [b.v, b.h[1]],
          [b.w, b.h[2]],
        ],
        r = f.parts[i]?.rod ? 0.785 : 1;
      for (let j = 0; j < 3; j++) {
        const [n, h] = X[j],
          [p, q] = [X[(j + 1) % 3], X[(j + 2) % 3]].sort((x, y) => y[1] - x[1]),
          cut = p[1] > 2 * q[1] ? [-2 / 3, 0, 2 / 3] : [0];
        for (const s of [1, -1]) for (const c of cut) L.push({ a: b.c.map((v, i) => v + n[i] * h * s + p[0][i] * p[1] * c), n: n.map((v) => v * s), d: h, /* 위아래로 걸친 만큼의 반 */ e: (Math.abs(p[0][1]) * p[1]) / cut.length + Math.abs(q[0][1]) * q[1], S: (4 * p[1] * q[1] * r) / cut.length });
      }
    });
    return L;
  };
  // 쌓인 것(재, 흙, 낟알)의 상자. 속에 든 것만큼 부푼다. 위에 부은 것은 흘러내려 고루 덮으므로 상자 대신 두께를 준다
  const mound = (o, own, S) => {
    const w = things.at(o.k, 0).p,
      V = things.vol(o.kind, o.n),
      { lo, hi, vol } = own,
      a = heap(V).h[0],
      e = [(hi[0] - lo[0]) / 2, (hi[2] - lo[2]) / 2];
    if (Math.abs(w[0] - (lo[0] + hi[0]) / 2) > a + e[0] || Math.abs(w[2] - (lo[2] + hi[2]) / 2) > a + e[1]) return null;
    if (w[1] >= (lo[1] + hi[1]) / 2 - 0.005) return { over: V / S };
    let h = heap(V);
    for (let i = 0; i < 3; i++) h = heap(V + vol * Math.max(0, Math.min(1, (2 * h.h[1] + w[1] - lo[1]) / (hi[1] - lo[1]))) * Math.min(1, h.h[0] / e[0]) * Math.min(1, h.h[0] / e[1]));
    return { box: boxOf({ block: [w[0], w[1] + h.h[1], w[2]], h: h.h }) };
  };
  // 감아 묶은 끈은 묶은 것들의 겉을 두르고 있다. 그 속에 든 것이 아니므로 그것들이 가리지 않는다
  const winds = (k) => {
    const h = things.of(k).at.hung;
    return h === undefined ? [] : [h, ...joins.of(h).flatMap((j) => (j.by.k === k ? [j.a === h ? j.b : j.a] : []))];
  };
  // k 의 둘레 far m 안에 있는 것들. { near 상자들 [{ k, b, fill }], over 위에 부어 고루 덮은 것, drape 얹혀 옆으로 늘어진 것, ks 그 번호들, close 그 가운데 바짝 있는 것, mid 가운데, R 살핀 둘레 }. top 위와 옆의 겉넓이. flesh 면 몸도 함께
  const gather = (k, t, far, flesh, top) => {
    const own = { lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], vol: 0 };
    for (const b of things.boxes(k, t)) {
      own.vol += 8 * b.h[0] * b.h[1] * b.h[2];
      for (let i = 0; i < 3; i++) {
        own.lo[i] = Math.min(own.lo[i], b.c[i] - b.e[i]);
        own.hi[i] = Math.max(own.hi[i], b.c[i] + b.e[i]);
      }
    }
    const mid = [0, 1, 2].map((i) => (own.lo[i] + own.hi[i]) / 2),
      half = Math.max(own.hi[0] - own.lo[0], own.hi[2] - own.lo[2]) / 2,
      R = half + far,
      near = [],
      over = [],
      drape = [],
      /* 옆에 놓인 것이 아니라 정말 그 위에 걸쳤나 */ atop = (b) => [0, 2].every((i) => b.c[i] - b.e[i] < own.hi[i] && b.c[i] + b.e[i] > own.lo[i]);
    const bound = winds(k);
    const by = things.near(mid, R, t);
    for (const q of by) {
      const body = !!bodies.of(q.k);
      if (q.k === k || bound.includes(q.k) || !things.still(q.k) || (body && !flesh) || q.at.hung !== undefined) continue;
      const K = kinds[q.kind],
        all = K.fill ?? 1;
      if (things.form(q.k).flows) {
        /* 저절로 퍼지는 물질인가는 무엇으로 되었나에서 읽는다. 지금 젖어 묽은가(visc)를 읽으면 자리가 바뀔 때만 다시 세는 이 값이 저장해 이은 세계와 갈린다 */ if (things.mix(q).visc !== undefined) continue;
        const g = mound(q, own, Math.max(1e-6, top));
        if (g?.over) over.push({ k: q.k, gap: 0, thick: g.over, fill: all });
        else for (const b of g ? [g.box] : things.boxes(q.k, t)) near.push({ k: q.k, b, fill: all });
        continue;
      }
      const P = things.form(q.k).parts;
      things.boxes(q.k, t).forEach((b, i) => {
        const x = { k: q.k, b, fill: P[i]?.fill ?? all };
        near.push(x);
        /* 얹힌 것은 제 늘어지는 길이(hang)만큼 밖으로 나가면 옆으로 늘어진다. 자리가 바뀔 때만 다시 세는 값이라 젖거나 썩은 만큼은 안 읽는다: 읽으면 저장해 이은 세계와 갈린다 */ if (Math.abs(b.c[1] - b.e[1] - own.hi[1]) < 0.05 && atop(b)) drape.push({ ...x, hang: droops(mat(q), 2 * Math.min(...b.h)) });
      });
    }
    /* 번호가 아니라 자리의 차례로 센다 */ const placed = (x, y) => x.b.c[0] - y.b.c[0] || x.b.c[2] - y.b.c[2] || x.b.c[1] - y.b.c[1] || x.b.h[0] - y.b.h[0] || x.b.h[1] - y.b.h[1] || x.fill - y.fill;
    near.sort(placed);
    drape.sort(placed);
    over.sort((x, y) => x.thick - y.thick || x.fill - y.fill);
    /* 겉끼리 CLOSE 안에 있는 것들 */ const by0 = new Set(over.map((x) => x.k));
    for (const { k, b } of near) if ([0, 1, 2].every((i) => b.c[i] - b.e[i] < own.hi[i] + CLOSE && b.c[i] + b.e[i] > own.lo[i] - CLOSE)) by0.add(k);
    return { near, over, drape, close: by0, ks: new Set(near.map((x) => x.k).concat(over.map((x) => x.k))), mid, R };
  };
  // k 의 겉 조각마다 곧게 나가 reach m 안에서 닿는 것. { L 겉 조각마다 닿은 것 H [{ k, gap 틈, thick 두께, fill 찬 몫, b 그 상자 }], near 둘레 far m 안의 상자들 [{ k, b, fill }], ks 그 번호들, mid 가운데, R 살핀 둘레 }.
  const around = (k, t, reach, far = reach) => {
    const F = faces(k, t),
      G = gather(
        k,
        t,
        far,
        0,
        F.reduce((s, f) => s + (f.n[1] > -0.5 ? f.S : 0), 0),
      ),
      { near, over, drape } = G;
    for (const f of F) {
      const { a, n } = f,
        H = (f.H = []);
      for (const { k, b, fill } of near) {
        const c = chord(b, a, n, reach);
        if (c && c[1] - c[0] > 1e-5) H.push({ k, gap: c[0], thick: c[1] - c[0], fill, b });
      }
      if (n[1] > -0.5) H.push(...over);
      if (Math.abs(n[1]) < 0.5)
        for (const { k, b, fill, hang } of drape) {
          const d = Math.max(hang, Math.max(0, b.c[1] - b.e[1] - a[1]) + HANG);
          if (spanAt(b, a[0] + n[0] * d, a[2] + n[2] * d)) H.push({ k, gap: 0, thick: 2 * Math.min(...b.h), fill });
        }
      /* 같은 데 있는 것은 자리의 차례 그대로 */ H.sort((x, y) => x.gap - y.gap || x.thick - y.thick);
    }
    return { L: F, near, ks: G.ks, mid: G.mid, R: G.R };
  };
  // 입은 것들. 살에 가까운 것부터: 입은 차례대로 겹친다
  const layers = (k) => things.worn(k).sort((a, b) => (a.at.i ?? 0) - (b.at.i ?? 0) || things.dry(a.k) - things.dry(b.k) || (a.s.wet ?? 0) - (b.s.wet ?? 0));
  return { of, mesh, halves, airs, around, gather, HANG, layers, LAYER, earth: EARTH, /* 땅에 닿은 데의 두께 ÷ 빠르기(㎡·도/W) */ soil: depth(EARTH.lead, EARTH.dens, EARTH.c) / EARTH.lead };
};
