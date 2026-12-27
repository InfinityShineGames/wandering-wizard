// 점 위가 얼마나 덮였나 0 ~ 1. 비를 막는 것도 하늘빛을 막는 것도 이 하나다
import { between } from '../../0-kernel/sight.js';
// 곧은 위 하나와 비스듬한 넷. 하늘은 위에서만 오지 않는다
const UP = [
  [0, 9, 0],
  [3, 8, 0],
  [-3, 8, 0],
  [0, 8, 3],
  [0, 8, -3],
];
export const make = ({ blocks, rev }) => {
  let M = new Map(),
    was = -1;
  return (p) => {
    if (was !== rev()) {
      M = new Map();
      was = rev();
    }
    /* 반 미터 안은 같은 데로 본다 */ const i = Math.floor(p[0] * 2),
      j = Math.floor(p[1] * 2),
      k = Math.floor(p[2] * 2),
      key = ((i + 1024) * 2048 + k + 1024) * 1024 + j + 512;
    if (M.has(key)) return M.get(key);
    const q = [i / 2 + 0.25, j / 2 + 0.25, k / 2 + 0.25];
    const G = blocks(),
      v = UP.filter((d) => between(G, q, [q[0] + d[0], q[1] + d[1], q[2] + d[2]])).length / UP.length;
    M.set(key, v);
    return v;
  };
};
