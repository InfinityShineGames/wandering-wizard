// 네 땅의 자료가 앞뒤가 맞나: 떠 있거나 파고든 것이 없고, 이어진 데는 닿아 있고, 옛 자료에서 빠진 것이 없다
import './line.js';
import test from 'node:test';
import ok from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { load } from '../0-land/load.js';
import { heightAt } from '../0-land/height.js';
import { hollow } from '../0-kernel/hollow.js';
import { boxOf } from '../0-kernel/shape.js';
// 모양을 재는 자. 막대는 끝이 판판한 둥근 막대, 판과 덩이는 네모난 덩이로 본다
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  unit = (a) => {
    const l = Math.sqrt(dot(a, a));
    return l < 1e-9 ? null : [a[0] / l, a[1] / l, a[2] / l];
  },
  turn = (q, v) => {
    if (!q) return v;
    const u = [q[0], q[1], q[2]],
      t = cross(u, v).map((x) => 2 * x);
    return add(add(v, t, q[3]), cross(u, t));
  };
// 조각 하나를 세계의 점에 놓는다
const solid = (o, p = [0, 0, 0], q) => {
  const at = (v) => add(p, turn(q, v));
  let s;
  if (o.rod) {
    const a = at(o.rod[0]),
      b = at(o.rod[1]),
      d = add(b, a, -1),
      L = Math.sqrt(dot(d, d));
    s = { a, b, r: o.r, ax: unit(d) ?? [0, 1, 0], L, c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2] };
  } else {
    const c = at(o.plate ?? o.block),
      X = o.plate ? [o.u, o.v, unit(cross(o.u, o.v))] : [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((v) => turn(o.q, v));
    s = { c, X: X.map((v) => turn(q, v)), h: o.plate ? [o.a, o.b, o.th] : o.h };
  }
  s.lo = [0, 1, 2].map((i) => -far(s, [0, 1, 2].map((j) => (i === j ? -1 : 0))));
  s.hi = [0, 1, 2].map((i) => far(s, [0, 1, 2].map((j) => (i === j ? 1 : 0))));
  return s;
};
// d 쪽으로 가장 먼 데
const far = (s, d) => {
  if (s.ax) {
    const k = dot(d, s.ax);
    return Math.max(dot(s.a, d), dot(s.b, d)) + s.r * Math.sqrt(Math.max(0, dot(d, d) - k * k));
  }
  return dot(s.c, d) + s.h[0] * Math.abs(dot(s.X[0], d)) + s.h[1] * Math.abs(dot(s.X[1], d)) + s.h[2] * Math.abs(dot(s.X[2], d));
};
// 이 조각에서 점에 가장 가까운 데
const near = (s, p) => {
  if (s.ax) {
    const v = add(p, s.a, -1),
      t = Math.max(0, Math.min(s.L, dot(v, s.ax))),
      w = add(v, s.ax, -dot(v, s.ax)),
      l = Math.sqrt(dot(w, w));
    return add(add(s.a, s.ax, t), w, l > s.r ? s.r / l : 1);
  }
  let o = s.c;
  const v = add(p, s.c, -1);
  for (let i = 0; i < 3; i++) o = add(o, s.X[i], Math.max(-s.h[i], Math.min(s.h[i], dot(v, s.X[i]))));
  return o;
};
const gap = (a, b) => Math.sqrt(dot(add(a, b, -1), add(a, b, -1)));
// 두 조각이 가장 가까운 두 점. 겹쳤으면 같은 점이다
const close = (A, B, n = 80) => {
  let a = near(A, B.c),
    b = near(B, a);
  for (let i = 0; i < n; i++) {
    const a1 = near(A, b);
    b = near(B, a1);
    if (gap(a1, a) < 1e-7) return [a1, b];
    a = a1;
  }
  return [a, b];
};
const apart = (A, B, g = 0) => [0, 1, 2].some((i) => A.lo[i] > B.hi[i] + g || B.lo[i] > A.hi[i] + g);
// 파고든 만큼(m). 떼어 놓으려면 적어도 이만큼 밀어야 한다. ok 이하인 것이 드러나면 거기서 그친다
const depth = (A, B, ok = 0) => {
  if (apart(A, B)) return 0;
  const E = (s) => s.X ?? [s.ax],
    D = [...E(A), ...E(B), add(B.c, A.c, -1)];
  for (const a of E(A)) for (const b of E(B)) D.push(cross(a, b));
  for (const [s, o] of [[A, B], [B, A]])
    if (s.ax) {
      const m = add(s.a, s.ax, Math.max(0, Math.min(s.L, dot(add(o.c, s.a, -1), s.ax)))),
        n = near(o, m),
        v = add(n, m, -1);
      D.push(v, add(v, s.ax, -dot(v, s.ax)), add(add(o.c, m, -1), s.ax, -dot(add(o.c, m, -1), s.ax)));
    }
  const over = (d) => Math.min(far(A, d) + far(B, d.map((x) => -x)), far(B, d) + far(A, d.map((x) => -x)));
  let best = null,
    v = 1e9;
  for (const e of D) {
    const d = unit(e);
    if (!d) continue;
    const w = over(d);
    if (w < v) {
      v = w;
      best = d;
    }
    if (v <= ok) return Math.max(0, v);
  }
  for (let k = 0.25; k > 0.004; ) {
    const t = unit(cross(best, Math.abs(best[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0])),
      s = cross(best, t);
    let up = 0;
    for (const e of [t, s, t.map((x) => -x), s.map((x) => -x)]) {
      const d = unit(add(best, e, k)),
        w = over(d);
      if (w < v - 1e-9) {
        v = w;
        best = d;
        up = 1;
        break;
      }
    }
    if (v <= ok) return Math.max(0, v);
    if (!up) k /= 2;
  }
  return Math.max(0, v);
};
const volume = (o) => (o.rod ? 3.14159265 * o.r * o.r * gap(o.rod[0], o.rod[1]) : o.plate ? 8 * o.a * o.b * o.th : 8 * o.h[0] * o.h[1] * o.h[2]);

// ---- 땅 하나를 세계에 세운다
const LANDS = ['sky', 'river', 'hill', 'brook'];
const topOf = (K) => Math.max(...K.parts.map((o) => solid(o).hi[1]));
// 물건 하나가 차지하는 조각들. n 개를 한 자리에 두면 위로 포갠다
const bodyOf = (K, o) => {
  const m = Math.max(1, Math.ceil((o.n ?? 1) / (K.per ?? 1))),
    up = K.nest ?? topOf(K),
    L = [];
  for (let i = 0; i < m; i++) for (const p of o.shape ?? K.parts) L.push({ ...solid(p, [o.at.p[0], o.at.p[1] + i * up, o.at.p[2]], o.at.q), airy: p.fill < 0.1 });
  return L;
};
const stand = ({ known }) =>
  known.first.map((o, i) => {
    const K = known.kinds[o.kind];
    if (!o.at.p || o.at.twig !== undefined || !K?.parts) return null;
    const S = bodyOf(K, o);
    return { i, o, S, lo: [0, 1, 2].map((a) => Math.min(...S.map((s) => s.lo[a]))), hi: [0, 1, 2].map((a) => Math.max(...S.map((s) => s.hi[a]))) };
  });
// 가까운 짝만 본다
const pairs = function* (B) {
  const L = B.filter(Boolean).sort((a, b) => a.lo[0] - b.lo[0]);
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length && L[j].lo[0] <= L[i].hi[0] + 0.03; j++) if (!apart(L[i], L[j], 0.03)) yield [L[i], L[j]];
};
const key = (a, b) => (a < b ? `${a} ${b}` : `${b} ${a}`);
// 파고든 것: 3cm 넘게 겹친 짝. 끼운 것은 10cm 까지
const pierced = (w, B) => {
  const fit = new Set(w.known.joins.filter((j) => j.by.fit).map((j) => key(j.a, j.b))),
    bad = [];
  for (const [a, b] of pairs(B)) {
    const lim = fit.has(key(a.i, b.i)) ? 0.1 : 0.03;
    let d = 0;
    /* 잎과 덤불처럼 성긴 것은 서로 섞인다 */ for (const s of a.S) for (const t of b.S) if (!s.airy && !t.airy && !apart(s, t)) d = Math.max(d, depth(s, t, lim));
    if (d > lim) bad.push(`${a.i} ${a.o.kind} · ${b.i} ${b.o.kind} ${d.toFixed(3)}`);
  }
  return bad;
};
const topAt = (s, x, z, y) => {
  // 이 점에서 곧게 내려다볼 때 이 조각의 윗면. 위에서부터 좁혀 간다
  if (x < s.lo[0] || x > s.hi[0] || z < s.lo[2] || z > s.hi[2]) return null;
  for (let h = Math.min(s.hi[1], y), k = 0; k < 40; k++) {
    const n = near(s, [x, h, z]),
      d = gap(n, [x, h, z]);
    if (d < 0.002) return h;
    h -= Math.max(0.0015, h - n[1] > 0 ? (d * d) / Math.max(d, h - n[1]) : d);
    if (h < s.lo[1] - 0.001) return null;
  }
  return null;
};
// 뜬 것: 땅이나 받쳐진 다른 것의 윗면에서 2cm 안에 있지 않고, 이어지지도 걸리지도 않은 것
const floating = (w, B) => {
  const { ground, joins, first } = w.known,
    held = new Set(),
    under = B.map(() => []);
  const foot = (s) => {
    const y = s.lo[1];
    if (s.ax && Math.abs(s.ax[1]) > 0.9) return [[s.c[0], y, s.c[2]]];
    if (s.ax) return Array.from({ length: 21 }, (_, i) => i / 20).map((t) => { const p = add(s.a, s.ax, s.L * t); return [p[0], p[1] - s.r, p[2]]; });
    const L = [[s.c[0], y, s.c[2]]];
    for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const X = [...s.X].map((a, n) => [a, s.h[n]]).sort((a, b) => Math.abs(b[0][1]) - Math.abs(a[0][1])),
        dn = X[0][0][1] > 0 ? -1 : 1;
      let p = add(s.c, X[0][0], dn * X[0][1]);
      p = add(add(p, X[1][0], i * X[1][1] * 0.9), X[2][0], j * X[2][1] * 0.9);
      L.push(p);
    }
    return L;
  };
  for (const t of B) {
    if (!t) continue;
    const F = t.S.flatMap(foot),
      y0 = t.o.at.p[1];
    if (t.o.at.hung !== undefined) continue;
    if (Math.abs(heightAt(ground, t.o.at.p[0], t.o.at.p[2]) - y0) <= 0.02) {
      held.add(t.i);
      continue;
    }
    for (const u of B) {
      if (!u || u === t || apart(t, u, 0.025)) continue;
      if (F.some((p) => u.S.some((s) => { const h = topAt(s, p[0], p[2], p[1] + 0.03); return h !== null && Math.abs(h - p[1]) <= 0.02; }))) under[t.i].push(u.i);
    }
  }
  for (const j of joins) {
    under[j.a].push(j.b);
    under[j.b].push(j.a);
  }
  first.forEach((o, i) => {
    if (o.at.hung !== undefined && B[i] && B[o.at.hung] && B[i].S.some((s) => B[o.at.hung].S.some((t) => !apart(s, t, 0.02) && gap(...close(s, t)) <= 0.02))) under[i].push(o.at.hung);
  });
  for (let more = 1; more; ) {
    more = 0;
    for (const t of B) if (t && !held.has(t.i) && under[t.i].some((k) => held.has(k))) held.add(t.i), (more = 1);
  }
  return B.filter((t) => t && !held.has(t.i)).map((t) => `${t.i} ${t.o.kind} ${t.o.at.p}`);
};
// 닿지 않는 이어짐
const loose = (w, B) =>
  w.known.joins.flatMap((j, n) => {
    const A = B[j.a],
      Z = B[j.b];
    if (!A || !Z) return [`${n} 물건이 없다`];
    const at = (t, p) => add(t.o.at.p, turn(t.o.at.q, p)),
      a = at(A, j.pa),
      b = at(Z, j.pb),
      on = (t, p) => Math.min(...t.S.map((s) => gap(near(s, p), p)));
    return gap(a, b) <= 0.02 && on(A, a) < 0.002 && on(Z, b) < 0.002 ? [] : [`${n} ${A.o.kind} · ${Z.o.kind} ${gap(a, b).toFixed(3)} ${on(A, a).toFixed(3)} ${on(Z, b).toFixed(3)}`];
  });
// 사람의 몸은 load 가 더하는 생김새라 자료에 없다
const plain = ({ known: { body, ...k }, truth }) => ({ known: { ...k, kinds: Object.fromEntries(Object.entries(k.kinds).filter(([n]) => n !== body)) }, truth });
const W = Object.fromEntries(LANDS.map((k) => [k, plain(load(k))])),
  B0 = Object.fromEntries(LANDS.map((k) => [k, stand(W[k])]));
const kgOf = (w, k) => {
  const K = w.known.kinds[k];
  return K.flows ? 1 : K.parts.reduce((n, p) => n + volume(p) * w.truth.mats[p.mat].dens * (p.fill ?? K.fill ?? 1), 0) / (K.per ?? 1);
};
const walk = (o, f, at = '') => {
  if (typeof o === 'object' && o) for (const k in o) f(k, o[k], at), walk(o[k], f, `${at}.${k}`);
};
const each = (name, f) => { for (const k of LANDS) test(`${name}: ${k}`, () => f(W[k], B0[k], k)); };

// 물건 하나를 일부러 고친 세계
const bent = (k, i, f) => {
  const w = structuredClone({ known: { ...W[k].known, ground: 0 }, truth: W[k].truth });
  w.known.ground = W[k].known.ground;
  f(w.known.first[i], w);
  return [w, stand(w)];
};
const nth = (k, kind) => W[k].known.first.findIndex((o) => o.kind === kind);
each('모든 물건에 자리와 생김새가 있고 수가 유한하다', ({ known, truth }) => {
  const { first, kinds, plants, joins } = known;
  ok.equal(first.length, truth.first.length);
  ok.equal(joins.length, truth.joins.length);
  ok.equal(known.faces.length, truth.people.length);
  ok.equal(plants.length, truth.plants.length);
  ok.deepEqual(Object.keys(kinds).filter((k) => !truth.kinds[k] && !truth.beasts.some((b) => b.kind === k)), []);
  first.forEach((o, i) => {
    const a = o.at,
      n = ['in', 'hung', 'twig'].filter((k) => a[k] !== undefined);
    ok.ok(kinds[o.kind], `${i} ${o.kind}`);
    ok.ok(n.length < 2 && (a.p || n[0] === 'in'), `${i} 자리`);
    if (a.p) ok.ok(a.p.length === 3 && a.p.every(Number.isFinite));
    if (a.q) ok.ok(Math.abs(a.q.reduce((s, v) => s + v * v, 0) - 1) < 1e-4, `${i} 방향`);
    if (o.n !== undefined) ok.ok(o.n > 0 && (kinds[o.kind].flows || Number.isInteger(o.n)), `${i} 수`);
    if (n[0] === 'twig') ok.ok(plants[a.twig]);
    else if (n[0]) ok.ok(first[a[n[0]]] && a[n[0]] !== i);
    ok.ok(kinds[o.kind].flows ? a.p || a.in !== undefined || a.twig !== undefined : true);
  });
  for (const [k, K] of Object.entries(kinds)) {
    ok.ok(truth.mats[K.mat], k);
    ok.ok(K.flows ? K.fill > 0 : K.parts.length, k);
    for (const p of K.parts ?? []) {
      ok.ok(truth.mats[p.mat], `${k} ${p.mat}`);
      ok.ok([...(p.rod ?? []).flat(), p.r ?? 0, ...(p.plate ?? []), ...(p.u ?? []), ...(p.v ?? []), ...(p.block ?? []), ...(p.h ?? [])].every(Number.isFinite), k);
      ok.ok(volume(p) > 0 && (p.fill ?? K.fill ?? 1) > 0 && (p.fill ?? K.fill ?? 1) <= 1, `${k} ${p.name}`);
      if (p.u) ok.ok(Math.abs(dot(p.u, p.u) - 1) < 1e-3 && Math.abs(dot(p.v, p.v) - 1) < 1e-3 && Math.abs(dot(p.u, p.v)) < 1e-3, k);
    }
    /* 겉 재질은 가장 무거운 조각의 것이다 */ if (K.parts) {
      const by = {};
      for (const p of K.parts) by[p.mat] = (by[p.mat] ?? 0) + volume(p) * truth.mats[p.mat].dens * (p.fill ?? 1);
      ok.equal(K.mat, Object.keys(by).sort((a, b) => by[b] - by[a])[0], k);
    }
  }
  walk(truth, (k, v, at) => typeof v === 'number' && ok.ok(Number.isFinite(v), `${at}.${k}`));
  for (const o of known.places) ok.ok(o.p.every(Number.isFinite));
  ok.equal(new Set(truth.people.concat(truth.beasts).map((p) => p.key)).size, truth.people.length + truth.beasts.length);
});
// 겪은 것(lived)의 칸은 지각이 준 모습과 겪은 일의 이름이다. 숨은 수치와 이름만 같다: 그슬려 보이는 만큼(burnt), 코에 닿은 냄새(smell), 속을 못 봤나(deep), 삼키는 데 걸린 초(sec), 깔고 눕기(under), 들어가 본 깊이(deep), 입기(worn), 숨짐(dead). 이 자리들에서만 그 이름이 된다
const LIVED = /^\.lived\.(look\.\d+\.(burnt|smell(\.[^.]+)?|deep|in(\.\d+)?\.(burnt|smell(\.[^.]+)?|deep))|body|body\.\d+\.(sec|under|deep|dead|worn)|law\.body|weigh\.look\.burnt)$/;
each('드러난 것에 숨은 수치의 칸이 없다', ({ known, truth }) => {
  const same = new Set(['th', 'wd', 'pan', 'tip', 'kind', 'p', 'to', 'of', 'at', 'n', 'r', 's', 'in', 'by', 'name', 'mat', 'gives', 'eats', 'things', 'plants', 'first', 'kinds', 'ways', 'joins', 'door', 'q', 'on', 'hand', 'alive', 'marks', 'use', 'w', 'wet', 'hue' /* 젖은 것과 빛깔은 보인다 */]);
  const hid = new Set();
  walk({ mats: Object.values(truth.mats), kinds: Object.values(truth.kinds), first: truth.first, people: truth.people.map(({ likes, skill, did, ...o }) => (void likes, void skill, void did, o)) }, (k) => /^\d+$/.test(k) || same.has(k) || hid.add(k));
  for (const k of ['dens', 'hard', 'heat', 'kcal', 'J', 'sec', 'turns', 'rots', 'ill', 'stuff', 'guard', 'leak', 'grain', 'nature', 'key', 'strong']) hid.add(k);
  hid.delete('turns'); // 땅의 이름이 아니라 감는 횟수(이어짐)는 보인다
  const found = [];
  const leaks = (o) => (found.length = 0, walk(o, (k, v, at) => hid.has(k) && found.push(`${at}.${k}`)), found.filter((k) => !/^\.kinds\.[^.]*$/.test(k) && !LIVED.test(k)));
  ok.deepEqual(leaks(known), []);
  /* 겪은 것 속이라도 재질의 수치와 속의 것이 섞이면 잡힌다 */ if (known.lived) {
    const look = (x) => leaks({ ...known, lived: { ...known.lived, look: [{ ...known.lived.look[0], ...x }] } });
    ok.deepEqual([look({ dens: 700 }), look({ s: { heat: 300 } }), look({ sec: 3 })], [['.lived.look.0.dens'], ['.lived.look.0.s.heat'], ['.lived.look.0.sec']]);
  }
  const all = JSON.stringify({ ...known, ground: 0 });
  for (const p of truth.people) ok.ok(!all.includes(String(p.key)));
});
each('이어진 두 점은 정말 닿아 있다', (w, B) => ok.deepEqual(loose(w, B), []));
each('공중에 뜬 것이 없다', (w, B) => ok.deepEqual(floating(w, B), []));
each('단단한 것 둘이 3cm 넘게 파고들지 않는다', (w, B) => ok.deepEqual(pierced(w, B), []));
// 집 안의 이 점들 가운데 위에 지붕이 없는 것
const wetIn = (w, B) => {
  const bad = [];
  for (const h of w.known.places)
    if (h.home !== undefined) {
      const roof = B.slice(h.first[0], h.first[1] + 1).filter((t) => t && w.known.kinds[t.o.kind].name === '지붕'),
        q = B[h.first[0]].o.at.q;
      for (let u = -2.6; u < 2.61; u += 0.4)
        for (let v = -2.25; v < 2.3; v += 0.45) {
          const p = add(h.p, turn(q, [u, 0, v]));
          if (!roof.some((t) => t.S.some((s) => topAt(s, p[0], p[2], 99) !== null))) bad.push(`${h.home}번 집 ${u.toFixed(1)} ${v.toFixed(1)}`);
        }
    }
  return bad;
};
each('집 안 어디에도 비가 바로 들지 않는다', (w, B) => ok.deepEqual(wetIn(w, B), []));
test('짝: 지붕 한 장을 치우면 비가 든다', () => {
  const [w, B] = bent('brook', nth('brook', '지붕 짚'), (o) => (o.at.p[0] += 30));
  ok.ok(wetIn(w, B).length > 3);
});
each('담긴 것은 그릇에 들어가고, 달린 것은 그 포기에 있다', ({ known, truth }) => {
  const sum = {};
  for (const o of known.first) {
    const K = known.kinds[o.kind];
    if (o.at.in !== undefined) sum[o.at.in] = (sum[o.at.in] ?? 0) + (K.flows ? (o.n ?? 1) / (truth.mats[K.mat].dens * K.fill) : ((o.n ?? 1) / (K.per ?? 1)) * K.parts.reduce((n, p) => n + volume(p), 0)) * 1000;
    if (o.at.twig !== undefined) {
      const t = known.plants[o.at.twig],
        L = known.kinds[t.kind].parts.map((p) => solid(p, t.p));
      ok.ok(Math.min(...L.map((s) => gap(near(s, o.at.p), o.at.p))) < 0.25, `${o.kind} ${o.at.p} ${t.kind} ${t.p}`);
    }
  }
  for (const i in sum) {
    const K = known.kinds[known.first[i].kind],
      { L } = hollow(K.parts.map(boxOf));
    ok.ok(L >= sum[i], `${known.first[i].kind} ${L}L 에 ${sum[i].toFixed(1)}L`);
  }
  /* 마음이 눈으로 어림하는 크기(holds)는 모양에서 센 속과 크게 다르지 않고, 담긴다고 아는 것은 정말 담긴다 */ for (const k in known.kinds) {
    const K = known.kinds[k];
    if (!K.holds) continue;
    const h = hollow(K.parts.map(boxOf));
    ok.ok(h && (h.wide > 0.03) === !!K.opens && K.holds < 1.4 * h.L && K.holds > 0.7 * h.L, `${k} ${K.holds}L ${h?.L}`);
  }
});
each('땅의 칸이 다 차 있고, 물은 바닥보다 높다', ({ known, truth }) => {
  const g = known.ground;
  ok.equal(g.y.length, g.N * g.N);
  ok.equal(g.soil.length, g.N * g.N);
  ok.ok(g.y.every(Number.isInteger));
  ok.equal(g.path.way.length, g.path.N * g.path.N);
  ok.ok(g.path.way.every((v) => v === 10 || v === 7 || v === 16));
  ok.ok(g.water.every((v) => Number.isInteger(v) && v >= 0));
  for (const k of new Set(g.soil)) ok.ok(k === ' ' || truth.ground.soils[k], `흙 ${k}`);
  for (const w of g.waters) ok.ok(known.kinds[w.kind].flows && w.runs.length);
});
test('끝까지 얼려 있다', () => {
  for (const k of LANDS) walk(load(k), (n, v, at) => v && typeof v === 'object' && ok.ok(Object.isFrozen(v), `${k}${at}.${n}`));
  ok.throws(() => (load('sky').known.first[0].kind = '다른 것'));
  ok.throws(() => load('없는 땅'));
});

// ---- 지금 자료와 비교한다. 다른 것은 NOTES.md 의 「달라진 수와 무게」에 한 줄씩 적혀 있어야 한다
const NOTE = readFileSync(new URL('../0-land/NOTES.md', import.meta.url), 'utf8').split('## 달라진 수와 무게')[1]?.split('\n## ')[0] ?? '';
for (const land of LANDS)
  test(`옛 자료와 수와 무게가 같다: ${land}`, async () => {
    const D = await import(`../../sky/lands/${land}.js`),
      G = await import(`../../sky/lands/${land}_ground.js`),
      { fixedOf } = await import('../../sky/lands/made_of.js'),
      w = W[land],
      was = {},
      now = {},
      kg = {},
      put = (k, n, m) => {
        was[k] = (was[k] ?? 0) + n;
        kg[k] = m;
      },
      real = (x) => w.known.looks[x]?.kind ?? x;
    for (const o of G.OUT) put(o.name, 1, fixedOf(o.name)?.kg);
    for (const _ of D.LAMPS ?? []) put('등', 1, fixedOf('등').kg);
    for (const h in D.HOMES) {
      const n = D.HOMES[h].beds ?? D.PEOPLE.filter((p) => p && 'h' + p.home === h).length;
      for (const [k, m] of [['침대', n], ['탁자', 1], ['걸상', 3], ['화로', 1], ['선반', 1], ['물통', 1], ['장작더미', 1], ['자루', 2], ['옷 궤짝', 1], ['대야', 1], ['빨랫감 바구니', 1]]) put(k, m, fixedOf(k).kg);
    }
    const have = (H) => { for (const x in H) put(real(x), H[x] * (w.known.kinds[real(x)]?.flows ? D.STUFF[x].w : 1), w.known.kinds[real(x)]?.flows ? 1 : w.known.looks[x]?.s ? undefined : D.STUFF[x].w); };
    for (const h in D.LARDER) have(D.LARDER[h]);
    for (const k in D.SPOTS) have(D.SPOTS[k].has ?? {});
    for (const o of w.known.first) now[o.kind] = (now[o.kind] ?? 0) + (o.n ?? 1);
    const lines = Object.fromEntries([...NOTE.matchAll(/^- `([^`]+)` (.*)$/gm)].map((m) => [m[1], m[2]])),
      off = [];
    for (const k of new Set([...Object.keys(was), ...Object.keys(now)])) {
      const a = +(was[k] ?? 0).toFixed(1),
        b = +(now[k] ?? 0).toFixed(1),
        kg1 = now[k] ? +kgOf(w, k).toFixed(1) : 0,
        L = lines[k] ?? '';
      if (a !== b && !L.includes(`${land} ${a}→${b}`)) off.push(`${k}: 수 ${land} ${a}→${b}`);
      if (now[k] && kg[k] !== undefined && Math.abs(kgOf(w, k) / kg[k] - 1) > 0.02 && !L.includes(`${kg[k]}→${kg1}kg`)) off.push(`${k}: 무게 ${kg[k]}→${kg1}kg`);
    }
    ok.deepEqual(off, []);
  });

// ---- 망가뜨리면 떨어지는 짝
test('짝: 하나를 띄우면 뜬 것으로 잡힌다', () => {
  for (const [k, x] of [['brook', '걸상'], ['sky', '빵'], ['river', '그릇'], ['hill', '너럭바위'], ['sky', '도끼']]) {
    const i = nth(k, x),
      [w, B] = bent(k, i, (o) => (o.at.p[1] += o.at.hung === undefined ? 0.04 : 0.6));
    ok.ok(floating(w, B).some((s) => s.startsWith(`${i} `)), x);
  }
});
test('짝: 받치던 탁자를 치우면 그 위의 것이 뜬다', () => {
  const i = nth('sky', '선반'),
    [w, B] = bent('sky', i, (o) => (o.at.p[0] += 40));
  ok.ok(floating(w, B).some((s) => s.includes('빵')));
});
test('짝: 겹치게 놓으면 파고든 것으로 잡힌다', () => {
  for (const [k, a, b] of [['brook', '침대', '걸상'], ['sky', '큰 화덕', '바위'], ['river', '물통', '옆벽']]) {
    const j = nth(k, b),
      [w, B] = bent(k, nth(k, a), (o, v) => (o.at.p = v.known.first[j].at.p));
    ok.ok(pierced(w, B).length > 0, a);
  }
});
test('짝: 이어진 것 하나를 5cm 옮기면 닿지 않는다', () => {
  const [w, B] = bent('hill', nth('hill', '마룻대'), (o) => (o.at.p[1] += 0.05));
  ok.ok(loose(w, B).length > 0);
});
test('짝: 끼웠다고 적지 않으면 기둥과 벽이 파고든 것이 된다', () => {
  const [w, B] = bent('brook', 0, (o, v) => (v.known.joins = v.known.joins.filter((j) => !j.by.fit)));
  ok.ok(pierced(w, B).length > 0);
});
