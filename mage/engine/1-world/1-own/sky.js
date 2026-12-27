// 하늘. 비와 바람, 때에 따른 밝기. 앞날을 정하는 값도 여기 있다
import { darkAt } from '../../0-kernel/day.js';
// 별빛만 있는 밤의 밝기 · 비구름이 가리는 몫. 잠정
const STARS = 0.02,
  CLOUD = 0.7;
export const make = () => {
  let S = { rain: 0, wind: 0, dir: [1, 0], next: null };
  return {
    read: {
      light: (t) => {
        const v = 1 - darkAt((t % 86400) / 3600);
        return STARS + (1 - STARS) * v * (S.rain > 0 ? CLOUD : 1);
      },
      rain: () => S.rain,
      wind: () => S.wind,
      blows: () => S.dir,
      plan: () => S.next,
    },
    can: {},
    do: {
      turn: (d) => {
        S = { ...S, ...structuredClone(d) };
      },
    },
    rev: () => 0,
    save: () => S,
    load: (o) => {
      S = structuredClone(o);
    },
  };
};
