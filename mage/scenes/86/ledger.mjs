// 검토 86 · 풀렸다는 것을 새 값으로: 칼(57-6) · 물(60-11). node scenes/86/ledger.mjs
import { man, rest, grip, world } from '../../engine/test/kit.js';
import { all, box, B } from '../laws/경우/lib.mjs';
import { load } from '../../engine/0-land/load.js';
import { out } from '../T18/out.mjs';
const knife = load('sky').known.kinds.칼.edge;
for (const [mat, h, sec] of [['천', 0.01, 200], ['천', 0.04, 200], ['밀랍', 0.03, 200], ['살', 0.03, 200], ['마른풀', 0.03, 200], ['나무', 0.01, 600]]) for (const edge of [1, 0]) {
  const w = world([man(1, [0, 0, 0.6], { dir: [0, -1] })], [{ kind: '토막', at: { p: [0, 0, 0] } }, { kind: '손칼', at: { p: [0.4, 0, 0.6] } }], { 1: [[rest(2), grip([0.4, 0, 0.6], '손칼'), { act: { do: 'force', with: { hand: 0 }, on: { p: [0, 0, 0], like: '토막', at: [0, 2 * h, 0] }, dir: [0, -1, 0], size: 1 }, for: sec }, rest(9)]] }, { more: { kinds: { 토막: box(mat, [0.12, h, 0.03]), 손칼: { mat: '쇠', parts: [{ block: [0, 0.01, 0], h: [0.01, 0.01, 0.1] }], ...(edge ? { edge: knife } : {}) } }, mats: B.mats } });
  w.run(sec + 5); console.log('칼', mat, '두께', 2 * h, edge ? '날 있음' : '날 없음', all(w, '토막').length + '토막');
}
for (const o of [{ d: 1.9, far: 5, v: 0.3 }, { d: 3, far: 2 }, { d: 2, far: 4, lived: (r) => (r.body = r.body.filter((x) => x.deep === undefined)) }, { d: 2, far: 4 }, { d: 2, far: 5, body: { hunger: 80, sleepy: 70 }, tired: 60, hour: 2 }]) console.log('물', JSON.stringify(o), o.lived ? '(물속 줄 없음)' : '', JSON.stringify(out(o)));
