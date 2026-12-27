// 사건은 이름이 아니라 「누구의 무엇이 얼마나 달라졌나」다. 기억에 남는 만큼도, 고맙고 미운 것도, 걱정과 다행도 여기서 나온다
// d: [누구(p사람, h집, 자리), 무엇(몸 · 재산 · 쓸모 · 마음), 얼마나(나빠지면 음수)]
import { head, weighs } from './said.js';
import { STUFF as X, HOMES, SPOTS, FORCE } from './land.js';
import * as M from './mind.js';
import { ways } from './matter.js';
import { liveAt, named } from './known.js';
const cl = (v, a, b) => (v < a ? a : v > b ? b : v),
  num = (r) => +String(r).slice(1),
  isP = (r) => typeof r === 'string' && r[0] === 'p' && r.length < 4,
  r1 = (v) => Math.round(v * 10) / 10;
export const worth = (x, n) => (X[x] ? r1(Math.min(80, n * (X[x].val ?? 0.2) * 4)) : 0);
// 세계가 아는 앞뒤 차이. 몸의 일은 몸이 스스로 적어 두었다(hurt.js hap)
export function deltas(W, e) {
  if (e.d) return e.d;
  const D = [],
    own = (r) => (HOMES[r] ? r : (SPOTS[r]?.own ?? null)),
    to = e.to,
    x = e.x;
  if (e.a === '옮김') {
    if (x?.[0] === 'p') D.push([x, '몸', e.to?.[0] === 'h' || e.to === 'bed' ? 26 : 6]);
    else {
      const v = worth(x, e.n ?? 1),
        a = own(e.from),
        b = isP(to) ? to : own(to);
      if (a && (!W.p[e.w] || a !== W.p[e.w].home)) D.push([a, '재산', -v]);
      else if (e.from && !a && !e.mine && !isP(e.from) && e.from[0] !== 'b' && W.store[e.from]) {
        const n = e.n ?? 1,
          left = W.has(e.from, x),
          k = n / (left + n),
          lose = r1(v * k * k);
        if (lose >= 1) D.push([e.from, '재산', -lose]);
      }
      if (to?.[0] === 'm') {
        const q = num(to),
          k = e.n ?? 1,
          h = W.eased?.(q, x, k) ?? 0;
        D.push(['p' + q, '몸', h]);
      } else if (b && b !== 'p' + e.w && b !== a) {
        D.push([b, '재산', v]);
        if (isP(b)) {
          const h = Math.round((W.eased?.(num(b), x, e.n ?? 1) ?? 0) * 0.6);
          if (h) D.push([b, '몸', h]);
        }
      }
    }
  } else if (e.a === '바꿈') {
    const h = W.p[e.w]?.home;
    if (e.ok === false) D.push([h, '재산', -6]);
    else if (e.out && X[e.out]) D.push([h, '재산', worth(e.out, e.n ?? 1) * 0.5]);
    if (e.first) D.push(['p' + e.w, '마음', 10]);
  } else if (e.a === '지음') D.push([e.to, '쓸모', { 섬: 30, 고침: 10, 무너짐: -34, 샘: -8, 삭음: -12, 막음: 6, 틔움: 12 }[e.s] ?? 0]);
  else if (e.a === '물길')
    D.push([
      e.to,
      '쓸모',
      { 듦: -26, 젖음: -12, 넘침: -10, 비켜감: 14, 돌림: 18, '비켜 줌': 18, 보냄: -30, 쏟음: -8, '더 팜': 6, '터 돋움': 14, 막음: -12, 꺼짐: -8 }[
        e.s
      ] ?? 0,
    ]);
  else if (e.a === '떨어짐') {
    if (e.how === '깨짐') D.push([own(e.to) ?? e.to, '재산', -Math.max(6, worth(x, e.n ?? 1) * 1.5)]);
    else if (e.how === '무게') D.push([e.to, '쓸모', -14]);
    else if (e.how === '바람') D.push([own(e.to) ?? e.to, '재산', -3]);
  } else if (e.a === '닿음') {
    if (e.how === 1) D.push([to, '마음', 12]);
    else if (e.how >= 3) D.push([to, '몸', -22]);
  } else if (e.a === '말') {
    const v = weighs(e.c, e.w, to);
    if (v && typeof to === 'number') D.push(['p' + to, '마음', v]);
  } else if (e.a === '날') D.push(['*', '쓸모', e.s === '비' ? 12 : 3]);
  else if (e.a === '문') D.push(['p' + e.w, '몸', e.s === '들어감' ? -20 : 12]);
  return D;
}
// 그 사람이나 그 집의 일이 나에게 얼마나 내 일인가
export function stake(me, who) {
  if (who === '*') return 0.5;
  if (HOMES[who]) return who === me.home ? 1 : dwellers(me, who);
  if (isP(who) || /^p\d+$/.test(who ?? '')) {
    const q = num(who);
    if (q === me.id) return 1;
    if (M.kin(me.id, q)) return 0.85;
    const r = M.rel(me, q);
    return cl(0.12 + r.like / 160 + 0.3 * me.t.인정, -0.25, 0.8);
  }
  if (/^r/.test(who ?? '')) return who.slice(1) === me.home.slice(1) ? 1 : 0.15;
  const S = me.mem.place[who];
  return S?.own ? (S.own === me.home ? 1 : 0.15) : 0.35; /* 함께 쓰는 데 */
}
const dwellers = (me, h) => {
  let b = 0.12;
  for (const q in me.mem.rel) if (liveAt(me, +q) === h) b = Math.max(b, 0.1 + 0.5 * cl(me.mem.rel[q].like / 100, 0, 1) + 0.15 * me.t.인정);
  return b;
};
// 나에게는 얼마나 좋고 나쁜 일인가
export const feel = (me, e) => {
  let v = 0;
  for (const [who, , n] of e.d ?? []) v += n * stake(me, who);
  return v;
};
// 몸이 늘 하는 것들. 이것만으로는 이야깃거리가 아니다
const COMMON = new Set(['이동', '옮김', '손쓰기', '쉼', '바꿈', '닿음', '말', '깸', '날', '묵음']);
// 얼마나 기억에 남나: 달라진 크기와, 내 일인 정도와, 드문 정도. 늘 있는 일은 곧 잊는다
export const mark = (me, e) => {
  let v = 0;
  for (const [who, k, n] of e.d ?? []) v += Math.abs(n) * Math.max(0.3, Math.abs(stake(me, who))) * (k === '몸' ? 1.5 : 1);
  if (!v && COMMON.has(e.a)) return 0;
  const key = e.a + '|' + (e.s ?? (e.a === '말' ? head(e.c) : null) ?? e.how ?? '') + (e.x && X[e.x] ? '|' + e.x : ''),
    n = me.mem.used2?.[key] ?? 0;
  if (!COMMON.has(e.a)) v += 9 / (1 + n * 0.7);
  /* 처음 보는 일은 처음이라서 남는다 */ if (e.w === me.id) v *= 0.6;
  v *= 1 + 0.8 / (1 + n * 0.5);
  return Math.min(100, (100 * v) / (v + 26));
};
export const usual = (me, e) => {
  const key = e.a + '|' + (e.s ?? (e.a === '말' ? head(e.c) : null) ?? e.how ?? '') + (e.x && X[e.x] ? '|' + e.x : ''),
    U = (me.mem.used2 ??= {});
  U[key] = Math.min(40, (U[key] ?? 0) + 1);
  const K = Object.keys(U);
  if (K.length > 60) delete U[K[0]];
};
// 누가 한 일인가. 스스로 당한 일은 누구 탓도 아니다
export const doer = (e) =>
  e.by && typeof e.by === 'number' ? e.by : e.of && !e.bury ? e.w : (e.d ?? []).some(([who]) => who === 'p' + e.w) && e.a === '몸' ? 0 : e.w;
// 그 일을 한 사람을 다시 본다: 나와 내 사람에게 좋았으면 고맙고, 나빴으면 서운하다. 일부러가 아니라고 여기면 덜하다
export function sway(me, e, t, trust = 1) {
  const w = doer(e);
  if (!w || w === me.id || e.let) return;
  const r = M.rel(me, w);
  let v = 0;
  for (const [who, , n] of e.d ?? []) {
    if (who === 'p' + w || who === '*') continue;
    v += n * stake(me, who);
  }
  if (!v) return;
  const meant = e.a === '떨어짐' || e.a === '물길' ? 0.35 : e.a === '번짐' ? 0.8 : e.took ? 1.6 : 1;
  v *= meant * trust;
  r.like = cl(r.like + (v > 0 ? v * 0.32 : v * 0.55), -100, 100);
  if (v < 0) r.sore = cl(r.sore - v * 1.5, 0, 100);
  else r.sore = cl(r.sore - v * 0.8, 0, 100);
  if (v > 6) (me.mem.thank ??= {})[w] = { t, v, e: M.shape(e) };
}
// 본 것이든 들은 것이든 남의 몸에 일어난 일은 그 사람의 형편을 고쳐 준다. 들은 것은 믿는 만큼만
export function learnOf(me, e, t, trust = 1, at = null) {
  for (const [who, k, n] of e.d ?? []) {
    if (k !== '몸' || !/^p\d+$/.test(who)) continue;
    const q = num(who);
    if (q === me.id || (e.bn && !named(me, q)) || trust < 0.3) continue;
    const s = (me.mem.seen[q] ??= { t: -1e9 });
    if ((e.t ?? t) < (s.t ?? -1e9) - 2 && s.t !== t) continue;
    if (n <= -9) {
      s.t = Math.max(s.t ?? -1e9, e.t ?? t);
      s.bad = Math.min(100, Math.max(s.bad ?? 0, -n));
      s.sick = s.sick || -n >= 12;
      if (e.stuck) s.stuck = 1;
      else if (-n >= 40 || e.down) s.down = true;
      s.hurt = t;
      s.visited = -1e9;
      if (at !== undefined) s.at = at ?? s.at ?? liveAt(me, q);
    } else if (n >= 14 && k === '몸' && e.a === '몸') {
      s.bad = 0;
      s.sick = false;
      s.down = false;
      s.t = Math.max(s.t ?? -1e9, e.t ?? t);
    }
  }
}
// 남의 것을 가져가는 것을 보고 스스로 판별한다: 누구의 것이라고 믿나, 허락한 기억이 있나, 주인이 곁에 있나. 가져가는 사람의 속은 모른다
export function judge(me, e, near) {
  if (e.a === '옮김' && HOMES[e.to] && e.w && e.w !== me.id && liveAt(me, e.w) !== e.to && !e.give) {
    const k = e.to + e.x,
      B = (me.mem.put2 ??= {}),
      o = B[k];
    B[k] = { w: e.w, n: (o?.w === e.w ? o.n : 0) + (e.n ?? 1), t: e.t };
  }
  if (e.a !== '옮김' || !e.from || e.from[0] === 'p' || e.x?.[0] === 'p' || !e.w || e.w === me.id) return e;
  const o = { ...e };
  delete o.sly;
  const own = HOMES[e.from] ? e.from : (me.mem.place[e.from]?.own ?? null);
  if (!own || liveAt(me, e.w) === own || M.dwellOf(me, own).includes(e.w)) return o;
  if (X[e.x]?.trash || (me.mem.put2?.[own + e.x]?.w === e.w && me.mem.put2[own + e.x].n >= (e.n ?? 1))) return o;
  const L = me.mem.let?.[e.w];
  if (own === me.home) {
    if (L && e.t - L.t < 2880 && (!L.x || L.x === e.x)) {
      o.let = 1;
      return o;
    }
    o.sly = true;
  } else if (!near.some((q) => M.dwellOf(me, own).includes(q)) && M.rel(me, e.w).like < 45) o.sly = true;
  if (o.sly) {
    o.own = own;
    o.took = 1;
  }
  return o;
}
// 하루에 그만큼은 식구가 쓴다. 그보다 많이 비었으면 누가 가져간 것이다
// 써도 줄지 않는 것: 힘을 쓰는 연장, 무엇을 담는 것. 이것이 줄었으면 누가 가져간 것이다
const lasts = (x) => X[x].holds > 0 || Object.values(FORCE).some((q) => q.tool === x);
export const unaccounted = (me, x, was, n, t, last) => {
  const day = Math.max(0, t - last) / 1440,
    folk = M.crew2(me),
    use =
      (lasts(x) ? 0 : X[x].h || X[x].d || X[x].fuel || !X[x].keep ? 9 : 1) * folk * day +
      (folk > 1 ? Math.max(1, ...ways().map((w) => w.need?.[x] ?? 0)) : 0);
  return was - n - use;
};
