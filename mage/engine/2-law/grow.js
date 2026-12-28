// 자람. 한 시간마다 포기가 자라고, 여문 만큼 달리고, 흙이 마르고, 잡풀이 난다. 물에 잠기거나 깔리면 시든다
// 셋보다 많은 함수를 제출하는 까닭: 포기 하나의 한 시간이라 떼면 같은 포기를 여러 번 훑는다
import { nowOf } from '../0-kernel/force.js';
import { chance } from '../0-kernel/rand.js';
import { NOTURN } from '../0-kernel/shape.js';
import { DUNG, lean, ROOT } from '../0-kernel/soil.js';
export const needs = {
  read: ['growth.all', 'things.of', 'things.kept', 'things.near', 'things.form', 'things.formOf', 'things.load', 'things.at', 'things.still', 'bodies.of', 'ground.water', 'ground.y', 'ground.moist', 'ground.fed', 'time.now', 'time.seed', 'sky.wind'],
  submit: ['growth.grow', 'growth.wilt', 'growth.reap', 'growth.seed', 'growth.bud', 'ground.feed', 'things.gain', 'things.lose', 'things.move'],
};
// 한 번에 세는 동안(초) · 물기가 이만하면 목이 마르다, 이만하면 바싹 말랐다. 볕 좋은 날이 네댓새 이어진 만큼(옛 자료의 닷새). 잠정 · 매달린 것을 떨어뜨리는 바람(m/s). 옛 grown.js 의 값
const HOUR = 3600,
  THIRST = 0.15,
  PARCH = 0.02,
  GALE = 14,
  /* 씨를 뿌려 포기 하나가 서는 데 드는 낟알(kg) */ SEED = 0.3,
  /* 볕을 하나도 못 받으면 이만큼(시간) 만에 죽는다. 풀밭에 널을 덮어 둔 동안. 잠정 */ DARK = 15 * 24,
  /* 땅에 닿은 것으로 치는 틈(m). 잠정 */ TOUCH = 0.05;
const sum = (L) => L.sort((a, b) => a - b).reduce((s, v) => s + v, 0);
export const make = (read, submit, truth, known) => {
  const { growth, things, bodies, ground, time, sky } = read,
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
  // 물건 x 가 포기를 덮은 넓이 a(㎡)와 누르는 힘 press(Pa)
  const over = (F, p, x, t) => {
      const f = things.form(x.k),
        q = things.at(x.k, t).p,
        w = (i) => Math.max(0, Math.min(p[i] + F.hi[i], q[i] + f.hi[i]) - Math.max(p[i] + F.lo[i], q[i] + f.lo[i]));
      return { a: w(0) * w(2), press: (things.load(x.k) * 9.8) / Math.max(1e-4, (f.hi[0] - f.lo[0]) * (f.hi[2] - f.lo[2])) };
    },
    /* 줄기가 땅을 채운 몫(fill)만큼이 받는다 */ stem = (kind) => ((K) => nowOf(truth.mats[K.mat], { wet: 1 }).hard * (K.fill ?? 1))(known.kinds[kind]);
  const day = HOUR / 86400;
  const one = (o, t) => {
    const ops = [],
      deep = ground.water(o.p[0], o.p[2]),
      moist = ground.moist(o.p[0], o.p[2]),
      L = things.kept(o.k).filter((x) => x.at.twig === o.k),
      many = (kind) => L.reduce((n, x) => (x.kind === kind ? n + x.n : n), 0);
    const base = o.of !== undefined ? things.of(o.of) : 1,
      F = !base || !o.kind ? null : o.of !== undefined ? things.form(o.of) : things.formOf(o.kind),
      /* 숨 쉬는 데가 물 위에 있어야 산다. 키의 반이 잠기면 모자라기 시작해 다 잠기면 막힌다. 속으로 숨을 나르는 물풀은 제가 견디는 깊이(breathes)가 따로 있다 */ sunk = F ? Math.max(0, Math.min(1, deep / (o.breathes ?? F.hi[1] / 2) - 1)) : 0,
      /* 땅에 닿아 이 풀을 덮은 것들. 산 몸도 같다. 떠받쳐진 것은 닿지 않는다 */ on = !F || o.of !== undefined ? [] : things.near(o.p, F.reach, t).filter((x) => x.at.p && x.at.twig === undefined && x.at.hung === undefined && things.still(x.k) && things.at(x.k, t).p[1] + things.form(x.k).lo[1] - o.p[1] < TOUCH).map((x) => over(F, o.p, x, t)).filter((x) => x.a > 0),
      size = F && 4 * F.hi[0] * F.hi[2],
      /* 덮인 잎은 볕을 못 받아 보름이면 말라 죽는다 */ dark = Math.min(1, sum(on.map((x) => x.a)) / (size || 1)),
      /* 눌린 줄기는 누른 힘 ÷ 줄기가 받는 넓이가 제 단단함을 넘으면 꺾인다. 줄기마다 버티는 힘이 반쯤씩 다르다 */ snap = Math.min(1, sum(on.map((x) => (x.a / size) * Math.max(0, Math.min(1, x.press / (stem(o.kind) || 1) - 0.5))))),
      hurt = Math.max(0.024 * sunk + dark / DARK, o.live + snap - 1),
      ill = !base ? o.live : hurt > 0.001 ? hurt : o.live > 0 && o.live < 1 ? -0.04 * day * (0.5 + o.live) : 0;
    if (ill) ops.push(['growth.wilt', o.k, ill]);
    /* 받치던 나무가 없어졌거나 센 바람이 불면 매달린 것이 떨어진다 */ const part = !base ? 1 : sky.wind() >= GALE && o.of !== undefined ? Math.min(0.6, (sky.wind() - 12) / 60) : 0;
    if (part) for (const x of L) {
      const n = things.form(x.k).flows ? x.n * part : Math.floor(x.n * part + chance(time.seed(), t, o.k, '바람에 떨어짐', ...x.at.p.map((v) => Math.floor(v * 50))));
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
    run: () => {
      const t = time.now();
      if (t % HOUR) return;
      for (const o of growth.all()) {
        const ops = one(o, t);
        if (ops.length) submit(ops, o.k);
      }
    },
  };
};
