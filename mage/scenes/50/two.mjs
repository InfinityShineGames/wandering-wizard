// 두 사람이 한 침대. 밤을 어떻게 보내나
import { home } from '../../engine/test/home.js';
import { man } from '../../engine/test/kit.js';
import { ground } from '../../engine/test/kit4.js';
import { K, B, RAW, line, g } from '../45/kit.mjs';
const beds = +process.argv[2], H = +(process.argv[3] ?? 9);
const kinds = Object.fromEntries(['마', '구운 마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙'].map((k) => [k, K.kinds[k]]));
const F = Array.from({ length: beds }, (_, i) => ({ kind: '침대', at: { p: [-2, 0, i * 3] } }));
const w = home([0, 1].map((i) => man(i + 1, [0, 0, i], { at: { bed: Math.min(i, beds - 1) }, clad: [{ kind: '옷' }], nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5 }, body: { hunger: 5, thirst: 5, tired: 40, sleepy: 70, gut: 0 } })), F, { ground: ground(), start: 21 * 3600, more: { kinds, truth: B.kinds, known: { lived: structuredClone(RAW) } } });
const t0 = Date.now(), at = [];
for (let h = 1; h <= H; h++) { w.run(3600); at.push([1, 2].map((k) => w.mind(k).self.pose + '@' + w.at(k).map((x) => x.toFixed(1)).join(',')).join(' / ')); }
for (const k of [1, 2]) console.log('침대', beds, '사람', k, JSON.stringify(line(w, k)), JSON.stringify(g(w, k)));
console.log(at.join('\n'), (Date.now() - t0) / 1000 + 's');
