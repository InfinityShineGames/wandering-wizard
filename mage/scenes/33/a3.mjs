import { go, sum, fine } from './s.js';
import { ground } from '../../engine/test/kit4.js';
const t0 = Date.now();
const show = (n, o, f) => { try { const w = go(o); console.log(n, '::', sum(w), f ? f(w) : '', ((Date.now() - t0) / 1000).toFixed(1)); return w; } catch (e) { console.log(n, 'ERR', e.stack.split('\n').slice(0, 3).join(' ')); } };
const says = (w) => '말[' + w.said.filter((s) => s.c.s === 'sunk').map((s) => s.t - w.land.truth.start + ':' + s.by + ':' + JSON.stringify(s.c.w)).slice(0, 8).join(' ') + ']';
const wide = (d) => { const I = (x, z) => x > -5 && x < 7 && Math.abs(z) < 6.5; return ground((x, z) => (I(x, z) ? -d : 0), (x, z) => (I(x, z) ? Math.max(0, d - 15) : 0)); };
for (const T of [10, 40, 70, 80, 90, 95]) show('넓은못 11m 지침' + T, { gnd: wide(250), x0: 5, mate: { at: [-6, 0, 0], body: { tired: T } }, sec: 600 }, says);
for (const kg of [60, 65, 68, 70, 75, 80]) show('무게 ' + kg, { v: { kg }, sec: 600 });
show('무게 80 둘이', { v: { kg: 80 }, sec: 600, more: [{ home: 0, at: [-1.5, 0, 2], dir: [1, 0], nature: { 인정: 0.9 }, body: fine }] });
show('무게 60 옷 젖음 없음 거리11 힘9', { gnd: wide(250), x0: 5, mate: { at: [-6, 0, 0], strong: 9 }, v: { kg: 60 }, sec: 600 });
// 스스로 헤엄쳐 나오는 이가 지친 만큼 외치나. 곁에 사람
for (const T of [20, 35, 40, 50, 60, 70, 80, 84]) show('스스로 나옴 지침' + T, { tired: T, hold: 0, sec: 200, gnd: wide(250), x0: 1, mate: { at: [-6, 0, 0] } }, says);
// 겁 · 인정
for (const [a, b, c] of [[1, 0, 10], [1, 0.5, 60], [0.5, 0, 10], [0, 0, 10], [1, 0.9, 50], [0.4, 0.3, 10]]) show(`낯선 겁${a} 인정${b} 지침${c}`, { v: { home: null, mate: undefined, from: '먼 데' }, mate: { mate: undefined, nature: { 겁: a, 인정: b }, body: { tired: c } } }, says);
for (const L of [-80, -40]) show('미운 이 ' + L, { v: { home: 1, mate: undefined }, mate: { mate: undefined, likes: { 0: L }, nature: { 인정: 0.5 } }, homes: [[-6, -6], [-6, 6]] }, says);
