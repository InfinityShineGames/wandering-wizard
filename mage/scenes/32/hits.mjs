// 연장마다 힘마다 친 상처, 들보 위에 떨어진 무게, 얇은 것을 뚫는 빠른 것
import { world, man, rest, grip, force, pose } from '../../engine/test/kit.js';
import { more } from '../../engine/test/tools.js';
const tot = (b) => JSON.stringify(Object.fromEntries(Object.entries(b.wounds).map(([k, v]) => [k, +v.toFixed(1)]))) + (b.alive ? '' : '숨짐');
for (const tool of [null, '막대', '돌멩이', '망치', '뭉툭', '도끼', '삽', '장대']) {
  const R = [];
  for (const size of [0.05, 0.2, 0.4, 0.6, 0.8, 1]) {
    const w = world([man(1, [0, 0, 0]), man(2, [0, 0, 0.7], { dir: [0, -1] })], tool ? [{ kind: tool, at: { p: [0.3, 0, 0.2] } }] : [], { 1: [[...(tool ? [grip([0.3, 0, 0.2], tool)] : []), force({ p: [0, 0, 0.7], like: '사람', at: [0, 1.2, 0.7] }, [0, 0, 1], size, 2, { with: tool ? 0 : undefined }), rest(500)]], 2: [[rest(500)]] }, { more });
    w.run(8); const b = w.own.bodies.read.of(w.k(2)); R.push(size + tot(b) + '→' + w.at(2)[2].toFixed(2));
  }
  console.log('친', tool ?? '맨손', R.join(' '));
}
