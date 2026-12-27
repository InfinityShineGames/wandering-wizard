// 두 점 사이를 몇 겹의 벽이 막나. 소리는 한 겹마다 여려진다. 문간처럼 트인 데가 있으면 곧은 금이 그리로 날 때만 안 막힌다
import { between } from '../../0-kernel/sight.js';
// 이보다 작은 것은 소리를 막지 않는다(m) · 세는 가장 많은 겹. 잠정
const BIG = 1,
  MOST = 4;
export const make =
  ({ things, blocks }) =>
  (a, b) => {
    const S = new Set();
    while (S.size < MOST) {
      const o = between(blocks(), a, b, (x) => S.has(x.k) || !things.of(x.k) || things.form(x.k).wide < BIG);
      if (!o) break;
      S.add(o.k);
    }
    return S.size;
  };
