// 지금 타는 것들이 어디서 얼마나 빛나고, 이 자리가 얼마나 뜨거운가. 화덕도 산불도 여기서는 「어디에 있는, 이만큼 센 불」일 뿐이다
import { between } from '../../0-kernel/sight.js';
import { cbrt } from '../../0-kernel/shape.js';
import { spin } from '../../0-kernel/shape.js';
const sqrt = Math.sqrt,
  PI4 = 12.566,
  /* 불 놓는 데에서 이만큼 안이면 화덕 안이다(m) · 숯불이 내는 빛은 불꽃의 이만큼 · 이보다 약한 열은 세지 않는다(W/㎡). 잠정 */ IN = 0.45,
  GLOW = 0.1,
  LEAST = 20,
  /* 덮은 것으로 치는 재나 흙의 양(kg)과 거리(m). 잠정 */ BURY = 0.2,
  NEAR = 0.22;
// 불 하나가 저기 있는 것에 건네는 열(W/㎡). 옆으로는 퍼져 나가고 위로는 불길이 데운다. wind 불어 가는 쪽으로는 가까워진다. 옛 엔진의 식
export const flux = (P, from, to, r, wind) => {
  let dx = to[0] - from[0],
    dz = to[2] - from[2];
  const dy = to[1] - from[1],
    K = P / 1000,
    c = cbrt(K),
    /* 불길의 높이는 세기의 0.4 제곱쯤 */ high = 0.23 * c * sqrt(sqrt(c));
  if (wind) {
    const l = sqrt(dx * dx + dz * dz) || 1,
      k = (dx * wind[0] + dz * wind[1]) / l;
    if (k > 0) {
      const n = Math.max(0, l - k * high * 0.12) / l;
      dx *= n;
      dz *= n;
    }
  }
  const h = Math.max(0, sqrt(dx * dx + dz * dz) - r),
    d2 = h * h + dy * dy * (dy > 0 ? 1 : 1.5),
    side = (0.3 * P) / (PI4 * Math.max(0.0025, d2));
  let up = 0;
  if (dy > -0.1 && h < 0.18 + 0.16 * dy) {
    if (dy < high) up = 45000;
    else {
      const z = Math.max(0.2, dy),
        z13 = cbrt(z);
      up = (25 * 25 * cbrt(0.49 * K * K)) / (z * z13 * z13);
    }
  }
  return Math.min(60000, side + up);
};
export const make = ({ things, bodies, fire, time, blocks, sky, breeze, known, truth }) => {
  const HEARTH = Object.keys(known.kinds).filter((k) => known.kinds[k].pit && truth.kinds[k]?.hearth),
    EARTH = Object.keys(known.kinds).filter((k) => known.kinds[k].flows && truth.mats[known.kinds[k].mat]?.earth);
  // 불 놓는 데의 세계의 점
  const pit = (k) => {
    const w = things.at(k, 0),
      s = spin(w.q, known.kinds[things.of(k).kind].pit.p);
    return [w.p[0] + s[0], w.p[1] + s[1], w.p[2] + s[2]];
  };
  // 이 점이 들어 있는 화덕 { k, hot, guard, W, p }. 아니면 null
  const hearth = (p) => {
    let b = null;
    for (const o of things.near(p, 0.9)) {
      if (!HEARTH.includes(o.kind) || !things.still(o.k)) continue;
      const q = pit(o.k),
        d = (q[0] - p[0]) * (q[0] - p[0]) + (q[2] - p[2]) * (q[2] - p[2]);
      if (d < IN * IN && Math.abs(q[1] - p[1]) < 0.35 && (!b || d < b.d)) b = { k: o.k, d, p: q, ...truth.kinds[o.kind].hearth };
    }
    return b;
  };
  // 그것이 얹힌 화덕(그 위의 솥). 아니면 null
  const over = (k) => {
    for (let i = things.of(k)?.at.on; i !== undefined; i = things.of(i).at.on) if (HEARTH.includes(things.of(i).kind)) return { k: i, p: pit(i), ...truth.kinds[things.of(i).kind].hearth };
    return null;
  };
  let was = '',
    LIGHTS = Object.freeze([]),
    lit = [-1, -1];
  /* 가만히 놓인 불의 화덕은 놓인 데가 그대로인 동안 한 번만 찾는다. 저장하지 않는다 */ const HOME = new Map();
  const homeOf = (k, w) => {
    const at = things.at(k, 0),
      m = HOME.get(k);
    if (m && m[0] === at) return m[1];
    const h = hearth(w);
    HOME.set(k, [at, h]);
    return h;
  };
  // 재나 흙이 그 위를 덮고 있나. 숯만 덮인다. 불꽃은 재 위로 난다
  const covered = (f, p) => things.near(p, NEAR, time.now()).some((q) => q.k !== f.k && EARTH.includes(q.kind) && q.n >= BURY && things.still(q.k) && Math.abs(things.at(q.k, 0).p[1] - p[1]) < NEAR);
  // 타는 것마다 { k, W, p, ember, buried, home 화덕이나 null }. 물건이 없어졌으면 불도 없다
  const fires = () => {
    const t = time.now();
    return fire.all().flatMap((f) => {
      if (!things.of(f.k)) return [];
      const w = things.boxes(f.k, t)[0].c;
      return [{ ...f, buried: f.ember && covered(f, w) ? 1 : 0, p: [w[0], w[1], w[2]], home: things.still(f.k) ? homeOf(f.k, w) : null }];
    });
  };
  const S = { rev: -1, t: -1, L: [] };
  /* 한 초에 여러 번 묻는다. 들고 다니는 불이 있어 초마다는 다시 센다 */ const now = () => {
    if (S.rev !== fire.rev() || S.t !== time.now()) {
      S.L = fires();
      S.rev = fire.rev();
      S.t = time.now();
    }
    return S.L;
  };
  const clear = (f, to, but) => !between(blocks(), [f.p[0], f.p[1] + 0.05, f.p[2]], to, (b) => b.k === f.k || b.k === f.home?.k || b.k === but, 0.97, 1);
  return {
    /* 겉에서 불빛이 보이나 */ shows: (k) => now().some((f) => f.k === k && !f.buried),
    hearth,
    over,
    pit,
    fires: now,
    // 밝기가 읽는 것 [{ p, W, of }]. 켜지고 꺼지고 눈에 띄게 달라질 때만 새 목록이다
    lights: () => {
      if (lit[0] === fire.rev() && lit[1] === time.now()) return LIGHTS;
      lit = [fire.rev(), time.now()];
      const L = now()
          .map((f) => ({ p: f.p.map((v) => Math.round(v * 5) / 5), W: Math.round((f.buried ? 0 : f.ember ? GLOW : 1) * f.W * 0.004) * 250, of: f.home?.k ?? f.k }))
          .filter((o) => o.W > 0),
        key = JSON.stringify(L.map((o) => [o.p, o.W]));
      if (key !== was) {
        was = key;
        LIGHTS = Object.freeze(L);
      }
      return LIGHTS;
    },
    // 이 자리가 받는 열 { q W/㎡, by 가장 많이 준 불, dir 그 불이 있는 쪽 }. 사람이 불가를 찾을 때도, 말릴 때도, 델 때도 같은 값이다. k 는 받는 것
    warmth: (p, r = 0.15, k = 0) => {
      let q = 0,
        by = null,
        most = 0;
      const w = sky.wind(),
        d = sky.blows();
      for (const f of now()) {
        if (f.k === k || !f.W) continue;
        const x = p[0] - f.p[0],
          z = p[2] - f.p[2],
          l = x * x + z * z;
        /* 멀어서 닿을 열이 없다 */ if ((0.3 * f.W) / (PI4 * Math.max(0.01, l)) < LEAST && l > 1) continue;
        /* 제가 쥔 불은 몸에서 떼어 든다 */ const mine = things.of(f.k).at.hand?.includes(k);
        if (!clear(f, p, k)) continue;
        const o = breeze.open(f.p),
          v = (mine ? (0.3 * f.W) / (PI4 * 0.36) : flux(f.W, f.p, p, r, w > 6 && o > 0.5 ? [d[0] * w, d[1] * w] : null)) * (f.buried ? 0.3 : 1) * (f.home ? f.home.guard : 1);
        q += v;
        if (v > most) {
          most = v;
          by = f;
        }
      }
      return { q, by: by?.k ?? 0, dir: by ? [by.p[0] - p[0], by.p[1] - p[1], by.p[2] - p[2]] : null };
    },
  };
  void bodies;
};
