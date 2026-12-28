// 겹쳐 놓은 양동이 둘이 서로의 위에 있다고 적힌다
import { world, man } from '../../engine/test/kit.js';
import { kindsOf } from '../../engine/test/lives.js';
import { wild, ground } from '../../engine/test/kit4.js';
for (const like of ['양동이', '침대', '돌', '항아리']) for (const d of [0, 0.05, 0.1, 0.2, 0.3]) {
  const k = kindsOf(like); if (!k) continue;
  try { world([man(1, [3, 0, 3])], [{ kind: like, at: { p: [0, 0, 0] } }, { kind: like, at: { p: [d, 0, 0] } }], {}, { ground: ground(), more: wild(null, { kinds: { [like]: k } }) }).run(5); console.log(like, d, '멀쩡'); } catch (e) { console.log(like, d + 'm 옆에 겹쳐', e.message.slice(0, 50)); }
}
