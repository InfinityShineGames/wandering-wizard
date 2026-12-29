// 어디가 덮였다고 믿나. 제 기억에서 나온다
import { between } from '../0-kernel/sight.js';
import { gap } from './memory.js';
import { once } from './once.js';
// 머리 높이 · 지붕을 찾아보는 높이 · 지붕 밑을 짚어 보는 눈금(m). 잠정
const HEAD = 1.7,
  SKY = 8,
  GRID = 1;
export const make = (C, M, W) => {
  const up = (p) => [p[0], p[1] + SKY, p[2]];
  // 이 점 위에 덮인 것이 있다고 믿나
  const lid = (m, p, B = M.blocks(m)) => {
    const a = [p[0], p[1] + HEAD, p[2]];
    return !!between(C.see, a, up(a), B.skip, 0.999, 1) || !!(B.more && between(B.more, a, up(a), null, 0.999, 1));
  };
  // 처음 땅에서 지붕 밑인 데들 [[점, 덮은 것의 몇째]]. 한 번만 짚어 본다
  const ROOFS = (() => {
    let L = null;
    return () => {
      if (L) return L;
      L = [];
      const half = (C.land.size ?? 48) / 2;
      for (let x = -half + GRID / 2; x < half; x += GRID)
        for (let z = -half + GRID / 2; z < half; z += GRID) {
          const y = C.y(x, z);
          if (y === null) continue;
          const b = between(C.see, [x, y + HEAD, z], [x, y + HEAD + SKY, z]);
          if (b) L.push([[x, y, z], b.i]);
        }
      return L;
    };
  })();
  // 가까운 지붕 밑 몇 곳
  const roofs = (m, n = 3, far = 1.5) => once(m, 'roofs ' + n + ' ' + far, () => {
    const L = ROOFS()
      .filter(([, i]) => m.on[i] === 1)
      .map(([p]) => [gap(m.self.p, p), p])
      .sort((a, b) => a[0] - b[0] || a[1][0] - b[1][0] || a[1][2] - b[1][2]);
    const R = [];
    for (let i = 0; i < L.length && R.length < n; i++) {
      let lone = 1;
      for (let j = 0; j < i && lone; j++) if (!(gap(L[i][1], L[j][1]) > far)) lone = 0;
      if (lone) R.push(L[i][1]);
    }
    return R;
  });
  return { lid, roofs };
};
