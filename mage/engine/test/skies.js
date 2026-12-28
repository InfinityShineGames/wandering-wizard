// 바뀌지 않는 하늘. 이만큼 오고 이만큼 불고 이만큼 덮은 채로 머무는 공기를 거꾸로 찾는다. 이름은 시험이 부르기 좋으라고 붙인 말이다
import { calm, coverOf, pass, rainOf, windOf } from '../0-kernel/air.js';
export const NAMES = { 맑음: {}, 비: { rain: 12 }, 흐림: { cover: 1 }, 안개: { cover: 1, wind: 1.5 }, 바람: { wind: 9 }, 비바람: { rain: 12, wind: 15 } };
/* 두 끝 사이에서 값이 나오는 데를 반씩 좁혀 찾는다. f 는 오르는 셈 */ const seek = (f, want, lo, hi) => {
  for (let i = 0; i < 50; i++) {
    const m = (lo + hi) / 2;
    if (f(m) < want) lo = m;
    else hi = m;
  }
  return hi;
};
export const steady = (o = {}) => {
  const { rain = 0, wind = 4.5, cover = 0, air = { day: 22, night: 12 }, to = [1, 0] } = typeof o === 'string' ? NAMES[o] : o,
    cloud = rain ? seek((cloud) => rainOf({ cloud }), rain, 0, 100) : cover ? seek((cloud) => coverOf({ cloud }), cover, 0, 1) : 0,
    base = (press) => ({ air: { day: air.day, night: air.night }, steep: { mean: [0, 0], spread: 0 }, damp: { mean: 10, spread: 0 }, lumps: 0, press, start: { cloud } }),
    /* 떨어지고 스미는 만큼 엉기게 하는 기압 */ press = cloud ? -seek((p) => pass(calm(base(-p)), base(-p), { T: 17, sun: 0 }, 0.5, () => 0).cloud, cloud, 0, 1000) : 0,
    /* 그 기압에서 그렇게 불게 하는 기울기 */ k = windOf({ p: press, g: [1, 0] }),
    n = wind / k.v,
    [c, s] = k.dir;
  return { ...base(press), steep: { mean: [n * (c * to[0] + s * to[1]), n * (c * to[1] - s * to[0])], spread: 0 } };
};
// 날씨의 법칙이 없는 세계의 하늘을 그렇게 둔다
export const put = (w, o) => w.own.sky.do.turn(calm(steady(o)));
