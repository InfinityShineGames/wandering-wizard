// 배고픔 80인 넷이 4m 앞의 마 하나로 간다(장부-3). 진짜 마음과 이 땅의 처음 기억. 쥔 손 · 배고픔 · 마의 남은 몫을 적는다
import { home } from '../../engine/test/home.js';
import { man } from '../../engine/test/kit.js';
import { ground } from '../../engine/test/kit4.js';
import { RAW, K, B } from '../48/kit.mjs';
const pick = (L) => Object.fromEntries(L.map((k) => [k, K.kinds[k]]));
export const run = ({ n = 4, yams = 1, min = 10, step = 20, strong = [12, 12, 12, 12], hunger = 80, far = 4 } = {}) => {
  const g = ground();
  g.rain = '개울물';
  const P = [[far, 0], [0, far], [-far, 0], [0, -far]].slice(0, n),
    w = home(P.map(([x, z], i) => man(i + 1, [x, 0, z], { strong: strong[i], dir: [-x / far, -z / far], nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5 }, body: { hunger, thirst: 5, tired: 5, sleepy: 5, gut: 0 } })), Array.from({ length: yams }, (_, i) => ({ kind: '마', at: { p: [0.2 * i, 0, 0] } })), { ground: g, start: 36000, more: { kinds: pick(['마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙']), truth: B.kinds, known: { lived: structuredClone(RAW) } } }),
    who = (k) => P.findIndex((_, i) => w.k(i + 1) === k) + 1,
    L = [];
  let last = '';
  for (let s = step; s <= min * 60; s += step) {
    w.run(step);
    const y = w.T.all().filter((o) => o.kind === '마').map((o) => `마 ${o.n.toFixed(2)} ${o.at.hand ? '손 ' + o.at.hand.map(who).sort() : o.at.gut !== undefined ? '뱃속 ' + who(o.at.gut) : '땅'}`).join(' · '),
      z = P.map((_, i) => ((b, k) => `${w.T.at(k, w.own.time.read.now()).p.filter((_, j) => j !== 1).map((v) => v.toFixed(1))} ${w.T.pose(k)} ${b.hands?.act?.how ?? b.hands?.act?.do ?? '-'} ${b.g.hunger.toFixed(0)}`)(w.own.bodies.read.of(w.k(i + 1)), w.k(i + 1))).join(' | ');
    if (y + z !== last) L.push(`${s}초 ${y} | ${z}`);
    last = y + z;
  }
  return { L, w };
};
if (process.argv[1].endsWith('four.mjs')) {
  const { L, w } = run(JSON.parse(process.argv[2] ?? '{}'));
  console.log(L.join('\n'));
  for (const k of [1, 2]) console.log(k, w.did(k).slice(0, 30).map((d) => `${d.how ?? d.do}${d.no ? ' 안 됨' : ''}${d.n ? ' ' + d.n : ''}`).join(' · '));
}
