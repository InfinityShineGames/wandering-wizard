// 떠올림(docs/BIG.md 의 ㄱ). 지금 지각한 것이 겪은 것 가운데 무엇과 얼마나 닮았고, 그것은 몸에 무엇을 하더라. 겪어 고친 것(m.know)이 물려받은 것(lore)을 덮는다
// 무엇이 어디 있는지, 앞으로 어떻게 될지, 얼마나 드는지는 여기에 없다
import { once } from './once.js';
import { darkAt } from '../0-kernel/day.js';
import { gap } from './memory.js';
import { AWAY, TOUCHES, farOf } from './lore.js';
export { AWAY };
export const DAY = 1440;
export const /* 한 일과 곁에 있던 것은 마음에 남아 이만큼(시간)에 걸쳐 흐려진다. 남은 만큼 나중에 달라진 것의 덕을 나눠 받는다. 잠정 */ LATE = 3;
export const /* 한 번에 삼키는 가장 많은 만큼(흐르는 것 kg, 온전한 것 개). 잠정 */ GULP = 1.2;
export const BITES = 3;
export const make = (C, M, X) => {
  const A = C.lore;
  const lidded = (m, p) => X.T.lid(m, p, once(m, 'blocks', () => M.blocks(m)));
  const MINE = new WeakMap();
  const UNDER = new WeakMap();
  const MIX = new WeakMap();
  // 셈은 몸 하나를 읽는다. 나도 몸이고, 남의 몸은 내가 믿는 대로다(as). m.whose 는 그 몸을 떠올린 사람이다
  const root = (m) => m.whose ?? m;
  const flows = (s) => !!C.kinds[s.like].flows;
  const kin = (q) => A.kin({ like: q.like, n: q.n, look: q }).i;
  /* 닮은 것을 겪어 본 그것으로 칠 만큼 */
  const akin = (m, i) => A.trust(i, m.nature.응용력);
  /* 이 앎으로 센 것들. 앎이 바뀌면 다 버린다 */
  const shelf = (m) => {
    const r = root(m),
      c = MINE.get(r);
    if (c && c.v === m.kv) return c;
    const o = { v: m.kv, L: new Map(), K: new Map(), near: null, brink: new Map(), heal: new Map(), rise: new Map(), by: new Map(), at: new Map(), gap: new Map(), reach: new Map(), daily: new Map(), near2: new Map(), lies: new Map(), slow: new Map(), rungs: new Map(), rows: new WeakMap(), keys: null };
    MINE.set(r, o);
    return o;
  };
  const dark = (m) => darkAt((m.t % 86400) / 3600) > 0.7;
  /* 하늘은 이름이 아니라 지각한 양이다. 겪은 하늘들과 닮은 몫 [[몇째, 0 ~ 1], …]. p 가 덮인 데면 떨어지는 것이 안 닿는 하늘로 */
  const sky = (m, p) => ((L) => (p && lidded(m, p) ? under(m, L) : L))(once(m, 'sky', () => A.skyOf(m.sky)));
  const under = (m, L) => {
    if (!UNDER.has(L)) UNDER.set(L, blend(L.map(([i, w]) => [A.skies[i].rain ? A.skyOf({ ...A.skies[i], rain: 0, wets: 0 }) : [[i, 1]], w])));
    return UNDER.get(L);
  };
  /* 몫들을 몫대로 섞은 것 */
  const blend = (Q) => {
    const o = new Map();
    for (const [L, x] of Q) for (const [i, w] of L) o.set(i, (o.get(i) ?? 0) + w * x);
    return [...o].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  };
  /* 지금 하늘 뒤에 n 시간이 지나면 어떤 하늘이더라. 겪은 날들에서 그 시각의 그런 하늘 뒤에 이어지던 것이다. lid 덮인 데면 떨어지는 것이 안 닿는 하늘로 */
  const onward = (m, n, lid) => once(m, 'sky ' + n + (lid ? ' lid' : ''), () => ((L) => (lid ? under(m, L) : L))(A.after(sky(m), (m.t % 86400) / 3600, n)));
  const HOURS = Array.from({ length: 24 }, (_, h) => h);
  /* 어두운 동안과 밝은 동안의 여느 하늘 */
  const DARK = blend(((L) => L.map((h) => [A.hour(h), 1 / L.length]))(HOURS.filter((h) => darkAt(h) > 0.7)));
  const LIGHT = blend(((L) => L.map((h) => [A.hour(h), 1 / L.length]))(HOURS.filter((h) => !(darkAt(h) > 0.7))));
  /* 그 하늘에 누우면 잠들어 깰 때까지의 분 */
  const sleeps = (L) => L.reduce((s, [i, w]) => s + w * A.sleeps(i), 0);
  /* 그 자세로 있으면 하루 가운데 가장 나은 때에 분마다 풀리는 만큼 */
  const best = (m, pose, g) => kept(m, pose + g, () => Math.max(...HOURS.map((h) => -(bare(m, pose, A.hour(h))[g] ?? 0) / 60)), 'heal');
  /* 겪어 고친 것이 물려받은 것을 덮는다. m.know { 무엇: { 느낌: 하나마다 달라지는 만큼 } }. 고칠 때마다 m.kv 가 오른다 */
  const mine = (m, key, from, f = (e) => e, slot = key) => {
    const L = shelf(m).L;
    if (!L.has(slot)) L.set(slot, m.know[key] ? f({ ...(from() ?? {}), ...m.know[key] }) : from());
    return L.get(slot);
  };
  /* 앎이 그대로인 동안은 한 번만 센다. 칸마다 따로 둔다 */
  const kept = (m, key, f, on = 'K') => {
    const K = shelf(m)[on];
    let r = K.get(key);
    if (r === undefined) K.set(key, (r = f() ?? null));
    return r;
  };
  /* 두 가지로 찾는 것. 글로 잇지 않는다 */
  const kept2 = (m, a, b, f, on) => {
    const K = shelf(m)[on];
    let L = K.get(a);
    if (!L) K.set(a, (L = new Map()));
    let r = L.get(b);
    if (r === undefined) L.set(b, (r = f() ?? null));
    return r;
  };
  /* 앎 하나를 수열로. 같은 것은 한 번만 */
  const rowOf = (m, o) => ((W) => W.get(o) ?? W.set(o, row(m, o)).get(o))(shelf(m).rows);
  /* 겪어 본 것이 아니면: 닮은 만큼은 가장 닮은 겪은 것이고(그것에 대해 지금 믿는 것), 거기에 그 모습이라 다르더라고 겪은 만큼(m.know[key], 없으면 0)을 더한다. 덕을 나눌 때(shares)와 같은 몫이다 */
  const like = (m, i, f, key) => {
    const b = A.base(i);
    if (b === i) return null;
    const e = f(b),
      o = m.know[key],
      k = akin(m, i);
    return { e: e || o ? Object.fromEntries([...new Set([...Object.keys(e ?? {}), ...Object.keys(o ?? {})])].flatMap((g) => (g === 'sec' ? (e?.sec === undefined ? [] : [[g, e.sec]]) : [[g, (e?.[g] ?? 0) * k + (o?.[g] ?? 0)]]))) : null };
  };
  /* 그것에 대해 믿는 것: 겪어 본 것이면 겪어 고친 것이 물려받은 것(lived)을 덮고, 아니면 닮은 것(f)에서 온다 */
  const held = (m, i, key, f, lived, fin = (e) => e) => {
    /* 덕을 돌리는 열쇠(key)는 많고 적음을 안 가르지만 물려받은 것과 닮은 만큼은 가른다. 한 칸에 두면 먼저 물은 것의 값이 남아, 저장해 이은 세계와 갈라진다 */ const slot = A.same(i) === i ? key : key + ' @' + i;
    if (A.base(i) === i) return mine(m, key, lived, fin, slot);
    const L = shelf(m).L;
    if (!L.has(slot)) L.set(slot, fin(like(m, i, f, key).e));
    return L.get(slot);
  };
  const KINDS = 'nucoeb';
  /* 덕을 돌릴 열쇠 하나를 한 만큼은 무엇을 얼마나 한 것인가 [[열쇠, 몫], …]. 겪어 본 것이 아닌 것을 한 만큼은, 닮은 만큼은 가장 닮은 겪은 것을 한 것이기도 하다. 내다본 대로 되면 겪은 것의 앎이 굳고, 다르게 되면 덜 겪어 본 그 모습이 탓을 진다 */
  const shares = (m, key) => {
    const late = key.startsWith('l ') ? 'l ' : '',
      [k, a, ...d] = key.slice(late.length).split(' ');
    if (!KINDS.includes(k) || A.base(+a) === +a) return [[key, 1]];
    const w = akin(m, +a);
    return [[late + [k, A.same(A.base(+a)), ...d].join(' '), w], [key, 1]];
  };
  /* 아무것도 없이 그 자세로 있으면 한 시간에. L 하늘의 몫 */
  const mix = (L) => MIX.get(L) ?? MIX.set(L, L.map(([i, w]) => i + ':' + Math.round(w * 1000)).join()).get(L);
  const bare = (m, pose, L) => {
    return kept2(m, pose, mix(L), () => {
      const o = {};
      for (const [i, w] of L) for (const [g, v] of Object.entries(later(m, 'p ' + pose + ' ' + i, naked(m, pose, i)))) o[g] = (o[g] ?? 0) + v * w;
      return o;
    }, 'lies');
  };
  /* 그 하늘 하나에서 */
  const naked = (m, pose, i) => mine(m, 'p ' + pose + ' ' + i, () => A.bare(pose, i)) ?? {};
  /* 젖은 몸으로 그 자세로 있으면 마른 몸보다 한 시간에 */
  const soggy = (m, pose) => kept2(m, 'q', pose, () => later(m, 'q ' + pose, belief(m, 'q ' + pose) ?? {}), 'lies');
  /* 깔고 · 덮고 누우면 한 시간에 */
  const laidOn = (m, i, how) => kept2(m, how, i, () => held(m, i, how[0] + ' ' + A.same(i), (b) => laidOn(m, b, how), () => A.laid(i, how)), 'lies');
  /* 그 속에 그 자세로 d(m) 들어가 있는 것은 겪은 깊이 가운데 무엇을 얼마나 하는 것인가 [[열쇠, 몫], …]. 겪은 두 깊이의 사이는 둘로 나누고, 가장 얕은 것보다 얕으면 그만큼 덜 한 것이다. 내다볼 때도 덕을 돌릴 때도 이 몫이다 */
  const steeped = (i, pose, d) => {
    const D = A.deeps(i, pose),
      k = D.findIndex((q) => q >= d),
      key = (q) => 'u ' + A.same(i) + ' ' + pose + ' ' + q;
    if (!D.length) return [];
    if (k < 0) return [[key(D.at(-1)), 1]];
    const lo = k > 0 ? D[k - 1] : 0,
      w = (d - lo) / (D[k] - lo);
    return [...(k > 0 && w < 1 ? [[key(lo), 1 - w]] : []), [key(D[k]), w]];
  };
  const soaked = (m, i, pose, q) => kept2(m, 'u ' + pose + ' ' + q, i, () => held(m, i, 'u ' + A.same(i) + ' ' + pose + ' ' + q, (b) => soaked(m, b, pose, q), () => A.sunk(i, pose, q)), 'lies');
  /* 입거나 지고 있으면 맨몸보다 한 시간에. 입어 본 적 없으면 몸에 닿았을 때의 것이다 */
  const clad = (m, i) => held(m, i, 'c ' + A.same(i), (b) => clad(m, b), () => A.clad(i) ?? beside(m, i, 0));
  /* 처음 기억을 겪던 몸은 이것들을 입고 있었다. 하늘 아래 그 자세의 줄에는 입은 것이 벌써 들어 있다. 그래서 안 입고 있으면 그만큼을 던다 */
  const usual = A.wear.map((like) => A.same(A.kin({ like }).i));
  /* 그것에서 d 만큼 떨어져 있으면 한 시간에. 겪어 고친 것은 거리의 칸마다 */
  const beside = (m, i, d) => (d >= 2 * (A.gaps(i).at(-1) ?? AWAY.at(-1)) ? null : kept2(m, i, Math.round(d * 1e4), () => {
    const key = 'n ' + A.same(i) + ' ' + band(i, d),
      l = like(m, i, (b) => beside(m, b, d), key);
    if (l) return l.e;
    const e = A.beside(i, d),
      k = m.know[key];
    return k ? { ...e, ...k } : e;
  }, 'near2'));
  /* 느낌과 몸의 것마다의 자리. 앞은 이 몸이 느끼는 것, 그다음이 앓음 · 다침 */
  const keys = (m) => shelf(m).keys ?? (shelf(m).keys = ((K) => ({ K, at: new Map(K.map((g, j) => [g, j])) }))([...new Set([...Object.keys(m.self.g), 'sick', 'hurt', ...A.whats, ...Object.values(m.know).flatMap(Object.keys)])]));
  const row = (m, o) => {
    const { K } = keys(m),
      r = new Float64Array(K.length);
    for (let j = 0; j < K.length; j++) r[j] = o?.[K[j]] ?? 0;
    return r;
  };
  /* 그것에서 d 만큼 떨어져 있으면 한 시간에 달라지는 것(beside)에 나중에 올 것까지 더한 것(later)을 셀 채비. 거리의 사이와 칸이 같으면 같다 */
  const nearby = (m, i, r, d, k, g) => {
    const b = A.base(i),
      { L, touch, far } = r,
      lo = k > 0 ? L[k - 1] : L[k],
      hi = k < L.length ? L[k] : { gap: far, e: {} },
      own = m.know['n ' + A.same(i) + ' ' + g],
      old = k === -3 ? undefined : b === i ? own : m.know['n ' + A.same(b) + ' ' + g],
      late = after(m, 'n ' + A.same(i) + ' ' + g),
      two = k >= 0;
    return { a: row(m, two ? lo.e : k === -1 ? touch : null), b: row(m, two ? hi.e : null), from: two ? lo.gap : 0, wide: two ? hi.gap - lo.gap : 0, lone: !two, old: old ? keys(m).K.map((n) => old[n]) : null, like: b === i || k === -3 ? null : { k: akin(m, i), o: row(m, own) }, late: late ? row(m, late).map((v) => v * LATE) : null };
  };
  /* 그만큼을 n 곱해 E 에 보탠다 */
  const pull = (m, i, d, E, n) => {
    const r = kept(m, i, () => ({ ...A.rungs(i), end: 2 * (A.gaps(i).at(-1) ?? AWAY.at(-1)), G: A.gaps(i).length ? A.gaps(i) : AWAY, at: [] }), 'rungs'),
      L = r.L;
    /* 몇째 사이인가. -3 너무 멀다 · -2 잰 적이 없다 · -1 닿았다 */ let k = 0,
      g = -1;
    if (d >= r.end) k = -3;
    else if (r.touch && d < TOUCHES) k = -1;
    else if (!L.length || d >= r.far) k = -2;
    else while (k < L.length && !(L[k].gap >= d)) k++;
    /* 거리의 칸(band) */ if (d >= TOUCHES) {
      g = 0;
      for (let j = 1; j < r.G.length; j++) if (Math.abs(r.G[j] - d) < Math.abs(r.G[g] - d)) g = j;
    }
    const at = (k + 3) * 64 + g + 1,
      { a, b, from, wide, lone, old, like, late } = (r.at[at] ??= nearby(m, i, r, d, k, g < 0 ? 0 : r.G[g])),
      w = lone ? 0 : wide > 0 ? (d - from) / wide : 1;
    for (let j = 0; j < E.length; j++) {
      let v = old !== null && old[j] !== undefined ? old[j] : a[j] * (1 - w) + b[j] * w;
      if (like !== null) v = v * like.k + like.o[j];
      if (late !== null) v += late[j];
      E[j] += n * v;
    }
    return late;
  };
  /* 빠르기의 칸: 맞아 본 빠르기들 가운데 가까운 것. 맞아 본 적 없는 것이면 딴것에 맞아 본 빠르기들 */
  const fast = (i, v) => A.paces(i).reduce((a, g) => (a === null || Math.abs(g - v) < Math.abs(a - v) ? g : a), null) ?? Math.round(v);
  /* 그것이 v 로 와서 부딪히면 한 번에. 겪어 고친 것은 빠르기의 칸마다 */
  const struck = (m, i, v) => {
    const key = 'b ' + A.same(i) + ' ' + fast(i, v),
      l = like(m, i, (b) => struck(m, b, v), key);
    if (l) return l.e;
    const e = A.struck(i, v),
      k = m.know[key];
    return k ? { ...e, ...k } : e;
  };
  /* 거리의 칸: 몸에 닿은 것(0)과 겪어 본 거리들. 겪어 본 데가 없으면 손 닿는 데부터 두 배씩 */
  const band = (i, d) => (d < TOUCHES ? 0 : (A.gaps(i).length ? A.gaps(i) : AWAY).reduce((a, g) => (Math.abs(g - d) < Math.abs(a - d) ? g : a)));
  /* 곁에 있을 만한 거리들: 겪은 줄에 있거나, 살면서 그렇더라고 안 것 */
  const gaps = (m, i) => {
    const c = shelf(m);
    if (!c.near) {
      c.near = new Map();
      for (const k in m.know) {
        /* 나중에 오는 것(l n …)도 그것에 대한 앎이다 */ const [t, a, g] = (k.startsWith('l ') ? k.slice(2) : k).split(' '),
          L = c.near.get(+a) ?? [];
        if (t !== 'n' || A.gaps(+a).includes(+g) || L.includes(+g)) continue;
        c.near.set(+a, [...L, +g]);
      }
    }
    const more = c.near.get(A.same(i)) ?? [],
      t = !more.includes(0) && Object.keys(A.touch(i) ?? {}).length ? [0] : [];
    return more.length || t.length ? kept(m, i, () => [...t, ...A.gaps(i), ...more].sort((a, b) => a - b), 'gap') : A.gaps(i);
  };
  /* 어디까지 미치나(m). 곁에 있어도 달라질 것이 없는 것이면 -1 */
  const reach = (m, i) => ((L) => (L.length ? farOf(L.at(-1)) : -1))(gaps(m, i));
  /* 한 번에 이만큼도 안 달라지면 아무 보람도 탈도 없는 것이다 */
  const plain = (e) => e && Object.fromEntries(Object.entries(e).filter(([n, v]) => n === 'sec' || v >= 1 || v <= -1));
  /* 삼키고 나서 끝에 남는 것, 하나마다. 처음 기억에서는 바로 온 것에 그 뒤에 마저 온 것까지 더한 것이다 */
  const bite = (m, i) => held(m, i, 'e ' + A.same(i), (b) => bite(m, b), () => both(A.eats(i), A.late?.(i)), plain);
  const both = (e, z) => (e || z ? plain(Object.fromEntries([...new Set([...Object.keys(e ?? {}), ...Object.keys(z ?? {})])].map((g) => [g, (e?.[g] ?? 0) + (z?.[g] ?? 0)]))) : null);
  /* 그것이 나중에 한 시간마다 하는 것(막 하고 난 때). 한 번에 하는 일(삼키기 · 제 몸으로 하는 것)에서는 잠깐 왔다가 도로 풀리는 것이다. 삼킨 것은 처음 기억에 있고, 나머지는 겪어야 안다. key 는 덕을 돌리는 열쇠다 */
  const after = (m, key) => {
    const [k, a, d] = key.split(' ');
    return KINDS.includes(k) ? held(m, +a, 'l ' + key, (b) => after(m, [k, A.same(b), ...(d === undefined ? [] : [d])].join(' ')), () => (k === 'e' && A.late?.(+a) ? Object.fromEntries(Object.entries(A.late(+a)).map(([g, v]) => [g, v / LATE])) : null)) : mine(m, 'l ' + key, () => null);
  };
  /* 그때 달라지는 것에 나중에 올 것까지 더하면 */
  const later = (m, key, e) => {
    const l = after(m, key);
    if (!l) return e;
    const o = { ...e };
    for (const g in l) o[g] = (o[g] ?? 0) + l[g] * LATE;
    return o;
  };
  /* 그 하늘에 그 자세로 있으면 한 시간마다 나중에 올 만큼. later 가 더한 것 가운데 나중의 몫이다 */
  const bareLate = (m, pose, L) => kept2(m, 'late ' + pose, mix(L), () => L.reduce((o, [i, w]) => {
    const l = after(m, 'p ' + pose + ' ' + i);
    for (const g in l ?? {}) o[g] = (o[g] ?? 0) + l[g] * LATE * w;
    return o;
  }, {}), 'lies');
  /* 삼켜 볼 까닭이 되는 것: 끝에 남는 것 */
  const eats = (m, i) => kept2(m, 'eats', i, () => ((e) => (Object.keys(e).some((g) => g !== 'sec') ? e : null))(plain(bite(m, i) ?? {})), 'lies');
  /* 막 삼켰을 때는 거기에 잠깐 왔다 가는 것이 더 있다 */
  const fresh = (m, i) => ((e, l) => Object.fromEntries([...new Set([...Object.keys(e), ...Object.keys(l)])].map((g) => [g, (e[g] ?? 0) - (g === 'sec' ? 0 : (l[g] ?? 0) * LATE)])))(bite(m, i) ?? {}, after(m, 'e ' + A.same(i)) ?? {});
  /* 제 몸으로 하는 것 */
  const self = (m) => A.self().map((o) => ({ do: o.do, e: mine(m, 's ' + o.do, () => o.e, plain) }));
  /* 아무것도 안 하면 분마다 달라지는 만큼. 하루를 고르게 */
  const mean = (m, g) => kept(m, g, () => HOURS.reduce((s, h) => s + (bare(m, 'stand', A.hour(h))[g] ?? 0), 0) / 1440, 'rise');
  const rise = (m, g) => Math.max(0, mean(m, g));
  // 거기 그렇게 있으면 느낌마다 분마다 얼마나 달라지나: 맨몸의 것에, 깐 것 · 덮은 것 · 곁의 것이 저마다 보태거나 던다
  // 그 바닥을 덮은 물. 없으면 null. 거기 앉거나 누우면 물에 몸을 대는 것이다
  const pool = (m, p) => (C.shore.length && C.land.deep(m, p[0], p[2]) > 0.02 ? A.kin({ like: C.shore.reduce((a, o) => (gap(o.p, p) < gap(a.p, p) ? o : a)).like, n: 1 }).i : null);
  // 삼켜야 풀리는 느낌인가: 그런 줄을 하나라도 아나
  const byMouth = (m, g) => self(m).some((o) => o.e[g] < 0) || [...A.all()].some((j) => eats(m, j)?.[g] < 0);
  /* 느낌마다 [줄 수, 합, 제곱의 합] 에서 퍼진 만큼(넓이) */
  const spread = ([n, s, q]) => Math.max(0, q / n - (s / n) * (s / n));
  // 그런 몸짓과 놓임(깔고 u · 덮고 o · 삼키고 e · 곁에 n …)을 한 번 하는 것이 느낌 g 를 얼마나 다르게 하던가: 겪은 줄들 사이에서 퍼진 만큼(넓이). 무엇이었는지로는 안 나눈다
  // 겪은 줄이 적은 만큼은 무엇을 했든 그 느낌이 달라지던 폭에서 빌린다. 겪은 것이 바뀌면(m.kv) 다시 센다
  const breadth = (m, key, g) => {
    const T = kept(m, 'breadth', () => {
        const T = { all: {} },
          keys = new Set(Object.keys(m.know));
        for (const r of A.rows()) {
          const [k, a, ...d] = r.split(' ');
          if (k === 'h' || k === 'd') continue;
          const key = [k, KINDS.includes(k) ? A.same(+a) : a, ...d].join(' ');
          keys.add(key);
          if (after(m, key)) keys.add('l ' + key);
        }
        for (const key of keys) {
          const late = key.startsWith('l '),
            k = key[late ? 2 : 0],
            one = m.seen[key]?.one ?? (late ? LATE : 1) * (k === 'w' ? 1 : A.span(k)),
            e = {};
          for (const [j, w] of shares(m, key)) for (const [g, v] of Object.entries(belief(m, j) ?? {})) if (g !== 'sec') e[g] = (e[g] ?? 0) + v * w * one;
          for (const t of [(T[late ? 'l' + k : k] ??= { n: 0 }), T.all]) {
            t.n = (t.n ?? 0) + 1;
            /* 느낌은 0에서 100까지라 한 번에 그보다 더 달라지는 것은 못 느낀다 */ for (const g in e) ((q, v) => ((q[0] += v), (q[1] += v * v)))((t[g] ??= [0, 0]), Math.max(-100, Math.min(100, e[g])));
          }
        }
        return T;
      }),
      of = (t) => (t?.[g] ? spread([t.n, ...t[g]]) : 0),
      t = T[key.startsWith('l ') ? 'l' + key[2] : key[0]],
      n = t?.n ?? 0;
    return (n * of(t) + of(T.all)) / (1 + n);
  };
  const roomOf = (like, k, i) => ((o) => (o ? Math.min(o.kept, C.kinds[like].holds ?? Infinity) * Math.min(1, o.later) : 0))(A.keeps(k, i));
  // 그것에 대해 지금 믿는 것
  const belief = (m, key) => {
    const [k, a, b, q] = key.split(' ');
    /* 겪어 본 것이 아닌 모습의 열쇠에는 그 모습이라 다른 만큼만 있다. 닮은 몫은 겪은 것의 열쇠가 진다(shares) */ if (shares(m, key).length > 1) return m.know[key] ?? null;
    return k === 'l' ? after(m, key.slice(2)) : k === 'p' ? naked(m, a, +b) : k === 'n' ? beside(m, +a, +b) : k === 'b' ? struck(m, +a, +b) : k === 'c' ? clad(m, +a) : k === 'u' ? (q === undefined ? laidOn(m, +a, 'under') : soaked(m, +a, b, +q)) : k === 'o' ? laidOn(m, +a, 'over') : k === 'e' ? bite(m, +a) : k === 'x' ? mine(m, key, () => A.brink(a)) : k === 'q' ? mine(m, key, () => A.damp(a)?.e) : k === 's' ? mine(m, key, () => A.self().find((o) => o.do === a)?.e, plain) : m.know[k];
  };
  return { lidded, flows, kin, akin, sky, under, onward, DARK, LIGHT, sleeps, best, mine, kept, kept2, keys, row, rowOf, pull, bare, soggy, laidOn, steeped, beside, clad, usual, band, gaps, reach, after, later, eats, self, mean, rise, pool, byMouth, roomOf, belief, breadth, bareLate, fresh, shares, struck, fast };
};
