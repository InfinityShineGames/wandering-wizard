// 만들기. 먹을 것과 쓸 것이 모자라 보일 때, 아는 하는 법 가운데 하나를 골라 모자란 것부터 하나씩 채워 간다
// 몇 번째 걸음인지는 적어 두지 않는다. 그 자리에 지금 무엇이 있다고 믿는지를 보고 다음 한 걸음을 낸다. 그래서 누가 치우거나 보태도, 밥을 먹고 와도 이어진다
import { cl } from '../tools.js';
import { make as house } from '../house.js';
import { make as hearth } from './hearth.js';
import { bounds, swing } from '../../0-kernel/shape.js';
import { longOf } from '../../0-kernel/cleave.js';
// 걷는 빠르기(m/s) · 하루를 넘긴 뜻은 잊는다(초). 잠정
const PACE = 1.3,
  OLD = 43200,
  /* 불에 올린 것을 가지러 가는 값. 옛 24 */ READY = 24,
  /* 방금 들여다본 것으로 치는 동안(초) */ LOOKED = 60,
  /* 덜 된 것을 본 지 이만큼 안이면 그 사이에 된 것이다(초) · 다 탄 것을 보면 믿는 때를 이만큼 줄인다. 잠정 */ SURE = 1200,
  LATE = 0.3,
  /* 얹을 데를 짚는 여덟 쪽 · 가장자리에서 이만큼 안쪽(m). 잠정 */ RIM = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7071, 0.7071], [0.7071, -0.7071], [-0.7071, 0.7071], [-0.7071, -0.7071]],
  EDGE = 0.15,
  /* 본 수만큼 할 만하다고 여기는 것: 하나 볼 때마다 모르는 몫이 0.62배. 옛 pow6 */ UNSURE = 0.62;
export const make = (C, M, W, X) => {
  const H = house(C, M, W, X, 'make'),
    K = hearth(C, M, W, X),
    { gap, T: Z } = X;
  // 구울 것을 화덕의 어디에 어느 쪽으로 두나 { p, q }: 땔감 곁에 나란히
  const lays = (h, like) => {
    const wide = (k) => ((b) => Math.min(b.hi[0] - b.lo[0], b.hi[2] - b.lo[2]) / 2)(bounds(C.form({ like: k }).boxes)),
      side = wide(like) + 0.05 + Math.max(...Object.keys(C.kinds).filter((k) => C.can(k, 'burn')).map(wide)),
      { p, q } = Z.feed(h, like);
    return { p: [p[0] - h.u[1] * side, p[1] + 0.02, p[2] + h.u[0] * side], q };
  };
  // 결을 따라 쪼개려면 세워 놓는다 { q 놓는 쪽, up 그때 가운데가 떠 있는 높이 }
  const stood = (like) => {
    const g = longOf(C.kinds[like].parts[0]),
      q = swing(g.x, [0, 1, 0]);
    return { q, up: -Math.min(...C.placed({ like }, [0, 0, 0], q).map((b) => b.c[1] - b.e[1])) };
  };
  // 힘을 줄 데 { p, like, at? }. 돌짝에 가는 것은 돌짝을 민다: 손은 그 위에 댄다. 아니면 재료를 친다
  const mark = (aim, k, w, p) => (aim.on ? { p: aim.on, like: k.on, at: aim.p } : { p: p ?? [aim.p[0], aim.p[1] + (aim.up ?? 0), aim.p[2]], like: w.of[0].kind });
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
      /* 불이나 불씨가 살아 있다고 믿는 화덕만. 죽은 불을 살리는 것은 불씨를 지키는 갈래가 한다 */ for (const h of Z.pits(m)) {
        const b = C.first[h.i].p;
        if (!k.fire.includes(h.kind) || theirs(m, h.p) || !Z.alive(m, h)) continue;
        const pot = things(m, (n) => C.kinds[n].opens && C.kinds[n].holds >= 4).find((o) => Math.abs(o.p[0] - b[0]) < 0.35 && Math.abs(o.p[2] - b[2]) < 0.35 && o.p[1] > b[1] + 0.15);
        if (pot) L.push({ p: pot.p, v: pot.like, vi: pot.i, h: h.i });
        else if (w.of.length === 1 && !H.flows(w.of[0].kind)) L.push({ ...lays(h, w.of[0].kind), h: h.i });
      }
    } else if (s.lay && w.of.some((o) => H.flows(o.kind))) {
      /* 섞을 그릇: 넉넉하고 비었거나 하던 것이 든 것 */ const need = w.of.reduce((n, o) => n + (H.flows(o.kind) ? o.n * H.vol(o.kind) * 1000 : 0), 0);
      for (const o of things(m, (n) => C.kinds[n].opens && C.kinds[n].holds >= need * 1.1 && C.kinds[n].holds < 60 && !C.can(n, 'dung')))
        if (!theirs(m, o.p) && !things(m, (n) => C.can(n, 'fire')).some((h) => Math.abs(o.p[0] - h.p[0]) < 0.35 && Math.abs(o.p[2] - h.p[2]) < 0.35)) L.push({ p: o.p, v: o.like, vi: o.i, cup: C.can(o.like, 'wash') ? 0 : 3 });
    } else if (s.sun) {
      for (const o of C.spots) if (o.home === undefined && !o.use && !theirs(m, o.p) && !C.deep(o.p[0], o.p[2]) && m.places.some((q) => H.near(q.p, o.p))) L.push({ p: [o.p[0], C.y(o.p[0], o.p[2]) ?? o.p[1], o.p[2]] });
    } else if (k.on) for (const o of things(m, (n) => n === k.on)) L.push(...rims(o));
    else if (m.house) L.push({ p: m.house.p });
    else L.push({ p: [...m.self.p] });
    const how = k.way === 'split' ? stood(w.of[0].kind) : null;
    return L.map((o) => (how ? { ...o, ...how } : o))
      .filter((o) => !busy(o.p) && idle(m, x, o.p, o.v, w) && !X.sour(m, 'way', o.p))
      .map((o) => [gap(m.self.p, o.p) + (m.house ? gap(m.house.p, o.p) : 0) + (o.cup ?? 0), o])
      .sort((a, b) => a[0] - b[0])[0]?.[1];
  };
  // 넓은 윗면의 가장자리 여덟 데. 가운데는 손이 안 닿는다 { p, on 그것의 자리 }
  const rims = (o) => {
    const b = C.placed(o, o.p, o.q)
      .filter((c) => c.e[0] > 0.2 && c.e[2] > 0.2)
      .sort((a, c) => c.c[1] + c.e[1] - a.c[1] - a.e[1])[0];
    return b ? RIM.map(([x, z]) => ({ p: [b.c[0] + x * (b.e[0] - EDGE), b.c[1] + b.e[1], b.c[2] + z * (b.e[2] - EDGE)], on: o.p })) : [];
  };
  const arm = (m, x, k, o) => H.arm(m, x, k, o.p, o.like, 1, (q) => !theirs(m, q.p));
  const kindOf = (o) => (o.kind ? o.kind : o);
  const many = (m, x, o) => x.stock().reduce((n, s) => (s.like === kindOf(o) && !!s.marks?.soil === !!o.marks?.soil && !theirs(m, s.p) ? n + s.n : n), 0) + m.self.hands.reduce((n, h) => (h.like === kindOf(o) ? n + (h.n ?? 1) : n), 0);
  const chip = (o) => o.marks?.chip;
  // ---- 후보
  const cand = (m, x) => {
    if (!m.craft) return;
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
      if (!(f > 0)) continue;
      f = Math.min(1, f);
      const n = out.n * f,
        gain = same ? (w.of[0].marks.soil ? 1.2 * n : 12) : H.sum(m, x, out.kind, n);
      /* 솜씨를 부리는 즐거움까지 쳐도 손을 대는 수고에 못 미치면 더 볼 것 없다 */ if (gain * z + k.sk * 5 * z <= H.BOTHER) continue;
      const site = sites(m, x, w, { ...k, w: i });
      if (!site) continue;
      const tool = k.J ? arm(m, x, k, mark(site, k, w)) : null;
      if (k.J && !tool) continue;
      const far = w.of.reduce((d, o) => d + (H.at(m, x, site.p, site.v, site.up).N[o.kind] >= o.n * f * 0.9 ? 0 : ((q) => (q ? gap(q.p, site.p) : 0))(H.from(m, x, o.kind)[0])), gap(m.self.p, site.p)),
        min = (k.J ? ((tool.sec * f) / 60) * (1.5 - 0.6 * k.sk) : 5) + far / 40,
        /* 해 본 적 없으면 본 만큼만 믿고, 겁이 많으면 덜 나선다 */ sure = k.n ? 1 : 1 - Array.from({ length: Math.min(12, k.seen ?? 0) }).reduce((u) => u * UNSURE, 1),
        v = gain * k.ok * z * sure + k.sk * 5 * cl(0.5 + gain / 14, 0, 1) * z - (k.n ? 0 : 3 * m.nature.겁) - X.cost(m, far + min, x.dark) - (k.J ? min * 0.015 : 0) - H.BOTHER;
      if (!(v > 0)) continue;
      const aim = { w: i, f, p: site.p, ...(site.q ? { q: site.q } : {}), ...(site.up ? { up: site.up } : {}), ...(site.on ? { on: site.on } : {}), ...(site.v ? { v: site.v, vi: site.vi ?? null } : {}), ...(site.h === undefined ? {} : { h: site.h }), put: {}, t: m.t, g: gain };
      x.add('만들기', v, () => next(m, aim, []), { w: w.name }, site.p, aim);
    }
  };
  // 그 화덕에 불꽃이 오르고 있나. 숯불로는 솥이 익을 만큼 뜨거워지지 않는다
  const burning = (m, i) => Z.fires(m).some((f) => f.pit?.i === i && f.lit > 1);
  // 그 법에 관해 겪은 것을 고쳐 적는다
  const learn = (m, i, d) => (m.craft = { ...m.craft, [i]: { ...m.craft[i], ...d } });
  // ---- 다음 한 걸음
  const next = (m, a0, did) => {
    if (a0.over) return H.over(a0);
    const aim = { ...a0, put: { ...a0.put } },
      w = C.ways[aim.w],
      k = m.craft[aim.w],
      s = steps(w),
      out = w.to[0].kind,
      same = w.of.some((o) => o.kind === out),
      x = { stock: () => X.stock(m) };
    for (const d of did) {
      if (d.how === 'lay' && !d.no && (d.act.to.in?.p ? H.near(d.act.to.in.p, aim.p) : d.act.to.p && H.near(d.act.to.p, aim.p))) {
        const like = d.act.what.like;
        if (like) aim.put[like] = Math.round(((aim.put[like] ?? 0) + (d.n ?? d.left.reduce((n, q) => (q.like === like ? n + q.n : n), 0))) * 1000) / 1000;
        aim.seen = m.t;
      }
      if (d.do === 'force' && !d.no) aim.worked = (aim.worked ?? 0) + d.sec;
    }
    if (m.t - aim.t > OLD) return H.close(m, aim);
    const { N, T, P: S, seen } = H.at(m, x, aim.p, aim.v, aim.up),
      give = (acts) => (acts ? { acts, aim } : null);
    // 다 됐다
    const made = same ? N[out] > 0 && !(N[names(w)[0]] > 0) && Object.keys(aim.put).length : N[out] > 0;
    if (made || aim.done) {
      if (!aim.done) {
        /* 걸린 만큼을 고쳐 믿는다. 방금까지 덜 된 것을 보았으면 지금까지가 걸린 때고, 와 보니 벌써 되어 있었으면 그보다 길지는 않다. 탔으면 탄 만큼 늦은 것이다 */ const late = Math.max(0, ...x.stock().filter((q) => q.like === out && H.near(q.p, aim.p)).map((q) => q.burnt ?? 0)),
          took = m.t - aim.hot;
        learn(m, aim.w, { n: k.n + 1, ok: Math.round((k.ok * 0.8 + 0.2) * 100) / 100, ...(aim.hot && k.sec ? { sec: Math.round((k.sec * 0.9 + (aim.raw && m.t - aim.raw < SURE ? took : Math.min(k.sec, took)) * 0.1) * (1 - LATE * late)) } : {}) });
        aim.done = 1;
      }
      const i = H.held(m, out);
      if (i >= 0 && (!(N[out] > 0) || (m.self.hands[i].n ?? 1) >= H.fist(out))) return give(H.put(m, i));
      if (N[out] > 0 && !H.flows(out) && !H.near(aim.p, m.house?.larder ?? aim.p)) {
        const P = H.walk(m, aim.p, { i: aim.vi ?? undefined });
        return P ? { acts: [...H.drop(m, (h) => h.like === out), ...P, { act: { do: 'join', how: 'grip', what: { p: aim.p, like: out }, n: Math.min(Math.ceil(N[out]), H.fist(out)) } }], aim } : null;
      }
      return {};
    }
    // 망쳤다: 넣은 것은 없고 못 쓸 것이나 재만 있다
    const gone = Object.keys(aim.put).length && names(w).every((q) => !(N[q] > 0)) && Object.keys(N).some((q) => C.can(q, 'trash'));
    if (gone && m.t - (aim.seen ?? 0) > 60) {
      learn(m, aim.w, { ok: Math.round(k.ok * 80) / 100, ...(aim.hot && k.sec ? { sec: Math.round(k.sec * 0.8) } : {}), sour: m.t + 14400 });
      return null;
    }
    /* 넣은 뒤로 그 자리를 다시 보았나. 보았는데 아무것도 없으면 누가 꺼내 간 것이다. 불에 익던 것이었으면 할 일이 끝났다 */ const saw = aim.v ? (aim.vi === null || aim.vi === undefined ? m.more.find((o) => o.n > 0 && o.like === aim.v && H.near(o.p, aim.p))?.t : m.look[aim.vi]?.t) : m.when[C.spot(aim.p)],
      bare = saw > (aim.seen ?? Infinity) && !Object.keys(N).length;
    if (bare && aim.hot) return {};
    /* 힘을 다 들였는데 재료가 그대로 있다 */ for (const d of did) if (d.do === 'force' && !d.no && !d.cut && seen === m.t && N[names(w)[0]] > 0) H.spent(m, aim.w, d);
    // 모자란 재료부터
    for (const [j, o] of w.of.entries()) {
      const key = names(w)[j],
        need = o.n * aim.f,
        /* 어두워 안 보이면 넣은 줄로 안다 */ have = N[key] ?? (m.light < 0.1 || (!bare && !Object.keys(N).length) ? (aim.put[o.kind] ?? 0) : 0);
      if (have >= need * 0.9 - 1e-6) continue;
      const acts = o.marks ? marked(m, x, o, aim) : H.bring(m, x, o.kind, need - have, aim.v ? { in: { p: aim.p, like: aim.v } } : { p: aim.p, q: aim.q }, { ok: (q) => !theirs(m, q.p) && !(q.wet > 0.5 && !o.s?.wet) });
      return give(acts);
    }
    // 힘
    if (k.J && !(k.hot && !hot(m, aim))) {
      const to = mark(aim, k, w, S[names(w)[0]]),
        A = arm(m, x, k, to);
      if (!A) return null;
      const i = A.like === '-' ? -1 : H.held(m, A.like);
      if (A.like !== '-' && i < 0) {
        const P = H.walk(m, A.s.p, A.s);
        return give(P && [...H.drop(m), ...P, { act: { do: 'join', how: 'grip', what: { p: A.s.p, like: A.like }, n: 1 } }]);
      }
      const P = H.walk(m, aim.p, { i: aim.vi ?? undefined });
      return give(P && [...H.drop(m, (h) => h.like === A.like), ...P, { act: { do: 'force', with: A.like === '-' ? null : { hand: 0, like: A.like }, on: to, dir: k.dir, size: cl(1 - ((m.self.g.tired - 45) / 100) * (1.3 - 0.7 * m.nature.부지런), 0.4, 1) }, till: { give: 0 }, for: Math.min(5400, Math.round(k.J / A.v) * 2) }]);
    }
    // 불
    if (k.fire) {
      const h = Z.pits(m).find((q) => q.i === aim.h),
        fire = burning(m, aim.h);
      if (!h) return null;
      if (fire) {
        aim.hot ??= m.t;
        delete aim.light;
      }
      /* 불에 얹어 둔 것이 있으면 불이 꺼졌으리라 여겨도 먼저 들여다본다 */ if (aim.hot && (fire || !(m.t - (seen ?? 0) < LOOKED))) {
        /* 마지막으로 보았을 때 익은 만큼에서 그 뒤로 지난 때를 뺀다. 익은 것이 안 보였으면 불에 얹은 때부터 센다 */ const far = Math.max(0, ...Object.values(T)),
          left = far > 0 ? k.sec * (1 - far) - (m.t - seen) : k.sec - (m.t - aim.hot),
          go = left - gap(m.self.p, aim.p) / PACE;
        if (seen > aim.hot) aim.raw = seen;
        aim.due = m.t + Math.max(0, Math.round(left));
        if (fire && go > 60) return { aim, wait: Math.round(go) };
        /* 때가 됐다. 가서 들여다본다. 방금 보았는데 덜 됐으면 조금 뒤에 다시 */ if (m.t - (aim.peek ?? 0) > 60) {
          const P = H.look(m, aim.p, aim.v ?? w.of[0].kind, aim.vi);
          aim.peek = m.t + Math.round(gap(m.self.p, aim.p) / PACE);
          return give(P && [...P, { act: { do: 'rest' }, for: 3 }]);
        }
        if (fire) return { aim, wait: Math.max(120, Math.round(left)) };
      }
      /* 불꽃이 없으면 올린다. 재를 헤치고 땔감을 넣고 붙는 것을 보기까지는 불씨를 지키는 갈래의 일을 그대로 빌린다 */ const r = K.light(m, aim.light ?? { h: aim.h });
      if (!r) return null;
      return r.acts ? { acts: r.acts, aim: { ...aim, light: r.aim } } : null;
    }
    // 볕
    if (s.sun) {
      aim.hot ??= m.t;
      const left = k.sec * (1 - Math.max(0, ...Object.values(T))) - (T[w.of[0].kind] ? 0 : m.t - aim.hot);
      return { aim, wait: Math.max(600, Math.round(left)) };
    }
    return null;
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
  const hot = (m, aim) => aim.h !== undefined && burning(m, aim.h);
  return {
    born: (m, o) => {
      m.craft = o.craft ?? {};
      m.stew = {}; /* 그릇마다 마지막으로 본 속: { 'x y z': [생김새, …] } */
      m.house = o.house ?? null;
    },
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
