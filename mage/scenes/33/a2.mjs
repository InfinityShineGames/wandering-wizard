import { go, sum, fine } from './s.js';
import { ground } from '../../engine/test/kit4.js';
import { rest } from '../../engine/test/kit.js';
const t0 = Date.now();
const show = (n, o, f) => { try { const w = go(o); console.log(n, '::', sum(w), f ? f(w) : '', ((Date.now() - t0) / 1000).toFixed(1)); return w; } catch (e) { console.log(n, 'ERR', e.stack.split('\n').slice(0, 3).join(' ')); } };
const says = (w) => '말[' + w.said.filter((s) => s.c.s === 'sunk').map((s) => s.t - w.land.truth.start + ':' + s.by + ':' + JSON.stringify(s.c.w)).slice(0, 14).join(' ') + ']';
// 넓은 못: x -2.. 전체가 물 (13m)
const wide = (d) => { const I = (x, z) => x > -5 && x < 8 && Math.abs(z) < 8; return ground((x, z) => (I(x, z) ? -d : 0), (x, z) => (I(x, z) ? Math.max(0, d - 15) : 0)); };
for (const T of [10, 40, 70, 80, 90, 95]) show('넓은못 11m 건질이 지침' + T, { gnd: wide(250), x0: 6, mate: { at: [-6, 0, 0], body: { tired: T } }, sec: 600 }, says);
for (const [n, m] of [['아이 8살이 건짐', { age: 8, tall: 1.25, kg: 25, strong: 4, mate: undefined }], ['아이 12살', { age: 12, tall: 1.45, kg: 38, strong: 7, mate: undefined }], ['70살', { age: 70, strong: 7 }]]) for (const g of [0, 1]) show(n + (g ? ' 넓은못' : ''), { ...(g ? { gnd: wide(250), x0: 6 } : {}), mate: { ...m, at: g ? [-6, 0, 0] : [-1.5, 0, 0] }, v: { mate: undefined }, sec: 900 }, says);
show('무거운 이 110kg', { v: { kg: 110, tall: 1.9 }, sec: 900 }, says);
show('짐 진 이 힘5', { mate: { strong: 5 }, sec: 900 }, says);
// 물에서 노는 이: 떠서 쉰다
for (const h of [300, 600, 900]) show('떠서 노는 이 지침5 ' + h, { tired: 5, hold: h, sec: h + 200 }, says);
show('낯선이가 봄 떠서 노는 이 900', { tired: 5, hold: 900, sec: 1100, mate: { mate: undefined, home: null, from: '먼 데', nature: { 인정: 0.5 } } }, says);
// 얕은 물에 누운/앉은 이
for (const [d, pose] of [[40, 'lie'], [60, 'sit'], [90, 'sit'], [100, 'sit'], [140, 'stand']]) show('얕은물 ' + d + ' ' + pose, { d, tired: 10, v: { at: { p: [3, -d / 100, 0], dir: [0, 1], pose } }, hold: 300, sec: 600 }, says);
// 이미 숨진 이
{ const w = go({ sec: 0, tired: 100 }); const t = w.own.time.read.now(); try { w.own.bodies.do.die(w.k(0), t, '몸이 씀'); w.run(900); console.log('숨진 이', sum(w), says(w)); } catch (e) { console.log('숨진이 ERR', e.message); } }
// 스스로 나올 수 있는 이
show('스스로 나올 이 허우적 90', { tired: 90, hold: 8, sec: 300 }, says);
show('스스로 나올 이 허우적 86, hold 20', { tired: 86, hold: 20, sec: 300 }, says);
show('밤 스스로 외침', { tired: 90, hold: 0, start: 3600, sec: 200, gnd: wide(250), x0: 7, mate: { at: [-6, 0, 0] } }, says);
