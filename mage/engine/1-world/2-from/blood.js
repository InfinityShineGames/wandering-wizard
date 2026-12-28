// 몸의 열. 온도는 여느 물건처럼 그 몸의 상태(heat 살갗 쪽, core 속)에 있고, 추위와 더위는 지닌 열이 편한 몸보다 모자라고 남는 만큼을 여기서 읽는다. 따로 적어 두지 않는다
import { owes } from '../../0-kernel/blood.js';
export const make = ({ things, time, sky, burn }) => {
  const now = (k) => {
    const { s } = things.of(k),
      { C, deep } = burn.rind(k),
      /* 적힌 것이 없으면 둘레와 같다 */ shell = s.heat ?? sky.air(time.now()),
      T = [shell, s.core ?? shell],
      v = owes(T, [C, deep]);
    return { T, C: C + deep, cold: Math.max(0, Math.min(100, -v)), heat: Math.max(0, Math.min(100, v)) };
  };
  return { now, cold: (k) => now(k).cold };
};
