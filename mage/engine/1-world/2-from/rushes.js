// 흐르는 물이 어디서 얼마나 힘을 잃고 있나 [{ p, W }]. 처음 지도의 물길인지 살면서 튼 도랑인지 넘친 물인지 묻지 않는다. 가까운 칸은 한데 묶는다
const WIDE = 2; /* 한데 묶는 너비(m) */
export const make = ({ ground, rev }) => {
  let was = -1,
    L = [];
  return () => {
    if (was === rev()) return L;
    was = rev();
    const M = new Map();
    for (const [c, W] of ground.rushes()) {
      const [x, z] = ground.midOf(c),
        k = Math.floor(x / WIDE) + ' ' + Math.floor(z / WIDE),
        o = M.get(k) ?? { x: 0, y: 0, z: 0, W: 0 };
      M.set(k, { x: o.x + x * W, y: o.y + (ground.low(c) + ground.depth(c)) * W, z: o.z + z * W, W: o.W + W });
    }
    return (L = [...M.values()].map((o) => ({ p: [o.x / o.W, o.y / o.W, o.z / o.W], W: o.W })));
  };
};
