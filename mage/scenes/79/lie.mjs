// 검토 79 · 2: 누운 사람이 배에 돌을 얹고 마음대로 산다. node scenes/79/lie.mjs [돌 kg] [배고픔] [분]
import { laid } from '../../engine/test/lives.js';
import { home } from '../../engine/test/home.js';
import { man } from '../../engine/test/kit.js';
import { ground } from '../../engine/test/kit4.js';
import { K, B, RAW, g } from '../tmp/kit.mjs';
const [kg = 30, hunger = 60, min = 10] = process.argv.slice(2).map(Number);
const kinds = Object.fromEntries(['마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙'].map((k) => [k, structuredClone(K.kinds[k])]));
kinds.돌덩이 = { mat: '돌', parts: [{ block: [0, 0.08, 0], h: [0.2, 0.08, kg / 320] }] };
const L = laid([{ kind: '돌덩이', at: { p: [0, +(process.env.Y ?? 0.35), 0] } }, ...[0, 1, 2].map((i) => ({ kind: '익은 마', at: { p: [-0.3 + 0.3 * i, 0, 1.2] } }))]);
const w = home([man(1, [0, 0, 0], { at: { pose: 'lie', dir: [0, 1] }, nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5 }, body: { hunger, thirst: 10, tired: 5, sleepy: 5, gut: 0 } })], L.F, { ground: ground(), start: 10 * 3600, more: { kinds, mats: structuredClone(B.mats), truth: B.kinds, known: { lived: structuredClone(RAW) }, top: L.top } });
const rock = w.own.things.read.all().find((o) => o.kind === '돌덩이');
let last = '';
for (let s = 1; s <= min * 60; s++) {
  w.run(1);
  const m = w.mind(1), a = m.doing?.acts?.[m.self.act?.i ?? 0]?.act, t = w.own.time.read.now();
  const q = `${w.own.things.read.pose(w.k(1))} ${m.doing?.what} ${a?.do}${a?.pose ? ':' + a.pose : ''}`;
  if (q !== last) console.log(`${s}초 ${q} 몸 ${w.at(1).map((v) => v.toFixed(2))} 돌 ${w.own.things.read.at(rock.k, t).p.map((v) => v.toFixed(2))}`);
  last = q;
}
console.log('끝', JSON.stringify(g(w)), '삼킴', w.did(1).filter((d) => d.do === 'gulp').length, '실패', JSON.stringify(w.mind(1).fails ?? []).slice(0, 200));
