// 제 화덕의 불을 살리고 지킨다. 불씨가 다하기 앞에 재를 헤쳐 숯을 드러내고 땔감을 넣는다. 붙는 것을 보고 떠나고, 숯만 남으면 재로 덮어 둔다. 죽었으면 다른 불에서 붙여 온다
import { press, cl, drowse, BOTHER } from '../tools.js';
// 땔감 하나가 타는 동안, 드러난 숯과 재에 묻은 숯이 사는 동안을 이만큼으로 안다(초). 살아 본 사람의 어림. 잠정
const BURNS = 5400,
  BARE = 6000,
  KEEPS = 32000,
  /* 다하기 이만큼 앞에 마음이 쓰인다(초). 어림이라 SLACK 만큼은 먼저 다할 수 있다고 본다 */ EARLY = 7200,
  SLACK = 3600,
  /* 불 앞에 앉아 지켜보는 한 초의 수고. 걷는 한 초(0.052 × 1.3m)의 넷에 하나. 잠정 */ WATCH = 0.017,
  /* 다시 들여다보는 사이(초) */ LOOK = 60,
  /* 숯 곁의 마른 땔감이 붙는 데 이만큼까지 걸리는 줄 안다(초). 옛 엔진으로 재면 3 ~ 5분. 잠정 */ CATCH = 420,
  /* 한잠 자는 동안(초) · 이만큼 눕고 싶으면 곧 잔다. 잠정 */ NIGHT = 28800,
  SOON = 12,
  /* 불 놓는 데에서 이 안의 것은 그 속의 것이다(m) · 재를 이만큼 밖으로 헤쳐 놓는다(m) */ INSIDE = 0.35,
  ASIDE = 0.45,
  /* 이만큼은 덮어야 덮은 것이다(kg). 잠정 */ BURY = 0.2;
export const make = (C, M, W, X) => {
  const { T } = X;
  const look = (m, s) => (s.i !== undefined ? m.look[s.i] : m.more.find((o) => o.id === s.id)?.look),
    fuel = (m) => m.self.hands.findIndex((o) => C.can(o.like, 'burn') && !(o.wet > 0.3)),
    byGap = (p) => (a, b) => T.gap(p, a.p) - T.gap(p, b.p) || a.p[0] - b.p[0],
    /* 마른 땔감. 불 놓는 데 속의 것은 뺀다 */ logs = (m) => {
      const P = T.pits(m);
      return X.stock(m)
        .filter((s) => C.can(s.like, 'burn') && s.n >= 0.95 && !P.some((h) => within({ p: h.p, pit: h }, s)) && !(look(m, s)?.wet > 0.3) && !look(m, s)?.lit && !X.sour(m, 'grip', s.p, s.like))
        .sort(byGap(m.self.p));
    };
  // 불 놓는 데 속의 것: 덮은 재, 아직 안 붙은 땔감, 보이는 불꽃과 숯
  const ash = (m, h) => X.stock(m).find((s) => s.like === C.cinder && s.n > 0.05 && T.gap(s.p, h.p) < INSIDE && !X.sour(m, 'grip', s.p, s.like)),
    laid = (m, q) => X.stock(m).find((s) => C.can(s.like, 'burn') && s.n >= 0.95 && !look(m, s)?.lit && !look(m, s)?.burnt && within(q, s)),
    /* 불 놓는 데 속에 놓인 것인가. 긴 것은 트인 쪽으로 삐져나온다 */ within = (q, s) => T.gap(s.p, q.p) < INSIDE || T.gap(s.p, at(q, s.like).p) < 0.15,
    /* 이 초에 눈으로 본 것인가 */ now = (m, s) => (s.i !== undefined ? m.look[s.i]?.t : s.t) === m.t,
    glow = (m, q) => T.fires(m).filter((f) => (q.pit ? f.pit?.i === q.pit.i : T.gap(f.p, q.p) < 0.6)),
    flame = (m, q) => glow(m, q).find((f) => f.lit > 1);
  // 그 속이 보이는 데로 가는 길. 벌써 거기면 빈 길이다. 등 뒤에서는 화덕의 속이 안 보인다
  const face = (m, q, s) => {
    /* 얹은 땔감이 숯을 가리면 땔감을 본다 */ const o = s && (s.i !== undefined ? C.first[s.i] : m.more.find((k) => k.id === s.id)),
      L = [C.placed({ like: C.cinder }, q.p), ...(o ? [o.boxes ?? C.placed(o, o.p, o.q)] : [])];
    /* 벌써 보이는 데면 그대로 */ if (L.some((B, i) => (i === 0 || !W.look(m, q.p, L[0])) && W.sees(m, B))) return [];
    for (const B of L) {
      const P = W.look(m, q.p, B);
      if (P) return P;
    }
    return null;
  };
  // 그 불이 죽은 것을 두 눈으로 보았나. 돌이나 사람에 가려 못 본 것은 죽었다는 증거가 아니다
  const dead = (m, q) => {
    if (glow(m, q).length) return false;
    const L = X.stock(m).filter((s) => C.can(s.like, 'burn') && look(m, s)?.burnt && within(q, s));
    return L.length ? L.some((s) => now(m, s)) : W.sees(m, C.placed({ like: C.cinder }, q.p));
  };
  // 불을 얻어 올 데: 타는 것이 보였거나 불씨가 묻혀 있다고 아는 다른 화덕
  const source = (m, h) =>
    [...T.fires(m).filter((f) => f.pit?.i !== h.i && f.lit < 4 && !m.self.hands.some((o) => o.lit)).map((f) => ({ p: f.pit?.p ?? f.p, pit: f.pit })), ...T.pits(m).filter((q) => q.i !== h.i && T.alive(m, q)).map((q) => ({ p: q.p, pit: q }))].sort(byGap(h.p))[0] ?? null;
  const at = (q, like) => (q.pit ? T.feed(q.pit, like) : { p: [q.p[0] + 0.12, q.p[1], q.p[2]] });
  const lay = (m, q, i) => {
    const to = at(q, m.self.hands[i].like),
      P = W.reach(m, to.p, {}, C.placed({ like: m.self.hands[i].like }, to.p, to.q));
    return P && [...X.go(m, P), { act: { do: 'join', how: 'lay', what: { hand: i }, n: 1, to } }];
  };
  const hold = (m, s, n) => {
    const P = W.reach(m, s.p, s);
    return P && [...X.go(m, P), { act: { do: 'join', how: 'grip', what: { p: s.p, like: s.like }, n } }];
  };
  const step = (m, aim) => {
    const h = T.pits(m).find((q) => q.i === aim.h);
    if (!h) return {};
    const own = { p: h.p, pit: h };
    if (flame(m, own)) return {};
    const i = fuel(m);
    /* 불붙은 것을 들고 왔으면 넣는다 */ if (i >= 0 && m.self.hands[i].lit) return ((A) => A && { acts: [...A, { act: { do: 'rest' }, for: LOOK }], aim })(lay(m, own, i));
    const q = T.alive(m, h) ? own : source(m, h);
    if (!q) return null;
    /* 남의 불에 댄 것이 붙었으면 들고 돌아간다 */ const lit = q !== own && m.kindle && X.stock(m).find((s) => look(m, s)?.lit > 1 && C.can(s.like, 'burn') && T.gap(s.p, m.kindle) < 0.15);
    if (lit) return ((A) => A && { acts: [...X.free(m), ...A], aim: { h: aim.h } })(hold(m, lit, 1));
    /* 재를 헤쳐 숯을 드러낸다. 숯이 보이면 그친다 */ const bright = glow(m, q).some((f) => m.t - f.t < 1.5 * LOOK),
      a = q.pit && !bright && ash(m, q);
    const k = m.self.hands.findIndex((o) => o.like === C.cinder);
    if (k >= 0 && q.pit) {
      /* 트인 쪽 앞에, 땔감 위가 아닌 빈 데에 */ const u = q.pit.u,
        n = q.pit.in + ASIDE;
      for (const s of [0, 0.35, -0.35]) {
        const to = [q.p[0] + u[0] * n - u[1] * s, q.p[1], q.p[2] + u[1] * n + u[0] * s];
        if (X.sour(m, 'lay', to) || X.stock(m).some((o) => !o.in && o.like !== C.cinder && T.gap(o.p, to) < 0.3)) continue;
        const P = W.reach(m, to);
        if (P) return { acts: [...X.go(m, P), { act: { do: 'join', how: 'lay', what: { hand: k }, to: { p: to } } }], aim };
      }
      return null;
    }
    /* 땔감에 가려 손이 안 닿는 재는 그대로 둔다 */ const A0 = a && hold(m, a, 0.4);
    if (A0) return { acts: [...(m.self.hands.length > 1 ? X.free(m) : []), ...A0], aim };
    const wood = laid(m, q);
    if (wood) {
      /* 붙나 지켜본다. 속을 보았는데 숯도 없으면 그 불은 죽은 것이다. 김이 나는 것은 뜨거워지는 중이다 */ const since = aim.laid ?? m.t,
        P = face(m, q, wood) ?? W.near(m, q.p, 1.5);
      if (m.t - since >= LOOK && !look(m, wood)?.steam && dead(m, q)) {
        if (q.pit) m.embers = { ...m.embers, [q.pit.i]: { t: m.t, until: 0 } };
        return q === own ? step(m, { h: aim.h }) : null;
      }
      /* 붙을 때가 지났는데 안 붙었거나, 지켜보는 수고가 얻을 것보다 크다 */ if (m.t - since > CATCH || (m.t - since) * WATCH > worth(m) + 2) return null;
      return P && { acts: [...(P.length ? X.go(m, P) : []), { act: { do: 'rest' }, for: LOOK }], aim: { ...aim, laid: since } };
    }
    /* 숯이 안 보이면 넣기 앞에 속부터 들여다본다. 재에 묻혀 있을 수 있다 */ if (q.pit && !bright && !aim.eyed) {
      const P = face(m, q);
      if (P) return { acts: [...(P.length ? X.go(m, P) : []), { act: { do: 'rest' }, for: 1 }], aim: { ...aim, eyed: 1 } };
    }
    if (i < 0) {
      const s = logs(m)[0],
        A = s && hold(m, s, 1);
      return A ? { acts: [...X.free(m), ...A], aim } : null;
    }
    /* 넣었는데 그 속에 안 놓였다. 무엇이 자리를 막고 있다 */ if (aim.put) return null;
    const A = lay(m, q, i);
    /* 어디에 불을 붙이려고 대 놓았는지는 이 뜻을 접어도 안다 */ if (A && q !== own) m.kindle = at(q, m.self.hands[i].like).p;
    return A && { acts: [...A, { act: { do: 'rest' }, for: LOOK }], aim: { ...aim, laid: m.t, put: 1 } };
  };
  // 재로 덮는다. 불꽃이 아직 있어도 재를 끼얹어 두면 숯이 될 때 덮여 있다
  const cover = (m, aim) => {
    const h = T.pits(m).find((q) => q.i === aim.h),
      own = h && { p: h.p, pit: h };
    if (!h || covered(m, own)) return {};
    const P = face(m, own);
    if (!aim.came && P?.length) return { acts: [...X.go(m, P), { act: { do: 'rest' }, for: 2 }], aim: { ...aim, came: 1 } };
    if (dead(m, own)) {
      m.embers = { ...m.embers, [h.i]: { t: m.t, until: 0 } };
      return {};
    }
    const s = piles(m, h)[0],
      A = s && hold(m, s, 0.4),
      B = A && W.reach(m, h.p);
    return B ? { acts: [...X.free(m), ...A, ...X.go(m, B), { act: { do: 'join', how: 'lay', what: { hand: 0 }, to: { p: h.p } } }], aim } : null;
  };
  // 화덕 곁에 덮을 재가 있나
  const piles = (m, h) =>
    X.stock(m)
      .filter((o) => o.like === C.cinder && o.n > 0.2 && T.gap(o.p, h.p) < 4 && !X.sour(m, 'grip', o.p, o.like))
      .sort(byGap(h.p));
  const covered = (m, q) => (ash(m, q)?.n ?? 0) >= BURY;
  const care = (m) => 6 + 7 * m.nature.부지런;
  const worth = (m) => Math.max(press(m.self.g.cold) - press(Math.max(0, m.self.g.cold - 30)), care(m)) - BOTHER;
  return {
    /* 불꽃을 올리는 다음 차례. 불이 있어야 하는 다른 갈래도 이것을 부른다. {} 면 불꽃이 올랐다 */ light: step,
    // 어느 화덕에 간밤의 불씨가 묻혀 있는지는 그 집에 산 사람이 안다
    born: (m, o) => {
      m.embers = o.embers ?? {};
      m.kindle = null;
    },
    round: (m) => {
      /* 타는 것을 본 화덕: 언제쯤 숯만 남을지(coal), 언제까지 살지(until)를 어림한다 */ for (const f of T.fires(m).filter((q) => q.pit && q.t === m.t).sort((a, b) => a.lit - b.lit)) {
        const coal = f.lit > 1 ? Math.max(m.embers[f.pit.i]?.coal ?? m.t + BURNS, m.t) : Math.min(m.embers[f.pit.i]?.coal ?? m.t, m.t);
        m.embers[f.pit.i] = { t: m.t, until: Math.max(coal + BARE, m.t), coal };
      }
      return 0;
    },
    // 제 손으로 재를 덮었으면 이튿날까지 가고, 땔감을 더 넣었으면 그만큼 더 탄다고 안다
    near: (m, v) => {
      for (const d of v.did) {
        const to = d.act.how === 'lay' && !d.no && !d.cut && d.act.to?.p,
          h = to && T.pits(m).find((q) => T.gap(q.p, to) < INSIDE);
        if (!h || !T.alive(m, h)) continue;
        if (d.left?.some((o) => o.like === C.cinder)) m.embers[h.i] = { t: v.t, until: v.t + KEEPS };
        else if (d.left?.some((o) => C.can(o.like, 'burn')) && m.embers[h.i]) {
          const { coal, ...e } = m.embers[h.i];
          m.embers[h.i] = e;
        }
      }
      return 0;
    },
    /* 오래 못 돌보면 불이 죽는다. 자러 가는 것도 먼 길을 가는 것도 그만큼 아깝다. 어쩔 도리가 없으면 아까워하지 않는다 */ toll: (m, p, sec) => {
      const h = T.hearth(m),
        e = h && m.embers[h.i];
      if (!e || e.until <= m.t || covered(m, { p: h.p, pit: h }) || !(piles(m, h).length || logs(m).length)) return 0;
      return care(m) * cl((m.t + sec - e.until) / 3600, 0, 1);
    },
    cand: (m, x) => {
      const h = T.hearth(m);
      if (!h) return;
      const own = { p: h.p, pit: h },
        e = m.embers[h.i],
        /* 곧 잘 것 같으면 자는 동안까지 내다본다. 자는 동안에는 못 돌본다 */ nod = cl(drowse(m, x.dark) / SOON, 0, 1),
        /* 다할 때가 다가올수록 마음이 쓰인다 */ need = e ? cl(1 - (e.until - SLACK - m.t) / (EARLY + nod * NIGHT), 0, 1) : 1;
      if (need && !flame(m, own) && (T.alive(m, h) || source(m, h)) && (fuel(m) >= 0 || laid(m, own) || logs(m).length)) x.add('불씨', worth(m) * need - X.cost(m, x.far(h.p), x.dark), () => step(m, { h: h.i }), { h: h.i }, h.p);
      /* 불꽃이 다하고 숯만 드러나 있을 때거나 곧 잘 때다. 쬐는 것이 아쉽지 않은 만큼 덮어 두고 싶다 */ if (e?.coal && e.until > m.t && !covered(m, own)) x.add('불씨', care(m) * (1 - BARE / KEEPS) * (e.coal <= m.t ? 1 : nod) - BOTHER - press(m.self.g.cold) * 0.5 - X.cost(m, x.far(h.p), x.dark), () => cover(m, { h: h.i, over: 1 }), { h: h.i, over: 1 }, h.p);
    },
    worth: (m, aim) => (aim.over ? care(m) : Math.max(BOTHER, worth(m) + 2 - (aim.laid ? (m.t - aim.laid) * WATCH : 0))),
    next: (m, aim, did) => (did.some((d) => d.no || (d.how === 'grip' && !d.got.length)) ? null : aim.over ? (did.some((d) => d.how === 'lay') ? {} : cover(m, aim)) : step(m, aim)),
  };
};
