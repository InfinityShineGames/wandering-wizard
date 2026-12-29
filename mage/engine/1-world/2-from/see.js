// 어느 눈에서 무엇이 얼마나 보이나, 그 자리는 얼마나 밝은가. who 는 보는 몸이다: 제 몸과 제가 쥔 것은 제 눈을 가리지 않는다
// 가리는 것은 from.between 하나에 묻는다. 물건도 사람도 땅도, 큰 것도 작은 것도, 성긴 것도 같은 셈이다
// 같은 데서 여러 번 둘러보므로, 눈의 자리마다 땅의 칸과 처음 표의 것들은 한 번만 세고, 그 눈길을 스친 것이 있을 때만 그 눈길만 다시 센다
import { catches, crosses, looks, points, floorCells, upto, walled, FAR, NEED } from '../../0-kernel/sight.js';
import { eyes, hazy, luxOf } from '../../0-kernel/light.js';
import { heaped, spin } from '../../0-kernel/shape.js';
import { cellOf, floorsOf } from '../../0-kernel/path.js';
const /* 자리를 붙들어 두는 눈의 수. 넘으면 버리고 다시 센다. 답은 그대로다 */ KEEP = 200,
  /* 바뀐 것이 이보다 많으면 고치느니 다시 센다. 답은 그대로다 */ MANY = 300;
const gap = (a, b) => Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]) + (a[2] - b[2]) * (a[2] - b[2]));
export const make = ({ things, ground, between, walls, first, light, fog }) => {
  const AT = new Map(first.table.map((o) => [o.i, o]));
  let EYES = new Map(),
    last = null /* 마지막으로 물은 바닥 */;
  const { N, NN, C: CELL, at: cellAt, spot, mid, level, beside } = floorCells(ground.half, ground.y);
  // 이것이 눈에 띄는 너비(m). 낱개로는 안 보일 콩도 한 더미면 더미만큼 보인다. 흐르는 것의 모양은 이미 그 양만 하다
  const broad = (k) => ((o, f) => (f.flows ? f.wide : heaped(f.wide, f.bulk / 1000, o.n)))(things.of(k), things.form(k));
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
  // 이 칸의 밝기를 눈이 느끼는 만큼 0 ~ 1. 둘러본 사람에게 보내는 밝기와 물건이 보이는지를 가르는 밝기가 같은 값이어야, 마음이 「보였어야 하는데 없다」를 틀리지 않는다
  let B = new Map() /* 칸 → 밝기. 빛의 판이 바뀌면 버린다 */,
    mark = -1,
    mist = 0;
  // 무엇을 묻든 먼저 부른다: 그 물음 하나를 답하는 동안 빛과 안개는 그대로다
  const fresh = () => {
    mist = fog();
    const s = light.stamp() + ' ' + between.turns();
    if (s === mark) return;
    mark = s;
    B = new Map();
  };
  const cell = (c) => {
    let b = B.get(c);
    if (b === undefined) B.set(c, (b = glow(c)));
    return b;
  };
  /* 밝기는 백에 하나쯤 달라야 다른 줄 안다(베버). 두 자리까지 */ const two = (b) => {
    let m = 100;
    while (b > 0 && b * m < 10) m *= 10;
    return Math.round(b * m) / m;
  };
  const glow = (c) => {
    const [x, z] = mid(c),
      s = Math.floor(c / NN),
      g = ground.y(x, z) ?? 0;
    return two(eyes(light.lux([x, (s ? (decks(c % NN).get(s) ?? /* 칸의 가운데에 바닥이 없으면 그 층의 가운데 높이에서 */ g + 2 * s + 0.7) : g) + 0.3, z])));
  };
  // 이 점의 밝기. 보이나를 가르는 데는 그 칸의 것을 쓴다
  const dim = (p) => {
    const c = spot(p);
    return c < 0 ? eyes(light.lux(p)) : cell(c);
  };
  // 눈에서 d 떨어진 p 의 이만한 것(m)이 보이나. s 사이의 것을 지나고 남는 몫, shine 그것이 스스로 내는 빛
  // 여린 것은 넓어야 보인다(리코): 가리거나 흐려서 준 만큼 작은 것과 같고, 둘레보다 밝은 만큼 큰 것과 같다
  const ok = (p, d, size, s, shine = 0) => {
    if (!(s > 0)) return false;
    const b = dim(p);
    return catches(d, size * Math.sqrt(s * hazy(mist, d) * (shine ? 1 + shine / Math.max(1e-6, luxOf(b)) : 1)), b);
  };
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
      if (s && (!best || r < best.r)) best = { p: o.p, r, s, d: o.d };
      if (s === 1) break;
    }
    return best;
  };
  // 그 바닥 칸으로 가는 눈길 [{ c 층까지의 칸, p, d, sky 눈에 차지하는 넓이, till }]. 눈이 못 미치면 없다
  const tiles = (eye, c) => {
    const [x, z] = mid(c),
      g = ground.y(x, z),
      tile = (c, y) => {
        const p = [x, y + 0.05, z],
          d = Math.max(0.2, gap(p, eye));
        return { c, p, d, sky: (CELL * CELL * Math.abs(eye[1] - p[1])) / (d * d * d), till: 0.999 };
      };
    return g === null || (x - eye[0]) * (x - eye[0]) + (z - eye[2]) * (z - eye[2]) >= FAR * FAR ? [] : [tile(c, g), ...[...decks(c)].map(([s, h]) => tile(c + NN * s, h))];
  };
  const open = (o) => o.s && CELL * Math.sqrt(o.s) > NEED * o.d;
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
      W = new Map() /* 처음 것 → 그때 눈에 띄던 너비 */,
      R = Math.ceil(FAR / CELL),
      c0 = cellAt(eye[0], eye[2]),
      i0 = c0 % N,
      j0 = Math.floor(c0 / N);
    for (let j = Math.max(0, j0 - R); j <= Math.min(N - 1, j0 + R); j++) for (let i = Math.max(0, i0 - R); i <= Math.min(N - 1, i0 + R); i++) rays.push(...tiles(eye, j * N + i));
    first.table.forEach((o, at) => {
      const wide = N1.has(o.i) ? broad(N1.get(o.i)) : o.wide;
      W.set(o.i, wide);
      if ((o.p[0] - eye[0]) * (o.p[0] - eye[0]) + (o.p[2] - eye[2]) * (o.p[2] - eye[2]) > (wide / NEED + 3) * (wide / NEED + 3)) return;
      const P = spots(eye, o.boxes, wide).map((q) => ({ ...q, i: o.i, at }));
      if (!P.length) return;
      items.push({ i: o.i, wide, P });
      rays.push(...P);
    });
    for (const o of rays) o.s = ask(o);
    EYES.set(key, (E = { now, rays, items, W }));
    return sum(E);
  };
  const sum = (E) => {
    E.cells = E.rays.filter((o) => o.c !== undefined && open(o));
    E.lit = new Set(E.cells.flatMap((o) => beside(o.c)));
    return E;
  };
  // 그것 하나가 이 눈에 보이나. 스스로 빛나는 것은 둘레보다 밝은 만큼 멀리서도 보인다
  const sees = (eye, k, t, who) => {
    fresh();
    const wide = broad(k),
      z = light.shine(k),
      v = seen(eye, things.boxes(k, t), z ? wide * Math.sqrt(1 + z / Math.max(1e-6, light.lux(eye))) : wide, [k, ...own(who), ...root(things.of(k).at.twig !== undefined)]);
    return !!v && ok(v.p, v.d, wide, v.s, z);
  };
  return {
    N,
    // 이 점이 눈에 얼마나 밝은가 0 ~ 1. 불과 이 점 사이에 선 몸의 그늘까지. who 그 점에 있는 것이나 사람: 저와 제가 쥔 것의 그늘은 안 센다
    lit: (p, t, who) => eyes(light.here(p, own(who))),
    // 거기 있는 이만한 것(m)이나 거기서 난 이만한 일이 보이나. 물건으로 적히지 않은 것(난 일, 포기)도 물건과 같은 셈이다
    at: (eye, p, size, t, who) => {
      fresh();
      const d = Math.max(0.2, gap(p, eye));
      return size > 0 && d * NEED < size && ok(p, d, size, between.passes(eye, p, { sky: (size * size) / (d * d), but: own(who), inside: 1 }));
    },
    spot: (p) => cellAt(p[0], p[2]),
    // 이 바닥 칸의 가운데 · 이것이 눈에 드는 데에 걸치나: 눈이 가는 점이 하나라도 들면 된다. by 만큼 옮겨 놓고 묻는다
    tile: (c) => (([x, z]) => [x, ground.y(x, z) ?? 0, z])(mid(c)),
    falls: (to, k, t, by = [0, 0, 0]) => points(things.boxes(k, t)).some((p) => to(p.map((v, i) => v + by[i]))),
    // 이것이 어느 바닥 칸에 있나. 눈이 가장 먼저 가는 점으로 센다. 층은 안 가른다
    cell: (k, t) => ((c) => (c < 0 ? c : c % NN))(spot(points(things.boxes(k, t))[0])),
    // 이 눈에서 지금 보이는 바닥 칸과 밝기 [칸, 밝기]. 바닥은 안 보여도 바로 곁이 보이는 칸은 얼마나 어두운 데인지는 안다 [칸, 밝기, 0]. only 를 주면 눈길이 간 그 칸들만
    floor: (eye, t, who, only) => {
      fresh();
      /* 한 사람의 여러 감각이 한 초에 거듭 묻는다 */ const key = who + ' ' + eye.join() + ' ' + t + ' ' + between.turns() + ' ' + fog() + ' ' + (only ? [...only].join() : ''),
        fire = light.lamps();
      if (last && last[0] === key && last[1] === fire) return last[2];
      const f = only ? { cells: [...only].flatMap((c) => tiles(eye, c)).filter((o) => ((o.s = between.passes(eye, o.p, { ...o, but: who, only: 'still' })), open(o))), lit: [] } : fixed(eye, who),
        S = new Set(),
        L = [],
        but = own(who);
      for (const o of f.cells) {
        if ((mist > 0 || between.stirs()) && CELL * Math.sqrt(o.s * hazy(mist, o.d) * between.passes(eye, o.p, { ...o, but, only: 'stir' })) <= NEED * o.d) continue;
        S.add(o.c);
        L.push([o.c, cell(o.c)]);
      }
      L.push(...[...f.lit].filter((c) => !S.has(c)).map((c) => [c, cell(c), 0]));
      last = [key, fire, L];
      return L;
    },
    // 처음 그대로인 것 가운데 보이는 것 [번호, 처음 표의 몇째]
    still: (eye, t, who) => {
      fresh();
      const N = first.now(),
        L = [],
        but = own(who),
        stirs = between.stirs(),
        lamps = new Set(light.lamps().map((o) => o.k));
      /* 스스로 빛나는 것은 작아도 멀리서 보인다 */ if (lamps.size) for (const [i, k] of N) if (lamps.has(k) && sees(eye, k, t, who)) L.push([k, i]);
      const E = fixed(eye, who),
        any = (P, wide) => P.some((o) => ok(o.p, o.d, wide, o.s) && (!stirs || ok(o.p, o.d, wide, o.s * between.passes(eye, o.p, { sky: o.sky, till: o.till, but, only: 'stir' }))));
      for (const { i, wide, P } of E.items) {
        const k = N.get(i);
        if (k !== undefined && !lamps.has(k) && ((b) => b <= wide && any(P, b))(broad(k))) L.push([k, i]);
      }
      /* 그사이 쌓여 더 커진 더미는 처음부터 다시 본다 */ for (const [i, k] of N) {
        if (!(things.of(k).n > 1) || lamps.has(k)) continue;
        const o = AT.get(i),
          b = broad(k);
        if (b > (E.W.get(i) ?? o.wide) && any(spots(eye, o.boxes, b).map((q) => ({ ...q, s: between.passes(eye, q.p, { ...q, but: [who, k, ...root(o.hung)], only: 'still' }) })), b)) L.push([k, i]);
      }
      return L;
    },
    // 그 밖의 것 하나
    sees,
    // 처음 표의 몇째가 이 눈에서 얼마나 보이나: 거리 ÷ 보이는 크기. 다 가렸으면 null. 사람이 서기 앞에 묻는다
    shown: (eye, L, wide, i) => ((k) => seen(eye, L, k === undefined ? wide : broad(k), [k, ...root(AT.get(i)?.hung)])?.r ?? null)(first.now().get(i)),
    broad,
    // 그릇의 입이 어디인가. 냄새는 여기로 나온다
    mouth: (k, t) => {
      const c = things.cave(k),
        w = things.at(k, t);
      return c?.at ? spin(w.q, c.rim).map((v, i) => v + w.p[i]) : w.p;
    },
    // 그릇 속이 보이나. 속의 것은 바닥부터 차오르고, 그 낯의 가운데와 눈에서 먼 쪽과 옆이 입을 지나 보여야 한다. 안 보이면 null, 보이면 { d 낯까지, size 낯의 너비, b 밝기 }
    // bow 허리를 굽히면 눈이 [앞으로, 아래로] 가는 만큼(m). 손이 허리를 굽혀 닿듯이 눈도 굽혀 들여다본다
    into: (at, k, t, bow, who) => {
      fresh();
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
          if (s) return { d, size: 2 * r * Math.sqrt(s * hazy(mist, d)), b: eyes(light.here(p, [k, ...own(who)])) };
        }
      return null;
    },
  };
};
