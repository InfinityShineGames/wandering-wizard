// 물건끼리의 앎: 무엇에 무엇을 대면 어떻게 되더라. 물려받은 줄(lore)에서 시작해 살면서 고쳐 간다
// 그렇게 될 줄 알았는데 안 되면 그 줄을 의심하고, 모르던 것이 되면 그때 곁에 있던 것의 덕으로 여긴다. 어느 쪽이든 틀릴 수 있다
const /* 물려받은 줄은 이만큼 겪은 셈이다 */ HELD = 30,
  /* 되어야 할 때를 이만큼 넘겨도 그대로면 안 되는 것이다(몫, 초). 잠정 */ SLOW = 1.5,
  GRACE = 120;
export const make = (A) => {
  const name = (r) => `${r.a} ${r.b} ${r.put.over ? 'o' : r.put.gap}`,
    OLD = new Set();
  for (const i of A.all()) for (const r of A.lines(i)) if (r.then) OLD.add(name(r));
  // 그 줄이 맞을 것 같은 만큼 0 ~ 1. 안 된 것이 거듭되면 겪어 온 것도 흔들린다
  const sure = (m, r) => {
    const c = m.lines[name(r)];
    if (!c) return 1;
    const y = ((OLD.has(name(r)) ? HELD : 0) + c.y) / ((1 + c.n) * (1 + c.n));
    return (y + 0.5) / (y + c.n + 1);
  };
  // 살면서 안 줄들 { a, b, put, then, own }
  const OWN = new WeakMap(),
    own = (m) => {
      const c = OWN.get(m);
      if (c?.L === m.lines) return c;
      const P = new Map(),
        J = new Map();
      for (const k in m.lines) {
        const c = m.lines[k];
        if (!c.then) continue;
        const [a, b, g] = k.split(' '),
          r = { a: +a, b: +b, put: g === 'o' ? { over: 1 } : { gap: +g }, then: c.then };
        (P.get(a + ' ' + b) ?? P.set(a + ' ' + b, []).get(a + ' ' + b)).push(r);
        for (const [at, j] of c.then) (J.get(j) ?? J.set(j, []).get(j)).push({ ...r, at });
      }
      const o = { L: m.lines, P, J, K: new Map() };
      OWN.set(m, o);
      return o;
    };
  return {
    sure,
    // i 에 j 를 댔을 때의 줄들
    pair: (m, i, j) => {
      const o = own(m);
      if (!o.P.size) return A.pair(i, j);
      const K = o.K.get(i) ?? o.K.set(i, new Map()).get(i);
      if (!K.has(j)) K.set(j, ((L) => (L ? [...A.pair(i, j), ...L] : A.pair(i, j)))(o.P.get(A.base(i) + ' ' + A.base(j))));
      return K.get(j);
    },
    // 이런 것이 되던 줄들
    made: (m, j) => {
      const L = own(m).J.get(A.base(j));
      return L ? [...A.made(j), ...L] : A.made(j);
    },
    slow: (r) => r.then[0][0] * SLOW + GRACE,
    // 되어야 할 때가 한참 지났는데 그대로다
    miss: (m, r) => {
      const k = name(r),
        c = m.lines[k] ?? { y: 0, n: 0 };
      m.lines = { ...m.lines, [k]: { ...c, n: c.n + 1 } };
    },
    // 그렇게 되더라. by 그때 곁에 있던 것마다 { b, gap }. 아는 줄이 말하던 대로면 그 줄이 굳고, 처음 보는 일이면 곁의 것들이 덕을 나눈다
    turned: (m, i, j, sec, by) => {
      const a = A.base(i),
        to = A.base(j),
        P = by.flatMap(({ b, gap, over }) => [...A.pair(i, b), ...(own(m).P.get(a + ' ' + A.base(b)) ?? [])].filter((r) => r.then?.some(([, q]) => q === to) && (r.put.over ? over : gap <= r.put.gap + 0.1)));
      const L = { ...m.lines };
      if (P.length)
        for (const r of new Set(P.map(name))) L[r] = { ...(L[r] ?? { n: 0 }), y: Math.round(((L[r]?.y ?? 0) + 1 / P.length) * 100) / 100 };
      else
        for (const { b, gap, over } of by) {
          const k = `${a} ${A.base(b)} ${over ? 'o' : Math.round(gap * 10) / 10}`,
            c = L[k] ?? { y: 0, n: 0 };
          L[k] = { ...c, y: Math.round((c.y + 1 / by.length) * 100) / 100, then: [[Math.round(sec), to]] };
        }
      m.lines = L;
    },
  };
};
