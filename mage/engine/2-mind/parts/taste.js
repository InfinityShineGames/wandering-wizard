// 먹어 보면 얼마나 차는지 안다. 남이 먹는 것을 보면 먹을 것인 줄 안다. 모르는 것의 짐작은 food.js 가 한다
import { cl } from '../tools.js';
// 한 번 더 먹어 본 것이 아는 값을 고치는 몫. 잠정
const LEARN = 0.4,
  /* 남이 멀쩡히 먹고 마시는 것은 적어도 이만큼은 찬다고 여긴다(허기 · 목마름 점수). 옛 mind 의 heed */ FILLS = 10,
  WETS = 20;
export const make = (C, M, W, X) => ({
  born: (m) => {
    m.sip = null;
    m.tasted = {};
  },
  near: (m, v) => {
    const g = v.self.g;
    for (const d of v.did) {
      if (d.do !== 'gulp' || !(d.n > 0) || !m.sip) continue;
      const like = d.act.what.like,
        e = m.eats[like] ?? { h: 0, d: 0 },
        k = m.tasted[like] ? LEARN : 1,
        /* 배가 찬 만큼과 목이 풀린 만큼을 먹은 양으로 나눈다. 벌써 안 고프거나 안 마르면 얼마나 차는지 모른다 */ mix = (a, was, now) => (now > 0.5 ? Math.round((a * (1 - k) + cl((was - now) / d.n, 0, 100) * k) * 10) / 10 : a);
      m.eats = { ...m.eats, [like]: { ...e, h: mix(e.h, m.sip.hunger, g.hunger), d: mix(e.d, m.sip.thirst, g.thirst) } };
      m.tasted = { ...m.tasted, [like]: v.t };
    }
    if (v.did.length || v.self.act?.do !== 'gulp') m.sip = { hunger: g.hunger, thirst: g.thirst };
    return 0;
  },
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
