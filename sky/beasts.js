// 사람 아닌 것들: 닭은 닭장 둘레에서 모이를 쪼고, 고양이는 쥐가 많은 집으로 간다. 쥐는 곡식 있는 집에 는다
import { HOMES, STUFF as X, HENS as KEPT, SPOIL } from './land.js';
import { COOP, OVEN } from './solid.js';
import { route, free, local } from './nav.js';
const HK = Object.keys(HOMES),
  sq = (v) => v * v;
export const HENS = KEPT.length ? 6 : 0;
export function hatch() {
  const L = [];
  for (let i = 0; i < HENS; i++)
    L.push({ id: i, kind: '닭', x: COOP[0] - 1 + i * 0.4, z: COOP[1] + 1.4, fx: 0, fz: 1, path: null, rest: i * 3, den: null });
  for (let i = 0; i < (OVEN ? 2 : 0); i++)
    L.push({
      id: HENS + i,
      kind: '고양이',
      x: OVEN[0] + 1.6 + i,
      z: OVEN[1] + 1.6,
      fx: 0,
      fz: 1,
      path: null,
      rest: 20 + i * 90,
      den: null,
      to: null,
    });
  return L;
}
const GRAIN = Object.keys(X).filter((x) => X[x].grain),
  dark = (h) => h < 5.6 || h > 19.2;
export function prowl(W) {
  const h = W.h,
    t = W.t;
  if (W.beasts.some((b) => b.gone)) W.beasts = W.beasts.filter((b) => !b.gone);
  for (const b of W.beasts) {
    b.tr = [[b.x, b.z]];
    if (b.dead) {
      b.path = null;
      if (W.t - b.dead > 1440) {
        /* 죽은 짐승은 썩어 흙으로 간다 */ W.put(W.nearRef(b.x, b.z), SPOIL, [{ n: 1, made: [], day: W.t, at: [b.x, 0.03, b.z] }], { how: '썩음' });
        b.gone = 1;
      }
      continue;
    }
    if (b.hurt) b.hurt = Math.max(0, b.hurt - 0.0004);
    if (!b.in) shy(W, b);
    if (b.path) {
      step(b, b.kind === '닭' ? 0.9 : 2.6);
      continue;
    }
    if (b.rest > 0) {
      b.rest--;
      if (b.kind === '고양이' && b.den) hunt(W, b);
      continue;
    }
    if (b.kind === '닭') {
      const foot = [COOP[0] - 0.44, COOP[1] + 1.25],
        door = [COOP[0] - 0.44, COOP[1] + 0.42];
      if (dark(h) || W.sky === '비') {
        if (!b.in) {
          if (sq(b.x - door[0]) + sq(b.z - door[1]) < 0.01) {
            b.in = 1;
            b.rest = 10;
          } else b.path = [...route([b.x, b.z], foot), door];
        } else b.rest = 10;
        continue;
      }
      if (b.in) {
        b.in = 0;
        b.path = [foot];
        b.rest = W.pick(5, 110, b.id);
        continue;
      }
      const a = COOP[0] - 3 + W.pick(60, 101, b.id) / 10,
        c = COOP[1] + 0.8 + W.pick(30, 102, b.id) / 10;
      if (free(a, c)) b.path = route([b.x, b.z], [a, c]);
      b.rest = 2 + W.pick(9, 103, b.id);
    } else {
      b.den = null;
      if (dark(h) || W.pick(3, 104, b.id) === 0) {
        let m = null,
          mv = 0.6;
        for (const k of HK) {
          const v = W.mice[k] - (W.beasts.some((o) => o !== b && (o.den === k || o.to === k)) ? 9 : 0);
          if (v > mv) {
            mv = v;
            m = k;
          }
        }
        if (m) {
          b.to = m;
          b.path = [...route([b.x, b.z], local(HOMES[m], 1.45, -0.1))];
          b.rest = 120 + W.pick(120, 105, b.id);
          continue;
        }
      }
      b.to = null;
      const [ox, oz] = OVEN ?? [b.x - 1, b.z - 2.6],
        a = ox - 1 + W.pick(40, 106, b.id) / 10,
        c = oz + 1.4 + W.pick(25, 107, b.id) / 10;
      if (free(a, c)) b.path = route([b.x, b.z], [a, c]);
      b.rest = 60 + W.pick(160, 108, b.id);
    }
  }
  // 갉아 먹은 자리는 깨어서 그 집에 있는 사람이 본다. 지나가는 짐승도 가까이 있는 사람 눈에 띈다
  if (t % 10 === 0)
    for (const p of W.p) {
      if (!p || p.sleep || p.dead) continue;
      const k = W.nook(p) ?? p.at;
      if (W.gnaw?.[k] > (p.mem.mouse ?? -1e9)) p.mem.mouse = t;
      for (const b of W.beasts)
        if (!b.in && sq(b.x - p.x) + sq(b.z - p.z) < 16 && W.open(p, b) && !((p.mem.bs ??= {})[b.kind] > t - 2880)) {
          p.mem.bs[b.kind] = t;
          p.mem.beast = { x: b.kind, t };
        }
    }
  // 쥐: 밤마다 곡식을 축내고, 먹을 것이 있는 만큼 는다
  if (t % 1440 === 120)
    for (const k of HK) {
      const G = GRAIN,
        food = G.reduce((v, x) => v + W.has(k, x), 0),
        eat = Math.min(2, Math.floor(W.mice[k] * 0.35));
      let n = 0;
      for (const x of G) if (n < eat) n += W.take(k, x, eat - n).reduce((v, l) => v + l.n, 0);
      W.mice[k] = Math.max(0.4, Math.min(9, W.mice[k] + (food > 6 ? 0.8 : food > 1 ? 0.3 : -0.6) * (1 + W.mice[k] * 0.12)));
      if (n) {
        W.gnawed = (W.gnawed ?? 0) + n;
        (W.gnaw ??= {})[k] = t;
      }
    }
}
function step(b, v) {
  while (v > 0 && b.path.length) {
    const p = b.path[0],
      dx = p[0] - b.x,
      dz = p[1] - b.z,
      d = Math.sqrt(dx * dx + dz * dz);
    if (d <= v) {
      b.x = p[0];
      b.z = p[1];
      v -= d;
      b.path.shift();
    } else {
      b.x += (dx / d) * v;
      b.z += (dz / d) * v;
      v = 0;
    }
    if (d > 0.01) {
      b.fx = dx / d;
      b.fz = dz / d;
    }
    b.tr.push([b.x, b.z]);
  }
  if (!b.path.length) {
    b.path = null;
    if (b.to) {
      b.den = b.to;
      b.to = null;
    }
  }
}
// 짐승의 몸도 몸이다: 뜨거우면 비키고, 물이 차오르면 마른 데로 간다
const RING = [
  [1, 0],
  [0.707, 0.707],
  [0, 1],
  [-0.707, 0.707],
  [-1, 0],
  [-0.707, -0.707],
  [0, -1],
  [0.707, -0.707],
];
function shy(W, b) {
  {
    const q = W.lit?.length ? W.warmth(b.x, 0.15, b.z, 0.12) : 0;
    if (q > 2600) W.bruise(b, (q - 2000) / 250, '뎀', null);
  }
  const hot = (x, z) => (W.lit?.length ? W.warmth(x, 0.15, z, 0.1) : 0),
    deep = (x, z) => W.wetAt?.(x, z) ?? 0,
    bad = (x, z) => Math.max(0, hot(x, z) - 1500) / 500 + deep(x, z) * 8,
    v = bad(b.x, b.z);
  if (v < 0.4) return;
  let g = null,
    gs = v;
  for (const R of [1.2, 2.5, 4])
    for (const o of RING) {
      const x = b.x + o[0] * R,
        z = b.z + o[1] * R;
      if (!free(x, z)) continue;
      const s = bad(x, z) + R * 0.05;
      if (s < gs) {
        gs = s;
        g = [x, z];
      }
    }
  if (g) {
    b.path = [g];
    b.rest = 0;
    b.to = null;
  }
}
function hunt(W, b) {
  /* 쥐가 많을수록 잘 잡힌다 */ if (W.t % 60 === 0 && W.pick(40, 109, b.id) < W.mice[b.den] * 2.4) {
    W.mice[b.den] = Math.max(0.4, W.mice[b.den] - 1);
    W.caught = (W.caught ?? 0) + 1;
  }
}
void sq;
void X;
