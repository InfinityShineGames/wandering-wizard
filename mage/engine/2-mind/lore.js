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
// 눈이 가르는 만큼으로 어림한 모습. wet 넷 · burnt 셋 · thin toast foul 둘로 가르고, 빛깔은 열로 가른다. hue 그것의 본디 빛깔
const CUT = { wet: 4, burnt: 3, thin: 2, toast: 2, foul: 2 },
  tenth = (c) => c && c.map((v) => Math.round(v * 10) / 10);
export const rough = (l, hue) => ({ ...Object.fromEntries(Object.entries(CUT).map(([k, n]) => [k, Math.round(Math.min(1, l?.smell?.[k] ?? l?.[k] ?? 0) * n) / n])), lit: Math.min(2, l?.lit ?? 0), steam: l?.steam ? 1 : 0, hue: tenth(l?.hue ?? hue ?? null) });
// 두 모습이 다른 만큼. 겪을 때(raise)도 떠올릴 때도 이 자 하나로 잰다. 불빛이 나면 제 빛깔은 안 보인다. 무게는 잠정
export const apart = (a, b) => 0.4 * Math.abs(a.wet - b.wet) + 0.6 * Math.abs(a.lit - b.lit) + 0.2 * (Math.abs(a.burnt - b.burnt) + Math.abs(a.thin - b.thin) + Math.abs(a.toast - b.toast)) + 0.3 * Math.abs(a.foul - b.foul) + 0.1 * Math.abs(a.steam - b.steam) + (a.hue && b.hue && !a.lit && !b.lit ? 0.5 * a.hue.reduce((s, v, i) => s + Math.abs(v - b.hue[i]), 0) : 0);
/* 흐르는 것의 많고 적음이 다른 만큼. 무엇을 떠올릴지에만 쓴다: 많다고 딴것이 되지는 않는다 */ export const many = (a, b) => 0.05 * Math.abs(twice((a ?? 1) / (b ?? 1)));
/* 이만큼까지는 같은 모습으로 친다. 잠정 */ export const CLOSE = 0.08;
// 겪은 하늘들. 하늘은 이름이 아니라 지각이 준 양들이다. 칸의 이름을 모른 채, 겪은 것들이 서로 벌어진 만큼을 자로 삼아 견준다
// 지금 하늘이 겪은 하늘들과 닮은 몫 [[몇째, 0 ~ 1], …](더하면 1, 많은 것부터). 가까울수록 거리의 제곱만큼 더 든다
export const skiesOf = (S) => {
  const names = [...new Set(S.flatMap((o) => Object.keys(o)))].sort(),
    wide = names.map((n) => Math.max(...S.map((o) => o[n] ?? 0)) - Math.min(...S.map((o) => o[n] ?? 0)));
  const far = (a, b) => names.reduce((s, n, i) => (wide[i] > 1e-9 ? s + ((((a[n] ?? 0) - (b[n] ?? 0)) / wide[i]) * ((a[n] ?? 0) - (b[n] ?? 0))) / wide[i] : s), 0);
  const share = (sky) => {
    const w = S.map((o) => 1 / (1e-6 + far(sky, o))),
      all = w.reduce((a, b) => a + b, 0);
    return w.map((x, i) => [i, x / all]).filter(([, x]) => x > 0.01).sort((a, b) => b[1] - a[1] || a[0] - b[0]).map(([i, x], _, L) => [i, x / L.reduce((s, q) => s + q[1], 0)]);
  };
  return { far, share };
};
// 겉모습의 낱말: 짜임, 크기(두 배마다), 속이 비었나, 빛깔과 냄새
const words = (g) => {
  const [mat, size, ...more] = g.split(' ');
  return { mat, size: size === 'f' ? null : +size, open: more[0] === 'o', see: more.filter((w) => w && w !== 'o') };
};
export const make = (C, lived) => {
  const KIN = new Map(),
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
  /* 겪은 것도 지금 눈이 가르는 낱말로 다시 본다. 이 땅에 없는 것이면 겪은 때의 낱말로 */ const L = lived.look.map((l) => ({ ...l, w: C.kinds[l.like] ? mine(l.like) : words(l.g), r: rough(l, C.kinds[l.like]?.hue) }));
  // 무엇인가가 닮은 만큼 0 ~ 1
  const alike = (a, b) => {
    const both = a.see.filter((x) => b.see.includes(x)).length,
      all = Math.max(a.see.length, b.see.length);
    return 0.4 * (a.mat === b.mat) + 0.2 * (a.size === null || b.size === null ? a.size === b.size : Math.max(0, 1 - Math.abs(a.size - b.size) / 3)) + 0.1 * (a.open === b.open) + 0.3 * (all ? both / all : 1);
  };
  // 겪은 것과 똑같지 않은 것은 저마다 딴것이다. 가장 닮은 겪은 것만큼은 그럴 줄로 여기고, 나머지는 모른다. 모습이 멀어질수록 덜 믿는다
  // 번호는 생김새와 지금의 모습에서 나온다. 누가 먼저 보았는지와 상관없고, 번호만으로 다시 찾을 수 있다 { i 번호, base 가장 닮은 겪은 것, sure 닮은 만큼 0 ~ 1 }
  const NAMES = Object.keys(C.kinds).sort(),
    AT = new Map(NAMES.map((n, i) => [n, i])),
    NEW = new Map(),
    /* 번호의 칸 [무엇, 몇 가지]. 빛깔은 0 본디 · 1 + 빨강 초록 파랑 열한 칸씩, n 은 두 배마다 여덟에 하나부터 이백쉰여섯까지 */ PLACE = [...Object.entries(CUT).map(([k, n]) => [k, n + 1]), ['lit', 3], ['steam', 2], ['hue', 1332], ['n', 12]];
  /* 마음은 번호에 백만을 곱해 거리와 함께 적는다. 그 셈이 정수로 남아야 한다 */ if (NAMES.length * PLACE.reduce((s, [, n]) => s * n, 1) > 9e9) throw new Error('물건의 이름이 너무 많아 모습의 번호를 매길 수 없다: ' + NAMES.length);
  const near = (like, l) => {
    const w = mine(like),
      s = rough(l, C.kinds[like].hue);
    let b = -1,
      sure = 0,
      v = -9;
    L.forEach((q, i) => {
      const a = alike(w, q.w),
        d = apart(s, q.r),
        u = a - d - (C.kinds[like].flows ? many(l.n, q.n) : 0);
      if (u > v + 1e-9) {
        v = u;
        b = i;
        sure = Math.max(0, a - (d > CLOSE + 1e-9 ? d - CLOSE : 0));
      }
    });
    return { base: b, sure };
  };
  const kin = (o) => {
    const l = o.look ?? {},
      s = rough(l),
      n = C.kinds[o.like].flows ? Math.min(8, twice(Math.max(0.1, o.n ?? 1))) : 0,
      code = { ...Object.fromEntries(Object.entries(CUT).map(([k, m]) => [k, Math.round(s[k] * m)])), lit: s.lit, steam: s.steam, hue: s.hue ? 1 + s.hue.reduce((v, x) => v * 11 + Math.round(x * 10), 0) : 0, n: n + 3 },
      k = PLACE.reduce((v, [f, m]) => v * m + code[f], AT.get(o.like));
    if (KIN.has(k)) return KIN.get(k);
    const b = seen(k),
      /* 겪어 본 바로 그것 */ r = b.sure > 0.999 ? { i: b.base, ...b, sure: 1 } : { i: L.length + k, ...b };
    KIN.set(k, r);
    return r;
  };
  // 번호에서 다시 본다(저장된 앎에는 번호만 있다)
  const seen = (k) => {
    if (!NEW.has(k)) {
      const c = {};
      let v = k;
      for (let j = PLACE.length - 1; j >= 0; j--) {
        c[PLACE[j][0]] = v % PLACE[j][1];
        v = Math.floor(v / PLACE[j][1]);
      }
      const l = { lit: c.lit, steam: c.steam, n: (1 << c.n) / 8 };
      for (const f in CUT) l[f] = c[f] / CUT[f];
      if (c.hue) l.hue = [Math.floor((c.hue - 1) / 121), Math.floor((c.hue - 1) / 11) % 11, (c.hue - 1) % 11].map((x) => x / 10);
      NEW.set(k, near(NAMES[v], l));
    }
    return NEW.get(k);
  };
  const of = (i) => (i < L.length ? { base: i, sure: 1 } : seen(i - L.length));
  // 물건 줄: 바탕마다
  const OF = new Map(),
    PAIR = new Map(),
    NONE = [],
    ALL = new Map(),
    MADE = new Map();
  for (const r of lived.things) {
    if (r.b === undefined) {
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
    /* 삼킨 뒤에 마저 오는 것 */ LATE = new Map(),
    /* 해 보니 되더라 · 안 되더라 */ CAN = new Map(),
    BY = new Map(),
    BARE = new Map(),
    SLEEP = new Map(),
    BRINK = new Map(),
    SELF = [],
    /* 잠든 때(sleeps)는 느낌이 아니다 */ felt = (l) => l.filter((x) => x.what !== 'sleeps'),
    strong = (l) => felt(l).filter((x) => Math.abs((x.rate * x.for) / HOUR) >= FEEL),
    /* 하나마다 달라지는 만큼 */ each = (l, n) => Object.fromEntries(strong(l).map((x) => [x.what, (x.rate * x.for) / HOUR / n]));
  /* 옛 이름으로 묻는 것은 그 이름에 가장 가까운 겪은 하늘로. 마음이 몇째로 묻게 되면 지운다 */ const OLD = lived.skies ? ((f) => ({ 낮: f((o) => (o.light ?? 0) - (o.rain ?? 0)), 밤: f((o) => -(o.light ?? 0) - (o.rain ?? 0)), 비: f((o) => (o.rain ?? 0) + (o.light ?? 0) / 10) }))((g) => lived.skies.map((o, i) => [g(o.sky), i]).sort((a, b) => b[0] - a[0])[0][1]) : {},
    named = (sky) => OLD[sky] ?? sky;
  for (const r of lived.body) {
    if (r.b !== undefined && r.gap === undefined) CAN.set(r.b + ' ' + (r.do ?? (r.under ? 'under' : 'over')), !r.no);
    if (r.no) continue;
    if (r.pose) {
      BARE.set(r.pose + ' ' + r.sky, Object.fromEntries(felt(r.l).map((x) => [x.what, x.rate])));
      /* 한참 있다가 잠드는 때는 잠이 안 오는 때다 */ if (r.sleep && r.sleep[0] < 7200) SLEEP.set(r.sky, (r.sleep[0] + r.sleep[1]) / 60);
    }
    /* 앓거나 다친 채로 누워 있으면 저절로 낫는 빠르기는 누운 밤의 몸에 */ else if (r.heal) {
      for (const [k, e] of BARE) if (k.startsWith('lie ')) for (const x of r.l) if (x.what === r.heal) e[x.what] = x.rate;
    } else if (r.brink) BRINK.set(r.brink, Object.fromEntries(strong(r.l).filter((x) => x.what === 'sick' || x.what === 'hurt').map((x) => [x.what, x.rate])));
    else if (r.do === 'part') SELF.push({ do: 'part', e: Object.fromEntries(strong(r.l).map((x) => [x.what, (x.rate * x.for) / HOUR])) });
    else if (r.do === 'gulp') {
      const e = each(r.l, r.n),
        z = each(r.late ?? [], r.n);
      if (Object.keys(e).length) EAT.set(r.b, { ...e, sec: r.sec });
      if (Object.keys(z).length) LATE.set(r.b, z);
    } else {
      const e = strong(r.l);
      if (e.length) (BY.get(r.b) ?? BY.set(r.b, []).get(r.b)).push({ ...(r.gap !== undefined ? { gap: r.gap } : r.under ? { under: 1 } : { over: 1 }), e: Object.fromEntries(e.map((x) => [x.what, x.rate])) });
    }
  }
  // 줄마다 몇 판을 겪은 것인가. 열쇠는 마음이 앎을 적는 그대로다
  const RUNS = new Map();
  for (const r of lived.body) if (!r.no) RUNS.set(r.pose ? `p ${r.pose} ${r.sky}` : r.brink ? `x ${r.brink}` : r.heal ? `h ${r.heal}` : r.gap !== undefined ? `n ${r.b} ${r.gap}` : r.under ? `u ${r.b}` : r.over ? `o ${r.b}` : r.do === 'gulp' ? `e ${r.b}` : `s ${r.do}`, r.runs ?? 1);
  const SPAN = {};
  for (const r of lived.body) {
    if (r.no || !r.l.length) continue;
    const k = r.pose ? 'p' : r.brink || r.heal ? 'x' : r.gap !== undefined ? 'n' : r.under ? 'u' : r.over ? 'o' : r.do === 'gulp' ? 'e' : 's';
    SPAN[k] = Math.max(SPAN[k] ?? 0, k === 's' ? 1 : k === 'e' ? r.n : r.l[0].for / HOUR);
  }
  const NEAR = new Map([...BY].map(([i, L]) => [i, L.filter((o) => o.gap !== undefined).sort((a, b) => a.gap - b.gap)]).filter(([, L]) => L.length));
  // 하늘 줄. 땅마다 여러 날을 살아 본 하늘과, 시각마다 하늘이 어땠던 몫
  const SKY = lived.skies ?? [{ sky: { light: 1 } }],
    HOURS = lived.hours ?? Array.from({ length: 24 }, () => [[0, 1]]),
    { share } = skiesOf(SKY.map((o) => o.sky)),
    MIX = new Map(),
    skyOf = (sky) => {
      if (!sky) return HOURS.flat().reduce((L, [i, x]) => (((L.find((q) => q[0] === i) ?? L[L.push([i, 0]) - 1])[1] += x / 24), L), []).sort((a, b) => b[1] - a[1] || a[0] - b[0]);
      const k = JSON.stringify(sky);
      if (!MIX.has(k)) {
        if (MIX.size > 500) MIX.clear();
        MIX.set(k, share(sky));
      }
      return MIX.get(k);
    },
    /* 여느 하늘: 가장 자주 있던 것 */ USUAL = skyOf(null)[0][0],
    /* 그 하늘에서 홀로 둔 줄. 그 하늘에서 겪지 않았으면 여느 때의 것 */ alone = (i, s) => {
      const L = (ALL.get(i) ?? NONE).filter((r) => r.b === undefined);
      return L.find((r) => r.sky === s) ?? L.find((r) => r.sky === USUAL) ?? L[0];
    };
  // 그대로 두면 몇 분 뒤에 곁에 있는 보람이 없어지나. 딴 모습이 되면 거기서부터 다시 잇는다(불꽃 → 숯 → 재)
  const END = new Map();
  const ends = (i, s) => {
    const at = i + ' ' + s;
    if (END.has(at)) return END.get(at);
    END.set(at, Infinity);
    const r = alone(i, s),
      e = (r?.l ?? []).filter((x) => x.what === 'gone' || (x.what === 'lit' && x.to === 0)).map((x) => x.after),
      n = r?.then?.at(-1),
      off = (r?.then ?? []).find(([, j]) => NEAR.has(i) && !NEAR.has(j))?.[0],
      v = e.length || off !== undefined ? Math.min(off ?? Infinity, ...e) / 60 : n && n[1] !== i ? n[0] / 60 + ends(n[1], s) : Infinity;
    END.set(at, v);
    return v;
  };
  const GRIP = new Map(lived.hands.filter((h) => h.in === undefined).map((h) => [h.a, h.got])),
    KEEP = new Map(lived.hands.filter((h) => h.in !== undefined).map((h) => [h.a + ' ' + h.in, h]));
  // 같은 물건의 같은 모습이면 많고 적음이 달라도 하나로 친다
  const SAME = L.map((q) => L.findIndex((o) => o.g === q.g && apart(o.r, q.r) < 1e-9));
  return {
    kin,
    // 겪어 본 것 가운데 가장 닮은 것과, 그것에 비춰 믿는 만큼(닮은 만큼의 제곱. 잠정)
    base: (i) => of(i).base,
    /* a 0 ~ 1 하나 아는 것을 닮은 것으로 이어 보는 만큼(docs/NATURE.md 의 응용력). 똑같은 것과 아주 딴것에서는 누구나 같다 */ trust: (i, a = 0.5) => ((s) => s * s * (1 + (2 * a - 1) * (1 - s)))(of(i).sure),
    /* 많고 적음만 다른 것은 하나로 친다 */ same: (i) => SAME[i] ?? L.length + Math.floor((i - L.length) / 12) * 12 + 3,
    // 삼키면 하나마다 { hunger, thirst, … }
    eats: (i) => EAT.get(of(i).base) ?? null,
    // 삼키고 한 시간이 지난 뒤부터 여섯 시간까지 하나마다 마저 달라지는 만큼 { hunger, … }
    late: (i) => LATE.get(of(i).base) ?? null,
    // 해 보니 되더라 true · 안 되더라 false · 해 본 적 없다 null. what gulp 삼키기 · under 깔고 눕기 · over 덮고 눕기
    can: (i, what) => CAN.get(of(i).base + ' ' + what) ?? null,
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
    bare: (pose, sky) => BARE.get(pose + ' ' + named(sky)) ?? (pose === 'go' ? (BARE.get('stand ' + named(sky)) ?? {}) : {}),
    // 느낌 g 가 끝까지 가 있을 때 한 시간에 더 앓고 다치는 만큼
    brink: (g) => BRINK.get(g) ?? null,
    // 그 앎은 몇 판을 겪은 것인가. 겪은 적이 없으면 0. 닮은 것에 비춰 아는 것은 그 닮은 것의 판수다. 열쇠 「e 3」 「l e 3」 「n 3 0.4」 「p lie 2」 …
    times: (key) => {
      const [k, a, b] = (key.startsWith('l ') ? key.slice(2) : key).split(' ');
      if (k === 'p') return RUNS.get(`p ${a} ${named(b)}`) ?? 0;
      const i = 'enuo'.includes(k) ? of(+a).base : a;
      return Math.max(0, ...[RUNS.get(b === undefined ? `${k} ${i}` : `${k} ${i} ${b}`), ...(k === 'n' ? (NEAR.get(i) ?? []).map((o) => RUNS.get(`n ${i} ${o.gap}`)) : [])].filter((x) => x !== undefined));
    },
    // 겪어 잴 때 한 번에 한 만큼: 삼킨 것은 하나(1kg), 있은 것은 시간
    span: (k) => SPAN[k] ?? 1,
    // 누우면 잠들어 깰 때까지의 분. 잠이 안 오는 때면 0
    sleeps: (sky) => SLEEP.get(named(sky)) ?? 0,
    // s 몇째 하늘에서. 안 대면 여느 하늘에서
    ends: (i, s = USUAL) => ends(of(i).base, s),
    // 그대로 두면
    alone: (i, s = USUAL) => alone(of(i).base, s)?.l ?? [],
    // 겪은 하늘들 [지각이 준 양들, …] · 지금 하늘이 그것들과 닮은 몫 · 그 시각에 하늘이 어땠던 몫 [[몇째, 몫], …]
    skies: SKY.map((o) => o.sky),
    // 겪은 것들의 처음 모습. 번호를 사람이 읽을 말로 풀 때만 쓴다(tools/why.mjs)
    looks: lived.look,
    skyOf,
    hour: (h) => HOURS[((Math.floor(h) % 24) + 24) % 24],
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
