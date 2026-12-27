// 다침과 부서짐. 방금 부딪힌 것마다 받은 세기가 몸에는 상처로, 그릇과 돌에는 금으로 남는다. 떨어진 것도 던진 것도 휘두른 것도 넘어진 몸도 같은 식이다. 누가 왜 그랬는지는 모른다
// 셋보다 많은 함수를 제출하는 까닭: 한 번 맞은 것이 상처 · 앓음 · 쓰러짐 · 손에 든 것 놓침으로 한꺼번에 나타난다
import { TOUGH, FATAL, DOWN, NOTE, dent, pile, vital, illOf, share, partAt, bearJ, bears } from '../0-kernel/harm.js';
import { cleave, longOf, settle, shifted, spotOn } from '../0-kernel/cleave.js';
import { spin } from '../0-kernel/shape.js';
export const needs = {
  read: ['things.of', 'things.at', 'things.form', 'things.pose', 'things.held', 'things.seat', 'things.in', 'things.kg', 'things.load', 'things.near', 'bodies.of', 'time.now', 'ground.cellOf', 'ground.y', 'blows.all', 'joins.of', 'from.hard', 'from.up', 'from.floors', 'from.touches'],
  submit: ['bodies.hurt', 'bodies.ail', 'bodies.feel', 'bodies.wake', 'bodies.die', 'things.let', 'things.shape', 'things.move', 'things.gain', 'things.lose', 'ground.pour', 'news.put', 'blows.clear', 'joins.untie'],
  on: ['blows.put', 'things.place'],
};
// 이만큼 세게 맞으면 든 것을 놓친다(J). 옛 hurt.js
const SHAKEN = 60;
export const make = (read, submit, truth, known) => {
  const { things, bodies, time, ground, from, blows, joins } = read;
  // 몸의 어디를 맞았나: 몸의 막대에서 발부터 잰 높이와, 옆으로 벗어난 만큼
  const where = (k, p) => {
    const w = things.at(k, time.now()),
      f = things.form(k).parts[0],
      l = spin([-w.q[0], -w.q[1], -w.q[2], w.q[3]], p.map((v, i) => v - w.p[i])),
      [a, b] = f.rod,
      d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      n = d[0] * d[0] + d[1] * d[1] + d[2] * d[2],
      s = ((l[0] - a[0]) * d[0] + (l[1] - a[1]) * d[1] + (l[2] - a[2]) * d[2]) / n;
    return partAt(Math.max(0, Math.min(1, s)), Math.abs(l[0]));
  };
  const hurt = (k, L) => {
    const b = bodies.of(k),
      t = time.now();
    if (!b.alive) return;
    const skin = from.hard(k),
      ops = [],
      W = Object.fromEntries(Object.entries(b.wounds).map(([n, v]) => [n, v / 100])),
      S = {} /* 부위마다 이번에 상한 만큼 */;
    let top = 0,
      hit = null;
    for (const o of L) {
      const part = o.part ?? where(k, o.p),
        E = o.J * (o.hard === Infinity ? 1 : share(skin, o.hard)) * (o.edge ?? 1);
      S[part] = pile(S[part], dent(part, E));
      if (E > top) {
        top = E;
        hit = { part, o };
      }
    }
    for (const n in S)
      if (S[n] > NOTE) {
        const v = pile(W[n], S[n]);
        ops.push(['bodies.hurt', k, n, (v - (W[n] ?? 0)) * 100]);
        W[n] = v;
      }
    /* 아프지 않아도 닿은 것은 느낀다 */ if (top > 1) ops.push(['bodies.feel', k, { what: 'hit', where: hit.part, n: Math.round(top), dir: hit.o.dir.map((v) => Math.round(v * 100) / 100) }]);
    if (b.asleep && top > 2) ops.push(['bodies.wake', k, t]);
    const ill = illOf(W);
    if (ops.some(([f]) => f === 'bodies.hurt') && ill > b.sick) ops.push(['bodies.ail', k, ill - b.sick]);
    if (ops.length) submit(ops, k);
    if (vital(W) > FATAL) return void submit([['bodies.die', k, t, hit.part]], k);
    const down = Math.max(b.sick, ill) > DOWN && b.sick <= DOWN;
    if (down || top > SHAKEN) for (const o of things.held(k)) submit([['things.let', o.k, k, { p: things.at(o.k, t).p, q: things.at(o.k, t).q }]], k);
    if (down && things.pose(k) !== 'lie' && !things.of(k).at.hand && things.of(k).at.back === undefined) {
      const w = things.at(k, t),
        o = things.of(k),
        f = from.floors(w.p[0], w.p[2], k).find((s) => !s.slight && s.y <= w.p[1] + 0.1);
      submit([['things.move', k, 1, o.at, things.seat(f?.k ?? 0, [w.p[0], f?.y ?? w.p[1], w.p[2]], w.q, t)], ['things.shape', k, from.up(k, 'lie')]], k);
    }
  };
  // 물건이 이 세기에 부서지나. 부서지면 맞은 데에서 갈라지고, 담겼던 것이 쏟아진다
  const crack = (k, b) => {
    const o = things.of(k),
      K = truth.kinds[o.kind] ?? {},
      f = things.form(k);
    if (f.flows) return;
    const w = things.at(k, time.now()),
      p = spin([-w.q[0], -w.q[1], -w.q[2], w.q[3]], b.p.map((v, i) => v - w.p[i])),
      x = spotOn(f.parts, p),
      m = truth.mats[f.parts[x.i].mat ?? known.kinds[o.kind].mat],
      each = things.kg(k) / o.n;
    /* 산 나무와 땅에 박힌 큰 것은 휘어 버틴다: 그것은 받침의 법칙이 센다 */ if (K.stiff || K.tear) return;
    const most = K.cracks ?? K.tough ?? bearJ(m, each, K.hold ?? m.hold);
    if (!(b.J > most)) return;
    const g = longOf(f.parts[x.i]),
      s = Math.max(-0.6 * g.l, Math.min(0.6 * g.l, x.s)),
      R = cleave(f.parts, x.i, s);
    const marks = { ...o.marks, broken: 1 },
      st = Object.fromEntries(Object.entries(o.s).filter(([n]) => n !== 'work')),
      t = time.now(),
      ops = [];
    /* 이어진 채로 부서지면 이음이 그대로 남은 쪽을 붙든다 */ const inside = things.in(k);
    for (const c of inside) {
      const n = c.n;
      if (known.kinds[c.kind].flows && truth.mats[known.kinds[c.kind].mat].dens === 1000 && truth.mats[known.kinds[c.kind].mat].hard < 1000) {
        const cell = ground.cellOf(w.p[0], w.p[2]);
        if (cell >= 0) {
          ops.push(['ground.pour', cell, n], ['things.lose', c.k, n, c.at]);
          continue;
        }
      }
      ops.push(['things.move', c.k, n, c.at, { p: [w.p[0], w.p[1] + 0.02, w.p[2]], q: w.q }]);
    }
    const free = (at) => (at.way || at.p ? at : { p: w.p, q: w.q });
    if (R.length < 2) {
      if (o.marks?.broken) return;
      ops.push(['things.shape', k, undefined, { broken: 1 }]);
    } else if (o.n > 1) {
      /* 포갠 것 가운데 맨 위의 하나 */ ops.push(['things.lose', k, 1, o.at]);
      for (const g1 of R) {
        const C = settle(g1);
        ops.push(['things.gain', { kind: o.kind, n: 1, shape: C.parts, s: st, marks }, { p: shifted(w.p, w.q, C.off), q: w.q }]);
      }
    } else {
      const [a, ...rest] = R.sort((u, v) => v.length - u.length);
      ops.push(['things.shape', k, a, { broken: 1 }]);
      for (const g1 of rest) {
        const C = settle(g1),
          at = o.at.way ? { ...free(o.at), way: o.at.way.map((v) => shifted(v, w.q, C.off)) } : { p: shifted(w.p, w.q, C.off), q: w.q };
        ops.push(['things.gain', { kind: o.kind, n: 1, shape: C.parts, s: st, marks }, at]);
      }
    }
    submit(ops, k);
    submit([['news.put', { t, kind: 'event', p: w.p, what: { like: o.kind, n: 1, how: 'broke' }, loud: Math.min(1, 0.15 + 0.3 * (m.ring ?? 0) + 0.002 * b.J) }]], k);
  };
  // 몸이 받치고 있는 무게. 버티는 만큼을 넘으면 눌려 다친다. 무게가 달라진 때에 한 번 센다
  const crushed = (k) => {
    const b = bodies.of(k);
    if (!b?.alive || things.of(k).at.way) return;
    const over = from.touches(k).filter((x) => x.k && x.n[1] < -0.5);
    if (!over.length) return;
    const F = 9.8 * [...new Set(over.map((x) => x.k))].reduce((s, i) => s + things.load(i) / Math.max(1, new Set(from.touches(i).filter((x) => x.n[1] > 0.5).map((x) => x.k)).size), 0),
      most = bears(things.kg(k));
    /* 넘친 힘이 몸을 5cm 누르는 일 */ return F > most ? { on: k, part: 'body', dir: [0, -1, 0], J: (F - most) * 0.05, hard: Infinity } : null;
  };
  return {
    run: (moved, names) => {
      const L = blows.all(),
        by = new Map();
      for (const b of L) if (things.of(b.on)) (by.get(b.on) ?? by.set(b.on, []).get(b.on)).push(b);
      if (L.length) submit([['blows.clear']], 0);
      /* 새로 얹힌 것 밑의 몸 */ for (const m of moved) {
        const o = things.of(m.k);
        if (!o?.at.p || !o.at.on || !bodies.of(o.at.on)) continue;
        const c = crushed(o.at.on);
        if (c) (by.get(c.on) ?? by.set(c.on, []).get(c.on)).push(c);
      }
      for (const [k, A] of [...by].sort((a, b) => a[0] - b[0])) {
        if (bodies.of(k)) hurt(k, A);
        else for (const b of [...A].sort((x, y) => y.J - x.J).slice(0, 1)) if (things.of(k)) crack(k, b);
      }
      void names;
      void joins;
      void TOUGH;
    },
  };
};
