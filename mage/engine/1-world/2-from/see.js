// 어느 눈에서 무엇까지 막히지 않고 보이나, 그 자리는 얼마나 밝은가. 누가 보는지는 모른다
// 같은 데서 여러 번 둘러보므로, 눈의 자리마다 땅의 칸과 처음 표의 것들은 한 번만 센다. 눈길을 막는 것이 바뀌면 버린다
import { between, clear, bright, catches, points, floorCells, walled, FAR, NEED } from '../../0-kernel/sight.js';
import { spin } from '../../0-kernel/shape.js';
import { cellOf, floorsOf } from '../../0-kernel/path.js';
const /* 자리를 붙들어 두는 눈의 수. 넘으면 버리고 다시 센다. 답은 그대로다 */ KEEP = 400;
export const make = ({ things, ground, blocks, walls, rev, covers, first, light, fires }) => {
  let EYES = new Map(),
    LIT = new Map(),
    was = -1,
    at = -1,
    dark = -1,
    flames = null,
    last = null /* 마지막으로 물은 바닥 */;
  const { N, NN, C: CELL, at: cellAt, spot, mid, level, beside } = floorCells(ground.half, ground.y);
  const open = (eye, p) => clear(blocks(), eye, p);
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
  /* 불빛은 벽에 막힌다. 저를 담은 화덕에는 안 막힌다. 너무 여려 보탬이 안 되는 것은 뺀다 */ const shines = (f, q) => {
    const x = f.p[0] - q[0],
      z = f.p[2] - q[2];
    return f.W / (4000 * (0.3 + x * x + z * z)) > 0.004 && !between(blocks(), [f.p[0], f.p[1] + 0.1, f.p[2]], q, (b) => b.k === f.of, 0.98, 1);
  };
  const glow = (q, t) => bright({ sky: light(t), fires: fires().filter((f) => shines(f, q)) }, q, 1 - covers(q));
  // 이 칸의 밝기. 둘러본 사람에게 보내는 밝기와 물건이 보이는지를 가르는 밝기가 같은 값이어야, 마음이 「보였어야 하는데 없다」를 틀리지 않는다
  // 분이 바뀌거나 막는 것이나 불이 바뀌면 다시 센다. 그 분의 첫 초의 하늘로 센다: 누가 먼저 보았는지에 달리지 않게
  const cell = (c, t) => {
    const m = Math.floor(t / 60),
      f = fires();
    if (m !== at || dark !== rev() || flames !== f) {
      LIT = new Map();
      at = m;
      dark = rev();
      flames = f;
    }
    let v = LIT.get(c);
    if (v === undefined) {
      const [x, z] = mid(c),
        s = Math.floor(c / NN),
        g = ground.y(x, z) ?? 0;
      v = glow([x, (s ? (decks(c % NN).get(s) ?? g + 2 * s) : g) + 0.3, z], m * 60);
      LIT.set(c, v);
    }
    return v;
  };
  // 이 점의 밝기
  const lit = (p, t) => {
    const c = spot(p);
    return c < 0 ? glow(p, Math.floor(t / 60) * 60) : cell(c, t);
  };
  const seen = (eye, L, wide, hid) => {
    for (const p of points(L)) {
      const d = Math.sqrt((p[0] - eye[0]) * (p[0] - eye[0]) + (p[1] - eye[1]) * (p[1] - eye[1]) + (p[2] - eye[2]) * (p[2] - eye[2]));
      if (d * NEED < wide && !hid?.(p) && clear(blocks(), eye, p, L)) return { p, r: Math.max(0.2, d) / wide };
    }
    return null;
  };
  const visible = (eye, k, t, hid) => seen(eye, things.boxes(k, t), things.form(k).wide, hid);
  const ok = (r, b) => catches(r, 1, b);
  // 제 눈의 자리에서 센다. 가만히 있는 사람은 자리가 그대로라 다시 세지 않는다. 처음 표의 것은 표의 자리로 세므로, 그사이 들렸다 돌아와도 같다
  const fixed = (eye) => {
    if (was !== rev() || EYES.size > KEEP) {
      EYES = new Map();
      was = rev();
    }
    const key = eye.join();
    if (EYES.has(key)) return EYES.get(key);
    const cells = [],
      R = Math.ceil(FAR / CELL),
      c0 = cellAt(eye[0], eye[2]),
      i0 = c0 % N,
      j0 = Math.floor(c0 / N);
    for (let j = Math.max(0, j0 - R); j <= Math.min(N - 1, j0 + R); j++)
      for (let i = Math.max(0, i0 - R); i <= Math.min(N - 1, i0 + R); i++) {
        const c = j * N + i,
          [x, z] = mid(c),
          g = ground.y(x, z);
        if (g === null || (x - eye[0]) * (x - eye[0]) + (z - eye[2]) * (z - eye[2]) >= FAR * FAR) continue;
        if (open(eye, [x, g + 0.05, z])) cells.push(c);
        for (const [s, h] of decks(c)) if (open(eye, [x, h + 0.05, z])) cells.push(c + NN * s);
      }
    const L = [],
      lit = new Set();
    for (const c of cells) for (const q of beside(c)) lit.add(q);
    for (const o of first.table) {
      if ((o.p[0] - eye[0]) * (o.p[0] - eye[0]) + (o.p[2] - eye[2]) * (o.p[2] - eye[2]) > (o.wide / NEED + 3) * (o.wide / NEED + 3)) continue;
      const v = seen(eye, o.boxes, o.wide);
      if (v) L.push([o.i, v.p, v.r]);
    }
    const o = { cells, L, lit };
    EYES.set(key, o);
    return o;
  };
  return {
    N,
    lit,
    open,
    // 이 눈에서 지금 보이는 바닥 칸과 밝기 [칸, 밝기]. 바닥은 안 보여도 바로 곁이 보이는 칸은 얼마나 어두운 데인지는 안다 [칸, 밝기, 0]
    floor: (eye, t) => {
      /* 한 사람의 여러 감각이 한 초에 거듭 묻는다 */ const key = eye.join() + ' ' + t;
      if (last && last[0] === key && last[1] === rev() && last[2] === fires()) return last[3];
      const f = fixed(eye),
        S = new Set(f.cells),
        L = [...f.cells.map((c) => [c, cell(c, t)]), ...[...f.lit].filter((c) => !S.has(c)).map((c) => [c, cell(c, t), 0])];
      last = [key, rev(), fires(), L];
      return L;
    },
    // 처음 그대로인 것 가운데 보이는 것 [번호, 처음 표의 몇째]
    still: (eye, t, hid) => {
      const N = first.now(),
        L = [];
      for (const [i, p, r] of fixed(eye).L) if (N.has(i) && !hid?.(p) && ok(r, lit(p, t))) L.push([N.get(i), i]);
      return L;
    },
    // 그 밖의 것 하나. hid(점) 남의 몸이 그 점을 가리나
    sees: (eye, k, t, hid) => {
      const v = visible(eye, k, t, hid);
      return !!v && ok(v.r, lit(v.p, t));
    },
    // 그릇의 입이 어디인가. 냄새는 여기로 나온다
    mouth: (k, t) => {
      const c = things.cave(k),
        w = things.at(k, t);
      return c?.at ? spin(w.q, c.rim).map((v, i) => v + w.p[i]) : w.p;
    },
    // 그릇 속이 보이나. 속의 것은 바닥부터 차오르고, 그 낯의 가운데와 눈에서 먼 쪽과 옆이 입을 지나 보여야 한다. 안 보이면 null, 보이면 { d 낯까지, size 낯의 너비, b 밝기 }
    // bow 허리를 굽히면 눈이 [앞으로, 아래로] 가는 만큼(m). 손이 허리를 굽혀 닿듯이 눈도 굽혀 들여다본다
    into: (at, k, t, bow) => {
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
          const q = [p[0] + a * f, p[1], p[2] + b * f];
          if (!walled(L, eye, q) && clear(blocks(), eye, q, L)) return { d: Math.sqrt((p[0] - eye[0]) * (p[0] - eye[0]) + (p[1] - eye[1]) * (p[1] - eye[1]) + (p[2] - eye[2]) * (p[2] - eye[2])), size: 2 * r, b: lit(p, t) };
        }
      return null;
    },
  };
};
