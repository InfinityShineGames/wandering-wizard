// 먹을 만한 것을 알아 간다. 낯선 것은 아는 것 가운데 가장 닮은 것에 비춰 짐작하고, 배고프면 하나 먹어 보고, 먹어 보면 얼마나 차는지 안다. 남이 먹는 것을 보아도 안다
import { cl, press } from '../tools.js';
// 짐작에서 믿는 몫 · 낯선 것이 꺼려지는 만큼(겁 0에서와 1에서). 옛 mind 의 guess · dare · heed
const TRUST = 0.8,
  WARY = 9,
  FEAR = 26,
  /* 남이 멀쩡히 먹는 것은 적어도 이만큼은 찬다고 여긴다(허기 · 목마름 점수) */ FILLS = 10,
  WETS = 20,
  /* 한 번 먹어 본 것이 아는 값을 고치는 몫. 잠정 */ LEARN = 0.4;
export const make = (C, M, W, X) => {
  const see = (k) => C.kinds[k]?.see ?? [];
  // 먹어 본 적 없는 이것은 먹으면 어떨까. { h, d, odd 낯선 만큼 }
  const guess = (m, like) => {
    const S = see(like);
    let b = null,
      most = 0;
    for (const k in m.eats) {
      const Q = see(k),
        s = S.filter((q) => Q.includes(q)).length / Math.max(1, S.length, Q.length);
      if (s > most && !m.eats[k].no) {
        most = s;
        b = m.eats[k];
      }
    }
    const lure = Math.max(0, ...S.map((q) => C.lure[q] ?? 0));
    return { h: Math.max(lure, (b?.h ?? 0) * most) * TRUST, d: (b?.d ?? 0) * most * TRUST, odd: b ? Math.max(0.1, 1 - most) : 1 };
  };
  const cand = (m, x) => {
    const { g } = x;
    if (g.hunger <= 41 && g.thirst <= 41) return;
    const seen = {};
    for (const s of x.stock()) {
      if (m.eats[s.like] || !see(s.like).length || s.marks || s.n < 0.2) continue;
      const e = (seen[s.like] ??= guess(m, s.like)),
        wet = C.kinds[s.like].flows;
      if (!(wet ? e.d > 8 : e.h > 2) || X.sour(m, wet ? 'gulp' : 'grip', s.p, s.like)) continue;
      const v = press(g.hunger) - press(Math.max(0, g.hunger - e.h)) + press(g.thirst) - press(Math.max(0, g.thirst - e.d)) - e.odd * (WARY + FEAR * m.nature.겁) - X.cost(m, x.far(s.p), x.dark);
      x.add('맛보기', v, () => bite(m, s, wet), { like: s.like }, s.p);
    }
  };
  // 하나만 먹어 본다
  const bite = (m, s, wet) => {
    const P = W.reach(m, s.p, s),
      what = { p: s.p, like: s.like };
    if (!P) return null;
    if (wet) return [...X.go(m, P), { act: { do: 'gulp', what, n: Math.min(s.n, 0.2) } }];
    const n = Math.min(1, s.n);
    return [...X.free(m), ...X.go(m, P), { act: { do: 'join', how: 'grip', what, n } }, { act: { do: 'gulp', what: { hand: 0, like: s.like }, n } }];
  };
  return {
    born: (m) => (m.sip = null),
    cand,
    near: (m, v) => {
      const g = v.self.g;
      for (const d of v.did) {
        if (d.do !== 'gulp' || !(d.n > 0) || !m.sip) continue;
        /* 배가 찬 만큼과 목이 풀린 만큼을 먹은 양으로 나눈다. 배가 이미 안 고프면 얼마나 차는지 모른다 */ const like = d.act.what.like,
          was = m.eats[like],
          k = was?.n ? LEARN : 1,
          mix = (a, b, sure) => Math.round((sure ? (a ?? b) * (1 - k) + b * k : (a ?? b)) * 10) / 10,
          h = cl((m.sip.hunger - g.hunger) / d.n, 0, 100),
          w = cl((m.sip.thirst - g.thirst) / d.n, 0, 100);
        m.eats = { ...m.eats, [like]: { ...(was ?? {}), h: mix(was?.h, h, g.hunger > 0.5), d: mix(was?.d, w, g.thirst > 0.5), n: Math.min(9, (was?.n ?? 0) + 1) } };
      }
      if (v.did.length || v.self.act?.do !== 'gulp') m.sip = { hunger: g.hunger, thirst: g.thirst };
      return 0;
    },
    // 누가 먹거나 마시고 있다
    round: (m, v) => {
      for (const q of v.people) {
        if (q.act !== 'gulp') continue;
        for (const o of q.hands)
          for (const like of [o.like, ...(o.in ?? []).map((c) => c.like)]) {
            if (m.eats[like] || !see(like).length || C.can(like, 'burn') || C.kinds[like].opens) continue;
            const e = guess(m, like);
            m.eats = { ...m.eats, [like]: C.kinds[like].flows ? { h: Math.round(e.h), d: Math.round(Math.max(e.d, WETS)), n: 0 } : { h: Math.round(Math.max(e.h, FILLS)), d: Math.round(e.d), n: 0 } };
          }
      }
      return 0;
    },
  };
};
