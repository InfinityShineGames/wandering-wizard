// 어느 눈에서 무엇까지 막히지 않고 보이나, 그 자리는 얼마나 밝은가. 누가 보는지는 모른다
// 같은 데서 여러 번 둘러보므로, 눈의 자리마다 땅의 칸과 처음 표의 것들은 한 번만 센다. 눈길을 막는 것이 바뀌면 버린다
import { clear, bright, catches, points, floorCells, FAR, NEED } from '../../0-kernel/sight.js';
// 이만큼 큰 것은 둘레의 바닥이 안 보여도 담 너머로 보인다(m). 잠정
const SMALL = 1,
  AROUND = (N) => [0, 1, -1, N, -N, N + 1, N - 1, 1 - N, -1 - N];
export const make = ({ things, ground, blocks, rev, covers, first, light, fires }) => {
  let EYES = new Map(),
    LIT = new Map(),
    was = -1,
    at = -1,
    dark = -1;
  const { N, C: CELL, at: cellAt } = floorCells(ground.half);
  const open = (eye, p) => clear(blocks(), eye, p);
  // 이 점의 밝기. 바닥 칸(2m)마다 하나로 센다. 둘러본 사람에게 보내는 바닥의 밝기와 물건이 보이는지를 가르는 밝기가 같은 값이어야, 마음이 「보였어야 하는데 없다」를 틀리지 않는다. 분이 바뀌거나 막는 것이 바뀌면 버린다
  const lit = (p, t) => glow(cellAt(p[0], p[2]), p, t);
  const glow = (c, p, t) => {
    const m = Math.floor(t / 60);
    if (m !== at || dark !== rev()) {
      LIT = new Map();
      at = m;
      dark = rev();
    }
    let v = LIT.get(c);
    if (v === undefined) {
      const x = c < 0 ? p[0] : ((c % N) + 0.5) * CELL - ground.half,
        z = c < 0 ? p[2] : (Math.floor(c / N) + 0.5) * CELL - ground.half,
        q = [x, (ground.y(x, z) ?? p[1]) + 0.3, z];
      v = bright({ sky: light(t), fires: fires() }, q, 1 - covers(q));
      LIT.set(c, v);
    }
    return v;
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
    const L = [],
      /* 둘레의 바닥이 하나도 안 보이는 작은 것은 딴 방의 것이다. 마음도 그런 것은 보였어야 한다고 여기지 않는다 */ lit = new Uint8Array(N * N);
    for (const [c] of cells) for (const d of AROUND(N)) if (c + d >= 0 && c + d < N * N) lit[c + d] = 1;
    for (const o of first.table) {
      if (o.wide < SMALL && !lit[cellAt(o.p[0], o.p[2])]) continue;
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
    cellAt,
    lit,
    open,
    // 이 눈에서 지금 보이는 바닥 칸과 밝기 [칸, 밝기]. 바닥은 안 보여도 바로 곁이 보이는 칸은 얼마나 어두운 데인지는 안다 [칸, 밝기, 0]
    floor: (eye, t) => {
      const f = fixed(eye),
        S = new Uint8Array(N * N),
        L = f.cells.map(([c, x, y, z]) => ((S[c] = 1), [c, lit([x, y, z], t)]));
      for (let c = 0; c < N * N; c++) if (f.lit[c] && !S[c]) L.push([c, glow(c, [0, 0, 0], t), 0]);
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
      const w = things.at(k, t).p;
      if (things.form(k).wide < SMALL && !fixed(eye).lit[cellAt(w[0], w[2])]) return false;
      const v = visible(eye, k, t, hid);
      return !!v && ok(v.r, lit(v.p, t));
    },
  };
};
