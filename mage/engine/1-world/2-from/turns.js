// 무엇이 무엇이 되나. 한데 있는 것들의 섞인 몫과 받은 만큼을 자료의 변하는 법(truth.turns)에 대어 본다. 일의 이름도 누가 하는지도 모른다
// 재기만 한다. 바꾸는 것은 법칙이 낸다: into 가 그 제출의 줄들을 만들어 준다
const NEAR = 0.25 /* 같은 데 놓여 맞닿았다고 보는 사이(m). 잠정 */;
export const make = ({ things, truth, known }) => {
  const R = truth.turns.map((r) => ({ ...r, kinds: Object.keys(r.of) })).sort((a, b) => b.kinds.length - a.kinds.length),
    OF = new Map();
  for (const r of R) for (const k of r.kinds) (OF.get(k) ?? OF.set(k, []).get(k)).push(r);
  const kg = (L) => L.reduce((s, o) => s + things.kg(o.k), 0);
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
    return m > 0 ? L.reduce((s, o) => s + f(o) * things.kg(o.k), 0) / m : 0;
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
  // by 'work' 이면 way 는 받은 일의 갈래, 'heat' 는 지금 뜨거움, 'air' 는 볕과 바람
  const match = (k, by, way) => {
    const o = things.of(k);
    for (const r of (o && OF.get(o.kind)) ?? []) {
      if (by === 'work' ? r.work?.[way] === undefined : r[by] === undefined) continue;
      const L = fits(r, o);
      if (!L) continue;
      const T = heatOf(L);
      if (by === 'heat' && (T < r.heat[0] || T > r.heat[1])) continue;
      return { r, L, kg: kg(L), heat: T };
    }
    return null;
  };
  // 이것에 이 갈래의 일을 더 하면 되나. { J 다 되기까지 남은 일, all 다 되는 데 드는 일, takes 이 일을 받아들이는 꼴, mat 섞인 것이 무엇처럼 받아들이나(없으면 제 재질), as 손에 배는 솜씨, ks 함께 달라질 것들 }. 아무것도 안 되면 null
  const left = (k, way) => {
    const m = match(k, 'work', way);
    if (!m || (m.r.hot && m.heat < m.r.hot)) return null;
    return { J: Math.max(0, m.r.work[way] * m.kg - m.L.reduce((s, o) => s + (o.s.work?.[way] ?? 0), 0)), all: m.r.work[way] * m.kg, takes: m.r.takes ?? null, mat: m.r.mat ?? null, as: m.r.as, ks: m.L.map((o) => o.k) };
  };
  const unit = (kind) => (known.kinds[kind].flows ? 1 : things.formOf(kind).kg);
  // 다 됐을 때의 제출. 앞뒤 무게가 맞고, 모자란 만큼에는 까닭이 있다. bad 면 망친 것이다
  const into = ({ r, L, heat }, { way, bad } = {}) => {
    const at = L.slice().sort((a, b) => things.kg(b.k) - things.kg(a.k) || a.k - b.k)[0].at,
      M = kg(L),
      undo = (o) => (way && o.s.work?.[way] ? [['things.turn', o.k, { work: { [way]: -o.s.work[way] } }]] : []);
    if (bad && r.again) return L.flatMap(undo);
    if (r.off) {
      /* 달려 있던 데서 떨어져 나온다. 서투르면 절반은 놓친다 */ const o = L[0],
        flows = known.kinds[o.kind].flows,
        n = bad ? (flows ? o.n / 2 : Math.ceil(o.n / 2)) : o.n;
      return [...undo(o), ['things.move', o.k, n, o.at, { p: o.at.p, ...(o.at.q ? { q: o.at.q } : {}) }]];
    }
    if (r.clean) {
      /* 때가 물로 간다. 천은 물을 머금는다 */ const water = L.filter((o) => o.kind === r.soaks),
        ops = [];
      let W = kg(water);
      for (const o of L.filter((x) => x.kind === r.clean)) {
        const dry = things.dry(o.k),
          sip = truth.mats[known.kinds[o.kind].mat].sip ?? 0,
          w0 = o.s.wet ?? 0,
          X = Math.min(W * 0.9, dry * sip * (1 - w0)),
          { soil, ...marks } = o.marks,
          { work, ...s } = o.s;
        W -= X;
        let need = X;
        for (const q of water) {
          const n = Math.min(need, q.n * 0.95);
          if (n > 1e-9) ops.push(['things.lose', q.k, n, q.at]);
          need -= n;
        }
        ops.push(['things.lose', o.k, o.n, o.at], ['things.gain', { kind: o.kind, n: o.n, s: { ...s, wet: w0 + (X - Math.max(0, need)) / (dry * sip || 1) }, ...(o.shape ? { shape: o.shape } : {}), ...(Object.keys(marks).length ? { marks } : {}) }, o.at]);
        void soil;
        void work;
      }
      for (const q of water) ops.push(['things.shape', q.k, null, { soil: 1 }]);
      return [...ops, ...L.filter((o) => o.kind !== r.clean).flatMap(undo)];
    }
    const to = bad ? { [truth.spoil]: 1 } : r.to,
      /* 온전한 것은 천분의 몇 모자라거나 남아도 하나다. 넘치게 만들지는 못하고, 남은 것은 까닭과 함께 없어진다 */ count = (exact) =>
        Object.entries(to).map(([kind, share]) => {
          const n = (M * share) / unit(kind),
            w = Math.round(n);
          return { kind, n: !exact && !known.kinds[kind].flows && Math.abs(w - n) <= 0.005 * Math.max(1, w) ? w : n };
        }),
      sum = (N) => N.reduce((s, x) => s + x.n * unit(x.kind), 0),
      N = sum(count()) <= M + 1e-9 ? count() : count(1),
      off = Math.max(0, 1 - sum(N) / M),
      ops = [];
    for (const o of L) {
      if (off > 1e-9) ops.push(['things.lose', o.k, o.n * off, o.at, truth.why[r.loss ?? 'crumb']]);
      ops.push(['things.lose', o.k, off > 1e-9 ? o.n * (1 - off) : o.n, o.at]);
    }
    /* 딴것이 되면 놓인 쪽도 제 모양을 따른다: 세워 놓고 쪼갠 통나무의 토막은 서 있지 않다 */ const { q, ...loose } = at;
    for (const { kind, n } of N) ops.push(['things.gain', { kind, n, s: heat > 0 ? { heat } : {} }, q && !r.kinds.includes(kind) ? loose : at]);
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
    // 볕에 두거나 데우면 달라지는 생김새들
    kinds: (by) => [...OF].filter(([, L]) => L.some((r) => r[by] !== undefined)).map(([k]) => k),
  };
};
