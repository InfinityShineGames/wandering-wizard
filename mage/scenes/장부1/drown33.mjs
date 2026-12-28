// 33-1-2: 멀쩡한 어른이 물가에서 h m 떨어진 데에 빠졌다. 물 2.35m. 스스로 나오나
import { yard as _y, G, cnt, safe } from './mlib.mjs';
import { home } from '../../engine/test/home.js';
import { man } from '../../engine/test/kit.js';
import { ground } from '../../engine/test/kit4.js';
import { RAW, K, B } from '../../scenes/48/kit.mjs';
const T = Date.now();
for (const h of (process.argv[2] ?? '3,5.2,5.5,6.5').split(',').map(Number)) { const I = (x, z) => Math.abs(x) < h && Math.abs(z) < 7;
  const g = ground((x, z) => (I(x, z) ? -250 : 0), (x, z) => (I(x, z) ? 235 : 0)); g.wet = g.water.map((v) => (v > 0 ? '개울물' : null)); g.rain = '개울물';
  console.log('물가까지', h, safe(() => { const w = home([man(1, [0, -0.6, 0], { dir: [0, 1], nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5 }, body: { hunger: 20, thirst: 20, tired: 10, sleepy: 5, gut: 0 } })], [], { ground: g, start: 36000, more: { kinds: { 개울물: K.kinds.개울물, 마: K.kinds.마, 나뭇가지: K.kinds.나뭇가지, 돌: K.kinds.돌, 재: K.kinds.재, 침대: K.kinds.침대, 양동이: K.kinds.양동이, 옷: K.kinds.옷, 흙: K.kinds.흙 }, truth: B.kinds, known: { lived: structuredClone(RAW) } } });
    let end = '10분 뒤 아직 물'; for (let t = 0; t < 600; t += 10) { w.run(10); const b = w.own.bodies.read.of(w.k(1)); if (!b.alive) { end = t + 10 + '초에 숨짐'; break; } const p = w.mind(1).self.p; if (Math.abs(p[0]) > h || Math.abs(p[2]) > 7) { end = t + 10 + '초에 나옴'; break; } }
    return end + ' 자리 ' + w.mind(1).self.p.map((v) => v.toFixed(1)).join(',') + ' 지침 ' + Math.round(w.mind(1).self.g.tired) + ' ' + cnt(w.did(1)).slice(0, 200); }), ((Date.now() - T) / 1000) | 0); if (Date.now() - T > 130000) break; }
