// 어느 눈에서 무엇까지 막히지 않고 보이나, 그 자리는 얼마나 밝은가. 누가 보는지는 모른다
// 같은 데서 여러 번 둘러보므로, 눈의 자리마다 땅의 칸과 처음 표의 것들은 한 번만 센다. 눈길을 막는 것이 바뀌면 버린다
import { between, bright, catches, fivePoints, floorCells, FAR, NEED } from '../../0-kernel/sight.js';
export const make = ({ things, ground, blocks, rev, covers, first, light, fires }) => {
  let EYES = new Map(),
    LIT = new Map(),
    was = -1,
    at = -1,
    dark = -1;
  const { N, C: CELL, at: cellAt } = floorCells(ground.half);
  const open = (eye, p, k) => {
    const b = between(blocks(), eye, p);
    return !b || b.k === k;
  };
  // 이 점의 밝기. 1m 칸의 가운데로 옮겨 세므로 누가 먼저 물었나와 상관없다. 분이 바뀌거나 막는 것이 바뀌면 버린다
  const lit = (p, t) => {
    const m = Math.floor(t / 60);
    if (m !== at || dark !== rev()) {
      LIT = new Map();
      at = m;
      dark = rev();
    }
    const i = Math.floor(p[0]),
      j = Math.floor(p[1] * 2),
      k = Math.floor(p[2]),
      key = ((i + 512) * 1024 + k + 512) * 1024 + j + 512;
    let v = LIT.get(key);
    if (v === undefined) {
      const q = [i + 0.5, j / 2 + 0.25, k + 0.5];
      v = bright({ sky: light(t), fires: fires() }, q, 1 - covers(q));
      LIT.set(key, v);
    }
    return v;
  };
  const seen = (eye, L, wide, own) => {
    for (const p of fivePoints(L)) {
      const d = Math.sqrt((p[0] - eye[0]) * (p[0] - eye[0]) + (p[1] - eye[1]) * (p[1] - eye[1]) + (p[2] - eye[2]) * (p[2] - eye[2]));
      if (d * NEED < wide && own(between(blocks(), eye, p))) return { p, r: Math.max(0.2, d) / wide };
    }
    return null;
  };
  const visible = (eye, k, t) => seen(eye, things.boxes(k, t), things.form(k).wide, (b) => !b || b.k === k);
  const ok = (r, b) => catches(r, 1, b);
  // 제 눈의 자리에서 센다. 가만히 있는 사람은 자리가 그대로라 다시 세지 않는다. 처음 표의 것은 표의 자리로 세므로, 그사이 들렸다 돌아와도 같다
  const fixed = (eye) => {
    if (was !== rev() || EYES.size > 400) {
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
        const x = (i + 0.5) * CELL - ground.half,
          z = (j + 0.5) * CELL - ground.half,
          y = (ground.y(x, z) ?? -99) + 0.05;
        if ((x - eye[0]) * (x - eye[0]) + (z - eye[2]) * (z - eye[2]) < FAR * FAR && y > -90 && open(eye, [x, y, z])) cells.push([j * N + i, x, y, z]);
      }
    const L = [];
    for (const o of first.table) {
      if ((o.p[0] - eye[0]) * (o.p[0] - eye[0]) + (o.p[2] - eye[2]) * (o.p[2] - eye[2]) > (o.wide / NEED + 3) * (o.wide / NEED + 3)) continue;
      const v = seen(eye, o.boxes, o.wide, (b) => !b || first.of(b.k) === o.i);
      if (v) L.push([o.i, v.p, v.r]);
    }
    const o = { cells, L };
    EYES.set(key, o);
    return o;
  };
  return {
    N,
    cellAt,
    lit,
    open,
    // 이 눈에서 지금 보이는 바닥 칸과 밝기 [[칸, 밝기]]
    floor: (eye, t) => fixed(eye).cells.map(([c, x, y, z]) => [c, lit([x, y, z], t)]),
    // 처음 그대로인 것 가운데 보이는 것 [번호, 처음 표의 몇째]
    still: (eye, t) => {
      const N = first.now(),
        L = [];
      for (const [i, p, r] of fixed(eye).L) if (N.has(i) && ok(r, lit(p, t))) L.push([N.get(i), i]);
      return L;
    },
    // 그 밖의 것 하나
    sees: (eye, k, t) => {
      const v = visible(eye, k, t);
      return !!v && ok(v.r, lit(v.p, t));
    },
  };
};
