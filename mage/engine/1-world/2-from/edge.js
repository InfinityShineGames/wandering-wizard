// 땅의 끝. 넘어간 것은 거기 딸린 것까지 세계에서 떠난다. 떠내려가든 던져지든 구르든 하나다. 사람이 사는 데는 끝까지라, 몸은 무엇에 타고 있었든 끝에 남는다
const /* 끝에서 이만큼 안쪽에 남는다(m) */ IN = 0.1;
export const make = ({ things, bodies, joins, ground, time }) => {
  const end = ground.half - IN,
    /* 끝을 넘지 않은 자리 */ keep = (p) => [0, 1, 2].map((i) => (i === 1 ? p[1] : Math.max(-end, Math.min(end, p[i]))));
  // k 가 p 에서 떠나며 하는 일들. 속과 위의 것부터. why 장부에 적을 까닭의 말
  const off = (k, why, p = things.at(k, time.now()).p) => {
    const cut = new Set(),
      go = (k, p) => {
        const o = things.of(k);
        if (bodies.of(k)) {
          const [x, , z] = keep(p);
          return [['things.move', k, 1, o.at, { p: [x, ground.y(x, z), z] }]];
        }
        const L = things.kept(k).flatMap((c) => go(c.k, things.at(c.k, time.now()).p));
        for (const j of joins.of(k)) if (!cut.has(j.i)) L.push(['joins.untie', j.i]), cut.add(j.i);
        return [...L, ['things.lose', k, o.n, o.at, why]];
      };
    return go(k, p);
  };
  return { end, keep, off };
};
