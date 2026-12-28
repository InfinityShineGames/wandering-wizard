// 물에 잠겨 있나. 고인 물이든 그릇에 담긴 물이든 같다. { sea 담긴 물의 번호 } 나 { c 고인 물의 칸, over 다 잠겼나 }, 아니면 null
export const make = ({ things, ground, known, truth }) => {
  const water = (o) => known.kinds[o.kind].flows && truth.mats[known.kinds[o.kind].mat].boils !== undefined;
  return (k) => {
    const o = things.of(k);
    if (o.at.in !== undefined) {
      const sea = things.in(o.at.in).find((x) => x.k !== k && water(x) && x.n > 0.05);
      return sea ? { sea: sea.k, over: 1 } : null;
    }
    if (!things.still(k)) return null;
    const p = things.at(k, 0).p,
      f = things.form(k),
      y = ground.level(p[0], p[2]),
      low = p[1] + f.lo[1];
    return y !== null && y > low + 0.004 ? { c: ground.cellOf(p[0], p[2]), over: y > p[1] + f.hi[1] ? 1 : 0 } : null;
  };
};
