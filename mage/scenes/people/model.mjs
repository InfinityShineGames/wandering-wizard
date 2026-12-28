// 「남과 사는 마음」 1판을 셈으로 돌려 보는 작은 모형. 엔진은 안 부르고 값의 자(worth.js)만 가져다 쓴다
// node scenes/people/run.mjs          글대로(1판)와 고친 식(2판)을 나란히
// node scenes/people/run.mjs <낱말>   그 낱말이 든 장면만, 후보마다 값까지
// node scenes/people/run.mjs 흔들기   숫자를 조금 옮겨 뒤집히는 장면을 센다
import { pile, brim, tour, toil, weight, ALL } from '../../engine/2-mind/worth.js';
const DAY = 1440, PACE = 81, HAND = 0.2, SEEK = 90;
// 분마다 오르는 만큼(engine/test/lived.json 의 stand 낮: 배고픔 4.25/시간, 목마름 5.4/시간). 외로움은 문서에 수가 없어 어림
const RATE = { hunger: 4.25 / 60, thirst: 5.4 / 60, cold: 0, lonely: 3 / 60, breath: 0 },
  /* 끝에 가 있으면 앓는 만큼(brink × 24) */ END = { hunger: 36, thirst: 60, cold: 40, lonely: 0, breath: 100 },
  FEEL = Object.keys(RATE);
// 두 판의 다른 데. 1판은 문서에 적힌 대로, 문서에 없으면 가장 그대로 읽은 것
export const V1 = { name: '1판', stuck: 'search', k: 0.3, n0: 2, top: 4, max: 1, c: 'use', body: 0, others: 0, theft: 'dislike', asked: 'free', after: 0, wake: 0, seen: 0, floor: -1, share: 0, own: 0, later: 0, rankBy: 'load', order: 'as is', danger: 0 };
export const V2 = { name: '2판', stuck: 'end', k: 0.05, n0: 2, top: 4, max: 0.9, c: 'care', body: 1, others: 1, theft: 'loss', asked: 'price', after: 1, wake: 1, seen: 1, floor: 0, share: 1, own: 1, later: 1, rankBy: 'near', order: 'geometry', danger: 1 };
// 3판: PEOPLE.md 2판의 식 그대로(3-3, 3-5, 3-7). ×0.2 · 0.8 · 60분 같은 어림은 뺐다. 4판: 거기서 깨진 데를 고친 것
export const V3 = { ...V2, name: '3판', k: 0.3, top: 99, max: 1, c: 'doc', N: 60, uu: 1, theft: 'regain', after: 0, p: 'doc', q: 'doc', lone: 'doc', fade: 0, hmin: 0, lose: 'pain' };
export const V4 = { ...V3, name: '4판', c: 'gap', fade: 365, hmin: -1, q: 'sec', lone: 'bond' };
/* 5판(작은 것): h 를 한 수가 아니라 「여기서 저기 사이」로 둔다. 작은 부탁을 들어준 것은 아래끝만, 마다하거나 해친 것은 위끝만 옮긴다. 첫 폭은 1 이 아니라 0.4 */
export const V5 = { ...V4, name: '5판', span: 1, wide: 0.4 };
const cl = (x, a, b) => Math.max(a, Math.min(b, x)), d = (a, b) => Math.abs(a - b);
let ids = 0;
// 사람. p 는 한 줄 위의 자리(m). go 걷는 빠르기의 몫(0이면 못 움직인다). kg 몸. with 나와 겪은 것은 M 에 따로
export const man = (o = {}) => ({ id: ++ids, p: 0, go: 1, kg: 60, tired: 25, awake: 1, ...o, g: { hunger: 20, thirst: 20, cold: 0, lonely: 10, breath: 0, ...o.g }, r: { ...RATE, ...o.r }, n: { 인정: 0.5, 정직: 0.6, 성미: 0.4, 부지런: 0.5, 겁: 0.4, ...o.n }, M: o.M ?? new Map(), not: o.not ?? new Set() });
// 물건. e 하나가 푸는 만큼(60kg 몸), n 몇, sec 하나에 걸리는 분, of 두고 쓰던 사람, inf 안 준다
export const thing = (o) => ({ n: 1, sec: 0.5, ...o });
const u = (b) => toil(b.tired, 480, 6 - 4 * b.n.부지런, 0.071, 0.104), H = (b) => DAY * (2 - 1.6 * b.n.성미),
  walk = (b, m) => (m < 1 ? 0 : b.go > 0 ? (m * 1.25) / PACE / b.go : Infinity),
  /* 오래 걸을수록 지쳐서 한 걸음이 비싸진다 */ toilOf = (b, min) => (6 - 4 * b.n.부지런) * min + (600 * ((b.tired + 0.071 * min) ** 3 - b.tired ** 3)) / 1e4,
  /* 끝에 가서 죽기까지(분). lived.json 의 brink: 목마름 한 시간에 앓음 2.5, 배고픔 1.5 */ LAST = { thirst: 2400, hunger: 4000 },
  bear = (g, x, r, t) => (t > 0 ? pile(x, r, t) + END[g] * brim(x, r, t) : 0);
// 그 몸에서 하나가 푸는 만큼. 1판의 you(f) 에는 몸 크기가 없어서 내 몸으로 친다
const ease = (V, me, b, t, g) => (t.e?.[g] ?? 0) * (V.body || b === me ? 60 / b.kg : 60 / me.kg);
// 풀 길들: 아는 것 가운데 닿는 것. 남이 두고 쓰는 것은 그 값까지
const ways = (V, me, b, W, g) => W.filter((t) => t.e?.[g] && !b.not.has(t.key) && t.n > 0.01 && walk(b, d(b.p, t.p)) < Infinity && (!t.of || t.of === b || t.free)).map((t) => ({ t, min: walk(b, d(b.p, t.p)), e: ease(V, me, b, t, g) }));
const cheap = new WeakMap(),
  /* 한 몫의 값(life.js 의 price): 하나 줄면 앞으로 사는 데 더 드는 것 */ price = (V, me, b, W, t) => {
    if (t.inf) return 0;
    let c = cheap.get(W); if (!c) cheap.set(W, (c = new Map()));
    const key = V.name + V.stuck + b.id + ' ' + W.indexOf(t); if (!c.has(key)) c.set(key, Math.max(0, living(V, me, b, W.map((q) => (q === t ? { ...q, n: q.n - Math.min(1, q.n) } : q))) - living(V, me, b, W)));
    return c.get(key);
  };
const rule = (V, me, b, W, g) => {
  const r = b.r[g], L = ways(V, me, b, W, g).map((o) => ({ K: u(b) * o.min, k: (u(b) * o.t.sec + price(V, me, b, W, o.t)) / o.e, s: o.e / o.t.sec, lag: o.min })).map((o) => ({ ...o, ...((q) => ({ c: q.c + o.k * r, at: q.at }))(tour(o.K + 1e-6, [], r)) }));
  const none = b.go > 0 || V.stuck === 'search' ? ((K) => ({ K, k: 0, s: 500, lag: SEEK, ...((q) => ({ c: q.c, at: q.at }))(tour(K, [], r)), none: 1 }))(u(b) * SEEK) : { stuck: 1, c: 100 + END[g] };
  return L.concat(none).reduce((a, c) => (c.c < a.c ? c : a));
};
const owe = (V, me, b, W, g, x) => {
  const r = b.r[g];
  if (g === 'breath') return r > 0 || x > 0 ? (b.go > 0 && !b.sunk ? 0 : 1) * (x > 0 ? weight(ALL, H(me)) * 200 : 0) : 0;
  if (!(r > 0)) return bear(g, x, r, x > 0 && r < 0 ? x / -r : DAY);
  const q = rule(V, me, b, W, g);
  if (q.stuck) return bear(g, x, r, (100 - x) / r) + (100 + END[g]) * weight(DAY, H(me)); // 올라서 하루를 그대로
  const out = (y) => { const z = cl(y + r * q.lag, 0, 100); return bear(g, y, r, q.lag) + bear(g, z, -q.s, z / q.s); };
  return q.k * x + (x < q.at ? Math.max(0, q.K - ((q.c - q.k * r) * (q.at - x)) / r + pile(x, r, (q.at - x) / r)) + out(q.at) : q.K + out(x));
};
// 앞으로 사는 데 드는 것. 있는 것을 다 쓰면 다음으로 싼 길
const living = (V, me, b, W) => FEEL.filter((g) => b.r[g] > 0 && !['cold', 'breath', 'lonely'].includes(g)).reduce((s, g) => {
  const r = b.r[g], L = ways(V, me, b, W, g).map((o) => ({ c: tour(u(b) * o.min + 1e-6, [], r).c + (u(b) * o.t.sec * r) / o.e, left: o.t.inf ? Infinity : (o.t.n * o.e) / r })).sort((a, c) => a.c - c.c), none = b.go > 0 || V.stuck === 'search' ? tour(u(b) * SEEK, [], r).c : 100 + END[g];
  let t = 0;
  for (const o of L) { if (o.c >= none) break; const e = Math.min(ALL, t + o.left); s += o.c * (weight(e, H(me)) - weight(t, H(me))); t = e; if (t >= ALL) return s; }
  return s + none * (weight(ALL, H(me)) - weight(t, H(me)));
}, 0);
// 그 사람이 드는 것: dt 동안 견디고, 그 뒤에 남은 것과 앞으로
const load = (V, me, b, W, dt = 0, add = {}) => FEEL.reduce((s, g) => s + bear(g, b.g[g], b.r[g], dt) + owe(V, me, b, W, g, cl(b.g[g] + b.r[g] * dt - (add[g] ?? 0), 0, 100)), 0) + living(V, me, b, W);
// ── 마음 쓰는 만큼 ──
// 겪은 것 M.get(id) { use 있어서 하루에 덜 드는 몫(-1 ~ 1), care [그 사람이 나를 위한 만큼 -1 ~ 1, …], days 함께 산 날 }
const mem = (m, f) => m.M.get(f.id) ?? { use: 0, care: [], days: 0, ways: {} };
const back = (V, m, f) => { const e = mem(m, f); return (e.care ?? []).reduce((s, v) => s + v, 0) / ((e.care?.length ?? 0) + V.n0); };
/* 보통 하루 사는 값: 샘과 밭이 300m 에 있는 사람이 하루에 드는 것 */ const DAYS = new Map();
export const dayCost = (m) => { const k = m.n.성미 + ' ' + m.n.부지런 + ' ' + m.tired; if (!DAYS.has(k)) DAYS.set(k, (living(V2, m, { ...m, r: { ...RATE }, not: new Set(), go: 1 }, [{ key: 's', p: m.p + 300, e: { thirst: 34 }, inf: 1, n: 1, sec: 0.2 }, { key: 'f', p: m.p + 300, e: { hunger: 27 }, inf: 1, n: 1, sec: 25 }]) / weight(ALL, H(m))) * DAY); return DAYS.get(k); };
/* 다친 만큼 x 가 다 나을 때까지 견디는 것(life.js 의 ail, 하루에 30 낫는다) */ export const ail = (x) => pile(x, -30 / DAY, x / (30 / DAY));
/* 문서의 식 */ export const bond = (V, a, n, w) => cl(a + ((1 - a) * n) / (n + V.N) - w / (w + V.N), 0, 1);
/* 겪은 것을 문서의 단위(날)로. hits 맞은 것마다 다친 만큼 */ export const tally = (V, m, f) => { const e = mem(m, f), D = dayCost(m); return { n: (e.days ?? 0) * (V.fade ? Math.min(1, (V.fade / 0.693) / Math.max(1, e.days ?? 1)) : 1) + (e.spent ?? 0), w: (e.hits ?? (e.care ?? []).filter((v) => v <= -1).map(() => 40)).reduce((s, x) => s + ail(x) / D, 0) + (e.w ?? 0) }; };
/* h: 처음은 내가 그 처지면 나를 위했을 만큼, 겪을 때마다 놀란 만큼 */ /* 문서: 0.5 + 0.5 x / (|x| + u(G + K)). 4판: 그 사람의 h 는 h - u 와 h + u 사이 어디쯤이다. 거기서 K/G 를 넘을 몫이 p 다. 그러면 「h + u(했나 - p)」가 겪은 뒤의 한가운데와 딱 맞는다 */
export const comply = (V, h, u, G, K) => ((x) => (V.c === 'gap' ? cl(0.5 + (0.5 * x) / (u * G + 1e-9), 0, 1) : 0.5 + (0.5 * x) / (Math.abs(x) + u * (G + K) + 1e-9)))(h * G - K);
export const step = (V, u) => (V.square ? u * u : u);
export const unsure = (V, n) => V.uu / Math.sqrt(1 + n);
const HURT = ail(40);
/* 어긋남 x: 겪은 일마다 u × (했나 - p) 를 쌓은 것. 때린 것도 「안 때릴 수 있었는데 안 그랬다」는 같은 줄이다 */ export const gapOf = (V, m, f) => { const e = mem(m, f), { n, w } = tally(V, m, f), h0 = bond(V, V.k * 0.5, n, V.c === 'gap' ? 0 : w), [y, x] = e.ways?.did ?? [0, 0], L = [...Array(y).fill([500, 80, 1]), ...Array(x).fill([500, 80, 0]), ...(V.c === 'gap' ? (e.care ?? []).filter((v) => v <= -1).map(() => [HURT, 100, 0]) : [])]; let h = h0, c = 0;
  if (V.span) { let lo = -V.wide, hi = V.wide, no = 0; for (const [G, K, did] of L) { const x = K / G - h0; if (did) no = 0; else if (G !== HURT) no++; /* 처음 마다하면 셋에 하나만 h 탓, 거듭될수록 몰랐거나 힘들었을 몫이 준다 */ const q = did || G === HURT ? 1 : Math.min(1, no / 3); if (did) { if (x > lo) { lo += q * (x - lo); hi = Math.max(hi, x + 0.1); } } else if (x < hi) { hi -= q * (hi - x); lo = Math.min(lo, hi - 0.1); } c++; } h = cl(h0 + (lo + hi) / 2, -1, 1); return { h, n: c, x: h - h0, u: Math.max(0.03, (hi - lo) / 2) }; }
  for (const [G, K, did] of L) { const u = V.c === 'gap' ? V.uu * Math.sqrt(2 / (2 + c)) : unsure(V, c), p = comply(V, h, u, G, K); if (V.c === 'gap' && p === 0 && !did) continue; h = cl(h + step(V, u) * (did - p) * (V.c === 'gap' && !did && G !== HURT ? 1 / 3 : 1), V.hmin, 1); c++; } return { h, n: c, x: h - h0 }; };
export const regard = (V, m, f) => gapOf(V, m, f);
const askP = (V, m, f, G, K, p0) => (V.p === 'doc' ? ((q) => comply(V, q.h, V.span ? q.u : V.c === 'gap' ? V.uu * Math.sqrt(2 / (2 + q.n)) : unsure(V, q.n), G, K))(regard(V, m, f)) : will(V, m, f, p0));
export const care = (V, m, f) => {
  const e = mem(m, f), b = V.k * m.n.인정;
  if (V.c === 'doc') { const { n, w } = tally(V, m, f); return bond(V, b, n, w); }
  /* 4판: 정(함께 지낸 것)에서, 그 사람이 내 짐작보다 나를 가볍게 친 만큼을 뺀다. w 는 없다 */ if (V.c === 'gap') return cl(bond(V, b, tally(V, m, f).n, 0) + Math.min(0, gapOf(V, m, f).x), 0, 1);
  /* 1판: 없으면 더 드는 몫 + 인정. 더하는지는 문서에 없다 */ if (V.c === 'use') return cl((e.use ?? 0) + b, -1, V.max);
  /* 2판: 쓸모는 내가 드는 것에 이미 있다. 여기에는 정만: 함께 산 날과, 그 사람이 나를 위하던 만큼 */ const w = (e.days ?? 0) / ((e.days ?? 0) + 60), k = back(V, m, f);
  return cl(b + (V.max - b) * (w * 0.5 + 0.5 * Math.max(0, k)) * Math.max(0, 1 + 2 * Math.min(0, k)) + (V.floor < 0 ? 1.5 * Math.min(0, k) : 0) - (V.floor < 0 ? 0 : b * -Math.min(0, k)), V.floor, V.max);
};
// 그 사람이 나를 얼마나 위할까(남의 속은 모른다. 나에게 하던 것으로)
const guess = (V, m, f) => cl(V.k * 0.5 + (V.c === 'use' ? (mem(m, f).use ?? 0) : back(V, m, f)), -1, 1);
// 해 줄 만큼: 첫 짐작 p0 을 겪은 번 수로 고친다
const will = (V, m, f, p0) => { const [y, n] = mem(m, f).ways?.did ?? [0, 0]; return (y + V.n0 * p0) / (y + n + V.n0); };
// 외로움(3-7): 끝 60, 반쯤 오르는 데 여섯 시간. 하루를 그대로 견디는 것
export const LONE = { end: 60, half: 360 };
export const lone = (x, n = 720) => { let s = 0; for (let t = 0; t < n; t += 10, x += ((LONE.end - x) * 6.93) / LONE.half) s += (10 * x * x * x) / 1e4; return s; };
export const press = (x) => (x * x * x) / 1e4;
const soft = (v, s) => (v > 0 ? v / (v + s) : 0);
// ── 후보 ── S { me, P 사람들, W 물건, C 몸을 덮을 것, jobs 둘이 할 일 }
export const options = (V, me, S) => {
  const O = [], o = (name, v, x) => O.push({ name, v, ...x }), F = S.P.filter((f) => f !== me), W = S.W ?? [], c = new Map(F.map((f) => [f, care(V, me, f)])),
    worry = (f) => (Math.abs(c.get(f)) * load(V, me, f, W)) / (V.rankBy === 'near' ? 1 + walk(me, d(me.p, f.p)) : 1),
    rank = [...F].sort((a, b) => worry(b) - worry(a) || (V.order === 'geometry' ? b.p - a.p : 0)).slice(0, V.top),
    /* 여럿이 먹을 하나: 저마다 제 앞날로 통째로 세지 않고 돌아올 몫만큼만(2판) */ claim = (t) => S.P.filter((b) => !b.not.has(t.key) && Object.keys(t.e ?? {}).some((g) => b.g[g] > 15)).length,
    L = (b, W2, dt = 0, add = {}) => {
      const t = V.share ? W2.find((q) => !q.inf && !q.of && !q.key.endsWith("'") && q.n > 0.01 && claim(q) > q.n) : null;
      if (!t) return load(V, me, b, W2, dt, add);
      const q = t.n / claim(t);
      return q * load(V, me, b, W2, dt, add) + (1 - q) * load(V, me, b, W2.filter((x) => x !== t), dt, add);
    };
  const all = (dt, W2, add) => L(me, W2 ?? W, dt, add?.get(me)) + rank.reduce((s, f) => s + c.get(f) * L(f, W2 ?? W, dt, add?.get(f)), 0);
  /* 남이 할 듯하면(p): 지금 내가 가는 값은, 기다려 볼 때 늦어서 잃는 것에서 헛걸음할 만큼을 뺀 것(2판) */ const go = (f, need, cost, late, k = 1) => ((p, all) => (p > 0 && all > cost ? -p * cost + (1 - p) * Math.min(all - cost, (all / need) * late) : all - cost))(covered(f, need), k * need + stay(f, need));
  /* 남이 할 만큼(2판): 곁에서 본 사람마다, 나라면 이 값에 갈까. 벌써 가고 있으면 거의 간다, 그대로 있는 것을 본 만큼 준다 */
  const covered = (f, need, mine) => !V.others ? 0 : 1 - F.filter((h) => h !== f && h.go > 0 && h.awake).reduce((q, h) => {
    const cost = u(h) * walk(h, h.far ?? d(h.p, f.p)) + (h.risk ?? 0) * 200 * weight(ALL, H(me)), p0 = h.going === f ? 0.95 : V.q !== undefined ? comply(V, care(V, me, f), 1, need, cost) : soft(V.k * 0.5 * need - cost, cost + 1) * (walk(h, d(h.p, f.p)) <= walk(me, d(me.p, f.p)) ? 1 : 0.5);
    return q * (1 - (V.n0 * p0) / (V.n0 + (h.going === f ? 0 : h.still ?? 0)));
  }, 1);
  /* 누가 구해도 나에게 오는 것은 같으므로 이것도 남이 할 만큼(go) 안에 든다. 그 사람이 살아서 곁에 있는 것이 나에게 드는 것(2판): 쓸모와 위험은 정이 아니라 내 살림값에 든다. need 만큼 살려 놓을 때 */ const stay = (f, need) => (V.danger ? (need / (need + 100 * weight(DAY, H(me)))) * (mem(me, f).use ?? 0) * living(V, me, me, W.concat({ key: '늘', p: me.p + 300, e: { hunger: 27, thirst: 34 }, inf: 1, sec: 5, n: 1 })) : 0);
  const less = (t, n) => W.map((q) => (q === t ? { ...q, n: q.inf ? q.n : q.n - n } : q));
  o('쉰다', 0);
  for (const t of W) if (t.e) {
    const min = walk(me, d(me.p, t.p)) + HAND, dt = min + t.sec, W2 = less(t, 1), mine = t.of && t.of !== me ? t.of : null, add = new Map([[me, Object.fromEntries(Object.keys(t.e).map((g) => [g, ease(V, me, me, t, g)]))]]);
    /* 내가 삼킨다 */ if (!me.not.has(t.key)) {
      let v = all(dt) - all(dt, W2, add) - u(me) * dt;
      if (mine) {
        const seen = S.eyes ?? 0.5, k = c.get(mine) ?? 0;
        /* 들키면 잃는 것. 1판은 「싫어해서 내가 잃는 것」뿐이라 그 사람이 나에게 하던 만큼. 2판은 거기에 그 사람이 잃은 만큼 되갚음 + 정직(들키지 않아도 드는 것) */
        const hurt = load(V, me, mine, W2) - load(V, me, mine, W);
        /* 그 사람이 다시 얻는 데 드는 것(3판): 제 것 아닌 데서 가장 싼 길로. 못 움직이면 끝까지 */ const g1 = Object.keys(t.e)[0], regain = Math.min(...W.filter((q) => q !== t && !q.of && q.e?.[g1]).map((q) => (mine.go > 0 ? (u(mine) * (2 * walk(mine, d(mine.p, q.p)) + q.sec) * t.e[g1]) / q.e[g1] : Infinity)), mine.go > 0 ? u(mine) * SEEK : (100 + END[g1]) * weight(DAY, H(me)));
        if (V.theft === 'regain') v = L(me, W, dt) - L(me, W2, dt, add.get(me)) - u(me) * dt - (k + me.n.정직 + (1 - me.n.정직) * seen) * (V.c === 'gap' ? /* 다시 얻을 때까지 견디는 것까지 */ Math.max(regain, hurt) : regain);
        else v -= V.theft === 'dislike' ? seen * Math.max(0, mem(me, mine).use ?? 0) * living(V, me, me, W) * 0.1 : (seen + (1 - seen) * 0.5 * me.n.정직) * (Math.max(0, hurt) + 60 * u(me) * (0.5 + me.n.정직));
        o('가져간다:' + t.key, v, { of: mine });
        /* 달라고 한다 */ const need = load(V, me, me, W, dt) - load(V, me, me, W2, dt, add.get(me)), p = askP(V, me, mine, need, V.p === 'doc' ? regain : hurt, soft(guess(V, me, mine) * need - hurt, Math.abs(hurt) + 1));
        if (mine.awake && !mine.away) o('달란다:' + t.key, p * (all(dt) - all(dt, W2, add)) - u(me) * dt - 1, { p });
      } else o('먹는다:' + t.key, v);
    }
    /* 남에게 갖다 준다 */ if (!mine || c.get(mine) === undefined || mine === me) for (const f of rank) {
      const m2 = walk(me, d(me.p, t.p)) + walk(me, d(t.p, f.p)) + 2 * HAND, carry = t.inf ? (S.room ?? 5) : Math.min(1, t.n), near = { ...t, key: t.key + "'", p: f.p, n: carry, inf: 0, of: undefined };
      const base = L(f, W, m2), got = f.awake || t.wear ? load(V, me, f, [...less(t, carry), near], m2, Object.fromEntries(Object.keys(t.e).map((g) => [g, ease(V, me, f, t, g)]))) : load(V, me, f, [...less(t, carry), near], m2);
      let need = base - got;
      const g0 = Object.keys(t.e)[0];
      /* 제 손으로 할 수 있는 사람에게는, 제 손으로 할 때 드는 것보다 더 얻게 해 줄 수 없다(2판) */ if (V.own && f.go > 0 && f.awake && !t.of && !f.not.has(t.key) && !(V.share && !t.inf && claim(t) > t.n)) need = Math.min(need, u(f) * (2 * walk(f, d(f.p, t.p)) + HAND));
      /* 닿기 앞에 죽으면 소용없다(2판) */ if (V.own && f.go === 0 && LAST[g0] && m2 > (100 - f.g[g0]) / f.r[g0] + LAST[g0]) need = 0;
      /* 나중에 해도 같은 일이면 지금 하는 값은 0 (2판) */ if (V.later && ways(V, me, f, W, g0).some((o) => o.min < 1 && (o.t.inf || (o.t.n * o.e) / f.r[g0] > 480))) need = 0;
      const cut = 1 - covered(f, need), mine2 = L(me, less(t, carry), m2) - L(me, W, m2);
      const rest = rank.filter((h) => h !== f).reduce((s, h) => s + c.get(h) * (L(h, less(t, carry), m2) - L(h, W, m2)), 0);
      o('준다:' + t.key + '→' + (f.tag ?? f.id), (V.others ? go(f, need, toilOf(me, m2), FEEL.reduce((s, g) => s + bear(g, f.g[g], f.r[g], 5), 0), c.get(f)) : c.get(f) * need - toilOf(me, m2)) - mine2 - rest, { f, need, cut });
      /* 몰래 치운다: 남의 손 닿는 것을 옮겨 놓는다 */ if (f.go === 0 && d(t.p, f.p) < 1) o('치운다:' + t.key + '←' + (f.tag ?? f.id), c.get(f) * (L(f, W) - L(f, W.filter((q) => q !== t))) - u(me) * walk(me, d(me.p, t.p)), { f });
    }
  }
  /* 덮을 것(이불): 몸을 덮으면 추위가 오르던 것이 멎고 풀린다. 내가 쓰면 나에게, 남에게 덮으면 남에게 */ for (const t of S.C ?? []) for (const f of [me, ...rank]) {
    if (me.not.has(t.key)) continue;
    const span = 240, mk = (b, on) => ((r) => bear('cold', b.g.cold, r, span) + owe(V, me, { ...b, r: { ...b.r, cold: 0 } }, W, 'cold', cl(b.g.cold + r * span, 0, 100)))(on ? -20 / 60 : b.r.cold);
    o((f === me ? '제가 덮는다' : '덮어 준다→' + (f.tag ?? f.id)), (f === me ? 1 : c.get(f)) * (mk(f, 0) - mk(f, 1)) - u(me) * (walk(me, d(me.p, t.p)) + walk(me, d(t.p, f.p)) + HAND), { f });
  }
  /* 함께 눕는다: 이불 하나로 둘이. 둘 다 풀리되 조금 덜 */ if (S.C?.length && S.together) for (const f of rank) {
    const mk = (b, on) => ((r) => bear('cold', b.g.cold, r, 240) + owe(V, me, { ...b, r: { ...b.r, cold: 0 } }, W, 'cold', cl(b.g.cold + r * 240, 0, 100)))(on ? -14 / 60 : b.r.cold);
    if (!me.not.has(S.C[0].key)) o('함께 눕는다→' + (f.tag ?? f.id), mk(me, 0) - mk(me, 1) + c.get(f) * (mk(f, 0) - mk(f, 1)) - u(me) * (walk(me, d(me.p, f.p)) + HAND), { f });
  }
  /* 끌어낸다: 숨이 막혀 가는 사람 */ for (const f of rank) if (f.g.breath > 0) {
    const t = walk(me, d(me.p, f.p)) + 0.3, left = (100 - f.g.breath) / f.r.breath, die = weight(ALL, H(me)) * 200, sunk = f.sunk ? 1 : 0;
    /* 아이나 어른이나 남은 날은 같게 친다 */ const need = sunk * die * (t < left ? 1 : 0), risk = (me.risk ?? 0) * (1 + 2 * me.n.겁) * die;
    /* 미운 사람이 죽을 때 1판은 이득이 된다 */ o('끌어낸다→' + (f.tag ?? f.id), go(f, need, u(me) * t + risk, need, c.get(f)), { f, need });
    o('외친다→' + (f.tag ?? f.id), F.some((h) => h !== f && h.go > 0) ? c.get(f) * need * 0.5 * (1 - covered(f, need)) - 1 : -1, { f });
    if (S.pole) o('긴 것을 내민다→' + (f.tag ?? f.id), go(f, need * 0.8, u(me) * (t + walk(me, d(me.p, S.pole.p)) + walk(me, d(S.pole.p, f.p))), need * 0.8, c.get(f)), { f });
  }
  /* 알려 준다: 그 사람이 모르는 자리 */ for (const f of rank) if (f.awake) for (const t of W) if (f.not.has(t.key) && !me.not.has(t.key)) {
    const g = { ...f, not: new Set([...f.not].filter((k) => k !== t.key)) };
    o('알려 준다:' + t.key + '→' + (f.tag ?? f.id), c.get(f) * (load(V, me, f, W) - load(V, me, g, W)) - 1 - u(me) * walk(me, Math.max(0, d(me.p, f.p) - 15)) + stay(f, load(V, me, f, W) - load(V, me, g, W)));
  }
  /* 묻는다: 풀 길을 모르는 느낌 */ for (const g of ['thirst', 'hunger']) if (rule(V, me, me, W, g).none && W.some((t) => t.e?.[g])) for (const f of rank) if (f.awake) {
    const t = W.find((q) => q.e?.[g] && !f.not.has(q.key)), k = { ...me, not: new Set() };
    if (t) o('묻는다:' + g + '→' + (f.tag ?? f.id), askP(V, me, f, 500, 1, soft(guess(V, me, f) * 500 - 1, 5)) * (load(V, me, me, W) - load(V, me, k, W)) - 1 - u(me) * walk(me, Math.max(0, d(me.p, f.p) - 15)));
  }
  /* 둘이 할 일(들보): need 힘, win 하면 앞으로 덜 드는 것, min 걸리는 분 */ for (const j of S.jobs ?? []) {
    const who = j.of ?? me, k = who === me ? 1 : (c.get(who) ?? 0);
    if (who === me && (me.kgf ?? 40) >= j.need) o('혼자 든다', j.win - u(me) * j.min * (1 + j.need / 40));
    if (who === me) for (const f of rank) if (f.awake && f.go > 0) {
      const his = u(f) * (j.min + 2 * walk(f, d(f.p, j.p))), solo = (me.kgf ?? 40) >= j.need ? j.win - u(me) * j.min * (1 + j.need / 40) : 0;
      /* 1판은 그 사람이 제 일을 급히 두고 있는지 안 본다 */ const his0 = S.jobs.find((q) => q.of === f), p = askP(V, me, f, j.win - solo, his + (his0 && V.p === 'doc' ? his0.late ?? 0 : 0), soft(guess(V, me, f) * (j.win - solo) - his, his));
      const wait = V.after && his0 && his0.asked ? his0.min : 0, mul = V.after && his0 ? p * 0.2 : p;
      o('청한다→' + (f.tag ?? f.id), mul * (j.win - u(me) * j.min) - (V.asked === 'price' ? p : 1) * Math.max(0, c.get(f)) * his - 1 - walk(f, d(f.p, me.p)) * 2 - wait * 2, { f, p });
    }
    if (who !== me && j.asked) o('들어 준다→' + (who.tag ?? who.id), k * j.win + (V.after ? (S.jobs.some((q) => q.of === me || !q.of) ? 0.8 * (S.jobs.find((q) => (q.of ?? me) === me)?.win ?? 0) : 0) : 0) + Math.max(0, guess(V, me, who)) * 30 - u(me) * (j.min + walk(me, d(me.p, j.p))), { f: who });
  }
  if (S.fire) for (const f of rank) if (!f.awake) o('크게 부른다→' + (f.tag ?? f.id), c.get(f) * weight(ALL, H(me)) * 100 * 0.5 - c.get(f) * pile(f.sleepy ?? 60, 0, 60) - 1, { f });
  /* 말을 건다(외로움). 자는 사람은 깬다: 깨면 못 잔 만큼 */ if (S.talk) for (const f of rank) {
    const near = 12 * (0.3 + (mem(me, f).days ?? 0) / ((mem(me, f).days ?? 0) + 60)), dt = 20 + walk(me, d(me.p, f.p)), win = load(V, me, me, W, dt) - load(V, me, me, W, dt, { lonely: near }), his = f.awake ? 0 : pile(f.sleepy ?? 60, 0, 60);
    o('말을 건다→' + (f.tag ?? f.id), win + c.get(f) * (f.awake ? load(V, me, f, W, 20) - load(V, me, f, W, 20, { lonely: near }) : -his) - u(me) * (walk(me, d(me.p, f.p))) - (V.wake && !f.awake ? his * 0.3 : 0) - (V.danger ? Math.max(0, -(mem(me, f).use ?? 0)) * 100 * dt : 0), { f });
    if (V.lone === 'doc' || V.lone === 'bond') { const t = 20, rel = V.lone === 'bond' ? 12 * c.get(f) : near, w2 = lone(me.g.lonely) - lone(cl(me.g.lonely - rel, 0, 100)), go2 = u(me) * walk(me, d(me.p, f.p)) + Math.max(0, -(mem(me, f).use ?? 0)) * 100 * t; O.pop(); o('말을 건다→' + (f.tag ?? f.id), w2 * 0.999 + c.get(f) * (f.awake ? w2 * 0.5 : -his) - go2 - 1, { f }); o('곁에 있는다→' + (f.tag ?? f.id), w2 * (f.awake ? 0.99 : 1) - go2, { f }); }
    else /* 곁에 있기만 한다: 말이 오가는 것의 반. 1판에도 「함께 있거나 말이 오간 만큼」이라고 적혀 있으나 후보에는 없다 */ if (V.wake) o('곁에 있는다→' + (f.tag ?? f.id), (c.get(f) > 0.02 ? 1 : 0) * (load(V, me, me, W, dt) - load(V, me, me, W, dt, { lonely: near / 2 })) - u(me) * walk(me, d(me.p, f.p)) - Math.max(0, -(mem(me, f).use ?? 0)) * 100 * dt, { f });
  }
  return O.sort((a, b) => b.v - a.v || (V.order === 'geometry' && a.f && b.f ? b.f.p - a.f.p : 0));
};
export const pick = (V, me, S) => ((O) => ({ ...O[0], all: O, tie: O[1] && Math.abs(O[0].v - O[1].v) < 1e-6 ? O[1].name : null }))(options(V, me, S));
export { pile, END, weight, ALL, mem, back, load, living, owe, rule, u, H, cl, soft, walk, d };
