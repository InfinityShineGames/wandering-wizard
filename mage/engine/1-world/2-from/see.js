// 어느 눈에서 무엇이 얼마나 보이나, 그 자리는 얼마나 밝은가. who 는 보는 몸이다: 제 몸과 제가 쥔 것은 제 눈을 가리지 않는다
// 가리는 것은 from.between 하나에 묻는다. 물건도 사람도 땅도, 큰 것도 작은 것도, 성긴 것도 같은 셈이다
// 같은 데서 여러 번 둘러보므로, 눈의 자리마다 땅의 칸과 처음 표의 것들은 한 번만 세고, 그 눈길을 스친 것이 있을 때만 그 눈길만 다시 센다
import { bright, catches, crosses, looks, points, floorCells, upto, walled, FAR, NEED } from '../../0-kernel/sight.js';
import { spin } from '../../0-kernel/shape.js';
import { cellOf, floorsOf } from '../../0-kernel/path.js';
const /* 자리를 붙들어 두는 눈의 수. 넘으면 버리고 다시 센다. 답은 그대로다 */ KEEP = 200,
  /* 바뀐 것이 이보다 많으면 고치느니 다시 센다. 답은 그대로다 */ MANY = 300,
  /* 불꽃이 눈에 차지하는 넓이(㎡). 밝기의 식(0.3 + 거리²)이 치는 만큼이다 */ FLAME = 0.3;
const gap = (a, b) => Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]) + (a[2] - b[2]) * (a[2] - b[2]));
export const make = ({ things, ground, between, walls, covers, first, light, fires }) => {
  let EYES = new Map(),
    LIT = new Map(),
    at = -1,
    dark = -1,
    flames = null,
    last = null /* 마지막으로 물은 바닥 */;
  const { N, NN, C: CELL, at: cellAt, spot, mid, level, beside } = floorCells(ground.half, ground.y);
  // 보는 이와 그가 쥐고 진 것
  const own = (who) => (who === undefined ? [] : [who, ...things.kept(who).map((o) => o.k)]),
    /* 포기에 달린 것은 땅에 묻혀 있어도 보인다. 틀린 줄이다: 덩굴을 보고 그 밑에 무엇이 달렸는지 짐작하는 길이 마음에 없어서 둔다. 그 길이 서면 지운다. 잠정 */ root = (twig) => (twig ? [0] : []);
  // 그 칸의 가운데에서 디딜 면들 [[층, 높이]]. 땅은 0층이고, 한 층에 여럿이면 가장 높은 것
  const decks = (c) => {
    const [x, z] = mid(c),
      M = new Map(),
      g = ground.y(x, z);
    if (g === null) return M;
    const w = walls(),
      q = cellOf(w, x, z);
    if (q >= 0) for (const h of floorsOf(w, q)) if (level(c, h) > 0) M.set(level(c, h), h);
    return M;
  };
  /* 불빛은 사이에 있는 것에 가린 만큼 준다. 저를 담은 화덕에는 안 막힌다. 너무 여려 보탬이 안 되는 것은 뺀다. 움직이는 몸의 그늘은 아직 안 센다 */ const shines = (f, q) => {
    const x = f.p[0] - q[0],
      y = f.p[1] - q[1],
      z = f.p[2] - q[2],
      n = 0.3 + x * x + z * z;
    return f.W / (4000 * n) > 0.004 ? f.W * between.passes(q, [f.p[0], f.p[1] + 0.1, f.p[2]], { sky: FLAME / (n + y * y), but: f.of, till: 0.98, only: 'still' }) : 0;
  };
  const glow = (q, t) =>
    bright(
      {
        sky: light(t),
        fires: fires().flatMap((f) => {
          const W = shines(f, q);
          return W ? [{ p: f.p, W }] : [];
        }),
      },
      q,
      1 - covers(q),
    );
  // 이 칸의 밝기. 둘러본 사람에게 보내는 밝기와 물건이 보이는지를 가르는 밝기가 같은 값이어야, 마음이 「보였어야 하는데 없다」를 틀리지 않는다
  // 분이 바뀌거나 막는 것이나 불이 바뀌면 다시 센다. 그 분의 첫 초의 하늘로 센다: 누가 먼저 보았는지에 달리지 않게
  const cell = (c, t) => {
    const m = Math.floor(t / 60),
      f = fires();
    if (m !== at || dark !== between.changed() || flames !== f) {
      LIT = new Map();
      at = m;
      dark = between.changed();
      flames = f;
    }
    let v = LIT.get(c);
    if (v === undefined) {
      const [x, z] = mid(c),
        s = Math.floor(c / NN),
        g = ground.y(x, z) ?? 0;
      v = glow([x, (s ? (decks(c % NN).get(s) ?? /* 칸의 가운데에 바닥이 없으면 그 층의 가운데 높이에서 */ g + 2 * s + 0.7) : g) + 0.3, z], m * 60);
      LIT.set(c, v);
    }
    return v;
  };
  // 이 점의 밝기
  const lit = (p, t) => {
    const c = spot(p);
    return c < 0 ? glow(p, Math.floor(t / 60) * 60) : cell(c, t);
  };
  const ok = (r, b) => catches(r, 1, b);
  // 이 상자들에서 눈이 가는 점들 [{ p, d 거리, sky 그것이 눈에 차지하는 넓이, till 그것의 겉 }]. 환해도 못 볼 만큼 먼 점은 뺀다
  const spots = (eye, L, wide) => {
    const big = L.reduce((a, b) => (b.h[0] * b.h[1] * b.h[2] > a.h[0] * a.h[1] * a.h[2] ? b : a));
    return points(L).flatMap((p) => {
      const d = gap(p, eye);
      return d * NEED < wide ? [{ p, d: Math.max(0.2, d), sky: looks(big, d ? [(p[0] - eye[0]) / d, (p[1] - eye[1]) / d, (p[2] - eye[2]) / d] : [0, 1, 0]) / Math.max(0.04, d * d), till: upto(L, eye, p) }] : [];
    });
  };
  // 그것이 얼마나 보이나: 거리 ÷ 보이는 크기. 반쯤 가린 것은 그만큼 작은 것과 같다(여린 것은 넓어야 보인다, 리코). 가장 잘 보이는 점으로. 다 가렸으면 null
  const seen = (eye, L, wide, but) => {
    let best = null;
    for (const o of spots(eye, L, wide)) {
      const s = between.passes(eye, o.p, { ...o, but }),
        r = s && o.d / (wide * Math.sqrt(s));
      if (s && (!best || r < best.r)) best = { p: o.p, r };
      if (s === 1) break;
    }
    return best;
  };
  // 제 눈의 자리에서 멈춰 있는 것만으로 센 것 { cells 보이는 바닥 칸, lit 밝기를 아는 칸, items [{ i, wide, P 점마다 { p, d, s 남는 몫 } }] }. 처음 표의 것은 표의 자리로 세므로, 그사이 들렸다 돌아와도 같다
  const fixed = (eye, who) => {
    const key = who + ' ' + eye.join(),
      now = between.changed(),
      N1 = first.now(),
      ask = (o) => between.passes(eye, o.p, { ...o, but: o.i === undefined ? who : [who, N1.get(o.i), ...root(first.table[o.at].hung)], only: 'still' });
    let E = EYES.get(key);
    if (E && E.now !== now) {
      const L = between.since(E.now);
      if (!L || L.length > MANY) E = null;
      else {
        let any = false;
        for (const o of E.rays)
          if (L.some((b) => crosses(b, eye, o.p))) {
            const s = ask(o);
            if (s !== o.s) any = true;
            o.s = s;
          }
        E.now = now;
        if (any) sum(E);
      }
    }
    if (E) return E;
    if (EYES.size > KEEP) EYES = new Map();
    const rays = [],
      items = [],
      R = Math.ceil(FAR / CELL),
      c0 = cellAt(eye[0], eye[2]),
      i0 = c0 % N,
      j0 = Math.floor(c0 / N),
      /* 바닥 한 칸이 눈에 차지하는 넓이 */ tile = (c, p) => {
        const d = Math.max(0.2, gap(p, eye));
        rays.push({ c, p, d, sky: (CELL * CELL * Math.abs(eye[1] - p[1])) / (d * d * d), till: 0.999 });
      };
    for (let j = Math.max(0, j0 - R); j <= Math.min(N - 1, j0 + R); j++)
      for (let i = Math.max(0, i0 - R); i <= Math.min(N - 1, i0 + R); i++) {
        const c = j * N + i,
          [x, z] = mid(c),
          g = ground.y(x, z);
        if (g === null || (x - eye[0]) * (x - eye[0]) + (z - eye[2]) * (z - eye[2]) >= FAR * FAR) continue;
        tile(c, [x, g + 0.05, z]);
        for (const [s, h] of decks(c)) tile(c + NN * s, [x, h + 0.05, z]);
      }
    first.table.forEach((o, at) => {
      if ((o.p[0] - eye[0]) * (o.p[0] - eye[0]) + (o.p[2] - eye[2]) * (o.p[2] - eye[2]) > (o.wide / NEED + 3) * (o.wide / NEED + 3)) return;
      const P = spots(eye, o.boxes, o.wide).map((q) => ({ ...q, i: o.i, at }));
      if (!P.length) return;
      items.push({ i: o.i, wide: o.wide, P });
      rays.push(...P);
    });
    for (const o of rays) o.s = ask(o);
    EYES.set(key, (E = { now, rays, items }));
    return sum(E);
  };
  const sum = (E) => {
    E.cells = E.rays.filter((o) => o.c !== undefined && o.s && CELL * Math.sqrt(o.s) > NEED * o.d);
    E.lit = new Set(E.cells.flatMap((o) => beside(o.c)));
    return E;
  };
  return {
    N,
    lit,
    // 거기 있는 이만한 것(m)이나 거기서 난 이만한 일이 보이나. 물건으로 적히지 않은 것(난 일, 포기)도 물건과 같은 셈이다
    at: (eye, p, size, t, who) => {
      const d = Math.max(0.2, gap(p, eye));
      return size > 0 && d * NEED < size && catches(d, size * Math.sqrt(between.passes(eye, p, { sky: (size * size) / (d * d), but: own(who), inside: 1 })), lit(p, t));
    },
    // 이 눈에서 지금 보이는 바닥 칸과 밝기 [칸, 밝기]. 바닥은 안 보여도 바로 곁이 보이는 칸은 얼마나 어두운 데인지는 안다 [칸, 밝기, 0]
    floor: (eye, t, who) => {
      /* 한 사람의 여러 감각이 한 초에 거듭 묻는다 */ const key = who + ' ' + eye.join() + ' ' + t + ' ' + between.turns(),
        fire = fires();
      if (last && last[0] === key && last[1] === fire) return last[2];
      const f = fixed(eye, who),
        S = new Set(),
        L = [],
        but = own(who);
      for (const o of f.cells) {
        if (between.stirs() && CELL * Math.sqrt(o.s * between.passes(eye, o.p, { ...o, but, only: 'stir' })) <= NEED * o.d) continue;
        S.add(o.c);
        L.push([o.c, cell(o.c, t)]);
      }
      L.push(...[...f.lit].filter((c) => !S.has(c)).map((c) => [c, cell(c, t), 0]));
      last = [key, fire, L];
      return L;
    },
    // 처음 그대로인 것 가운데 보이는 것 [번호, 처음 표의 몇째]
    still: (eye, t, who) => {
      const N = first.now(),
        L = [],
        but = own(who),
        stirs = between.stirs();
      for (const { i, wide, P } of fixed(eye, who).items) {
        if (!N.has(i)) continue;
        for (const o of P) {
          const sees = (s) => s > 0 && ok(o.d / (wide * Math.sqrt(s)), lit(o.p, t));
          if (!sees(o.s) || (stirs && !sees(o.s * between.passes(eye, o.p, { sky: o.sky, till: o.till, but, only: 'stir' })))) continue;
          L.push([N.get(i), i]);
          break;
        }
      }
      return L;
    },
    // 그 밖의 것 하나
    sees: (eye, k, t, who) => {
      const v = seen(eye, things.boxes(k, t), things.form(k).wide, [k, ...own(who), ...root(things.of(k).at.twig !== undefined)]);
      return !!v && ok(v.r, lit(v.p, t));
    },
    // 처음 표의 몇째가 이 눈에서 얼마나 보이나: 거리 ÷ 보이는 크기. 다 가렸으면 null. 사람이 서기 앞에 묻는다
    shown: (eye, L, wide, i) => seen(eye, L, wide, [first.now().get(i), ...root(first.table.find((o) => o.i === i)?.hung)])?.r ?? null,
    // 그릇의 입이 어디인가. 냄새는 여기로 나온다
    mouth: (k, t) => {
      const c = things.cave(k),
        w = things.at(k, t);
      return c?.at ? spin(w.q, c.rim).map((v, i) => v + w.p[i]) : w.p;
    },
    // 그릇 속이 보이나. 속의 것은 바닥부터 차오르고, 그 낯의 가운데와 눈에서 먼 쪽과 옆이 입을 지나 보여야 한다. 안 보이면 null, 보이면 { d 낯까지, size 낯의 너비, b 밝기 }
    // bow 허리를 굽히면 눈이 [앞으로, 아래로] 가는 만큼(m). 손이 허리를 굽혀 닿듯이 눈도 굽혀 들여다본다
    into: (at, k, t, bow, who) => {
      const c = things.cave(k);
      if (!c?.at) return null;
      const w = things.at(k, t),
        L = things.boxes(k, t),
        m = spin(w.q, c.rim),
        full = things.in(k).reduce((s, o) => s + things.bulk(o.k, o.n), 0),
        p = [w.p[0] + m[0], w.p[1] + c.low + (c.top - c.low) * Math.min(1, full / c.L) + 0.002, w.p[2] + m[2]],
        r = Math.min(c.half[0], c.half[1]),
        x = p[0] - at[0],
        z = p[2] - at[2],
        n = Math.sqrt(x * x + z * z) || 1,
        f = (0.8 * r) / n,
        go = bow ? Math.min(1, bow[0] / n) : 0;
      for (const eye of bow ? [at, [at[0] + x * go, at[1] - bow[1], at[2] + z * go]] : [at])
        for (const [a, b] of [[0, 0], [x, z], [z, -x], [-z, x]]) {
          const q = [p[0] + a * f, p[1], p[2] + b * f],
            d = gap(p, eye);
          if (walled(L, eye, q)) continue;
          const s = between.passes(eye, q, { sky: (4 * r * r * Math.abs(eye[1] - p[1])) / Math.max(0.008, d * d * d), but: [k, ...things.in(k).map((o) => o.k), ...own(who)], till: upto(L, eye, q) });
          if (s) return { d, size: 2 * r * Math.sqrt(s), b: lit(p, t) };
        }
      return null;
    },
  };
};
