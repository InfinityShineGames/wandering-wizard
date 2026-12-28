// 물에 뜨고 떠내려간다. 물이 띄우는 것은 물낯까지 오르고, 흐르는 물은 뜬 것과 버티지 못하는 것을 데려간다. 땅에 박힌 것은 흙이 붙드는 힘보다 세게 당겨야 간다. 땅의 끝을 지나면 떠난 것이다
export const needs = {
  read: ['things.all', 'things.at', 'things.still', 'things.form', 'things.boxes', 'things.load', 'things.kept', 'things.seat', 'bodies.of', 'joins.of', 'time.now', 'ground.level', 'ground.water', 'ground.run', 'ground.y', 'ground.cellOf', 'from.air', 'from.currents', 'from.float', 'from.tied', 'from.clear', 'from.base', 'from.root', 'from.sea', 'from.touches', 'from.gap', 'from.grips'],
  submit: ['things.move', 'things.lose', 'joins.untie'],
};
import { AIR } from '../0-kernel/air.js';
const G = 9.8,
  /* 몇 초마다 물길을 다시 보나 · 이보다 느리면 떠 있을 뿐이다(m/s). 옛 엔진의 값 */
  STEP = 5,
  SLOW = 0.02,
  /* 한 번에 보는 거리(m): 땅의 한 칸 */ CELL = 0.5;
export const make = (read, submit, truth) => {
  const { things, bodies, joins, time, ground, from } = read;
  // 물이 이것에 하는 일: push 미는 힘, up 띄우고 남는 힘(N). 음수면 바닥을 누른다
  const pulls = (k, p) => {
    const F = from.currents(k, 0, { at: { p, q: things.at(k, time.now()).q } }).reduce((s, [, f]) => [s[0] + f[0], s[1] + f[1], s[2] + f[2]], [0, 0, 0]);
    return { push: Math.sqrt(F[0] * F[0] + F[2] * F[2]), up: F[1] - things.load(k) * G };
  };
  // 붙든 데 없이 떠 있는 것은 물과 바람이 미는 힘이 맞는 빠르기로 간다: 물의 빠르기에, 물 밖에 나온 넓이와 잠긴 넓이의 비의 제곱근만큼 바람을 얹는다
  const goes = (k, p) => {
    const v = ground.run(p[0], p[2]),
      f = things.form(k),
      /* 저만큼의 물을 밀어내야 뜬다. 그만큼이 잠기고 나머지가 나와 있다. 산 몸은 거의 다 잠긴다 */ dens = from.sea(p[0], p[2])?.dens,
      sunk = things.load(k) / (dens * from.float.hull(k));
    if (from.float.draft(k) === null || !(sunk < 1)) return v;
    /* 물 밖에 나온 데의 가운데를 스치는 바람 */ const w = from.air([p[0], ground.level(p[0], p[2]) + ((f.hi[1] - f.lo[1]) * (1 - sunk)) / 2, p[2]], { k }),
      q = Math.sqrt((AIR * (1 - sunk)) / (dens * sunk));
    return [v[0] + q * w.v * w.dir[0], v[1] + q * w.v * w.dir[2]];
  };
  // 흐르는 물이 바닥에 앉은 이것을 끌고 가나
  const dragged = (k, p) => (({ push, up }) => push > from.grips(k, 0, p) * Math.max(0, -up))(pulls(k, p));
  // 땅에 박힌 것을 물이 뽑지 못하나
  const holds = (k, p) => {
    const n = from.root(k);
    if (!n) return false;
    const { push, up } = pulls(k, p);
    return Math.max(push, up) < n;
  };
  // 한 분 동안 물이 데려가는 점들. 얕아지거나 막히면 거기서 멎는다. off 땅 밖으로 나갔다
  const course = (k, p, T) => {
    const P = [p];
    let a = p,
      off = 0;
    for (let s = 0; s < T; ) {
      const v = goes(k, a),
        fast = Math.sqrt(v[0] * v[0] + v[1] * v[1]);
      if (fast < SLOW) break;
      /* 물가를 건너뛰지 않게 한 칸씩 */ const dt = Math.min(STEP, T - s, CELL / fast),
        x = a[0] + v[0] * dt,
        z = a[2] + v[1] * dt;
      s += dt;
      if (ground.cellOf(x, z) < 0 || ground.y(x, z) === null) {
        off = 1;
        break;
      }
      const h = from.float.at(k, [x, 0, z]),
        q = [x, h ?? ground.y(x, z) - (bodies.of(k) ? 0 : things.form(k).lo[1]), z];
      if (h === null && !(ground.water(x, z) > 0.05 && dragged(k, q))) break;
      if (!from.clear([a[0], a[1] + 0.2, a[2]], [q[0], q[1] + 0.2, q[2]])) break;
      P.push(q);
      a = q;
    }
    return { P, off };
  };
  const len = (P) => P.reduce((s, q, i) => (i ? s + Math.sqrt((q[0] - P[i - 1][0]) * (q[0] - P[i - 1][0]) + (q[1] - P[i - 1][1]) * (q[1] - P[i - 1][1]) + (q[2] - P[i - 1][2]) * (q[2] - P[i - 1][2])) : 0), 0);
  // 딸린 것까지 모두 떠나간다. 속의 것부터
  const leaves = (o) => {
    for (const c of things.kept(o.k)) leaves(c);
    submit([...joins.of(o.k).map((j) => ['joins.untie', j.i]), ['things.lose', o.k, o.n, o.at, truth.why.gone]], o.k);
  };
  // 땅에도 다른 것에도 안 닿은 채 있나. 닿아 있던 것은 제가 옮겨지기 앞에는 다시 안 묻는다: 받치던 것이 옮겨지면 떨어짐의 법칙이 그때 본다
  const TOUCH = 0.03,
    held = new Map() /* 번호 → 닿아 있던 자리. 저장하지 않는다 */,
    hangs = (o, p) => {
      if (o.at.on !== undefined || p[1] + things.form(o.k).lo[1] < (ground.y(p[0], p[2]) ?? Infinity) + TOUCH || held.get(o.k) === o.at) return false;
      if (!from.touches(o.k).length) return true;
      held.set(o.k, o.at);
      return false;
    };
  return {
    run: (T) => {
      const t = time.now();
      for (const o of things.all()) {
        const b = bodies.of(o.k),
          riding = o.at.way && o.at.floats;
        if (!riding && (!things.still(o.k) || o.at.on !== undefined && ground.water(...((p) => [p[0], p[2]])(things.at(o.k, t).p)) <= 0)) continue;
        /* 걷거나 헤엄치는 몸은 제 발이 옮긴다 */ if (b?.feet) continue;
        const w = things.at(o.k, t),
          p = w.p,
          y = ground.level(p[0], p[2]) ?? -Infinity;
        /* 발만 적신 것은 물이 못 데려간다. 받치던 물이 빠져 아무 데도 안 닿은 것은 내려앉는다 */ if (!riding && !(y >= p[1] + things.form(o.k).lo[1] + 0.02) && !hangs(o, p)) continue;
        if (from.tied(o.k) || o.at.hung !== undefined || o.at.twig !== undefined || things.form(o.k).flows || holds(o.k, p)) continue;
        const h = from.float.at(o.k, p),
          /* 제 힘으로 헤엄칠 수 있는 몸은 swim 이 띄운 뒤에 떠내려간다. 힘이 다했거나 자거나 숨진 몸은 물건과 같다 */ self = !!b && from.float.swims(o.k),
          down = h === null && !self && dragged(o.k, p),
          goes = self ? h !== null && p[1] > ground.y(p[0], p[2]) + 0.3 : h !== null || down;
        if (!goes) {
          /* 아무 데도 안 닿은 것은 닿을 데까지 내려간다. 물속이면 물이 붙드는 만큼 천천히 */ const far = riding || (y > p[1] + things.form(o.k).lo[1] && !hangs(o, p)) ? 0 : from.gap(o.k, things.boxes(o.k, t)),
            v = y > p[1] + things.form(o.k).lo[1] ? from.float.sinks(o.k, from.sea(p[0], p[2]).dens) : Math.sqrt((far * G) / 2);
          if (far > TOUCH && v > SLOW) submit([['things.move', o.k, o.n, o.at, { way: [p, [p[0], p[1] - far, p[2]]], from: t, v, end: t + Math.max(1, Math.ceil(far / v)), q: w.q, falls: 1 }]], o.k);
          if (riding) submit([['things.move', o.k, o.n, o.at, things.seat(from.base(o.k, p, w.q), p, w.q, t)]], o.k);
          continue;
        }
        const a = h === null ? p : [p[0], h, p[2]],
          { P, off } = course(o.k, a, T);
        if (off && !b) {
          leaves(o);
          continue;
        }
        if (P.length > 1) submit([['things.move', o.k, o.n, o.at, { way: P, from: t, v: len(P) / T, end: t + T, q: w.q, floats: 1 }]], o.k);
        else if (riding || Math.abs(a[1] - p[1]) > 0.02) submit([['things.move', o.k, o.n, o.at, { p: a, q: w.q }]], o.k);
      }
    },
  };
};
