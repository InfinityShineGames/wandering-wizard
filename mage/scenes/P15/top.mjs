// 짝: 숯이 되어 가는 나뭇가지 위에 무엇이 얹혔나. 얹힌 것도 함께 내려앉나, 뜨지 않나, 무게가 맞나
import { scene } from '../../engine/test/kit4.js';
import { load } from '../../engine/0-land/load.js';
const { known: K } = load('brook');
for (const [n, x] of [['없음', []], ['돌', [{ kind: '돌', at: { p: [0, 0.16, 0] } }]], ['솥', [{ kind: '솥', at: { p: [0, 0.16, 0] } }]], ['재', [{ kind: '재', n: 1, at: { p: [0, 0.17, 0] } }]], ['나뭇가지', [{ kind: '나뭇가지', at: { p: [0, 0.16, 0] } }]]]) {
  const w = scene([{ kind: '나뭇가지', at: { p: [0, 0, 0] } }, ...x], { more: { kinds: { 나뭇가지: K.kinds.나뭇가지 }, top: { first: [{ s: { burnt: 0.86, heat: 600 } }, {}] } } }), T = w.own.things.read, k = T.all()[0].k, q = T.all()[1]?.k;
  w.own.fire.do.light({ k, t: w.own.time.read.now() });
  const L = [];
  for (let i = 0; i < 6; i++) { const t = w.own.time.read.now(), B = T.of(k) && T.boxes(k, t)[0], C = q && T.of(q) && T.boxes(q, t); L.push(`${i * 10}분 가지 윗면 ${B ? (B.c[1] + B.e[1]).toFixed(3) : '-'} 얹힌 것 밑면 ${C ? Math.min(...C.map((b) => b.c[1] - b.e[1])).toFixed(3) : '-'} ${T.of(q)?.at.way ? '떨어지는 중' : ''}${w.fires()[0] ? Math.round(w.fires()[0].W) + 'W' : '꺼짐'}`); w.run(600); }
  console.log(n, L.join(' | '), '무게 어긋남', w.even().toExponential(1));
}
