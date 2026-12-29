// 자리의 어림을 깨 보기. node scenes/sight/place.mjs
import { man, rest, town } from '../../engine/test/kit.js';
import { scene } from '../../engine/test/kit4.js';
const box = (x) => ({ mat: '나무', parts: [{ block: [0, x, 0], h: [x, x, x] }] }),
  see = (L, set, at = [0, 0, -6]) => {
    const w = scene(L, { sky: { wind: 1 }, people: [man(1, at)], plans: { 1: [[rest(1e6)]] }, more: { kinds: { 궤: box(0.2), 돌멩이: box(0.02) }, top: { start: 39600 } } });
    w.run(1);
    set?.(w);
    return JSON.stringify(w.bench.sense.round(w.k(1)).things);
  },
  to = (kind, p, n = 0) => (w) => ((o) => w.own.things.do.move(o.k, 1, o.at, { p }, 0))(w.T.all().filter((o) => o.kind === kind)[n]);
/* 옮기면 목록의 차례가 바뀌므로 먼저 둘을 골라 둔다 */ const both = (a, b) => (w) => w.T.all().filter((o) => o.kind === '돌멩이').forEach((o, i) => w.own.things.do.move(o.k, 1, o.at, { p: [a, b][i] }, 0));
for (const [z, dx] of [[-5, 0.01], [-5, 0.04], [-5, 0.3], [6, 0.1], [6, 0.18], [6, 0.5]]) console.log(`궤가 ${z + 6}m 앞에서 옆으로 ${dx}m 밀림 →`, see([{ kind: '궤', at: { p: [0, 0, z] } }], to('궤', [dx, 0, z])));
/* 똑같은 돌멩이 둘이 4cm 떨어져 있다. 하나를 치운다 · 둘 다 1cm 민다 */ const two = [{ kind: '돌멩이', at: { p: [0, 0, 0.6] } }, { kind: '돌멩이', at: { p: [0.045, 0, 0.6] } }];
console.log('돌멩이 둘', see(two, null, [0, 0, 0]));
console.log('하나를 치움', see(two, (w) => w.own.things.do.lose(w.T.all().filter((o) => o.kind === '돌멩이')[1].k, 1), [0, 0, 0]));
console.log('둘 다 1cm 밀림', see(two, both([0.01, 0, 0.6], [0.055, 0, 0.6]), [0, 0, 0]));
console.log('자리를 서로 바꿈', see(two, both([0.045, 0, 0.6], [0, 0, 0.6]), [0, 0, 0]));
/* 표에 없던 것 둘이 가까이 놓였다 */ console.log('새로 온 돌멩이 둘, 3cm 사이', see([{ kind: '궤', at: { p: [2, 0, 2] } }], (w) => (w.own.things.do.gain({ kind: '돌멩이', n: 1, s: {} }, { p: [0.51, 0, 0.6] }, 9001), w.own.things.do.gain({ kind: '돌멩이', n: 1, s: {} }, { p: [0.54, 0, 0.6] }, 9002)), [0, 0, 0]));
