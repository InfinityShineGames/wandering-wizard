import { press, cl } from '../tools.js';
// 깊은 물에서 나온다. 발이 안 닿으면 가장 가까운 디딜 데로 헤엄쳐 가 일어선다
export const make = (C, M, W, X) => ({
  born: (m) => {
    m.deep = 0;
  },
  near: (m, v) => {
    const f = v.felt.find((o) => o.what === 'deep');
    if (!f) return 0;
    m.deep = f.is === 'out' ? 0 : f.is === 'under' ? 2 : 1;
    return 1;
  },
  cand: (m, x) => {
    if (!m.deep) return;
    /* 숨을 못 쉬면 더는 못 견딘다. 떠 있으면 지쳐 가라앉을 때가 가까운 만큼이다 */ x.add('숨', press(m.deep > 1 ? 100 : cl(60 + 0.4 * m.self.g.tired, 0, 100)), () => {
      const P = W.off(m, 14, () => true);
      return P && P.length ? [{ act: { do: 'go', path: P, pace: 0.9 } }, { act: { do: 'pose', pose: 'stand' } }] : null;
    });
  },
});
