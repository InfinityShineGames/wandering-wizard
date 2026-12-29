// 사람 1이 앞으로 사는 데 들 줄로 아는 것(price 의 tally). 검토 84의 mind.mjs 가 묻던 대로
import * as common from '../../engine/2-mind/common.js';
import * as memory from '../../engine/2-mind/memory.js';
import * as ways from '../../engine/2-mind/way.js';
import * as tools from '../../engine/2-mind/tools.js';
import * as nature from '../../engine/2-mind/nature.js';
import * as recall from '../../engine/2-mind/recall.js';
import * as trust from '../../engine/2-mind/trust.js';
import * as ahead from '../../engine/2-mind/ahead.js';
import * as price from '../../engine/2-mind/price.js';
const mk = (o) => o.make ?? Object.values(o).find((f) => typeof f === 'function');
export const living = (w) => {
  const C = (common.common ?? mk(common))(w.land.known),
    M = mk(memory)(C),
    W = mk(ways)(C, M),
    X = { ...mk(tools)(C, M, W), T: mk(nature)(C, M, W) },
    R = mk(recall)(C, M, X),
    B = mk(trust)(C, M, X, R),
    F = mk(ahead)(C, X, R, B);
  return mk(price)(C, X, R, B, F).tally(w.mind(1)).Z.sum;
};
