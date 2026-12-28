// 물에 닿아 있는 동안 얼마나 받을 수 있나(kg). 남은 자리와 그동안 스미는 빠르기 가운데 적은 쪽이다. 그 물이 비인지 쏟은 물인지, 그릇의 것인지 웅덩이의 것인지 묻지 않는다
import { seeps, soaks } from '../../0-kernel/seep.js';
export const make = ({ things, bodies, time, sky, burn, truth, known }) => {
  // 껍질이 물을 지나게 하는 만큼 0 ~ 1. 잘리거나 죽은 데로 샌다
  const leaks = (k) => {
    const o = things.of(k);
    return 1 - (1 - (truth.kinds[o.kind]?.leak ?? 1)) * (o.shape && !bodies.of(k) ? 0 : 1 - (o.s.dead ?? 0));
  };
  return {
    leaks,
    // sec 초 동안. part 겉의 얼마가 닿았나(0 ~ 1) → { film 겉과 틈에 머금을 물, flesh 빠졌던 속에 도로 품을 물, steam 닿은 데가 100도까지 식으며 김으로 만들 물 }
    takes: (k, sec, part = 1) => {
      const o = things.of(k),
        m = truth.mats[known.kinds[o.kind].mat],
        /* 잘아진 것은 겉이 그만큼 넓어 빨리 먹는다 */ wide = o.s.fine ? things.grain(k, 1) / things.grain(k) : 1,
        lost = things.lost(k);
      return {
        steam: part * burn.quench(k, Infinity)[0],
        film: Math.max(0, Math.min(1 - (o.s.wet ?? 0), part * soaks(sec, m.dry ?? 0.05, wide))) * things.sips(k),
        flesh: lost > 0 && !bodies.of(k)?.alive ? Math.min(1, (part * leaks(k) * seeps(sec, things.form(k).half, o.s.heat ?? sky.air(time.now()))) / o.s.sere) * lost : 0,
      };
    },
  };
};
