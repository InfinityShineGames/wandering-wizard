// 마음. 제 몸과 제 기억과 지금 눈에 보이는 것(c)만 받는다. 세계는 받지 않는다.
// 후보는 필요에서 거꾸로 만든다: 무엇이 어디에 있어야 하나 → 그것을 얻는 길들 → 길마다 드는 것과 걸리는 것
import { WATER, JOIN, SPOIL, STUFF as X, PEOPLE, FAMILY, HOMES, WANT, THATCH, CARE, FUEL, LURE, GROUND } from './land.js';
import { doorway } from './rite.js';
import { building, barred, wading, fording } from './span.js';
import { rests } from './shell.js';
import { mourning } from './hurt.js';
import { draining, yields } from './course.js';
import { mark, usual, sway, learnOf, feel } from './feel.js';
import { relief, shelter, tending, catching, ripe, eased, caring } from './needs.js';
export { eased };
import { alike, base, digs, isSheet, isFuel, akin, MAT } from './stuff.js';
import { coal } from './heat.js';
import { together, face, named, liveAt, dwell, crew, bond, about } from './known.js';
import { ways, fits, named0 as thing, fires0 as hearth, mid, kindOf, isTool, best as finest, works, beside0, bent, called, waits } from './matter.js';
export const sq = (v) => v * v,
  p15 = (v) => v * Math.sqrt(v),
  p13 = (v) => v * (0.62 + 0.38 * v),
  powi = (v, n) => {
    let o = 1;
    for (let i = 0; i < n; i++) o *= v;
    return o;
  }; // 어느 기기에서나 같은 답이 나오게 곱셈과 제곱근만 쓴다
export const NEEDS = ['허기', '목마름', '피로', '추움', '외로움', '신심', '심심'];
const folk = (h) => PEOPLE.map((p, i) => (p && 'h' + p.home === h ? i : 0)).filter(Boolean),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const KIN = PEOPLE.map((p, i) => (p ? new Set([...folk('h' + p.home)].filter((q) => q !== i && !p.lodge && !PEOPLE[q].lodge)) : new Set()));
for (const [a, L] of Object.entries(FAMILY.parent))
  for (const b of L) {
    KIN[a].add(b);
    KIN[b].add(+a);
  }
export const kin = (a, b) => KIN[a].has(b);
export const isChild = (q) => PEOPLE[q].age < 14;
const KIDS = PEOPLE.map((p, i) => (p && p.age < 17 ? i : 0)).filter(Boolean),
  parentOf = (a, b) => (FAMILY.parent[a] ?? []).includes(b);
export const press = (v) => (v <= 18 ? 0 : sq((v - 18) / 82) * 100);
export const kg = (hand) => {
    let w = 0;
    for (const x in hand) for (const l of hand[x]) w += l.n * X[x].w;
    return w;
  },
  n0 = (lots) => {
    let n = 0;
    for (const l of lots ?? []) n += l.n;
    return n;
  };
export const strong = (me) =>
  clamp(me.age > 60 ? 12 - 0.42 * (me.age - 60) : 0.6 * me.age - 0.4, 1.5, 12) * (1 - 0.5 * Math.max(me.wound?.왼팔 ?? 0, me.wound?.오른팔 ?? 0));
const held = (me, x) => n0(me.hand[x]),
  room = (me, x) => Math.floor((strong(me) - kg(me.hand)) / X[x].w + 1e-6),
  P_ = (q) => 'p' + q,
  isP = (r) => typeof r === 'string' && r[0] === 'p',
  num = (r) => +String(r).slice(1);
export const rel = (me, q) =>
  (me.mem.rel[q] ??= { like: kin(me.id, q) ? 75 : together(me.id, q) ? 20 : 6 + 10 * me.t.믿음 - 8 * me.t.겁, sore: 0, no: -1e9 });
export const held2 = (me, ref, x) => bel(me, ref, x);
const bel = (me, ref, x) => me.mem.stock[ref]?.[x]?.n ?? 0,
  belT = (me, ref, x) => me.mem.stock[ref]?.[x]?.t ?? -1e9;
// ---- 겪어서 아는 것. 물건은 보이는 것(X[x].see)만 누구에게나 같고, 먹으면 어떻게 되는지는 먹어 본 사람이나 들은 사람만 안다
// tried[x]: h 배가 찬 만큼, d 목마름이 풀린 만큼, ill 앓은 만큼, n 몇 번, src 누구에게 들었나
// 모르는 것은 아는 것 가운데 가장 닮은 것에 비춰 짐작한다. 똑같이 생겼으면 의심하지 않는다. 단내와 구수한 냄새에는 누구나 타고나기를 끌린다(LURE)
export const guess = (me, x) => {
  const S = X[x].see ?? [],
    T = me.mem.tried;
  let b = null,
    bs = 0;
  for (const k in T) {
    const Q = X[k].see ?? [];
    let n = 0;
    for (const q of S) if (Q.includes(q)) n++;
    const s = n / Math.max(1, S.length, Q.length);
    if (s > bs) {
      bs = s;
      b = k;
    }
  }
  let u = 0;
  for (const q of S) u = Math.max(u, LURE[q] ?? 0);
  const o = Math.max(0.1, 1 - bs);
  return b
    ? { h: Math.max(u * 0.8, T[b].h * bs * 0.8), d: T[b].d * bs * 0.8, raw: 0, ill: T[b].ill * bs * 0.8, n: 0, odd: o, like: b }
    : { h: u * 0.8, d: 0, raw: 0, ill: 0, n: 0, odd: 1 };
};
const lure = (x) => {
  let u = 0;
  for (const q of X[x].see ?? []) u = Math.max(u, LURE[q] ?? 0);
  return u;
};
export const eff = (me, x) => me.mem.tried[x] ?? guess(me, x);
// 몸으로 겪었다
export const taste = (me, x, o) => {
  const T = me.mem.tried,
    k = (T[x] ??= { h: 0, d: 0, raw: 0, ill: 0, n: 0 });
  k.h = o.h;
  k.d = o.d;
  k.raw = o.raw;
  if (o.cure !== undefined) k.cure = o.cure;
  if (o.warm !== undefined) k.warm = o.warm;
  k.n = Math.min(9, k.n + 1);
  if (k.src) delete k.src;
  if (me.mem.odd) delete me.mem.odd[x];
  me.mem.tv = (me.mem.tv ?? 0) + 1;
};
// 남이 먹는 것을 봤다. 멀쩡해 보이면 먹을 만한 것이라고 여긴다
export const saw = (me, x, o) => {
  const g = guess(me, x),
    k = (me.mem.tried[x] ??= { h: g.h, d: g.d, raw: 0, ill: 0, n: 0, src: 0 });
  for (const q of ['cure', 'warm']) if (o[q] > 3) k[q] = Math.max(k[q] ?? 0, Math.round(o[q]));
  me.mem.tv = (me.mem.tv ?? 0) + 1;
};
export const heed = (me, x, w, drank) => {
  if (me.mem.tried[x] || !X[x].see?.length) return;
  const g = guess(me, x);
  me.mem.tried[x] = { h: drank ? 0 : Math.max(g.h, 10), d: Math.max(g.d, drank ? 20 : 0), raw: 0, ill: 0, n: 0, src: w };
  if (me.mem.odd) delete me.mem.odd[x];
  me.mem.tv = (me.mem.tv ?? 0) + 1;
};
// 앓았다. 무엇 때문일까: 요즘 먹은 것 가운데 가장 낯선 것을 탓한다. 틀릴 수 있다
export const blame = (me, L, ill, t, src) => {
  let b = null,
    bn = 4;
  for (const q of L) {
    const n = me.mem.tried[q.x]?.n ?? 0;
    if (t - q.t < 240 && n < bn) {
      bn = n;
      b = q.x;
    }
  }
  if (!b) return null;
  const g = guess(me, b),
    k = (me.mem.tried[b] ??= { h: g.h, d: g.d, raw: 0, ill: 0, n: 0 });
  k.ill = Math.max(k.ill, ill);
  if (src) k.src = src;
  if (me.mem.odd) delete me.mem.odd[b];
  me.mem.tv = (me.mem.tv ?? 0) + 1;
  return b;
};
const LIST = new WeakMap(),
  lists = (me) => {
    let q = LIST.get(me);
    const v = me.mem.tv ?? 0;
    if (!q || q.v !== v) {
      const T = me.mem.tried,
        O = Object.keys(me.mem.odd ?? {});
      q = {
        v,
        food: Object.keys(T).filter((x) => T[x].h > 0 && !(T[x].h < 2)),
        drink: Object.keys(T)
          .filter((x) => T[x].d >= 12 && !(T[x].ill > 10))
          .sort((a, b) => (T[a].h > 0) - (T[b].h > 0)),
        raw: Object.keys(T).filter((x) => T[x].raw > 0),
        odd: O.filter((x) => {
          const g = guess(me, x);
          return g.h > 2 || g.d > 8;
        }),
      };
      LIST.set(me, q);
    }
    return q;
  };
export const foods = (me) => lists(me).food,
  drinks = (me) => lists(me).drink;
// 낯선 것을 입에 넣기가 얼마나 꺼려지나. 앓게 한다고 아는 것은 웬만큼 굶어서는 먹지 않는다
const dare = (me, e) => (e.ill ? 20 + e.ill * 0.8 : 0) + (e.odd ? e.odd * (9 + 26 * me.t.겁 - (me.age < 14 ? 7 : 0)) : 0);
// 자리에 대한 기억. see 는 보아서 아는 것, use 는 거기서 겪거나 본 것, folk 거기서 본 사람 수
export const meet = (me, ref, S, old) =>
  (me.mem.place[ref] ??= {
    see: S.see ?? {},
    own: S.own,
    alms: S.alms,
    gift: S.gift,
    lend: S.lend,
    wild: old ? S.has : undefined,
    use: old ? { ...S.use } : {},
    folk: old ? (S.use?.모임 ?? 0) : 0,
    been: old ? 1 : 0,
  });
const spot = (me, ref) => me.mem.place[ref],
  where = (me, f) => {
    const L = [];
    for (const s in me.mem.place) if (f(me.mem.place[s], s)) L.push(s);
    return L;
  };
const near1 = (me, c, f) => {
  let b = null,
    bd = 1e9;
  for (const s of where(me, f)) {
    const d = me.at === s ? 0 : c.dist(s);
    if (d < bd) {
      bd = d;
      b = s;
    }
  }
  return b;
};
export const usedFor = (me, k) => {
  for (const s in me.mem.place) if (me.mem.place[s].use[k]) return s;
  return null;
};
// 누구나 가져다 쓰는 것이 가장 많다고 믿는 자리
const tap = (me, x) => {
  let b = null,
    bn = 0;
  for (const s in me.mem.stock) {
    const S = spot(me, s);
    if (!S || S.gift || (S.alms && !S.lend?.[x]) || (S.own && S.own !== me.home)) continue;
    const n = bel(me, s, x);
    if (n > bn) {
      bn = n;
      b = s;
    }
  }
  return b;
};
// 마실 것이 줄었다고 믿나: 가장 많던 때에 견주어
const parch = (me, k) => {
  for (const x of drinks(me)) {
    const s = tap(me, x);
    if (s && bel(me, s, x) < k * (me.mem.stock[s][x].top ?? 1)) return { x, s };
  }
  return null;
};
// 자라는 것은 하루가 지나면 다시 났으리라 여긴다
const grown = (me, ref, x, t) => {
  const n = bel(me, ref, x);
  return spot(me, ref)?.wild?.[x] && !X[x].dull && !X[x].firm && !spot(me, ref).alms && t - belT(me, ref, x) > 1440 ? Math.max(n, 4) : n;
};
// 저절로 나는 데는, 비었던 것을 본 지 며칠이 지나면 또 좀 있겠거니 한다. 가 보면 바로잡힌다
export const hopes = (me, t) => {
  for (const s in me.mem.place)
    for (const x in me.mem.place[s].wild ?? {}) {
      const o = me.mem.stock[s]?.[x];
      if (o && t - o.t > 2000 && o.n < 0.5 * (o.top ?? 0)) o.n = Math.min(0.5 * o.top, Math.round((o.n + 0.12 * o.top) * 100) / 100);
    }
};
export const note = (me, ref, x, n, t, src) => {
  const s = (me.mem.stock[ref] ??= {});
  s[x] = { n: Math.max(0, n), t, src, top: Math.max(n, (s[x]?.top ?? 0) * (src ? 1 : 0.9995)) };
};
const go = (to, o) => ({ a: '이동', to, ...o }),
  mv = (x, n, from, to, o) => ({ a: '옮김', x, n, from, to, ...o });
const wait = (n, o) => ({ a: '쉼', pose: '서기', n, ...o }),
  ask = (h, x, n, give, o) => [
    { a: '말', to: h, tone: '부탁', c: { a: '옮김', x, n, from: h, ...(give ? { give } : {}), ...o } },
    wait(14, { til: '답' }),
  ];
const hb = (me, k, h) => {
  const a = me.habit[k];
  if (!a) return 0;
  const i = Math.floor(h),
    v = a[i] * (1 - (h - i) * 0.5) + (a[(i + 1) % 24] ?? 0) * 0.5 * (h - i) + (a[(i + 23) % 24] ?? 0) * 0.35;
  return Math.min(9, v * 0.42);
};
export const practise = (me, k, h) => {
  const a = (me.habit[k] ??= new Array(24).fill(0));
  a[Math.floor(h)] += 1;
};
export const GARB = Object.keys(X).filter((x) => X[x].dress);
// ---- 살림: 우리 집에 이것이 하나 더 있으면 얼마나 좋은가
const best = (me, p) => Math.max(...crew(me).map((q) => (together(me.id, q) ? (PEOPLE[q].sk[p] ?? 0) : me.mem.who?.[q]?.does?.[p] ? 0.6 : 0)), 0.25);
// 이것을 드는 일에 우리 집에서 가장 익숙한 손. many 한 번에 많이 나오는 것을 만드는 일인가
const hand = (me, x, many) =>
  Math.max(
    0,
    ...ways()
      .filter((w) => w.need[x] && !mid(w.out) && (many ? w.n >= 8 : !w.goods))
      .map((w) => best(me, w.key)),
  );
const MINE = new WeakMap(),
  shelf = (me) => {
    const v = (me.mem.wv ?? 0) + me.home + Object.keys(me.mem.gone ?? {});
    let q = MINE.get(me);
    if (q?.v !== v) MINE.set(me, (q = { v, T: {} }));
    return q.T;
  }; // 식구가 바뀌면 다시 센다
const target = (me, x) => {
  if (me.mem.razed?.['*' + x]) return 0;
  /* 담아 둘 것이 없다 */ const h = me.home,
    k = x,
    TARGET = shelf(me);
  if (TARGET[k] !== undefined) return TARGET[k];
  const M = crew(me).length;
  const K = X[x].keep;
  if (!K) return (TARGET[k] = 0);
  const big = K.big || K.sq ? hand(me, x, 1) : 0;
  let n = (K.n ?? 0) + (K.per ?? 0) * M;
  if (K.big && big > K.big[0]) n += K.big[1];
  else if (K.any && hand(me, x, 0) > K.any[0]) n += K.any[1];
  if (K.sq) n = big > K.sq[0] ? K.sq[1] + K.sq[2] * sq(big) : K.sq[3];
  if (K.roof) n = THATCH.includes('r' + h.slice(1)) ? K.roof : K.one && hand(me, x, 0) > K.one[0] ? K.one[1] : 0;
  return (TARGET[k] = n);
};
const GOODS = () => ways().filter((w) => w.goods && !mid(w.out)); // 만들어 둘 수 있는 것들
export const foodAt = (me, ref) => {
  let f = 0;
  for (const x of foods(me)) f += bel(me, ref, x) * me.mem.tried[x].h;
  return f;
};
// 드는 것의 값은 그것으로 만들 것의 값에서 나온다: 빵이 없는 집에는 가루도, 가루가 없으면 밀도 귀하다
let memo = null; // 한 번 따지는 동안 같은 것을 두 번 셈하지 않는다
export const crave = (me, x, more = 0) => {
  if (!memo || me.making) return crave0(me, x, more);
  const k = x + more;
  return (memo[k] ??= crave0(me, x, more));
};
const crave0 = (me, x, more) => {
  const h = me.home,
    M = crew(me).length,
    have = (X[x].h || X[x].fuel ? bel(me, h, x) : alike(x).reduce((n, [y, k]) => n + bel(me, h, y) * k, 0)) + more;
  const H = eff(me, x).ill ? 0 : eff(me, x).h;
  let v = 0;
  if (H) v = (H / 30) * 9.5 * clamp(1 - (foodAt(me, h) + more * H) / (M * 150), 0, 1);
  const T = target(me, x);
  if (T) v = Math.max(v, (X[x].unit ?? 0) * clamp(1.15 - have / T, 0, 1.15));
  for (const d of GOODS()) {
    if (!d.need[x] || me.making === d.name) continue;
    const T2 = d.need[x] * (X[x].fuel ? 2 : 3);
    if (have >= T2) continue;
    const was = me.making;
    me.making = d.name;
    v = Math.max(
      v,
      Math.min(
        9,
        ((crave(me, d.out) * d.n) / d.need[x]) * (X[x].common && !X[x].fuel ? 0.12 : 0.42) * (0.35 + 0.65 * best(me, d.key)) * (1 - have / T2),
      ),
    );
    me.making = was;
  }
  const C = X[x].cap;
  if (C) v = Math.max(v, X[x].val * 0.75 * clamp(1 - have / C, 0, 1));
  return v;
};
const sum = (me, x, n) => {
    let v = 0;
    for (let i = 0; i < n; i++) v += crave(me, x, i);
    return v;
  },
  lose = (me, x, n) => {
    let v = 0;
    for (let i = 1; i <= n; i++) v += crave(me, x, -i) + X[x].val * 0.25;
    return v;
  };
// 이것을 다른 데 썼더라면 얻었을 것
const other = (me, x, w) => {
  let v = 0;
  for (const d of GOODS()) if (d !== w && d.need[x]) v = Math.max(v, ((crave(me, d.out) * d.n) / d.need[x]) * 0.42 * (0.35 + 0.65 * best(me, d.key)));
  return v;
};
const spare = (me, x) => {
  const h = eff(me, x).h,
    b = bel(me, me.home, x);
  return Math.max(0, Math.floor(b - (h ? Math.max(0, (crew(me).length * 60 - foodAt(me, me.home) + b * h) / h) : target(me, x) * 0.6)));
};
// 이것이 끝내 먹을 것이 되나. 아는 일들을 따라가 본다
const feeds = (me, x, d = 0) =>
  !!X[x] && ((eff(me, x).h > 3 && !X[x].raw) || (d < 4 && ways().some((w) => w.need?.[x] && w.out !== x && feeds(me, w.out, d + 1))));
// 급해도 갈 데를 알아야 하던 일을 멈춘다. 먹을 것이 어디에도 없는 줄 알면, 거두고 찧는 일이 곧 먹는 길이다
export const knows = (me, g) =>
  (g === '허기' ? foods(me) : drinks(me)).some((x) => held(me, x) >= 1 || Object.keys(me.mem.stock).some((r) => bel(me, r, x) >= 1));
// 그 집 사람들이 깨어 있을 만한가(0~1). 눈앞에 보이면 보이는 대로, 아니면 밤이 깊은 만큼 자고 있으리라 여긴다
const awake = (me, h, c) => {
  const F = c.near.filter((v) => liveAt(me, v.id) === h || me.at === h);
  if (F.length) return F.some((v) => !v.sleep) ? 1 : 0.1;
  const n = c.h > 12 ? c.h : c.h + 24;
  return clamp((23 - n) / 2.5, 0, 1) || clamp((n - 28.4) / 1.2, 0, 1);
};
// ---- 손에 x를 n만큼 넣는 길들
export function reach(me, x, n, c, o = {}) {
  const have = held(me, x),
    L = [];
  if (have >= n) return [{ s: [], m: 0, p: 1, sh: 0, n }];
  const t = c.t,
    id = P_(me.id);
  let k = Math.min(n - have, room(me, x));
  const lay = [];
  /* 손이 차 있으면 무거운 것부터 내려놓고 집는다 */ if (k <= 0) {
    let r = strong(me) - kg(me.hand);
    for (const [y, W] of Object.entries(me.hand)
      .filter(([y, l]) => y !== x && X[y] && n0(l) > 0)
      .map(([y, l]) => [y, n0(l) * X[y].w])
      .sort((a, b) => b[1] - a[1])) {
      if (r >= X[x].w) break;
      lay.push(y);
      r += W;
    }
    k = Math.min(n - have, Math.floor(r / X[x].w + 1e-6));
  }
  if (k <= 0) return L;
  const to = (ref) => (me.at === ref ? [] : [go(ref)]),
    D = (ref) => (me.at === ref ? 0 : c.dist(ref));
  const at = (ref, sh = 0, p = 1, own) => {
    const q = Math.min(k, Math.floor(grown(me, ref, x, t)));
    if (q >= 1)
      L.push({
        s: [...to(ref), ...lay.map((y) => mv(y, n0(me.hand[y]), id, ref)), mv(x, q, ref, id, own)],
        m: D(ref) + 2 + lay.length,
        p,
        sh,
        n: have + q,
        ref,
      });
  };
  at(me.home);
  for (const s in me.mem.place)
    if (s !== me.home && me.mem.stock[s]?.[x] && !spot(me, s).gift) {
      const S = spot(me, s);
      if (S.alms) {
        if (me.home === S.alms || me.g.허기 >= 74) at(s, me.home === S.alms ? (o.whom ? 0 : 6) : 5);
      } else if (!S.own || S.own === me.home) at(s, 0, t - belT(me, s, x) > 2880 ? 0.8 : 1);
    }
  if (o.own || lay.length) return L; // 남의 것까지 보지 않을 때
  for (const h in HOMES) {
    if (h === me.home) continue;
    const b = bel(me, h, x);
    if (b < 1 || t - belT(me, h, x) > 5760) continue;
    const F = dwell(me, h),
      like = F.length ? Math.max(...F.map((q) => rel(me, q).like)) : 0,
      no = Math.max(-1e9, ...F.map((q) => rel(me, q).no)),
      q = Math.min(k, Math.max(1, Math.floor(b * 0.5)), o.most ?? 4);
    if (t - no > 1080 && t - (me.mem.empty[h] ?? -1e9) > 170 && me.age >= 7) {
      const up = awake(me, h, c),
        p = clamp(0.45 + like / 160 - (t - no < 7200 ? 0.3 : 0), 0.1, 0.92) * (0.05 + 0.95 * up);
      L.push({
        s: [...to(h), ...ask(h, x, q, null, lacks(me, h, o.for) ? { mk: o.for } : {})],
        m: D(h) + 6,
        p,
        sh: 4 + me.t.겁 * 4 + 2 * me.mem.owe.length + 16 * (1 - up),
        n: have + q,
        ask: h,
      });
    }
    // 허락 없이: 부끄러움은 정직에서, 겁은 들킬 것 같은 정도에서 나온다
    const eyes = me.at === h ? c.near.filter((v) => !v.sleep && v.id !== me.id && !v.child).length : 0.2 + awake(me, h, c);
    L.push({
      s: [...to(h), mv(x, Math.min(q, 3), h, id, { sly: true })],
      m: D(h) + 2,
      p: 0.9,
      sh: 46 * p13(me.t.정직) + eyes * (14 + 18 * me.t.겁) - (t - no < 2880 ? 5 : 0) - press(me.g.허기) * 0.12,
      n: have + Math.min(q, 3),
      sly: true,
    });
  }
  for (const f in me.mem.place)
    if (spot(me, f).own && spot(me, f).own !== me.home && bel(me, f, x) >= 1) {
      /* 밭이나 곁에 둔 남의 것도 임자에게 가서 묻는다 */ const h = spot(me, f).own,
        F = dwell(me, h),
        q = Math.min(k, Math.max(1, Math.floor(bel(me, f, x) * 0.5)), o.most ?? 4),
        no = Math.max(-1e9, ...F.map((v) => rel(me, v).no));
      if (HOMES[h] && F.length && t - no > 1080 && t - (me.mem.empty[h] ?? -1e9) > 170 && me.age >= 7) {
        const up = awake(me, h, c),
          like = Math.max(...F.map((v) => rel(me, v).like));
        L.push({
          s: [...to(h), ...ask(h, x, q, null, { from: f, ...(lacks(me, h, o.for) ? { mk: o.for } : {}) }), go(f), mv(x, q, f, id)],
          m: D(h) + c.span(h, f) + 7,
          p: clamp(0.45 + like / 160 - (t - no < 7200 ? 0.3 : 0), 0.1, 0.92) * (0.05 + 0.95 * up),
          sh: 4 + me.t.겁 * 4 + 2 * me.mem.owe.length + 16 * (1 - up),
          n: have + q,
          ask: h,
        });
      }
      const eyes = 0.2 + 0.8 * awake(me, f, c);
      L.push({
        s: [...to(f), mv(x, Math.min(k, 3), f, id, { sly: true })],
        m: D(f) + 2,
        p: 0.9,
        sh: 38 * p13(me.t.정직) + eyes * (10 + 14 * me.t.겁),
        n: have + Math.min(k, 3),
        sly: true,
      });
    }
  return L;
}
// 방금 찾아갔는데 없던 사람은 다시 보거나 듣기 전까지 찾아 나서지 않는다
// 가 봤더니 없던 사람을 얼마 만에 다시 찾아가 보나. 마음이 가는 사람일수록, 성미가 급할수록 이르다. 분, 잠정
export const wait4 = (me, q) => 170 - 60 * me.t.성미 - 0.7 * Math.max(0, rel(me, q).like);
const lostNow = (me, q, c) => (me.mem.nogo?.[q] ?? -1e9) > c.t - wait4(me, q) && !c.near.some((v) => v.id === q);
export const costOf = (me, m, c) => cost(me, m, c),
  loss = (me, x, n) => lose(me, x, n),
  dwellOf = (me, h) => dwell(me, h),
  crew2 = (me) => crew(me).length;
const cost = (me, m, c) =>
  m * (0.052 - 0.028 * me.t.부지런 + 0.13 * p15(me.g.피로 / 100)) + (c.dark > 0.6 ? m * 0.06 + me.t.겁 * 4 : 0) + (c.wet ? m * 0.08 : 0);
const stash = (me, x, n) => [go(me.home), mv(x, n, P_(me.id), me.home)];
// ---- 지금 할 만한 일들
// 제 몸을 돌보는 일은 앓아도 덜 끌리지 않는다
const BODILY = new Set(['허기', '목마름', '피로', '추움', '앓음', '볼일', '비', '불길', '쉼', '어둠']);
// 어린 만큼(0~1): 뛰노는 것이 좋은 나이에서 차츰 준다
const youth = (q) => clamp((17 - PEOPLE[q].age) / 5, 0, 1);
// 젖은 몸으로, 또는 비를 맞으며 밖에 있을 만큼 더 추워지리라 여긴다. 무슨 일을 하러 나서든 같은 저울에서 빠진다
const chilled = (me, s, why, c) => {
  const r = (globalThis.NOCH ? 0 : 0.14) * Math.max(c.wet ? 1 : 0, me.wet > 20 ? me.wet / 100 : 0);
  if (!r || why === '추움' || why === '비') return 0;
  let n = 0,
    at = me.at;
  const out = (k) => k && !HOMES[k] && !spot(me, k)?.see?.roof;
  for (const k of s) {
    if (k.a === '이동') {
      n += /^p\d/.test(k.to ?? '') ? 6 : at === k.to ? 0 : (c.span?.(at, k.to) ?? 6);
      at = k.to;
    } else if ((k.a === '힘' || k.a === '잇기' || k.a === '손쓰기') && out(k.b?.ref ?? at)) n += 30;
    else if (k.a === '쉼' && out(k.at ?? at)) n += k.n ?? 10;
    else if (k.a === '옮김' && out(at)) n += 1;
  }
  return n ? press(Math.min(100, me.g.추움 + n * r)) - press(me.g.추움) : 0;
};
export function consider(me, c) {
  const L = [],
    t = c.t,
    h = c.h,
    g = me.g,
    id = P_(me.id),
    kid = isChild(me.id),
    small = me.age < 10,
    weak = clamp((me.sick - 22) / 62, 0, 1),
    ill = weak > 0,
    T = me.t,
    home = me.home,
    add = (why, v, s, o) => {
      v -= chilled(me, s, why, c) + (me.mem.way ? fording(me, c, s) : 0);
      if (weak && !BODILY.has(why)) v = v * (1 - 0.72 * weak) - 9 * weak * weak;
      if (me.mem.deep && v > 30 && me.g && !s.some((k) => k.ford)) {
        const i = s.findIndex((k) => k.a === '이동' && barred(me, k.to ?? ''));
        if (i >= 0) {
          const w = wading(me, c);
          if (g[why] > 60 && (why === '허기' || why === '목마름')) v = Math.max(v, press(g[why]) * 0.95);
          /* 건너가면 한 끼가 아니라 찰 때까지 먹는다 */ v -= w.v;
          if (v > 0) L.push({ why, v, s: [...s.slice(0, i), ...w.s(s[i].to)], ...o });
          return;
        }
      }
      if (
        v > 0 &&
        s.length &&
        !(me.mem.deep && s.some((k) => (k.a === '이동' || k.a === '쉼') && barred(me, k.to ?? k.at ?? '') && !k.ford)) &&
        !s.some((k) => k.a === '이동' && /^p\d/.test(k.to ?? '') && lostNow(me, num(k.to), c))
      )
        L.push({ why, v, s, ...o });
    } /* 막힌 줄 아는 데로는 나서지 않는다 */,
    D = (ref) => (me.at === ref ? 0 : c.dist(ref)),
    to = (ref) => (me.at === ref ? [] : [go(ref)]);
  // 어디 있는지 모르는 것은 찾아다닌다. 전에 그것이 있던 곳과 닮아 보이는 데부터 가 보고, 닮은 데가 없으면 아직 가 보지 않은 데로 간다
  const seek = (why, v) => {
    for (const s in me.mem.place) {
      const S = spot(me, s);
      if (S.been || S.own) continue;
      let k = 0.45;
      for (const q of me.mem.like?.[why] ?? []) if (S.see[q]) k = 1;
      add(why, v * k - cost(me, D(s), c), [...to(s), wait(2)], { hunt: s });
    }
  };
  // 먹기 · 마시기
  const meal = hb(me, '끼니', h) > 0.9,
    table = me.at === home ? c.near.filter((q) => kin(me.id, q.id) && q.eating).length : 0;
  const fast = T.믿음 > 0.55 && h > 4.5 && h < 8 && t - (me.prayed ?? -1e9) > 700 && g.허기 < 78; // 믿음이 깊으면 아침 기도 전에는 먹지 않는다
  if (g.허기 > (meal || table ? 34 : 41))
    for (const x of [...foods(me), ...lists(me).odd]) {
      const e = eff(me, x),
        u = e.h,
        risk = dare(me, e);
      if (u < 2) continue;
      const n = e.odd > 0.5 ? 1 : clamp(Math.round((g.허기 - 6) / u), 1, u < 12 && X[x].trade ? 4 : 3),
        gain =
          press(g.허기) -
          press(g.허기 - u * n) +
          (meal ? 5 : 0) +
          (table ? 7 : 0) -
          (fast ? 9 : 0) -
          risk +
          (e.ill ? 0 : lure(x) * (me.age < 14 ? 0.55 : 0.25));
      for (const w of reach(me, x, n, c))
        add(
          '허기',
          gain * w.p * Math.min(1, w.n / n) - cost(me, w.m, c) - w.sh * (w.sly && small ? 0.8 : 1),
          [...w.s, mv(x, Math.min(n, w.n), id, 'm' + me.id)],
          { sly: w.sly, ask: w.ask, x },
        );
    }
  if (g.허기 > 78)
    for (const x of lists(me).raw)
      for (const w of reach(me, x, 4, c, { own: true }))
        add(
          '허기',
          (press(g.허기) - press(g.허기 - me.mem.tried[x].raw * 4)) * 0.7 - cost(me, w.m, c),
          [...w.s, mv(x, Math.min(4, w.n), id, 'm' + me.id)],
          { x },
        ); // 굶으면 날것이라도 씹는다
  if (g.목마름 > 24 || c.woke) {
    let got = 0;
    for (const x of [...drinks(me), ...lists(me).odd]) {
      const e = eff(me, x);
      if (e.d < 8) continue;
      const n = clamp(Math.round((g.목마름 + 4) / e.d), 1, 3),
        gain =
          press(g.목마름 + (c.woke ? 14 : 0)) -
          press(g.목마름 - n * e.d) +
          (c.woke ? 6 : 0) -
          dare(me, e) * 0.5 +
          (e.h > 2 ? Math.max(0, press(g.허기) - press(Math.max(0, g.허기 - e.h * n))) * 0.6 - lose(me, x, n) * 0.6 : 0);
      for (const w of reach(me, x, n, c, { most: 2 })) {
        got = 1;
        add('목마름', gain * w.p - cost(me, w.m, c) - w.sh, [...w.s, mv(x, Math.min(n, w.n), id, 'm' + me.id)], { sly: w.sly, x });
      }
    }
    if (!got) seek('목마름', press(g.목마름));
  }
  if (g.허기 > 40 && !foods(me).some((x) => Object.keys(me.mem.stock).some((r) => bel(me, r, x) >= 1))) seek('허기', press(g.허기) * 0.8);
  // 눕기 · 앉기
  const nightly = c.dark > 0.6 ? clamp((g.피로 - 24) * 0.55, 0, 24) + (small ? 6 : 0) : 0;
  relief(me, c, add);
  shelter(me, c, add);
  catching(me, c, add);
  if (g.피로 > 22 || ill || c.late) {
    const v = press(g.피로) * (c.late ? 1 : 0.3 + 0.7 * weak) + nightly * Math.min(1, g.피로 / 30) + 40 * weak;
    if (c.late || ill || g.피로 > 78 || nightly) add('피로', v - cost(me, D(home), c) * 0.6, [...to(home), { a: '쉼', pose: '눕기', at: home }]);
    {
      const N = JOIN && (c.late || g.피로 > 78 || nightly) ? rests(me, c) : null;
      if (N) add('피로', v + N.v - cost(me, D(N.k), c) * 0.6, [...(me.at === N.k ? [] : [go(N.k)]), { a: '쉼', pose: '눕기', at: N.k, nest: 1 }]);
    }
    if (g.피로 > 86) add('피로', v + (g.피로 - 86) * 6 - 14, [{ a: '쉼', pose: '눕기', at: me.at }]);
  }
  if (g.피로 > 24 && !c.late && !c.wet)
    for (const s of [...where(me, (S, q) => S.see.seat && !S.see.foul && !S.alms && q !== me.at), me.at])
      if (!spot(me, s)?.see.foul)
        add(
          '피로',
          press(g.피로) * 0.2 + (h > 11.5 && h < 15 ? 2 : 0) + (c.t - (me.worked ?? -1e9) < 60 ? 2.5 : 0) - cost(me, s === me.at ? 0 : D(s), c),
          [...(s === me.at ? [] : to(s)), { a: '쉼', pose: '앉기', at: s, n: 25 }],
        );
  if (me.gut > 52)
    for (const s of [...(HOMES[home] ? [home] : []), ...where(me, (S) => S.use.볼일 || (S.see.foul && S.see.seat))])
      add('볼일', press(me.gut) * 0.9 + (c.woke ? 4 : 0) + (s === home ? (c.late ? 3 : -3) : 1) - cost(me, D(s), c) * 1.2, [
        ...to(s),
        { a: '쉼', pose: '앉기', at: s, n: 4, relief: 1 },
      ]);
  if (me.gut > 70 && !HOMES[me.at])
    add('볼일', press(me.gut) * 0.9 - 11 - 5 * c.near.filter((q) => !q.sleep).length, [
      { a: '쉼', pose: '앉기', at: me.at ?? null, n: 4, relief: 1, off: 1 },
    ]); // 급하면 사람 눈을 피해 한데서 본다
  if (me.down) return L;
  if (!c.late && me.age >= 6 && HOMES[home]) {
    const W = drinks(me).find((x) => X[x].wash);
    if (me.grime > 55 && W && bel(me, home, W) >= 2)
      add('몸가짐', (me.grime - 50) * 0.22 + (c.woke ? 5 : 0) - cost(me, D(home), c), [...to(home), mv(W, 1, home, id), mv(W, 1, id, 'b' + me.id)]);
    const O = GARB.find((x) => bel(me, home, x) >= 1);
    if (me.worn >= 3 && O)
      add('몸가짐', 4 + me.worn * 0.9 + (c.woke ? 5 : 0) - cost(me, D(home), c), [...to(home), mv(O, 1, home, id), mv(O, 1, id, 'b' + me.id)]);
  }
  // 살림: 있는 데서 가져다 놓기, 바꾸러 가기
  const dil = (0.55 + 0.75 * T.부지런) * (HOMES[home] ? 1 : 0.2) * ripe(me, 11),
    dayk = c.late ? 0.25 : 1;
  const carry = Object.keys(me.hand).filter((x) => !X[x].trash && held(me, x) > 0);
  // 해 지기 전에 등에 쓸 초를 챙겨 둔다
  const lampw = ways().find((w) => kindOf(w.r) === 'lamp'),
    wick = lampw && Object.keys(lampw.need)[0],
    wk = wick && tap(me, wick),
    dusk = lampw && h > 16 && h < 20 && hb(me, lampw.key, 18.7) > 1;
  if (dusk && h < 18.7 && held(me, wick) < 4 && wk) add('어둠', 13 - cost(me, D(wk), c), [...to(wk), mv(wick, 7, wk, id)]);
  for (const x of carry) {
    if (x === wick && dusk) continue;
    const n = held(me, x),
      keep = eff(me, x).h && me.at !== home ? 1 : 0,
      src = isTool(x) && me.mem.from?.[x];
    if (src && src !== home && spot(me, src))
      /* 쓰던 연장은 집어 온 데에 도로 갖다 놓는다 */ add('살림', 6 + 6 * T.정직 - cost(me, D(src), c) * 0.4, [...to(src), mv(x, n, id, src)]);
    else if (n > keep)
      add('살림', 5 + kg(me.hand) * 0.8 + sum(me, x, n) * 0.25 - cost(me, D(home), c) * 0.4 - (me.at === home ? 0 : 3), [
        ...to(home),
        mv(x, n, id, home),
      ]);
  }
  // 두고 온 것을 가지러 간다. 못 쓸 것은 거름더미로 치운다
  const dump = usedFor(me, '버림'),
    holds = (s, x) => ways().some((w) => w.r.on && w.r.of?.[x] && thing(s) === w.r.on);
  if (me.age >= 7)
    for (const s in me.mem.stock) {
      const K = me.mem.stock[s],
        S = spot(me, s);
      if (s === dump || (s[0] === 'h' && s !== home) || (S && s === home)) continue;
      if (S && !S.gift && !S.alms)
        for (const x in K)
          if (
            K[x].n >= 2 &&
            !S.wild?.[x] &&
            !X[x].trash &&
            !X[x].pray &&
            !X[x].tap &&
            !X[x].blunt &&
            !WANT[s]?.[x] &&
            crave(me, x) > 0.15 &&
            c.t - K[x].t < 2880
          ) {
            const n = Math.min(room(me, x), Math.floor(K[x].n));
            if (n >= 2)
              add('살림', sum(me, x, n) * dil * 0.9 + 3 - cost(me, D(s) + c.span(s, home), c), [...to(s), mv(x, n, s, id), ...stash(me, x, n)], {
                x,
              });
          }
      if (dump)
        for (const x in K) {
          if (!(
            X[x].trash ||
            (X[x].over && s === home && K[x].n > X[x].over + 4) ||
            (X[x].tap && !X[x].common && tap(me, x) === dump && !holds(s, x))
          ))
            continue;
          const w = Math.floor(K[x].n) - (s === home ? (X[x].some ?? X[x].over ?? 0) : (X[x].over ?? 0)),
            n = Math.min(w, room(me, x));
          if (w >= (x === SPOIL ? 2 : s === home ? 4 : 6) && n >= 1 && c.t - K[x].t < 2880)
            add(
              '살림',
              (s === home ? 7 : S?.alms ? 4 + 8 * T.믿음 : 2) + Math.min(w, 10) * (0.5 + 1.2 * T.부지런) - cost(me, D(s) + c.span(s, dump), c) * 0.7,
              [...to(s), mv(x, n, s, id), go(dump), mv(x, n, id, dump)],
              { x },
            );
        }
    }
  if (dump)
    for (const x in me.hand) if (X[x].trash && held(me, x) >= 1) add('살림', 12 - cost(me, D(dump), c) * 0.4, [...to(dump), mv(x, 99, id, dump)]);
  // 함께 쓰는 자리에 있어야 할 것이 모자라면 채운다: 가진 것을 가져다 놓거나, 만들 줄 알면 만든다
  if (me.age >= 11 && !c.late)
    for (const s in WANT)
      if (spot(me, s))
        for (const x in WANT[s]) {
          const n = WANT[s][x],
            b = bel(me, s, x),
            left = b < n && isTool(x) && Object.keys(me.mem.stock).find((q) => q !== s && spot(me, q) && !WANT[q]?.[x] && bel(me, q, x) >= 1);
          if (left) add('살림', 20 * dil - cost(me, D(left) + c.span(left, s), c), [...to(left), mv(x, 1, left, id), go(s), mv(x, 1, id, s)], { x });
          if (b >= n || !me.mem.stock[s]?.[x]) continue;
          const v = 8 + 7 * T.인정 + 14 * (1 - b / n) + (isTool(x) ? 5 : 0),
            own = Math.floor(bel(me, home, x)) - (X[x].tap ? 1 : 0),
            k = Math.min(own, n * 2, room(me, x));
          if (left) continue;
          if (k >= 1) add('살림', v * dil - cost(me, D(home) + c.span(home, s), c), [...to(home), mv(x, k, home, id), go(s), mv(x, k, id, s)], { x });
          else
            for (const w of ways())
              if (w.out === x && (me.sk[w.key] ?? 0) >= 0.3) {
                const q = make(me, w, c, dil, v * (0.5 + 0.7 * me.sk[w.key]), (at0) => [mv(x, 99, at0, id), go(s), mv(x, 99, id, s)]);
                if (q) {
                  delete q.joy;
                  L.push(q);
                }
              }
        }
  if (me.age >= 6)
    for (const x of gather(me))
      if (crave(me, x) > 0.3 && room(me, x) >= 2) {
        const big = X[x].big && X[x].common,
          low = big && parch(me, 0.27),
          n = Math.min(room(me, x), big ? (low ? (T.정직 + T.인정 > 1.1 ? 3 : 7) : 9) : 8),
          v = sum(me, x, n) * dil * dayk;
        for (const w of reach(me, x, n, c, { own: true }))
          if (w.ref && w.ref !== home && !spot(me, w.ref)?.alms)
            add('살림', v * Math.min(1, w.n / n) + hb(me, x, h) - cost(me, w.m + c.dist(home), c) - 1.5, [...w.s, ...stash(me, x, w.n)], { x });
      }
  if (ripe(me, 12) > 0 && !c.hush)
    for (const x of TRADE)
      if (crave(me, x) > 1.1 && !held(me, x))
        for (const b in HOMES) {
          if (b === home) continue;
          const have = bel(me, b, x);
          if (have < 3 || t - belT(me, b, x) > 7200) continue;
          const F = dwell(me, b),
            no = Math.max(-1e9, ...F.map((q) => rel(me, q).no));
          if (t - no < 1080 || t - (me.mem.empty[b] ?? -1e9) < 170) continue;
          const n = Math.min(6, Math.floor(have * 0.6)),
            like = F.length ? Math.max(...F.map((q) => rel(me, q).like)) : 0;
          for (const y of TRADE) {
            if (y === x) continue;
            const s = spare(me, y),
              want = Math.ceil((n * X[x].val) / X[y].val);
            if (s < 1 || bel(me, b, y) > 9) continue;
            const m = Math.min(s, want, room(me, y)),
              q = Math.min(n, Math.max(1, Math.round((m * X[y].val) / X[x].val)));
            if (m < 1) continue;
            add(
              '살림',
              (sum(me, x, q) * dil - lose(me, y, m)) * clamp(0.6 + like / 200, 0.2, 1) - cost(me, D(home) + c.span(home, b) * 2, c) - 1,
              [...to(home), mv(y, m, home, id), go(b), ...ask(b, x, q, { x: y, n: m }), ...stash(me, x, q)],
              { x, swap: y },
            );
          }
          if (
            (eff(me, x).h && foodAt(me, home) < crew(me).length * 32) ||
            (!eff(me, x).h && target(me, x) >= 6 && bel(me, home, x) < target(me, x) * 0.4)
          )
            add(
              '살림',
              sum(me, x, Math.min(n, 4)) * dil * clamp(0.4 + like / 160, 0.1, 0.9) - cost(me, D(b) + c.span(home, b), c) - 5 - me.mem.owe.length * 2,
              [...to(b), ...ask(b, x, Math.min(n, eff(me, x).h ? 4 : 6)), ...stash(me, x, Math.min(n, 6))],
              { x },
            );
        }
  // 바닥에 떨어져 있는 것을 봤다: 주워 놓고, 깨진 것은 치운다. 제가 떨어뜨린 것이면 더 마음이 쓰인다
  if (me.age >= 5)
    for (const s in me.mem.fell ?? {}) {
      const S = spot(me, s),
        own = s === home || S?.own === home;
      if (!own && (s[0] === 'h' || S?.own)) continue;
      for (const o of me.mem.fell[s]) {
        if (t - o.t > 1440 || room(me, o.x) < 1) continue;
        const v = (o.mine ? 15 : own ? 7 : S?.alms ? 3 + 9 * T.믿음 : 2) + 8 * T.부지런 * (o.mine || own || S?.alms ? 1 : 0.4) - cost(me, D(s), c);
        if (X[o.x].trash) {
          if (dump)
            add('살림', v - cost(me, c.span(s, dump), c) * 0.6, [...to(s), mv(o.x, 1, s, id, { off: o.at }), go(dump), mv(o.x, 99, id, dump)], {
              x: o.x,
              whom: 'fell',
            });
        } else if (S?.alms || !S?.wild?.[o.x])
          add('살림', v, [...to(s), mv(o.x, 1, s, id, { off: o.at }), mv(o.x, 1, id, s)], { x: o.x, whom: 'fell' });
      }
    }
  // 바꿈: 드는 것을 모으고, 하는 곳으로 가고, 나온 것을 집에 둔다
  // 주린데 먹을 것이 어디에도 없는 줄 알면, 먹을 것으로 이어지는 일이 허기만큼 급해진다
  const famine = g.허기 > 66 && !knows(me, '허기');
  if (me.age >= 7)
    for (const w of ways()) {
      const k = w.r.to && (X[w.out]?.joy || isTool(w.out)) ? null : make(me, w, c, dil * dayk * ripe(me, 12));
      if (k) {
        if (famine && feeds(me, w.out)) k.v += press(g.허기) * 0.7 * (0.4 + 0.6 * (me.sk[w.key] ?? 0));
        if (weak) k.v = k.v * (1 - 0.72 * weak) - 9 * weak * weak;
        if (k.v > 0) L.push(k);
      }
    }
  // 불 위에 두고 온 것이 다 될 때가 되면 마음이 쓰인다. 다른 데 정신이 팔리거나 때를 잘못 어림하면 태운다
  for (const o of me.mem.hot) {
    const left = o.due - t,
      d = D(o.ref);
    if (left <= d + 7 && room(me, o.x) >= 1)
      add(
        '살림',
        24 + sum(me, o.x, o.n) * 0.4 - cost(me, d, c) * 0.5,
        [
          ...to(o.ref),
          wait(60, { til: o }),
          mv(o.x, 99, o.ref, id, { off: o.at }),
          ...(o.ref === home ? [mv(o.x, 99, id, home)] : stash(me, o.x, 99)),
        ],
        { x: o.x, whom: 'hot' },
      );
  }
  // 쓸모보다 재미로 만드는 것: 엮어서 좋아하는 사람에게 준다
  if (me.age >= 5 && !c.late && !c.wet && t - (me.mem.joy ?? -1e9) > 1440)
    for (const w of ways())
      if (X[w.out]?.joy) {
        let b = null,
          bv = 25;
        for (const q of c.near) {
          const v = rel(me, q.id).like;
          if (!q.sleep && q.id !== me.id && v > bv) {
            bv = v;
            b = q.id;
          }
        }
        const k = make(
          me,
          w,
          c,
          1,
          press(g.심심) * (kid ? 0.7 : 0.2) + 7 * X[w.out].joy * (0.4 + T.인정) + (kid ? 4 : 0),
          b ? [go(P_(b)), mv(w.out, 1, id, P_(b))] : stash(me, w.out, 1),
        );
        if (k) {
          k.why = '심심';
          if (b) k.whom = b;
          L.push(k);
        }
      }
  // 남의 괴로움: 본 것과 들은 것에서
  tending(me, c, add);
  // 하루 넘게 보이지 않는 사람이 마음에 걸린다
  if (!c.late)
    for (const q in me.mem.rel) {
      const den = liveAt(me, +q);
      if (!den || !face(me, +q)) continue;
      const s = me.mem.seen[q],
        gone = t - (s?.t ?? 330);
      if (gone < 1300 || (kin(me.id, +q) && den === home) || t - (s?.looked ?? -1e9) < 500) continue;
      add(
        '걱정',
        (me.mem.rel[q].like / 100) * 9 + T.인정 * 7 + Math.min(8, gone / 700) - cost(me, c.dist(den), c) - 2 - 12 * (1 - ripe(me, 14)),
        [go(den), { a: '말', to: +q, open: 1 }, wait(8)],
        { whom: q, looks: +q },
      );
    }
  // 일러 준 데로 가 본다
  if (me.mem.led && t - me.mem.led.t < 180 && me.at !== me.mem.led.at && !c.near.some((v) => v.id === me.mem.led.w))
    add('걱정', 16 + 8 * T.인정 - cost(me, c.dist(me.mem.led.at), c), [go(me.mem.led.at), { a: '말', to: me.mem.led.w, open: 1 }], {
      whom: me.mem.led.w,
    });
  // 하기로 한 일
  for (const v of me.mem.vow ?? []) {
    const d = Math.floor(t / 1440);
    if (v.day > d || t - v.t > 4320 || c.late) continue;
    const val = 9 + 13 * T.정직 + rel(me, v.to).like * 0.06;
    if (v.k.a === '이동') {
      if (h > 5.5 && h < 12) add('약속', val - cost(me, D(v.k.to), c), [...to(v.k.to), wait(25)], { whom: v.to, vow: v });
    } else {
      const w = ways().find((q) => q.name === v.k.p),
        den = liveAt(me, v.to),
        k = w && make(me, w, c, 1, val, (at0) => [mv(w.out, 99, at0, id), ...(den ? [go(den), mv(w.out, 99, id, P_(v.to), { any: 1 })] : [])]);
      if (k) {
        k.why = '약속';
        k.vow = v;
        delete k.joy;
        L.push(k);
      }
    }
  }
  // 믿음
  const shrine = near1(me, c, (S) => S.use.빔),
    belfry = usedFor(me, '부름'),
    bell = t - (me.mem.bell ?? -1e9),
    pious = T.믿음;
  if (shrine && (!c.late || pious > 0.7)) {
    const v =
      press(g.신심) * 0.4 +
      (bell < 40 ? 6 + 13 * pious : 0) +
      me.mem.guilt * 14 * T.정직 +
      (me.mem.awe ?? 0) * 8 * pious -
      (t - (me.prayed ?? -1e9) < 300 ? 26 : 0);
    if (!small || c.near.some((q) => parentOf(q.id, me.id) && q.going === shrine))
      add('신심', v - cost(me, D(shrine), c), [...to(shrine), ...pray(me, c, shrine)]);
    let f = null,
      fv = 0;
    for (const x of foods(me)) {
      const n = bel(me, home, x),
        q = X[x].trade && n >= 2 ? Math.min(n, 9) * me.mem.tried[x].h : 0;
      if (q > fv) {
        fv = q;
        f = x;
      }
    }
    if (f && me.age > 14 && t - (me.mem.gave ?? -1e9) > 2880 && spot(me, shrine).alms && home !== spot(me, shrine).alms)
      add(
        '신심',
        v * 0.7 +
          6 * pious +
          ((me.mem.dry ?? 0) > 4 ? 9 * pious : 0) +
          (me.mem.awe ?? 0) * 6 -
          lose(me, f, 2) * 0.6 -
          cost(me, D(home) + c.span(home, shrine), c),
        [...to(home), mv(f, 2, home, id), go(shrine), mv(f, 2, id, shrine), ...pray(me, c, shrine)],
      );
  }
  if (!shrine && !c.late) {
    const v = press(g.신심) * 0.3 + me.mem.guilt * 12 * T.정직 + (me.mem.awe ?? 0) * 6 * pious - (t - (me.prayed ?? -1e9) < 300 ? 26 : 0);
    add('신심', v, pray(me, c, me.at ?? null));
  } // 빌 자리가 없으면 있는 데서 빈다
  if (belfry && me.age > 13 && bell > 300 && ((h > 5.1 && h < 6.6) || (h > 17.9 && h < 19.2)))
    add('신심', 9 * pious * pious + hb(me, belfry, h) * 1.6 - cost(me, D(belfry), c) * 0.6 - 4, [...to(belfry), { a: '닿음', to: belfry, how: 2 }], {
      key: belfry,
    });
  const grave = usedFor(me, '그리움');
  if (me.lost && grave && !c.late && !c.wet) {
    const v = me.grief * 0.16;
    for (const x in X)
      if (X[x].see?.includes('고움') && !X[x].joy)
        for (const w of reach(me, x, 1, c, { own: true }))
          add('그리움', v - cost(me, w.m + c.span(w.ref ?? me.at, grave), c), [
            ...w.s,
            go(grave),
            mv(x, 1, id, grave),
            { a: '쉼', pose: '앉기', at: grave, n: 18 },
          ]);
  }
  // 빚과 되갚음
  for (const o of me.mem.owe)
    if (t - o.t > 1300 && t - (o.tried ?? -1e9) > 240 && liveAt(me, o.to)) {
      const x =
        bel(me, home, o.x) >= o.n + (o.mk ? 0 : 1)
          ? o.x
          : o.mk
            ? null
            : [...foods(me), ...TRADE.filter((y) => !eff(me, y).h)].find((y) => spare(me, y) * X[y].val >= o.n * X[o.x].val);
      if (!x) continue;
      const n = Math.max(1, Math.ceil((o.n * X[o.x].val) / X[x].val));
      if (n > room(me, x) || bel(me, home, x) < n) continue;
      add('빚', 6 + 12 * T.정직 - lose(me, x, n) * 0.4 - cost(me, D(home) + c.span(home, liveAt(me, o.to)), c), [
        ...to(home),
        mv(x, n, home, id),
        go(liveAt(me, o.to)),
        mv(x, n, id, P_(o.to), { any: 1, debt: o }),
      ]);
    }
  // 할 말이 남은 사람에게 간다
  for (const s of me.mem.say)
    if (t - s.t < 2880 && !(s.tried > t - 180)) {
      const v = s.c?.day
        ? 16
        : ({ 사과: 6 + 12 * T.정직, 나무람: 5 + 12 * T.성미 + rel(me, s.to).sore * 0.12, 고마움: 5, 알림: 7, 부탁: 7, 달램: 6 }[s.tone] ?? 4);
      if (c.hush || (small && !s.via)) continue;
      const q = me.mem.seen[s.to],
        ref = q && t - q.t < 90 && q.at ? q.at : liveAt(me, s.to);
      if (ref) add('할 말', v - cost(me, c.dist(ref), c), [go(ref), { a: '말', ...s, done: s }], { whom: s.to });
    }
  // 사람 곁 · 해넘이 · 놀이
  if (!c.late) {
    const lone = press(g.외로움) * 0.42,
      bore = press(g.심심) * (kid ? 0.75 : 0.3),
      sunset = h > 16.6 && h < 18.9 && c.sky !== '비';
    if (sunset)
      for (const at0 of where(me, (S) => S.see.view && !S.see.foul)) {
        const w = c.near.find((q) => q.id !== me.id && rel(me, q.id).like > 35 && !q.busy);
        add(
          '심심',
          lone * 0.5 + bore + 9 * spot(me, at0).see.view + (spot(me, at0).see.seat ? 0 : -3) + (w ? 4 : 0) + hb(me, at0, h) - cost(me, D(at0), c),
          [
            ...(w && !w.child && me.at !== at0 ? [{ a: '말', to: w.id, tone: '부탁', c: { a: '이동', w: w.id, to: at0, with: me.id } }] : []),
            ...to(at0),
            { a: '쉼', pose: '앉기', at: at0, n: 45 },
          ],
        );
      }
    for (const at0 of where(me, (S) => S.see.seat && S.folk > 0.5 && !S.see.foul && !S.alms && !S.see.roof))
      add('외로움', (lone + bore * 0.4 + 2 * T.말수) * Math.min(1.15, 0.45 + 0.2 * spot(me, at0).folk) - cost(me, D(at0), c) - (c.wet ? 8 : 0), [
        ...to(at0),
        { a: '쉼', pose: '앉기', at: at0, n: 22 },
      ]);
    if (me.age > 5 && !c.wet)
      for (const s in me.mem.place) {
        const S = spot(me, s);
        if (S.been || S.own || S.see.foul) continue;
        add('심심', bore * 0.9 + 5 * (1 - T.겁) - cost(me, D(s), c), [...to(s), wait(3)], {});
      } // 가 보지 않은 데가 궁금하다
    let b = null,
      bv = 0;
    for (const q in me.mem.rel) {
      if (!face(me, +q) || lostNow(me, +q, c)) continue;
      const v =
        rel(me, +q).like -
        (kin(me.id, +q) && liveAt(me, +q) === home ? 40 : 0) -
        (isChild(+q) !== kid ? 25 : 0) -
        ((me.mem.seen[q]?.met ?? -1e9) > t - 400 ? 30 : 0);
      if (v > bv) {
        bv = v;
        b = +q;
      }
    }
    if (b && !small) {
      const s = me.mem.seen[b],
        ref = s && t - s.t < 120 && s.at ? s.at : liveAt(me, b);
      if (ref)
        add('외로움', lone * (0.6 + bv / 140) + bore * 0.4 - cost(me, c.dist(ref), c) - 1, [go(ref), { a: '말', to: b, open: 1 }, wait(14)], {
          whom: b,
        });
    }
    if (youth(me.id) > 0 && !c.wet) {
      const f = c.near.filter((q) => youth(q.id) > 0 && q.id !== me.id && !q.sleep && !q.sick);
      if (f.length)
        add('심심', (bore + 6) * youth(me.id) * (0.4 + 0.6 * youth(f[0].id)) + rel(me, f[0].id).like * 0.05, tag(f[c.pick(f.length)].id), {
          key: '놀이',
        });
      else
        for (const q of KIDS)
          if (q !== me.id && face(me, q)) {
            const s = me.mem.seen[q],
              ref = s && t - s.t < 150 && s.at ? s.at : liveAt(me, q);
            if (ref)
              add('심심', bore * 0.9 * youth(me.id) * youth(q) + rel(me, q).like * 0.05 - cost(me, c.dist(ref), c) * 0.7, [go(ref), ...tag(q)], {
                whom: q,
                key: '놀이',
              });
          }
    }
  }
  // 문 앞의 일: 약속한 날, 눈앞에 열린 문
  doorway(me, c, add);
  /* 불편을 덜어 보려는 마음은 배가 차고 먹을 것과 땔 것이 있을 때의 것이다. 주리거나 곳간이 비면 그만큼 뒤로 밀린다 */ const ease =
      clamp(1.5 - g.허기 / 62, 0.12, 1) *
      (HOMES[home] ? (foodAt(me, home) < crew(me).length * 40 ? 0.55 : 1) * (FUEL && bel(me, home, FUEL) < 1 ? 0.6 : 1) : 1),
    calm = (why, v, s, o) => add(why, why === '불편' && v > 0 ? v * ease : v, s, o);
  if (JOIN)
    building(me, c, add, calm, {
      held,
      bel,
      kg,
      strong,
      cost,
      dig: WATER?.as[0],
      mate: (q) => {
        const near =
          c.near
            .filter((o) => !o.child && !o.sleep && !o.sick && !o.busy && o.id !== q.id && (kin(q.id, o.id) || rel(q, o.id).like > 35))
            .sort((a, b) => (kin(q.id, b.id) ? 40 : 0) + rel(q, b.id).like - (kin(q.id, a.id) ? 40 : 0) - rel(q, a.id).like)[0]?.id ??
          PEOPLE.findIndex((o, i) => o && i !== q.id && o.home === PEOPLE[q.id].home && o.age > 15);
        return near > 0 && !(q.mem.nogo?.[near] > c.t - wait4(q, near)) ? (q.mem.mate = near) : null;
      },
      craft: (q, x, c2, v) => {
        const w = ways().find((k) => k.out === x),
          k = w && make(q, w, c2, 1, v);
        return k;
      },
    });
  if (JOIN && me.mem.gone)
    mourning(me, c, add, { cost: (m) => cost(me, m, c), kin: (q) => kin(me.id, q), like: (q) => rel(me, q).like, mv, dig: JOIN.dig });
  if (WATER) draining(me, c, calm, { held, bel, strong: (q) => strong(q) - kg(q.hand), cost, w: (x) => X[x].w });
  // 차려입은 채로 살지는 않는다
  if (me.clad && !c.late) add('몸가짐', 24 - cost(me, D(home), c), [...to(home), mv(me.clad, 1, 'b' + me.id, home)]);
  // 거들기: 눈앞에서 일하는 사람
  if (!c.late && me.age >= 6)
    for (const q of c.near)
      if (q.doing && q.left > 18 && q.id !== me.id && !q.hands.includes(me.id) && q.work && q.hands.length < 2)
        add(
          '정',
          (rel(me, q.id).like / 100) * 9 +
            T.인정 * 6 +
            (kin(me.id, q.id) ? 3 : 0) +
            (kid ? press(g.심심) * 0.12 : 0) +
            (rel(me, q.id).kind ?? 0) * 2 -
            q.left * 0.09 * (1 + g.피로 / 60) -
            (kid ? 1 : 3.5),
          lend(me, q),
          { whom: q.id },
        );
  // 함께 돌아가기: 아는 사람이 곁에서 같은 데로 떠난다
  for (const q of c.near)
    if (
      q.going &&
      q.id !== me.id &&
      q.going !== me.at &&
      (rel(me, q.id).like > 45 || parentOf(q.id, me.id)) &&
      (q.going === home || (small && parentOf(q.id, me.id)))
    )
      add('함께', 5 + (small ? 9 : 0) + (h > 17 ? 6 : 0) + rel(me, q.id).like * 0.04, [go(q.going, { with: q.id })]);
  if ((c.dark > 0.45 || h > 19) && me.at !== home) add('어둠', 4 + T.겁 * 7 + (small ? 10 : 0) + (c.late ? 6 : 0), [go(home)]);
  const sweet = spot(me, me.at)?.see.foul && near1(me, c, (S) => S.see.seat && !S.see.foul);
  add('쉼', 0.8, sweet ? [...to(sweet), { a: '쉼', pose: '앉기', at: sweet, n: 26 }] : [{ a: '쉼', pose: '앉기', at: me.at, n: 26 }]);
  return L;
}
// 몸에 익히는 일: 품은 뜻이 있는 사람은 하루에 한 번은 하고 싶고, 아이나 젊은이는 심심풀이로 따라 한다
const drill = (me, c) => {
  const t = clamp((c.t - (me.mem.drilled ?? -1e9)) / 1300, 0, 1);
  return (me.aim ? 8 + 10 * me.t.부지런 : me.age < 30 ? press(me.g.심심) * 0.2 : 0) * t * t;
};
// 무엇이 달라지면 얼마나 좋은가. 일의 이름이 아니라 세계의 무엇이 달라지는지로 따진다
export const worry = (me, k, v, c) => {
  const C = CARE[k];
  if (!C) return 0;
  let n = (C.v ?? 0) * Math.min(C.top ?? 1e9, v ?? 0);
  if (C.mul) n *= 0.5 + me.t[C.mul];
  for (const q in me.t) if (C[q]) n += C[q] * me.t[q];
  if (C.aim && me.aim) n += C.aim;
  if (C.rain && c.sky === '비') n += C.rain;
  if (C.kid && me.age < 15) n += C.kid;
  if (C.thirst)
    for (const x of drinks(me)) {
      const s = tap(me, x),
        m = s && me.mem.stock[s][x];
      if (m && X[x].tap) n += clamp(1 - m.n / ((m.top ?? 1) * 0.47), 0, 1) * C.thirst * Math.min(1, (v ?? 20) / 40);
    }
  return (C.n ?? 0) + n;
};
const ROOFED = (me, ref) => ref[0] === 'h' || !!spot(me, ref)?.see.roof;
// 거저 나거나 떠 오는 것 가운데 살림에 드는 것
const TRADE = Object.keys(X).filter((x) => X[x].trade);
const gather = (me) => {
  const L = new Set();
  for (const s in me.mem.place)
    for (const x in me.mem.place[s].wild ?? {}) if (me.mem.stock[s]?.[x] && !X[x].dull && !X[x].firm && (X[x].unit || eff(me, x).h)) L.add(x);
  return L;
};
// ---- 무엇으로 하면 되나. 해 보거나 본 것만 안다: how[일] = { d 어느 쪽으로, z 얼마나 세게, t: { 무엇으로 → 얼마나 잘 들었나 } }. 맨손은 '-' 로 적는다
const HANDS = '-',
  FULL = 2880; // 어른이 온 힘을 쏟는 1분의 일(J)
// 1분에 재료에 먹힌 일이, 온 힘을 쏟을 때의 몇 할인가. 사람의 힘과 솜씨는 뺀 값이라 누구에게나 같은 저울이다
export const felt = (me, name, act, v) => {
  const K = ((me.mem.how ??= {})[name] ??= { d: act.dir, z: act.size, t: {} }),
    x = act.x ?? HANDS,
    was = K.t[x];
  if (was === undefined || v >= Math.max(0, ...Object.values(K.t))) {
    K.d = act.dir;
    K.z = act.size;
  }
  K.t[x] = Math.round((was === undefined ? v : was * 0.5 + v * 0.5) * 100) / 100;
};
// 남이 하는 것을 봤다. 얼마나 잘 되는지는 눈에 보인다. 제가 해 본 것은 그대로 믿는다
export const watched = (me, e) => {
  const K = ((me.mem.how ??= {})[e.p] ??= { d: e.dir, z: e.size, t: {} });
  K.t[e.with ?? HANDS] ??= e.v;
};
// 살면서 해 온 일은 무엇으로 어떻게 하는지 안다
export const versed = (me, r) => {
  const b = finest(r);
  felt(me, called(r), { x: b.x, dir: bent(r), size: 1 }, Math.round((b.v / FULL) * 100) / 100);
};
export const prized = (me, name) => {
  const T = me.mem.how?.[name]?.t;
  let b = null,
    bv = 0;
  for (const x in T) if (T[x] > bv) ((bv = T[x]), (b = x));
  return b === HANDS ? null : b;
};
// 이 일을 어떻게 하는지. 해 보거나 본 적 없으면 닮은 일에 비춰 짐작한다
const knack = (me, w) => {
  const H = me.mem.how,
    n = called(w.push);
  if (H?.[n]) return H[n];
  let b = null,
    bv = 0;
  for (const v of ways()) {
    const K = v.push && v !== w && H?.[called(v.push)];
    if (!K || v.push.on !== w.push.on) continue;
    let q = 0,
      k = 0;
    for (const x in w.push.of) {
      let m = 0;
      for (const y in v.push.of) m = Math.max(m, looks(x, y));
      q += m;
      k++;
    }
    q = k ? q / k : 0.3;
    if (q > bv) {
      bv = q;
      b = K;
    }
  }
  return b;
};
// 이것으로 하면 얼마나 들까. 써 본 적 없는 것은 써 본 것과 닮은 만큼 듣는다고 여긴다
const hopeOf = (K, x) => {
  const k = x ?? HANDS;
  if (K.t[k] !== undefined) return K.t[k];
  let v = 0;
  for (const y in K.t) v = Math.max(v, K.t[y] * akin(x, y === HANDS ? null : y));
  return v;
};
// 있다고 믿는 것 가운데 가장 나은 것: 잘 들을수록 일이 짧고, 멀리 있을수록 가지러 가는 길이 길다. { x, src 어디 있나(null 이면 손), m 일하는 시간, far 더 걷는 시간 }
const arms = (me, w, at0, c) => {
  const K = knack(me, w);
  if (!K) return null;
  const top = Math.max(0.01, ...Object.values(K.t)),
    home = me.home,
    C = new Map([[null, null]]);
  for (const x in me.hand) if (held(me, x) >= 1) C.set(x, null);
  const near = (ref) => {
    for (const x in me.mem.stock[ref] ?? {})
      if (!C.has(x) && !w.need[x] && X[x] && !X[x].h && !X[x].tap && bel(me, ref, x) >= 1 && X[x].w <= strong(me) * 0.6) C.set(x, ref);
  };
  /* 함께 사는 사람이 제 몸처럼 지니는 것은 말없이 집어 쓰지 않는다 */ for (const o of PEOPLE)
    if (o?.kit && 'h' + o.home === home) for (const x of o.kit) if (!me.kit?.includes(x) && !C.has(x)) C.set(x, undefined);
  near(at0);
  near(home);
  for (const x in K.t)
    if (x !== HANDS && !C.has(x))
      for (const s in me.mem.stock) {
        const S = spot(me, s);
        if (S && !S.gift && !S.alms && (!S.own || S.own === home) && bel(me, s, x) >= 1 && !C.has(x)) C.set(x, s);
      }
  let b = null;
  for (const [x, src] of C) {
    if (src === undefined) continue;
    const v = hopeOf(K, x);
    if (v < top * 0.04) continue;
    const far = src && src !== at0 && src !== me.at ? c.span(src, at0) : 0,
      m = w.push.J / (FULL * v),
      n = m + far * 2 + (x ? X[x].w * 0.5 : 0);
    if (!b || n < b.n) b = { x, src, m, far, n };
  }
  if (!b) return null;
  /* 지치면 온 힘을 주지 못한다. 부지런한 사람은 더 버틴다. 잠정 */ const z =
    K.z * clamp(1 - ((me.g.피로 - 45) / 100) * (1.3 - 0.7 * me.t.부지런), 0.4, 1);
  return { ...b, m: b.m / z, d: K.d, z: Math.round(z * 100) / 100 };
};
// 곁에서 일하는 사람을 거든다. 같은 데에 같은 쪽으로 힘을 준다. 마땅한 것이 손에 없으면 붙들어 준다
const lend = (me, q) => {
  const k = q.work,
    b = { ref: k.ref, at: k.spot, i: k.i };
  if (k.a === '힘') {
    const x = k.tool,
      s = (y) => ({ a: k.a, with: y, on: k.on, dir: k.dir, size: k.size, aid: q.id, b });
    if (!x || held(me, x) >= 1) return [s(x ?? null)];
    const id = P_(me.id);
    return me.at === k.ref && bel(me, k.ref, x) >= 1 && X[x].w <= strong(me) * 0.6 ? [mv(x, 1, k.ref, id), s(x), mv(x, 1, id, k.ref)] : [s(null)];
  }
  if (k.a === '잇기') return [{ a: k.a, how: k.how, x: k.x, aid: q.id, b }];
  return [{ a: k.a, by: k.by, with: q.id, b }];
};
// ---- 불. 뜨거운 것은 어딘가에서 와야 한다: 거기 묻힌 불씨, 다른 데서 붙여 온 불, 마른 나무를 비벼 낸 불
const alive = (me, ref, t) => {
  const f = me.mem.fire?.[ref];
  return !!f && f.until + coal(ref) > t && !(me.mem.cold?.[ref] > f.t);
};
// at0 에 놓은 것 b 에 불을 붙이는 길. more 비비는 데 더 드는 나무, pre 먼저 할 것(불을 얻으러 가기), s 가서 할 것, m 걸리는 시간. x 불을 붙여 들고 갈 것
export const spark = (me, c, at0, b, x, from = me.at) => {
  const put = { a: '잇기', how: '얹음', hot: 1, b },
    lit = Object.keys(me.hand).some((y) => me.hand[y].some((l) => l.lit > c.t));
  if (lit || alive(me, at0, c.t)) return { more: 0, pre: [], s: [put], m: 4 };
  let F = null,
    fd = 1e9;
  for (const s of [me.home, ...Object.keys(me.mem.place)]) {
    const S = spot(me, s);
    if ((s[0] === 'h' && s !== me.home) || (S?.own && S.own !== me.home) || !alive(me, s, c.t) || s === at0) continue;
    const d = (from === s ? 0 : c.span(from, s)) + c.span(s, at0);
    if (d < fd) {
      fd = d;
      F = s;
    }
  }
  const more = Math.max(0, fd - c.span(from, at0)) * 2,
    can = x && MAT(x).heat && X[x].w <= 4;
  if (F && can && more < 40)
    return { more: 0, pre: [...(from === F ? [] : [go(F)]), { a: '잇기', how: '얹음', x, hot: 1 }], s: [put], m: 5 + more, end: F };
  if (!x || !isFuel(x)) return null;
  return { more: 1, pre: [], s: [{ a: '힘', with: x, on: x, dir: [0, 0, 1], size: 1, hot: 1, b }], m: 14 };
};
// 그 성질이 듣는 자리들: 그 물건이 있는 곳, 불이 넉넉히 센 곳, 받칠 것이 단단하고 판판한 곳, 걸쳐 말릴 데, 어디서나 되면 드는 것이 있는 곳
const BEARS = new Map();
function sites(me, w, c) {
  const r = w.r,
    home = me.home,
    P = me.mem.place,
    K = kindOf(r),
    by = (f) => [home, ...Object.keys(P)].filter((s) => !me.mem.razed?.[s] && f(s));
  if (K === 'plot') {
    const f = Object.keys(P).find((q) => thing(q) === r.on),
      q = f && me.mem.plots.find((k) => k.own === home && !k.busy && fits(r, k) && (!waits(r) || (k.g < 100 && k.dry > 55)));
    return q ? [{ ref: f, i: q.i, o: q }] : [];
  }
  if (K === 'lamp') return c.lamp && c.dark > 0.25 && c.dark < 0.95 && c.h > 16 ? [{ ref: c.lamp.ref }] : [];
  if (K === 'roof') {
    const q = 'r' + home.slice(1),
      o = me.mem.st[q];
    const L = THATCH.includes(q) && o && fits(r, o) ? [{ ref: q, o }] : [];
    /* 손이 남으면 새는 이웃집도 */ for (const k in me.mem.st)
      if (THATCH.includes(k) && k !== q && (me.mem.st[k].leak ?? 0) > 45 && fits(r, me.mem.st[k])) {
        const v = Math.max(0, ...dwell(me, 'h' + k.slice(1)).map((p) => caring(me, p, c.t)));
        if (v > 0.25) L.push({ ref: k, o: me.mem.st[k], k: v * 0.8 });
      }
    return L;
  }
  if (r.on)
    return by((s) => thing(s) === r.on && (!r.self || !c.rain) && (!P[s]?.own || P[s].own === home) && fits(r, me.mem.st[s])).map((ref) => ({
      ref,
      o: me.mem.st[ref],
    }));
  if (r.hot) {
    const L = by((s) => (hearth(s)?.hot ?? 0) >= r.hot[0] && hearth(s).hot <= (r.hot[1] ?? 1e9));
    if (L.length) return L.map((ref) => ({ ref }));
  }
  const wide = (s) => (!r.sun && !w.r.sun ? 1 : !ROOFED(me, s));
  if (w.push && !r.on) {
    /* 받치는 것이 이 일을 얼마나 받아 주나. 맨땅에서도 거의 같으면 어디서나 한다 */ const a = {
        x: finest(w.push).x,
        dir: bent(w.push),
        size: 1,
        S: 12,
      },
      q = (s) => {
        /* 아는 자리의 받침은 바뀌지 않는다. 한 번 셈한 것을 쓴다 */ let M = BEARS.get(w.push);
        if (!M) BEARS.set(w.push, (M = new Map()));
        let v = M.get(s);
        if (v === undefined) M.set(s, (v = works(w.push, a, { L: s ? beside0(s) : [], hot: w.push.hot?.[0] ?? 20, wet: 0 })));
        return v;
      },
      soil = q(''),
      V = by((s) => P[s] || s === home).map((s) => [s, wide(s) ? q(s) : 0]),
      top = Math.max(soil, ...V.map((o) => o[1])),
      /* 드는 것과 쥘 것이 있는 데에서 가까운 곳부터 */ T = prized(me, called(w.push)),
      y = Object.keys(w.need)[0],
      A = [bel(me, home, y) >= 1 ? home : source(me, y), T && Object.keys(me.mem.stock).find((s) => spot(me, s) && bel(me, s, T) >= 1)].filter(
        Boolean,
      ),
      way = (s) => A.reduce((n, k) => n + (k === s ? 0 : c.span(k, s)), 0);
    if (soil < top * 0.9)
      return V.filter((o) => o[1] >= top * 0.9)
        .sort((m, n) => way(m[0]) - way(n[0]))
        .slice(0, 4)
        .map(([ref]) => ({ ref }));
  } else if (waits(r)) {
    const L = by((s) => P[s] && wide(s) && beside0(s).some((o) => o.air));
    if (L.length) return L.map((ref) => ({ ref }));
  }
  const x = Object.keys(w.need)[0];
  return by(
    (s) => grown(me, s, x, c.t) >= (X[w.out]?.joy ? 6 : 1) && (s === home || !P[s].own || P[s].own === home) && !P[s]?.gift && !P[s]?.alms,
  ).map((ref) => ({ ref }));
}
// 이것을 거저 가져올 수 있는 함께 쓰는 자리
// 그 집 사람이 없다고 말한 데가 어디인가
const lacks = (me, h, x) =>
  x
    ? Object.keys(me.mem.stock).find((s) => {
        const k = me.mem.stock[s][x];
        return k?.src && k.n < 1 && liveAt(me, k.src) === h;
      })
    : undefined;
const source = (me, x) => {
  if (X[x].pray) return usedFor(me, '청함');
  if (X[x].tap) return tap(me, x);
  let b = null,
    bn = 0;
  for (const s in me.mem.stock) {
    const S = spot(me, s);
    if (!S || S.gift || S.alms || (S.own && S.own !== me.home) || S.wild?.[x]) continue;
    const n = bel(me, s, x);
    if (n > bn) {
      bn = n;
      b = s;
    }
  }
  return b;
};
// 가운데 제단에 앉아 원자재를 빈다
const plead = (x, at) => [
  go(at),
  { a: '쉼', pose: '앉기', at, n: 3 },
  { a: '말', to: '신', k: { tone: '부탁', c: { x } } },
  { a: '쉼', pose: '앉기', at, n: 3 },
];
// 무엇을 만들까: 드는 것을 모아 그 자리에 놓고 힘을 주거나 불을 붙인다. joy 가 있으면 쓸모 대신 그 값으로 따진다
const joyful = (w) => !!X[w.out]?.joy;
// 이 자리가 이만한 것을 받칠까. 겪거나 보거나 들은 것으로만 따진다. 들어 본 것끼리는 무게로 견주고, 들어 본 적 없는 것은 그 물건만 안다
const CLOTH = GROUND.CLOTH ?? {},
  WORK = GROUND.WORK ?? {};
const bears = (me, ref, need) => {
  const H = me.mem.hold?.[ref];
  if (!H) return true;
  let kg = 0,
    all = true;
  for (const x in need) {
    if (H.no[x] && X[x].w * need[x] >= 1) return false;
    kg += X[x].w * need[x];
    if (!me.mem.heft?.[x]) all = false;
  }
  return !(all && H.kg && kg > H.kg * 0.8);
};
export const looks = (a, b) => {
  const S = X[a].see ?? [],
    Q = X[b].see ?? [];
  let n = 0;
  for (const q of S) if (Q.includes(q)) n++;
  return a === b ? 1 : n / Math.max(1, S.length, Q.length);
};
const pow5 = (n) => {
  let v = 1;
  for (let i = 0; i < n; i++) v *= 0.5;
  return v;
};
const pow6 = (n) => {
  let v = 1;
  for (let i = 0; i < Math.min(12, n); i++) v *= 0.62;
  return v;
};
// 이 일은 내가 해 본 어떤 일과 얼마나 닮았나: 받는 것(힘 · 두름 · 불 · 시간)이 같고, 드는 것의 겉모습이 닮은 만큼
const gets = (r) => (r.J ? 3 : r.coil ? 2 : r.hot ? 1 : 0);
const resembles = (me, w) => {
  let b = 0;
  for (const v of ways()) {
    if (v === w || gets(v.r) !== gets(w.r) || v.r.on !== w.r.on || !(me.tried?.[v.name] || me.mem.watched[v.name])) continue;
    const sure = me.tried?.[v.name] ? 1 : 1 - pow6(me.mem.watched[v.name]);
    let n = 0,
      q = 0;
    for (const x in w.r.of) {
      let k = 0;
      for (const y in v.r.of) k = Math.max(k, looks(x, y));
      q += k;
      n++;
    }
    if (n) b = Math.max(b, (q / n) * 0.95 * sure);
  }
  return b;
};
export function make(me, w, c, k, joy, after) {
  const r = w.r,
    h = c.h,
    id = P_(me.id),
    p = w.key,
    sk = me.sk[p] ?? 0,
    seen = me.mem.watched[w.name] ?? 0,
    habit = hb(me, p, h),
    home = me.home;
  if (c.late && !(habit > 1.5)) return null;
  if (c.late) {
    c = { ...c, late: false, dark: 0 };
    k *= 4;
  } // 늘 하던 새벽일은 어두워도 꺼리지 않는다
  const cut = barred(me, home),
    hb1 = (x) => (cut ? 0 : bel(me, home, x)),
    hsp = (a) => (cut ? 0 : c.span(a, home)); // 집이 물 건너면 집에 있는 것은 없는 것이다
  if (w.goods && mid(w.out)) return null;
  if (c.t - (me.mem.fail?.[p] ?? -1e9) < 240) return null;
  const hunch = me.tried?.[w.name] ? 1 : Math.max(1 - pow6(seen), resembles(me, w));
  if (!joy && hunch < 0.34) return null;
  if (me.mem.hot.some((o) => o.key === p)) return null;
  let top = null; /* 해 본 적 없어도 닮은 것을 해 봤으면 닮은 만큼 기대한다 */
  for (const b of sites(me, w, c)) {
    if (CLOTH[b.ref] && w.need && !bears(me, b.ref, w.need)) continue;
    const at0 = b.ref;
    const wet1 = c.rain && !ROOFED(me, at0) && kindOf(r) !== 'lamp' && !(JOIN && me.mem.fr?.[at0]?.whole && me.mem.fr[at0].tilt >= JOIN.mat.sheds);
    if (wet1 && !(JOIN && !r.sun && !joy && WORK[at0] && w.goods)) continue; // 비 오는 날 한데서 할 일은 나서기 전에 접는다
    if (c.t - (me.mem.full[at0] ?? -1e9) < 40) continue;
    const have = (x) => {
      const s = source(me, x);
      return (
        held(me, x) +
        hb1(x) +
        (at0 !== home && !(X[x].tap && X[x].common) ? grown(me, at0, x, c.t) : 0) +
        (s && s !== at0 && s !== home ? bel(me, s, x) : 0)
      );
    };
    const A = {};
    for (const x in w.need) {
      let b = [x, 1],
        bv = have(x);
      if (bv < w.need[x])
        for (const [y, q] of alike(x))
          if (have(y) * q > bv + 1e-9) {
            bv = have(y) * q;
            b = [y, q];
          }
      A[x] = { x: b[0], k: b[1], v: bv };
    } /* 이름이 다른 것도 성질이 맞으면 쓴다 */
    let f = 1;
    for (const x in w.need) if (!X[x].common && w.need[x] > 1) f = Math.min(f, A[x].v / w.need[x]);
    if (f < 0.24) continue;
    const need = (x) => Math.max(1, Math.ceil(Math.round(w.need[x] * f) / A[x].k - 1e-6)),
      out = Math.max(1, Math.round(w.n * f)),
      arm = w.push ? arms(me, w, at0, c) : null;
    if (w.push && !arm) continue; /* 무엇으로 어떻게 하는지 모르거나 마땅한 것이 없다 */
    const fire = w.steps.some((q) => q.lit),
      wick = fire && (r.on ? Object.keys(r.of)[0] : FUEL);
    let gain = joy ?? 0;
    if (!joy) {
      if (r.self) gain = drill(me, c);
      if (w.goods) gain = sum(me, w.out, out);
      if (kindOf(r) === 'plot' && w.goods) gain = Math.max(gain, 13);
      for (const v in { ...r.set, ...Object.fromEntries(Object.entries(r.add ?? {}).filter(([, q]) => q[0] < 0)) })
        if (CARE[v] && !(w.goods && v === 'sown')) {
          gain = Math.max(gain, worry(me, v, b.o?.[v], c));
          if (v === 'sown') break;
        }
    }
    if (b.k) gain *= b.k;
    const s = [],
      far = [],
      pick = [],
      via = [];
    let aft = after,
      shy = 0,
      m = 0,
      at = me.at,
      bad = false,
      beg = null,
      load = strong(me) - kg(me.hand) - (arm?.x && arm.src && arm.src !== at0 ? X[arm.x].w : 0),
      F = fire ? spark(me, c, at0, null, A[wick]?.x ?? wick) : null;
    if (fire && !F) continue;
    const step = (ref) => {
      if (at !== ref) {
        s.push(go(ref));
        m += at === me.at ? c.dist(ref) : c.span(at, ref);
        at = ref;
      }
    };
    for (const x0 in w.need) {
      const x = A[x0].x,
        n = need(x0) + (F && x0 === FUEL ? F.more : 0) - held(me, x);
      if (n <= 0) continue;
      if (at0 !== home && grown(me, at0, x, c.t) >= n) {
        pick.push([x, n]);
        if (n * X[x].w > load) bad = true;
        continue;
      }
      load -= n * X[x].w;
      if (hb1(x) >= n) {
        step(home);
        s.push(mv(x, n, home, id));
      } else {
        const q = source(me, x);
        if (q && bel(me, q, x) >= n + (X[x].wash ? 3 : 0)) far.push([x, n, q]);
        else if (X[x].pray && q) beg = x;
        else if (!bad && gain > 4) {
          /* 남에게만 있으면 부탁하거나, 부끄러움을 무릅쓴다 */ let b2 = null,
            bv = 0;
          for (const o of reach(me, x, n + held(me, x), c, { for: w.out }))
            if ((o.ask || o.sly) && o.n >= n + held(me, x)) {
              const u = gain * o.p - o.sh - o.m * 0.15;
              if (u > bv) {
                bv = u;
                b2 = o;
              }
            }
          if (b2) via.push(b2);
          else bad = true;
        } else bad = true;
      }
    }
    if (bad || load < 0) continue;
    for (const o of via) {
      s.push(...o.s);
      m += o.m;
      at = o.s.findLast((k) => k.a === '이동')?.to ?? at;
      gain *= o.p;
      shy += o.sh;
      const mk = o.s.find((k) => k.c?.mk),
        to = mk && lacks(me, spot(me, mk.c.from)?.own ?? mk.c.from, w.out);
      if (to) aft = (at2) => [mv(w.out, 99, at2, id), go(to), mv(w.out, 99, id, to)]; /* 만들어 주겠다고 한 것은 그 집에 갖다 준다 */
    }
    for (const [x, n, q] of far) {
      step(q);
      s.push(mv(x, X[x].grab ? Math.min(X[x].grab, Math.floor(bel(me, q, x))) : n, q, id));
    }
    if (me.g.허기 > 14 && at === home && at0 !== home && w.m > 60 && load >= 0.5 && !foods(me).some((x) => held(me, x))) {
      let b = null,
        bv = 0;
      for (const x of foods(me))
        if (hb1(x) >= 2 && X[x].w < 0.6 && me.mem.tried[x].h > bv) {
          bv = me.mem.tried[x].h;
          b = x;
        }
      if (b) s.push(mv(b, 1, home, id));
    } // 도시락
    if (arm?.x && arm.src && arm.src !== at0) {
      step(arm.src);
      s.push(mv(arm.x, 1, arm.src, id));
    }
    const B = { ref: at0 },
      G = F && spark(me, c, at0, B, A[wick]?.x ?? wick, at);
    if (F && !G) continue;
    if (G) {
      for (const k of G.pre) {
        if (k.a === '이동') step(k.to);
        else s.push(k);
      }
      m += G.m;
    }
    step(at0);
    for (const [x, n] of pick) s.push(mv(x, n, at0, id));
    if (r.coil && at0 === home) B.tab = 1; /* 앉아서 하는 손일은 탁자에서 */
    if (b.i !== undefined) B.i = b.i;
    let wait2 = 0,
      back = [];
    for (const q of w.steps) {
      if (q.lay) for (const x in q.lay) s.push(mv(A[x].x, Math.max(1, Math.ceil(Math.round(q.lay[x] * f) / A[x].k - 1e-6)), id, at0, { b: B }));
      else if (q.lit) {
        s.push(...G.s);
        if (G.more) s.push(mv(A[wick]?.x ?? wick, G.more, id, at0, { b: B })); /* 비비던 나무도 마저 땐다 */
      } else if (q.push) {
        if (arm.x && arm.src === at0) {
          s.push(mv(arm.x, 1, at0, id));
          back = [mv(arm.x, 1, id, at0)];
        }
        s.push({ a: '힘', with: arm.x, on: q.push.on ?? A[Object.keys(q.push.of)[0]].x, dir: arm.d, size: arm.z, p: w.name, b: B }, ...back);
      } else if (q.coil) {
        const y = Object.keys(q.coil.of ?? {})[0];
        s.push({ a: '잇기', how: '두름', x: y ? (A[y]?.x ?? y) : null, on: q.coil.on ?? null, p: w.name, b: B });
      } else wait2 = q.wait;
    } // 불 위의 것은 기다리지 않아도 된다. 때를 기억했다가 돌아온다
    m += (w.m - w.load + (arm ? arm.m : 0)) * (1.5 - 0.6 * sk) * (0.4 + 0.6 * f) + (wait2 ? 5 + hsp(at0) : 0);
    if (w.goods && !wait2) {
      const more = Object.keys(r.to).filter((x) => x !== w.out && x !== r.leave);
      s.push(
        ...(typeof aft === 'function'
          ? aft(at0)
          : [
              mv(w.out, 99, at0, id),
              ...more.map((x) => mv(x, 99, at0, id)),
              ...(aft ?? (cut ? [] : [...stash(me, w.out, 99), ...more.map((x) => mv(x, 99, id, home))])),
            ]),
      );
      m += 2 + hsp(at0) * 0.5;
    }
    let v = gain;
    if (arm?.x && arm.src && arm.src !== at0) {
      /* 가져온 연장은 가져온 데로 */ if (arm.src !== home) s.push(go(arm.src));
      else if (s.findLast((k) => k.a === '이동')?.to !== home) s.push(go(home));
      s.push(mv(arm.x, 1, id, arm.src));
      m += arm.far;
    }
    if (c.sky !== '바람' && c.still && beside0(at0).some((o) => o.sail)) v *= 0.85;
    if (sk < 0.12 && !joy) v = v * 0.6 + press(me.g.심심) * 0.25 + 4;
    for (const o of me.mem.hot) if (m > o.due - c.t - c.span(at0, o.ref)) v -= 6 + 8 * sk; // 불 위에 둔 것이 있으면 오래 걸리는 일은 미룬다
    const ok = clamp(1 - w.hard * p15(1 - sk), 0.1, 1) * (wait2 ? 0.75 + 0.25 * sk : 1),
      tire = w.steps.reduce((a, q) => a + (q.push || q.coil ? 0.1 : 0), 0);
    if (w.goods && !joy) for (const x in w.need) if (!X[x].common) v -= need(x) * other(me, A[x].x, w);
    v =
      v * ok * k * hunch -
      (hunch < 1 ? 3 * me.t.겁 : 0) +
      (habit * 1.5 + sk * 5) * (w.goods && !joy ? clamp(0.5 + gain / 14, 0, 1) : 1) -
      cost(me, m, c) -
      tire * (arm ? arm.m : w.m) * f * 0.15 -
      1 -
      shy;
    if (wet1) {
      if (v > 2) me.mem.balk = at0;
      continue;
    }
    if (v > 0 && beg && (!top || v * 0.95 > top.v)) {
      if (c.t - (me.mem.begged ?? -1e9) > 60 && !joyful(w))
        top = { why: '신심', v: v * 0.95, s: plead(beg, source(me, beg)), key: '원자재 빌기', x: beg };
    } else if (v > 0 && !beg && (!top || v > top.v)) top = { why: kindOf(r) === 'lamp' ? '어둠' : '살림', v, s, key: p, x: w.out };
  }
  if (top && joy) top.joy = 1;
  return top;
}
// ---- 쫓고 쫓기기: 놀 마음이 있는 아이끼리만
export const playful = (me, c) =>
  youth(me.id) > 0.15 && !me.down && !me.sleep && me.g.피로 < 82 && me.g.허기 < 76 && me.g.심심 > 5 && c.sky !== '비' && !c.late;
const tag = (q) => [go(P_(q), { run: 1 }), { a: '닿음', to: P_(q), how: 0 }];
export const chaseBack = (q) => [wait(1), ...tag(q)];
// 기도: 앉아서 숨을 고르고, 하늘에 대고 말하고, 잠시 더 앉아 있는다
const pray = (me, c, at) => {
  const [a, b] = prayer(me, c),
    sit = (n) => ({ a: '쉼', pose: '앉기', at, n }),
    say = (k) => ({ a: '말', to: '신', k });
  return [sit(2), say(a), sit(6), ...(b ? [say(b)] : []), sit(5)];
};
// ---- 부탁받았을 때
export function answer(me, e, c) {
  const q = e.w,
    r = rel(me, q),
    T = me.t,
    k = e.c;
  if (k.a === '이동') return r.like > 25 && me.g.피로 < 70 && !c.busy && c.pick(10) < 7 ? { yes: true } : { yes: false };
  if (k.a === '말') return { yes: r.like > 5 && r.sore < 30 };
  if (k.a === '바꿈') {
    const w = ways().find((v) => v.name === k.p);
    return { yes: !!w && (r.like / 100) * 9 + T.인정 * 8 + T.부지런 * 3 - r.sore * 0.2 - me.g.피로 * 0.05 - (me.sick > 40 ? 20 : 0) > 5 };
  }
  if (k.a !== '옮김') return { yes: false };
  const have = k.from && k.from !== me.home ? bel(me, k.from, k.x) : held(me, k.x) + (me.at === me.home ? bel(me, me.home, k.x) : 0),
    hun = me.mem.seen[q]?.hun ?? 0,
    debts = me.mem.lent.filter((o) => o.to === q && c.t - o.t > 2880).length;
  let n = Math.min(k.n, Math.floor(have));
  if (n < 1) return { yes: false, none: true };
  const val = (n2) =>
    (r.like / 100) * 9 +
    T.인정 * 8 +
    T.믿음 * 1.5 +
    (hun > 55 ? press(hun) * 0.16 * (0.5 + T.인정) : 0) +
    (k.give ? sum(me, k.give.x, k.give.n) * (n2 / k.n) + 2 : 0) -
    lose(me, k.x, n2) +
    (k.mk
      ? Math.max(
          crave(me, k.mk),
          Object.keys(me.mem.stock).some(
            (s) => (s === me.home || spot(me, s)?.own === me.home) && me.mem.stock[s][k.mk]?.top >= 1 && me.mem.stock[s][k.mk].n < 1,
          )
            ? X[k.mk].val
            : 0,
        )
      : 0) /* 있다가 없어진 것을 만들어 주겠다면 그만큼 반갑다 */ -
    debts * 5 +
    (!eff(me, k.x).h && !k.give && have > target(me, k.x) + 6 ? 4 : 0) -
    (c.t - r.no < 14400 ? 7 * (0.5 + T.성미) : 0) -
    r.sore * 0.2 -
    (k.give ? 1 : 4.5);
  while (n > 1 && val(n) <= 0) n = k.give ? 0 : n - 1;
  return n >= 1 && val(n) > 0 ? { yes: true, n } : { yes: false };
}
// ---- 일어난 일이 기억이 된다. sal 얼마나 이야깃거리인가
export function remember(me, e, t, o = {}) {
  const sal = mark(me, e) * (o.src ? 0.85 : 1);
  usual(me, e);
  if (sal < 12) return null;
  const key = e.rid ?? e.i,
    old = key !== undefined && me.mem.ev.find((v) => v.eid === key);
  if (old) {
    if (o.src) old.told[o.src] = 1;
    if (!o.src && old.src) {
      old.src = undefined;
      old.hop = 0;
      old.e = shape(e);
    } else if (o.src && old.src && e.w !== old.e.w && o.trust > 0.75) {
      old.e = shape(e);
      old.src = o.src;
    }
    return old;
  }
  const v = { eid: key, e: shape(e), t, src: o.src, hop: o.hop ?? 0, sal, told: o.src ? { [o.src]: 1 } : {}, seen: e.seen };
  me.mem.ev.push(v);
  if (me.mem.ev.length > 70) {
    let k = 0,
      m = 1e9;
    me.mem.ev.forEach((q, i) => {
      const s = q.sal * (q.mine ? 3 : 1) - (t - q.t) / 900;
      if (s < m) {
        m = s;
        k = i;
      }
    });
    me.mem.ev.splice(k, 1);
  }
  return v;
}
// 말로 옮길 수 있는 만큼만 남는다
export const shape = (e) => {
  const o = { a: e.a, t: e.t };
  for (const k of [
    'w',
    'x',
    'n',
    'from',
    'to',
    'p',
    'out',
    'how',
    's',
    'tone',
    'at',
    'ok',
    'sly',
    'own',
    'c',
    'miss',
    'bn',
    'debt',
    'first',
    'i',
    're',
    'rid',
    'big',
    'wrong',
    'not2',
    'way',
    'wind',
    'push',
    'of',
    'part',
    'deep',
    'd',
    'by',
    'took',
    'know',
    'down',
    'dead',
    'stuck',
    'let',
    'help',
    'sure',
    'miss2',
    'stand',
    'src',
    'tree',
    'fix',
  ])
    if (e[k] !== undefined) o[k] = e[k];
  return o;
};
// 남이 한 일을 알고 그 사람을 다시 본다
export const swayBy = (me, e, t, trust = 1) => {
  const w = e.w;
  if (!w || w === me.id) {
    if (e.by && typeof e.by === 'number') sway(me, e, t, trust);
    return;
  }
  if (e.a === '떨어짐' && !e.miss) rel(me, w).clumsy = t;
  if (e.a === '말' && e.tone === '거절' && e.to === me.id) rel(me, w).no = t;
  if (e.a === '말' && e.tone === '사과' && e.to === me.id) rel(me, w).sore *= 0.3;
  sway(me, e, t, trust);
};
// 없어진 것을 알았다: 누구일까. 그 무렵 우리 집 가까이에서 본 사람, 들은 말, 미운 사람
export function suspect(me, x, t) {
  let b = null,
    bv = 26;
  for (const q in me.mem.seen) {
    const Q = +q;
    if (Q === me.id || kin(me.id, Q) || liveAt(me, Q) === me.home) continue;
    const s = me.mem.seen[q],
      r = rel(me, Q);
    let v = 0;
    if (s.by && t - s.by < 1200) v += 34;
    v += (30 - r.like) * 0.3 + (me.mem.ev.some((k) => k.e.sly && k.e.w === Q) ? 40 : 0) + (isChild(Q) ? 4 : 0);
    if (v > bv) {
      bv = v;
      b = Q;
    }
  }
  const h = me.mem.ev.find((k) => k.e.sly && k.e.own === me.home && k.e.w && k.e.w !== me.id && t - k.t < 2880);
  return h ? { w: h.e.w, sure: true } : b ? { w: b, sure: false } : null;
}
// 깨뜨린 사람이 스스로 말했다. 엉뚱한 사람을 나무랐다면 그 사람에게 갚을 말이 생긴다
function owns(me, q, k, t) {
  me.mem.say = me.mem.say.filter((s) => !(s.to === q && s.tone === '나무람' && s.c?.a === '떨어짐' && s.c.x === k.x));
  for (const v of me.mem.ev)
    if (v.e.a === '떨어짐' && v.e.miss && v.e.x === k.x && v.e.to === k.to && v.e.w !== q) {
      const w = v.e.w;
      v.e.w = q;
      v.told = {};
      me.mem.say = me.mem.say.filter((s) => !(s.tone === '나무람' && s.c?.a === '떨어짐' && s.to === w && s.c.x === k.x));
      if (w && w !== me.id && v.scold) {
        me.mem.say.push({ to: w, tone: '사과', c: { a: '떨어짐', x: k.x, to: k.to, wrong: 1, w: me.id }, t });
        v.scold = 0;
      }
    }
}
// 깨진 것을 봤다: 누구일까. 요즈음 거기 있던 사람, 전에도 떨어뜨리던 사람, 아이, 미운 사람
export function blameFor(me, ref, t) {
  let b = null,
    bv = 30;
  for (const q in me.mem.seen) {
    const Q = +q,
      s = me.mem.seen[q];
    if (Q === me.id) continue;
    let v = (30 - rel(me, Q).like) * 0.2 + (isChild(Q) ? 12 : 0) - (kin(me.id, Q) ? 4 : 0);
    if (s.at === ref && t - s.t < 700) v += 36;
    else if (s.by && t - s.by < 700 && ref === me.home) v += 14;
    else if (t - (me.mem.rel[q]?.clumsy ?? -1e9) > 14400) continue;
    if (t - (me.mem.rel[q]?.clumsy ?? -1e9) < 14400) v += 14;
    if (v > bv) {
      bv = v;
      b = Q;
    }
  }
  return b;
}
const staple = (me) => {
  let b = null,
    bv = 0;
  for (const x of foods(me))
    if (X[x].trade) {
      const v = me.mem.tried[x].h;
      if (v > bv) {
        bv = v;
        b = x;
      }
    }
  return b;
};
// ---- 말. 무엇을 꺼낼까: 할 말, 소식, 상대, 내 몸, 하늘
const sig = (c) => [c.a, c.w, c.x, c.to, c.s, c.p, c.at, c.will, c.know?.[0], c.day].join('|') + (c.who ? '|' + c.who : '') + (c.ill ? '|앓' : '');
export function topic(me, q, c, chat) {
  const L = [],
    t = c.t,
    T = me.t,
    r = rel(me, q),
    tired = powi(0.42, me.news?.q === q && t - me.news.t < 40 ? me.news.n : 0),
    told = (me.told[q] ??= []),
    add = (v, tone, k, o) => {
      if (!told.includes(tone + sig(k))) L.push({ v, tone, c: k, ...o });
    },
    vis = c.near.find((v) => v.id === q),
    old = me.age >= 50;
  for (const s of me.mem.say) {
    if (s.to === q) add(60, s.tone, s.c, { src: s.src, done: s });
    else if (
      !s.via &&
      !s.c?.day &&
      chat &&
      t - s.t > 60 &&
      s.tone !== '나무람' &&
      r.like > 30 &&
      ((liveAt(me, q) && liveAt(me, q) === liveAt(me, s.to)) || c.pick(9) === 0) &&
      !s.sent
    )
      add(30, '부탁', { a: '말', w: q, to: s.to, tone: s.tone, c: { ...s.c, by: me.id } }, { sent: s });
  }
  for (const v of me.mem.ev) {
    if (v.told[q] || (v.e.w === q && !(v.e.bn && !named(me, q))) || (v.seen ?? []).includes(q) || v.e.to === P_(q) || v.e.to === q) continue;
    if (v.e.w === me.id && (v.e.sly || (v.e.ok === false && c.pick(3)))) continue;
    const age = (t - v.t) / 1440,
      s =
        v.sal *
        powi(0.86, Object.keys(v.told).length) *
        (age < 3 ? 1 - age * 0.25 : age > 10 ? (old ? 0.5 : 0.16) : 0.14) *
        (v.e.w && kin(me.id, v.e.w) && v.e.sly ? 0.1 : 1) *
        (0.6 + 0.7 * T.말수);
    add(s * 0.6 * tired, v.e.tone === '거절' && v.e.w === me.id ? '알림' : '알림', v.e, { src: v.src, hop: v.src ? v.hop + 1 : 0, ev: v });
  }
  if (vis) {
    if (vis.sick || vis.down) add(44, '달램', { s: '앓음', w: q });
    if (vis.hungry) add(24, '물음', { s: '배고픔', w: q });
    if (vis.tired) add(17, '달램', { s: '피곤', w: q });
    if (vis.doing) add(13, '물음', { a: '바꿈', w: q, p: vis.doing });
    if (vis.carry) add(9, '물음', { a: '옮김', w: q, x: vis.carry });
  }
  const top = ['허기', '목마름', '피로'].sort((a, b) => me.g[b] - me.g[a])[0];
  if (me.g[top] > 50) add(12 + press(me.g[top]) * 0.2, '알림', { s: { 허기: '배고픔', 목마름: '목마름', 피로: '피곤' }[top], w: me.id });
  add(7 + (c.sky === '비' || c.sky === '안개' ? 7 : 0) + (c.fresh ? 8 : 0), '알림', { s: c.sky });
  {
    const p = parch(me, 0.27);
    if (p && belT(me, p.s, p.x) > t - 2880) add(26, '알림', { x: p.x, at: p.s, low: true });
  }
  // 앞으로 할 일, 집안 사정, 밭, 사람에 대한 마음
  const next = (me.plan ?? []).find((s) => (s.a === '힘' || s.a === '잇기' || (s.a === '손쓰기' && !s.with)) && s.b && !s.aid),
    job = next && me.plan.find((s) => s.p)?.p;
  if (job && !vis?.doing) add(12, '알림', { a: '바꿈', w: me.id, p: job, will: true });
  const mine = (x) => bel(me, me.home, x);
  if (liveAt(me, q) === me.home && HOMES[me.home] && me.age > 8) {
    /* 집에 떨어진 것은 식구에게 일러 준다 */ for (const x in me.mem.stock[me.home] ?? {})
      if (
        (target(me, x) > 1 || me.mem.tried[x]?.h) &&
        bel(me, me.home, x) < 1 &&
        t - belT(me, me.home, x) < 720 &&
        (me.mem.stock[me.home][x].top ?? 0) > 3
      ) {
        add(17, '알림', { x, at: me.home, low: true, n: 0 });
        break;
      }
  }
  if (liveAt(me, q) !== me.home && HOMES[me.home] && me.age > 10) {
    if (foodAt(me, me.home) < crew(me).length * 45) {
      const x = staple(me);
      if (x) add(20, '알림', { x, at: me.home, low: true });
    } else for (const x of foods(me)) if (X[x].trade) if (mine(x) > 12) add(9, '알림', { x, at: me.home, n: mine(x) });
  }
  if (me.mem.plots.length && me.age > 10) {
    const g = me.mem.plots.filter((k) => k.sown),
      ripe = g.filter((k) => k.g >= 100).length,
      dry = g.filter((k) => k.dry > 60).length;
    add(dry > 2 ? 20 : 10, '알림', { s: dry > 2 ? '밭마름' : ripe ? '밀익음' : '밀자람', w: me.id });
  }
  // 찾는 사람이 있으면 묻는다
  if (me.mem.sought && me.mem.sought.w !== q && t - me.mem.sought.t < 240 && !(me.mem.sought.asked ?? []).includes(q))
    L.push({ v: 58, tone: '물음', c: { w: me.mem.sought.w, at: '?', find: 1 }, seek: 1 });
  // 겪어서 배운 것을 일러 준다: 나보다 덜 해 본 사람, 지금 그 일을 하는 사람에게
  if (me.mem.craft && !vis?.sleep) {
    const C = me.mem.craft,
      near = vis?.doing || isChild(q) || kin(me.id, q) || Object.keys(me.mem.fr ?? {}).length;
    for (const key of ['nolash', 'deep', 'turns', 'tilt', 'cut', 'vent'])
      if (C[key] && me.mem.taught?.key !== key && !(me.mem.told?.[q + key] >= C[key] * 0.8) /* 서로 아는 줄 아는 것은 다시 가르치지 않는다 */)
        add(8 + 14 * T.말수 + (near ? 6 : 0) + (vis?.doing ? 16 : 0) + 8 * (me.sk[JOIN?.key] ?? 0), '알림', { know: [key, C[key]] });
  }
  // 앓거나 힘이 모자라 못 하는 일은 부탁한다
  if (me.sick > 40 && r.like > 20 && HOMES[me.home])
    for (const w of ways())
      if (
        w.goods &&
        !X[w.out]?.joy &&
        (target(me, w.out) || X[w.out].fuel) &&
        bel(me, me.home, w.out) < 1 &&
        (me.tried?.[w.name] || (me.mem.watched[w.name] ?? 0) > 2)
      ) {
        add(34, '부탁', { a: '바꿈', w: q, p: w.name });
        break;
      }
  // 혼자 못 드는 것은 내일 함께 하자고 한다
  if (me.mem.pic && r.like > 25 && (c.h > 16 || c.rain))
    for (const k in me.mem.pic)
      if (me.mem.pic[k].next?.big && (me.mem.irk?.[k]?.n ?? 0) > 1) {
        add(22, '부탁', { a: '이동', w: q, to: k.split('|')[0], with: me.id, day: Math.floor(t / 1440) + 1 });
        break;
      }
  if (me.mem.beast && t - me.mem.beast.t < 300) add(isChild(me.id) ? 24 : 6, '알림', { s: '짐승', x: me.mem.beast.x });
  if (r.like > 25) {
    let z = null,
      zv = 16;
    for (const k in me.mem.rel)
      if (+k !== q && face(me, +k) && !bond(me, q, +k, kin)) {
        const v = me.mem.rel[k].sore * 0.6 + Math.max(0, -me.mem.rel[k].like) * 0.4;
        if (v > zv) {
          zv = v;
          z = +k;
        }
      }
    if (z) add(Math.min(30, 8 + zv * 0.4), '알림', { s: '미움', w: z });
    else {
      const k = Object.keys(me.mem.rel).filter((k) => +k !== q && !kin(me.id, +k) && face(me, +k) && me.mem.rel[k].like > 62);
      if (k.length) add(9, '알림', { s: '고움', w: +k[c.pick(k.length)] });
    }
  }
  if (me.aim) {
    if (!PEOPLE[q].aim) add(me.mem.been ? 34 : 13, '알림', { s: me.mem.been ? (me.mem.won ? '끝냄' : '못이김') : '뜻', w: me.id });
  }
  for (const w in me.mem.gone ?? {})
    if (+w !== q && t - me.mem.gone[w] < 7200)
      add(48 - (t - me.mem.gone[w]) / 240, '알림', { s: me.mem.body?.[w] || me.mem.tomb?.[w] ? '숨졌어' : '못돌아옴', who: +w });
  if (!together(me.id, q)) {
    // 처음 보는 사람: 누구인지 묻고, 제 이름을 대고, 잘 데가 없어 보이면 재워 준다
    const w = me.mem.who?.[q] ?? {},
      shy = T.겁;
    if (!w.nm) add(26 + 12 * T.말수 - 10 * shy + (old ? 5 : 0), '물음', { s: '누구', w: q });
    if (!w.told) add(20 + 14 * T.말수 - 12 * shy, '알림', { s: '이름', w: me.id });
    if (c.spare > 0 && !w.h && me.age > 25)
      add(6 + 18 * T.인정 + r.like * 0.3 - 8 * shy + (c.h > 15 ? 16 : 0) + (PEOPLE[q].age < 18 ? 8 : 0) + (w.out ? 16 : 0), '부탁', {
        s: '재움',
        w: me.id,
        at: me.home,
      });
  }
  for (const k in me.mem.who ?? {}) {
    const w = me.mem.who[k];
    if (
      +k !== q &&
      together(me.id, q) &&
      w.f &&
      t - w.f < 2880 &&
      !w.spread?.[q] &&
      Object.keys(w.spread ?? {}).length < 4 &&
      liveAt(me, q) !== liveAt(me, +k)
    )
      add(34 - (t - w.f) / 160, '알림', { s: '낯선이', w: +k });
  } // 못 보던 사람이 왔다
  if (vis?.carry && c.nameless?.(vis.carry)) add(16 + 10 * T.말수, '물음', { x: vis.carry, what: 1 });
  add(9, '물음', { s: '어때', w: q });
  if (me.ate && t - me.ate.t < 90 && me.ate.by)
    add(11 + (me.ate.by === q ? 10 : 0), me.ate.by === q ? '고마움' : '알림', { a: '바꿈', w: me.ate.by, p: me.ate.p, x: me.ate.x, good: true });
  for (const p in me.sk)
    if (me.sk[p] > 0.6 && ((isChild(q) && kin(me.id, q)) || vis?.doing === p || c.near.some((k) => k.id === q && k.with)))
      add(isChild(q) ? 13 : 9, '알림', { p, need: true });
  if (c.h > 5 && c.h < 9) add(15, '알림', { s: '아침' });
  else if (c.h > 20) add(12, '알림', { s: '밤' });
  if (me.lost && me.grief > 55) add(10 + me.grief * 0.08, '알림', { s: '그리움', w: me.id, of: me.lost });
  if (isChild(me.id)) add(10, '물음', { s: ['구름', '별', '섬 아래'][c.pick(3)], ask: 'why' });
  if (T.믿음 > 0.6) add(9 * T.믿음, '알림', { s: '가호' });
  if (me.mem.mouse > t - 1440) add(17, '알림', { s: '쥐', w: me.id });
  for (const x in me.mem.tried)
    if (me.mem.tried[x].ill && !me.mem.tried[x].to?.[q] && me.mem.tried[x].src !== q && Object.keys(me.mem.tried[x].to ?? {}).length < 4)
      add(42 - (c.t - (me.mem.sour?.[x] ?? c.t)) / 220, '알림', { x, ill: 1 });
  if (spot(me, me.at)?.see.view && isChild(q) && !isChild(me.id)) add(kin(me.id, q) ? 40 : 22, '알림', { s: '가장자리', w: q });
  for (const k of L) k.v += c.pick(12);
  L.sort((a, b) => b.v - a.v);
  const b = L[0];
  if (!b || b.v < 10) return null;
  return b;
}
export const spoke = (me, q, k) => {
  if (k.tone === '나무람' && k.c?.a === '떨어짐') for (const v of me.mem.ev) if (v.eid === k.c.rid) v.scold = 1;
  const L = (me.told[q] ??= []);
  L.push(k.tone + sig(k.c));
  if (k.c?.ill && me.mem.tried[k.c.x]) (me.mem.tried[k.c.x].to ??= {})[q] = 1;
  while (L.length > 9) L.shift();
  if (k.ev) {
    k.ev.told[q] = 1;
    me.news = me.news?.q === q && me.spokeAt - me.news.t < 40 ? { q, t: me.spokeAt, n: me.news.n + 1 } : { q, t: me.spokeAt, n: 1 };
  }
  if (k.c?.s === '낯선이') (about(me, k.c.w).spread ??= {})[q] = 1;
  if (k.c?.s === '이름' && !together(me.id, q)) about(me, q).told = 1;
  if (k.seek && me.mem.sought) (me.mem.sought.asked ??= []).push(q);
  if (k.done) me.mem.say = me.mem.say.filter((s) => s !== k.done);
  if (k.sent?.c) k.sent.sent = true;
};
// ---- 들었다: 믿고, 다시 보고, 받을 말을 정한다
// 말한 형편이 듣는 사람의 어느 앎이 되나
const SAID = { 배고픔: ['hun', 66], 목마름: ['dry', 72], 앓음: ['bad', 50], 추움: ['cold', 60] };
export function hear(me, e, c) {
  const q = e.w,
    k = e.c,
    t = c.t,
    r = rel(me, q),
    trust = clamp(0.35 + r.like / 130 - (me.mem.liar[q] ?? 0) * 0.35, 0.05, 1),
    doubt = { to: q, tone: '알림', c: { s: '못믿음', w: q } };
  if (k?.s === '들어줘' || k?.s === '꺼내기') {
    if (trust < 0.3) return doubt;
    const y = kin(me.id, k.w) || rel(me, k.w).like + r.like * 0.5 + 60 * me.t.인정 > 38;
    (me.mem.seen[k.w] ??= { t }).t = t;
    me.mem.seen[k.w].down = true;
    return { to: q, tone: y ? '승낙' : '거절', c: k, go: y ? { to: 'p' + k.w, with: q } : null };
  }
  if (k?.s === '못돌아옴' || k?.s === '숨졌어' || k?.dead) {
    const w = k.who ?? k.w,
      knew = me.mem.gone?.[w];
    if (!knew && trust < 0.35) return doubt;
    mourn(me, w, t);
    return knew ? null : { to: q, tone: '알림', c: { s: '편히', who: w } };
  }
  if (k?.s === '끝냄' || k?.s === '못이김' || k?.s?.[0] === '문' || k?.s === '붙들' || k?.s === '뜻' || k?.s === '눈떴어') return asked(me, e, c);
  const out = (tone, k2, o) => ({ to: q, tone, c: k2, ...o });
  sway(me, { w: q, a: '말', d: [[P_(me.id), '마음', 2]] }, t);
  swayBy(me, e, t);
  // 배운 것을 일러 준다. 믿으면 제 버릇이 바뀐다
  if (e.tone === '알림' && k?.know) {
    (me.mem.told ??= {})[q + k.know[0]] = +k.know[1];
    if (trust < 0.4) return doubt;
    const C = (me.mem.craft ??= {}),
      [key, v] = k.know,
      had = C[key];
    if (typeof v === 'number' ? (had ?? 0) >= v - 0.01 : had) return out('알림', { s: '알아', w: me.id });
    C[key] = v;
    me.mem.taught = { key, by: q, t };
    for (const z in me.mem.pic ?? {}) me.mem.pic[z].t = -1e9;
    return out('고마움', { s: '알려줌', w: q });
  }
  // 사람을 어디서 봤는지 묻는다. 제 기억에서 답한다
  if (e.tone === '물음' && k?.find) {
    const o = me.mem.seen[k.w],
      at = o?.at ?? (o && t - o.t < 60 ? me.at : null);
    return o && at && t - o.t < 1440 && !(k.w === me.id)
      ? out('알림', { s: '있는 데', w: k.w, at, t: o.t, find: 1 })
      : out('알림', { s: '못 봄', w: k.w, find: 1, not: true });
  }
  if (e.tone === '알림' && k?.find && k.at) {
    if (trust < 0.3) return doubt;
    const o = (me.mem.seen[k.w] ??= { t: -1e9 });
    if ((k.t ?? t) > (o.t ?? -1e9)) {
      o.t = Math.max(k.t ?? t, t - 100);
      o.at = k.at;
      o.looked = -1e9;
      o.told = q;
    }
    delete me.mem.nogo?.[k.w];
    me.mem.sought = undefined;
    me.mem.led = { w: k.w, at: k.at, t };
    return out('고마움', { s: '알려줌', w: q });
  }
  // 우리 것이 비었다고 묻는다. 내가 썼거나 준 것이면 그렇게, 누가 가져가는 것을 봤으면 본 대로 답한다
  if (e.tone === '물음' && k?.miss2) {
    const o = me.mem.took?.[k.x];
    if (o && t - o.t < 2880) return out('알림', { a: '옮김', w: me.id, x: k.x, n: Math.round(o.n), from: me.home, to: P_(me.id), miss2: 1 });
    const v = me.mem.ev.find((q) => q.e.a === '옮김' && q.e.x === k.x && q.e.from === me.home && t - q.t < 2880);
    return out('알림', v ? { ...v.e, miss2: 1 } : { x: k.x, n: k.n, miss2: 1, not: true });
  }
  if (k?.miss2 && e.tone === '알림') {
    const K = me.mem.lack2;
    if (!K || K.x !== k.x) return null;
    if (!k.not) {
      delete me.mem.lack2;
      if (k.sly && k.w !== q) remember(me, { ...k, miss2: undefined }, t, { src: q, hop: 1, trust });
      return k.w === q ? null : out('알림', { s: '알아', w: q });
    }
    K.left = K.left.filter((i) => i !== q);
    if (K.left.length) {
      me.mem.say.push({ to: K.left[0], tone: '물음', c: { x: K.x, n: K.n, miss2: 1 }, t });
      return null;
    }
    delete me.mem.lack2;
    me.mem.lost2 = { x: K.x, n: K.n };
    return null;
  }
  // 형편을 말하면 그 사람이 그렇다는 것을 안다
  if (k?.w && !k.a && SAID[k.s] && e.tone !== '달램' && e.tone !== '물음') {
    if (trust < 0.3 && k.w === q) return doubt;
    if (k.w !== me.id) {
      const s = (me.mem.seen[k.w] ??= { t: -1e9 }),
        [f, v] = SAID[k.s];
      s[f] = Math.max(s[f] ?? 0, v);
      s.said = { f, v, t };
      if (f === 'bad') s.sick = true;
      s.t = Math.max(s.t, t - 5);
      if (k.w === q) s.at = me.at ?? s.at;
      me.think = 1;
    }
    return c.pick(3) ? out('달램', { s: k.s === '앓음' ? '앓음' : '피곤', w: k.w }) : null;
  }
  // 왜 그랬는지 묻는다. 기억에 남은 까닭에서 답한다
  if (e.tone === '물음' && k?.ask === '까닭') {
    const v = me.mem.ev.find((o) => o.eid === (k.rid ?? k.i));
    return out('알림', v && (v.e.push || v.e.how) ? { ...v.e, because: 1 } : { a: k.a, s: k.s, because: 1, not: true });
  }
  if (k?.because && k.a) {
    const v = me.mem.ev.find((o) => o.eid === (k.rid ?? k.i));
    if (v) {
      v.e.push ??= k.push;
      v.e.how ??= k.how;
    }
    return null;
  }
  if (k?.s === '누구') return out('알림', { s: '이름', w: me.id });
  if (k?.s === '이름') return me.mem.who?.[q]?.told || together(me.id, q) ? null : out('알림', { s: '이름', w: me.id });
  if (k?.s === '나야' || k?.s === '묵음') return null;
  if (k?.s === '낯선이') {
    (about(me, k.w).spread ??= {})[q] = 1;
    return me.mem.who[k.w].f ? out('알림', { s: '봤어', w: k.w }) : null;
  }
  if (k?.s === '재움') {
    const yes =
      !HOMES[me.home] &&
      0.2 + r.like / 100 + me.g.피로 / 150 + (c.h > 16 || c.dark > 0.3 ? 0.35 : 0) + (me.age < 18 ? 0.1 : 0) - 0.5 * me.t.겁 > 0.25;
    return out(yes ? '승낙' : '거절', { s: '묵음', at: k.at });
  }
  if (k?.what) return out('알림', c.nameless?.(k.x) ? { x: k.x, name: 1, not: true } : { x: k.x, name: 1 });
  if (k?.name) return null;
  if (e.tone === '알림' && k?.s === '목마름' && k.w === q && !together(me.id, q)) {
    for (const x of drinks(me)) {
      const s = tap(me, x);
      if (s) return out('알림', { x, at: s, n: bel(me, s, x) });
    }
  } // 목마르다는 낯선 사람에게 물 있는 데를 일러 준다
  if (e.tone === '알림' && k?.a && k.w === me.id && e.no?.[me.id] === 2) return out('알림', { s: '나야', w: me.id }); // 이름만 듣고 내 이야기를 나에게 한다
  if (e.tone === '알림' && k?.ill) {
    const T2 = me.mem.tried[k.x];
    if (T2?.ill) {
      (T2.to ??= {})[q] = 1;
      return null;
    }
    if (trust < 0.25) return null;
    if (T2 && !T2.src && T2.n > 3) return out('알림', { s: '못믿음', w: q });
    const g = eff(me, k.x);
    me.mem.tried[k.x] = { h: g.h, d: g.d, raw: 0, ill: 40, n: T2?.n ?? 0, src: q };
    if (me.mem.odd) delete me.mem.odd[k.x];
    me.mem.tv = (me.mem.tv ?? 0) + 1;
    return out('고마움', { s: '알려줌', w: q });
  }
  // 제가 깬 것을 남이 깼다고 하는 말을 들었다. 정직하면 바로잡고, 아니면 입을 다문다
  if (e.tone === '알림' && k?.a === '떨어짐' && k.w !== me.id && !k.not) {
    const mine = me.mem.did.find((d) => d.a === '떨어짐' && d.how === '깨짐' && d.x === k.x && d.to === k.to && t - d.t < 14400);
    if (mine) {
      if (!mine.told && me.t.정직 < 0.5) return null;
      mine.told = 1;
      return out('사과', { ...shape(mine), w: me.id });
    }
  }
  if (e.tone === '사과' && k?.a === '떨어짐' && k.w === q && !e.src) owns(me, q, k, t);
  if (e.tone === '알림' && k) {
    if (k.a || k.miss) {
      let rep = null;
      if (trust > 0.3) {
        const had = me.mem.ev.length,
          kk = { ...k },
          knew = me.mem.ev.some((v) => v.eid !== undefined && v.eid === (k.rid ?? k.i));
        if (kk.a === '문' && kk.s === '나옴' && me.mem.out) delete me.mem.out[kk.w]; // 귀로 들은 것은 흐려진다: 많이는 더 많이, 모르는 사람은 짐작한 사람으로
        if (!kk.big && c.pick(100) < 7 && kk.n > 1 && kk.a === '옮김') {
          kk.n = Math.min(kk.n * 2 + 1, kk.n + 6);
          kk.big = 1;
        }
        if (kk.sly && kk.w && !e.sure && c.pick(100) < 6) {
          const s = suspect(me, kk.x, t);
          if (s && s.w !== q) kk.w = s.w;
        }
        if (kk.w && !named(me, kk.w) && !e.no?.[kk.w]) kk.bn = 1;
        const v = remember(me, kk, k.t ?? t, { src: q, hop: e.hop ?? 0, trust });
        if (kk.w !== me.id) learnOf(me, kk, t, trust, kk.at && kk.at !== '길' ? kk.at : null);
        if (feel(me, kk) < -4) me.think = 1;
        rep = had < me.mem.ev.length ? nod(me, kk, true, c) : knew ? nod(me, kk, false, c) : null;
        if (kk.a === '몸' && kk.how === '먹음' && kk.x && kk.w !== me.id && !me.mem.tried[kk.x]?.ill && (me.mem.tried[kk.x]?.n ?? 0) < 4) {
          const T2 = (me.mem.tried[kk.x] ??= { h: 0, d: 0, raw: 0, n: 0 });
          T2.ill = 40;
          T2.src = q;
          me.mem.tv = (me.mem.tv ?? 0) + 1;
        }
        /* 까닭이 궁금하다 */ if (
          v &&
          had < me.mem.ev.length &&
          !kk.push &&
          !kk.how &&
          ['지음', '번짐', '물길'].includes(kk.a) &&
          feel(me, kk) < -6 &&
          c.pick(3) < 2
        )
          ((rep = null), (me.mem.wonder = 1));
        if (v && me.mem.ev.length > had) {
          if (!kk.bn) swayBy(me, kk, t, trust * 0.6);
        }
        if (me.mem.wonder) {
          me.mem.wonder = 0;
          return out('물음', { ...shape(kk), ask: '까닭' });
        }
      } else rep = { s: '못믿음', w: q };
      if (rep && c.pick(10) < 7) return out('알림', rep);
    } else if (k.low && HOMES[k.at] && k.at === (liveAt(me, q) ?? k.at)) {
      if (trust < 0.3) return doubt;
      if (k.at === me.home) {
        note(me, k.at, k.x, Math.min(k.n ?? 0, bel(me, k.at, k.x)), t, q);
        me.think = 1;
        return out('알림', { s: '저런', w: q });
      }
      const s = (me.mem.seen[q] ??= {});
      s.t = t;
      s.hun = Math.max(s.hun ?? 0, 62);
      s.at ??= null;
      return c.pick(2) ? out('알림', { s: '걱정', w: q }) : null;
    } else if (k.at && k.x && k.at !== '?') {
      if (!me.mem.tried[k.x] && me.mem.quest && trust > 0.3) {
        const o = me.mem.tried[me.mem.quest];
        if (o) {
          heed(me, k.x, q, o.d > o.h);
          if (me.mem.tried[k.x]) me.mem.tried[k.x].ear = 1;
        }
      }
      if (trust < 0.3) return doubt;
      note(me, k.at, k.x, k.gone ? 0 : k.low ? (HOMES[k.at] ? Math.min(2, k.n ?? 2) : 20) : Math.max(k.n ?? 3, bel(me, k.at, k.x)), t, q);
      if (!k.low && !k.gone) ((me.mem.claim ??= {})[k.at] ??= {})[k.x] = { w: q, t };
      me.think = 1;
    }
  }
  if (e.tone === '나무람' && k?.a === '옮김') {
    const mine = me.mem.did.find((d) => d.sly && d.own === (liveAt(me, q) ?? k.own) && t - d.t < 14400);
    if (k.w === me.id) {
      if (mine) {
        if (c.pick(100) < me.t.정직 * 90 + me.mem.guilt * 20) {
          me.mem.guilt += 0.3;
          me.mem.owe.push({ to: q, x: mine.x, n: mine.n, t: t - 1300 });
          return out('사과', { ...shape(mine), w: me.id });
        }
        return out('알림', { ...k, not: true }, { lie: true });
      }
      return out(me.t.성미 + r.sore / 90 > 0.42 || c.pick(10) < 4 ? '나무람' : '알림', { ...k, not: true });
    }
  }
  if (e.tone === '나무람' && k?.a === '떨어짐' && k.w === me.id) {
    const mine = me.mem.did.find((d) => d.a === '떨어짐' && d.how === '깨짐' && d.x === k.x && d.to === k.to && t - d.t < 14400);
    if (mine) {
      if (mine.told || c.pick(100) < me.t.정직 * 90 + 10) {
        mine.told = 1;
        return out('사과', { ...shape(mine), w: me.id });
      }
      return out('알림', { ...k, not: true }, { lie: true });
    }
    return out(me.t.성미 + r.sore / 90 > 0.42 || c.pick(10) < 4 ? '나무람' : '알림', { ...k, not: true });
  }
  if (e.tone === '나무람' && k?.a === '물길')
    return k.w === me.id
      ? yields(me, r.like)
        ? out('사과', { ...k })
        : out('알림', { s: '물은아래로', w: me.id })
      : out('알림', { ...k, not: true });
  if (e.tone === '나무람' && k?.s === '너무함') return me.t.인정 + r.like / 200 > 0.55 ? out('사과', { s: '너무함', w: me.id }) : null;
  if (e.tone === '나무람')
    return me.t.성미 + r.sore / 90 + c.pick(30) / 100 > 0.62 ? out('나무람', { s: '너무함', w: q }) : out('사과', k ?? { s: '너무함', w: me.id });
  if (e.tone === '사과') return out(r.sore < 25 ? '승낙' : '알림', { s: r.sore < 25 ? '괜찮음' : '아직', w: me.id });
  if (e.tone === '물음' && k) {
    if (k.x && k.at === '?') {
      let b = null,
        bn = 1;
      const g = me.mem.tried[k.x] ? null : guess(me, k.x),
        x = g?.like && g.odd <= 0.5 ? g.like : k.x;
      /* 모르는 것을 물으면 그것과 가장 닮은 것으로 알아듣는다 */ for (const ref in me.mem.stock) {
        if (ref === me.home && bel(me, ref, x) < 5) continue;
        if (spot(me, ref)?.own && spot(me, ref).own !== liveAt(me, q)) continue;
        const n = bel(me, ref, x);
        if (n > bn && t - belT(me, ref, x) < 5760) {
          bn = n;
          b = ref;
        }
      }
      return b ? out('알림', { x, at: b, n: bn, ...(x === k.x ? {} : { but: k.x }) }) : out('알림', { x: k.x, at: '?', not: true });
    }
    if (k.s === '어때' || k.s === '배고픔' || k.s === '피곤') {
      const top = ['허기', '목마름', '피로'].sort((a, b) => me.g[b] - me.g[a])[0];
      return out(
        '알림',
        me.sick > 40
          ? { s: '앓음', w: me.id }
          : me.g[top] > 45
            ? { s: { 허기: '배고픔', 목마름: '목마름', 피로: '피곤' }[top], w: me.id }
            : { s: '괜찮음', w: me.id },
      );
    }
    if (k.a === '바꿈') {
      return out('알림', { a: '바꿈', w: me.id, p: k.p, for: true });
    }
    if (k.a === '옮김') return out('알림', { a: '옮김', w: me.id, x: k.x, to: me.mem.dest ?? me.home, will: true });
    if (k.ask === 'why') return out('알림', { s: k.s, because: true });
  }
  if (e.tone === '고마움') return c.pick(3) ? out('알림', { s: '괜찮음', w: me.id, none: true }) : null;
  if (e.tone === '달램') return out('고마움', { s: '달램', w: q });
  if (e.tone === '부탁' && k?.a === '말') {
    const y = answer(me, e, c);
    if (y.yes) me.mem.say.push({ to: k.to, tone: k.tone, c: k.c, src: q, via: q, t });
    return out(y.yes ? '승낙' : '거절', k);
  }
  if (e.tone === '부탁' && (k?.a === '바꿈' || (k?.a === '이동' && k.day > Math.floor(t / 1440)))) {
    const y = answer(me, e, c);
    if (y.yes) (me.mem.vow = (me.mem.vow ?? []).filter((v) => v.to !== q).slice(-3)).push({ to: q, k, day: k.day ?? Math.floor(t / 1440), t });
    return out(y.yes ? '승낙' : '거절', k);
  }
  if (e.tone === '부탁' && k?.a === '이동') {
    const y = answer(me, e, c);
    return out(y.yes ? '승낙' : '거절', k, { go: y.yes ? { to: k.to, with: q } : null });
  }
  return null;
}
// 이름을 알았다. 이름으로만 듣던 일이 이제 이 사람의 일이 된다
export function learnName(me, q, t) {
  if (named(me, q)) return null;
  const w = about(me, q),
    had = !!w.hn;
  w.nm = t;
  me.mem.wv = (me.mem.wv ?? 0) + 1;
  for (const v of me.mem.ev)
    if (v.e.w === q && v.e.bn) {
      delete v.e.bn;
      swayBy(me, v.e, t, 0.4);
    }
  return had ? '아는 이름' : '이름 앎';
}
// 누가 돌아오지 못한다는 것을 알았다. 가까웠던 만큼 그리워한다
export function mourn(me, w, t) {
  const M = me.mem;
  if (M.gone?.[w] || w === me.id) return;
  (M.gone ??= {})[w] = t;
  if (M.out) delete M.out[w];
  M.say = M.say.filter((s) => s.to !== w);
  const like = rel(me, w).like;
  if (like > 40) {
    me.lost ??= PEOPLE[w].name;
    me.grief = Math.min(100, me.grief + like * 0.8);
  }
}
// 죽은 줄 알았던 사람이 눈앞에 있다
export function found(me, w) {
  delete me.mem.gone[w];
  if (me.lost === PEOPLE[w].name) {
    me.lost = undefined;
    me.grief = 0;
  }
}
// 문에 대한 말을 들었다
function asked(me, e, c) {
  const q = e.w,
    k = e.c,
    r = rel(me, q),
    T = me.t,
    out = (tone, s, o) => ({ to: q, tone, c: { s, ...o } });
  r.like = clamp(r.like + 0.6, -100, 100);
  if (e.tone === '승낙' && k.s === '문날응' && me.aim) {
    me.mem.pact = { day: k.day, by: Math.min(q, me.id) };
    me.mem.say = me.mem.say.filter((s) => !(s.c?.s === '문날' && s.to === q));
    return null;
  }
  if (e.tone !== '부탁') return null;
  if (k.s === '붙들') return out('승낙', '붙들마');
  if (k.s === '문날') {
    me.mem.say = me.mem.say.filter((s) => !(s.c?.s === '문날' && s.to === q));
    if (me.mem.pact && me.mem.pact.day <= k.day) return out('승낙', '문날응', { day: me.mem.pact.day });
    me.mem.pact = { day: k.day, by: q };
    return out('승낙', '문날응', { day: k.day });
  }
  if (k.s === '문미룸') {
    me.mem.pact = null;
    return null;
  }
  if (k.s === '문청') {
    const yes = T.믿음 * 0.6 + r.like / 150 + T.인정 * 0.3 - T.겁 * 0.4 > 0.45;
    if (yes) me.mem.lend = { day: k.day, to: q };
    return out(yes ? '승낙' : '거절', yes ? '문청응' : '문청싫', { day: k.day });
  }
  return null;
}
// 들은 말에 맞장구친다: 그 일과 그 사람을 어떻게 여기나
const nod = (me, k, fresh, c) => {
  const r = k.w ? rel(me, k.w).like : 20;
  if (!fresh) {
    const o = me.mem.ev.find((v) => v.eid === (k.rid ?? k.i));
    return c.pick(3) ? null : { s: o && !o.src ? '봤어' : '알아', w: k.w };
  }
  if (k.sly) return { s: r > 38 ? '설마' : r < 12 ? '그럴줄' : '저런', w: k.w };
  {
    let v = 0,
      w0 = k.w;
    for (const [who, u, n] of k.d ?? [])
      if (u === '몸' && /^p\d+$/.test(who)) {
        v += n;
        w0 = num(who);
      }
    if (k.a === '몸' && v) return { s: v < 0 ? '딱함' : '다행', w: w0 };
  }
  if (k.a === '닿음' || k.tone === '나무람') return { s: '또', w: k.w };
  if (k.tone === '거절') return r < 25 ? { s: '그럴줄', w: k.w } : null;
  if (k.ok === false) return { s: '저런', w: k.w };
  {
    const f = feel(me, k);
    if (f < -4) return { s: '저런', w: k.w };
  }
  if (k.a === '옮김' && (k.d ?? []).some(([q, , n]) => n > 0 && q !== P_(k.w))) return { s: '다정', w: k.w };
  {
    let v = 0;
    for (const [, , n] of k.d ?? []) v += n;
    if (v < -5) return { s: '저런', w: k.w };
  }
  return null;
};
// ---- 신에게. 바라는 것은 걱정에서, 감사는 받은 것에서, 뉘우침은 한 일에서
export function prayer(me, c) {
  const L = [],
    t = c.t,
    did = me.mem.did.filter((d) => d.sly && !d.told && t - d.t > 60);
  if (did.length && me.mem.guilt > 0.25) L.push({ v: 40, tone: '사과', c: { ...shape(did[0]), w: me.id }, did: did[0] });
  const wet = drinks(me)
      .map((x) => [x, tap(me, x)])
      .find(([x, q]) => q && me.mem.stock[q][x].top < 2000),
    dry = wet && (parch(me, 0.33) || (me.mem.dry ?? 0) > 3);
  if (dry) L.push({ v: 26 - (bel(me, wet[1], wet[0]) / me.mem.stock[wet[1]][wet[0]].top) * 27 + (me.mem.dry ?? 0), tone: '부탁', c: { s: '비' } });
  if ((me.mem.rain ?? -1e9) > t - 2000 && me.mem.askedRain > (me.mem.rain ?? 0) - 14400 && me.mem.askedRain < me.mem.rain)
    L.push({ v: 38, tone: '고마움', c: { s: '비' }, thank: true });
  for (const q in me.mem.seen) {
    const s = me.mem.seen[q];
    if (t - s.t < 1440 && (s.sick || s.down || s.hun > 72) && +q !== me.id)
      L.push({ v: 16 + rel(me, +q).like * 0.15, tone: '부탁', c: { s: s.sick || s.down ? '나음' : '배부름', w: +q } });
  }
  if (me.lost) L.push({ v: 8 + me.grief * 0.1, tone: '부탁', c: { s: '평안', of: me.lost } });
  if (foodAt(me, me.home) < crew(me).length * 40) L.push({ v: 18, tone: '부탁', c: { s: '배부름', w: me.id } });
  L.push(
    { v: 9 + c.pick(6), tone: '고마움', c: { x: staple(me) ?? foods(me)[0] } },
    { v: 7 + c.pick(6), tone: '고마움', c: { s: c.h < 12 ? '아침' : '하루' } },
  );
  if (me.mem.plots.length) L.push({ v: 9 + c.pick(6), tone: '부탁', c: { s: '풍년' } });
  L.sort((a, b) => b.v - a.v);
  return L.slice(0, 2);
}
// ---- 곧바로 하는 것
export const onRain0 = (me, c) => {
  if (me.down || me.g.피로 > 96) return null;
  /* 문을 붙든 사람은 들어간 사람을 두고 가기 어렵다. 믿음과 정이 적으면 비부터 피한다 */ {
    const out = Object.keys(me.mem.out ?? {})
      .map(Number)
      .filter((q) => q !== me.id);
    if (
      me.asks === '문' &&
      (out.length || me.aim) &&
      0.8 * me.t.믿음 + 0.5 * me.t.인정 + Math.max(0, ...out.map((q) => rel(me, q).like)) / 300 > 0.72
    )
      return null;
  }
  const L = [...(HOMES[me.home] ? [me.home] : []), ...where(me, (S) => S.see.roof)].sort((a, b) => c.dist(a) - c.dist(b));
  return L[0] && [go(L[0], { away: '비' }), { a: '쉼', pose: '앉기', at: L[0], n: 24 }];
};
export function onSee(me, q, c) {
  // 곁에 온 사람을 보고
  const r = rel(me, q.id),
    s = me.mem.seen[q.id],
    t = c.t;
  if (me.down || c.near.length > 14) return null;
  if (r.like > 38 && s.hurt && t - s.hurt < 700 && !(s.held > t - 900) && q.d < 3.2 && !q.sleep) {
    s.held = t;
    return { now: [{ a: '닿음', to: P_(q.id), how: 1 }] };
  }
  if (kin(me.id, q.id) || (me.shun ?? -1e9) > t - 240) return null;
  const rage = r.sore + me.t.성미 * 34 - me.t.겁 * 12;
  if (me.age > 13 && r.sore > 40 && rage > 58 && q.d < 2.6 && c.pick(10) < 3) {
    me.shun = t;
    r.sore *= 0.45;
    return { now: [{ a: '닿음', to: P_(q.id), how: 3 }] };
  }
  if ((r.sore > 34 || r.like < -28) && q.d < 5.5 && !me.busy && me.at !== me.home && c.pick(10) < 6) {
    me.shun = t;
    const L = [me.home, ...where(me, (S, x) => !S.see.foul && !S.see.roof && (S.see.seat || S.folk > 0.3 || tap(me, drinks(me)[0]) === x))].filter(
      (x) => x !== me.at,
    );
    if (!L.length) return null;
    return { plan: [go(L[c.pick(2) ? 0 : c.pick(L.length)], { away: P_(q.id) })] };
  }
  return null;
}
// 배는 고픈데 어디에도 없다고 믿는다: 곁의 사람에게 묻는다
export const lostFor = (me, c) => {
  const A = foods(me)
    .filter((x) => X[x].trade && X[x].soft)
    .sort((a, b) => me.mem.tried[b].h - me.mem.tried[a].h)
    .slice(0, 2);
  for (const [x, k] of [
    ...drinks(me)
      .slice(0, 1)
      .map((x) => [x, '목마름']),
    ...A.map((x) => [x, '허기']),
    [FUEL, null],
  ])
    if (k ? me.g[k] > 42 : bel(me, me.home, FUEL) < 1 && me.age > 13 && HOMES[me.home])
      if (
        !Object.keys(me.mem.stock).some((r) => !spot(me, r)?.alms && bel(me, r, x) >= 1 && c.t - belT(me, r, x) < 2880) &&
        !((me.mem.asked?.[x] ?? -1e9) > c.t - 300)
      )
        return x;
  return null;
};
// 해 보고 안 된 것은 기억에 남는다. 한 번은 다시 해 보지만, 거듭 안 되면 그만큼 마음이 떠나고, 시간이 지나면 다시 해 볼 만해진다. 무슨 일이든 같다
const sign = (s) => `${s.a} ${s.x ?? s.p ?? s.by ?? s.pose ?? ''} ${s.from ?? s.b?.ref ?? s.at ?? ''} ${s.to ?? ''}`;
export const vain = (me, s, t) => {
    if (s.a === '쉼' && !s.at) return;
    /* 어디서든 하는 것은 그 자리 탓이 아니다 */ const V = (me.mem.vain ??= {}),
      k = sign(s),
      o = V[k];
    V[k] = { t, n: o && t - o.t < 360 ? Math.min(8, o.n + 1) : 1 };
    for (const q in V) if (t - V[q].t > 1440) delete V[q];
  },
  worked = (me, s) => {
    if (me.mem.vain) delete me.mem.vain[sign(s)];
  };
const jaded = (me, k, t) => {
  let m = 1;
  for (const s of k.s) {
    const o = me.mem.vain[sign(s)];
    if (o && o.n > 1) m = Math.min(m, 1 - (1 - pow5(o.n - 1)) * clamp(1.2 - (t - o.t) / (60 * o.n), 0, 1));
  }
  return m;
};
export const heart = (me, c) => {
  memo = {};
  const L0 = consider(me, c);
  memo = null;
  const G = me.mem.gone,
    past = (s) => s.a === '말' && G[s.to],
    L = L0.filter((k) => k.v > 0 && !(G && k.s.some(past)));
  /* 숨진 줄 아는 사람에게 말을 걸러 가지 않는다. 묻고 기리는 일은 간다 */ if (me.mem.vain) for (const k of L) k.v *= jaded(me, k, c.t);
  for (const k of L) k.v += c.pick(100) * 0.018;
  L.sort((a, b) => b.v - a.v);
  return L;
};
// 모자란 물을 많이 떠 가는 사람을 보았다
export const onGreed = (me, e, c) =>
  !((me.scold ?? -1e9) > c.t - 900) &&
  X[e.x].common &&
  !X[e.x].fuel &&
  e.from[0] === 's' &&
  e.n >= 5 &&
  parch(me, 0.3) &&
  !kin(me.id, e.w) &&
  !isChild(e.w) &&
  me.age > 13 &&
  me.t.성미 * 6 + me.t.말수 * 2 + c.pick(5) > 5;
