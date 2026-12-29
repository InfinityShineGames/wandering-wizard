// 사용자의 장면(12-29 08:53): 「밥먹으로 곳간 가다가 옆에 주인없는 빵이 생기면 곳간으로 가는걸 멈추고 옆에 빵을 먹는다」
// node scenes/side/bread.mjs <곁에 있나 1|0> <배고픔> <목마름> <분>
// 먹을 것 더미(곳간)는 길 끝 z=12 에 있다. 가던 사람이 z=AT 를 지나면 같은 먹을 것 셋이 길 옆 1.5m 에 생긴다
import { laid } from '../../engine/test/lives.js';
import { home } from '../../engine/test/home.js';
import { man } from '../../engine/test/kit.js';
import { ground } from '../../engine/test/kit4.js';
import { K, B, RAW, g } from '../tmp/kit.mjs';
const FAR = +(process.env.FAR ?? 12), AT = +(process.env.AT ?? 4);
const [side = 1, hunger = 60, thirst = 10, min = 6] = process.argv.slice(2).map(Number);
const kinds = Object.fromEntries(['마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙'].map((k) => [k, structuredClone(K.kinds[k])]));
const F = [
  ...Array.from({ length: +(process.env.N ?? 20) }, (_, i) => ({ kind: '익은 마', at: { p: [-1.6 + (i % 10) * 0.35, 0, FAR + Math.floor(i / 10) * 0.4] } })),
];
if (process.env.SET) F.push(...[1.4, 1.65, 1.9].map((x) => ({ kind: '익은 마', at: { p: [x, 0, +process.env.SET] } }))); // 처음부터 놓여 있던 짝
const L = laid(F), w = home([man(1, [0, 0, +(process.env.Z0 ?? 0)], { nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5 }, body: { hunger, thirst, tired: 5, sleepy: 5, gut: 0 } })], L.F, { ground: ground(), start: 10 * 3600, more: { kinds, mats: structuredClone(B.mats), truth: B.kinds, known: { lived: structuredClone(RAW) }, top: L.top } });
const some = w.own.things.read.all().find((o) => o.kind === '마');
globalThis.W = w; globalThis.W = w;
let last = '', put = !side;
for (let s = 0; s < min * 60; s += 1) {
  w.run(1);
  if (!put && w.at(1)[2] > AT) {
    put = 1;
    const z = w.at(1)[2] + +(process.env.DZ ?? 0.8); // DZ=-0.8 이면 처음부터 등 뒤에 생긴다
    for (const x of [1.4, 1.65, 1.9]) w.own.things.do.gain({ kind: '마', n: 1, s: structuredClone(some.s), of: some.of && structuredClone(some.of) }, { p: [x, 0, z] }, 9000000 + Math.round(x * 100));
    console.log(`${s + 1}초 길 옆 (1.4 ~ 1.9, ${z.toFixed(1)})에 먹을 것 셋이 생김. 사람은 (${w.at(1).map((v) => v.toFixed(1)).join(', ')})`);
  }
  const p = w.at(1), m = w.mind(1), a = m.doing?.acts?.map((x) => x.act.do + (x.act.how ? ':' + x.act.how : '') + (x.act.path ? '→' + x.act.path.at(-1).map((v) => v.toFixed(1)).join(',') : '') + (x.act.what?.like ? ' ' + x.act.what.like : '')).join(' / '), q = `${m.doing?.what ?? '-'} | ${a ?? '-'}`;
  if (q !== last) console.log(`${s + 1}초 (${p.map((v) => v.toFixed(1)).join(', ')}) ${q.slice(0, 260)}`);
  last = q;
}
console.log('끝', w.at(1).map((v) => v.toFixed(1)).join(', '), JSON.stringify(g(w)), '삼킨 것', w.did(1).filter((d) => d.do === 'gulp').length);
