// 몸의 열. 온도는 여느 물건처럼 그 몸의 상태(heat 살갗 쪽, core 속)에 있고, 추위와 더위는 지닌 열이 편한 몸보다 모자라고 남는 만큼을 여기서 읽는다. 따로 적어 두지 않는다
import { owes, ENDS } from '../../0-kernel/blood.js';
export const make = ({ things, burn }) => {
  /* 그 몸의 모습과 상태가 그대로인 동안의 [껍질, 속]의 1도 데우는 열 */ const SIZE = new WeakMap();
  // { T [살갗 쪽, 속](도), C 온몸을 1도 데우는 열(J), cold · heat 0 ~ 100 }
  const now = (k) => {
    const o = things.of(k),
      c = SIZE.get(o) ?? SIZE.set(o, (({ C, deep }) => [C, deep])(burn.rind(k))).get(o),
      T = [o.s.heat, o.s.core ?? o.s.heat],
      v = owes(T, c);
    return { T, C: c[0] + c[1], ...Object.fromEntries(ENDS.map((g, i) => [g, Math.max(0, Math.min(100, i ? v : -v))])) };
  };
  return { now };
};
