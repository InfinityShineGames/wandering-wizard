// 앎. 겪어서 아는 것(처음 기억의 lived)에 비춰, 눈앞의 것이 무엇과 닮았고 그대로 두거나 무엇을 대면 어떻게 되는지를 안다
// 물건의 이름으로 묻지 않는다. 겉모습이 가장 닮은 겪은 것을 찾고, 그것에 일어나던 일이 이것에도 일어날 줄로 여긴다
// lived { look 겪은 것들의 처음 모습, things 물건끼리, body 내 몸, hands 손으로 되나 }. 어디서 온 것인지는 tools/raise.mjs
// 이만큼도 안 달라진 것은 느끼지 못한다(0 ~ 100). 잠정
const FEEL = 1,
  HOUR = 3600;
// 몇 번 두 배로 하면 이만큼인가. 가장 가까운 온수
const twice = (x) => {
  let n = 0;
  for (; x > 1.415; x /= 2) n++;
  for (; x < 0.708 && n > -9; x *= 2) n--;
  return n;
};
// 겉모습의 낱말: 짜임, 크기(두 배마다), 속이 비었나, 빛깔과 냄새
const words = (g) => {
  const [mat, size, ...more] = g.split(' ');
  return { mat, size: size === 'f' ? null : +size, open: more[0] === 'o', see: more.filter((w) => w && w !== 'o') };
};
export const make = (C, lived) => {
  const L = lived.look.map((l) => ({ ...l, w: words(l.g) })),
    KIN = new Map(),
    SIZE = new Map();
  const mine = (like) => {
    if (SIZE.has(like)) return SIZE.get(like);
    const K = C.kinds[like],
      f = C.form({ like }),
      b = f.boxes.reduce((a, x) => Math.max(a, Math.abs(x.c[0]) + x.e[0], Math.abs(x.c[2]) + x.e[2]), 0.02),
      w = { mat: K.mat, size: K.flows ? null : twice(b), open: !!K.holds, see: K.see ?? [] };
    SIZE.set(like, w);
    return w;
  };
  // 무엇인가가 닮은 만큼 0 ~ 1
  const alike = (a, b) => {
    const both = a.see.filter((x) => b.see.includes(x)).length,
      all = Math.max(a.see.length, b.see.length);
    return 0.4 * (a.mat === b.mat) + 0.2 * (a.size === null || b.size === null ? a.size === b.size : Math.max(0, 1 - Math.abs(a.size - b.size) / 3)) + 0.1 * (a.open === b.open) + 0.3 * (all ? both / all : 1);
  };
  // 지금의 모습이 다른 만큼
  const apart = (a, b) => 0.3 * Math.abs((a.wet ?? 0) - (b.wet ?? 0)) + 0.6 * Math.abs(Math.min(2, a.lit ?? 0) - Math.min(2, b.lit ?? 0)) + 0.2 * Math.abs((a.burnt ?? 0) - (b.burnt ?? 0)) + 0.05 * Math.abs(twice((a.n ?? 1) / (b.n ?? 1)));
  // 겪은 것과 똑같지 않은 것은 저마다 딴것이다. 가장 닮은 겪은 것만큼은 그럴 줄로 여기고, 나머지는 모른다
  // 번호는 생김새와 지금의 모습에서 나온다. 누가 먼저 보았는지와 상관없다 { i 번호, base 가장 닮은 겪은 것, sure 닮은 만큼 0 ~ 1 }
  const NAMES = Object.keys(C.kinds).sort(),
    AT = new Map(NAMES.map((n, i) => [n, i])),
    NEW = new Map();
  const near = (like, s) => {
    const w = mine(like);
    let b = -1,
      sure = 0,
      v = -9;
    L.forEach((q, i) => {
      const a = alike(w, q.w),
        u = a - apart(s, C.kinds[like].flows ? q : { ...q, n: 1 });
      if (u > v + 1e-9) {
        v = u;
        b = i;
        sure = a;
      }
    });
    return { base: b, sure };
  };
  const kin = (o) => {
    const l = o.look ?? {},
      n = C.kinds[o.like].flows ? twice(Math.max(0.1, o.n ?? 1)) : 0,
      s = { wet: Math.round(Math.min(1, l.wet ?? 0) * 4), lit: Math.round(Math.min(2, l.lit ?? 0) * 2), burnt: Math.round(Math.min(1, l.burnt ?? 0) * 5) },
      k = ((((AT.get(o.like) * 5 + s.wet) * 5 + s.lit) * 6 + s.burnt) * 24 + n + 9) | 0;
    if (KIN.has(k)) return KIN.get(k);
    const b = near(o.like, { wet: s.wet / 4, lit: s.lit / 2, burnt: s.burnt / 5, n: n < 0 ? 1 / (1 << -n) : 1 << n }),
      /* 겪어 본 바로 그것 */ r = b.sure > 0.999 ? { i: b.base, ...b, sure: 1 } : { i: L.length + k, ...b };
    KIN.set(k, r);
    return r;
  };
  // 번호에서 다시 찾는다(저장된 앎에는 번호만 있다)
  const of = (i) => {
    if (i < L.length) return { base: i, sure: 1 };
    if (!NEW.has(i)) {
      const k = i - L.length,
        q = Math.floor(k / 24),
        n = (k % 24) - 9,
        r = Math.floor(q / 6),
        t = Math.floor(r / 5);
      NEW.set(i, near(NAMES[Math.floor(t / 5)], { wet: (t % 5) / 4, lit: (r % 5) / 2, burnt: (q % 6) / 5, n: n < 0 ? 1 / (1 << -n) : 1 << n }));
    }
    return NEW.get(i);
  };
  // 물건 줄: 바탕마다
  const OF = new Map(),
    PAIR = new Map(),
    NONE = [],
    ALONE = new Map(),
    ALL = new Map(),
    MADE = new Map();
  for (const r of lived.things) {
    if (r.b === undefined) {
      if (r.sky === '낮') ALONE.set(r.a, r);
      (ALL.get(r.a) ?? ALL.set(r.a, []).get(r.a)).push(r);
      continue;
    }
    (OF.get(r.a) ?? OF.set(r.a, []).get(r.a)).push(r);
    const k = r.a * L.length + r.b;
    (PAIR.get(k) ?? PAIR.set(k, []).get(k)).push(r);
    for (const [at, j] of r.then ?? []) (MADE.get(j) ?? MADE.set(j, []).get(j)).push({ ...r, at });
  }
  // 몸 줄: 한 번에 얼마(삼키기), 한 시간에 얼마(곁에 있기 · 눕기 · 덮기)
  const EAT = new Map(),
    BY = new Map(),
    BARE = new Map(),
    SLEEP = new Map(),
    BRINK = new Map(),
    SELF = [],
    /* 잠든 때(sleeps)는 느낌이 아니다 */ felt = (l) => l.filter((x) => x.what !== 'sleeps'),
    strong = (l) => felt(l).filter((x) => Math.abs((x.rate * x.for) / HOUR) >= FEEL);
  for (const r of lived.body) {
    if (r.pose) {
      BARE.set(r.pose + ' ' + r.sky, Object.fromEntries(felt(r.l).map((x) => [x.what, x.rate])));
      /* 한참 있다가 잠드는 때는 잠이 안 오는 때다 */ if (r.sleep && r.sleep[0] < 7200) SLEEP.set(r.sky, (r.sleep[0] + r.sleep[1]) / 60);
    }
    else if (r.brink) BRINK.set(r.brink, Object.fromEntries(strong(r.l).filter((x) => x.what === 'sick' || x.what === 'hurt').map((x) => [x.what, x.rate])));
    else if (r.do === 'part') SELF.push({ do: 'part', e: Object.fromEntries(strong(r.l).map((x) => [x.what, (x.rate * x.for) / HOUR])) });
    else if (r.do === 'gulp') {
      const e = Object.fromEntries(strong(r.l).map((x) => [x.what, (x.rate * x.for) / HOUR / r.n]));
      if (Object.keys(e).length) EAT.set(r.b, { ...e, sec: r.sec });
    } else {
      const e = strong(r.l);
      if (e.length) (BY.get(r.b) ?? BY.set(r.b, []).get(r.b)).push({ ...(r.gap !== undefined ? { gap: r.gap } : r.under ? { under: 1 } : { over: 1 }), e: Object.fromEntries(e.map((x) => [x.what, x.rate])) });
    }
  }
  const SPAN = {};
  for (const r of lived.body) {
    const k = r.pose ? 'p' : r.brink ? 'x' : r.gap !== undefined ? 'n' : r.under ? 'u' : r.over ? 'o' : r.do === 'gulp' ? 'e' : 's';
    SPAN[k] = Math.max(SPAN[k] ?? 0, k === 's' ? 1 : k === 'e' ? r.n : r.l[0].for / HOUR);
  }
  const NEAR = new Map([...BY].map(([i, L]) => [i, L.filter((o) => o.gap !== undefined).sort((a, b) => a.gap - b.gap)]).filter(([, L]) => L.length));
  // 그대로 두면 몇 분 뒤에 곁에 있는 보람이 없어지나. 딴 모습이 되면 거기서부터 다시 잇는다(불꽃 → 숯 → 재)
  const END = new Map();
  const ends = (i) => {
    if (END.has(i)) return END.get(i);
    END.set(i, Infinity);
    const r = ALONE.get(i),
      e = (r?.l ?? []).filter((x) => x.what === 'gone' || (x.what === 'lit' && x.to === 0)).map((x) => x.after),
      n = r?.then?.at(-1),
      off = (r?.then ?? []).find(([, j]) => NEAR.has(i) && !NEAR.has(j))?.[0],
      v = e.length || off !== undefined ? Math.min(off ?? Infinity, ...e) / 60 : n && n[1] !== i ? n[0] / 60 + ends(n[1]) : Infinity;
    END.set(i, v);
    return v;
  };
  const GRIP = new Map(lived.hands.filter((h) => h.in === undefined).map((h) => [h.a, h.got])),
    KEEP = new Map(lived.hands.filter((h) => h.in !== undefined).map((h) => [h.a + ' ' + h.in, h]));
  // 같은 물건의 같은 모습이면 많고 적음이 달라도 하나로 친다
  const SAME = L.map((q) => L.findIndex((o) => o.g === q.g && (o.wet ?? 0) === (q.wet ?? 0) && (o.lit ?? 0) === (q.lit ?? 0) && (o.burnt ?? 0) === (q.burnt ?? 0)));
  return {
    kin,
    // 겪어 본 것 가운데 가장 닮은 것과, 그것에 비춰 믿는 만큼(닮은 만큼의 제곱. 잠정)
    base: (i) => of(i).base,
    trust: (i) => of(i).sure * of(i).sure,
    /* 많고 적음만 다른 것은 하나로 친다 */ same: (i) => SAME[i] ?? L.length + Math.floor((i - L.length) / 24) * 24 + 9,
    // 삼키면 하나마다 { hunger, thirst, … }
    eats: (i) => EAT.get(of(i).base) ?? null,
    // 아무것도 없이 제 몸으로 하는 것 { do, e 달라지는 만큼 }
    self: () => SELF,
    // 이만큼 떨어져(m) 곁에 있을 때 한 시간에 얼마씩 달라지나. 잰 거리 사이는 이어 세고, 가장 멀리 잰 데의 두 배에서 없어진다
    beside: (i, d) => {
      const L = NEAR.get(of(i).base);
      if (!L || d >= 2 * L.at(-1).gap) return null;
      const k = L.findIndex((o) => o.gap >= d),
        b = k < 0 ? { gap: 2 * L.at(-1).gap, e: {} } : L[k],
        a = k < 0 ? L.at(-1) : k ? L[k - 1] : b,
        w = b.gap > a.gap ? (d - a.gap) / (b.gap - a.gap) : 1,
        e = {};
      for (const n of new Set([...Object.keys(a.e), ...Object.keys(b.e)])) e[n] = (a.e[n] ?? 0) * (1 - w) + (b.e[n] ?? 0) * w;
      return e;
    },
    // 곁에 있어 본 거리들
    gaps: (i) => (NEAR.get(of(i).base) ?? []).map((o) => o.gap),
    // 깔고 누웠을 때(under) · 덮고 누웠을 때(over) 한 시간에 얼마씩
    laid: (i, how) => (BY.get(of(i).base) ?? []).find((o) => o[how])?.e ?? null,
    // 아무것도 없을 때의 몸. 한 시간에 얼마씩
    bare: (pose, sky) => BARE.get(pose + ' ' + sky) ?? (pose === 'go' ? (BARE.get('stand ' + sky) ?? {}) : {}),
    // 느낌 g 가 끝까지 가 있을 때 한 시간에 더 앓고 다치는 만큼
    brink: (g) => BRINK.get(g) ?? null,
    // 겪어 잴 때 한 번에 한 만큼: 삼킨 것은 하나(1kg), 있은 것은 시간
    span: (k) => SPAN[k] ?? 1,
    // 누우면 잠들어 깰 때까지의 분. 잠이 안 오는 때면 0
    sleeps: (sky) => SLEEP.get(sky) ?? 0,
    ends: (i) => ends(of(i).base),
    // 그대로 두면
    alone: (i) => ALONE.get(of(i).base)?.l ?? [],
    // 아무것도 안 대도 되던 모습인가
    ages: (i, j) => (ALL.get(of(i).base) ?? NONE).some((r) => (r.then ?? []).some(([, q]) => q === of(j).base)),
    // i 에 j 를 댔을 때의 줄들
    pair: (i, j) => PAIR.get(of(i).base * L.length + of(j).base) ?? NONE,
    // 이것에 무엇을 댔을 때의 줄들
    lines: (i) => OF.get(of(i).base) ?? [],
    // 이런 것이 되던 줄들 { a, b, put, at 몇 초 뒤에 }
    made: (i) => MADE.get(of(i).base) ?? [],
    // 곁에 있거나 삼키면 느낌 g 를 줄이는 것들
    all: () => L.keys(),
    grips: (i) => GRIP.get(of(i).base) === 1,
    keeps: (i, j) => KEEP.get(of(i).base + ' ' + of(j).base) ?? null,
  };
};
