// 제 화덕의 불을 살리고 지킨다. 불씨가 다하기 앞에 재를 헤쳐 숯을 드러내고 땔감을 넣는다. 붙는 것을 보고 떠나고, 숯만 남으면 재로 덮어 둔다. 죽었으면 다른 불에서 붙여 온다
import { press, cl, BOTHER } from '../tools.js';
// 땔감 하나가 타는 동안, 드러난 숯과 재에 묻은 숯이 사는 동안을 이만큼으로 안다(초). 살아 본 사람의 어림. 잠정
const BURNS = 5400,
  BARE = 6000,
  KEEPS = 32000,
  /* 다하기 이만큼 앞에 마음이 쓰인다(초) */ EARLY = 7200,
  /* 불 앞에 앉아 지켜보는 한 초의 수고. 걷는 한 초(0.052 × 1.3m)의 넷에 하나. 잠정 */ WATCH = 0.017,
  /* 다시 들여다보는 사이(초) */ LOOK = 60,
  /* 불 놓는 데에서 이 안의 것은 그 속의 것이다(m) · 재를 이만큼 밖으로 헤쳐 놓는다(m) */ INSIDE = 0.35,
  ASIDE = 0.45;
export const make = (C, M, W, X) => {
  const { T } = X;
  const look = (m, s) => (s.i !== undefined ? m.look[s.i] : m.more.find((o) => o.id === s.id)?.look),
    fuel = (m) => m.self.hands.findIndex((o) => C.can(o.like, 'burn') && !(o.wet > 0.3)),
    byGap = (p) => (a, b) => T.gap(p, a.p) - T.gap(p, b.p) || a.p[0] - b.p[0],
    /* 마른 땔감. 불 놓는 데 속의 것은 뺀다 */ logs = (m) => {
      const P = T.pits(m);
      return X.stock(m)
        .filter((s) => C.can(s.like, 'burn') && s.n >= 0.95 && !P.some((h) => T.gap(h.p, s.p) < 0.6) && !(look(m, s)?.wet > 0.3) && !look(m, s)?.lit && !X.sour(m, 'grip', s.p, s.like))
        .sort(byGap(m.self.p));
    };
  // 불 놓는 데 속의 것: 덮은 재, 아직 안 붙은 땔감, 보이는 불꽃과 숯
  const ash = (m, h) => X.stock(m).find((s) => s.like === C.cinder && s.n > 0.05 && T.gap(s.p, h.p) < INSIDE && !X.sour(m, 'grip', s.p, s.like)),
    laid = (m, q) => X.stock(m).find((s) => C.can(s.like, 'burn') && s.n >= 0.95 && T.gap(s.p, q.p) < 0.6 && !look(m, s)?.lit && !look(m, s)?.burnt),
    glow = (m, q) => T.fires(m).filter((f) => (q.pit ? f.pit?.i === q.pit.i : T.gap(f.p, q.p) < 0.6)),
    flame = (m, q) => glow(m, q).find((f) => f.lit > 1);
  // 그 속이 보이는 데로 가는 길. 벌써 거기면 빈 길이다. 등 뒤에서는 화덕의 속이 안 보인다
  const face = (m, q, s) => {
    /* 얹은 땔감이 숯을 가리면 땔감을 본다 */ const o = s && (s.i !== undefined ? C.first[s.i] : m.more.find((k) => k.id === s.id)),
      P = W.look(m, q.p, o ? (o.boxes ?? C.placed(o, o.p, o.q)) : C.placed({ like: C.cinder }, q.p));
    return P && /* 한 뼘 옆에서도 돌에 가린다 */ T.gap(P.at(-1) ?? m.self.p, m.self.p) < 0.12 ? [] : P;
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
    /* 남의 불에 댄 것이 붙었으면 들고 돌아간다 */ const lit = q !== own && aim.laid && T.fires(m).find((f) => f.lit > 1 && T.gap(f.p, at(q, f.like).p) < 0.6 && C.can(f.like, 'burn'));
    if (lit) return ((A) => A && { acts: [...X.free(m), ...A], aim: { ...aim, laid: null } })(hold(m, lit, 1));
    /* 재를 헤쳐 숯을 드러낸다. 숯이 보이면 그친다 */ const a = q.pit && !glow(m, q).length && ash(m, q);
    const k = m.self.hands.findIndex((o) => o.like === C.cinder);
    if (k >= 0 && q.pit) {
      const u = q.pit.u,
        to = [q.p[0] + u[0] * (q.pit.in + ASIDE), q.p[1], q.p[2] + u[1] * (q.pit.in + ASIDE)],
        P = W.reach(m, to);
      return P && { acts: [...X.go(m, P), { act: { do: 'join', how: 'lay', what: { hand: k }, to: { p: to } } }], aim };
    }
    if (a) return ((A) => A && { acts: [...(m.self.hands.length > 1 ? X.free(m) : []), ...A], aim: { ...aim, bared: 1 } })(hold(m, a, 0.4));
    const wood = laid(m, q);
    if (wood) {
      /* 붙나 지켜본다. 속이 보이는 데서 숯도 안 보이면 그 불은 죽은 것이다 */ const since = aim.laid ?? m.t,
        P = face(m, q, wood);
      if (P && !P.length && !glow(m, q).length && m.t - since >= LOOK) {
        if (q.pit) m.embers = { ...m.embers, [q.pit.i]: { t: m.t, until: 0 } };
        return q === own ? step(m, { h: aim.h }) : null;
      }
      return P && { acts: [...(P.length ? X.go(m, P) : []), { act: { do: 'rest' }, for: LOOK }], aim: { ...aim, laid: since } };
    }
    if (i < 0) {
      const s = logs(m)[0],
        A = s && hold(m, s, 1);
      return A ? { acts: [...X.free(m), ...A], aim } : null;
    }
    const A = lay(m, q, i);
    return A && { acts: [...A, { act: { do: 'rest' }, for: LOOK }], aim: { ...aim, laid: m.t } };
  };
  // 숯만 남은 불을 재로 덮는다. 가서 보고, 아직 불꽃이 있으면 둔다
  const cover = (m, aim) => {
    const h = T.pits(m).find((q) => q.i === aim.h),
      own = h && { p: h.p, pit: h };
    if (!h || flame(m, own) || !m.embers[h.i]?.coal) return {};
    const P = face(m, own);
    if (!P || P.length) {
      return P && { acts: [...X.go(m, P), { act: { do: 'rest' }, for: 2 }], aim };
    }
    if (!glow(m, own).length) {
      m.embers = { ...m.embers, [h.i]: { t: m.t, until: 0 } };
      return {};
    }
    const s = X.stock(m)
        .filter((o) => o.like === C.cinder && o.n > 0.2 && T.gap(o.p, h.p) < 4 && !X.sour(m, 'grip', o.p, o.like))
        .sort(byGap(h.p))[0],
      A = s && hold(m, s, 0.4),
      B = A && W.reach(m, h.p);
    return B ? { acts: [...X.free(m), ...A, ...X.go(m, B), { act: { do: 'join', how: 'lay', what: { hand: 0 }, to: { p: h.p } } }], aim } : null;
  };
  const care = (m) => 6 + 7 * m.nature.부지런;
  const worth = (m) => Math.max(press(m.self.g.cold) - press(Math.max(0, m.self.g.cold - 30)), care(m)) - BOTHER;
  return {
    /* 불꽃을 올리는 다음 차례. 불이 있어야 하는 다른 갈래도 이것을 부른다. {} 면 불꽃이 올랐다 */ light: step,
    // 어느 화덕에 간밤의 불씨가 묻혀 있는지는 그 집에 산 사람이 안다
    born: (m, o) => {
      m.embers = o.embers ?? {};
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
    cand: (m, x) => {
      const h = T.hearth(m);
      if (!h) return;
      const own = { p: h.p, pit: h },
        e = m.embers[h.i],
        /* 다할 때가 다가올수록 마음이 쓰인다 */ need = e ? cl(1 - (e.until - m.t) / EARLY, 0, 1) : 1;
      if (need && !flame(m, own) && (T.alive(m, h) || source(m, h)) && (fuel(m) >= 0 || laid(m, own) || logs(m).length)) x.add('불씨', worth(m) * need - X.cost(m, x.far(h.p), x.dark), () => step(m, { h: h.i }), { h: h.i }, h.p);
      /* 불꽃이 다하고 숯만 드러나 있을 때다. 쬐는 것이 아쉽지 않은 만큼 덮어 두고 싶다 */ if (e?.coal && e.coal <= m.t && e.until > m.t && need < 1) x.add('불씨', care(m) * (1 - BARE / KEEPS) - BOTHER - press(m.self.g.cold) * 0.5 - X.cost(m, x.far(h.p), x.dark), () => cover(m, { h: h.i, over: 1 }), { h: h.i, over: 1 }, h.p);
    },
    /* 지켜보는 만큼 수고가 든다 */ worth: (m, aim) => (aim.over ? care(m) : worth(m) + 2 - (aim.laid ? (m.t - aim.laid) * WATCH : 0)),
    next: (m, aim, did) => (did.some((d) => d.no || (d.how === 'grip' && !d.got.length)) ? null : aim.over ? (did.some((d) => d.how === 'lay') ? {} : cover(m, aim)) : step(m, aim)),
  };
};
