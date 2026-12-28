// 점 위의 하늘이 얼마나 가렸나 0 ~ 1. 볕도 하늘빛도 맑은 밤에 내주는 열도 이 하나다
import { crosses } from '../../0-kernel/sight.js';
// 곧은 위 하나와 비스듬한 넷. 하늘은 위에서만 오지 않는다
const UP = [
    [0, 9, 0],
    [3, 8, 0],
    [-3, 8, 0],
    [0, 8, 3],
    [0, 8, -3],
  ],
  /* 다섯이 하늘을 나눠 본다. 하나가 보는 하늘의 넓이(1m 앞에 옮겨 놓은 ㎡) */ SKY = 6.2832 / UP.length,
  /* 붙들어 두는 점의 수. 넘으면 버리고 다시 센다. 답은 그대로다 */ KEEP = 4000;
// 그 점에서 하늘로 가는 다섯 길의 끝
export const ways = (p) => UP.map((d) => [p[0] + d[0], p[1] + d[1], p[2] + d[2]]);
export const make = (between) => {
  let M = new Map() /* 점 → { p, v } */,
    was = -1;
  return (p) => {
    const now = between.changed();
    if (was !== now) {
      const L = was < 0 ? null : between.since(was);
      /* 그 점에서 하늘로 가는 길을 스친 것이 있을 때만 다시 센다 */ if (!L) M = new Map();
      else for (const [key, o] of M) if (L.some((b) => b.c[1] + b.e[1] > o.p[1] && ways(o.p).some((q) => crosses(b, o.p, q)))) M.delete(key);
      was = now;
    }
    const key = p.join();
    let o = M.get(key);
    if (!o) {
      if (M.size > KEEP) M = new Map();
      M.set(key, (o = { p: [...p], v: 1 - ways(p).reduce((s, q) => s + between.passes(p, q, { sky: SKY, till: 1, only: 'still' }), 0) / UP.length }));
    }
    return o.v;
  };
};
