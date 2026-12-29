// 가던 먹을 것을 남이 먼저 집어 가면 딴 데로 간다(마음-1 의 「계속할 수 있나」). node scenes/N/gone.mjs <가져가나 1|0>
// 먹을 것 하나가 7m 앞(A)에, 하나가 옆 9m(B)에 있다. A 로 가는 사람이 2m 를 지나면 A 가 없어진다
import { laid } from '../../engine/test/lives.js';
import { home } from '../../engine/test/home.js';
import { man } from '../../engine/test/kit.js';
import { ground } from '../../engine/test/kit4.js';
import { K, B, RAW, g } from '../tmp/kit.mjs';
const [take = 1] = process.argv.slice(2).map(Number);
const kinds = Object.fromEntries(['마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙'].map((k) => [k, structuredClone(K.kinds[k])]));
const L = laid([{ kind: '익은 마', at: { p: [0, 0, 7] } }, { kind: '익은 마', at: { p: [9, 0, 0.5] } }]),
  w = home([man(1, [0, 0, 0], { nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5 }, body: { hunger: 60, thirst: 10, tired: 5, sleepy: 5, gut: 0 } })], L.F, { ground: ground(), start: 10 * 3600, more: { kinds, mats: structuredClone(B.mats), truth: B.kinds, known: { lived: structuredClone(RAW) }, top: L.top } });
const A = w.own.things.read.all().filter((o) => o.kind === '마').sort((a, b) => w.own.things.read.at(b.k, 0).p[2] - w.own.things.read.at(a.k, 0).p[2])[0];
let last = '', done = !take;
for (let s = 0; s < 40; s++) {
  w.run(1);
  if (!done && w.at(1)[2] > 1.5) {
    done = 1;
    process.env.LOSE ? w.own.things.do.lose(A.k, A.n) : w.own.things.do.move(A.k, A.n, A.at, { p: [-30, 0, 7] });
    console.log(`${s + 1}초 앞의 것이 없어짐. 사람은 (${w.at(1).map((v) => v.toFixed(1)).join(', ')})`);
  }
  const m = w.mind(1), q = `${m.doing?.what ?? '-'} | ${m.doing?.acts?.map((x) => x.act.do + (x.act.path ? '→' + x.act.path.at(-1).map((v) => v.toFixed(1)).join(',') : '')).join(' / ')}`;
  if (q !== last) console.log(`${s + 1}초 (${w.at(1).map((v) => v.toFixed(1)).join(', ')}) ${q}`);
  last = q;
}
console.log('끝', w.at(1).map((v) => v.toFixed(1)).join(', '), JSON.stringify(g(w)));
