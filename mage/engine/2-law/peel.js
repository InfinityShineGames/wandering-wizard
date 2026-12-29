// 풀고 떼기. 감은 끈은 감은 것보다 빨리 풀리고, 끼운 것과 붙은 것은 버티는 힘보다 세게 쳐야 조금씩 빠진다. 푼 끈은 손에 남고 감긴 자국이 있다
import { toils } from '../0-kernel/toil.js';
import { effort, impact, labor, shove } from '../0-kernel/force.js';
import { HOOKS } from '../0-kernel/rub.js';
import { strength } from '../1-world/2-from/pushes.js';
export const needs = {
  read: ['things.of', 'things.dry', 'things.at', 'things.held', 'things.kg', 'bodies.of', 'time.now', 'joins.of', 'joins.get', 'from.find', 'from.can', 'from.cap', 'from.spot'],
  submit: ['joins.untie', 'joins.turn', 'things.grip', 'things.shape', 'things.move', 'bodies.feel', 'bodies.need', 'news.put'],
};
// 1초에 푸는 길이의 번(감는 것의 두 배쯤: 한 번에 30초). 잠정
const UNWIND = 1 / 30,
  /* 끼운 것은 이만큼 빼면(m), 붙은 것은 이만큼 벌리면 떨어진다. 잠정 */ PULL = 0.05,
  CRACK = 0.005,
  /* 쳐서 빼는 힘이 실리는 거리(m) */ KNOCK = 0.005,
  /* 끈을 당겨 푸는 손이 내는 일(W). 잠정 */ LOOSEN = 2;
export const make = (read, submit, truth) => {
  const { things, bodies, time, joins, from } = read;
  const dist = (p, q) => (p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1]) + (p[2] - q[2]) * (p[2] - q[2]);
  // 가리킨 데의 이음. 끈을 가리켰으면 그 끈의 것, 조각을 가리켰으면 거기서 가장 가까운 것
  const which = (g, who) => {
    if (g.join) return joins.get(g.join);
    const f = from.find(who, g.what, g.eyes),
      o = f && things.of(f.k);
    if (!o) return null;
    const L = o.at.hung !== undefined ? joins.of(o.at.hung).filter((j) => j.by.k === o.k) : joins.of(o.k),
      at = (j) => from.spot(j.a, j.pa),
      to = g.what.at ? f.p : g.what.p;
    return (
      L.map((j) => ({ j, p: at(j) }))
        .filter((x) => from.can(who, x.p, { k: o.k }))
        .sort((x, y) => dist(x.p, to) - dist(y.p, to) || x.j.i - y.j.i)[0]?.j ?? null
    );
  };
  // 이 사람이 1초에 얼마나 푸나 { rate, left 남은 것, stuck 힘이 모자라다 }
  const how = (g, who, j) => {
    if (j.by.k !== undefined) return { rate: UNWIND, left: j.by.turns - HOOKS, work: LOOSEN };
    const act = { dir: [0, 0, 1], size: Math.max(0.05, Math.min(1, g.size ?? 1)), S: strength(bodies.of(who)) },
      o = things.held(who)[g.with?.hand ?? 0],
      c = o ? { w: things.kg(o.k) / o.n } : null,
      cap = from.cap(j),
      F = c ? Math.max(shove(act), (2 * impact(c, act)) / KNOCK) : shove(act);
    return { work: effort(act), rate: c ? labor(c, act) : effort(act), left: cap * (j.by.fit ? PULL : CRACK) - (j.by.worn ?? 0), stuck: F < cap };
  };
  const go = (g, who, end) => {
    const j = which(g, who),
      t = time.now(),
      sec = t - (bodies.of(who).hands?.since ?? t - 1);
    if (!j) return false;
    const w = how(g, who, j),
      done = w.rate * sec,
      /* 끈을 푸는 것은 당기며 돌리는 만큼, 뜯는 것은 팔이 낸 일만큼 */ tire = ['bodies.need', who, toils((w.work ?? 0) * sec, bodies.of(who), things.dry(who))];
    if (w.stuck) {
      submit([tire, ['bodies.feel', who, { what: 'stuck' }]], who);
      return false;
    }
    if (done < w.left - 1e-6) {
      submit([tire, ['joins.turn', j.i, { by: j.by.k !== undefined ? { turns: j.by.turns - done } : { worn: (j.by.worn ?? 0) + done } }]], who);
      return end ? undefined : { ...g, join: j.i };
    }
    const ops = [tire, ['joins.untie', j.i]],
      o = j.by.k !== undefined ? things.of(j.by.k) : null;
    /* 다 푼 끈은 빈 손에 있다. 손이 다 찼으면 거기서 떨어진다 */ if (o?.at.hung !== undefined) {
      const p = things.at(o.k, t);
      ops.push(['things.shape', o.k, undefined, { ...(o.marks ?? {}), bent: 1 }]);
      if (things.held(who).length < 2) ops.push(['things.grip', o.k, o.n, [who]]);
      else ops.push(['things.move', o.k, o.n, o.at, { p: p.p, q: p.q }]);
    }
    submit(ops, who);
    return { ...g, join: j.i, over: 1 };
  };
  return {
    begin: () => {},
    due: (g, who) => {
      const j = which(g, who),
        w = j && how(g, who, j);
      return !w || w.stuck ? 1 : Math.max(1, w.left / w.rate);
    },
    wants: (g, who) => {
      const j = which(g, who);
      return j ? [{ on: 'join' + j.i, kind: 'use' }] : [];
    },
    done: (g, who) => (go(g, who, 1) === false ? false : undefined),
    sofar: (g, who) => go(g, who, 0) || g,
  };
};
