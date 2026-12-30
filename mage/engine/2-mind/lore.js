// 앎. 겪어서 아는 것(처음 기억의 lived)에 비춰, 눈앞의 것이 무엇과 닮았고 그대로 두거나 무엇을 대면 어떻게 되는지를 안다
// 물건의 이름으로 묻지 않는다. 겉모습이 가장 닮은 겪은 것을 찾고, 그것에 일어나던 일이 이것에도 일어날 줄로 여긴다
// lived { look 겪은 것들의 처음 모습, things 물건끼리, body 내 몸, hands 손으로 되나 }. 어디서 온 것인지는 tools/raise.mjs
import { hash } from '../0-kernel/rand.js';
// 이만큼도 안 달라진 것은 느끼지 못한다(0 ~ 100). 잠정
const FEEL = 1,
  HOUR = 3600,
  /* 드문 하늘의 뒤를 짐작할 때 섞는 여느 때(판). 잠정 */ SCANT = 1;
// 몇 번 두 배로 하면 이만큼인가. 가장 가까운 온수
const twice = (x) => {
  let n = 0;
  for (; x > 1.415; x /= 2) n++;
  for (; x < 0.708 && n > -9; x *= 2) n--;
  return n;
};
// 눈과 코가 준 모습을 칸마다 수로 편다. 칸의 이름을 모른다: 수면 한 눈금(넷에 하나)으로 어림하고, 수의 줄(빛깔)이나 이름 붙은 수들(냄새)이면 칸 여럿이고, 그 밖의 것(속에 든 것, 감긴 끈)은 있나 없나다
// 안 적힌 칸은 그것이 본디 지닌 값(kind 의 같은 칸)이거나 없는 것이다. 무엇인가(g · like · shape · marks)와 얼마나 많은가(n)와 몇 손으로 쥐었나(with)와 언제 봤나(t)와 속을 못 봤나(deep)와 얼마나 거칠게 봤나(r)와 무엇에 비춰 아나(via)는 모습이 아니다
const STEP = 4,
  /* 겪어서 무게를 알기 앞에는 어느 칸이든 하나만큼 다르면 이만큼 다른 것이다. 잠정 */ WEIGH = 0.3,
  BESIDE = new Set(['g', 'like', 'n', 'via', 'shape', 'marks', 'with', 't', 'deep', 'r']),
  row = (x) => Array.isArray(x) && x.length > 0 && x.every((v) => typeof v === 'number'),
  /* 칸 하나를 수의 칸들로 [[이름, 수], …] */ spread = (n, v) => (typeof v === 'number' ? [[n, v]] : row(v) ? v.map((x, i) => [n + '.' + i, x]) : v && typeof v === 'object' && !Array.isArray(v) ? Object.entries(v).flatMap(([k, x]) => spread(n + '.' + k, x)) : [[n, null]]);
export const rough = (l, kind) => {
  const o = {},
    set = (n, v) => {
      for (const [k, x] of spread(n, v)) o[k] = x === null ? 1 : Math.round(x * STEP) / STEP;
    };
  for (const n in kind) if (row(kind[n])) set(n, kind[n]);
  for (const n in l) if (!BESIDE.has(n)) set(n, l[n]);
  return o;
};
// 지각한 두 가지가 다른 만큼. 겪을 때(raise)도 떠올릴 때도, 물건의 모습도 하늘도 이 자 하나로 잰다. 새 칸이 생겨도 저절로 든다
// W { 칸: 무게 } 그 칸이 하나만큼 다를 때 일이 얼마나 다르더라(weigh). 겪은 것들에서 그 칸이 달랐던 적이 없으면 모르는 칸이다
// 얼마나 있나와 있나 없나는 딴 일이다: 큰불과 숯불은 둘 다 데지만 안 붙은 것은 안 덴다. 있고 없고의 무게(칸?)도 겪은 것에서만 센다. 센 적이 없으면 얼마나로만 견준다
const BE = '?',
  /* 한쪽에만 있나 */ only = (u, v) => (!u !== !v ? 1 : 0);
export const apart = (a, b, W = {}) => {
  let d = 0;
  for (const n in a) d += (W[n] ?? WEIGH) * Math.abs(a[n] - (b[n] ?? 0)) + (W[n + BE] ?? 0) * only(a[n], b[n]);
  for (const n in b) if (a[n] === undefined) d += (W[n] ?? WEIGH) * Math.abs(b[n]) + (W[n + BE] ?? 0) * only(0, b[n]);
  return d;
};
// 칸마다의 무게를 겪은 것에서 센다. L [{ x 지각한 칸들, y 그때 된 일들 { 일: 얼마나 }, g 같은 것끼리만 견준다 }]
// 두 겪음의 일이 다른 만큼(0 같다 ~ 1 딴판)이 칸들의 다른 만큼으로 가장 잘 맞게. 무게는 0 아래로 안 내려간다
// 일마다 겪은 가장 큰 것을 1로 친다. 늘 같던 일은 아무것도 가르지 못하므로 안 센다
export const weigh = (L) => {
  const cols = [...new Set(L.flatMap((o) => Object.keys(o.x)))].sort(),
    /* 있을 때마다 같은 만큼이던 칸은 있나 없나가 얼마나와 같은 말이다. 두 번 세지 않는다 */ sorts = cols.filter((n) => new Set(L.map((o) => o.x[n]).filter(Boolean)).size > 1),
    names = [...cols, ...sorts.map((n) => n + BE)],
    TOP = new Map([...new Set(L.flatMap((o) => Object.keys(o.y)))].map((n) => ((V) => [n, Math.max(...V) - Math.min(...V) < 1e-9 ? 0 : Math.max(...V.map(Math.abs))])(L.map((o) => o.y[n] ?? 0))).filter(([, v]) => v)),
    P = [];
  for (let i = 0; i < L.length; i++)
    for (let j = i + 1; j < L.length; j++) {
      const a = L[i],
        b = L[j];
      if (a.g !== b.g) continue;
      let off = 0,
        all = 0;
      for (const n of new Set([...Object.keys(a.y), ...Object.keys(b.y)])) {
        if (!TOP.has(n)) continue;
        const u = (a.y[n] ?? 0) / TOP.get(n),
          v = (b.y[n] ?? 0) / TOP.get(n);
        off += Math.abs(u - v);
        all += Math.max(Math.abs(u), Math.abs(v));
      }
      if (all > 1e-9) P.push([[...cols.map((n) => Math.abs((a.x[n] ?? 0) - (b.x[n] ?? 0))), ...sorts.map((n) => only(a.x[n], b.x[n]))], Math.min(1, off / all)]);
    }
  const w = names.map((_, k) => (k < cols.length ? WEIGH : 0)),
    left = P.map(([x, d]) => d - x.reduce((s, v, k) => s + v * w[k], 0)),
    size = names.map((_, k) => P.reduce((s, [x]) => s + x[k] * x[k], 0));
  /* 칸 하나씩 돌아가며 맞춘다 */ for (let r = 0; r < 60; r++)
    for (let k = 0; k < w.length; k++) {
      if (size[k] < 1e-9) continue;
      const v = Math.max(0, w[k] + P.reduce((s, [x], i) => s + x[k] * left[i], 0) / size[k]),
        d = v - w[k];
      if (!d) continue;
      P.forEach(([x], i) => (left[i] -= x[k] * d));
      w[k] = v;
    }
  return Object.fromEntries(names.flatMap((n, k) => (size[k] < 1e-9 ? [] : [[n, Math.round(w[k] * 1e4) / 1e4]])));
};
/* 한 눈금만큼 다른 것. 이만큼까지는 같은 모습으로 친다 */ export const NOTCH = WEIGH / STEP;
/* 흐르는 것의 많고 적음이 다른 만큼. 무엇을 떠올릴지에만 쓴다: 많다고 딴것이 되지는 않는다 */ export const many = (a, b) => 0.05 * Math.abs(twice((a ?? 1) / (b ?? 1)));
/* 이만큼 다른 것을 얼마나 믿나 0 ~ 1. 물건도 하늘도 같다: 한 눈금까지는 다 믿고, 멀수록 덜 */ export const trusting = (d) => Math.max(0, Math.min(1, 1 - (d > NOTCH + 1e-9 ? d - NOTCH : 0)));
// 겪은 하늘들. 하늘은 이름이 아니라 지각이 준 양들이고, 물건의 모습과 같은 자(apart)로 견준다
// 지금 하늘은 가장 닮은 하늘이다. 겪은 두 하늘 사이에 있으면 가까운 만큼씩 둘이다. 겪은 것들 바깥의 하늘은 가장 닮은 끝의 것이고, 벗어난 만큼은 모른다(sure)
export const skiesOf = (S, W) => {
  const names = [...new Set(S.flatMap((o) => Object.keys(o)))],
    far = (a, b) => apart(a, b, W),
    mid = (a, b, u) => Object.fromEntries(names.map((n) => [n, (a[n] ?? 0) * (1 - u) + (b[n] ?? 0) * u]));
  const seat = (sky) => {
    let best = { d: Infinity, i: 0, j: 0, u: 0 };
    S.forEach((o, i) => {
      const d = far(sky, o);
      if (d < best.d - 1e-9) best = { d, i, j: i, u: 0 };
    });
    const { i } = best;
    /* 가장 닮은 것에서 딴 하늘 쪽으로 스무 걸음에 나눠 옮겨 가며, 더 닮아지는 데까지 */ S.forEach((o, j) => {
      if (j !== i) for (let k = 1; k <= 20; k++) {
        const d = far(sky, mid(S[i], o, k / 20));
        if (d < best.d - 1e-9) best = { d, i, j, u: k / 20 };
      }
    });
    return best;
  };
  const share = (sky) => {
    const { i, j, u } = seat(sky);
    return u ? [[i, 1 - u], [j, u]].filter(([, w]) => w > 0).sort((a, b) => b[1] - a[1] || a[0] - b[0]) : [[i, 1]];
  };
  return { far, share, sure: (sky) => trusting(seat(sky).d) };
};
// 겉모습의 낱말: 짜임, 크기(두 배마다), 속이 비었나, 빛깔과 냄새
const words = (g) => {
  const [mat, size, ...more] = g.split(' ');
  return { mat, size: size === 'f' ? null : +size, open: more[0] === 'o', see: more.filter((w) => w && w !== 'o') };
};
// 그 세계의 사람들이 처음부터 그렇다고 여기는 것. 참이든 거짓이든 겪은 것과 똑같이 놓인다: 그 뒤로 살며 맞으면 굳고 틀리면 풀린다
// tales [{ like, look 겉모습, do 'gulp' | gap | under | over, l [{ what, rate, for }], runs 몇 번 겪은 만큼 }]. 적힌 느낌만 바꾸고 나머지는 겪은 대로 둔다
const told = (C, lived) => {
  const T = C.tales ?? [];
  if (!T.length) return lived;
  const body = lived.body.map((r) => ({ ...r }));
  for (const { like, look, l, runs, ...how } of T) {
    const K = C.kinds[like],
      x = rough(look, K),
      b = lived.look.map((q, i) => [q.like === like ? apart(rough(q, K), x, lived.weigh?.look) : Infinity, i]).sort((p, q) => p[0] - q[0] || p[1] - q[1])[0];
    if (!(b?.[0] < Infinity)) throw new Error('처음 기억에 없는 것에 대한 이야기: ' + like);
    let r = body.find((q) => q.b === b[1] && Object.entries(how).every(([n, v]) => q[n] === v));
    if (!r) body.push((r = { b: b[1], ...how, l: [] }));
    if (r.no) delete r.no;
    r.l = [...r.l.filter((q) => !l.some((z) => z.what === q.what)), ...l];
    if (runs) r.runs = runs;
    if (r.do === 'gulp') r.n ??= 1;
  }
  return { ...lived, body };
};
export const /* 겪어 본 데가 없는 것의 거리의 칸(m) */ AWAY = [0.4, 0.8, 1.6];
export const /* 이 안이면 몸에 닿은 것이다(m). 데는 것도 배기는 것도 닿아야 난다. 가장 가까이 떨어져 본 데의 넷에 하나. 잠정 */ TOUCHES = AWAY[0] / 4;
/* 겪어 본 가장 먼 틈의 두 배까지는 조금은 미치는 줄로 여긴다 */ export const farOf = (gap) => (gap ? 2 * gap : TOUCHES);
export const make = (C, raw) => {
  const lived = told(C, raw);
  const /* 칸마다의 무게: 물건의 모습과 하늘 */ { look: WL, sky: WS } = lived.weigh ?? {},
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
  /* 겪은 것도 지금 눈이 가르는 낱말로 다시 본다. 이 땅에 없는 것이면 겪은 때의 낱말로 */ const L = lived.look.map((l) => ({ ...l, w: C.kinds[l.like] ? mine(l.like) : words(l.g), r: rough(l, C.kinds[l.like]) }));
  // 무엇인가가 닮은 만큼 0 ~ 1
  const alike = (a, b) => {
    const both = a.see.filter((x) => b.see.includes(x)).length,
      all = Math.max(a.see.length, b.see.length);
    return 0.4 * (a.mat === b.mat) + 0.2 * (a.size === null || b.size === null ? a.size === b.size : Math.max(0, 1 - Math.abs(a.size - b.size) / 3)) + 0.1 * (a.open === b.open) + 0.3 * (all ? both / all : 1);
  };
  // 겪은 것과 똑같지 않은 것은 저마다 딴것이다. 가장 닮은 겪은 것만큼은 그럴 줄로 여기고, 나머지는 모른다. 모습이 멀어질수록 덜 믿는다
  // 번호는 생김새와 지금의 모습에서 나온다. 누가 먼저 보았는지와 상관없고, 번호만으로 다시 찾을 수 있다 { i 번호, base 가장 닮은 겪은 것, sure 닮은 만큼 0 ~ 1 }
  const NAMES = Object.keys(C.kinds).sort(),
    NEW = new Map(),
    LIST = new Set(lived.look.flatMap((l) => Object.entries(l).flatMap(([n, v]) => spread(n, v)).filter(([, x]) => x === null).map(([n]) => n))),
    /* 번호의 칸 [무엇, 수에서 몇째로, 몇째에서 수로, 몇 가지]: 겪은 것들에 나온 칸 모두. 둘 셋으로 세는 칸은 하나씩, 아니면 한 눈금씩, 겪은 가장 큰 값까지. 겪어 보니 아무것도 안 가르던 칸(무게 0)은 안 본다
       있나 없나뿐인 칸(LIST)과, 얼마나는 아무것도 안 가르고 있나 없나만 가르던 칸은 둘이다
       코는 짙기를 곱절로 느낀다. 겪은 가장 큰 값까지 하나씩 세는 것이 두 배씩 세는 것보다 서너 배 넘게 드는 칸(연기 32768)은 두 배마다 하나씩이다 */ PLACE = ((S) =>
      Object.keys(S).filter((n) => WL?.[n] !== 0 || WL[n + BE] > 0).sort().map((n) => {
        const V = L.map((q) => q.r[n] ?? 0),
          top = Math.max(1, ...V),
          step = LIST.has(n) || (top > 1 && V.every((v) => v % 1 === 0)) ? 1 : 1 / STEP,
          flat = Math.round(top / step) + 1,
          steep = Math.round(Math.log2(top / step)) + 2;
        if (LIST.has(n) || WL?.[n] === 0) return [n, (v) => (v ? 1 : 0), (k) => k, 2];
        return flat > 4 * steep ? [n, (v) => (v > 0 ? Math.max(1, Math.round(Math.log2(v / step)) + 1) : 0), (k) => (k ? step * 2 ** (k - 1) : 0), steep] : [n, (v) => Math.round(v / step), (k) => k * step, flat];
      }))(Object.assign({}, ...L.map((q) => q.r))),
    /* 겪어 본 적 없는 칸(처음 맡는 냄새, 감긴 끈). 무엇을 뜻하는지 모르므로 그만큼 안 닮은 것이다. 번호에는 얼마나 있나(한 눈금씩 STRANGE 앞까지)와 무엇인지(칸과 값에서 나온 자리 하나)만 남긴다 */ LIVED = new Set(L.flatMap((q) => Object.keys(q.r))),
    STRANGE = 13,
    SPOT = 251,
    strange = (s) => {
      const X = Object.entries(s).filter(([f, v]) => v && !LIVED.has(f)).sort((a, b) => (a[0] < b[0] ? -1 : 1));
      return [Math.min(STRANGE - 1, Math.round(X.reduce((o, [, v]) => o + Math.abs(v), 0) * STEP)), X.length ? hash(...X.flat()) % SPOT : 0];
    },
    /* 서로 대어 본 것 가운데 가장 가까운 것. 대어 보지 않은 모습은 그것에 비춰 안다 */ via = (i) => L[i].via ?? i,
    /* 흐르는 것이 얼마나 많은가. 두 배마다, 여덟에 하나부터 이백쉰여섯까지. 흐르지 않는 것은 많고 적음이 번호에 없으므로 한 자리다 [무엇, 몇 곱절] */ MUCH = 12,
    ONE = 3,
    SLOTS = NAMES.flatMap((n) => (C.kinds[n].flows ? Array.from({ length: MUCH }, (_, k) => [n, k]) : [[n, ONE]])),
    AT = new Map(SLOTS.flatMap(([n, k], i) => (k === (C.kinds[n].flows ? 0 : ONE) ? [[n, i]] : []))),
    /* 모습 하나하나의 수. 번호 = 무엇 × 이만큼 + 모습 */ AREA = PLACE.reduce((v, [, , , n]) => v * n, STRANGE * SPOT);
  /* 번호는 정수로 남아야 한다 */ if (!(SLOTS.length * AREA < Number.MAX_SAFE_INTEGER)) throw new Error(`모습의 칸이 너무 많아 번호를 매길 수 없다: 이름 ${NAMES.length} · 칸 ${PLACE.map(([n, , , m]) => n + ' ' + m).join(', ')}`);
  // s 편 모습, n 얼마나 많은가
  const near = (like, s, n) => {
    const w = mine(like);
    let b = -1,
      sure = 0,
      v = -9;
    const all = L.map((q, i) => {
      const a = alike(w, q.w),
        d = apart(s, q.r, WL),
        u = a - d - (C.kinds[like].flows ? many(n, q.n) : 0);
      if (u > v + 1e-9) {
        v = u;
        b = i;
        sure = Math.max(0, a - 1 + trusting(d));
      }
      return Math.max(0, a - 1 + trusting(d));
    });
    return { base: b, sure, all };
  };
  const kin = (o) => {
    const s = rough(o.look, C.kinds[o.like]),
      n = C.kinds[o.like].flows ? Math.min(8, twice(Math.max(0.1, o.n ?? 1))) : 0,
      [odd, at] = strange(s),
      k = (PLACE.reduce((v, [f, to, , m]) => v * m + Math.max(0, Math.min(m - 1, to(s[f] ?? 0))), AT.get(o.like) + (C.kinds[o.like].flows ? n + ONE : 0)) * STRANGE + odd) * SPOT + at;
    if (KIN.has(k)) return KIN.get(k);
    const b = seen(k),
      /* 겪어 본 바로 그것 */ r = b.sure > 0.999 ? { i: b.base, ...b, sure: 1 } : { i: L.length + k, ...b };
    KIN.set(k, r);
    return r;
  };
  // 번호에서 다시 본다(저장된 앎에는 번호만 있다)
  const seen = (k) => {
    let o = NEW.get(k);
    if (!o) {
      const s = {};
      let v = Math.floor(k / SPOT);
      if (v % STRANGE) s['?'] = (v % STRANGE) / STEP;
      v = Math.floor(v / STRANGE);
      for (let j = PLACE.length - 1; j >= 0; j--) {
        const [f, , from, m] = PLACE[j];
        s[f] = from(v % m);
        v = Math.floor(v / m);
      }
      NEW.set(k, (o = near(SLOTS[v][0], s, (1 << SLOTS[v][1]) / 8)));
    }
    return o;
  };
  const SELF1 = L.map((_, i) => ({ base: i, sure: 1 }));
  const of = (i) => (i < L.length ? SELF1[i] : seen(i - L.length));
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
    /* 해 보니 된 몫 0 ~ 1 */ CAN = new Map(),
    /* 맞아 본 것 [{ v 빠르기, e 한 번에 }] */ HIT = new Map(),
    /* 그 속에 들어가 있기 [{ pose, deep, e }] */ SUNK = new Map(),
    NAPS = new Map(),
    /* 밤새 있으면 그제야 오는 것 */ TURN = new Map(),
    BY = new Map(),
    BARE = new Map(),
    /* 입고 있으면 맨몸보다 한 시간에 */ WORN = new Map(),
    SLEEP = new Map(),
    BRINK = new Map(),
    DAMP = new Map(),
    SELF = [],
    /* 잠든 때(sleeps)는 느낌이 아니다 */ felt = (l) => l.filter((x) => x.what !== 'sleeps'),
    strong = (l) => felt(l).filter((x) => Math.abs((x.rate * x.for) / HOUR) >= FEEL),
    /* 하나마다 달라지는 만큼 */ each = (l, n) => Object.fromEntries(strong(l).map((x) => [x.what, (x.rate * x.for) / HOUR / n]));
  /* 옛 이름으로 묻는 것은 그 이름에 가장 가까운 겪은 하늘로. 마음이 몇째로 묻게 되면 지운다 */ const OLD = lived.skies ? ((f) => ({ 낮: f((o) => (o.light ?? 0) - (o.rain ?? 0)), 밤: f((o) => -(o.light ?? 0) - (o.rain ?? 0)), 비: f((o) => (o.rain ?? 0) + (o.light ?? 0) / 10) }))((g) => lived.skies.map((o, i) => [g(o.sky), i]).sort((a, b) => b[0] - a[0])[0][1]) : {},
    named = (sky) => OLD[sky] ?? sky;
  for (const r of lived.body) {
    const how = r.do === 'gulp' ? 'e' : r.gap !== undefined ? 'n' : r.under ? 'u' : r.over ? 'o' : null,
      name = how && `${how} ${r.b}${how === 'n' ? ' ' + r.gap : ''}`;
    if (how && how !== 'n') CAN.set(name, r.no ? 0 : (r.ok ?? r.runs ?? 1) / (r.runs ?? 1));
    if (r.no) continue;
    /* 다 젖은 몸이 마른 몸과 다른 만큼 */ if (r.damp) {
      DAMP.set(r.pose, { e: each(r.l, 1), til: Object.fromEntries(r.l.map((x) => [x.what, x.for / 60])) });
      continue;
    }
    /* 그 빠르기로 와서 부딪힌 한 번에. 아무 일 없었으면 비어 있다 */ if (r.hit) {
      (HIT.get(r.b) ?? HIT.set(r.b, []).get(r.b)).push({ v: r.hit, e: each(r.l, 1) });
      continue;
    }
    /* 있다가 떠난 뒤에 마저 오는 것은 있은 한 시간마다로 */ if (r.stay && r.late) ((z) => Object.keys(z).length && LATE.set(name, z))(each(r.late, r.stay / HOUR));
    if (r.turn) TURN.set(name, r.turn);
    if (how && how !== 'e' && !r.no) NAPS.set(name, r.sleep ? (r.sleep[0] + r.sleep[1]) / 60 : 0);
    if (r.deep !== undefined) {
      (SUNK.get(r.b) ?? SUNK.set(r.b, []).get(r.b)).push({ pose: r.pose, deep: r.deep, e: Object.fromEntries(strong(r.l).map((x) => [x.what, x.rate])), til: Object.fromEntries(r.l.map((x) => [x.what, x.for / 60])) });
      continue;
    }
    /* 저절로 낫는 것은 추위나 굶음으로 앓는 것과 함께 일어난다. 그 하늘 아래 그 자세의 몸에 더한다 */ if (r.heal) {
      const e = BARE.get(r.pose + ' ' + r.sky);
      for (const x of r.l) if (e && x.what === r.heal) e[x.what] = (e[x.what] ?? 0) + x.rate;
      continue;
    }
    if (r.pose) {
      BARE.set(r.pose + ' ' + r.sky, Object.fromEntries(felt(r.l).map((x) => [x.what, x.rate])));
      /* 한참 있다가 잠드는 때는 잠이 안 오는 때다 */ if (r.sleep && r.sleep[0] < 7200) SLEEP.set(r.sky, (r.sleep[0] + r.sleep[1]) / 60);
    }
    else if (r.brink) BRINK.set(r.brink, Object.fromEntries(strong(r.l).filter((x) => x.what === 'sick' || x.what === 'hurt').map((x) => [x.what, x.rate])));
    else if (r.do === 'part') SELF.push({ do: 'part', e: Object.fromEntries(strong(r.l).map((x) => [x.what, (x.rate * x.for) / HOUR])) });
    else if (r.do === 'gulp') {
      const e = each(r.l, r.n),
        z = each(r.late ?? [], r.n);
      if (Object.keys(e).length) EAT.set(r.b, { ...e, sec: r.sec });
      if (Object.keys(z).length) LATE.set(name, z);
    } else if (r.worn) WORN.set(r.b, Object.fromEntries(strong(r.l).map((x) => [x.what, x.rate])));
    else {
      const e = strong(r.l);
      if (e.length) (BY.get(r.b) ?? BY.set(r.b, []).get(r.b)).push({ ...(r.gap !== undefined ? { gap: r.gap } : r.under ? { under: 1 } : { over: 1 }), e: Object.fromEntries(e.map((x) => [x.what, x.rate])) });
    }
  }
  // 줄마다 몇 판을 겪은 것인가. 열쇠는 마음이 앎을 적는 그대로다
  const RUNS = new Map();
  for (const r of lived.body) if (!r.no) RUNS.set(r.hit ? `b ${r.b} ${r.hit}` : r.deep !== undefined ? `d ${r.b} ${r.pose} ${r.deep}` : r.heal ? `h ${r.heal} ${r.pose} ${r.sky}` : r.damp ? `q ${r.pose}` : r.pose ? `p ${r.pose} ${r.sky}` : r.brink ? `x ${r.brink}` : r.gap !== undefined ? `n ${r.b} ${r.gap}` : r.under ? `u ${r.b}` : r.over ? `o ${r.b}` : r.worn ? `c ${r.b}` : r.do === 'gulp' ? `e ${r.b}` : `s ${r.do}`, r.runs ?? 1);
  /* 해 본 것들. 안 되던 것도 해 본 것이다 */ const TRIED = new Set(lived.body.flatMap((r) => (r.do === 'gulp' ? ['e ' + r.b] : r.under || (r.deep !== undefined && r.pose === 'lie') ? ['u ' + r.b] : r.over ? ['o ' + r.b] : [])));
  for (const r of lived.body) if (r.deep !== undefined && r.pose === 'lie' && !r.no) RUNS.set(`u ${r.b}`, r.runs ?? 1);
  const SPAN = {};
  for (const r of lived.body) {
    if (r.no || !r.l.length) continue;
    if (r.deep !== undefined || r.heal) continue;
    const k = r.hit ? 'b' : r.damp ? 'q' : r.pose ? 'p' : r.brink ? 'x' : r.gap !== undefined ? 'n' : r.under ? 'u' : r.over ? 'o' : r.worn ? 'c' : r.do === 'gulp' ? 'e' : 's';
    SPAN[k] = Math.max(SPAN[k] ?? 0, k === 's' || k === 'b' ? 1 : k === 'e' ? r.n : r.l[0].for / HOUR);
  }
  const NEAR = new Map([...BY].map(([i, L]) => [i, L.filter((o) => o.gap > 0).sort((a, b) => a.gap - b.gap)]).filter(([, L]) => L.length)),
    /* 몸에 닿아 있어 본 것. 아무 일 없었으면 비어 있다 */ TOUCH = new Map(lived.body.filter((r) => r.gap === 0 && !r.no).map((r) => [r.b, BY.get(r.b)?.find((o) => o.gap === 0)?.e ?? {}]));
  const GAPS = new Map([...NEAR].map(([i, L]) => [i, Object.freeze(L.map((o) => o.gap))]));
  // 하늘 줄. 땅마다 여러 날을 살아 본 하늘과, 시각마다 하늘이 어땠던 몫
  const SKY = lived.skies ?? [{ sky: { light: 1 } }],
    /* 살아 본 날들: 시간마다 몇째 하늘이었나. 0시부터 */ RUN = lived.days ?? [],
    HOURS = Array.from({ length: 24 }, (_, h) => {
      const w = SKY.map(() => 0);
      let n = 0;
      for (const D of RUN) for (let t = h; t < D.length; t += 24) if (D[t] !== null) (w[D[t]]++, n++);
      return n ? w.map((x, i) => [i, x / n]).filter(([, x]) => x > 0).sort((a, b) => b[1] - a[1] || a[0] - b[0]) : (lived.hours?.[h] ?? [[0, 1]]);
    }),
    { share, sure } = skiesOf(SKY.map((o) => o.sky), WS),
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
    AFTER = new Map(),
    /* 하늘 하나에서 이어지던 것. 그 시각 앞뒤 한 시간에 그 하늘이던 때마다, dt 뒤의 하늘을 센다. 그런 때가 드물면 그 시각의 여느 때도 조금(SCANT 판만큼) 섞인다 */ next = (i, h, dt) => {
      const k = i + ' ' + h + ' ' + dt;
      if (AFTER.has(k)) return AFTER.get(k);
      const w = SKY.map(() => 0);
      for (const D of RUN)
        D.forEach((q, t) => {
          const off = Math.abs(((t - h + 36) % 24) - 12),
            to = D[t + dt];
          if (q === i && off <= 1 && to !== undefined && to !== null) w[to]++;
        });
      for (const [j, x] of HOURS[(h + dt) % 24]) w[j] += SCANT * x;
      const all = w.reduce((a, b) => a + b, 0),
        L = w.map((x, j) => [j, x / all]).filter(([, x]) => x > 0);
      AFTER.set(k, L);
      return L;
    },
    after = (s, h, dt) => {
      const at = ((Math.floor(h) % 24) + 24) % 24,
        n = Math.max(0, Math.round(dt));
      if (!n) return s;
      const w = SKY.map(() => 0);
      for (const [i, x] of s) for (const [j, y] of next(i, at, n)) w[j] += x * y;
      return w.map((x, j) => [j, x]).filter(([, x]) => x > 0.005).sort((a, b) => b[1] - a[1] || a[0] - b[0]);
    },
    /* 여느 하늘: 가장 자주 있던 것 */ USUAL = skyOf(null)[0][0],
    /* 그 하늘에서 홀로 둔 줄. 그 하늘에서 겪지 않았으면 여느 때의 것 */ alone = (i, s) => {
      const L = (ALL.get(i) ?? NONE).filter((r) => r.b === undefined);
      return L.find((r) => r.sky === s) ?? L.find((r) => r.sky === USUAL) ?? L[0];
    };
  // 그대로 두면 몇 분 뒤에 곁에 있는 보람이 없어지나. 딴 모습이 되면 거기서부터 다시 잇는다(불꽃 → 숯 → 재)
  const END = new Map();
  const ends = (i, s) => {
    /* 섞인 하늘이면 저마다의 하늘에서 줄어드는 빠르기를 몫대로 더한다 */ if (Array.isArray(s)) return 1 / s.reduce((v, [k, w]) => v + w / ends(i, k), 0);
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
  const bandOf = (i, d) => (NEAR.get(i) ?? []).map((o) => o.gap).reduce((a, g) => (a === null || Math.abs(g - d) < Math.abs(a - d) ? g : a), null);
  /* 그 자세로 그만큼 들어가 있을 때. 겪은 깊이 사이는 이어 세고, 더 얕으면 물이 없는 데까지, 더 깊으면 가장 깊은 데의 것. 깊이를 안 대면 겪은 깊이 모두의 고른 값 */ const sunk = (i, pose, d) => {
    const P = (SUNK.get(i) ?? []).filter((o) => o.pose === pose).sort((a, b) => a.deep - b.deep);
    if (!P.length) return null;
    const e = {},
      add = (q, w) => {
        for (const n in q) e[n] = (e[n] ?? 0) + q[n] * w;
      };
    if (d === undefined) P.forEach((o) => add(o.e, 1 / P.length));
    else {
      const k = P.findIndex((o) => o.deep >= d),
        b = k < 0 ? P.at(-1) : P[k],
        a = k > 0 ? P[k - 1] : { deep: 0, e: {} },
        w = k < 0 ? 1 : (d - a.deep) / (b.deep - a.deep);
      add(a.e, 1 - w);
      add(b.e, w);
    }
    return e;
  };
  const GRIP = new Map(lived.hands.filter((h) => h.in === undefined).map((h) => [h.a, h.got])),
    KEEP = new Map(lived.hands.filter((h) => h.in !== undefined).map((h) => [h.a + ' ' + h.in, h]));
  // 같은 물건의 같은 모습이면 많고 적음이 달라도 하나로 친다
  const SAME = L.map((q) => L.findIndex((o) => o.g === q.g && apart(o.r, q.r, WL) < 1e-9));
  const CHEW = [0, 1].map((f) => [...EAT].filter(([i]) => +!!C.kinds[lived.look[i].like]?.flows === f).map(([, e]) => e.sec)).map((L) => (L.length ? L.reduce((a, v) => a + v, 0) / L.length : 0));
  /* 여태 해 본 것들이 된 몫 */ const MEAN = Object.fromEntries(['e', 'u', 'o'].map((how) => [how, [...CAN].filter(([k]) => k[0] === how).map(([, v]) => v)]).filter(([, V]) => V.length).map(([how, V]) => [how, V.reduce((s, v) => s + v, 0) / V.length]));
  return {
    kin,
    // 겪어 본 것 가운데 가장 닮은 것과, 그것에 비춰 믿는 만큼(닮은 만큼의 제곱. 잠정)
    base: (i) => of(i).base,
    /* a 0 ~ 1 하나 아는 것을 닮은 것으로 이어 보는 만큼(docs/NATURE.md 의 응용력). 똑같은 것과 아주 딴것에서는 누구나 같다 */ trust: (i, a = 0.5) => ((s) => s * s * (1 + (2 * a - 1) * (1 - s)))(of(i).sure),
    /* 많고 적음만 다른 것은 하나로 친다 */ same: (i) => SAME[i] ?? ((v) => i + (ONE - SLOTS[v][1]) * AREA)(Math.floor((i - L.length) / AREA)),
    // 삼키면 하나마다 { hunger, thirst, … }
    eats: (i) => EAT.get(of(i).base) ?? null,
    /* 어떨지 모르는 것을 하나 삼키는 데 들 만한 초. 여태 삼켜 본 것들의 여느 만큼 */ chew: (i) => CHEW[+!!C.kinds[lived.look[of(i).base].like]?.flows] ?? 0,
    // 삼키고 한 시간이 지난 뒤부터 여섯 시간까지 하나마다 마저 달라지는 만큼 { hunger, … }
    // how 'e' 삼키기 · 'n' 곁에 d 만큼 떨어져 있기 · 'u' 깔고 눕기 · 'o' 덮고 눕기: 있은 한 시간마다, 떠난 뒤 여섯 시간에 걸쳐 마저 달라지는 만큼
    late: (i, how = 'e', d = 0) => ((b) => LATE.get(`${how} ${b}${how === 'n' ? ' ' + bandOf(b, d) : ''}`) ?? null)(of(i).base),
    // 밤새 그대로 있으면 그제야 오는 것 [{ what 느낌, at 몇 초 뒤부터, rate 그때부터 한 시간에, often 온 판의 몫 }]
    turns: (i, how, d = 0) => ((b) => TURN.get(`${how} ${b}${how === 'n' ? ' ' + bandOf(b, d) : ''}`) ?? [])(of(i).base),
    // 그 속에 d(m) 깊이로 그 자세로 들어가 있을 때 한 시간에 얼마씩. 재 본 적 없으면 null
    sunk: (i, pose, d) => sunk(of(i).base, pose, d),
    // 그 깊이에서 느낌마다 달라지다 멎기까지 몇 분
    sinks: (i, pose, d) => (SUNK.get(of(i).base) ?? []).find((o) => o.pose === pose && o.deep === d)?.til ?? {},
    // 그 자세로 들어가 본 깊이들(m)
    deeps: (i, pose) => (SUNK.get(of(i).base) ?? []).filter((o) => o.pose === pose).map((o) => o.deep).sort((a, b) => a - b),
    // 해 보니 된 몫 0 ~ 1. 해 본 적 없으면 null. i 가 null 이면 여태 해 본 여느 것이 된 몫. how e 삼키기 · u 깔고 눕기 · o 덮고 눕기
    can: (i, how) => CAN.get(how + ' ' + of(i).base) ?? null,
    /* 가장 닮은 것 말고 나머지 겪은 것들이 된 몫. 닮은 것일수록 무겁게 친다. 불붙은 것이면 불붙은 것들이 어땠는지가 먼저다. 닮은 데가 하나도 없으면 여느 것만큼이다 */ canLike: (i, how) => {
      const { base, all = [] } = of(i);
      let w = 0,
        x = 0;
      all.forEach((k, j) => {
        const c = CAN.get(how + ' ' + j);
        if (j === base || c === undefined) return;
        w += k * k;
        x += k * k * c;
      });
      return w > 0 ? x / w : (MEAN[how] ?? 1);
    },
    // 아무것도 없이 제 몸으로 하는 것 { do, e 달라지는 만큼 }
    self: () => SELF,
    // 이만큼 떨어져(m) 곁에 있을 때 한 시간에 얼마씩 달라지나. 잰 거리 사이는 이어 세고, 가장 멀리 잰 데의 두 배에서 없어진다
    beside: (i, d) => {
      const t = TOUCH.get(of(i).base),
        L = NEAR.get(of(i).base);
      if (t && d < TOUCHES) return t;
      if (!L || d >= farOf(L.at(-1).gap)) return null;
      const k = L.findIndex((o) => o.gap >= d),
        b = k < 0 ? { gap: farOf(L.at(-1).gap), e: {} } : L[k],
        a = k < 0 ? L.at(-1) : k ? L[k - 1] : b,
        w = b.gap > a.gap ? (d - a.gap) / (b.gap - a.gap) : 1,
        e = {};
      for (const n of new Set([...Object.keys(a.e), ...Object.keys(b.e)])) e[n] = (a.e[n] ?? 0) * (1 - w) + (b.e[n] ?? 0) * w;
      return e;
    },
    /* 겪은 줄에 나오는 느낌과 몸의 것 모두 */ whats: [...new Set(lived.body.flatMap((r) => [...(r.l ?? []), ...(r.late ?? [])].map((x) => x.what)))],
    // beside 가 잇는 줄들 { touch 닿았을 때, L 거리마다 [{ gap, e }], far 여기부터는 안 미친다 }
    rungs: (i) => ((j) => ({ touch: TOUCH.get(j), L: NEAR.get(j) ?? NONE, far: NEAR.has(j) ? farOf(NEAR.get(j).at(-1).gap) : 0 }))(of(i).base),
    // v(m/s)로 와서 부딪히면 한 번에 얼마나. 잰 빠르기 사이는 이어 세고, 더 빠르면 가장 빨리 맞아 본 것만큼. 맞아 본 적 없으면 null
    struck: (i, v) => {
      const L = HIT.get(of(i).base);
      if (!L) return null;
      const k = L.findIndex((o) => o.v >= v),
        b = k < 0 ? L.at(-1) : L[k],
        a = k < 0 ? b : (L[k - 1] ?? { v: 0, e: {} }),
        w = b.v > a.v ? (v - a.v) / (b.v - a.v) : 1;
      return Object.fromEntries([...new Set([...Object.keys(a.e), ...Object.keys(b.e)])].map((n) => [n, (a.e[n] ?? 0) * (1 - w) + (b.e[n] ?? 0) * w]));
    },
    // 맞아 본 빠르기들. 이것에 맞아 본 적 없으면 무엇에든 맞아 본 빠르기들
    paces: (i) => (HIT.get(of(i).base) ?? [...HIT.values()].flat()).map((o) => o.v),
    // 입어 본 것이면 맨몸보다 한 시간에 얼마씩 달라지나. 아니면 null
    clad: (i) => WORN.get(of(i).base) ?? null,
    // 처음 기억을 겪던 몸이 늘 입고 있던 것들
    wear: lived.wear ?? [],
    // 몸에 닿아 있어 본 것이면 그때 달라지던 것, 아니면 undefined
    touch: (i) => TOUCH.get(of(i).base),
    // 곁에 있어 본 거리들
    gaps: (i) => GAPS.get(of(i).base) ?? NONE,
    // 깔고 누웠을 때(under) · 덮고 누웠을 때(over) 한 시간에 얼마씩
    // 고인 것이면 그 속에 눕는 것이다. 얼마나 깊은지(d)와 자세를 대면 거기까지
    laid: (i, how, d, pose = 'lie') => (BY.get(of(i).base) ?? []).find((o) => o[how])?.e ?? (how === 'under' ? sunk(of(i).base, pose, d) : null),
    // 아무것도 없을 때의 몸. 한 시간에 얼마씩
    bare: (pose, sky) => BARE.get(pose + ' ' + named(sky)) ?? (pose === 'go' ? (BARE.get('stand ' + named(sky)) ?? {}) : {}),
    // 느낌 g 가 끝까지 가 있을 때 한 시간에 더 앓고 다치는 만큼
    // 다 젖은 몸으로 그 자세로 있으면 마른 몸보다 한 시간에(e). 느낌마다 그만큼 달라지고 멎기까지 몇 분(til). 재 본 적 없으면 null
    damp: (pose) => DAMP.get(pose) ?? null,
    brink: (g) => BRINK.get(g) ?? null,
    // 삼켜 보거나 깔고 덮어 본 것인가. 닮은 것에 비춰 아는 것이면 그 닮은 것을 두고
    tried: (k, i) => TRIED.has(k + ' ' + of(i).base),
    // 그 앎은 몇 판을 겪은 것인가. 겪은 적이 없으면 0. 닮은 것에 비춰 아는 것은 그 닮은 것의 판수다. 열쇠 「e 3」 「l e 3」 「n 3 0.4」 「p lie 2」 …
    times: (key) => {
      const [k, a, b, d] = (key.startsWith('l ') ? key.slice(2) : key).split(' ');
      if (d !== undefined) return RUNS.get(`d ${of(+a).base} ${b} ${d}`) ?? 0;
      if (k === 'p') return RUNS.get(`p ${a} ${named(b)}`) ?? 0;
      const i = 'enuocb'.includes(k) ? of(+a).base : a;
      return Math.max(0, ...[RUNS.get(b === undefined ? `${k} ${i}` : `${k} ${i} ${b}`), ...(k === 'n' ? (NEAR.get(i) ?? []).map((o) => RUNS.get(`n ${i} ${o.gap}`)) : [])].filter((x) => x !== undefined));
    },
    // 겪어 잴 때 한 번에 한 만큼: 삼킨 것은 하나(1kg), 있은 것은 시간
    span: (k) => SPAN[k] ?? 1,
    // 겪은 줄들의 열쇠. 안 되던 것은 달라진 것을 겪은 줄이 아니다
    rows: () => [...RUNS.keys()],
    // 누우면 잠들어 깰 때까지의 분. 잠이 안 오는 때면 0
    sleeps: (sky) => SLEEP.get(named(sky)) ?? 0,
    // 그것을 깔고(u) · 덮고(o) 누운 밤에 잠들어 깰 때까지의 분. 겪은 적 없으면 null
    naps: (i, how) => NAPS.get(how + ' ' + of(i).base) ?? null,
    // s 몇째 하늘에서, 또는 하늘의 몫 [[몇째, 몫], …]. 안 대면 여느 하늘에서
    ends: (i, s = USUAL) => ends(of(i).base, s),
    // 그대로 두면
    alone: (i, s = USUAL) => alone(of(i).base, s)?.l ?? [],
    // 겪은 하늘들 [지각이 준 양들, …] · 지금 하늘이 그것들과 닮은 몫 · 그 시각에 하늘이 어땠던 몫 [[몇째, 몫], …]
    skies: SKY.map((o) => o.sky),
    // 겪은 것들의 처음 모습. 번호를 사람이 읽을 말로 풀 때만 쓴다(tools/why.mjs)
    looks: lived.look,
    skyOf,
    // 이런 하늘(몇째, 또는 몫)이던 h 시에서 dt 시간 뒤에는 하늘이 어떻더라 [[몇째, 몫], …]. 멀리 갈수록 저절로 그 시각의 여느 하늘이 된다
    after: (s, h, dt) => after(Array.isArray(s) ? s : [[s, 1]], h, dt),
    // 지금 하늘을 겪은 하늘에 비춰 얼마나 믿나 0 ~ 1. 물건의 trust 와 같다
    skySure: (sky) => sure(sky) * sure(sky),
    hour: (h) => HOURS[((Math.floor(h) % 24) + 24) % 24],
    // 아무것도 안 대도 되던 모습인가
    ages: (i, j) => (ALL.get(of(i).base) ?? NONE).some((r) => (r.then ?? []).some(([, q]) => q === of(j).base)),
    // i 에 j 를 댔을 때의 줄들
    pair: (i, j) => PAIR.get(via(of(i).base) * L.length + via(of(j).base)) ?? NONE,
    // 이것에 무엇을 댔을 때의 줄들
    lines: (i) => OF.get(via(of(i).base)) ?? [],
    // 이런 것이 되던 줄들 { a, b, put, at 몇 초 뒤에 }
    made: (i) => MADE.get(of(i).base) ?? [],
    // 곁에 있거나 삼키면 느낌 g 를 줄이는 것들
    all: () => L.keys(),
    grips: (i) => GRIP.get(of(i).base) === 1,
    keeps: (i, j) => KEEP.get(via(of(i).base) + ' ' + via(of(j).base)) ?? null,
  };
};
