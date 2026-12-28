// 하늘. 비와 구름과 안개와 바람과 기온. 앞날을 정하는 값도 여기 있다. 어떻게 바뀌는지는 날씨의 법칙이 정한다
import { darkAt } from '../../0-kernel/day.js';
// 별빛만 있는 밤의 밝기 · 비구름과 안개가 가리는 몫. 잠정
const STARS = 0.02,
  CLOUD = 0.7,
  MIST = 0.85;
export const make = ({ truth = {} } = {}) => {
  const A = truth.sky?.air ?? { day: 22, night: 12, rain: -3 } /* 자료가 없으면 봄날. 잠정 */;
  // rain 한 시간에 mm · wind m/s · dir 불어 가는 쪽 · fog 안개 0 ~ 1 · next 앞날을 정하는 값
  let S = { rain: 0, wind: 0, dir: [1, 0], fog: 0, next: null };
  const high = (t) => 1 - darkAt((t % 86400) / 3600);
  return {
    read: {
      light: (t) => STARS + (1 - STARS) * high(t) * (S.rain > 0 ? CLOUD : S.fog > 0 ? MIST : 1),
      // 볕이 곧게 드는 만큼
      sun: (t) => (S.rain > 0 || S.fog > 0 ? 0 : high(t)),
      air: (t) => A.night + (A.day - A.night) * high(t) + (S.rain > 0 ? A.rain : 0),
      /* 이슬이 맺히는 온도: 그 땅의 밤의 가장 낮은 기온(FAO 56의 어림). 공기에 든 물이 여기서 나온다 */ dew: () => A.night,
      rain: () => S.rain,
      wind: () => S.wind,
      fog: () => S.fog,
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
