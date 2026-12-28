// 떨어짐. 움직이기 시작한 것이 떨어지고 넘어지고 구르고 미끄러지다 멎는다. 까닭은 묻지 않는다: 밑이 없어졌는지 던져졌는지 맞았는지 모른다
// 굳은 것은 초마다 굳은 몸의 계산을 한 번 돌린다. 그 초에 사람이 어디로 비켰는지를 알고 돌리므로, 비킨 사람은 맞지 않는다. 흐르는 것과 몸은 곧게 내려온다
import { spin, moved as lay } from '../0-kernel/shape.js';
import { flow, placeOf } from '../0-kernel/tumble.js';
import { plunge, share } from '../0-kernel/harm.js';
import { stands, parted } from '../0-kernel/yields.js';
export const needs = {
  read: ['things.of', 'things.at', 'things.kg', 'things.form', 'things.boxes', 'things.near', 'things.still', 'things.seat', 'things.ways', 'things.pose', 'things.kept', 'things.on', 'bodies.of', 'time.now', 'joins.get', 'joins.was', 'ground.y', 'ground.level', 'ground.half', 'from.borne', 'from.gap', 'from.base', 'from.tied', 'from.seat', 'from.scene', 'from.flocks', 'from.hard', 'from.bed', 'from.round', 'from.driven', 'from.float', 'from.flex', 'from.touches', 'from.named'],
  submit: ['things.move', 'things.lose', 'news.put', 'blows.put'],
  on: ['things.place', 'joins', 'ground'],
};
// 땅 끝 아래로 이만큼 내려가면 세계에서 떠난 것이다(m). 잠정
const GONE = 25,
  LIFT = 0.02,
  /* 이보다 덜 움직였고 덜 돌았으면 그 자리에 도로 앉은 것이다(m) */ SAME = 0.004;
export const make = (read, submit, truth, known) => {
  const { things, bodies, time, ground, joins, from } = read;
  const flows = (k) => !!known.kinds[things.of(k).kind].flows;
  // 흐르는 것과 몸: 밑에 닿을 데까지 곧게
  const drop = (o, t) => {
    const w = things.at(o.k, t),
      p = w.p,
      /* 흐르는 것은 밑에 있는 몸에 먼저 닿는다 */ flesh = flows(o.k) ? things.near(p, 0.05, t).filter((b) => bodies.of(b.k) && things.still(b.k)).flatMap((b) => things.boxes(b.k, t)) : [],
      /* 모양의 어디든 먼저 닿는 데까지 */ h = from.gap(o.k, things.boxes(o.k, t), undefined, flesh),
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
  // 땅이나 물에 부딪혔다 h { p, n, J, v, many, w 물낯 }. 떨어진 것도 받는 것도 같은 세기를 받는다
  const met = (k, h) => {
    const M = from.bed(h.p, h.w);
    submit([['blows.put', { on: k, p: h.p, at: h.at ?? h.p, dir: h.n, J: h.J, P: (2 * h.J) / Math.max(0.3, h.v), E: h.J / (h.many ?? 1), round: Infinity, hard: stands(M, h.v), fell: 1 }], ['blows.put', { on: 0, p: h.p, dir: h.n.map((v) => -v), J: h.J, P: 0, v: h.v, foot: footOf(k), hard: from.hard(k), with: things.of(k).kind, ...(h.w ? { sea: 1 } : {}) }]], k);
  };
  // 몸이나 흐르는 것이 땅과 물에 준 것
  const push = (k, h) => submit([['blows.put', { on: 0, p: h.p, dir: [0, -1, 0], J: h.J, P: 0, v: h.v, foot: footOf(k), hard: from.hard(k), with: things.of(k).kind, ...(h.w ? { sea: 1 } : {}) }]], k);
  // 떨어진 몸은 부위마다 제 무게만큼 받는다. h 높이, hard 받는 것이 버티는 압력, 물이 받은 몫은 따로
  const bruise = (k, h, hard, sea) => {
    const b = bodies.of(k),
      p = things.at(k, time.now()).p,
      A = [[h, hard, 0], ...(sea ? [[sea.h, sea.hard, 1]] : [])];
    for (const [far, Y, w] of A) {
      if (far <= 0.3) continue;
      const skin = from.hard(k),
        /* 살보다 약하게 누르는 것에는 눌렸다 도로 펴진다. 품는 세기는 누르는 압력의 제곱을 따른다 */ gives = Math.min(1, Y / skin),
        E = plunge(things.kg(k), far, things.pose(k), b.alive && !b.asleep && !w, share(skin, Y) * gives * gives);
      const ops = Object.keys(E).filter((part) => E[part] > 1).map((part) => ['blows.put', { on: k, p, dir: [0, 1, 0], J: E[part], P: 0, hard: Infinity, part, fell: 1 }]);
      if (ops.length) submit(ops, k);
    }
  };
  // 놓여만 있는 것인가: 이어지지도 박히지도 걸리지도 않아, 맞으면 밀려날 수 있는 것
  const loose = (k) => {
    const o = things.of(k);
    return !!o && things.still(k) && !bodies.of(k) && !flows(k) && !from.tied(k) && o.at.hung === undefined && o.at.twig === undefined && !from.touches(k).some((x) => !x.k && x.d > 0.08);
  };
  // 움직이는 것들의 한 초. 가다가 놓여만 있는 것을 받치지 않는 쪽으로 치면 그것도 함께 푼다: 가벼운 것은 가벼운 만큼만 받고 튀고, 친 것도 그만큼만 느려진다
  const step = (ks, t) => {
    const at = (k) => things.of(k).at.go,
      woke = [],
      had = new Set(ks);
    let N, was, kin, r;
    for (;;) {
      N = from.scene([...ks, ...woke], t - 1, { go: at, walked: 1 });
      N.B.forEach((b, i) => (i < ks.length ? from.driven(b, at(b.k).wind) : (b.still = 13)));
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
      const me = ks[h.i],
        to = h.g || h.w ? 0 : h.s !== undefined ? N.S[h.s].k : ks[h.b],
        P = (2 * h.J) / Math.max(0.3, h.v),
        like = (k) => (k ? things.of(k).kind : undefined);
      hit[h.i] += h.J;
      if (!to) {
        met(me, h);
        continue;
      }
      submit([['blows.put', { on: me, p: h.p, at: h.at, dir: h.n, J: h.J, P, E: h.J / h.many, round: from.round(to), hard: from.hard(to), with: like(to), fell: 1 }], ['blows.put', { on: to, p: h.p, dir: h.n.map((v) => -v), J: h.J, P, E: h.J / h.many, round: from.round(me), hard: from.hard(me), with: like(me), ...(h.b !== undefined ? { fell: 1 } : {}) }]], me);
    }
    N.B.forEach((b, i) => {
      const k = ks[i],
        o = things.of(k),
        w = placeOf(b),
        p0 = things.at(k, t).p,
        fell = was[i][1] - b.p[1],
        q0 = things.at(k, t).q;
      /* 함께 풀었지만 제자리에 남은 것 */ if (woke.includes(k) && dist(p0, w.p) < SAME && Math.abs(w.q[0] - q0[0]) + Math.abs(w.q[1] - q0[1]) + Math.abs(w.q[2] - q0[2]) < SAME) return;
      if (w.p[1] < (ground.y(w.p[0], w.p[2]) ?? 0) - GONE || Math.max(Math.abs(w.p[0]), Math.abs(w.p[2])) > ground.half) return void submit([['things.lose', k, o.n, o.at, truth.why.off]], k);
      const q = w.q.map((v) => Math.round(v * 1e6) / 1e6),
        ops = [],
        /* 뜨는 것은 물낯에서 멎는다. 거기서 떠내려가는 것은 물의 법칙이 한다. 매인 것은 멎을 때까지 이음을 두고 돈다 */ y = from.float.at(k, w.p);
      if (y !== null && w.p[1] <= y + 0.02 && (r.quiet || !from.tied(k))) return void submit([['things.move', k, o.n, o.at, { p: [w.p[0], y, w.p[2]], q }], ...(fell > 0.02 ? [noise(k, w.p, kin[i], fell)] : [])], k);
      if (r.quiet) {
        /* 처음부터 거의 안 움직였으면 있던 데다 */ const d = Math.abs(w.p[0] - p0[0]) + Math.abs(w.p[2] - p0[2]);
        let p = d < SAME * 2 && Math.abs(q[1] - things.at(k, t).q[1]) + Math.abs(q[0] - things.at(k, t).q[0]) + Math.abs(q[2] - things.at(k, t).q[2]) < 0.004 ? [p0[0], w.p[1], p0[2]] : w.p.map((v) => Math.round(v * 1e5) / 1e5);
        const Q = p[0] === p0[0] && p[2] === p0[2] ? things.at(k, t).q : q;
        /* 공으로 굴린 것을 제 모양으로 앉힌다: 닿는 데까지 내리거나 묻힌 만큼 올린다 */ const h = from.gap(k, things.form(k).boxes.map((x) => lay(x, p, Q)), 0.06);
        /* 올리는 것은 공으로 굴린 어긋남만큼만. 더 올리면 스치며 내려앉은 것을 그 옆의 것 위로 도로 올려놓아 끝없이 떨어진다 */ if (h !== null && h < 0.06 && h > -LIFT) p = [p[0], p[1] - h, p[2]];
        ops.push(['things.move', k, o.n, o.at, from.seat(k, p, Q)]);
      } else ops.push(['things.move', k, o.n, o.at, { way: [p0, w.p], from: t - 1, v: dist(p0, w.p), end: t + 1, q, falls: 1, go: { v: b.v.map(tidy), w: b.w.map(tidy), ...(at(k)?.wind ? { wind: 1 } : {}), ...(at(k)?.root && !b.done ? { sunk: 1, root: at(k).root } : {}) } }]);
      if (hit[i] > 0.02 || (r.quiet && fell > 0.02)) ops.push(noise(k, w.p, kin[i], Math.max(fell, hit[i] / (kin[i] * 9.8))));
      submit(ops, k);
      /* 멎으면 걸려 있던 것은 못에서 벗겨진다. 묶고 있는 끈은 남는다 */ if (r.quiet)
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
      if (from.gap(k, things.boxes(k, t), 0.05) === null && w[0][1] - p[1] >= GONE - 0.01) return void submit([['things.lose', k, o.n, o.at, truth.why.off]], k);
      const h = w[0][1] - p[1],
        b = bodies.of(k),
        base = from.base(k, p, o.at.q),
        ops = [
          ['things.move', k, o.n, o.at, things.seat(base, p, o.at.q, t)],
          ['news.put', { t, kind: 'event', p, what: { like: o.kind, n: o.n, fell: h }, loud: Math.min(1, 0.05 * kg * h) }],
        ];
      submit(ops, k);
      if (base) return b ? bruise(k, h, from.hard(base)) : undefined;
      /* 몸도 땅과 물에 부딪힌다. 빠르기는 물낯이나 땅에 닿기까지의 높이에서 나오고, 물이 얕아 다 못 받은 것은 바닥이 받는다 */ const top = ground.level(p[0], p[2]) ?? -Infinity,
        sea = top > p[1] + 0.03 || from.float.at(k, p) !== null,
        fell = w[0][1] - Math.max(p[1], sea ? top : -Infinity);
      if (!(fell > 0.03)) return;
      const v = Math.sqrt(2 * 9.8 * fell),
        J = kg * 9.8 * fell,
        q = [p[0], ground.y(p[0], p[2]) ?? p[1], p[2]],
        took = sea ? parted(from.bed(p, 1), { J, v, foot: footOf(k) }).J : 0;
      if (took) push(k, { p: [p[0], top, p[2]], J: took, v, w: 1 });
      if (J - took > 1) push(k, { p: q, J: J - took, v: v * Math.sqrt(1 - took / J) });
      if (b) bruise(k, fell * (1 - took / J), stands(from.bed(q), v), took && { h: (fell * took) / J, hard: stands(from.bed(p, 1), v) });
    },
  };
};
