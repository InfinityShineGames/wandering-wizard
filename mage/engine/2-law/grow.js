// 자람. 한 시간마다 포기가 자라고, 여문 만큼 달리고, 흙이 마르고, 잡풀이 난다. 물에 잠기거나 깔리면 시든다
// 셋보다 많은 함수를 제출하는 까닭: 포기 하나의 한 시간이라 떼면 같은 포기를 여러 번 훑는다
import { nowOf } from '../0-kernel/force.js';
import { chance } from '../0-kernel/rand.js';
import { NOTURN } from '../0-kernel/shape.js';
import { grounded } from '../0-kernel/touch.js';
import { DUNG, lean, ROOT } from '../0-kernel/soil.js';
export const needs = {
  read: ['growth.all', 'things.of', 'things.kept', 'things.near', 'things.form', 'things.formOf', 'things.boxes', 'things.load', 'things.at', 'things.still', 'bodies.of', 'ground.water', 'ground.y', 'ground.moist', 'ground.fed', 'time.now', 'time.seed', 'from.air'],
  submit: ['growth.grow', 'growth.wilt', 'growth.shade', 'growth.reap', 'growth.seed', 'growth.bud', 'ground.feed', 'things.gain', 'things.lose', 'things.move'],
  on: ['things.place'],
};
// 한 번에 세는 동안(초) · 물기가 이만하면 목이 마르다, 이만하면 바싹 말랐다. 볕 좋은 날이 네댓새 이어진 만큼(옛 자료의 닷새). 잠정 · 매달린 데를 스치는 바람이 이보다 셀 때부터 떨어지고, 그보다 SHAKES 만큼 셀 때마다 하나씩의 몫이 진다(m/s). 옛 grown.js 의 12와 60(10m 높이의 바람)을 2m 높이로 옮긴 것. 잠정
const HOUR = 3600,
  THIRST = 0.15,
  PARCH = 0.02,
  GALE = 8.7,
  SHAKES = 43.5,
  /* 씨를 뿌려 포기 하나가 서는 데 드는 낟알(kg) */ SEED = 0.3,
  /* 볕을 하나도 못 받으면 이만큼(시간) 만에 죽는다. 풀밭에 널을 덮어 둔 동안. 잠정 */ DARK = 15 * 24,
  /* 땅에 닿은 것으로 치는 틈(m). 잠정 */ TOUCH = 0.05;
const sum = (L) => L.sort((a, b) => a - b).reduce((s, v) => s + v, 0);
export const make = (read, submit, truth, known) => {
  const { growth, things, bodies, ground, time, from } = read,
    why = truth.why;
  // 땅심이 덜한 만큼. 옛 엔진의 식
  const rich = (o, g) => (g.poor ? g.poor.slope - ((g.poor.slope - g.poor.least) * lean(ground.fed(o.p[0], o.p[2], ROOT))) / 1.125 : 1),
    thirst = (o, moist) => (!o.dry || moist >= THIRST ? 1 : moist >= PARCH || !o.dry.worst ? o.dry.times : o.dry.worst);
  const lying = (o, r, ok) => things.near(o.p, r, time.now()).filter((x) => x.at.p && x.at.twig === undefined && things.still(x.k) && !bodies.of(x.k) && ok(x));
  // 달린다. 가장 덜 달린 데에 하나씩
  const hang = (o, g, n, L, S) => {
    const at = (s) => ({ twig: o.k, p: s.p, ...(s.q ? { q: s.q } : {}) }),
      has = (s) => L.filter((x) => x.kind === g.kind && x.at.p.every((v, i) => v === s.p[i])).reduce((m, x) => m + x.n, 0),
      s = S.map((s, i) => [has(s), i, s]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0][2];
    return ['things.gain', { kind: g.kind, n, s: g.s ?? {} }, at(s), why.grow];
  };
  // 포기 없이 저절로 나는 데: 둘레 어딘가에 떨어져 있다
  const lies = (o, g, i, t) => {
    const a = chance(time.seed(), t, o.k, '어디 x', i) * 2 - 1,
      b = chance(time.seed(), t, o.k, '어디 z', i) * 2 - 1,
      p = [o.p[0] + a * o.r * 0.7, 0, o.p[2] + b * o.r * 0.7];
    p[1] = ground.y(p[0], p[2]) ?? o.p[1];
    return ['things.gain', { kind: g.kind, n: 1, s: g.s ?? {} }, { p, q: NOTURN }, why.come];
  };
  /* 보이지 않는 데(여울, 숲 바닥)에는 모양이 없다 */ const shapeOf = (o) => (known.kinds[o.kind] ? things.formOf(o.kind) : null);
  // 두 네모 [처음, 끝]이 겹치는 길이
  const lap = (a, b, c, d) => Math.max(0, Math.min(b, d) - Math.max(a, c)),
    /* 이 포기 위에 멈춰 있는 것들. 산 몸도 같다 */ above = (o, F, t) => things.near(o.p, F.reach, t).filter((x) => x.at.p && x.at.twig === undefined && x.at.hung === undefined && things.still(x.k)),
    /* 낱낱이 뭉친 것은 뭉친 것이 눌리는 압력으로 버틴다 */ stem = (kind) => ((m) => nowOf(m.pile ? { ...m, hard: m.pile.hard } : m).hard)(truth.mats[known.kinds[kind].mat]);
  // 지금 이 포기가 { dark 볕을 못 받는 몫, snap 꺾인 몫 }
  const pressed = (o, F, t) => {
    const S = above(o, F, t),
      size = 4 * F.hi[0] * F.hi[2],
      over = (c, e) => lap(o.p[0] + F.lo[0], o.p[0] + F.hi[0], c[0] - e[0], c[0] + e[0]) * lap(o.p[2] + F.lo[2], o.p[2] + F.hi[2], c[2] - e[2], c[2] + e[2]);
    return {
      /* 땅에 닿아 덮은 것만 본다. 볕과 가림을 제대로 읽는 것은 빛의 법칙이 한다 */ dark: Math.min(
        1,
        sum(
          S.map((x) => {
            const f = things.form(x.k),
              q = things.at(x.k, t).p;
            return q[1] + f.lo[1] - o.p[1] < TOUCH ? lap(o.p[0] + F.lo[0], o.p[0] + F.hi[0], q[0] + f.lo[0], q[0] + f.hi[0]) * lap(o.p[2] + F.lo[2], o.p[2] + F.hi[2], q[2] + f.lo[2], q[2] + f.hi[2]) : 0;
          }),
        ) / size,
      ),
      /* 땅에 닿은 조각들이 무게를 나눠 싣는다. 누른 힘 ÷ 닿은 넓이가 버티는 압력을 넘으면 그 밑의 줄기가 꺾인다. 줄기마다 버티는 힘이 반쯤씩 다르다 */ snap: Math.min(
        1,
        sum(
          S.map((x) => {
            const B = things.boxes(x.k, t).filter((b) => grounded(b, ground.y)),
              press = (things.load(x.k) * 9.8) / Math.max(1e-6, sum(B.map((b) => 4 * b.e[0] * b.e[2])));
            return sum(B.map((b) => over(b.c, b.e))) * Math.max(0, Math.min(1, press / stem(o.kind) - 0.5));
          }),
        ) / size,
      ),
    };
  };
  // 무엇이 얹히거나 치워진 그 초에: 눌린 데는 그때 꺾이고, 덮인 데는 그때부터 덮인 만큼 센다. 여태 덮여 있던 만큼은 여기서 시든다
  const shade = (o, F, t) => {
    const { v: was = 0, t: from = t } = o.dim ?? {},
      now = pressed(o, F, t),
      hurt = (was * (t - from)) / HOUR / DARK + Math.max(0, o.live + now.snap - 1);
    return { now, hurt, ops: now.dark !== was || (was && t > from) ? [['growth.shade', o.k, now.dark, t]] : [] };
  };
  const day = HOUR / 86400;
  const one = (o, t) => {
    const ops = [],
      deep = ground.water(o.p[0], o.p[2]),
      moist = ground.moist(o.p[0], o.p[2]),
      L = things.kept(o.k).filter((x) => x.at.twig === o.k),
      many = (kind) => L.reduce((n, x) => (x.kind === kind ? n + x.n : n), 0);
    const base = o.of !== undefined ? things.of(o.of) : 1,
      F = !base ? null : o.of !== undefined ? things.form(o.of) : shapeOf(o),
      /* 숨 쉬는 데가 물 위에 있어야 산다. 키의 반이 잠기면 모자라기 시작해 다 잠기면 막힌다. 속으로 숨을 나르는 물풀은 제가 견디는 깊이(breathes)가 따로 있다 */ sunk = F ? Math.max(0, Math.min(1, deep / (o.breathes ?? F.hi[1] / 2) - 1)) : 0,
      /* 덮이고 눌린 것 */ D = F && o.of === undefined ? shade(o, F, t) : null,
      hurt = 0.024 * sunk + (D?.hurt ?? 0),
      /* 덮이지 않은 데는 도로 자란다 */ heal = o.live > 0 && o.live < 1 && !sunk ? 0.04 * day * (0.5 + o.live) * (1 - (D?.now.dark ?? 0)) : 0,
      ill = !base ? o.live : hurt - heal;
    if (D) ops.push(...D.ops);
    if (ill) ops.push(['growth.wilt', o.k, ill]);
    /* 받치던 나무가 없어졌거나 매달린 데에 센 바람이 불면 떨어진다 */ let part = 0;
    for (const x of base && o.of === undefined ? [] : L) {
      const q = base ? Math.max(0, Math.min(0.6, (from.air(x.k).v - GALE) / SHAKES)) : 1,
        n = !q ? 0 : things.form(x.k).flows ? x.n * q : Math.floor(x.n * q + chance(time.seed(), t, o.k, '바람에 떨어짐', ...x.at.p.map((v) => Math.floor(v * 50))));
      part = Math.max(part, q);
      if (n > 0) ops.push(['things.move', x.k, Math.min(n, x.n), x.at, { p: x.at.p, ...(x.at.q ? { q: x.at.q } : {}) }]);
    }
    if (o.live > 0 && base && !part) {
      const choke = o.weeds ? 1 / (1 + o.weeds.times * many(o.weeds.kind)) : 1,
        well = o.live * thirst(o, moist) * choke;
      if (o.crop && o.sown && !o.ripe) {
        const d = o.crop.day * day * rich(o, o.crop) * well;
        ops.push(['growth.grow', o.k, d]);
        if (o.grown + d >= 1) {
          for (const g of o.crop.gives) ops.push(hang(o, g, g.n, L, g.spots));
          ops.push(['growth.reap', o.k, 1]);
        }
      } else if (o.crop && o.ripe && !o.crop.gives.some((g) => many(g.kind) > 1e-6)) {
        /* 다 베어 냈다. 땅은 그만큼 여윈다 */ ops.push(['growth.reap', o.k, 0], ['ground.feed', o.p[0], o.p[2], ROOT, -(o.crop.wears ?? 0) * DUNG]);
      } else if (o.crop && !o.sown) {
        /* 빈 자리의 젖은 흙에 하루를 누워 있던 낟알에서 싹이 난다 */ const S = lying(o, ROOT, (x) => x.kind === o.crop.gives[0].kind),
          lain = S.reduce((n, x) => n + x.n, 0) >= SEED && moist > 0.25;
        if (lain && (o.bud.seed ?? 0) + day < 1) ops.push(['growth.bud', o.k, 'seed', day]);
        else if (!lain && o.bud.seed) ops.push(['growth.bud', o.k, 'seed', -1]);
        else if (lain) {
          let left = SEED;
          for (const x of S) {
            const n = Math.min(left, x.n);
            if (n <= 1e-9) break;
            ops.push(['things.lose', x.k, n, x.at, why.sprout]);
            left -= n;
          }
          ops.push(['growth.seed', o.k], ['growth.bud', o.k, 'seed', -1]);
        }
      }
      const G = [...o.gives, ...(o.weeds ? [{ kind: o.weeds.kind, day: o.weeds.day, wet: o.weeds.day, max: o.weeds.most, spots: [{ p: o.p }], wild: 1 }] : [])];
      for (const g of G) {
        const have = o.kind ? many(g.kind) : lying(o, o.r, (x) => x.kind === g.kind).reduce((n, x) => n + x.n, 0);
        if (have >= g.max - 1e-9) continue;
        /* 먹이는 만큼 더 난다 */ const feed = g.eats && lying(o, o.r + 0.5, (x) => x.kind === g.eats.kind && x.n > 1e-6)[0];
        if (feed) ops.push(['things.lose', feed.k, Math.min(feed.n, g.eats.kg * day), feed.at, why.body]);
        const d = ((moist > 0.9 ? g.wet : g.day) + (feed ? g.eats.day : 0)) * day * (g.wild ? 1 : rich(o, g) * well),
          b = (o.bud[g.kind] ?? 0) + d,
          n = Math.floor(b + 1e-9);
        ops.push(['growth.bud', o.k, g.kind, d - n]);
        if (n > 0 && o.kind) ops.push(hang(o, g, n, L, g.spots));
        else for (let i = 0; i < n; i++) ops.push(lies(o, g, i, t));
      }
      if (o.tires) ops.push(['ground.feed', o.p[0], o.p[2], ROOT, -o.tires * day * DUNG]);
    }
    return ops;
  };
  return {
    // moves 이 초에 옮겨진 것들. 없으면 한 분마다의 부름이다
    run: (moves) => {
      const t = time.now();
      if (Array.isArray(moves)) {
        /* 놓인 데와 떠난 데 둘레의 포기 */ const P = moves.flatMap((m) => [m.from?.p && m.from.on === undefined ? m.from.p : null, things.of(m.k)?.at.p ? things.at(m.k, t).p : null].filter(Boolean).map((p) => [p, things.of(m.k) ? things.form(m.k).reach : 1]));
        if (P.length)
          for (const o of growth.all()) {
            const F = o.of !== undefined || !(o.live > 0) ? null : shapeOf(o);
            if (!F || !P.some(([p, r]) => (p[0] - o.p[0]) * (p[0] - o.p[0]) + (p[2] - o.p[2]) * (p[2] - o.p[2]) < (r + F.reach) * (r + F.reach))) continue;
            const { hurt, ops } = shade(o, F, t);
            if (hurt || ops.length) submit([...ops, ...(hurt ? [['growth.wilt', o.k, hurt]] : [])], o.k);
          }
        return;
      }
      if (t % HOUR) return;
      for (const o of growth.all()) {
        const ops = one(o, t);
        if (ops.length) submit(ops, o.k);
      }
    },
  };
};
