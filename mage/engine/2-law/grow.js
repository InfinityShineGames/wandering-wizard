// 자람. 한 시간마다 포기가 자라고, 여문 만큼 달리고, 흙이 마르고, 잡풀이 난다. 물에 잠기거나 깔리면 시든다
// 셋보다 많은 함수를 제출하는 까닭: 포기 하나의 한 시간이라 떼면 같은 포기를 여러 번 훑는다
import { chance } from '../0-kernel/rand.js';
import { NOTURN } from '../0-kernel/shape.js';
export const needs = {
  read: ['growth.all', 'things.of', 'things.kept', 'things.near', 'things.form', 'things.kg', 'things.at', 'things.still', 'bodies.of', 'ground.water', 'ground.y', 'time.now', 'time.seed', 'sky.rain', 'sky.wind', 'from.covers'],
  submit: ['growth.grow', 'growth.soak', 'growth.feed', 'growth.wilt', 'growth.reap', 'growth.seed', 'growth.bud', 'things.gain', 'things.lose', 'things.move'],
};
// 한 번에 세는 동안(초) · 흙이 하루에 마르는 만큼(옛 엔진 0.09 ~ 0.1) · 이만큼 잠기면 숨을 못 쉰다(m) · 매달린 것을 떨어뜨리는 바람(m/s). 옛 grown.js 의 값
const HOUR = 3600,
  DRY = 0.1,
  DEEP = 0.12,
  GALE = 14,
  /* 씨를 뿌려 포기 하나가 서는 데 드는 낟알(kg) · 땅심을 다 돌려놓는 거름(kg). 옛 자료의 한 뙈기 몫 */ SEED = 0.3,
  DUNG = 0.4,
  /* 포기 하나가 손 닿게 뿌리를 뻗은 둘레(m). 잠정 */ ROOT = 0.9,
  /* 이보다 무거운 것이 얹히면 깔린다(kg). 잠정 */ CRUSH = 20;
export const make = (read, submit, truth) => {
  const { growth, things, bodies, ground, time, sky, from } = read,
    why = truth.why,
    /* 흙을 기름지게 하는 것 */ dung = truth.rots?.to;
  // 땅심이 덜한 만큼. 옛 엔진의 식
  const rich = (o, g) => (g.poor ? g.poor.slope - ((g.poor.slope - g.poor.least) * o.poor) / 1.125 : 1),
    thirst = (o) => (!o.dry || o.moist >= 0.5 ? 1 : o.moist >= 0.25 || !o.dry.worst ? o.dry.times : o.dry.worst);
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
    return ['things.gain', { kind: g.kind, n: 1, s: g.s ?? {} }, { p, q: NOTURN }, why.drift];
  };
  const day = HOUR / 86400;
  const one = (o, t) => {
    const ops = [],
      rain = sky.rain() > 0 && (!o.kind || from.covers([o.p[0], o.p[1] + 0.3, o.p[2]]) < 1),
      deep = ground.water(o.p[0], o.p[2]),
      /* 비를 맞았거나 물이 고였거나 누가 부었다 */ wet = rain || deep > 0.002,
      L = things.kept(o.k).filter((x) => x.at.twig === o.k),
      many = (kind) => L.reduce((n, x) => (x.kind === kind ? n + x.n : n), 0);
    if (o.kind && (wet ? o.moist < 1 : o.moist > 0)) ops.push(['growth.soak', o.k, wet ? 1 : -DRY * day]);
    /* 물에 사는 것이 아니면 잠기거나 깔린 채로는 시든다. 살아남은 데서 다시 퍼진다 */ const base = o.of !== undefined ? things.of(o.of) : 1,
      crushed = o.kind && o.of === undefined && lying(o, 0.1, (x) => things.kg(x.k) > CRUSH).length,
      ill = !base ? o.live : o.kind && o.of === undefined && !o.wades && deep > DEEP ? 0.024 : crushed ? 0.1 : o.live > 0 && o.live < 1 ? -0.04 * day * (0.5 + o.live) : 0;
    if (ill) ops.push(['growth.wilt', o.k, ill]);
    /* 받치던 나무가 없어졌거나 센 바람이 불면 매달린 것이 떨어진다 */ const part = !base ? 1 : sky.wind() >= GALE && o.of !== undefined ? Math.min(0.6, (sky.wind() - 12) / 60) : 0;
    if (part) for (const x of L) {
      const n = things.form(x.k).flows ? x.n * part : Math.floor(x.n * part + chance(time.seed(), t, o.k, '바람에 떨어짐', ...x.at.p.map((v) => Math.floor(v * 50))));
      if (n > 0) ops.push(['things.move', x.k, Math.min(n, x.n), x.at, { p: x.at.p, ...(x.at.q ? { q: x.at.q } : {}) }]);
    }
    if (o.live > 0 && base && !part) {
      const choke = o.weeds ? 1 / (1 + o.weeds.times * many(o.weeds.kind)) : 1,
        well = o.live * thirst(o) * choke;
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
          lain = S.reduce((n, x) => n + x.n, 0) >= SEED && o.moist > 0.25;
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
        const d = ((o.moist > 0.9 ? g.wet : g.day) + (feed ? g.eats.day : 0)) * day * (g.wild ? 1 : rich(o, g) * well),
          b = (o.bud[g.kind] ?? 0) + d,
          n = Math.floor(b + 1e-9);
        ops.push(['growth.bud', o.k, g.kind, d - n]);
        if (n > 0 && o.kind) ops.push(hang(o, g, n, L, g.spots));
        else for (let i = 0; i < n; i++) ops.push(lies(o, g, i, t));
      }
      if (o.tires) ops.push(['growth.feed', o.k, o.tires * day]);
    }
    if (o.poor > 0.05 && dung) {
      let left = o.poor;
      for (const x of lying(o, ROOT, (x) => x.kind === dung)) {
        const n = Math.min(x.n, left * DUNG);
        if (n <= 1e-9) break;
        ops.push(['things.lose', x.k, n, x.at, why.soil], ['growth.feed', o.k, -n / DUNG]);
        left -= n / DUNG;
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
