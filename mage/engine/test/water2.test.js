// 물과 불 곁에서 사는 마음. 까닭이 있을 때와 없을 때를 짝으로 본다
import test from 'node:test';
import ok from 'node:assert/strict';
import { man } from './kit.js';
import { ground } from './kit4.js';
import { side, door } from './live.js';
import { home } from './home.js';
const body = (x) => ({ hunger: 5, thirst: 5, tired: 10, sleepy: 8, gut: 0, ...x }),
  carry = (w, key) => w.did(key).filter((d) => d.how === 'grip' && d.got.some((o) => o.like === '양동이')).length;
test('집의 물통이 비면 양동이로 길어 와 붓는다. 물까지 갈 길이 없으면 양동이를 집었다 놓기를 되풀이하지 않는다. 물통이 차 있으면 나서지 않는다', () => {
  const run = (full, shut) => {
    const w = home(
      [man(1, [0, 0, -4], { nature: { 부지런: 1 }, body: body(), at: { bed: 0 }, bed: 0 })],
      [{ kind: '침대', at: { p: [0, 0, -5] } }, { kind: '물통', at: { p: [1.5, 0, -5] } }, { kind: '물', n: full ? 78 : 4, at: { in: 1 } }, { kind: '양동이', at: { p: [2.2, 0, -4.4] } }, ...(shut ? [...door(0, 0.01)] : [])],
      { ground: ground(() => 0, (x, z) => (z > 5 && z < 7 ? 40 : 0)) },
    );
    w.run(1500);
    const jar = w.T.all().find((o) => o.kind === '물통').k;
    return { n: w.T.all().filter((o) => o.kind === '물' && o.at.in === jar).reduce((s, o) => s + o.n, 0), took: carry(w, 1) };
  };
  const go = run(0, 0),
    shut = run(0, 1),
    full = run(1, 0);
  ok.ok(go.n > 20, JSON.stringify(go));
  ok.ok(shut.took <= 1, JSON.stringify(shut));
  ok.ok(full.took === 0, JSON.stringify(full));
});
