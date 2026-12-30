// 움직이기 시작한 것들과 그 둘레를 굳은 몸의 계산(0-kernel/tumble.js)에 넣을 모양으로 만든다
import { flow, solid } from '../../0-kernel/tumble.js';
import { nowOf, effort } from '../../0-kernel/force.js';
import { spin } from '../../0-kernel/shape.js';
import { wallsOf, reachOf } from '../../0-kernel/walls.js';
import { spotOn } from '../../0-kernel/cleave.js';
import { stands, room } from '../../0-kernel/yields.js';
const /* 무엇을 밀며 따라갈 수 있는 빠르기(m/s). 짧게 내는 힘은 온종일 내는 힘의 네 배쯤이다. 잠정 */ FAST = 0.8,
  /* 이 둘레 안의 움직이는 것은 함께 푼다(m) */ NEAR = 2.5;
export const make = ({ things, joins, bodies, ground, kinds, truth, time, hold, currents, pushes, sunk, tied }) => {
  const { bed } = hold;
  const matOf = (k, i = 0) => truth.mats[truth.kinds[things.of(k).kind]?.rind?.mat ?? things.form(k).parts[i]?.mat ?? kinds[things.of(k).kind].mat];
  // 겉의 단단함(Pa). 0은 땅이고 p 는 그 점. 낱낱이 뭉친 것은 낱낱의 단단함이 아니라 뭉친 것이 눌리는 압력(pile)으로 버틴다
  const hard = (k, i = 0, p) => {
    if (!k) return bed(p).hard;
    const { s, kind, shape } = things.of(k),
      m = matOf(k, i);
    /* 엉긴 덩이는 엉긴 만큼 단단하다 */ if (kinds[kind].flows && shape) return things.firm(k);
    return nowOf(m.pile ? { ...m, hard: m.pile.hard } : m, s).hard;
  };
  // 물건 하나가 이쪽으로 눌릴 때 { hard, dens, deep 다 눌릴 때까지의 깊이 }. 뭉친 것은 사이의 빈 데가 닫히면 더 안 눌린다
  const layer = (k, p, dir) => {
    const f = things.form(k),
      w = things.at(k, time.now()),
      back = [-w.q[0], -w.q[1], -w.q[2], w.q[3]],
      i = f.flows ? 0 : spotOn(f.parts, spin(back, p.map((v, n) => v - w.p[n]))).i,
      b = f.boxes[i],
      d = spin(back, dir),
      m = matOf(k, i),
      dens = m.dens * (f.parts[i]?.fill ?? 1);
    return { hard: hard(k, i), dens, deep: 2 * Math.min(...[b.u, b.v, b.w].map((a, n) => b.h[n] / Math.max(1e-6, Math.abs(a[0] * d[0] + a[1] * d[1] + a[2] * d[2])))) * (m.pile ? Math.max(0, 1 - dens / m.pile.solid) : 1) };
  };
  // 부딪힌 세기를 누가 얼마씩 받나 [{ k, J, hard 저쪽이 버티는 압력, mine 때린 것이 버티는 압력, v 거기 닿은 빠르기, sea 물이면 1, 그릇의 물이면 { pot 그 그릇, at 그 물낯 }도 }]. 겹겹이 깔린 것은 처음 닿는 것부터 제 두께만큼 눌리고, 남은 것은 그 뒤의 것이 받는다. 짚과 천과 물과 땅이 다 같다
  // to 처음 닿은 것(0은 땅), by 때린 것, sea 면 땅 앞에 고인 물부터. 둘 가운데 무른 쪽이 먼저 눌리므로, 짚단이 떨어지든 짚단에 떨어지든 같다
  const sinks = (to, p, dir, { J, v, foot, by }, sea) => {
    const L = [],
      had = new Set();
    let k = to,
      wet = sea,
      left = J,
      /* 위에서 그릇 속으로 들어온 것은 거기 고인 물부터 만난다 */ pot = to && dir[1] < -0.3 ? sunk.pond(to, p) : null,
      own = by ? layer(by, p, dir.map((x) => -x)) : null;
    while (left > 0) {
      const M = pot ?? (k ? layer(k, p, dir) : bed(p, wet)),
        u = v * Math.sqrt(left / J),
        Y = stands(M, u),
        mine = own ? stands(own, u) : Infinity,
        first = mine < Y,
        next = first || pot ? k : k ? (things.still(k) ? hold.behind(k, p, dir) : undefined) : wet ? 0 : undefined,
        /* 뒤가 비었거나 한 바퀴 돌아왔으면 거기서 멎는다 */ last = !first && !pot && (next === undefined || (next && had.has(next))),
        took = last ? left : Math.min(left, room(first ? own : M, { v: u, foot }));
      L.push({ k: pot ? 0 : k, J: took, hard: Y, mine: own ? own.hard : Infinity, v: u, ...(pot ? { sea: 1, pot: pot.pot, at: pot.p } : wet && !k ? { sea: 1 } : {}) });
      if (took >= left) break;
      left -= took;
      /* 다 눌린 것은 이제 낱낱의 단단함으로 받는다 */ if (first) own = { hard: matOf(by).hard, dens: own.dens, deep: Infinity };
      else if (pot) pot = null;
      else {
        had.add(k);
        if (!k) wet = 0;
        k = next;
      }
    }
    return L;
  };
  // 맞은 조각이 껍데기로 버티나 { th 두께, shell 둥근 반지름, part 껍데기로 버티는 몫, stand 벽이 제 면을 따라 눌리는 몫 }. 아니면 null. i 몇째 조각, l dir 그것의 자리에서 잰 맞은 점과 쪽
  // 둥글게 이어진 벽은 껍데기다. 판판한 바닥과 옆은 모서리 가까이에서만 두 조각이 서로를 버티고, 가운데로 갈수록 그냥 판이다
  const WALLS = new WeakMap(),
    rind = (k, i = 0, l, dir) => {
      const f = things.form(k),
        K = truth.kinds[things.of(k).kind]?.rind;
      if (K) return { th: K.th, shell: Math.max(...f.boxes[i].h), part: 1, stand: 0 };
      if (f.flows) return null;
      if (!WALLS.has(f)) WALLS.set(f, f.boxes.length < 2 ? [] : wallsOf(f.boxes));
      const w = WALLS.get(f)[i];
      if (!w || !(w.curve || w.corners.length)) return null;
      /* 벽의 겉을 치면 겉이 휘고, 벽을 따라 누르면 벽이 제 면으로 선다 */ if (w.curve) return { th: w.th, shell: w.curve, part: 1, stand: dir ? 1 - (w.n[0] * dir[0] + w.n[1] * dir[1] + w.n[2] * dir[2]) * (w.n[0] * dir[0] + w.n[1] * dir[1] + w.n[2] * dir[2]) : 0 };
      const d = l ? Math.min(...w.corners.map((j) => reachOf(f.boxes[j], l))) / (2 * w.th) : Infinity;
      return { th: w.th, shell: w.mid, part: 1 / (1 + d * d), stand: 1 };
    };
  // 닿는 데의 둥근 반지름(m). 땅은 판판하다. dir 로 반듯이 누르면 그쪽 두께는 닿는 너비가 아니다: 가로지른 두 쪽의 좁은 쪽이 정한다
  const round = (k, i = 0, dir) => {
    if (!k) return Infinity;
    const b = things.form(k).boxes[i],
      d = dir && back(things.at(k, time.now()).q, dir),
      lie = (a) => Math.abs(a[0] * d[0] + a[1] * d[1] + a[2] * d[2]);
    return rind(k, i)?.shell ?? Math.min(...[b.u, b.v, b.w].map((a, j) => (d && lie(a) > 0.9 ? Infinity : b.h[j])));
  };
  // 이쪽으로 맞으면 물러나는 무게(kg). 묶였거나 박혔거나 뒤에 무엇이 받치면 안 물러난다
  const yields = (k, dir) => (joins.of(k).length || (things.still(k) && hold.touches(k).some((t) => (!t.k && t.d > 0.08) || t.n[0] * dir[0] + t.n[1] * dir[1] + t.n[2] * dir[2] < -0.5)) ? Infinity : hold.mass(k));
  const back = (q, v) => spin([-q[0], -q[1], -q[2], q[3]], v);
  // 움직이는 것 k 의 굳은 몸. 자리와 빠르기는 at 에 있다
  const body = (k, t, go) => {
    const o = things.of(k),
      w = things.at(k, t),
      f = things.form(k),
      K = truth.kinds[o.kind] ?? {},
      g = hold.inner(k),
      b = solid({
        boxes: f.boxes.map((x, i) => ({ c: [...x.c], h: x.h, u: x.u, v: x.v, w: x.w, round: !!f.parts[i]?.rod, m: g.ms[i] })),
        kg: hold.mass(k),
        p: w.p,
        q: w.q,
        v: go?.v,
        w: go?.w,
        rub: hold.face(k),
        bounce: K.bounce ?? 0.1,
        roll: K.roll ?? 0.6,
      });
    if (go?.sunk) b.sunk = 1;
    if (matOf(k).pile) b.gives = 1;
    b.hull = sunk.hulls(k);
    b.k = k;
    return b;
  };
  // 바람과 손이 미는 힘을 굳은 몸에 싣는다. 물이 띄우고 미는 것은 가는 동안 잠긴 만큼 달라지므로 굴리면서 센다
  const driven = (b, wind, ago) => {
    const F = wind ? currents(b.k).filter((x) => !x[2]) : [];
    if (F.length) b.f = F.reduce((s, [, f]) => [s[0] + f[0], s[1] + f[1], s[2] + f[2]], [0, 0, 0]);
    const P = pushes(b.k, ago);
    if (P.length) b.push = P.map((h) => ({ r: back(b.q, [h.p[0] - b.p[0], h.p[1] - b.p[1], h.p[2] - b.p[2]]), F: h.F, v: h.v ?? Math.min(FAST, (4 * effort(h.act)) / Math.max(1, Math.sqrt(h.F[0] * h.F[0] + h.F[1] * h.F[1] + h.F[2] * h.F[2]))) }));
    return b;
  };
  // 움직이는 것들을 서로 닿을 만한 무리로. 다른 무리의 결과는 이것에 달리지 않는다
  const flocks = (ks, t) => {
    const L = ks.map((k) => {
        const w = things.at(k, t),
          v = things.of(k).at.go?.v ?? [0, 0, 0];
        return { k, p: w.p, r: things.form(k).reach + things.form(k).wide / 2 + Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) + NEAR / 2 };
      }),
      G = L.map((_, i) => i),
      top = (i) => {
        while (G[i] !== i) i = G[i];
        return i;
      };
    for (let i = 0; i < L.length; i++)
      for (let j = i + 1; j < L.length; j++) {
        const x = L[i].p[0] - L[j].p[0],
          z = L[i].p[2] - L[j].p[2],
          r = L[i].r + L[j].r;
        if (x * x + z * z < r * r || joins.of(L[i].k).some((n) => n.a === L[j].k || n.b === L[j].k)) G[top(j)] = top(i);
      }
    const R = new Map();
    /* 번호가 아니라 놓인 데의 차례로 */ const name = (o) => hold.named(o.k, t);
    L.forEach((o, i) => (R.get(top(i)) ?? R.set(top(i), []).get(top(i))).push(o));
    return [...R.values()].map((g) => g.map((o) => [name(o), o.k]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1])).map((x) => x[1]));
  };
  // 한 무리의 계산에 넣을 것. t 초에서 시작한다. moving 이면 그 초부터 다음 초까지 사람들이 간 만큼을 안다. go 는 번호마다의 빠르기
  const scene = (ks, t, { go = () => null, walked = 0 } = {}) => {
    const B = ks.map((k) => body(k, t, go(k))),
      I = new Map(ks.map((k, i) => [k, i])),
      S = [],
      had = new Set(ks);
    for (const b of B) {
      const v = Math.sqrt(b.v[0] * b.v[0] + b.v[1] * b.v[1] + b.v[2] * b.v[2]);
      for (const o of things.near(b.p, b.R + v + 0.6, t)) {
        if (had.has(o.k) || (!things.still(o.k) && !bodies.of(o.k)) || things.form(o.k).flows || o.at.hung !== undefined) continue;
        had.add(o.k);
        const s = { k: o.k, boxes: things.boxes(o.k, t), rub: hold.face(o.k), ...(bodies.of(o.k) || matOf(o.k).pile ? { gives: 1 } : {}) };
        if (walked && o.at.way) {
          const p = things.at(o.k, t).p,
            q = things.at(o.k, t + 1).p;
          s.go = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
        }
        S.push(s);
      }
    }
    S.sort((a, b) => a.boxes[0].c[0] - b.boxes[0].c[0] || a.boxes[0].c[2] - b.boxes[0].c[2] || a.boxes[0].c[1] - b.boxes[0].c[1] || a.boxes.length - b.boxes.length || a.k - b.k);
    const T = [],
      seen = new Set();
    for (const k of ks)
      for (const j of joins.of(k)) {
        if (seen.has(j.i)) continue;
        seen.add(j.i);
        const at = (n, p) => {
            const b = B[n];
            return [p[0] - b.c[0], p[1] - b.c[1], p[2] - b.c[2]];
          },
          a = I.has(j.a) ? I.get(j.a) : -1,
          b = I.has(j.b) ? I.get(j.b) : -1,
          far = (n, p) => (n ? hold.spot(n, p) : p),
          turn = hold.cap(j) * hold.wide(j);
        if (a >= 0) T.push({ i: j.i, a, b, pa: at(a, j.pa), pb: b >= 0 ? at(b, j.pb) : far(j.b, j.pb), to: j.b, turn });
        else T.push({ i: j.i, a: b, b: -1, pa: at(b, j.pb), pb: far(j.a, j.pa), to: j.a, turn });
      }
    for (const b of B) if (b.sunk) T.push({ a: B.indexOf(b), b: -1, pa: back(b.q, go(b.k).root.map((v, i) => v - b.p[i])), pb: go(b.k).root });
    return { B, S, T, y: ground.y, mud: (x, z) => hold.face(0, [x, 0, z]), sea: ground.level, rho: (x, z) => sunk.pool(x, z)?.dens, run: ground.run };
  };
  // 놓여만 있는 것인가: 이어지지도 박히지도 걸리지도 않아, 맞으면 밀려날 수 있는 것
  const loose = (k) => {
    const o = things.of(k);
    return !!o && things.still(k) && !bodies.of(k) && !things.form(k).flows && !tied(k) && o.at.hung === undefined && o.at.twig === undefined && !hold.touches(k).some((x) => !x.k && x.d > 0.08);
  };
  // 움직이는 것들의 한 초. 가다가 놓여만 있는 것을 받치지 않는 쪽으로 치면 그것도 함께 푼다: 가벼운 것은 가벼운 만큼만 받고 튀고, 친 것도 그만큼만 느려진다
  // 움직이기 시작하나를 묻는 데와 움직이는 것을 옮기는 데가 이것 하나를 쓴다. 딴 답이 나오면 멎었다 움직인다를 초마다 되풀이한다
  // t 시작하는 초, now 치인 것을 읽는 초, opt scene 의 것, each(몸) 풀기 앞에 힘을 싣는다. 돌려주는 것 { ks 함께 푼 것 모두, woke 그 가운데 치여서 든 것, N, was 처음의 놓임, r }
  const together = (ks, t, now, opt, each) => {
    const woke = [],
      had = new Set(ks);
    for (;;) {
      const all = [...ks, ...woke],
        N = scene(all, t, opt);
      N.B.forEach((b, i) => (i < ks.length ? each(b) : (b.still = 13)));
      const was = N.B.map((b) => ({ p: [...b.p], q: [...b.q] })),
        r = flow({ ...N, sec: 1 }),
        S = new Set();
      for (const h of r.hits) if (h.s !== undefined && loose(N.S[h.s].k) && !hold.flex(N.S[h.s].k, h.p, h.n.map((v) => -v))) S.add(N.S[h.s].k);
      /* 위에 얹힌 것도 함께 */ for (const k of S) for (const c of things.on(k)) if (loose(c.k)) S.add(c.k);
      const more = [...S].filter((k) => !had.has(k)).map((k) => [hold.named(k, now), k]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]));
      if (!more.length) return { ks: all, woke, N, was, r };
      for (const [, k] of more) {
        had.add(k);
        woke.push(k);
      }
    }
  };
  return { together, scene, flocks, bed, hard, sinks, rind, round, yields, body, driven };
};
