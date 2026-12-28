// 썩는다. 겉에 옮은 곰팡이와 세균이 먹을 것이 든 만큼, 쓸 수 있는 물만큼, 따뜻한 만큼 늘고, 는 만큼 먹는다. 성한 껍질과 살아 있음이 막는다. 데우면 죽고, 드러나 있으면 다시 옮는다. 얼거나 마르거나 달면 못 는다
// 먹힌 만큼 가벼워진다. 삭은 것은 부스러져, 젖은 땅에 닿았으면 흙이 된다
import { BURY } from '../0-kernel/soil.js';
import { damp, festers, free, germs, manure, warm } from '../0-kernel/stuff.js';
export const needs = { read: ['things.of', 'things.in', 'things.all', 'things.at', 'things.mix', 'things.damp', 'things.form', 'things.still', 'things.kg', 'growth.of', 'ground.y', 'ground.moist', 'bodies.of', 'time.now', 'sky.air', 'sky.sun', 'from.covers', 'from.bath', 'from.face'], submit: ['things.turn', 'things.lose', 'ground.feed'] };
const HOUR = 3600,
  DAY = 24,
  /* 맑은 낮의 볕이 겉을 데우는 만큼(도): 600W/㎡ ÷ 25W/㎡·도 의 절반. 잠정 */ SUN = 12,
  /* 물에 잠기면 숨이 모자라 이만큼으로 준다 · 젖은 겉은 막는 것을 이만큼 무르게 한다. 잠정 */ SUNK = 0.5,
  SOFT = 0.5,
  /* 머금은 물이 이만하면 겉이 다 젖은 것이다. 잠정 */ FILM = 0.2,
  /* 언 것은 한 시간에 이만큼 죽는다. 땅에 닿은 것으로 치는 틈(m). 잠정 */ FROST = 0.5,
  TOUCH = 0.05;
export const make = (read, submit, truth) => {
  const { things, bodies, growth, time, sky, ground, from } = read;
  return {
    run: () => {
      const t = time.now();
      if (t % HOUR) return;
      const air = sky.air(t),
        sun = sky.sun(t);
      for (const { k } of things.all()) {
        const o = things.of(k),
          m = o && things.mix(o);
        if (!m?.rows.length || !(m.food > 0 || m.old > 0) || o.at.gut !== undefined) continue;
        const K = truth.kinds[o.kind] ?? {};
        const f = things.form(k),
          p = things.at(k, t).p,
          top = p[1] + f.hi[1],
          /* 제 온도가 따로 없던 동안의 온도: 공기와 볕 */ T = air + (sun && o.at.in === undefined ? SUN * sun * (1 - from.covers([p[0], top + 0.02, p[2]])) : 0),
          /* 잠긴 데는 겉이 다 젖었으나 숨을 못 쉰다 */ sunk = from.bath(k)?.part ?? 0,
          dead = o.s.dead ?? 0,
          d = {};
        /* 언 것은 죽는다. 녹으면 제 껍질로 막지 못한다 */ if (K.guard && (o.s.heat ?? T) < -2 && dead < 1) d.dead = Math.min(1 - dead, FROST);
        /* 잘리거나 베어 문 데로 든다 */ const cut = o.shape && !bodies.of(k) ? 1 : f.flows ? 0 : Math.ceil(o.n - 1e-9) - o.n,
          /* 산 몸과, 산 줄기에 달린 산 것은 스스로 다 막는다 */ fed = (bodies.of(k)?.alive ?? (o.at.twig === undefined ? 0 : (growth.of(o.at.twig)?.live ?? 0))) * (1 - dead),
          guard = Math.max(fed, (K.guard ?? 0) * (1 - dead) * (1 - cut) * (1 - SOFT * (o.s.wet ?? 0))),
          /* 젖은 겉에서는 물이 다 자유롭다 */ own = free(m, things.damp(k)),
          a = own + (1 - own) * Math.max(sunk, Math.min(1, (o.s.wet ?? 0) / FILM)),
          /* 한 시간 가운데 제 온도로 잰 동안은 그 온도대로 적혀 있다(bake). 볕은 거기에 벌써 들었다 */ mild = (1 - Math.min(1, (o.s.kept ?? 0) / HOUR)) * warm(T) + (o.s.brood ?? 0) / HOUR,
          fit = m.food * damp(a) * mild * (1 - guard) * (1 - sunk * (1 - SUNK)),
          /* 닫힌 그릇 속까지는 밖에서 새로 옮지 않는다. 함께 든 것에 더 많이 살면 거기서 옮는다 */ near = () => o.at.in === undefined || from.face.face(k).A > 1e-9 || things.in(o.at.in).some((x) => things.mix(x).food > 0 && germs(x.s) > germs(o.s)),
          q = fit > 0 && festers(o.s, near(), fit, HOUR);
        for (const x of ['brood', 'kept']) if (o.s[x]) d[x] = -o.s[x];
        if (q && q.rot > 1e-9) d.rot = q.rot;
        if (q && Math.abs(q.clean) > 1e-9) d.clean = q.clean;
        if (Object.keys(d).length) submit([['things.turn', k, d, truth.why.rot]], k);
        /* 반 넘게 삭으면 부스러지고, 부스러진 것은 닿은 땅이 젖고 따뜻한 만큼 흙에 섞여 그 칸의 땅심이 된다. 껍질과 뼈처럼 재가 될 것만 남는 것은 그대로다 */ const now = things.of(k),
          loose = m.old + (1 - m.old) * Math.max(0, 2 * (now.s.rot ?? 0) - 1);
        if (loose > 0 && m.ash < 0.5 && !bodies.of(k) && things.still(k) && o.at.on === undefined && p[1] + f.lo[1] - (ground.y(p[0], p[2]) ?? -1e9) < TOUCH) {
          const each = things.kg(k) / now.n,
            area = (f.hi[0] - f.lo[0]) * (f.hi[2] - f.lo[2]) * (f.flows ? 1 : now.n),
            n = Math.min(now.n, (BURY * area * loose * ground.moist(p[0], p[2]) * warm(air)) / DAY / each);
          if (n > 1e-9) submit([['things.lose', k, n, now.at, truth.why.soil], ['ground.feed', p[0], p[2], 0, manure(m, now.s) * f.kg * n]], k);
        }
      }
    },
  };
};
