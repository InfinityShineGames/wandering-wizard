import { press, cl, BOTHER } from '../tools.js';
// 다시 외치기까지 마음이 차는 동안(초). 잠정
const CRY = 600;
// 깊은 물에서 나온다. 발이 안 닿으면 가장 가까운 디딜 데로 헤엄쳐 가 일어선다
export const make = (C, M, W, X) => ({
  born: (m) => {
    m.deep = 0;
  },
  near: (m, v) => {
    /* 입이 물 밖으로 나오면 그때 숨이 트인다 */ if (m.deep === 2 && !v.self.g.breath && v.self.pose === 'stand') m.deep = 0;
    const f = v.felt.find((o) => o.what === 'deep');
    if (!f) return 0;
    m.deep = f.is === 'out' ? 0 : f.is === 'under' ? 2 : 1;
    return 1;
  },
  // 떠서 버티기가 힘들수록 살려 달라고 외친다. 잠기면 소리를 못 낸다
  lips: (m, x) => {
    const v = m.deep === 1 ? press(m.self.g.tired) * cl((m.t - (m.cried ?? -1e9)) / CRY, 0, 1) - BOTHER : 0;
    if (v > 0)
      x.say('숨', v, () => {
        m.cried = m.t;
        return { to: 'all', loud: 1, c: { s: 'sunk', w: 'i' } };
      });
  },
  cand: (m, x) => {
    if (!m.deep) return;
    /* 숨을 못 쉬면 더는 못 견딘다. 떠 있으면 지쳐 가라앉을 때가 가까운 만큼이다 */ x.add('숨', press(m.deep > 1 ? 100 : cl(60 + 0.4 * m.self.g.tired, 0, 100)), () => {
      /* 뭍이 어디인지 알면 멀어도 그쪽으로 헤엄친다 */ const p = W.shore(m);
      return p && [{ act: { do: 'go', path: [p], pace: 0.9 } }, { act: { do: 'pose', pose: 'stand' } }];
    });
  },
});
