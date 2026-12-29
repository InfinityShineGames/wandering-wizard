// 썩는다. 겉에 옮은 곰팡이와 세균이 먹을 것이 든 만큼, 쓸 수 있는 물만큼, 따뜻한 만큼 늘고, 는 만큼 먹는다. 성한 껍질과 살아 있음이 막는다. 데우면 죽고, 드러나 있으면 다시 옮는다. 얼거나 마르거나 달면 못 는다
// 먹힌 만큼 가벼워진다. 삭은 것은 부스러져, 젖은 땅에 닿았으면 흙이 된다
import { BURY } from '../0-kernel/soil.js';
import { damp, festers, free, germs, manure, warm } from '../0-kernel/stuff.js';
export const needs = { read: ['things.of', 'things.in', 'things.all', 'things.at', 'things.mix', 'things.damp', 'things.thaws', 'things.form', 'things.still', 'things.kg', 'growth.of', 'ground.y', 'ground.moist', 'bodies.of', 'time.now', 'sky.air', 'from.bath', 'from.face'], submit: ['things.turn', 'things.lose', 'ground.feed'] };
const HOUR = 3600,
  DAY = 24,
  /* 물에 잠기면 숨이 모자라 이만큼으로 준다 · 젖은 겉은 막는 것을 이만큼 무르게 한다. 잠정 */ SUNK = 0.5,
  SOFT = 0.5,
  /* 머금은 물이 이만하면 겉이 다 젖은 것이다. 잠정 */ FILM = 0.2,
  /* 땅에 닿은 것으로 치는 틈(m). 잠정 */ TOUCH = 0.05;
export const make = (read, submit, truth) => {
  const { things, bodies, growth, time, sky, ground, from } = read;
  return {
    run: () => {
      const t = time.now();
      if (t % HOUR) return;
      const air = sky.air(t);
      for (const { k } of things.all()) {
        const o = things.of(k),
          m = o && things.mix(o);
        if (!m?.rows.length || !(m.food > 0 || m.old > 0) || o.at.gut !== undefined) continue;
        const K = truth.kinds[o.kind] ?? {};
        const f = things.form(k),
          p = things.at(k, t).p,
          /* 잠긴 데는 겉이 다 젖었으나 숨을 못 쉰다 */ sunk = from.bath(k)?.part ?? 0,
          dead = o.s.dead ?? 0,
          d = {};
        /* 속의 물이 언 몫만큼 죽는다. 녹아도 되살지 않아 제 껍질로 막지 못한다 */ const ice = K.guard && o.s.thaw < 0 ? things.thaws(k).filter((q) => q.ice && q.J > 0) : [];
        if (ice.length) ((frozen) => frozen > dead && (d.dead = frozen - dead))(ice.reduce((s, q) => s + q.J - q.in, 0) / ice.reduce((s, q) => s + q.J, 0));
        /* 잘리거나 베어 문 데로 든다 */ const cut = o.shape && !bodies.of(k) ? 1 : f.flows ? 0 : Math.ceil(o.n - 1e-9) - o.n,
          /* 산 몸과, 산 줄기에 달린 산 것은 스스로 다 막는다 */ fed = (bodies.of(k)?.alive ?? (o.at.twig === undefined ? 0 : (growth.of(o.at.twig)?.live ?? 0))) * (1 - dead),
          guard = Math.max(fed, (K.guard ?? 0) * (1 - dead) * (1 - cut) * (1 - SOFT * (o.s.wet ?? 0))),
          /* 젖은 겉에서는 물이 다 자유롭다 */ own = free(m, things.damp(k)),
          a = own + (1 - own) * Math.max(sunk, Math.min(1, (o.s.wet ?? 0) / FILM)),
          fit = m.food * damp(a) * ((o.s.brood ?? 0) / HOUR) * (1 - guard) * (1 - sunk * (1 - SUNK)),
          /* 닫힌 그릇 속까지는 밖에서 새로 옮지 않는다. 함께 든 것에 더 많이 살면 거기서 옮는다 */ near = () => o.at.in === undefined || from.face.face(k).A > 1e-9 || things.in(o.at.in).some((x) => things.mix(x).food > 0 && germs(x.s) > germs(o.s)),
          q = fit > 0 && festers(o.s, near(), fit, HOUR);
        if (o.s.brood) d.brood = -o.s.brood;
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
