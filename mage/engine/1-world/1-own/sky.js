// 하늘. 비와 바람, 때에 따른 밝기. 앞날을 정하는 값도 여기 있다
export const make = ({ truth } = {}) => {
  const { dawn = [5, 6.3], dusk = [18, 19.6], night = 0.02 } = truth?.sky ?? {}; /* 해 뜨고 지는 시각 · 별빛만 있는 밤의 밝기. 지금 엔진의 값 */
  let S = { rain: 0, wind: 0, dir: [1, 0], next: null };
  return {
    read: {
      light: (t) => {
        const h = (t % 86400) / 3600,
          v = h < dawn[0] || h >= dusk[1] ? 0 : h < dawn[1] ? (h - dawn[0]) / (dawn[1] - dawn[0]) : h > dusk[0] ? (dusk[1] - h) / (dusk[1] - dusk[0]) : 1;
        return night + (1 - night) * v * (S.rain > 0 ? 0.7 : 1);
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
