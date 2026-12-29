// 침대에 누워 볼일을 보면 무엇이 남나. 사용자의 물음(12-29 14:22)
import { laid } from '../../engine/test/lives.js';
import { home } from '../../engine/test/home.js';
import { man } from '../../engine/test/kit.js';
import { ground } from '../../engine/test/kit4.js';
import { K } from '../tmp/kit.mjs';
const kinds = Object.fromEntries(['마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙', '뒷거름', '볏짚'].filter((k) => K.kinds[k]).map((k) => [k, structuredClone(K.kinds[k])]));
const F = [{ kind: '침대', at: { p: [2, 0, 0] } }, { kind: '마', n: 1, at: { p: [6, 0, 0] } }];
const L = laid(F), w = home([man(1, [0, 0, 0], { body: { hunger: 5, thirst: 5, tired: 40, sleepy: 40, gut: 0, full: 50 } })], L.F, { ground: ground(), start: 10 * 3600, more: { kinds, mats: structuredClone(K.mats) } });
const all = () => w.own.things.read.all(), near = (o) => JSON.stringify(o.at).slice(0, 60);
let n = -1, last = '';
for (let s = 0; s < +(process.argv[2] ?? 240) * 60; s += 10) {
  w.run(10);
  const D = all().filter((o) => o.kind === '뒷거름' && o.at.gut === undefined), m = w.mind(1), p = w.at(1);
  const now = `${D.length}`;
  if (now !== last) {
    console.log(`${(s / 60).toFixed(0)}분 사람 ${p.map((v) => v.toFixed(2))} `);
    for (const o of D) console.log('   ', o.k, (o.n).toFixed(3), near(o), JSON.stringify(o.of ?? {}).slice(0, 120));
    const bed = all().find((o) => o.kind === '침대'); console.log('    침대', JSON.stringify(bed.s).slice(0, 160)); console.log('    느낌', JSON.stringify(m.self?.g ?? {}).slice(0, 200));
    last = now;
  }
}
