// 지금 이것을 밀고 있는 이들의 힘. 누가 무엇을 미는지는 몸이 하고 있는 몸짓에 있다. 여럿이면 모두 더해진다
// 그것을 딴것으로 바꾸는 데 먹힌 몫은 밀지 않는다: 두 손으로 비벼 꼬는 억새는 바닥을 미끄러져 가지 않는다
import { shove } from '../../0-kernel/force.js';
// 손이 당기고 버티는 힘(N). size 힘을 준 만큼(0 ~ 1). 그저 쥐고만 있으면 HOLD 만큼이다. 못 먹고 지친 몸은 덜 당긴다. 450 은 어른이 힘껏 당길 때(옛 엔진의 값)
export const HOLD = 0.6;
export const clasp = (b, size = HOLD) => 450 * b.strong * Math.max(HOLD, Math.min(1, size)) * (1 - Math.min(0.5, b.sick / 150));
// 드는 힘(kg). strong 1이 어른 12kg이다. 팔을 다치면 덜 듣는다
export const strength = (b) => 12 * b.strong * (1 - 0.7 * Math.min(1, (b.wounds.arm ?? 0) / 100));
export const make = ({ bodies, find, palm, works }) => {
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
        p = g.on.at ? f.p : palm(b.k, k),
        M = works.meets(b.k, a, g.with, k, p),
        N = (shove(a) / n) * (1 - (M?.k === k ? (works.turned(M.c, a, k, M.grain)?.v ?? ((q) => (q ? Math.max(q.vc, q.vk) : 0))(works.mashes(M.c, a, k))) : 0));
      if (N > 0) L.push({ who: b.k, p, F: [x * N, y * N, z * N], act: a });
    }
    return L;
  };
};
