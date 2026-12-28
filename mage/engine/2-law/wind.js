// 감기. 손에 든 긴 것을 저 점에서 맞닿은 둘에 둘러 감는다. 감은 만큼 버틴다. 하다 말면 감은 데까지가 남는다
// 몇 번 감기나는 끈의 길이와 두 굵기에서, 얼마나 걸리나는 길이와 솜씨에서 나온다. 뻣뻣한 것은 감기지 않는다
import { longOf, spotOn } from '../0-kernel/cleave.js';
import { chance } from '../0-kernel/rand.js';
import { spin } from '../0-kernel/shape.js';
import { toils } from '../0-kernel/toil.js';
export const needs = {
  read: ['things.of', 'things.dry', 'things.at', 'things.form', 'things.held', 'things.near', 'things.still', 'bodies.of', 'time.now', 'time.seed', 'joins.of', 'from.find', 'from.can', 'from.skin', 'from.tieOf'],
  submit: ['things.move', 'joins.tie', 'joins.turn', 'bodies.learn', 'bodies.need'],
};
// 끈의 반지름(m) · 1초에 감는 길이(m). 옛 엔진은 한 번 두르는 데 1분쯤이었다. 잠정
const CORD = 0.006,
  PACE = 0.8 / 60,
  /* 끈을 팽팽히 당기는 힘(N). 잠정 */ PULL = 60,
  /* 두른 데서 이 안에 있어야 함께 묶인다(m) */ LOOP = 0.12,
  /* 이만큼은 감아야 걸린다(번) */ LEAST = 0.5,
  /* 매듭을 짓지 않은 것은 이만큼만 버틴다. 잠정 */ SLIP = 0.4;
export const make = (read, submit, truth, known) => {
  const { things, bodies, time, joins, from } = read;
  const skill = (who) => Math.min(1, bodies.of(who).skill[truth.skills.tie] ?? 0),
    pace = (who) => PACE / (1.5 - 0.6 * skill(who)),
    cord = (kind) => truth.kinds[kind]?.cord ?? CORD,
    /* 한 가닥의 길이(m) */ long = (k) => ((things.form(k).bulk / 1000) * (known.kinds[things.of(k).kind].fill ?? 1)) / (3.1416 * cord(things.of(k).kind) * cord(things.of(k).kind)),
    flows = (k) => !!known.kinds[things.of(k).kind].flows,
    into = (k, p) => {
      const w = things.at(k, time.now());
      return spin([-w.q[0], -w.q[1], -w.q[2], w.q[3]], p.map((v, i) => v - w.p[i])).map((v) => Math.round(v * 1e4) / 1e4);
    };
  // 저 점에서 함께 감길 둘. 겉이 가장 가까운 것부터. 생김새를 적었으면 그렇게 생긴 것만
  const pair = (to, rope) => {
    /* 누가 맞잡고 있는 것도 묶을 수 있다 */ const N = things.near(to.p, 1.2, time.now()),
      L = [...N, ...N.filter((o) => bodies.of(o.k)).flatMap((o) => things.held(o.k))]
      .filter((o, i, A) => A.indexOf(o) === i && o.k !== rope && (things.still(o.k) || o.at.hand) && !bodies.of(o.k) && !flows(o.k) && o.at.hung === undefined && o.at.twig === undefined)
      .map((o) => ({ k: o.k, kind: o.kind, d: from.skin(o.k, to.p), s: JSON.stringify([o.kind, things.at(o.k, time.now()).p]) }))
      .filter((o) => o.d < LOOP)
      .sort((a, b) => (Math.abs(a.d - b.d) > 1e-6 ? a.d - b.d : a.s < b.s ? -1 : 1));
    const a = L.find((o) => to.like === undefined || o.kind === to.like),
      b = L.find((o) => o !== a && (to.and === undefined || o.kind === to.and));
    return a && b ? [a.k, b.k] : null;
  };
  // 둘을 함께 두르는 길이(m)
  const round = (a, b, p) =>
    [a, b].reduce((s, k) => {
      const f = things.form(k),
        g = longOf(f.parts[spotOn(f.parts, into(k, p)).i]);
      return s + 6.283 * Math.sqrt(g.area / 3.1416);
    }, 0);
  // 이 사람이 감고 있는 것 { a, b, k 끈, j 벌써 생긴 이음, one 한 번 두르는 길이, turns 감은 만큼, most 끝까지 감으면 }
  const look = (g, who) => {
    if (!g.to?.p) return null;
    const near = (a, b) => from.can(who, g.to.p, { k: a }) || from.can(who, g.to.p, { k: b });
    if (g.tied) {
      const j = joins.of(g.tied[0]).find((x) => x.by.k !== undefined && [x.a, x.b].includes(g.tied[1]) && things.of(x.by.k)?.kind === g.tied[2]),
        k = j?.by.k;
      if (!j || !near(j.a, j.b)) return null;
      const one = round(j.a, j.b, g.to.p);
      return { a: j.a, b: j.b, k, j, one, turns: j.by.turns, most: Math.min(g.turns ?? 1e9, (things.of(k).n * long(k)) / one) };
    }
    const f = from.find(who, g.what),
      o = f && things.of(f.k);
    if (!o || o.at.hand?.length !== 1 || o.at.hand[0] !== who || !from.tieOf(o.kind)) return null;
    const P = pair(g.to, f.k);
    if (!P || !near(...P)) return null;
    const one = round(P[0], P[1], g.to.p),
      n = Math.min(o.n, g.n ?? 1);
    return { a: P[0], b: P[1], k: f.k, one, n, turns: 0, most: Math.min(g.turns ?? 1e9, (n * long(f.k)) / one) };
  };
  const go = (g, who, end) => {
    const L = look(g, who),
      t = time.now(),
      sec = t - (bodies.of(who).hands?.since ?? t - 1);
    if (!L || L.most < LEAST) return false;
    const add = (pace(who) * sec) / L.one,
      turns = Math.min(L.most, L.turns + add),
      s = skill(who),
      over = end && turns >= L.most - 1e-6,
      /* 얼마나 단단히: 솜씨와 그날의 손. 옛 엔진의 식 */ firm = Math.min(1, 0.5 + 0.45 * s + 0.14 * (chance(time.seed(), t, bodies.of(who).key, '매듭') - 0.5)),
      ops = [
        ['bodies.need', who, toils(PULL * pace(who) * sec, bodies.of(who), things.dry(who))],
        ['bodies.learn', who, truth.skills.tie, (1 - s) * 0.00003 * sec],
      ];
    if (L.j) ops.push(['joins.turn', L.j.i, { by: { turns }, ...(over ? { firm } : {}) }]);
    else {
      /* 아직 한 바퀴도 못 둘렀으면 끈은 손에 있다 */ if (turns < LEAST) return end ? false : g;
      const o = things.of(L.k),
        p = g.to.p;
      ops.unshift(['things.move', L.k, L.n, o.at, { hung: L.a, on: L.a, p: into(L.a, p) }], ['joins.tie', { a: L.a, pa: into(L.a, p), b: L.b, pb: into(L.b, p), by: { k: { of: 0 }, turns }, firm: over ? firm : SLIP * firm }]);
    }
    submit(ops, who);
    return { ...g, tied: [L.a, L.b, things.of(L.k)?.kind ?? L.j?.kind ?? g.tied?.[2]] };
  };
  return {
    begin: () => {},
    due: (g, who) => {
      const L = look(g, who);
      return !L || L.most < LEAST ? 1 : Math.max(1, ((L.most - L.turns) * L.one) / pace(who));
    },
    wants: (g, who) => {
      const L = look(g, who);
      return L ? [{ on: L.k, kind: 'use' }] : [];
    },
    done: (g, who) => (go(g, who, 1) ? undefined : false),
    sofar: (g, who) => go(g, who, 0) || g,
  };
};
