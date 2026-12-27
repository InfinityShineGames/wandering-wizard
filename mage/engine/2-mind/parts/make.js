// 만들기. 먹을 것과 쓸 것이 모자라 보일 때, 아는 하는 법 가운데 하나를 골라 모자란 것부터 하나씩 채워 간다
// 몇 번째 걸음인지는 적어 두지 않는다. 그 자리에 지금 무엇이 있다고 믿는지를 보고 다음 한 걸음을 낸다. 그래서 누가 치우거나 보태도, 밥을 먹고 와도 이어진다
import { cl } from '../tools.js';
import { make as house } from '../house.js';
import { spanAt, spin, mul, facing, bounds, NOTURN } from '../../0-kernel/shape.js';
// 이보다 덜 아쉬우면 나서지 않는다 · 걷는 빠르기(m/s) · 이만큼 안 되면 접는다 · 하루를 넘긴 뜻은 잊는다(초). 잠정
const WORTH = 1,
  PACE = 1.3,
  MISS = 5,
  OLD = 43200,
  /* 재료가 이 몫은 있어야 벌인다. 옛 0.24 */ LEAST = 0.24,
  /* 불에 올린 것을 가지러 가는 값. 옛 24 */ READY = 24,
  /* 땔감을 넣고 불이 붙는지 지켜보는 동안 · 불씨가 없던 화덕을 믿지 않는 동안(초). 잠정 */ CATCH = 150,
  COLD = 21600,
  /* 화덕의 입에서 팔을 넣는 깊이(m) */ ARM = 0.2,
  /* 본 수만큼 할 만하다고 여기는 것: 하나 볼 때마다 모르는 몫이 0.62배. 옛 pow6 */ UNSURE = 0.62;
export const make = (C, M, W, X) => {
  const H = house(C, M, W, X),
    { gap } = X,
    NOOK = new Map();
  // 화덕의 속: 위에 덮개가 있고 밑이 평평한 데의 가운데(c), 거기서 트인 쪽(open), 그 쪽으로 속이 끝나는 데(end)와 뒷벽(back). 화덕에서 잰 값
  const nook = (kind) => {
    if (NOOK.has(kind)) return NOOK.get(kind);
    const B = C.form({ like: kind }).boxes,
      at = (x, z) => B.map((b) => spanAt(b, x, z)).filter(Boolean).sort((a, b) => a[0] - b[0]),
      L = [];
    for (let i = -8; i <= 8; i++)
      for (let j = -8; j <= 8; j++) {
        const x = i * 0.07,
          z = j * 0.07,
          S = at(x, z);
        for (let n = 0; n < S.length; n++) {
          const up = S.slice(n + 1).find((s) => s[0] > S[n][1] + 1e-6);
          if (S[n][1] < 0.6 && up && up[0] - S[n][1] > 0.2 && !S.some((s) => s[0] < S[n][1] + 0.15 && s[1] > S[n][1] + 0.05)) {
            L.push([x, S[n][1], z]);
            break;
          }
        }
      }
    /* 덮개가 없는 불터는 한가운데의 위 */ const low = Math.max(0, ...at(0, 0).map((s) => s[1])),
      c = L.length ? [0, 1, 2].map((k) => L.reduce((s, p) => s + p[k], 0) / L.length) : [0, low, 0],
      open = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].find(([a, b]) => L.length && [0.3, 0.45, 0.6, 0.8].every((d) => !at(c[0] + a * d, c[2] + b * d).some((s) => s[0] < c[1] + 0.3 && s[1] > c[1] + 0.06))) ?? [0, 1],
      far = (k) => Math.max(...L.map((p) => k * ((p[0] - c[0]) * open[0] + (p[2] - c[2]) * open[1]))),
      r = { c, open, ...(L.length ? { end: far(1), back: far(-1) } : {}) };
    NOOK.set(kind, r);
    return r;
  };
  // 이것을 화덕 h 의 어디에 어느 쪽으로 두나 { p, q }. 긴 쪽을 트인 쪽으로 해서 뒷벽에 닿게 밀어 넣되, 팔이 닿는 만큼만. 구울 것(by)은 땔감 곁에 나란히
  const lays = (h, like, by) => {
    const { c, open, end, back } = nook(h.like),
      size = (k) => ((b) => [(b.hi[0] - b.lo[0]) / 2, (b.hi[2] - b.lo[2]) / 2])(bounds(C.form({ like: k }).boxes)),
      [x, z] = size(like),
      long = Math.max(x, z),
      d = end === undefined ? 0 : Math.max(long + 0.04 - back, end - ARM),
      side = by ? Math.min(x, z) + 0.05 + Math.max(...Object.keys(C.kinds).filter((k) => C.can(k, 'burn')).map((k) => Math.min(...size(k)))) : 0,
      o = h.q ?? NOTURN,
      s = spin(o, [c[0] + open[0] * d - open[1] * side, c[1] + 0.02, c[2] + open[1] * d + open[0] * side]);
    return { p: [h.p[0] + s[0], h.p[1] + s[1], h.p[2] + s[2]], q: mul(o, x > z ? facing(open[1], -open[0]) : facing(...open)) };
  };
  // 남의 집 안인가
  const theirs = (m, p) => !H.inside(m, p) && C.spots.some((o) => o.home !== undefined && Math.abs(o.p[0] - p[0]) < 3 && Math.abs(o.p[2] - p[2]) < 3);
  const things = (m, f) => [...C.first.filter((o) => o.p && m.on[o.i] === 1 && f(o.kind)).map((o) => ({ like: o.kind, p: o.p, q: o.q, i: o.i, look: m.look[o.i] })), ...m.more.filter((o) => o.n > 0 && f(o.like))];
  const steps = (w) => Object.fromEntries(Object.entries(C.does).map(([k, v]) => [k, w.steps.includes(v)]));
  const names = (w) => w.of.map((o) => o.kind + (o.marks?.soil ? '*' : ''));
  // 그 자리에 남의 것이나 다 된 것이 없나
  const idle = (m, x, p, v, w) => {
    const N = H.at(m, x, p, v).N,
      L = new Set(names(w));
    return Object.keys(N).every((k) => L.has(k) || (!v && (C.can(k, 'burn') || C.can(k, 'trash') || C.kinds[k].opens || !C.kinds[k].worth)));
  };
  // 할 데: { p, v 그릇의 생김새, h 화덕 }
  const sites = (m, x, w, k) => {
    const s = steps(w),
      busy = (p) => m.aims.some((a) => a.part === 'make' && a.aim.p && H.near(a.aim.p, p) && a.aim.w !== k.w),
      L = [];
    if (k.fire) {
      for (const h of things(m, (n) => k.fire.includes(n))) {
        if (theirs(m, h.p) || m.fails.some((f) => f.do === 'fire' && H.near(f.p, h.p))) continue;
        const pot = things(m, (n) => C.kinds[n].opens && C.kinds[n].holds >= 4).find((o) => Math.abs(o.p[0] - h.p[0]) < 0.35 && Math.abs(o.p[2] - h.p[2]) < 0.35 && o.p[1] > h.p[1] + 0.15);
        if (pot) L.push({ p: pot.p, v: pot.like, vi: pot.i, h });
        else if (w.of.length === 1 && !H.flows(w.of[0].kind)) L.push({ ...lays(h, w.of[0].kind, 1), h });
      }
    } else if (s.lay && w.of.some((o) => H.flows(o.kind))) {
      /* 섞을 그릇: 넉넉하고 비었거나 하던 것이 든 것 */ const need = w.of.reduce((n, o) => n + (H.flows(o.kind) ? o.n * H.vol(o.kind) * 1000 : 0), 0);
      for (const o of things(m, (n) => C.kinds[n].opens && C.kinds[n].holds >= need * 1.1 && C.kinds[n].holds < 60 && !C.can(n, 'dung')))
        if (!theirs(m, o.p) && !things(m, (n) => C.can(n, 'fire')).some((h) => Math.abs(o.p[0] - h.p[0]) < 0.35 && Math.abs(o.p[2] - h.p[2]) < 0.35)) L.push({ p: o.p, v: o.like, vi: o.i, cup: C.can(o.like, 'wash') ? 0 : 3 });
    } else if (s.sun) {
      for (const o of C.spots) if (o.home === undefined && !o.use && !theirs(m, o.p) && !C.deep(o.p[0], o.p[2]) && m.places.some((q) => H.near(q.p, o.p))) L.push({ p: [o.p[0], C.y(o.p[0], o.p[2]) ?? o.p[1], o.p[2]] });
    } else if (k.on) for (const o of things(m, (n) => n === k.on)) L.push({ p: [o.p[0], o.p[1] + top(o.like), o.p[2]] });
    else if (m.house) L.push({ p: m.house.p });
    else L.push({ p: [...m.self.p] });
    return L.filter((o) => !busy(o.p) && idle(m, x, o.p, o.v, w) && !X.sour(m, 'way', o.p))
      .map((o) => [gap(m.self.p, o.p) + (m.house ? gap(m.house.p, o.p) : 0) + (o.cup ?? 0), o])
      .sort((a, b) => a[0] - b[0])[0]?.[1];
  };
  /* 가운데에서 얹을 면. 축이 솟아 있으면 그 곁 */ const top = (kind) => {
    const B = C.form({ like: kind }).boxes,
      b = B.filter((o) => o.h[0] > 0.2 || o.h[2] > 0.2).sort((a, c) => c.c[1] + c.e[1] - a.c[1] - a.e[1])[0];
    return b ? b.c[1] + b.e[1] : 0.5;
  };
  // 무엇으로 할까: 있다고 믿는 것 가운데 가장 이른 것. { like(맨손은 '-'), s 어디 있나, v J/s }
  const arm = (m, x, k, p) => {
    const L = [];
    for (const like in k.tools) {
      const v = k.tools[like],
        i = H.held(m, like),
        s = like === '-' || i >= 0 ? null : H.from(m, x, like, (q) => !theirs(m, q.p) && !q.marks?.chip)[0];
      if (like === '-' || i >= 0 || s) L.push({ like, s, v, sec: k.J / v + (s ? ((gap(m.self.p, s.p) + gap(s.p, p)) / PACE) * 2 : 0) });
    }
    return L.sort((a, b) => a.sec - b.sec || (a.like < b.like ? -1 : 1))[0] ?? null;
  };
  const kindOf = (o) => (o.kind ? o.kind : o);
  const many = (m, x, o) => x.stock().reduce((n, s) => (s.like === kindOf(o) && !!s.marks?.soil === !!o.marks?.soil && !theirs(m, s.p) ? n + s.n : n), 0) + m.self.hands.reduce((n, h) => (h.like === kindOf(o) ? n + (h.n ?? 1) : n), 0);
  const chip = (o) => o.marks?.chip;
  // ---- 후보
  const cand = (m, x) => {
    if (!m.craft || m.self.sick > 40) return;
    const z = H.zeal(m, x);
    for (const i in m.craft) {
      const w = C.ways[i],
        k = m.craft[i],
        out = w.to?.[0];
      if (!out || k.off || m.aims.some((a) => a.part === 'make' && a.aim.w === i) || (k.sour ?? 0) > m.t) continue;
      const s = steps(w),
        same = w.of.some((o) => o.kind === out.kind);
      /* 젖은 것을 말리는 것은 널어 두는 일이라 갈무리가 한다. 이 빠진 날은 하나라도 있어야 벼린다 */ if (same && !w.of[0].marks) continue;
      if (same && chip(w.of[0]) && !x.stock().some((q) => q.like === out.kind && q.marks?.chip)) continue;
      let f = 2;
      for (const o of w.of) f = Math.min(f, (chip(o) ? x.stock().filter((q) => q.like === o.kind && q.marks?.chip).length : many(m, x, o)) / o.n);
      if (f < LEAST) continue;
      f = Math.min(1, f);
      const n = out.n * f,
        gain = same ? (w.of[0].marks.soil ? 1.2 * n : 12) : H.sum(m, x, out.kind, n);
      if (gain * z < WORTH) continue;
      const site = sites(m, x, w, { ...k, w: i });
      if (!site) continue;
      const tool = k.J ? arm(m, x, k, site.p) : null;
      if (k.J && !tool) continue;
      const far = w.of.reduce((d, o) => d + (H.at(m, x, site.p, site.v).N[o.kind] >= o.n * f * 0.9 ? 0 : ((q) => (q ? gap(q.p, site.p) : 0))(H.from(m, x, o.kind)[0])), gap(m.self.p, site.p)),
        min = (k.J ? ((tool.sec * f) / 60) * (1.5 - 0.6 * k.sk) : 5) + far / 40,
        /* 해 본 적 없으면 본 만큼만 믿고, 겁이 많으면 덜 나선다 */ sure = k.n ? 1 : 1 - Array.from({ length: Math.min(12, k.seen ?? 0) }).reduce((u) => u * UNSURE, 1),
        v = gain * k.ok * z * sure + k.sk * 5 * cl(0.5 + gain / 14, 0, 1) * z - (k.n ? 0 : 3 * m.nature.겁) - X.cost(m, far + min, x.dark) - (k.J ? min * 0.015 : 0) - 1;
      if (!(v > 0)) continue;
      const aim = { w: i, f, p: site.p, ...(site.q ? { q: site.q } : {}), ...(site.v ? { v: site.v, vi: site.vi ?? null } : {}), ...(site.h ? { h: { p: site.h.p, like: site.h.like, q: site.h.q ?? null, i: site.h.i ?? null, id: site.h.id ?? null } } : {}), put: {}, miss: 0, t: m.t, g: gain };
      x.add('만들기', v, () => next(m, aim, []), { w: w.name }, site.p, aim);
    }
  };
  const lookOf = (m, h) => (h.i !== null && h.i !== undefined ? m.look[h.i] : m.more.find((o) => o.id === h.id)?.look) ?? {};
  // 그 법에 관해 겪은 것을 고쳐 적는다
  const learn = (m, i, d) => (m.craft = { ...m.craft, [i]: { ...m.craft[i], ...d } });
  // ---- 다음 한 걸음
  const next = (m, a0, did) => {
    if (a0.over) return null;
    const aim = { ...a0, put: { ...a0.put } },
      w = C.ways[aim.w],
      k = m.craft[aim.w],
      s = steps(w),
      out = w.to[0].kind,
      same = w.of.some((o) => o.kind === out),
      x = { stock: ((S) => () => (S ??= X.stock(m)))(null) };
    for (const d of did) {
      if (d.no && !d.cut) aim.miss++;
      if (d.how === 'lay' && !d.no && (d.act.to.in?.p ? H.near(d.act.to.in.p, aim.p) : d.act.to.p && H.near(d.act.to.p, aim.p))) {
        const like = d.act.what.like;
        if (like) aim.put[like] = Math.round(((aim.put[like] ?? 0) + (d.n ?? d.left.reduce((n, q) => (q.like === like ? n + q.n : n), 0))) * 1000) / 1000;
        aim.seen = m.t;
      }
      /* 땔감을 넣었다. 자리가 차서 안 들어갔으면 벌써 들어 있는 것이다 */ if (d.how === 'lay' && C.can(d.act.what.like, 'burn') && aim.h && !d.cut && !w.of.some((o) => o.kind === d.act.what.like)) aim.fed = m.t;
      if (d.do === 'force' && !d.no) aim.worked = (aim.worked ?? 0) + d.sec;
    }
    if (aim.miss > MISS || m.t - aim.t > OLD) {
      learn(m, aim.w, { sour: m.t + 7200 });
      return H.close(m, aim);
    }
    const { N, T, seen } = H.at(m, x, aim.p, aim.v),
      give = (acts) => (acts ? { acts, aim } : again());
    /* 지금은 길이 없다 */ function again() {
      aim.miss++;
      return { aim, wait: 900 };
    }
    // 다 됐다
    const made = same ? N[out] > 0 && !(N[names(w)[0]] > 0) && Object.keys(aim.put).length : N[out] > 0;
    if (made || aim.done) {
      if (!aim.done) {
        /* 걸린 만큼을 고쳐 믿는다. 와 보니 벌써 되어 있었으면 조금 줄인다 */ learn(m, aim.w, { n: k.n + 1, ok: Math.round((k.ok * 0.8 + 0.2) * 100) / 100, ...(aim.hot && k.sec ? { sec: Math.round(k.sec * 0.9 + Math.min(k.sec, m.t - aim.hot) * 0.1) } : {}) });
        aim.done = 1;
      }
      const i = H.held(m, out);
      if (i >= 0 && (!(N[out] > 0) || (m.self.hands[i].n ?? 1) >= H.fist(out))) return give(H.put(m, i));
      if (N[out] > 0 && !H.flows(out) && !H.near(aim.p, m.house?.larder ?? aim.p)) {
        const P = H.walk(m, aim.p, { i: aim.vi ?? undefined });
        return P ? { acts: [...H.drop(m, (h) => h.like === out), ...P, { act: { do: 'join', how: 'grip', what: { p: aim.p, like: out }, n: Math.min(Math.ceil(N[out]), H.fist(out)) } }], aim } : again();
      }
      return null;
    }
    // 망쳤다: 넣은 것은 없고 못 쓸 것이나 재만 있다
    const gone = Object.keys(aim.put).length && names(w).every((q) => !(N[q] > 0)) && Object.keys(N).some((q) => C.can(q, 'trash'));
    if (gone && m.t - (aim.seen ?? 0) > 60) {
      learn(m, aim.w, { ok: Math.round(k.ok * 80) / 100, ...(aim.hot && k.sec ? { sec: Math.round(k.sec * 0.8) } : {}), sour: m.t + 14400 });
      return null;
    }
    // 모자란 재료부터
    for (const [j, o] of w.of.entries()) {
      const key = names(w)[j],
        need = o.n * aim.f,
        /* 어두워 안 보이면 넣은 줄로 안다 */ have = N[key] ?? (m.light < 0.1 || !Object.keys(N).length ? (aim.put[o.kind] ?? 0) : 0);
      if (have >= need * 0.9 - 1e-6) continue;
      const acts = o.marks ? marked(m, x, o, aim) : H.bring(m, x, o.kind, need - have, aim.v ? { in: { p: aim.p, like: aim.v } } : { p: aim.p, q: aim.q }, { ok: (q) => !theirs(m, q.p) && !(q.wet > 0.5 && !o.s?.wet) });
      return give(acts);
    }
    // 힘
    if (k.J && !(k.hot && !hot(m, aim))) {
      const A = arm(m, x, k, aim.p);
      if (!A) return again();
      const i = A.like === '-' ? -1 : H.held(m, A.like);
      if (A.like !== '-' && i < 0) {
        const P = H.walk(m, A.s.p, A.s);
        return give(P && [...H.drop(m), ...P, { act: { do: 'join', how: 'grip', what: { p: A.s.p, like: A.like }, n: 1 } }]);
      }
      const P = H.walk(m, aim.p, { i: aim.vi ?? undefined });
      return give(P && [...H.drop(m, (h) => h.like === A.like), ...P, { act: { do: 'force', with: A.like === '-' ? null : { hand: 0, like: A.like }, on: { p: aim.p, like: w.of[0].kind }, dir: k.dir, size: cl(1 - ((m.self.g.tired - 45) / 100) * (1.3 - 0.7 * m.nature.부지런), 0.4, 1) }, till: { give: 0 }, for: Math.min(5400, Math.round(k.J / A.v) * 2) }]);
    }
    // 불
    if (k.fire) {
      const h = { ...aim.h, q: aim.h.q ?? undefined },
        l = lookOf(m, aim.h);
      if (l.fire || l.steam) {
        aim.hot ??= m.t;
        delete aim.fed;
        /* 마지막으로 보았을 때 익은 만큼에서 그 뒤로 지난 때를 뺀다. 익은 것이 안 보였으면 불에 얹은 때부터 센다 */ const far = Math.max(0, ...Object.values(T)),
          left = far > 0 ? k.sec * (1 - far) - (m.t - seen) : k.sec - (m.t - aim.hot),
          go = left - gap(m.self.p, aim.p) / PACE;
        aim.due = m.t + Math.max(0, Math.round(left));
        if (go > 60) return { aim, wait: Math.round(go) };
        /* 때가 됐다. 가서 들여다본다. 방금 보았는데 덜 됐으면 조금 뒤에 다시 */ if (m.t - (aim.peek ?? 0) > 60) {
          const P = H.look(m, aim.p, aim.v ?? w.of[0].kind, aim.vi);
          aim.peek = m.t + Math.round(gap(m.self.p, aim.p) / PACE);
          return give(P && [...P, { act: { do: 'rest' }, for: 3 }]);
        }
        return { aim, wait: Math.max(120, Math.round(left)) };
      }
      const L = Object.keys(C.kinds).filter((q) => C.can(q, 'burn')),
        kind = L.find((q) => H.held(m, q) >= 0) ?? L.map((q) => [H.from(m, x, q, (o) => !(o.wet > 0.25) && !theirs(m, o.p) && !H.near(o.p, lays(h, q).p))[0], q]).filter((q) => q[0]).sort((a, b) => gap(m.self.p, a[0].p) - gap(m.self.p, b[0].p))[0]?.[1],
        f = lays(h, kind ?? L[0]),
        fuel = Object.keys(H.at(m, x, f.p, null).N).find((q) => C.can(q, 'burn'));
      /* 화덕 속은 덮개에 가려 안 보인다. 제가 넣은 것은 기억한다 */ if (!fuel && !aim.fed) {
        if (!kind) return again();
        return give(H.bring(m, x, kind, 1, f, { ok: (o) => !(o.wet > 0.25) && !theirs(m, o.p) }));
      }
      /* 넣어 두고 붙는지 지켜본다. 안 붙으면 불씨가 죽은 화덕이다 */ aim.fed ??= m.t;
      if (m.t - aim.fed < CATCH) return { acts: [{ act: { do: 'rest' }, for: 60 }], aim };
      m.fails.push({ do: 'fire', p: h.p, t: m.t, sour: COLD });
      learn(m, aim.w, { sour: m.t + 600 });
      return null;
    }
    // 볕
    if (s.sun) {
      aim.hot ??= m.t;
      const left = k.sec * (1 - Math.max(0, ...Object.values(T))) - (T[w.of[0].kind] ? 0 : m.t - aim.hot);
      return { aim, wait: Math.max(600, Math.round(left)) };
    }
    return again();
  };
  // 자국이 있는 것(때 묻은 옷, 이 빠진 날)을 그 자리에 갖다 놓는다
  const marked = (m, x, o, aim) => {
    const to = aim.v ? { in: { p: aim.p, like: aim.v } } : { p: aim.p },
      is = (q) => Object.entries(o.marks).every(([n, v]) => (q.marks?.[n] ?? 0) === v),
      i = m.self.hands.findIndex((h) => h.like === o.kind && is(h));
    if (i >= 0) {
      const P = H.walk(m, aim.p, { i: aim.vi ?? undefined });
      return P && [...P, { act: { do: 'join', how: 'lay', what: { hand: i, like: o.kind }, to } }];
    }
    const q = x.stock().filter((c) => c.like === o.kind && is(c) && !H.near(c.p, aim.p) && !X.sour(m, 'grip', c.p, o.kind)).sort((a, b) => gap(m.self.p, a.p) - gap(m.self.p, b.p))[0],
      P = q && H.walk(m, q.p, q);
    return P && [...H.drop(m), ...P, { act: { do: 'join', how: 'grip', what: { p: q.p, like: o.kind }, n: Math.min(Math.ceil(q.n), H.fist(o.kind)) } }];
  };
  // 하는 것을 보았다. 볼수록 할 만하다고 여긴다. 해 본 것은 본다고 더 알지 않는다
  const saw = (m, i, e) => {
    const k = m.craft[i];
    if (k?.n) return;
    learn(m, i, { ...(k ?? { sk: 0.1, n: 0, ok: 0.5, ...(e.how === 'force' ? { J: 60000, dir: e.dir ?? [0, -1, 0], tools: { [e.with ?? '-']: 14 } } : { sec: 2700, fire: Object.keys(C.kinds).filter((q) => C.can(q, 'fire')) }) }), seen: (k?.seen ?? 0) + 1 });
  };
  const hot = (m, aim) => !!lookOf(m, aim.h).fire;
  return {
    born: (m, o) => {
      m.craft = o.craft ?? {};
      m.stew = {}; /* 그릇마다 마지막으로 본 속: { 'x y z': [생김새, …] } */
      m.house = o.house ?? null;
    },
    nook,
    cand,
    next,
    // 다시 갈 때가 됐으면 그것이 급하고, 아니면 벌여 놓은 값이다
    worth: (m, aim, x) => {
      if (m.t - aim.t > OLD * 1.5) return 0;
      const d = gap(m.self.p, aim.p);
      return aim.due ? READY + aim.g * 0.4 - X.cost(m, d, x.dark) * 0.5 : Math.max(0.5, aim.g * H.zeal(m, x) + 4 - X.cost(m, d, x.dark));
    },
    // 눈앞에서 무엇이 무엇이 되는 것을 보면 하는 법을 배운다
    near: (m, v) => {
      for (const e of v.happened) {
        if (!e.was || !e.how) continue;
        const i = C.ways.findIndex((w) => w.to?.[0]?.kind === e.like && w.of.length === e.was.length && w.of.every((o) => e.was.includes(o.kind)) && (e.how === 'force') === w.steps.includes(C.does.force));
        if (i < 0) continue;
        saw(m, i, e);
      }
      return 0;
    },
    // 아까 그것이 들어 있던 그릇에 딴것이 들어 있으면, 그것이 그것이 된 줄 안다. 무엇을 했는지는 못 보았어도
    round: (m, v) => {
      for (const o of v.things) {
        const like = o.like ?? C.first[o.i].kind;
        if (!C.kinds[like].opens) continue;
        const key = (o.p ?? C.first[o.i].p).join(' '),
          now = [...new Set((o.look?.in ?? []).map((c) => c.like))].sort(),
          was = m.stew[key];
        if (was && now.join() === was.join()) continue;
        if (was)
          for (const [i, w] of C.ways.entries()) if (w.to?.length && now.includes(w.to[0].kind) && !was.includes(w.to[0].kind) && w.of.length && w.of.every((c) => was.includes(c.kind))) saw(m, i, { how: w.steps.includes(C.does.force) ? 'force' : 'heat' });
        m.stew = { ...m.stew, [key]: now };
      }
      return 0;
    },
  };
};
