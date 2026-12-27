// 물질의 법칙. 놓인 것이 무엇을 받으면 무엇이 되나. 사람도 일의 이름도 모른다
// 받는 것은 넷뿐이고 모두 수로 적혀 있다: 일(J) · 두른 길이(coil) · 뜨거움(hot) · 시간(need). 힘에는 종류가 없다
import { count, shape, MAT, isFuel } from './stuff.js';
import { gives, labor, blows, FAIR } from './force.js';
import { TURNS, THING, HEARTH, KIND, FUEL, HOMES, STUFF as X, BODY } from './land.js';
import { OUTER, FIXED, WORK, POT, TABLE, local, MEMO } from './solid.js';
export const kindOf = (r) => KIND[r.on ?? r.kind] ?? null;
// 그 일을 하는 것은 그 자리가 아니라 거기 서 있는 물건이다. 손이 가는 데마다 가장 가까운 것이 그것이고, 곁에 아무것도 없으면 땅이 한다
const BY = new Map(),
  holders = (ref) => {
    let L = BY.get(ref);
    if (L) return L;
    L = new Set();
    if (ref[0] === 'h' && HOMES[ref])
      for (const o of OUTER) {
        if (o.bakes === ref) L.add(o);
      }
    else
      for (const [x, , z] of WORK[ref] ?? []) {
        let b = null,
          d0 = 0.45;
        for (let i = 0; i < FIXED; i++) {
          const o = OUTER[i];
          if (!o.made || o.made.alive) continue;
          const d = gap(o, x, z);
          if (d < d0) {
            d0 = d;
            b = o;
          }
        }
        if (b) L.add(b);
      }
    L = [...L];
    BY.set(ref, L);
    return L;
  };
const gap = (o, x, z) => {
  const a = x - o.x,
    b = z - o.z;
  if (o.r !== undefined) return Math.sqrt(a * a + b * b) - o.r;
  const u = Math.max(0, Math.abs(a * o.c - b * o.s) - o.w),
    v = Math.max(0, Math.abs(a * o.s + b * o.c) - o.d);
  return Math.sqrt(u * u + v * v);
};
export const goneAt = (ref) =>
  holders(ref)
    .filter((o) => o.gone)
    .map((o) => OUTER.indexOf(o));
export const there = (ref) => {
  const L = holders(ref);
  return !L.length || L.some((o) => !o.gone);
};
// 말로 부르는 것(그 데를 무엇이 있는 데로 아나)과 지금 정말 있는 것
export const named0 = (ref) => THING[ref] ?? THING[ref[0]] ?? null,
  fires0 = (ref) => HEARTH[ref] ?? HEARTH[ref[0]] ?? null;
export const thing = (ref) => (there(ref) ? named0(ref) : null),
  hearth = (ref) => {
    const H = fires0(ref);
    return !H || there(ref) ? H : { burn: Math.round(H.burn * 0.7), hot: 60, guard: 1, low: 0.02 }; /* 맨땅의 모닥불 */
  };
// ---- 받치는 것과 곁에 선 것. 모루도 맷돌도 탁자도 여기서는 「이만큼 단단하고 이만큼 넓은 것」이다
const plate = (o) => ({
    hard: o.made.mat.hard,
    area: o.made.flat ?? (o.r !== undefined ? 3.14 * o.r * o.r : 4 * o.w * o.d),
    run: o.made.run && { ...o.made.run, hard: o.made.mat.hard, run: 1, sail: o.made.sail },
    air: o.made.air,
  }),
  NEAR = new Map();
MEMO.push(NEAR);
// 한 점 둘레(팔이 닿는 만큼)에 서 있는 것들
export const beside = (x, z) => {
  const k = `${Math.round(x * 20)} ${Math.round(z * 20)}`;
  let L = NEAR.get(k);
  if (!L) {
    if (NEAR.size > 2000) NEAR.clear();
    L = [];
    for (let i = 0; i < FIXED; i++) {
      const o = OUTER[i];
      if (o.gone || !o.made || o.made.alive) continue;
      const d = gap(o, x, z);
      if (d < 0.45 || (o.made.air && d < 1)) L.push({ ...plate(o), d });
    }
    NEAR.set(k, L);
  }
  return L;
};
// 사람들이 아는 그 자리. 부서졌는지는 가 봐야 안다
const KNOWN = new Map();
export const beside0 = (ref, tab) => {
  const k = ref + (tab ? '+' : '');
  let L = KNOWN.get(k);
  if (!L) {
    L = [];
    const P = HOMES[ref] ? [local(HOMES[ref], ...(tab ? TABLE : POT))] : (WORK[ref] ?? []).map(([x, , z]) => [x, z]);
    for (let i = 0; i < FIXED; i++) {
      const o = OUTER[i];
      if (!o.made || o.made.alive) continue;
      const d = Math.min(...P.map((p) => gap(o, ...p)));
      if (d < 0.45 || (o.made.air && d < 1)) L.push({ ...plate(o), d });
    }
    KNOWN.set(k, L);
  }
  return L;
};
// 볕과 바람에 마르는 빠르기: 걸쳐 두면 1, 무엇 위에 올려 두면 조금 덜, 땅바닥이면 절반. 잠정
export const airy = (L) => (L.some((o) => o.air) ? 1 : L.some((o) => o.d < 0.45) ? 0.75 : 0.5);
// 이 재료가 힘을 받아들이는 꼴
const TK = new Map(),
  takes = (r) => {
    let t = TK.get(r);
    if (t === undefined) {
      const m = r.skin ?? MAT(Object.keys(r.of ?? {})[0]);
      TK.set(r, (t = r.J && m.takes ? { ...m.takes, ...r } : null));
    }
    return t;
  };
// 놓인 것 하나의 두께와, 세워 놓았을 때 바닥에 닿는 넓이
const block = (x) => {
  const b = BODY[x];
  if (!b) return { thick: 0.04, area: 0.02 };
  if (b.pour) return { thick: 0.01 };
  const z = [b.size[0], b.size[1] ?? b.size[0], b.size[2] ?? b.size[1] ?? b.size[0]].sort((p, q) => p - q);
  return b.form === 'log' ? { thick: 2 * z[2], area: 4 * z[0] * z[1] } : { thick: 2 * z[0], area: 4 * z[1] * z[2] };
};
// 이 힘이 이 성질에 얼마나 듣나(1분에 먹히는 일, J). act { x 손에 쥔 것(null 맨손), dir, size, S }, at { L 곁에 선 것들, wet, hot, soil 땅의 물기, wind 바람 }
export function works(r, act, at) {
  const T = takes(r);
  if (!T || (r.hot && at.hot < r.hot[0])) return 0;
  const x0 = Object.keys(r.of ?? {})[0],
    on = r.skin ? { mat: r.skin, wet: r.skin.earth ? (at.soil ?? 0.4) : 0, hot: at.warm } : { mat: MAT(x0), wet: at.wet, hot: at.hot, ...block(x0) },
    C = [shape(act.x)];
  /* 맨손으로 밀고 당기면 그것에 딸린 것이 함께 움직여 닿는다: 도는 돌짝, 물에 펴 놓은 그물 */ if (act.x === null) {
    for (const o of at.L) if (o.run) C.push(o.run);
    if (r.skin) for (const x in r.of) if (X[x].edge?.th) C.push(shape(x));
  }
  let b = 0;
  for (const c of C) {
    let v = 0;
    if (r.skin) v = gives(T, c, act, on);
    else {
      v = gives(T, c, act, on, { hard: 1e6, area: 9 });
      for (const o of at.L) if (o.d < 0.45) v = Math.max(v, gives(T, c, act, on, o));
    }
    b = Math.max(b, v * (labor(c, act) + (c.sail ? blows(c.sail, at.wind ?? FAIR) : 0)));
  }
  return b;
}
// 그 재료가 가장 잘 받는 방향. 몸이 익히는 것이다
export const bent = (r) => {
  const [a, b] = takes(r)?.lean ?? [1, 1];
  if (b >= 1) return [0, -1, 0];
  if (a <= 0) return [0, 0, -1];
  const p = (a + b) / 2;
  return [0, -Math.round(Math.sqrt(p) * 100) / 100, Math.round(Math.sqrt(1 - p) * 100) / 100];
};
// 어른이 이 땅에 있는 것 가운데 가장 잘 듣는 것으로 할 때: 무엇으로(x), 1분에 얼마나(v)
const ADULT = 12,
  BT = new Map();
export const best = (r) => {
  let b = BT.get(r);
  if (b) return b;
  b = { x: null, v: 0 };
  const dir = bent(r),
    P = [[], ...Object.keys(WORK).map((s) => beside0(s))].filter((L, i) => !i || L.length),
    hot = r.hot?.[0] ?? 20;
  for (const x of [null, ...Object.keys(X)])
    if (x === null || (!X[x].h && !r.of?.[x] && !r.to?.[x] && !X[x].bit))
      for (const L of P) {
        const v = works(r, { x, dir, size: 1, S: ADULT }, { L, hot, wet: 0 });
        if (v > b.v * 1.001) b = { x, v };
      }
  BT.set(r, b);
  return b;
};
// 연장: 무엇인가를 하는 데 이 땅에서 가장 잘 듣는 것들
let TL = null;
export const isTool = (x) => (TL ??= new Set(TURNS.map((r) => (r.J ? best(r).x : null)).filter(Boolean))).has(x);
// 다 되기까지 걸리는 시간(분). 이 땅의 가장 좋은 연장을 쥔 어른이 할 때
export const COIL = 0.8; // 어른 손이 1분에 두르는 길이(m). 잠정
export const takesMin = (r) => (r.J ? r.J / Math.max(1, best(r).v) : r.coil ? r.coil / COIL : r.need);
export const amount = (r) => r.J ?? r.coil ?? r.need;
export const heats = (r) => !r.J && !!r.hot,
  waits = (r) => !r.J && !r.coil && !r.hot;
export const within = (r, T) => T >= r.hot[0] && T <= (r.hot[1] ?? 1e9);
export const fits = (r, o) => {
  if (!r.when) return true;
  const [k, v] = r.when,
    h = o?.[k];
  return typeof v === 'number' ? h >= v : h === v;
};
// 놓인 것 C(이름 → 개수)에 맞는 성질 가운데 가장 자세한 것. ok 는 이번에 받은 것이 그 성질에 먹히는 정도이고 0 이면 안 되는 것이다. f 는 한 번치의 몇 배인가
export function match(C, kind, o, ok) {
  let b = null,
    bs = -1;
  for (let i = 0; i < TURNS.length; i++) {
    const r = TURNS[i];
    if ((r.on && r.on !== kind) || !fits(r, o)) continue;
    let f = r.of ? 2 : 1,
      n = 0;
    for (const x in r.of) {
      f = Math.min(f, count(C, x) / r.of[x]);
      n++;
    }
    if (f < 0.24) continue;
    const v = ok(r, i);
    if (!(v > 0)) continue;
    const s = (r.on ? 10 : 0) + n;
    if (s > bs || (s === bs && v > b.v)) {
      bs = s;
      b = { r, f, v, i };
    }
  }
  return b;
}
export const mid = (x) => X[x]?.rot >= 50 || !!X[x]?.mid; // 만들다 만 것: 들고 다니지 않고 그 자리에서 마저 한다
export const span = (r, f) => amount(r) * (0.4 + 0.6 * f),
  part = (n, f) => Math.max(1, Math.round(n * f)),
  called = (r) => r.name ?? r.as,
  first = (r) => r.out ?? Object.keys(r.to ?? {})[0];
// 성질을 거꾸로 이어 붙이면 「무엇을 얻으려면 무엇을 놓고 무엇을 해야 하나」가 나온다. 오래 두지 못하는 것(반죽)은 그 자리에서 이어서 만든다
// steps: lay 놓는다, push 힘을 준다, coil 두른다, lit 불을 댄다, wait 기다린다
let W = null,
  seen = 0;
export function ways() {
  if (W && seen === TURNS.length) return W;
  seen = TURNS.length;
  W = [];
  const chain = (r, k = 0) => {
    const steps = [],
      need = {},
      lay = {};
    let m = 0,
      hard = r.hard ?? 0;
    for (const x in r.of) {
      const u = k < 3 && mid(x) && TURNS.find((q) => q.to?.[x] && !q.on);
      if (u) {
        const c = chain(u, k + 1);
        steps.push(...c.steps);
        for (const y in c.need) need[y] = (need[y] ?? 0) + c.need[y];
        m += c.m;
        hard = Math.max(hard, c.hard);
      } else {
        lay[x] = r.of[x];
        need[x] = (need[x] ?? 0) + r.of[x];
      }
    }
    if (Object.keys(lay).length) steps.push({ lay });
    if (r.hot && isFuel(FUEL) && !r.on) {
      /* 불을 쬐며 하는 일은 그동안 불이 꺼지지 않을 만큼 땐다 */ const n = r.J
        ? Math.ceil((takesMin(r) * 1.3) / Math.max(...Object.values(HEARTH).map((H) => (H.hot >= r.hot[0] ? H.burn : 1))))
        : 1;
      need[FUEL] = (need[FUEL] ?? 0) + n;
      steps.push({ lay: { [FUEL]: n } }, { lit: 1 });
      m += 3;
    } else if (r.hot) {
      steps.push({ lit: 1 });
      m += r.need;
    }
    if (r.J) {
      steps.push({ push: r });
      m += takesMin(r);
    } else if (r.coil) {
      steps.push({ coil: r });
      m += takesMin(r);
    } else if (r.hot && !r.on) steps.push({ wait: r.need });
    else if (!r.hot && r.to) steps.push({ wait: r.need });
    return { steps, need, m, hard };
  };
  for (const r of TURNS) {
    if (r.fire) continue;
    const c = chain(r),
      out = first(r);
    W.push({ r, key: r.as, name: called(r), out, n: r.to?.[out] ?? 1, goods: !!X[out], push: c.steps.find((q) => q.push)?.push, load: 0, ...c });
    const w = W.at(-1);
    if (w.push) w.load = takesMin(w.push);
  }
  return W;
}
export const makes = (x) => ways().find((w) => w.out === x);
