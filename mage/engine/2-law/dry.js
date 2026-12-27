// 젖은 것이 마른다. 볕과 바람을 받는 만큼. 물에 담긴 것은 마르지 않는다
import { airy } from './bake.js';
export const needs = { read: ['things.of', 'things.all', 'things.at', 'things.in', 'things.still', 'bodies.of', 'time.now', 'sky.light', 'sky.rain', 'sky.wind', 'from.covers'], submit: ['things.turn'] };
// 세는 간격(초) · 맑은 낮의 한데에서 한 시간에 마르는 몫 = 바탕 + 재질의 마르기 쉬운 만큼. 나뭇가지가 3.8시간, 옷이 2.5시간(옛 자료 13800초 · 9000 ~ 10200초)
// 바닥에 놓인 것은 밑이 막혀 덜 마른다(옛 matter airy: 무엇 위에 올려 두면 0.75, 땅바닥이면 절반). 젖은 가지의 때는 땅에 널어 둔 값이라 그것을 1로 친다
const EACH = 600,
  BASE = 0.2,
  EASE = 1.4;
export const make = (read, submit, truth, known) => {
  const { things, bodies, time, sky, from } = read;
  return {
    run: () => {
      const t = time.now();
      if (t % EACH) return;
      for (const { k } of things.all()) {
        const o = things.of(k);
        if (!o) continue;
        if (!(o.s.wet > 0) || bodies.of(o.k) || !(o.at.p || o.at.in !== undefined || o.at.hung !== undefined)) continue;
        if (o.at.in !== undefined && things.in(o.at.in).some((x) => known.kinds[x.kind].flows)) continue;
        const p = things.at(o.k, t).p,
          /* 그릇 속은 바람이 안 든다 */ d = (EACH / 3600) * (BASE + EASE * (truth.mats[known.kinds[o.kind].mat].dry ?? 0)) * airy(sky.light(t), from.covers([p[0], p[1] + 0.3, p[2]]), sky.rain(), sky.wind()) * (o.at.in !== undefined ? 0.2 : 1);
        if (d > 0) submit([['things.turn', o.k, { wet: -Math.min(o.s.wet, d) }, truth.why.dry]], o.k);
      }
    },
  };
};
