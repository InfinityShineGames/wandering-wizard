import { man } from '../../engine/test/kit.js';
import { home } from '../../engine/test/home.js';
import { load } from '../../engine/0-land/load.js';
const { known: K, truth: B } = load('brook');
const watch = (w, k, min) => { const L = []; for (let i = 0; i < min * 12; i++) { w.run(5); const d = w.mind(k).doing; const s = d ? d.what : '-'; if (L.at(-1) !== s) L.push(s); } return L; };
const acts = (w) => w.did(1).map((d) => (d.act.how ?? d.act.do) + (d.act.what?.like ? '(' + d.act.what.like + ')' : '') + (d.no ? '✗' : '')).join(' ').slice(0, 260);
const { pit, use, ...bare } = K.kinds.화로, p = pit.p;
for (const [cold, start] of [[5, 36000], [70, 7200]]) for (const label of [1, 0]) {
  const w = home([man(1, [-1.8, 0, 0.4], { dir: [1, 0], nature: { 부지런: 0.5, 겁: 0.2, 성미: 0.5 }, body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0, cold } })], [{ kind: label ? '화로' : '돌담', at: { p: [0, 0, 0] } }, { kind: '가지', at: { p, q: [0, Math.SQRT1_2, 0, Math.SQRT1_2] } }, { kind: '양동이', at: { p: [-2.4, 0, -1.4] } }, { kind: '물', n: 6, at: { in: 2 } }], { start, more: { kinds: { 돌담: bare }, truth: { 돌담: { ...B.kinds.화로, hearth: undefined } } } });
  w.own.fire.do.light({ k: w.T.all().find((o) => o.kind === '가지').k, t: w.own.time.read.now() });
  const L = watch(w, 1, 10), m = w.mind(1);
  console.log('6. 똑같은 돌, 똑같은 불. 추위', cold, '화덕 표시', label, '→', L.join(' > '), '|', acts(w), '| 타는 것', w.own.fire.read.all().length, '| 양동이의 물', w.T.all().filter((o) => o.kind === '물').map((o) => Math.round(o.n * 10) / 10).join(), 'on', JSON.stringify(m.on), 'look', JSON.stringify(m.look).slice(0, 200));
}
