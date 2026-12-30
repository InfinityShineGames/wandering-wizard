// 무엇이 얼마나 잠겼나. 땅에 고인 물이든 그릇에 담긴 물이든 같은 셈이다. 띄우고 미는 힘도, 젖는 것도, 식는 것도, 꺼지는 불도, 막히는 숨도 여기 하나를 읽는다
import { breath, CHEST } from '../../0-kernel/body.js';
import { PACK } from '../../0-kernel/mash.js';
import { drains } from '../../0-kernel/seep.js';
import { nowOf } from '../../0-kernel/force.js';
import { cbrt, spin } from '../../0-kernel/shape.js';
// 물낯을 이만큼마다 본다(m): 땅의 한 칸
const STEP = 0.5;
const cl = (x) => Math.max(0, Math.min(1, x));
export const make = ({ things, bodies, ground, time, known, truth }) => {
  const mat = (kind) => truth.mats[known.kinds[kind].mat],
    /* 흘러 고이는 것 */ liquid = (o) => things.visc(o.k) !== undefined;
  // 물이 못 드는 속의 부피(L). 틈이 이어진 것(천 · 짚 · 흙)에는 샌다
  const dry = (k) => (drains(mat(things.of(k).kind)) ? 0 : (things.cave(k)?.L ?? 0));
  // 그것의 살이 차지하는 부피(㎥). 재질의 빽빽함에는 그 재질의 숨은 구멍까지 들어 있다. 무엇으로 된 재질인지 안 적힌 것(날것)은 저마다의 성분이 정한다
  const flesh = (o) => {
    const of = mat(o.kind).of ? null : things.made(o);
    return of ? things.dry(o.k) * Object.entries(of).reduce((s, [n, v]) => s + v / truth.stuff[n].dens, 0) : things.form(o.k).solid * o.n;
  };
  // 물을 밀어내는 부피(㎥): 벽과, 물이 안 든 속. 몸은 물속에서 숨이 다한 만큼 허파에 물이 차 덜 밀어낸다. 진 짐은 짐이 저마다 밀어낸다. 흘러 모이는 것은 마르고 삭아 준 만큼 덜 밀어낸다: 빠진 자리에 틈이 안 남는다
  const bulk = (k) => {
    const o = things.of(k),
      b = bodies.of(k);
    return b ? (things.kg(k) / mat(o.kind).dens) * (1 - (CHEST * breath(b.gasp, time.now()).v) / 100) : things.form(k).flows ? things.kg(k) / mat(o.kind).dens : flesh(o) + (dry(k) * o.n) / 1000;
  };
  // 물을 밀어내는 덩이들. 제 자리에서 잰 상자마다 다 잠기면 밀어내는 부피 m3. 속이 빈 그릇은 바닥과 벽이 따로가 아니라 겉이 한 덩이로 민다
  const hulls = (k) => {
    const f = things.form(k),
      all = bulk(k);
    if (dry(k)) return [{ c: [0, 1, 2].map((i) => (f.lo[i] + f.hi[i]) / 2), h: [0, 1, 2].map((i) => Math.max(0.001, (f.hi[i] - f.lo[i]) / 2)), u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1], m3: all }];
    const size = (b) => b.h[0] * b.h[1] * b.h[2],
      sum = f.boxes.reduce((s, b) => s + size(b), 0) || 1;
    return f.boxes.map((b, i) => ({ c: b.c, h: b.h, u: b.u, v: b.v, w: b.w, round: !!f.parts[i]?.rod, m3: (all * size(b)) / sum }));
  };
  // 그릇 h 에 담긴 물 { in 그릇, of 물의 번호들, dens, deep 바닥에서 물낯까지(m) }. 물이 없으면 null. 든 것이 잠겨 밀어낸 만큼 물낯이 오른다
  const inside = (h) => {
    const L = things.in(h),
      /* 많은 것부터. 같으면 속이 같은 물이라 어느 쪽이든 같다 */ W = L.filter((o) => liquid(o) && o.n > 0).sort((a, b) => b.n - a.n || (a.kind + JSON.stringify(a.s) < b.kind + JSON.stringify(b.s) ? -1 : 1));
    if (!W.length) return null;
    const q = things.cave(h),
      kg = W.reduce((s, o) => s + o.n, 0),
      V = W.reduce((s, o) => s + o.n / mat(o.kind).dens, 0),
      dens = kg / V;
    /* 속이 안 파인 데 담긴 것은 다 잠긴 것으로 본다 */ if (!q) return { in: h, of: W.map((o) => o.k), dens, deep: Infinity };
    const tall = q.top - q.low,
      A = q.L / 1000 / tall,
      R = L.filter((o) => !liquid(o)).map((o) => ({ v: bulk(o.k), ...lies(o.k, dens, A) }));
    let lo = 0,
      hi = tall;
    for (let i = 0; i < 30; i++) {
      const d = (lo + hi) / 2;
      if (V + R.reduce((s, r) => s + r.v * cl(Math.min(d, r.dip) / r.tall), 0) > A * d) lo = d;
      else hi = d;
    }
    return { in: h, of: W.map((o) => o.k), dens, deep: hi, A };
  };
  // 담긴 것이 물에서 { tall 제 높이, dip 뜨면 제 바닥이 잠기는 깊이, high 하나의 높이의 몇 곱절로 쌓였나 }. A 그릇의 바닥(㎡). 여럿은 바닥에 한 겹으로 다 못 깔리면 틈을 두고 쌓인다
  const lies = (k, dens, A = Infinity) => {
    const f = things.form(k),
      one = Math.max(1e-4, f.hi[1] - f.lo[1]),
      tall = f.flows ? one : Math.max(one, bulk(k) / (PACK * A)),
      d = things.load(k) / Math.max(1e-9, bulk(k));
    return { tall, high: tall / one, dip: f.flows || d >= dens ? Infinity : (tall * d) / dens };
  };
  // 그 데에 고인 물 { c 칸, dens, top 물낯의 높이 }. 없으면 null
  const pool = (x, z) => {
    const c = ground.under(x, z),
      top = ground.level(x, z);
    return c < 0 || top === null ? null : { c, top, dens: mat(ground.pool(c)?.kind ?? known.ground.rain).dens };
  };
  // 잠긴 조각들 [{ i 몇째 조각, c h u v w round 세계에서 본 상자, part 잠긴 몫, m3 잠긴 부피(㎥), A 잠긴 겉넓이(㎡), dens 그 물의 빽빽함(kg/㎥), c0 고인 물의 칸 | in 그릇과 of 거기 든 물들의 번호 }]. 안 잠겼으면 빈 목록
  // 입은 것은 입은 몸이 잠긴 만큼 잠긴다. 쥐고 진 것은 그것이 있는 높이에서 본다. at 거기 있다고 치고 물을 때
  const sunk = (k, at) => {
    const o = things.of(k);
    if (o.at.gut !== undefined || o.at.twig !== undefined) return [];
    /* 둘레에 고인 물이 없으면 셀 것이 없다 */ if (at || (o.at.in === undefined && o.at.worn === undefined)) {
      const { p } = at ?? things.at(k, time.now()),
        f = things.form(k),
        /* 어떻게 누였든 이 안이다 */ tall = Math.max(Math.abs(f.lo[1]), Math.abs(f.hi[1])),
        R = Math.sqrt(f.reach * f.reach + tall * tall) * (o.n > 1 ? cbrt(o.n) : 1) + STEP;
      let any = false;
      for (let x = p[0] - R; x <= p[0] + R && !any; x += STEP) for (let z = p[2] - R; z <= p[2] + R && !any; z += STEP) any = ground.level(x, z) !== null;
      if (!any) return [];
    }
    const f = things.form(k),
      H = hulls(k),
      all = H.reduce((s, g) => s + g.h[0] * g.h[1] + g.h[1] * g.h[2] + g.h[0] * g.h[2], 0),
      skin = f.skin * o.n,
      piece = (g, i, part, where, w) => ({ i, ...w, round: g.round, part, m3: g.m3 * part, A: ((skin * (g.h[0] * g.h[1] + g.h[1] * g.h[2] + g.h[0] * g.h[2])) / all) * part, ...where });
    if (o.at.in !== undefined && !at) {
      const W = liquid(o) ? null : inside(o.at.in);
      if (!W) return [];
      const { dip, high } = lies(k, W.dens, W.A),
        d = Math.min(W.deep, dip) / high;
      return H.flatMap((g, i) => {
        const e = Math.abs(g.u[1]) * g.h[0] + Math.abs(g.v[1]) * g.h[1] + Math.abs(g.w[1]) * g.h[2],
          part = cl((d - (g.c[1] - e - f.lo[1])) / (2 * e));
        return part ? [piece(g, i, part, { dens: W.dens, in: W.in, of: W.of }, { c: g.c, h: g.h, u: g.u, v: g.v, w: g.w })] : [];
      });
    }
    if (o.at.worn !== undefined && !at) {
      const B = sunk(o.at.worn),
        W = hulls(o.at.worn).reduce((s, g) => s + g.m3, 0);
      return B.map((x) => ({ ...x, m3: (H.reduce((s, g) => s + g.m3, 0) * x.m3) / W, A: (skin * x.m3) / W }));
    }
    const w = at ?? things.at(k, time.now()),
      /* 쌓인 여럿은 하나를 닮은 더미다 */ big = f.flows || o.n <= 1 ? 1 : cbrt(o.n);
    return H.flatMap((g, i) => {
      const X = [g.u, g.v, g.w].map((x) => spin(w.q, x)),
        m = spin(w.q, [g.c[0] * big, f.lo[1] + (g.c[1] - f.lo[1]) * big, g.c[2] * big]).map((x, j) => x + w.p[j]),
        /* 옆으로 긴 것은 물낯을 보는 걸음으로 나눠 본다 */ [a, b, d] = g.h.map((v, j) => Math.ceil((2 * v * big * Math.sqrt(Math.max(0, 1 - X[j][1] * X[j][1]))) / STEP - 1e-9) || 1),
        n = a * b * d,
        h = [(g.h[0] * big) / a, (g.h[1] * big) / b, (g.h[2] * big) / d],
        e = Math.abs(X[0][1]) * h[0] + Math.abs(X[1][1]) * h[1] + Math.abs(X[2][1]) * h[2],
        S = [];
      for (let j = 0; j < n; j++) {
        const r = ((j % a) * 2 + 1 - a) * h[0],
          s = ((Math.floor(j / a) % b) * 2 + 1 - b) * h[1],
          q = (Math.floor(j / a / b) * 2 + 1 - d) * h[2],
          x = m[0] + X[0][0] * r + X[1][0] * s + X[2][0] * q,
          z = m[2] + X[0][2] * r + X[1][2] * s + X[2][2] * q,
          P = pool(x, z);
        if (!P) continue;
        const y = m[1] + X[0][1] * r + X[1][1] * s + X[2][1] * q,
          part = cl((P.top - y + e) / (2 * e));
        if (part) S.push({ ...piece(g, i, part / n, { dens: P.dens, c0: P.c }, { c: [x, y, z], h, u: X[0], v: X[1], w: X[2] }), part });
      }
      return S;
    });
  };
  // 이것과 이것에 딸린 것이 다 잠기면 밀어내는 부피(㎥). 물이 안 드는 속에 든 것은 그 속이 벌써 밀어냈다
  const whole = (k) =>
    things
      .kept(k)
      .map((o) => (o.at.in === k && dry(k) ? 0 : whole(o.k) / (o.at.hand?.length || 1)))
      .sort((a, b) => a - b)
      .reduce((s, v) => s + v, bulk(k));
  // 그릇 h 에 고인 물에 점 p 의 위로 닿나 { pot 그릇, of 물의 번호들, kind, hard, dens, deep, kg, p 그 위의 물낯, R 입의 반지름, c 입의 가운데 [x, z], free 물낯에서 입까지(m) }. 물이 없거나 p 가 그 속이 아니면 null
  const pond = (h, p) => {
    const W = things.cave(h) && inside(h),
      q = W && things.cave(h);
    if (!W?.A) return null;
    const w = things.at(h, time.now()),
      c = spin(w.q, q.rim).map((v, i) => v + w.p[i]),
      R = Math.sqrt(q.mouth / 3.1416),
      y = c[1] - (q.top - q.low) + W.deep;
    return (p[0] - c[0]) * (p[0] - c[0]) + (p[2] - c[2]) * (p[2] - c[2]) > R * R || p[1] > y + 0.01
      ? null
      : { pot: h, of: W.of, kind: things.of(W.of[0]).kind, hard: nowOf(mat(things.of(W.of[0]).kind)).hard, dens: W.dens, deep: W.deep, kg: W.of.reduce((s, k) => s + things.of(k).n, 0), p: [p[0], y, p[2]], R, c: [c[0], c[2]], free: Math.max(0, c[1] - y) };
  };
  return {
    pond,
    /* 땅에 내리는 물의 빽빽함 */ WATER: mat(known.ground.rain).dens,
    sunk,
    hulls,
    bulk,
    whole,
    pool,
    // 잠긴 몫과 어느 물인가 { part 0 ~ 1, over 다 잠겼나, c 고인 물의 칸 | seas 담긴 물들의 번호(많은 것부터)와 sea 그 첫째 }. 안 잠겼으면 null
    bath: (k) => {
      const L = sunk(k);
      if (!L.length) return null;
      const part = cl(L.reduce((s, x) => s + x.m3, 0) / Math.max(1e-12, bulk(k)));
      return { part, over: part > 1 - 1e-9 ? 1 : 0, ...(L[0].of ? { sea: L[0].of[0], seas: L[0].of } : { c: L[0].c0 }) };
    },
    // 그 점이 물낯에서 얼마나 깊은가(m). 물 밖이면 0
    deep: (p) => Math.max(0, (pool(p[0], p[2])?.top ?? -Infinity) - p[1]),
  };
};
