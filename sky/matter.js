// 물질의 법칙. 놓인 것이 무엇을 받으면 무엇이 되나. 사람도 일의 이름도 모른다
import { count } from './stuff.js';
import { TURNS, FORCE, TOOLS, THING, HEARTH, KIND, FUEL, LIGHT, HOMES, STUFF as X } from './land.js';
import { OUTER, FIXED, WORK } from './solid.js';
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
  fires0 = (ref) => HEARTH[ref] ?? HEARTH[ref[0]] ?? null,
  grip0 = (ref, by) => TOOLS[ref]?.[by] ?? FORCE[by]?.bare ?? 0;
export const thing = (ref) => (there(ref) ? named0(ref) : null),
  hearth = (ref) => {
    const H = fires0(ref);
    return !H || there(ref) ? H : { burn: Math.round(H.burn * 0.7), hot: 0, guard: 1, low: 0.02 }; /* 맨땅의 모닥불 */
  };
// 이 자리에서 이 힘이 듣는 정도
export const grip = (ref, by) => (there(ref) ? grip0(ref, by) : (FORCE[by]?.bare ?? 0)),
  windy = (ref, by) => there(ref) && TOOLS[ref]?.wind === by;
export const fits = (r, o) => {
  if (!r.when) return true;
  const [k, v] = r.when,
    h = o?.[k];
  return typeof v === 'number' ? h >= v : h === v;
};
// 놓인 것 C(이름 → 개수)가 by 를 받을 때 맞는 성질 가운데 가장 자세한 것. f 는 한 번치의 몇 배인가
export function match(by, C, kind, o, hot = 0) {
  let b = null,
    bs = -1;
  for (const r of TURNS) {
    if (r.by !== by || (r.on && r.on !== kind) || (r.hot ?? 0) > hot || !fits(r, o)) continue;
    let f = r.of ? 2 : 1,
      n = 0;
    for (const x in r.of) {
      f = Math.min(f, count(C, x) / r.of[x]);
      n++;
    }
    if (f < 0.24) continue;
    const s = (r.on ? 10 : 0) + n;
    if (s > bs) {
      bs = s;
      b = { r, f, i: TURNS.indexOf(r) };
    }
  }
  return b;
}
export const mid = (x) => X[x]?.rot >= 50 || !!X[x]?.mid; // 만들다 만 것: 들고 다니지 않고 그 자리에서 마저 한다
export const span = (r, f) => r.need * (0.4 + 0.6 * f),
  part = (n, f) => Math.max(1, Math.round(n * f)),
  called = (r) => r.name ?? r.as,
  first = (r) => r.out ?? Object.keys(r.to ?? {})[0];
// 성질을 거꾸로 이어 붙이면 「무엇을 얻으려면 무엇을 놓고 무엇을 해야 하나」가 나온다. 오래 두지 못하는 것(반죽)은 그 자리에서 이어서 만든다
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
    if (r.by === '열') {
      need[FUEL] = (need[FUEL] ?? 0) + 1;
      steps.push({ lay: { [FUEL]: 1 } }, { by: LIGHT }, { wait: r.need });
      m += 3;
    } else if (r.by !== '절로') {
      steps.push({ by: r.by });
      m += r.need;
    } else if (r.to) steps.push({ wait: r.need });
    return { steps, need, m, hard };
  };
  for (const r of TURNS) {
    if (r.fire) continue;
    const c = chain(r),
      out = first(r);
    W.push({ r, key: r.as, name: called(r), out, n: r.to?.[out] ?? 1, goods: !!X[out], ...c });
  }
  return W;
}
export const makes = (x) => ways().find((w) => w.out === x);
