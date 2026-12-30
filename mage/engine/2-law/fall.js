// 떨어짐. 움직이기 시작한 것이 떨어지고 넘어지고 구르고 미끄러지다 멎는다. 까닭은 묻지 않는다: 밑이 없어졌는지 던져졌는지 맞았는지 모른다
// 굳은 것은 초마다 굳은 몸의 계산을 한 번 돌린다. 그 초에 사람이 어디로 비켰는지를 알고 돌리므로, 비킨 사람은 맞지 않는다. 흐르는 것과 몸은 곧게 내려온다
import { boxOf, facing, spin, moved as lay } from '../0-kernel/shape.js';
import { flow, placeOf } from '../0-kernel/tumble.js';
import { plunge, legs, lowOf, reaches, partAt } from '../0-kernel/harm.js';
export const needs = {
  read: ['things.of', 'things.at', 'things.kg', 'things.load', 'things.form', 'things.boxes', 'things.near', 'things.still', 'things.seat', 'things.ways', 'things.pose', 'things.kept', 'things.on', 'bodies.of', 'time.now', 'joins.get', 'joins.was', 'joins.of', 'ground.y', 'ground.level', 'ground.half', 'from.borne', 'from.gap', 'from.hard', 'from.base', 'from.tied', 'from.seat', 'from.scene', 'from.flocks', 'from.sinks', 'from.works', 'from.round', 'from.driven', 'from.float', 'from.sunk', 'from.flex', 'from.touches', 'from.named', 'from.edge', 'from.up'],
  submit: ['things.move', 'things.shape', 'things.lose', 'joins.untie', 'news.put', 'blows.put'],
  on: ['things.place', 'joins', 'ground'],
};
// 땅 끝 아래로 이만큼 내려가면 세계에서 떠난 것이다(m). 잠정
const GONE = 25,
  LIFT = 0.02,
  /* 이보다 덜 움직였고 덜 돌았으면 그 자리에 도로 앉은 것이다(m) */ SAME = 0.004;
export const make = (read, submit, truth, known) => {
  const { things, bodies, time, ground, joins, from } = read;
  const flows = (k) => things.form(k).flows;
  // p 언저리의 몸들. 저는 뺀다
  const under = (k, p, t) => things.near(p, 0.2, t).filter((b) => b.k !== k && bodies.of(b.k) && things.still(b.k));
  // 흐르는 것과 몸: 밑에 닿을 데까지 곧게
  const drop = (o, t) => {
    const w = things.at(o.k, t),
      p = w.p,
      B = things.boxes(o.k, t),
      /* 밑에 있는 몸에 먼저 닿는다. 몸은 디딜 면이 아니라, 벌써 닿은 것은 그 옆으로 미끄러져 내린다 */ flesh = from.gap(o.k, B),
      /* 모양의 어디든 먼저 닿는 데까지 */ h = flesh !== null && flesh >= 0.03 ? flesh : from.gap(o.k, B, undefined, 1),
      /* 물에 뜨는 것은 물낯까지만 내려간다 */ y = from.float.at(o.k, p),
      far = Math.min(h ?? GONE, y === null ? Infinity : p[1] - y);
    if (far < 0.03) return null;
    const sec = Math.sqrt((2 * far) / 9.8);
    return [['things.move', o.k, o.n, o.at, { way: [p, [p[0], p[1] - far, p[2]]], from: t, v: far / sec, end: t + Math.max(1, Math.ceil(sec)), q: w.q, falls: 1 }]];
  };
  const noise = (k, p, kg, h) => ['news.put', { t: time.now(), kind: 'event', p, what: { like: things.of(k).kind, n: things.of(k).n, fell: Math.max(0, h) }, loud: Math.min(1, 0.05 * kg * Math.max(0, h)) }];
  // 바닥에 닿는 넓이(m²). 가장 낮은 조각들이 땅을 덮는 만큼
  const footOf = (k) => {
    const B = things.boxes(k, time.now()),
      low = Math.min(...B.map((b) => b.c[1] - b.e[1]));
    return B.filter((b) => b.c[1] - b.e[1] < low + 0.02).reduce((s, b) => s + 4 * b.e[0] * b.e[2], 0);
  };
  const like = (k) => (k ? things.of(k).kind : undefined);
  // 몸의 막대: 어느 쪽으로 섰고(발에서 머리로), 밑끝이 선 키의 어디고, 그쪽(n)으로 밀릴 때 두 다리가 굽히며 삼키는 일(J)
  const stands = (k, n) => {
    const b = bodies.of(k),
      { rod } = things.form(k).parts[0],
      d = spin(things.at(k, time.now()).q, rod[1].map((v, i) => v - rod[0][i])),
      up = (d[0] * n[0] + d[1] * n[1] + d[2] * n[2]) / Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]),
      low = lowOf(rod, b.tall);
    return { up, low, bent: b.alive && !b.asleep ? legs(b, up, low) : 0 };
  };
  // k 가 h 높이에서 떨어진 만큼 멈췄다. 지닌 것(업힌 이, 안은 아이, 쥔 그릇, 담긴 달걀)도 함께 가던 만큼 k 에 부딪혀 멈춘다. many 나눠 닿은 데의 수. S 멈춘 데의 층마다 [삼킨 몫, 버티는 압력]: 무른 데에서 멈추면 지닌 것도 무르게 멈춘다
  // k 가 산 몸이면 굽힌 다리와 등이 덜어 준 나머지만 온다. 지닌 것이 또 지닌 것에도 같다. 그 무게는 k 가 받은 세기에 벌써 들어 있다
  const jolts = (k, h, S, pair, many = 1) =>
    things.kept(k).flatMap((c) => {
      const mine = from.hard(k),
        load = things.load(c.k) / (c.at.hand?.length || 1),
        p = things.at(c.k, time.now()).p,
        b = bodies.of(c.k),
        /* 매달리거나 안긴 몸은 디딘 것이 아니라 온몸이 닿는다 */ E = b ? plunge(things.kg(c.k), h) : { all: load * 9.8 * h };
      return [
        ...S.flatMap(([w, hard]) => Object.entries(E).filter(([, J]) => J * w > (b ? 1 : 0)).map(([part, J]) => ['blows.put', { on: c.k, p, dir: [0, 1, 0], J: J * w, P: 0, ...(b ? {} : { E: (J * w) / many }), hard: Math.min(mine, hard), round: from.round(k, 0, [0, -1, 0]), fell: 1, pair, ...(b ? { part } : {}) }])),
        ...jolts(c.k, b ? reaches(h) : h, S.map(([w, hard]) => [w, Math.min(mine, hard)]), pair, many),
      ];
    });
  /* 산 몸이 h 높이에서 멈출 때 지닌 것까지 온 높이 */ const passes = (k, h, { up, low, bent }) => reaches(h, bent / (things.load(k) * 9.8), up > 0.7 && partAt(low) === 'leg');
  // k 가 to(0은 땅)에 부딪혔다 h { p, n, J, v, many, at, w 물낯, b 함께 움직이던 것 }. 겹겹이 깔린 것이면 처음 닿는 것부터 받고 남은 것이 그 뒤로 간다. 때린 것도 받는 것도 그 층에서 같은 세기를 받는다
  const meet = (k, to, h) => {
    const dir = h.n.map((v) => -v),
      m = (2 * h.J) / (Math.max(0.3, h.v) * Math.max(0.3, h.v)),
      foot = footOf(k),
      /* 발부터 닿은 산 몸은 다리가 먼저 삼킨다 */ mine = bodies.of(k) && stands(k, h.n),
      give = mine ? mine.bent : 0,
      ops = [],
      S = from.sinks(to, h.p, dir, { J: h.J, v: h.v, foot, by: k }, h.w);
    /* 부딪혀 잃은 세기를 떨어진 높이로. 닿은 빠르기보다 더 빨리 가던 것은 없다 */ const fell = Math.min(h.J / (things.load(k) * 9.8), (h.v * h.v) / 19.6);
    ops.push(...jolts(k, mine ? passes(k, fell, mine) : fell, S.map((s) => [s.J / h.J, s.hard]), [k, ...h.p].join(), h.many));
    for (const s of S) {
      const P = Math.sqrt(2 * s.J * m),
        E = s.J / (h.many ?? 1),
        pair = [k, s.pot ?? s.k, ...h.p].join();
      ops.push(['blows.put', { on: k, p: h.p, at: h.at ?? h.p, dir: h.n, J: Math.max(0, s.J - give), P, E, round: s.k ? from.round(s.k) : Infinity, hard: s.hard, with: like(s.k), fell: 1, pair }]);
      ops.push(['blows.put', s.k ? { on: s.k, p: h.p, dir, J: s.J, P, E, round: from.round(k), hard: s.mine, with: like(k), foot: from.works.foot(k, h.at ?? h.p, dir), ...(h.b !== undefined ? { fell: 1 } : {}), pair } : { on: 0, p: s.at ?? h.p, dir, J: s.J, P: 0, v: s.v, foot, hard: s.mine, with: like(k), ...(s.sea ? { sea: 1 } : {}), ...(s.pot ? { pot: s.pot } : {}) }]);
      /* 물에 잠기는 동안은 굳은 몸의 계산이 따로 센다 */ if (h.w) break;
    }
    submit(ops, k);
  };
  // 곧게 떨어진 몸이나 흐르는 것이 부딪혔다. 몸은 부위마다 제 무게만큼 받는다. h 높이
  const plop = (k, to, p, h, sea) => {
    const b = bodies.of(k),
      /* 진 것까지 함께 떨어진다 */ kg = things.load(k),
      J = kg * 9.8 * h,
      v = Math.sqrt(2 * 9.8 * h),
      foot = footOf(k),
      top = sea ? [p[0], ground.level(p[0], p[2]), p[2]] : p,
      ops = [],
      S = from.sinks(to, p, [0, -1, 0], { J, v, foot, by: k }, sea);
    ops.push(...jolts(k, b ? passes(k, h, (({ bent, ...x }) => ({ ...x, bent: sea ? 0 : bent }))(stands(k, [0, 1, 0]))) : h, S.map((s) => [s.J / J, s.hard]), [k, ...p].join()));
    for (const s of S) {
      const q = s.at ? s.at : s.sea ? top : s.k ? p : [p[0], ground.y(p[0], p[2]) ?? p[1], p[2]];
      const pair = [k, s.pot ?? s.k, ...q].join();
      ops.push(['blows.put', { on: s.k, p: q, dir: [0, -1, 0], J: s.J, P: s.k ? Math.sqrt(2 * s.J * kg) : 0, v: s.v, foot, hard: s.mine, round: from.round(k), with: like(k), pair, ...(s.sea ? { sea: 1 } : {}), ...(s.pot ? { pot: s.pot } : {}) }]);
      if (!b) continue;
      const { up, low, bent } = stands(k, [0, 1, 0]),
        E = plunge(things.kg(k), h, { load: kg, bent: s.sea ? 0 : bent, ...(up > 0.7 ? { low } : {}) });
      for (const part of Object.keys(E)) if (E[part] > 1) ops.push(['blows.put', { on: k, p: things.at(k, time.now()).p, dir: [0, 1, 0], J: (E[part] * s.J) / J, P: 0, hard: s.hard, part, fell: 1, pair }]);
    }
    return ops;
  };
  // 놓여만 있는 것인가: 이어지지도 박히지도 걸리지도 않아, 맞으면 밀려날 수 있는 것
  const loose = (k) => {
    const o = things.of(k);
    return !!o && things.still(k) && !bodies.of(k) && !flows(k) && !from.tied(k) && o.at.hung === undefined && o.at.twig === undefined && !from.touches(k).some((x) => !x.k && x.d > 0.08);
  };
  // 거기 놓으면 밑의 것과 얼마나 떨어지나(m). 묻히면 0보다 작다. 가까이에 없으면 null
  const deep = (k, p, q, boxes = things.form(k).boxes) => from.gap(k, boxes.map((x) => lay(x, p, q)), 0.06);
  // 멎은 몸 { p, q, shape }. 아직 서 있으면 보던 쪽을 보고, 넘어졌으면 머리가 간 쪽으로 눕는다. b 굳은 몸
  const slumps = (b) => {
    const { rod } = things.form(b.k).parts[0],
      d = spin(b.q, rod[1].map((v, i) => v - rod[0][i])),
      up = Math.abs(d[1]) > 0.7 * Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]),
      f = up ? spin(b.q, [0, 0, 1]) : d,
      shape = up || things.pose(b.k) === 'lie' ? things.of(b.k).shape : from.up(b.k, 'lie'),
      c = boxOf(shape[0]).c,
      q = facing(f[0], f[2]);
    return { p: spin(q, c).map((v, i) => b.p[i] - v), q, shape };
  };
  // 움직이던 몸은 한 초에 끝까지만 가고, 떨어지는 것은 그대로다. b 굳은 몸
  const stays = (b) => {
    const e = from.edge.end,
      in2 = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
    for (const i of [0, 2]) {
      b.p[i] = in2(b.p[i], -e, e);
      b.v[i] = in2(b.v[i], -e - b.p[i], e - b.p[i]);
    }
  };
  // 움직이는 것들의 한 초. 가다가 놓여만 있는 것을 받치지 않는 쪽으로 치면 그것도 함께 푼다: 가벼운 것은 가벼운 만큼만 받고 튀고, 친 것도 그만큼만 느려진다
  const step = (ks, t) => {
    const at = (k) => things.of(k).at.go,
      woke = [],
      had = new Set(ks);
    let N, was, kin, r;
    for (;;) {
      N = from.scene([...ks, ...woke], t - 1, { go: at, walked: 1 });
      N.B.forEach((b, i) => (i < ks.length ? from.driven(b, at(b.k).wind, /* 지난 한 초를 푼다 */ 1) : (b.still = 13)));
      for (const b of N.B) if (bodies.of(b.k)) stays(b);
      was = N.B.map((b) => [...b.p]);
      kin = N.B.map((b) => b.m);
      r = flow({ ...N, sec: 1 });
      const S = new Set();
      for (const h of r.hits) if (h.s !== undefined && loose(N.S[h.s].k) && !from.flex(N.S[h.s].k, h.p, h.n.map((v) => -v))) S.add(N.S[h.s].k);
      /* 위에 얹힌 것도 함께 */ for (const k of S) for (const c of things.on(k)) if (loose(c.k)) S.add(c.k);
      const more = [...S].filter((k) => !had.has(k)).map((k) => [from.named(k, t), k]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]));
      if (!more.length) break;
      for (const [, k] of more) {
        had.add(k);
        woke.push(k);
      }
    }
    ks = [...ks, ...woke];
    /* 부딪힌 것마다 받은 세기. 때린 것과 맞은 것이 함께 받는다 */ const hit = N.B.map(() => 0);
    for (const h of r.hits) {
      hit[h.i] += h.J;
      meet(ks[h.i], h.g || h.w ? 0 : h.s !== undefined ? N.S[h.s].k : ks[h.b], h);
    }
    N.B.forEach((b, i) => {
      if (bodies.of(b.k)) stays(b);
      const k = ks[i],
        o = things.of(k),
        /* 무리에 아직 떠는 것이 있어도 저와 저를 받치는 것이 멎었으면 멎은 것이다 */ calm = r.rests[i],
        w = calm && bodies.of(k) ? slumps(b) : placeOf(b),
        p0 = things.at(k, t).p,
        fell = was[i][1] - b.p[1],
        q0 = things.at(k, t).q;
      /* 함께 풀었지만 제자리에 남은 것 */ if (woke.includes(k) && dist(p0, w.p) < SAME && Math.abs(w.q[0] - q0[0]) + Math.abs(w.q[1] - q0[1]) + Math.abs(w.q[2] - q0[2]) < SAME) return;
      if (w.p[1] < (ground.y(w.p[0], w.p[2]) ?? 0) - GONE || Math.max(Math.abs(w.p[0]), Math.abs(w.p[2])) > ground.half) return submit(from.edge.off(k, truth.why.off, w.p), k);
      const q = w.q.map((v) => Math.round(v * 1e6) / 1e6),
        ops = [],
        /* 뜨는 것은 물낯에서 멎는다. 거기서 떠내려가는 것은 물의 법칙이 한다. 매인 것은 저 혼자의 물낯이 없고(이은 것까지 함께 푼 자리가 제자리다), 기슭에 걸친 것은 물과 기슭이 함께 받치는 데에서 멎는다 */ y = from.tied(k) ? null : from.float.at(k, w.p);
      if (y !== null && w.p[1] <= y + 0.02 && !(deep(k, [w.p[0], y, w.p[2]], q) < -LIFT)) return void submit([['things.move', k, o.n, o.at, { p: [w.p[0], y, w.p[2]], q }], ...(fell > 0.02 ? [noise(k, w.p, kin[i], fell)] : [])], k);
      if (calm) {
        /* 처음부터 거의 안 움직였으면 있던 데다 */ const d = Math.abs(w.p[0] - p0[0]) + Math.abs(w.p[2] - p0[2]);
        let p = d < SAME * 2 && Math.abs(q[1] - things.at(k, t).q[1]) + Math.abs(q[0] - things.at(k, t).q[0]) + Math.abs(q[2] - things.at(k, t).q[2]) < 0.004 ? [p0[0], w.p[1], p0[2]] : w.p.map((v) => Math.round(v * 1e5) / 1e5);
        const Q = p[0] === p0[0] && p[2] === p0[2] ? things.at(k, t).q : q;
        /* 공으로 굴린 것을 제 모양으로 앉힌다: 닿는 데까지 내리거나 묻힌 만큼 올린다 */ const h = deep(k, p, Q, w.shape?.map(boxOf)),
          sea = from.sunk(k, { p, q: Q })[0];
        /* 물에 잠긴 것이 뜨는 것이거나 딴것에 매였으면 물이나 이은 것이 함께 받친 것이라 안 내린다. 내리면 물이 도로 띄워 끝없이 되풀이한다. 올리는 것은 공으로 굴린 어긋남만큼만. 더 올리면 스치며 내려앉은 것을 그 옆의 것 위로 도로 올려놓아 끝없이 떨어진다 */ if (h !== null && h < (sea && (from.tied(k) || from.float.draft(k, sea.dens) !== null) ? 0 : 0.06) && h > -LIFT) p = [p[0], p[1] - h, p[2]];
        ops.push(['things.move', k, o.n, o.at, from.seat(k, p, Q)], ...(w.shape && w.shape !== o.shape ? [['things.shape', k, w.shape]] : []));
      } else ops.push(['things.move', k, o.n, o.at, { way: [p0, w.p], from: t - 1, v: dist(p0, w.p), end: t + 1, q, falls: 1, go: { v: b.v.map(tidy), w: b.w.map(tidy), ...(at(k)?.wind ? { wind: 1 } : {}), ...(at(k)?.root && !b.done ? { sunk: 1, root: at(k).root } : {}) } }]);
      if (hit[i] > 0.02 || (calm && fell > 0.02)) ops.push(noise(k, w.p, kin[i], Math.max(fell, hit[i] / (kin[i] * 9.8))));
      submit(ops, k);
      /* 멎으면 걸려 있던 것은 못에서 벗겨진다. 묶고 있는 끈은 남는다 */ if (calm)
        for (const c of things.kept(k)) {
          if (c.at.hung !== k || from.tied(c.k)) continue;
          const d = things.at(c.k, t);
          submit([['things.move', c.k, c.n, c.at, { p: d.p, q: d.q }]], k);
        }
    });
  };
  const tidy = (v) => Math.round(v * 1e6) / 1e6,
    dist = (a, b) => Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]) + (a[2] - b[2]) * (a[2] - b[2]));
  return {
    // moved: [{ k, from 떠난 자리 }]. 굳은 것이 버티는지는 받침의 법칙(strain)이 센다
    run: (moved, names) => {
      const t = time.now(),
        S = new Set(),
        around = (p, r) => {
          for (const n of things.near(p, r, t)) if (things.still(n.k)) S.add(n.k);
        };
      for (const m of moved) {
        const o = things.of(m.k),
          r = o ? things.form(m.k).reach : 0.6;
        if (o && things.still(m.k)) S.add(m.k);
        if (m.from?.p) {
          const b = m.from.on === undefined ? { p: [0, 0, 0], q: [0, 0, 0, 1] } : things.of(m.from.on) && things.at(m.from.on, t);
          if (b) around(m.from.on === undefined ? m.from.p : spin(b.q, m.from.p).map((v, i) => v + b.p[i]), r);
        }
      }
      /* 붙어 있던 것이 떨어졌다 */ for (const i of names?.get('joins') ?? []) {
        const j = joins.was(i);
        if (j && !joins.get(i)) for (const k of [j.a, j.b]) if (k && things.of(k) && things.still(k)) S.add(k);
      }
      /* 받침을 잃은 것을 모두 본 뒤에 한꺼번에 떨어뜨린다. 하나씩 하면 밑의 것과 그 위의 것이 함께 내려가는지가 번호를 탄다 */ const L = [];
      for (const k of [...S].sort((a, b) => a - b)) {
        const o = things.of(k);
        if (!(flows(k) || bodies.of(k)) || from.tied(k) || o.at.hung !== undefined || o.at.twig !== undefined) continue;
        /* 몸도 같다: 발밑이 없어지면 떨어진다 */ if (!from.borne(k)) L.push([k, drop(o, t)]);
      }
      for (const [k, ops] of L) if (ops) submit(ops, k);
    },
    // 떨어지던 것의 한 초가 찼다
    land: (k) => {
      const o = things.of(k),
        t = time.now(),
        w = o.at.way,
        p = w.at(-1),
        kg = things.kg(k);
      if (o.at.go) {
        /* 함께 움직이는 것은 함께 푼다. 처음 불릴 때 모두 */ const L = things.ways().filter((i) => things.of(i).at.go && things.of(i).at.end <= t);
        for (const ks of from.flocks(L, t)) step(ks, t);
        return;
      }
      if (from.gap(k, things.boxes(k, t), 0.05) === null && w[0][1] - p[1] >= GONE - 0.01) return submit(from.edge.off(k, truth.why.off, p), k);
      const h = w[0][1] - p[1],
        base = from.base(k, p, o.at.q),
        /* 부딪힌 뒤에 앉는다: 흐르는 것은 앉으면 거기 있던 더미의 것이 되어 저는 없다 */ sits = (L) =>
          submit([...L, ['things.move', k, o.n, o.at, things.seat(base, p, o.at.q, t)], ['news.put', { t, kind: 'event', p, what: { like: o.kind, n: o.n, fell: h }, loud: Math.min(1, 0.05 * kg * h) }]], k);
      if (base) return void sits(plop(k, base, p, h));
      /* 땅에 닿기 앞에 몸에 부딪혔다 */ const low = Math.min(...things.boxes(k, t).map((b) => b.c[1] - b.e[1])),
        hit = low < (ground.y(p[0], p[2]) ?? -Infinity) + 0.03 ? null : under(k, p, t).find((b) => things.boxes(b.k, t).some((c) => Math.abs(c.c[1] + c.e[1] - low) < 0.03));
      if (hit) return void sits(plop(k, hit.k, p, h));
      /* 땅에 닿은 것의 빠르기는 물낯이나 땅에 닿기까지의 높이에서 나온다. 물이 얕아 다 못 받은 것은 바닥이 받는다 */ const top = ground.level(p[0], p[2]) ?? -Infinity,
        sea = top > p[1] + 0.03 || from.float.at(k, p) !== null,
        fell = w[0][1] - Math.max(p[1], sea ? top : -Infinity);
      sits(fell > 0.03 ? plop(k, 0, p, fell, sea) : []);
    },
  };
};
