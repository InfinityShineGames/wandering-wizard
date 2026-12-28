// 하늘. 땅 위에 덮인 공기의 양들(0-kernel/air.js)을 쥐고, 비와 바람과 안개와 볕과 기온은 거기서 읽는다. 어떻게 바뀌는지는 날씨의 법칙이 정한다
import { darkAt } from '../../0-kernel/day.js';
import { coverOf, dewOf, fogOf, heatOf, rainOf, STILL, windOf } from '../../0-kernel/air.js';
export const make = ({ truth = {} } = {}) => {
  const A = truth.sky?.air ?? { day: 22, night: 12 } /* 자료가 없으면 봄날. 잠정 */;
  // null 이면 아직 아무 날씨도 없는 잔잔한 하늘
  let S = null,
    /* 지난 셈 뒤로 땅과 물건에서 오른 물(kg) */ UP = 0,
    R = 0;
  const now = () => S ?? STILL,
    high = (t) => 1 - darkAt((t % 86400) / 3600),
    air = (t) => heatOf(now(), A, high(t));
  return {
    read: {
      // 볕이 곧게 드는 만큼
      sun: (t) => high(t) * (1 - coverOf(now())) * (1 - fogOf(now())),
      air,
      // 이슬이 맺히는 온도
      dew: (t) => dewOf(now(), air(t)),
      // 한 시간에 mm · m/s · 불어 가는 쪽 · 안개 0 ~ 1 · 하늘이 가려진 몫 0 ~ 1
      rain: () => rainOf(now()),
      wind: () => windOf(now()).v,
      blows: () => windOf(now()).dir,
      fog: () => fogOf(now()),
      veil: () => 1 - (1 - coverOf(now())) * (1 - fogOf(now())),
      plan: () => S,
      up: () => UP,
    },
    can: {},
    do: {
      turn: (d) => {
        S = structuredClone(d);
        UP = 0;
        R++;
      },
      // 마른 물은 공기로 간다(kg). 0보다 작으면 공기에서 든 것이다
      rise: (kg) => {
        UP += kg;
      },
    },
    // 하늘이 바뀐 수
    rev: () => R,
    save: () => ({ S, UP }),
    load: (o) => {
      S = structuredClone(o.S);
      UP = o.UP;
      R++;
    },
  };
};
