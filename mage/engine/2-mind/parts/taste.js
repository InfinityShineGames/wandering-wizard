// 남이 먹는 것을 보면 먹을 것인 줄 안다. 짐작하고 먹어 보고 배우는 것은 food.js 가 한다
const /* 남이 멀쩡히 먹고 마시는 것은 적어도 이만큼은 찬다고 여긴다(허기 · 목마름 점수). 옛 mind 의 heed */ FILLS = 10,
  WETS = 20;
export const make = (C, M, W, X) => ({
  // 누가 먹거나 마시고 있다
  round: (m, v) => {
    for (const q of v.people) {
      if (q.act !== 'gulp') continue;
      for (const like of q.hands.flatMap((o) => (o.in ?? []).map((c) => c.like).concat(o.like))) {
        if (m.eats[like] || !C.kinds[like]?.see || C.kinds[like].opens || C.can(like, 'burn')) continue;
        const e = X.eff(m, like) ?? { h: 0, d: 0 },
          wet = C.kinds[like].flows;
        m.eats = { ...m.eats, [like]: { h: Math.round(wet ? e.h : Math.max(e.h, FILLS)), d: Math.round(wet ? Math.max(e.d, WETS) : e.d) } };
      }
    }
    return 0;
  },
});
