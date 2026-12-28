// 바뀌지 않는 하늘. 이만큼 오고 이만큼 불고 이만큼 덮은 채로 머무는 공기를 거꾸로 찾는다. 이름은 시험이 부르기 좋으라고 붙인 말이다
import { calm, coverOf, pass, rainOf, windOf } from '../0-kernel/air.js';
export const NAMES = { 맑음: {}, 비: { rain: 12 }, 흐림: { cover: 1 }, 안개: { cover: 1, wind: 1.5 }, 바람: { wind: 9 }, 비바람: { rain: 12, wind: 15 } };
export const steady = (o = {}) => {
  const { rain = 0, wind = 4.5, cover = 0, air = { day: 22, night: 12 }, /* 바깥 공기의 이슬점. 안 적으면 그 땅의 밤 기온만큼이다 */ damp = air.night - 0.3, to = [1, 0] } = typeof o === 'string' ? NAMES[o] : o,
    /* 바깥 공기가 늘 새로 갈려 물기가 줄지 않는다 */ base = (press) => {
      const k = windOf({ p: press, g: [1, 0] }),
        n = wind / k.v,
        [c, s] = k.dir;
      return { air: { day: air.day, night: air.night }, steep: { mean: [n * (c * to[0] + s * to[1]), n * (c * to[1] - s * to[0])], spread: 0 }, damp: { mean: damp, spread: 0 }, lumps: 0, wide: 1e-6, press };
    },
    /* 그 기압에서 한참 지난 공기 */ rests = (press) => {
      const A = base(press);
      let S = calm(A);
      for (let i = 0; i < 24; i++) S = pass(S, A, { T: (air.day + air.night) / 2, high: 0 }, 0.5, () => 0);
      return S;
    },
    /* 그만큼 오거나 덮이게 하는 기압을 반씩 좁혀 찾는다 */ got = (p) => (rain ? rainOf(rests(-p)) - rain : coverOf(rests(-p)) - cover);
  let lo = 0,
    hi = rain || cover ? 20000 : 0;
  for (let i = 0; i < 40 && hi > 0; i++) {
    const m = (lo + hi) / 2;
    if (got(m) < 0) lo = m;
    else hi = m;
  }
  const { g, p, ...start } = rests(-hi);
  return { ...base(-hi), start };
};
