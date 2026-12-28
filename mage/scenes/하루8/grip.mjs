// 검토 73-1: 나뭇가지와 마 곁을 지나가 불붙은 토막을 쥐어 덴 사람이 무엇을 탓하나. node scenes/하루8/grip.mjs [앎 1|0] [쥔 초]
import fs from 'node:fs';
import { home } from '../../engine/test/home.js';
import { man } from '../../engine/test/kit.js';
import { ground } from '../../engine/test/kit4.js';
import { steady } from '../../engine/test/skies.js';
import { load } from '../../engine/0-land/load.js';
import { looked } from '../../engine/2-mind/trust.js';
const { known: K, truth: B } = load('brook'),
  [KNOWS = '1', HOLD = '10', SECS = '900'] = process.argv.slice(2),
  lived = JSON.parse(fs.readFileSync(new URL('../../engine/test/lived.json', import.meta.url))),
  r = (v, d = 2) => Math.round(v * 10 ** d) / 10 ** d;
/* 앎 0: 불붙은 것에 닿아 본 적 없는 사람 */ if (KNOWS === '0') lived.body = lived.body.filter((x) => !(x.gap === 0 && lived.look[x.b].lit));
const w = home([man(1, [-3, 0, 0], { at: { pose: 'stand' }, clad: [{ kind: '옷' }], nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5 }, body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0 } })], [...[0, 1, 2].map((i) => ({ kind: '나뭇가지', at: { p: [-1.5 + 0.2 * i, 0, 0.5] } })), ...[0, 1, 2].map((i) => ({ kind: '마', at: { p: [-1.5 + 0.2 * i, 0, -0.5] } })), { kind: '디딤나무', at: { p: [1, 0, 0] } }], { ground: { ...ground(), rain: '개울물' }, start: 12 * 3600, force: { 1: [[{ act: { do: 'rest' }, for: 120 }, { act: { do: 'go', path: [[0.4, 0, 0]] } }, { act: { do: 'join', how: 'grip', what: { p: [1, 0.1, 0], like: '디딤나무' }, n: 1 } }, { act: { do: 'rest' }, for: +HOLD }, { act: { do: 'part', how: 'drop', what: { hand: 0 } } }, { act: { do: 'go', path: [[-3, 0, 2]] } }, { act: { do: 'rest' }, for: 1e6 }]] }, more: { kinds: Object.fromEntries(['마', '돌', '개울물', '나뭇가지', '디딤나무', '재', '옷', '흙'].map((k) => [k, K.kinds[k]])), truth: B.kinds, known: { lived }, top: { sky: steady({ air: { day: 22, night: 16 } }) } } }),
  me = w.k(1),
  M = w.bench.minds.get(me);
w.own.fire.do.light({ k: w.T.all().find((q) => q.kind === '디딤나무').k, t: w.own.time.read.now() });
let last;
for (let t = 1; t <= +SECS; t++) {
  w.run(1);
  const q = looked.get(M.save());
  if (!q || q === last) continue;
  last = q;
  const c = (k) => q.L.find((x) => x.key === k),
    K1 = q.know.filter(([, g]) => g === 'hurt').map(([k, , v]) => [k, c(k).x * 3600, c(k).b?.hurt ?? 0, v, (v - (c(k).b?.hurt ?? 0)) * c(k).x]).sort((a, b) => Math.abs(b[4]) - Math.abs(a[4]));
  console.log(`${t}초 돌아봄 · 다침 ${r(q.was.hurt)} → ${r(q.now.hurt)} · 내다본 것 ${r(q.was.hurt + q.L.reduce((s, x) => s + (x.b?.hurt ?? 0) * x.x, 0))}`);
  for (const [k, x, b, v, got] of K1.slice(0, 7)) console.log(`     ${k} · ${r(x, 1)}초 · 앞 한 시간에 ${r(b, 1)} → ${r(v, 1)} · 진 몫 ${r(got)}`);
}
const m = M.save();
console.log('남은 앎', JSON.stringify(Object.entries(m.know).filter(([, e]) => Math.abs(e.hurt ?? 0) >= 1).map(([k, e]) => [k, r(e.hurt, 1)])), '했던 것', w.did(1).slice(0, 8).map((d) => (d.how ?? d.do) + (d.no ? '!' : '')).join());
