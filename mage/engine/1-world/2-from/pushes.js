// 지금 이것을 밀고 있는 이들의 힘. 누가 무엇을 미는지는 몸이 하고 있는 몸짓에 있다. 여럿이면 모두 더해진다
import { shove } from '../../0-kernel/force.js';
// 드는 힘(kg). strong 1이 어른 12kg이다. 팔을 다치면 덜 듣는다
export const strength = (b) => 12 * b.strong * (1 - 0.7 * Math.min(1, (b.wounds.arm ?? 0) / 100));
export const make = ({ bodies, find, palm }) => {
  const act = (b) => ({ dir: b.hands.act.dir ?? [0, -1, 0], size: Math.max(0, Math.min(1, b.hands.act.size ?? 0.5)), S: strength(b) });
  // [{ who, p 닿은 점, F 힘(N), act }]. 손이 닿지 않게 되면 힘도 없다
  return (k) => {
    const L = [];
    for (const b of bodies.all()) {
      const g = b.hands?.act;
      if (!b.alive || b.asleep || g?.do !== 'force' || g.let || b.hands.on !== k) continue;
      const f = find(b.k, g.on, g.eyes);
      if (!f || f.k !== k) continue;
      const a = act(b),
        [x, y, z] = a.dir,
        n = Math.sqrt(x * x + y * y + z * z) || 1,
        N = shove(a) / n;
      L.push({ who: b.k, p: g.on.at ? f.p : palm(b.k, k), F: [x * N, y * N, z * N], act: a });
    }
    return L;
  };
};
