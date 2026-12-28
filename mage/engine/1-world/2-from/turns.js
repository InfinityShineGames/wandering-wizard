// 무엇이 무엇이 되나. 한데 있는 것들의 섞인 몫과 받은 만큼을 자료의 변하는 법(truth.turns)에 대어 본다. 일의 이름도 누가 하는지도 모른다
// 재기만 한다. 바꾸는 것은 법칙이 낸다: into 가 그 제출의 줄들을 만들어 준다
import { flow } from '../../0-kernel/share.js';
const NEAR = 0.25 /* 같은 데 놓여 맞닿았다고 보는 사이(m) · 빤 물은 이만큼 못 먹고 남는다. 잠정 */,
  LEFT = 0.95;
export const make = ({ things, soak, truth, known }) => {
  const R = truth.turns.map((r) => ({ ...r, kinds: Object.keys(r.of) })).sort((a, b) => b.kinds.length - a.kinds.length),
    OF = new Map();
  for (const r of R) for (const k of r.kinds) (OF.get(k) ?? OF.set(k, []).get(k)).push(r);
  /* 몫은 머금은 물을 뺀 무게로 센다. 젖은 재료에서 더 많이 나오지 않는다 */ const kg = (L) => L.reduce((s, o) => s + things.dry(o.k), 0);
  // 한데 있는 것들: 같은 그릇의 속, 같은 손, 같은 데 맞닿아 놓인 것
  const with_ = (o) => {
    const a = o.at;
    if (a.in !== undefined) return things.in(a.in);
    if (a.hand) return things.held(a.hand[0]);
    if (!a.p || a.twig !== undefined) return [o];
    const p = things.at(o.k, 0).p;
    return things.near(p, NEAR).filter((x) => x.at.p && x.at.on === a.on && Math.abs(things.at(x.k, 0).p[1] - p[1]) < 0.4);
  };
  const avg = (L, f) => {
    const m = kg(L);
    return m > 0 ? L.reduce((s, o) => s + f(o) * things.dry(o.k), 0) / m : 0;
  };
  // 이 법에 드는 것들. 몫이 안 맞으면 null
  const fits = (r, o) => {
    if ((r.twig ? 1 : 0) !== (o.at.twig !== undefined ? 1 : 0)) return null;
    const marked = (x) => !r.marks?.[x.kind] || Object.entries(r.marks[x.kind]).every(([n, v]) => (x.marks?.[n] ?? 0) === v);
    if (r.kinds.length === 1) return marked(o) ? [o] : null;
    const L = with_(o).filter((x) => r.kinds.includes(x.kind) && marked(x)),
      all = kg(L);
    if (!L.some((x) => x.k === o.k)) return null;
    for (const n of r.kinds) {
      const s = kg(L.filter((x) => x.kind === n)) / all,
        [lo, hi] = r.of[n];
      if (!(s >= lo && s <= hi)) return null;
    }
    return L;
  };
  const heatOf = (L) => avg(L, (o) => o.s.heat ?? 0);
  // way 받은 일의 갈래
  const match = (k, way) => {
    const o = things.of(k);
    for (const r of (o && OF.get(o.kind)) ?? []) {
      if (r.work?.[way] === undefined) continue;
      const L = fits(r, o);
      if (L) return { r, L, kg: kg(L), heat: heatOf(L) };
    }
    return null;
  };
  // 이것에 이 갈래의 일을 더 하면 되나. { J 다 되기까지 남은 일, all 다 되는 데 드는 일, takes 이 일을 받아들이는 꼴, mat 섞인 것이 무엇처럼 받아들이나(없으면 제 재질), as 손에 배는 솜씨, ks 함께 달라질 것들 }. 아무것도 안 되면 null
  const left = (k, way) => {
    const m = match(k, way);
    if (!m || (m.r.hot && m.heat < m.r.hot)) return null;
    return { J: Math.max(0, m.r.work[way] * m.kg - m.L.reduce((s, o) => s + (o.s.work?.[way] ?? 0), 0)), all: m.r.work[way] * m.kg, takes: m.r.takes ?? null, mat: m.r.mat ?? null, as: m.r.as, ks: m.L.map((o) => o.k) };
  };
  const unit = (kind) => (known.kinds[kind].flows ? 1 : things.formOf(kind).kg);
  // 다 됐을 때의 제출. 앞뒤 무게가 맞고, 모자란 만큼에는 까닭이 있다
  const into = ({ r, L, heat }, { way } = {}) => {
    const at = L.slice().sort((a, b) => things.kg(b.k) - things.kg(a.k) || a.k - b.k)[0].at,
      M = kg(L),
      undo = (o) => (way && o.s.work?.[way] ? [['things.turn', o.k, { work: { [way]: -o.s.work[way] } }]] : []);
    if (r.off) {
      /* 달려 있던 데서 떨어져 나온다 */ const o = L[0];
      return [...undo(o), ['things.move', o.k, o.n, o.at, { p: o.at.p, ...(o.at.q ? { q: o.at.q } : {}) }]];
    }
    if (r.clean) {
      /* 때가 물로 간다. 천은 저마다 머금을 수 있는 만큼에 비례해 물을 나눠 먹는다 */ const water = L.filter((o) => o.kind === r.soaks),
        cloth = L.filter((o) => o.kind === r.clean),
        W = water.reduce((s, q) => s + q.n, 0),
        room = cloth.map((o) => soak.takes(o.k, Infinity).film),
        F = flow(W * LEFT, room.map((n, by) => ({ by, n, rate: n }))),
        drunk = room.reduce((s, _, i) => s + F.get(i), 0),
        ops = water.flatMap((q) => (drunk > 1e-9 ? [['things.lose', q.k, (drunk * q.n) / W, q.at]] : []));
      cloth.forEach((o, i) => {
        const { soil, ...marks } = o.marks,
          { work, ...s } = o.s;
        ops.push(['things.lose', o.k, o.n, o.at], ['things.gain', { kind: o.kind, n: o.n, s: { ...s, ...(F.get(i) > 0 ? { wet: (s.wet ?? 0) + F.get(i) / things.sips(o.k) } : {}) }, ...(o.of ? { of: o.of } : {}), ...(o.shape ? { shape: o.shape } : {}), ...(Object.keys(marks).length ? { marks } : {}) }, o.at]);
        void soil;
        void work;
      });
      for (const q of water) ops.push(['things.shape', q.k, null, { soil: 1 }]);
      return [...ops, ...L.filter((o) => o.kind !== r.clean).flatMap(undo)];
    }
    const to = r.to,
      /* 온전한 것은 천분의 몇 모자라거나 남아도 하나다. 넘치게 만들지는 못하고, 남은 것은 까닭과 함께 없어진다 */ count = (exact) =>
        Object.entries(to).map(([kind, share]) => {
          const n = (M * share) / unit(kind),
            w = Math.round(n);
          return { kind, n: !exact && !known.kinds[kind].flows && Math.abs(w - n) <= 0.005 * Math.max(1, w) ? w : n };
        }),
      sum = (N) => N.reduce((s, x) => s + x.n * unit(x.kind), 0),
      N = sum(count()) <= M + 1e-9 ? count() : count(1),
      /* 재료가 머금은 물은 나온 것이 머금을 만큼 넘어가고, 나머지는 짜여 나간다 */ W = L.reduce((s, o) => s + things.kg(o.k), 0) - M,
      room = N.reduce((s, x) => s + x.n * unit(x.kind) * (truth.mats[known.kinds[x.kind].mat].sip ?? 0), 0),
      wet = room > 0 ? Math.min(1, W / room) : 0,
      off = Math.max(0, 1 - (sum(N) + wet * room) / (M + W)),
      ops = [];
    for (const o of L) {
      if (off > 1e-9) ops.push(['things.lose', o.k, o.n * off, o.at, truth.why[r.loss ?? 'crumb']]);
      ops.push(['things.lose', o.k, off > 1e-9 ? o.n * (1 - off) : o.n, o.at]);
    }
    /* 딴것이 되면 놓인 쪽도 제 모양을 따른다: 세워 놓고 쪼갠 통나무의 토막은 서 있지 않다 */ const { q, ...loose } = at;
    for (const { kind, n } of N) ops.push(['things.gain', { kind, n, s: { ...(heat > 0 ? { heat } : {}), ...(wet > 1e-9 ? { wet } : {}) } }, q && !r.kinds.includes(kind) ? loose : at]);
    return ops;
  };
  return {
    match,
    left,
    into,
    // 힘으로 떼어야 떨어지는 것이 달려 있나. 손으로 집어서는 안 온다
    clings: (k) => {
      const o = things.of(k);
      return o.at.twig !== undefined && !!OF.get(o.kind)?.some((r) => r.twig);
    },
  };
};
