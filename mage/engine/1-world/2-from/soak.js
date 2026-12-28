// 물에 닿아 있는 동안 얼마나 받을 수 있나(kg). 남은 자리와 그동안 스미는 빠르기 가운데 적은 쪽이다. 그 물이 비인지 쏟은 물인지, 그릇의 것인지 웅덩이의 것인지 묻지 않는다
import { seeps, soaks } from '../../0-kernel/seep.js';
export const make = ({ things, bodies, time, sky, burn, truth, known }) => {
  for (const [n, m] of Object.entries(truth.mats)) if (m.sip > 0 && !(m.wick > 0)) throw new Error(`${n}: 물을 머금는데(sip) 얼마나 빨리 빨아들이는지(wick)가 없다`);
  // 껍질이 물을 지나게 하는 만큼 0 ~ 1. 잘리거나 죽은 데로 샌다
  const leaks = (k) => {
    const o = things.of(k);
    return 1 - (1 - (truth.kinds[o.kind]?.leak ?? 1)) * (o.shape && !bodies.of(k) ? 0 : 1 - (o.s.dead ?? 0));
  };
  return {
    leaks,
    // 겉과 틈에 더 머금을 수 있는 물(kg). 이기고 빨아 물이 골고루 닿은 것은 때가 아니라 자리가 정한다
    room: (k) => Math.max(0, 1 - (things.of(k).s.wet ?? 0)) * things.sips(k),
    // sec 초 동안. part 겉의 얼마가 닿았나(0 ~ 1) → { film 겉과 틈에 머금을 물, flesh 빠졌던 속에 도로 품을 물, steam 닿은 데가 100도까지 식으며 김으로 만들 물 }
    takes: (k, sec, part = 1) => {
      const o = things.of(k),
        m = truth.mats[known.kinds[o.kind].mat],
        f = things.form(k),
        d = things.grain(k),
        /* 흩어진 알갱이는 저마다의 겉으로 먹는다 */ skin = f.flows && d ? (6 * o.n) / (m.dens * d) : f.skin * o.n,
        full = things.sips(k),
        has = full * (o.s.wet ?? 0),
        lost = things.lost(k);
      return {
        steam: part * burn.quench(k, Infinity)[0],
        film: m.wick > 0 ? Math.max(0, Math.min(full - has, soaks(sec, m.wick, skin, part, has))) : 0,
        flesh: lost > 0 && !bodies.of(k)?.alive ? Math.min(1, (part * leaks(k) * seeps(sec, f.half, o.s.heat ?? sky.air(time.now()))) / o.s.sere) * lost : 0,
      };
    },
  };
};
