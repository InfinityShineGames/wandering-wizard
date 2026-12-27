// 깊은 물에서 나온다. 발이 안 닿으면 가장 가까운 디딜 데로 헤엄쳐 가 일어선다
export const make = (C, M, W, X) => ({
  born: (m) => {
    m.deep = 0;
  },
  near: (m, v) => {
    const f = v.felt.find((o) => o.what === 'deep');
    if (!f) return 0;
    m.deep = f.is === 'out' ? 0 : 1;
    return 1;
  },
  cand: (m, x) => {
    if (!m.deep) return;
    /* 숨이 걸린 일이라 무엇보다 앞선다 */ x.add('숨', 150, () => {
      const P = W.off(m, 14, () => true);
      return P && P.length ? [{ act: { do: 'go', path: P, pace: 0.9 } }, { act: { do: 'pose', pose: 'stand' } }] : null;
    });
  },
});
