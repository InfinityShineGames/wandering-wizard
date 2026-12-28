// 지금 이것을 밀고 있는 이들의 힘. 누가 무엇을 미는지는 몸이 하고 있는 몸짓에 있다. 여럿이면 모두 더해진다
// 그것을 딴것으로 바꾸는 데 먹힌 몫은 밀지 않는다: 두 손으로 비벼 꼬는 억새는 바닥을 미끄러져 가지 않는다
import { shove } from '../../0-kernel/force.js';
import { fit, limb, winces } from '../../0-kernel/might.js';
// 이 몸의 손과 팔이 쉬었을 때 낼 수 있는 힘. 여느 어른이 성할 때 1이다
export const able = (b) => fit(b) * limb(b, 'arm');
// 지금 낼 수 있는 힘. 버티느라 지친 만큼, 아픈 만큼 준다. 들든 당기든 쥐든 밀든 이 하나다
export const might = (b) => able(b) * (1 - (b.arm?.weak ?? 0) / 100) * (1 - winces(b, 'arm'));
// 1이 버티는 힘(N): 40kg 을 드는 만큼. 어른의 손아귀 힘을 잰 값 400 ~ 500N 의 밑이다 · 그저 쥐고만 있는 손이 주는 몫 · 남의 손에서 빼내려면 이만큼은 더 세야 한다. 뒤의 둘은 잠정
export const FULL = 400,
  HOLD = 0.6,
  MORE = 1.1;
// 손 하나가 힘을 size 만큼 주고 버티는 힘(N)
export const clasp = (b, size = HOLD) => FULL * might(b) * Math.max(HOLD, Math.min(1, size));
// 휘두르고 미는 힘의 자(kg). 여느 어른이 12다. 몸통과 다리로 하므로 든 팔이 지친 것은 안 읽는다
export const strength = (b) => 12 * able(b);
export const make = ({ bodies, find, palm, works, glide, rise }) => {
  const act = (b) => ({ dir: b.hands.act.dir ?? [0, -1, 0], size: Math.max(0, Math.min(1, b.hands.act.size ?? 0.5)), S: strength(b) });
  // [{ who, p 닿은 점, F 힘(N), act, lost 발이 못 버텨 못 준 힘(N) }]. 손이 닿지 않게 되면 힘도 없다. ago 초 앞에
  return (k, ago) => {
    /* 일어서는 몸이 미는 것 */ const L = rise.pushes(k, ago);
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
        N = (shove(a) / n) * (1 - (M?.k === k ? works.spends(M.c, a, k, M.grain) : 0));
      if (!(N > 0)) continue;
      /* 발이 버티는 만큼만 간다 */ const s = glide.bears(b.k, [x * N, y * N, z * N]);
      L.push({ who: b.k, p, F: [x * N * s, y * N * s, z * N * s], act: a, lost: [x * N * (1 - s), 0, z * N * (1 - s)] });
    }
    return L;
  };
};
