// 썩는다. 먹을 것이 든 만큼, 쓸 수 있는 물만큼, 따뜻한 만큼 빠르고, 성한 껍질과 살아 있음이 막는다. 얼면 멈추고, 마르면 멈추고, 단것은 물을 붙들어 안 썩는다
// 다 썩은 것은 서서히 흙이 된다. 살아 달려 있는 것은 상하지 않는다
import { damp, free, warm } from '../0-kernel/stuff.js';
export const needs = { read: ['things.of', 'things.all', 'things.at', 'things.mix', 'things.damp', 'things.form', 'things.still', 'bodies.of', 'time.now', 'sky.air', 'sky.sun', 'from.covers', 'from.bath'], submit: ['things.turn', 'things.lose'] };
const HOUR = 3600,
  DAY = 24,
  /* 20도에서 다 드러난 젖은 먹을 것이 하루에 썩는 몫. 잘라 익힌 채소가 사흘이면 못 먹는다. 옛 자료의 예순네 줄과 차례를 맞췄다. 잠정 */ RATE = 0.35,
  /* 맑은 낮의 볕이 겉을 데우는 만큼(도): 600W/㎡ ÷ 25W/㎡·도 의 절반. 잠정 */ SUN = 12,
  /* 물에 잠기면 숨이 모자라 이만큼으로 준다 · 젖은 겉은 막는 것을 이만큼 무르게 한다. 잠정 */ SUNK = 0.5,
  SOFT = 0.5,
  /* 머금은 물이 이만하면 겉이 다 젖은 것이다. 잠정 */ FILM = 0.2,
  /* 얼면 한 시간에 이만큼 죽는다. 다 썩은 것이 하루에 흙이 되는 몫(옛 자료의 거름 0.12). 잠정 */ FROST = 0.5,
  MELT = 0.12;
export const make = (read, submit, truth) => {
  const { things, bodies, time, sky, from } = read;
  return {
    run: () => {
      const t = time.now();
      if (t % HOUR) return;
      const air = sky.air(t),
        sun = sky.sun(t);
      for (const { k } of things.all()) {
        const o = things.of(k),
          m = o && things.mix(o.kind);
        if (!m?.rows.length || !(m.food > 0 || m.old > 0) || bodies.of(k)?.alive || o.at.twig !== undefined || o.at.gut !== undefined) continue;
        const K = truth.kinds[o.kind] ?? {};
        if (K.alive) continue;
        const f = things.form(k),
          p = things.at(k, t).p,
          top = p[1] + f.hi[1],
          T = o.s.heat ?? air + (sun && o.at.in === undefined ? SUN * sun * (1 - from.covers([p[0], top + 0.02, p[2]])) : 0),
          sunk = !!from.bath(k)?.over,
          rot = o.s.rot ?? 0,
          dead = o.s.dead ?? 0,
          d = {};
        /* 언 것은 죽는다. 녹으면 제 껍질로 막지 못한다 */ if (K.guard && T < -2 && dead < 1) d.dead = Math.min(1 - dead, FROST);
        /* 잘리거나 베어 문 데로 든다 */ const cut = o.shape && !bodies.of(k) ? 1 : f.flows ? 0 : Math.ceil(o.n - 1e-9) - o.n,
          guard = (K.guard ?? 0) * (1 - dead) * (1 - cut) * (1 - SOFT * (o.s.wet ?? 0)),
          /* 젖은 겉에서는 물이 다 자유롭다 */ own = free(m, things.damp(k)),
          a = own + (1 - own) * (sunk ? 1 : Math.min(1, (o.s.wet ?? 0) / FILM)),
          v = (RATE / DAY) * m.food * damp(a) * warm(T) * (1 - guard) * (sunk ? SUNK : 1);
        if (v > 1e-7 && rot < 1) d.rot = Math.min(1 - rot, v);
        if (Object.keys(d).length) submit([['things.turn', k, d]], k);
        /* 삭은 것은 땅에서 비와 벌레가 데려간다. 덜 삭은 것은 아직 한 덩이라 거의 안 줄어든다 */ const gone = m.old + (1 - m.old) * (m.food > 0 ? rot * rot * rot * rot : 0);
        if (gone > 0.01 && things.still(k) && o.at.on === undefined && !bodies.of(k)) submit([['things.lose', k, Math.min(o.n, (o.n * MELT * gone * warm(T)) / DAY + 1e-6), o.at, truth.why.soil]], k);
      }
    },
  };
};
