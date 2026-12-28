// 자람. 한 시간마다 포기가 자라고, 여문 만큼 달리고, 흙이 마르고, 잡풀이 난다. 물에 잠기거나 깔리면 시든다
// 셋보다 많은 함수를 제출하는 까닭: 포기 하나의 한 시간이라 떼면 같은 포기를 여러 번 훑는다
import { chance } from '../0-kernel/rand.js';
import { NOTURN } from '../0-kernel/shape.js';
import { manure } from '../0-kernel/stuff.js';
export const needs = {
  read: ['growth.all', 'things.of', 'things.kept', 'things.near', 'things.form', 'things.mix', 'things.load', 'things.at', 'things.still', 'bodies.of', 'ground.water', 'ground.y', 'ground.moist', 'time.now', 'time.seed', 'sky.wind'],
  submit: ['growth.grow', 'growth.feed', 'growth.wilt', 'growth.reap', 'growth.seed', 'growth.bud', 'things.gain', 'things.lose', 'things.move'],
};
// 한 번에 세는 동안(초) · 물기가 이만하면 목이 마르다, 이만하면 바싹 말랐다. 볕 좋은 날이 네댓새 이어진 만큼(옛 자료의 닷새). 잠정 · 매달린 것을 떨어뜨리는 바람(m/s). 옛 grown.js 의 값
const HOUR = 3600,
  THIRST = 0.15,
  PARCH = 0.02,
  GALE = 14,
  /* 씨를 뿌려 포기 하나가 서는 데 드는 낟알(kg) · 땅심을 다 돌려놓는 질소(kg). 옛 자료의 한 뙈기 몫인 거름 0.4kg에 든 만큼 */ SEED = 0.3,
  DUNG = 0.006,
  /* 포기 하나가 손 닿게 뿌리를 뻗은 둘레(m). 잠정 */ ROOT = 0.9,
  /* 이만한 무게가 얹히면 절반쯤 깔린다(kg) · 땅에 닿은 것으로 치는 틈(m). 잠정 */ CRUSH = 20,
  TOUCH = 0.05;
export const make = (read, submit, truth) => {
  const { growth, things, bodies, ground, time, sky } = read,
    why = truth.why;
  // 땅심이 덜한 만큼. 옛 엔진의 식
  const rich = (o, g) => (g.poor ? g.poor.slope - ((g.poor.slope - g.poor.least) * o.poor) / 1.125 : 1),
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
  const day = HOUR / 86400;
  const one = (o, t) => {
    const ops = [],
      deep = ground.water(o.p[0], o.p[2]),
      moist = ground.moist(o.p[0], o.p[2]),
      L = things.kept(o.k).filter((x) => x.at.twig === o.k),
      many = (kind) => L.reduce((n, x) => (x.kind === kind ? n + x.n : n), 0);
    /* 그 풀이 견디는 것보다 깊이 잠기거나, 땅에 얹힌 것에 깔린 채로는 시든다. 떠받쳐진 것은 닿지 않으므로 누르지 않는다. 살아남은 데서 다시 퍼진다 */ const base = o.of !== undefined ? things.of(o.of) : 1,
      load = o.kind && o.of === undefined ? lying(o, 0.1, (x) => x.at.on === undefined && ((p) => p[1] + things.form(x.k).lo[1] - (ground.y(p[0], p[2]) ?? p[1]) < TOUCH)(things.at(x.k, t).p)).map((x) => things.load(x.k)).sort((a, b) => a - b).reduce((s, v) => s + v, 0) / CRUSH : 0,
      sunk = o.kind && o.of === undefined ? Math.max(0, Math.min(1, deep / o.drowns - 1)) : 0,
      hurt = 0.024 * sunk + (0.1 * load * load) / (1 + load * load),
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
        /* 다 베어 냈다. 땅은 그만큼 여윈다 */ ops.push(['growth.reap', o.k, 0], ['growth.feed', o.k, o.crop.wears ?? 0]);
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
      if (o.tires) ops.push(['growth.feed', o.k, o.tires * day]);
    }
    /* 썩은 것에서 나온 질소가 땅심을 돌려놓는다. 무엇이 썩은 것인지는 묻지 않는다 */ if (o.poor > 0.05) {
      let left = o.poor;
      for (const x of lying(o, ROOT, () => true)) {
        const each = manure(things.mix(x.kind), x.s) * things.form(x.k).kg,
          n = each > 1e-6 ? Math.min(x.n, (left * DUNG) / each) : 0;
        if (n <= 1e-9) continue;
        ops.push(['things.lose', x.k, n, x.at, why.soil], ['growth.feed', o.k, (-n * each) / DUNG]);
        left -= (n * each) / DUNG;
        if (left <= 1e-9) break;
      }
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
