// 자라는 것. 포기와, 저절로 나는 데(여울의 물고기, 숲에 떨어지는 가지). 달린 것은 물건이고 things 에 있다(at.twig)
// 여기 있는 것은 뿌리내린 데의 값뿐이다: 얼마나 자랐나, 흙의 물기와 땅심, 살아 있는 몫, 덜 여문 몫
const freeze = (o) => {
    if (o && typeof o === 'object' && !Object.isFrozen(o)) {
      for (const k in o) freeze(o[k]);
      Object.freeze(o);
    }
    return o;
  },
  cl = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
// 포기 { k, kind 생김새(보이지 않는 데면 없다), p, r 흩어져 나는 둘레, sown 심겨 있나, grown 0~1, moist 흙의 물기 0~1, poor 여윈 만큼 0~1, live 살아 있는 몫 0~1, ripe 여물어 달렸나, bud { 달릴 것: 덜 여문 몫 }, gives [{ kind, day, wet, max, … }] }
export const make = () => {
  const M = new Map(),
    /* 0 ~ 1 인 값들. 바꾸는 법칙마다 제 함수가 있다 */ mend = (k, d) => M.set(k, freeze({ ...M.get(k), ...d }));
  return {
    read: { of: (k) => M.get(k) ?? null, get: (k) => M.get(k) ?? null, all: () => [...M.values()] },
    can: Object.fromEntries(['grow', 'soak', 'feed', 'wilt', 'reap', 'seed', 'bud'].map((f) => [f, (k) => M.has(k)])),
    do: {
      // 새로 뿌리내린다
      sow: (o, k) => M.set(k, freeze({ sown: 1, grown: 1, moist: 0.5, poor: 0, live: 1, bud: {}, ...structuredClone(o), k })),
      grow: (k, d) => mend(k, { grown: cl(M.get(k).grown + d) }),
      // 흙이 젖거나 마른다
      soak: (k, d) => mend(k, { moist: cl(M.get(k).moist + d) }),
      // 땅심이 돌아오거나(음수) 여윈다
      feed: (k, d) => mend(k, { poor: cl(M.get(k).poor + d) }),
      wilt: (k, d) => mend(k, { live: cl(M.get(k).live - d) }),
      // 여물어 달렸다 · 다 베어 냈다
      reap: (k, ripe) => mend(k, ripe ? { ripe: 1 } : { ripe: 0, sown: 0, grown: 0 }),
      // 빈 자리에 다시 심겼다
      seed: (k) => mend(k, { sown: 1, grown: 0.01, live: 1, ripe: 0 }),
      bud: (k, kind, d) => mend(k, { bud: { ...M.get(k).bud, [kind]: Math.max(0, (M.get(k).bud[kind] ?? 0) + d) } }),
    },
    fresh: ['sow'],
    rev: () => 0,
    save: () => [...M.values()],
    load: (L) => {
      M.clear();
      for (const o of L) M.set(o.k, freeze(structuredClone(o)));
    },
  };
};
