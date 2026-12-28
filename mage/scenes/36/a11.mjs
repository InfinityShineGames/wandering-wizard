import { man, rest, pose } from '../../engine/test/kit.js';
import { home } from '../../engine/test/home.js';
import { scene } from '../../engine/test/kit4.js';
const body = { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0 };
const me = man(1, [2.6, 0, 0], { dir: [-1, 0], nature: { 부지런: 0.5, 겁: 0.2, 성미: 0.5 }, body });
const w = home([me, man(2, [-0.8, 0, 0], { age: 8, tall: 1.2, kg: 24, strong: 4, body })], [{ kind: '짚단', at: { p: [0, 0, 0] } }, { kind: '양동이', at: { p: [3.2, 0, 1.2] } }, { kind: '물', n: 6, at: { in: 1 } }], { force: { 2: [[pose('lie'), rest(9999)]] } });
w.run(3);
w.own.fire.do.light({ k: w.T.all().find((o) => o.kind === '짚단').k, t: w.own.time.read.now() });
let last = '';
for (let i = 0; i < 900; i++) { w.run(1); const m = w.mind(1), s = JSON.stringify([m.doing?.what, m.self.pose, m.look[0]?.lit, m.blaze, m.on[1], m.fails.map((f) => f.do + (f.what ?? '') + (f.like ?? '')), w.did(1).length, m.self.hands.map((h) => h.like)]); if (s !== last) { console.log(i, s, '값', m.doing?.v?.toFixed?.(1), '아이', w.mind(2).doing?.what, w.T.pose(w.k(2)), w.at(2).map((v) => v.toFixed(1)).join(), '어른', w.at(1).map((v) => v.toFixed(1)).join()); last = s; } }
// 처음부터 공중에 놓인 것
for (const h of [0.1, 1, 6]) { const s = scene([{ kind: '돌', at: { p: [0, h, 0] } }]); s.run(200); console.log('공중의 돌', h, JSON.stringify(s.show('돌'))); }
