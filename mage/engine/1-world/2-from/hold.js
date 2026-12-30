// 무엇이 무엇에 닿고 이어져 서로 버티나. 닿은 데 · 이은 데 · 박힌 데를 모아 하중 계산(0-kernel/strain.js)에 넣을 모양으로 만든다. 무리는 적어 두지 않고 셀 때마다 따라간다
import { touch, grounded, ROUND, SUNK, TOUCH } from '../../0-kernel/touch.js';
import { rooted } from '../../0-kernel/strain.js';
import { nowOf } from '../../0-kernel/force.js';
import { spin, moved, hull, apart } from '../../0-kernel/shape.js';
import { spanOf, springOf, plateOf } from '../../0-kernel/harm.js';
import { longOf, spotOn } from '../../0-kernel/cleave.js';
import { grips as gripsOf, PLAIN, winds } from '../../0-kernel/rub.js';
import { knit, strand as strandOf, stretch, twine } from '../../0-kernel/yarn.js';
import { able, FULL, might } from './pushes.js';
const NEAR = 0.006,
  /* 이보다 옆으로 닿은 것은 얹힌 것이 아니라 기댄 것이다 */ LEAN = 0.5,
  /* 한 무리로 세는 가장 많은 수. 넘으면 먼 것은 움직이지 않는 것으로 친다. 잠정 */ MANY = 60,
  /* 두 손을 벌려 쥔 사이의 반. 키의 이만큼(어른 25cm). 잠정 */ APART = 0.15,
  /* 덩이를 칠 때 밑의 것까지 함께 물러나는 뻣뻣함(N/m). 잠정 */ FIRM = 2e5,
  /* 한 번 뒤집힌 흙은 이만큼 무르다. 옛 doing.js LOOSE */ TURNED = 4,
  /* 나무의 결을 가로질러 손바닥 반만 한 데를 누를 때의 뻣뻣함(N/m): 4e8Pa × 5cm */ PRESS = 2e7;
export const make = ({ things, joins, bodies, ground, kinds, truth, time, hangs }) => {
  const FORM = new WeakMap() /* 모양 → { c 무게중심, ms 상자마다의 무게 몫, thin 가장 얇은 데 } */,
    CORDS = new WeakMap() /* 모양 → 끈으로 쓸 때의 가닥 */;
  const mat = (o, i) => truth.mats[things.form(o.k).parts[i]?.mat ?? kinds[o.kind].mat] ?? {};
  const inner = (k) => {
    const f = things.form(k);
    let g = FORM.get(f);
    if (!g) {
      const o = things.of(k),
        ms = f.boxes.map((b, i) => {
          const p = f.parts[i];
          return 8 * b.h[0] * b.h[1] * b.h[2] * (p.rod ? 0.785398 : 1) * (p.fill ?? 1) * (mat(o, i).dens ?? 1000);
        }),
        all = ms.reduce((a, b) => a + b, 0) || 1;
      g = { ms, c: [0, 1, 2].map((n) => f.boxes.reduce((s, b, i) => s + b.c[n] * ms[i], 0) / all), thin: Math.min(...f.boxes.map((b) => Math.min(...b.h))) };
      FORM.set(f, g);
    }
    return g;
  };
  // 세계의 상자들. 둥근 막대인지도 함께
  const boxes = (k) => {
    const f = things.form(k);
    return things.boxes(k, time.now()).map((b, i) => ({ ...b, round: !!f.parts[i]?.rod, i }));
  };
  // 이것에 딸려 함께 누르는 무게. 위에 얹힌 것은 저마다 따로 센다
  const load = (k) => {
    let n = things.kg(k);
    for (const o of things.kept(k)) if (o.at.on === undefined && o.at.hung === undefined) n += things.load(o.k) / (o.at.hand?.length || 1);
    return n;
  };
  // 늘어놓는 차례를 정하는 열쇠. 자리만으로는 갓 갈라진 두 조각이 갈리지 않으므로 모양과 상태와 빠르기까지 넣는다. 번호는 넣지 않는다
  const named = (k, t = time.now()) => {
    const o = things.of(k),
      w = things.at(k, t);
    return JSON.stringify([w.p, o.kind, w.q, o.n, o.at.go ?? 0, o.shape ?? 0, o.s, o.marks ?? 0]);
  };
  // 제 무게를 밑으로 보내는 것만 함께 센다. 걸리거나 달린 것은 매달린 데가 버티는 동안 끄떡없는 데이고, 못 버티면 받침의 법칙이 떼어 낸다
  /* 묽은 것은 얹혀 있지 못하고 흘러내린다(puddle) */ const rests = (k) => things.lies(k) && (things.visc(k) === undefined || joins.of(k).length > 0);
  // 땅에 닿은 데. 흙에 얼마나 깊이 박혔나는 모양과 지금 땅에서 센다
  const soil = (B) => {
    const L = [];
    for (const b of B) {
      const g = grounded(b, ground.y);
      if (g) L.push({ ...g, b });
    }
    return L;
  };
  // 얹힌 것이 지금도 제 밑의 것에 얹혀 있나. 밑의 것이 놓였든 들렸든 걷든 같다: 위를 보는 데에 닿았고, 그 데가 문질림보다 덜 기울었다
  const rides = (k) => {
    const on = things.of(k).at.on,
      u = grips(k, on);
    return boxes(k).some((b) =>
      boxes(on).some((c) => {
        const t = touch(b, c);
        return t && (t.d > -NEAR || t.n[1] > 0.95) && t.n[1] * Math.sqrt(1 + u * u) >= 1;
      }),
    );
  };
  // 물건 k 의 i 째 조각의 겉의 재질과, 그것이 지금 버티는 세기
  const skin = (k, i = 0) => truth.mats[truth.kinds[things.of(k).kind]?.rind?.mat] ?? mat(things.of(k), i);
  const now = (k, i, how) => nowOf(skin(k, i), things.of(k).s, how);
  // 겉 하나(0-kernel/rub.js). 0 이면 p 에 있는 땅이다. 흙은 붙들 만큼(가득의 셋에 하나)까지는 물을 속에 두고, 그 위의 물이 겉에 나온다. 성기게 쌓인 것은 사이의 빈 데가 다 틈이다
  const face = (k, p) => {
    const m = k ? skin(k) : (truth.mats[truth.ground.mat] ?? {}),
      c = !k && p ? ground.cellOf(p[0], p[2]) : -1,
      wet = k ? (things.of(k).s.wet ?? 0) : c < 0 ? 0 : ground.runny(c) ? 1 : Math.max(0, (3 * ground.damp(c) - 1) / 2),
      sip = (m.sip ?? 0) * (m.dens ?? 0);
    return { r: (k ? truth.kinds[things.of(k).kind]?.rub : undefined) ?? m.rub ?? PLAIN, room: m.pile ? 1000 * (1 - m.dens / m.pile.solid) : sip, water: wet * sip };
  };
  // 둘이 서로 미끄러지기까지 버티는 힘 ÷ 누르는 힘. b 가 0이면 p 에 있는 땅
  const grips = (a, b, p) => gripsOf(face(a, p), face(b, p));
  // 거기서 부딪히거나 박힌 것을 받는 땅이나 물 { hard, dens, stiff, deep, kind }. sea 면 고인 물. 다진 길과 갈아엎은 밭과 모래는 저마다 단단하고, 젖으면 무르고, 한 번 뒤집힌 흙은 훨씬 무르다
  const bed = (p, sea) => {
    const c = p ? ground.cellOf(p[0], p[2]) : -1,
      w = sea && c >= 0 ? ground.pool(c) : null;
    if (w) {
      const m = truth.mats[kinds[w.kind].mat];
      return { hard: nowOf(m).hard, dens: m.dens, deep: Math.max(0.001, ground.level(p[0], p[2]) - ground.y(p[0], p[2])), kind: w.kind };
    }
    const s = c < 0 ? null : truth.ground.soils?.[ground.soil(p[0], p[2])],
      m = truth.mats[truth.ground.mat] ?? { hard: 1e6 },
      /* 물 밑은 흠뻑 젖어 있다 */ wet = !s ? (truth.ground.damp ?? 0.4) : ground.runny(c) ? 1 : ground.damp(c);
    return { hard: nowOf(s?.hard ? { ...m, hard: s.hard } : m, { wet }).hard / (c >= 0 && ground.dug(c) > 0 ? TURNED : 1), dens: ground.dens, stiff: m.stiff, deep: Infinity };
  };
  // 흙이 박힌 것을 붙드는 세기도 그 흙이 단단한 만큼이다. 적힌 grip 은 여느 풀밭(물기 0.4)의 값이다
  const earth = (p) => {
    const { hard } = bed(p);
    return { hard, grip: (truth.ground.grip * hard) / nowOf(truth.mats[truth.ground.mat] ?? {}, { wet: 0.4 }).hard };
  };
  // 땅에 박힌 것을 뽑거나 뿌리째 데려가는 데 드는 힘(N). 박히지 않았으면 0
  const root = (k) => {
    return soil(boxes(k)).reduce((n, { b, d }) => {
      if (d <= SUNK) return n;
      const round = b.round ? 1.57 : 2;
      return n + rooted({ deep: d, around: round * 2 * (Math.abs(b.v[1]) > 0.7 ? b.h[0] + b.h[2] : b.e[0] + b.e[2]), foot: 0, ...earth(b.c) }).up;
    }, 0);
  };
  // k 에 닿은 것들 [{ k 또는 0, n 저쪽이 k 를 미는 쪽, P 점들, d, b k 의 상자, r 둥근 데로 닿았나 }]. B 를 주면 거기 놓았다고 치고
  const touches = (k, B = boxes(k)) => {
    const L = [],
      lo = [1e9, 1e9, 1e9],
      hi = [-1e9, -1e9, -1e9];
    for (const b of B)
      for (let i = 0; i < 3; i++) {
        lo[i] = Math.min(lo[i], b.c[i] - b.e[i]);
        hi[i] = Math.max(hi[i], b.c[i] + b.e[i]);
      }
    for (const o of things.near([(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2], Math.sqrt((hi[0] - lo[0]) * (hi[0] - lo[0]) + (hi[2] - lo[2]) * (hi[2] - lo[2])) / 2 + TOUCH, time.now())) {
      if (o.k === k || !things.still(o.k) || (things.visc(o.k) !== undefined && !joins.of(o.k).length)) continue;
      /* 매달린 것은 제가 매달린 것을 못 받치고, 옆으로 밀면 비켜난다. 저를 묶은 끈은 이음으로 센다 */ const to = hangs.of(o.k)?.to,
        free = !things.lies(o.k);
      if (to === k || joins.of(k).some((j) => j.by.k === o.k)) continue;
      const O = boxes(o.k);
      for (const c of O) {
        if (c.c[1] - c.e[1] > hi[1] + TOUCH || c.c[1] + c.e[1] < lo[1] - TOUCH) continue;
        for (const b of B) {
          const t = touch(b, c);
          /* 반듯이 얹힌 것은 조금 떠 보여도 얹힌 것이다. 옆과 모서리는 정말 닿아야 닿은 것이다 */ if (t && (!free || t.n[1] >= LEAN) && (t.d > -NEAR || Math.abs(t.n[1]) > 0.95)) L.push({ k: o.k, ...t, b, r: b.round || c.round });
        }
      }
    }
    for (const g of soil(B)) {
      /* 땅이 보는 쪽이 다른 데는 따로 닿은 것이다. 박힌 것은 한 번만 센다 */ const W = [];
      g.P.forEach((p, i) => {
        const n = g.N[i],
          w = W.find((x) => x.n[0] * n[0] + x.n[1] * n[1] + x.n[2] * n[2] > 0.999);
        if (w) w.P.push(p);
        else W.push({ k: 0, n, P: [p], d: W.length ? Math.min(g.d, 0) : g.d, b: g.b, r: g.b.round && Math.abs(g.b.v[1]) < 0.7 });
      });
      L.push(...W);
    }
    return L;
  };
  // 물건 k 의 안쪽 자리 p 에서 가장 가까운 조각의 허리
  const waist = (k, p) => ((P) => longOf(P[spotOn(P, p).i]))(things.form(k).parts);
  // a 의 pa 와 b 의 pb 를 함께 한 번 두르는 길이(m). 굵은 끈은 제 굵기만큼 더 돌아간다
  const lap = ({ a, pa, b, pb }, rope) => [[a, pa], [b, pb]].reduce((s, [k, p]) => (k ? s + 6.283 * Math.sqrt(waist(k, p).area / 3.1416) : s), 6.283 * strand(rope).r);
  // 감은 끈이 버티는 힘과, 넘으면 끊기나 { F, snaps }(0-kernel/rub.js). 매듭을 안 지은 끝은 늘어진 나머지의 무게가 당길 뿐이다. 물 먹은 끈이 더 버티는지 덜 버티는지는 올마다 달라 모르는 값이라, 마른 겉으로 센다
  const bound = (j) => {
    const c = things.of(j.by.k) && strand(j.by.k);
    if (!c) return { F: 0, snaps: false };
    const T = j.by.pull ?? 9.8 * things.kg(j.by.k) * Math.max(0, 1 - (j.by.turns * lap(j, j.by.k)) / c.long),
      dry = (k) => face(k).r,
      L = [j.a, j.b].filter((k) => k);
    return winds({ turns: j.by.turns, T, u: L.reduce((s, k) => s + gripsOf(dry(j.by.k), dry(k)), 0) / L.length, N: c.N * now(j.by.k).left });
  };
  // 이음 하나가 버티는 힘(N)
  const cap = (j) => {
    /* 홈에 끼운 것은 둘 가운데 여린 쪽이 결을 가로질러 벌어질 때까지 버틴다 */ if (j.by.fit)
      return (j.firm ?? 1) * Math.min(...[[j.a, j.pa], [j.b, j.pb]].filter(([k]) => k && things.of(k)).map(([k, p]) => ((g, N) => (N.hold ?? 0.3 * N.hard) * g.area)(waist(k, p), now(k, 0, { grain: 0 }))));
    if (j.by.k !== undefined) return bound(j).F;
    /* 붙인 것: 붙은 넓이만큼. 버티는 세기를 모르는 재질은 단단함의 열에 셋. 잠정 */ const N = now(j.a),
      /* 이긴 덩이는 알갱이 한 톨이 아니라 서로 붙은 만큼만 단단하다 */ part = kinds[things.of(j.a).kind].flows ? Math.min(1, things.firm(j.a) / N.hard) : 1;
    return (N.hold ?? 0.3 * N.hard) * part * (j.by.area ?? 0) * (j.firm ?? 1);
  };
  // 이은 데의 반 너비(m). 이만한 지레로 비트는 힘을 버틴다
  const wide = (j) => Math.max(0.02, Math.min(0.3, inner(j.a).thin, j.b ? inner(j.b).thin : 0.3));
  // 이 다발을 비비면 어떤 가닥이 되나(0-kernel/yarn 의 twine). how { F 비비는 힘 } 또는 { r 꼬던 굵기 }. 벌써 꼬였거나 짜였거나 올이 아니면 null
  const braid = (k, how) => {
    const o = things.of(k),
      f = things.form(k),
      m = truth.mats[kinds[o.kind].mat];
    if (!m.yarn || knit(f.parts) || f.flows || o.at.twig !== undefined || f.parts.some((p) => p.cord)) return null;
    const V = f.kg / (m.pile?.solid ?? m.dens),
      t = twine({ V, L: stretch(f.parts), d: things.grain(k), shear: m.yarn.shear, rub: grips(k, k) }, how);
    return t && { ...t, V, key: `twist:${Math.round(t.r * 1e4)}` };
  };
  // 꼬던 것 { key, t 그 가닥, W 여태 비튼 일 }. 없으면 null
  const spun = (k) => {
    const w = things.of(k).s.work,
      key = w && Object.keys(w).find((n) => n.startsWith('twist:')),
      t = key && braid(k, { r: +key.slice(6) / 1e4 });
    return t ? { key, t, W: w[key] } : null;
  };
  // 이것을 끈으로 쓰면 어떤 가닥인가(0-kernel/yarn.js). 뻣뻣한 것은 감기지 않는다(null). 모양과 재질과 꼬인 만큼에서 센다
  const strand = (k) => {
    const f = things.form(k),
      o = things.of(k),
      K = kinds[o.kind],
      s = spun(k),
      how = { per: K.per, d: things.grain(k), rub: grips(k, k) };
    /* 포갠 것은 하나씩 꼬인다. 여기서 주는 것은 하나의 몫이다 */ if (s) return strandOf(f, truth.mats[K.mat], { ...how, spun: { t: s.t, part: Math.min(1, s.W / s.t.J) / Math.max(1, o.n) } });
    /* 젖은 만큼 달라지는 것은 물린 몫뿐이다 */ const at = `${o.kind} ${how.d} ${how.rub}`;
    let L = CORDS.get(f);
    if (!L) CORDS.set(f, (L = new Map()));
    if (!L.has(at)) L.set(at, strandOf(f, truth.mats[K.mat], how));
    return L.get(at);
  };
  const spot = (k, p) => {
    const w = things.at(k, time.now()),
      d = spin(w.q, p);
    return [w.p[0] + d[0], w.p[1] + d[1], w.p[2] + d[2]];
  };
  // 이어지고 얹힌 것들. 옆으로 기댄 것은 저만으로 선 것으로 보고 무리에 넣지 않는다. up 이면 저와 제 위의 것만 따라간다: 밑의 것은 끄떡없다고 알 때
  const group = (seeds, T = new Map(), up) => {
    const S = new Set(seeds.filter(rests)),
      Q = [...S];
    while (Q.length && S.size < MANY) {
      const k = Q.shift(),
        L = T.get(k) ?? touches(k),
        add = (i) => {
          if (S.has(i) || !things.of(i) || (!rests(i) && !things.of(i).at.hand)) return;
          S.add(i);
          Q.push(i);
        };
      T.set(k, L);
      for (const t of L) if (t.k && (up ? -t.n[1] : Math.abs(t.n[1])) >= LEAN) add(t.k);
      /* up 이 2면 이어진 것도 끄떡없다고 보고 이것 하나만 센다 */ if (up !== 2) for (const j of joins.of(k)) for (const i of [j.a, j.b]) if (i) add(i);
    }
    return { ks: [...S], T };
  };
  // 하중 계산에 넣을 조각과 붙든 데. ks 는 번호들. 번호의 차례가 답에 남지 않게 놓인 데로 늘어놓는다
  const frame = (ks, { T = new Map(), push = [], gone = new Set(), less = new Set() } = {}) => {
    /* 자리가 같을 때만 모양과 상태까지 본다. 차례는 named 의 차례 그대로다 */ const K = ks.length < 2 ? [...ks] : ks.map((k) => [k, JSON.stringify(things.at(k, time.now()).p)]).sort((a, b) => (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : ((x, y) => (x < y ? -1 : x > y ? 1 : a[0] - b[0]))(named(a[0]), named(b[0])))).map((x) => x[0]),
      I = new Map(K.map((k, i) => [k, i])),
      P = K.map((k) => {
        const g = inner(k),
          hang = hangs.on(k).map((o) => [things.at(o.k, time.now()).p, [0, -9.8 * things.load(o.k), 0]]);
        return { c: spot(k, g.c), kg: load(k), push: hang, ...(things.of(k).at.hand ? { fix: 1 } : {}) };
      }),
      L = [];
    for (const [k, p, F] of push) if (I.has(k)) P[I.get(k)].push.push([p, F]);
    K.forEach((k, a) => {
      const B = T.get(k) ?? touches(k);
      T.set(k, B);
      if (P[a].fix) return;
      for (const t of B) {
        /* 벌써 무너진 것은 받치지 못한다 */ if (less.has(t.k)) continue;
        const b = t.k ? (I.get(t.k) ?? -1) : -1;
        /* 두 조각의 닿은 데는 한 번만 */ if (b >= 0 && b < a) continue;
        const mu = grips(k, t.k, t.P[0]);
        for (const p of t.P) L.push({ a, b, p, n: t.n, kind: 'lean', mu, part: t.P.length, ...(t.r ? { roll: 1 } : {}), of: t.k });
        if (!t.k && t.d > SUNK) {
          const x = t.b,
            /* 땅의 겉을 지나는 데에서 밑으로 깊이의 열에 넷. 흙이 붙드는 가운데다. 옛 strain.js */ y = ground.y(x.c[0], x.c[2]) - 0.4 * t.d,
            side = Math.abs(x.v[1]) > 0.7 || x.round ? 2 * (x.h[0] + x.h[2]) : 2 * (x.e[0] + x.e[2]);
          L.push({ a, b: -1, p: [x.c[0], y, x.c[2]], kind: 'root', r: t.d, cap: rooted({ deep: t.d, around: x.round ? 1.57 * side : 2 * side, foot: x.round ? 3.14 * x.h[0] * x.h[0] : 4 * x.e[0] * x.e[2], ...earth(x.c) }), deep: t.d });
        }
      }
    });
    const seen = new Set();
    for (const k of K)
      for (const j of joins.of(k)) {
        if (seen.has(j.i) || gone.has(j.i)) continue;
        seen.add(j.i);
        if (less.has(j.a) || less.has(j.b)) continue;
        /* 둘 가운데 하나만 무리에 있으면 다른 쪽은 끄떡없는 것으로 본다 */ const [a, b] = I.has(j.a) ? [I.get(j.a), j.b ? (I.get(j.b) ?? -1) : -1] : [I.get(j.b), -1];
        const pa = spot(j.a, j.pa),
          pb = j.b ? spot(j.b, j.pb) : j.pb;
        L.push({ a, b, p: [(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2, (pa[2] + pb[2]) / 2], kind: 'tie', cap: cap(j), r: wide(j), i: j.i });
      }
    return { K, P, L };
  };
  // k 를 세계의 (p, q)에 놓으면 무엇에서 잰 자리로 적나. 하나가 받치면 그것, 여럿이 받치면 그것들이 함께 딛고 있는 것이나 그 가운데 밑의 것, 없거나 이어져 있으면 땅. 사람의 몸도 받친다
  const seat = (k, p, q) => {
    const t = time.now();
    if (joins.of(k).length) return things.seat(0, p, q, t);
    const f = things.form(k),
      B = f.boxes.map((b, i) => ({ ...moved(b, p, q), round: !!f.parts[i]?.rod, i })),
      U = [...new Set(touches(k, B).filter((x) => x.n[1] >= LEAN).map((x) => x.k))];
    const X = U.filter((i) => i);
    if (!X.length) return things.seat(0, p, q, t);
    const up = (i) => {
        const L = [i];
        for (let j = things.of(i).at.on; j !== undefined; j = things.of(j).at.on) L.push(j);
        return L;
      },
      /* 저에게서 잰 것으로 저를 잴 수는 없다: 자루에 걸쳐 누운 사람에게 그 자루가 도로 기댄 때 */ [a = [], ...rest] = X.map(up).filter((L) => !L.includes(k)),
      base = a.find((i) => rest.every((L) => L.includes(i)));
    /* 땅에도 닿았으면, 무게중심이 그 위에 있을 때만 그것에 얹힌 것이다: 화로에 걸친 장작은 화로의 것이고, 돌에 한 끝만 걸친 통나무는 땅의 것이다 */ if (base !== undefined && U.includes(0)) {
      const d = spin(q ?? [0, 0, 0, 1], inner(k).c),
        c = [p[0] + d[0], p[2] + d[2]],
        L = things.boxes(base, t);
      if (![0, 2].every((n, i) => c[i] > Math.min(...L.map((b) => b.c[n] - b.e[n])) && c[i] < Math.max(...L.map((b) => b.c[n] + b.e[n])))) return things.seat(0, p, q, t);
    }
    return things.seat(base ?? 0, p, q, t);
  };
  // 이 사람이 쉬었을 때 두 손으로 들 수 있는 무게(kg)
  const lift = (who) => (FULL * able(bodies.of(who))) / 9.8;
  // 지금 손에 남은 힘(kg). 버티던 팔은 지친 만큼 못 든다
  const grasp = (who) => (FULL * might(bodies.of(who))) / 9.8;
  // 이 사람의 손이 받치고 있는 무게(kg). 여럿이 들면 힘만큼 나누고, 한쪽 끝이 땅에 끌리면 땅이 반을 받친다. 잠정
  const bearing = (who) =>
    things.held(who).reduce((s, o) => {
      const all = o.at.hand.reduce((n, h) => n + lift(h), 0);
      return s + (all > 0 ? (things.load(o.k) * lift(who)) / all / (o.at.low ? 2 : 1) : 0);
    }, 0);
  // 쥔 이들이 이것을 어떻게 드나. 반듯이 들면 {}, 힘은 되지만 무게중심이 쥔 데들 사이에 없어 한쪽 끝이 처지면 { low 그 끝 }, 힘이 모자라면 null
  // 손은 드는 만큼 누를 수도 있다. 두 손을 벌려 쥔 만큼은 혼자서도 비트는 힘을 버틴다
  const heave = (k) => {
    const { hand, g } = things.of(k).at,
      W = things.load(k);
    if (hand.reduce((s, h) => s + grasp(h), 0) < W - Math.min(0.01, W / 2)) return null;
    if (!g) return {};
    const f = things.form(k),
      c = inner(k).c,
      q = things.at(k, time.now()).q,
      up = spin([-q[0], -q[1], -q[2], q[3]], [0, 1, 0]),
      n = [0, 1, 2].filter((i) => Math.abs(up[i]) < 0.7).sort((i, j) => f.hi[j] - f.lo[j] - f.hi[i] + f.lo[i])[0],
      /* 손마다 [잰 점, 버티는 힘] */ L = g.flatMap(([h, p]) => [-1, 1].map((s) => [p[n] + s * APART * bodies.of(h).tall, grasp(h) / 2])),
      /* 무게를 다 들면서 한쪽으로 가장 멀리 버틸 수 있는 데 */ most = (side) => {
        let left = W + L.reduce((s, x) => s + x[1], 0),
          m = 0;
        for (const [p, F] of [...L].sort((a, b) => (b[0] - a[0]) * side)) {
          const x = Math.min(2 * F, left);
          left -= x;
          m += p * (x - F);
        }
        return m / W;
      };
    const end = c[n] > most(1) ? f.hi[n] : c[n] < most(-1) ? f.lo[n] : null;
    return end === null ? {} : { low: [0, 1, 2].map((i) => Math.round(1e3 * (i === n ? end : c[i] - up[i] * inner(k).thin)) / 1e3) };
  };
  // 묶이거나 박힌 것, 두 데에 걸친 것을 p 에서 dir 로 칠 때 통째로 휘는 뻣뻣함(N/m). 덩이는 안 휜다(Infinity). 그쪽을 막는 것이 없어 밀려나거나 한쪽이 들리면 0
  const flex = (k, p, dir, L = touches(k)) => {
    if (!joins.of(k).length && !L.some((x) => !x.k && x.d > 0.08)) return braced(k, p, dir, L);
    const f = things.form(k),
      { stiff } = mat(things.of(k), 0),
      [th, mid] = [...f.boxes[0].h].sort((a, b) => a - b);
    if (!stiff) return Infinity;
    if (f.parts[0].rod) return springOf({ stiff, r: f.parts[0].r, l: longOf(f.parts[0]).l, post: joins.of(k).length < 2 });
    /* 판은 가운데가 휜다 */ return mid > 3 * th ? plateOf({ stiff, th: 2 * th, span: mid }) : Infinity;
  };
  // 놓인 것: 그 쪽을 막는 받침들이 맞은 데를 둘러싸고 있을 때만 버틴다. 재는 것은 친 쪽을 가로지르는 두 축이다: 선 것을 위에서 치면 긴 축은 눌리기만 한다
  const braced = (k, p, dir, L) => {
    const f = things.form(k),
      w = things.at(k, time.now()),
      b = things.boxes(k, time.now())[0],
      S = L.filter((t) => t.n[0] * dir[0] + t.n[1] * dir[1] + t.n[2] * dir[2] < -0.3).flatMap((t) => {
        /* 땅에 선 둥근 것은 네 점(ROUND)만 짚었지만 가장자리까지 닿아 있다 */ if (t.k || t.r || !t.b.round) return t.P;
        const c = t.b.v[1] > 0 ? -t.b.h[1] : t.b.h[1];
        return t.P.map((p) => p.map((v, i) => ((m) => m + (v - m) / ROUND)(t.b.c[i] + c * t.b.v[i])));
      });
    if (!S.length) return 0;
    const X = [b.u, b.v, b.w].map((v, i) => ({ v, h: b.h[i], n: Math.abs(v[0] * dir[0] + v[1] * dir[1] + v[2] * dir[2]) })).sort((x, y) => y.n - x.n),
      side = X.slice(1).map((x) => {
        const s = (q) => q.reduce((n, v, i) => n + (v - w.p[i]) * x.v[i], 0),
          at = s(p),
          V = S.map(s);
        return { h: x.h, a: at - Math.min(...V), b: Math.max(...V) - at };
      });
    if (side.some((x) => x.a < -0.01 || x.b < -0.01)) return 0;
    /* 땅에 통째로 누운 것은 맞은 데의 바로 밑도 땅이다. 짚어 본 점들 사이가 비어 있는 것이 아니다 */ if (dir[1] < -0.3 && (ground.y(p[0], p[2]) ?? -Infinity) > b.c[1] - b.e[1] - 0.01) return Infinity;
    const m = mat(things.of(k), 0),
      long = side[0].h >= side[1].h ? side[0] : side[1],
      wide = side[0].h + side[1].h - long.h,
      /* 맞은 데에서 가장 가까운 받침까지. 바로 밑이 받쳐진 것은 안 휜다 */ s = (q) => q.reduce((n, v, i) => n + (v - p[i]) * (long === side[0] ? X[1] : X[2]).v[i], 0),
      V = S.map(s),
      a = Math.min(...V.map((v) => (v <= 0.01 ? Math.max(0, -v) : Infinity))),
      c = Math.min(...V.map((v) => (v >= -0.01 ? Math.max(0, v) : Infinity)));
    return !m.stiff || long.h < 3 * X[0].h || !(a * c > 0) ? Infinity : spanOf({ stiff: m.stiff, r: f.parts[0].r, wide, th: X[0].h, a, b: c });
  };
  // k 의 p 를 dir 로 누르면 그 힘이 이어서 가는 데: 바로 뒤에 닿은 것의 번호, 땅이면 0, 비었으면 undefined
  const behind = (k, p, dir) => {
    const over = (t) => [0, 1, 2].every((n) => Math.abs(dir[n]) > LEAN || (p[n] > Math.min(...t.P.map((q) => q[n])) - 0.02 && p[n] < Math.max(...t.P.map((q) => q[n])) + 0.02)),
      L = touches(k).filter((t) => t.n[0] * dir[0] + t.n[1] * dir[1] + t.n[2] * dir[2] < -LEAN),
      /* 가까운 것이 먼저다. 땅은 짚어 본 점 사이도 땅이다 */ t = L.filter((x) => x.k && over(x)).sort((a, b) => b.n[0] * dir[0] + b.n[1] * dir[1] + b.n[2] * dir[2] - a.n[0] * dir[0] - a.n[1] * dir[1] - a.n[2] * dir[2] || a.d - b.d)[0];
    return t ? t.k : L.some((x) => !x.k) ? 0 : undefined;
  };
  // i 를 떠받치는 것들의 번호(땅은 0). U 그 밑에 닿은 데. 그것 없이도 나머지가 무게중심을 둘러싸고 있으면 스친 것이지 떠받치는 것이 아니다. 저마다 없어도 되면 다 함께 나눠 받친다
  const bears = (i, U) => {
    const S = [...new Set(U.map((x) => x.k))];
    if (S.length < 2) return S;
    const c = spot(i, inner(i).c),
      L = S.filter((k) => {
        const P = U.filter((x) => x.k !== k).flatMap((x) => x.P.map((p) => [p[0], p[2]]));
        return !(P.length > 2 && apart(hull(P), c[0], c[2]) < 0);
      });
    return L.length ? L : S;
  };
  // 그것이 밑을 누르는 무게(kg): 저와 지닌 것, 그리고 위에 얹힌 것마다 그 무게를 떠받치는 수로 나눈 몫. had 이 셈에서 벌써 센 것, near 닿은 데(부른 쪽이 붙들어 둔 것이 있으면 그것), more 이만큼 무거워지기 앞으로 친다(번호 → kg)
  const weighs = (k, had = new Map(), near = touches, more) => {
    if (had.has(k)) return had.get(k);
    /* 서로 기댄 것은 저를 도로 싣지 않는다 */ had.set(k, 0);
    const up = [...new Set(near(k).filter((x) => x.k && x.n[1] < -LEAN).map((x) => x.k))].flatMap((i) => ((S) => (S.includes(k) ? [weighs(i, had, near, more) / S.length] : []))(bears(i, near(i).filter((x) => x.n[1] > LEAN && /* 서로 저쪽이 밑이라고 하는 것은 겹쳐 있을 뿐 받치는 것이 아니다 */ !(x.k && near(x.k).some((z) => z.k === i && z.n[1] > LEAN)))))),
      v = load(k) - (more?.get(k) ?? 0) + up.sort((a, b) => a - b).reduce((s, x) => s + x, 0);
    had.set(k, v);
    return v;
  };
  // 이것을 위에서 누르는 무게(kg)
  const burden = (k, had, near, more) => weighs(k, had, near, more) - load(k) + (more?.get(k) ?? 0);
  // 그리 칠 때 가장 셀 때의 힘(N). E 삼켜야 할 세기(J)
  const jolt = (E, k) => Math.sqrt(2 * E * (k === Infinity ? FIRM : 1 / (1 / PRESS + 1 / k)));
  return { flex, jolt, behind, named, rides, skin, now, bed, earth, root, seat, lift, grasp, bearing, heave, burden, weighs, mass: load, touches, group, frame, cap, bound, lap, wide, strand, braid, spun, inner, spot, boxes, face, grips, mat };
};
