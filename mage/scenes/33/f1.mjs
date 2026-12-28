import { go, sum, fine } from './s.js';
import { town, carry, rest, go as walk } from '../../engine/test/kit.js';
import { wild, ground } from '../../engine/test/kit4.js';
const E = (n, f) => { try { console.log(n, '::', f()); } catch (e) { console.log(n, 'ERR', e.message.slice(0, 160), (e.stack.split('\n')[1] ?? '').trim().slice(-60)); } };
const box = (a, b, d, zz = 6.5) => { const I = (x, z) => x > a && x < b && Math.abs(z) < zz; return ground((x, z) => (I(x, z) ? -d : 0), (x, z) => (I(x, z) ? Math.max(0, d - 15) : 0)); };
// 1 밤, 스스로 외침, 못 업는 무게. 대본 없음
for (const kg of [60, 75]) for (const start of [3600, 36000]) E(`밤낮 ${start} ${kg}kg 대본 없음`, () => sum(go({ start, gnd: box(-5, 7, 250), x0: 1, hold: 0, tired: 90, sec: 900, v: { kg, mate: undefined }, mate: { mate: undefined, at: [-7.3, 0, 7.3], dir: [-1, 0, 0] } })));
// 2 흐르는 물
const RIVER = { rain: '물', waters: [{ kind: '물', top: -20, flows: [0, 0, 1], runs: Array.from({ length: 32 }, (_, j) => [j * 32 + 18, 8]) }] };
const more = wild('맑음', { ground: { stream: { q: 3, slope: 0.0004, rough: 0.04, plain: 0.07, m2: 1e6, keep: 5, lag: 0.02, bears: { deep: 1.15, fast: 0.8, both: 0.8 } } } });
for (const z of [-6, -3, 0, 3]) E('흐르는 물 z' + z, () => { const w = town([{ home: 0, at: { p: [3, -0.5, z], dir: [0, 1] }, body: { ...fine, tired: 92 } }, { home: 0, at: [-1.5, 0, 0], dir: [1, 0], body: fine, nature: { 인정: 0.9 } }], [], { homes: [[-6, -6]], ground: ground((x) => (x > 1 && x < 5 ? -150 : 0), (x) => (x > 1 && x < 5 ? 130 : 0), RIVER), more, force: { 0: [[rest(300)]] } }); w.run(200); return sum(w) + ' 남은몸 ' + w.own.bodies.read.all().length; });
// 3 저장 · 번호
const key = (w) => JSON.stringify([w.at(0), w.at(1), w.said.map((s) => [s.t, s.by, s.to, s.c])]);
for (const o of [{ tired: 97 }, { tired: 97, v: { kg: 75 } }, { tired: 90, hold: 0, gnd: box(-5, 7, 250), x0: 1, mate: { at: [-6, 0, 0] } }]) E('번호 다시 매김 같나', () => { const a = go({ ...o, sec: 400 }), b = go({ ...o, sec: 400, salt: 5 }), c = go({ ...o, sec: 0, saved: (() => { const q = go({ ...o, sec: 90 }); return q.save(); })(), hold: 0 }); c.run(310); return ['salt', key(a) === key(b), '저장', JSON.stringify([a.at(0), a.at(1)]) === JSON.stringify([c.at(0), c.at(1)])].join(' '); });
// 4 완만한 물가에서 내려서기. 물이 어느 쪽이냐만 바꾼다
for (const s of [1, -1]) for (const x of [0.6, 0.9, 1.2]) E(`완만한 물가 ${s > 0 ? '+x' : '-x'} ${x}`, () => { const g = ground((a) => (a * s > 0.5 ? -Math.min(250, (a * s - 0.5) * 80) : 0), (a) => (a * s > 0.5 ? Math.max(0, Math.min(250, (a * s - 0.5) * 80) - 20) : 0));
  const w = town([{ home: 0, at: [-1 * s, 0, 0], likes: { 1: 60 } }, { home: 0, at: { p: [-1.6 * s, 0, 0], pose: 'lie' }, likes: { 0: 60 } }], [], { homes: [[-5 * s, -4]], ground: g, more: wild('맑음'), force: { 0: [[rest(3), carry({ p: [-1.6 * s, 0, 0], face: 1 }), walk([x * s, 0, 0]), rest(300)]], 1: [[rest(18)]] } });
  let off = null; for (let t = 0; t < 40; t++) { w.run(1); if (off === null && w.log[1].some((v) => v.self?.borne) && w.T.of(w.k(1)).at.back === undefined) off = [t, w.at(0).map((q) => +q.toFixed(2)).join(','), w.at(1).map((q) => +q.toFixed(2)).join(','), +((w.own.ground.read.level(w.at(1)[0], w.at(1)[2]) ?? w.at(1)[1]) - w.at(1)[1]).toFixed(2)]; }
  return JSON.stringify(off); });
// 5 약속한 침대 하나를 둘에게
const BED = (p, home) => ({ kind: '침대', home, at: { p } });
for (const z of [-1, 0, 2]) E('빈 침대 하나 손님 둘 곁에 z' + z, () => { const G = (n, p) => ({ name: n, from: '먼 데', at: { p, dir: [-1, 0, 0] }, nature: { 말수: 0, 겁: 0.2 }, body: { tired: 50, sleepy: 60 } });
  const w = town([{ name: '한이', home: 0, age: 40, at: { p: [-1, 0, -1], dir: [1, 0, 0] }, nature: { 말수: 0, 인정: 0.7, 겁: 0.6 } }, G('두리', [1, 0, -2]), G('세찬', [1, 0, z])], [BED([-5, 0, -5], 0), BED([-3.9, 0, -5], 0)], { homes: [[-4, -4], [5, 5]], start: 68400 }); w.run(1800);
  return [1, 2].map((k) => w.mind(k).bed + ':' + w.T.pose(w.k(k)) + (w.T.of(w.k(k)).at.on !== undefined ? '침대' : '바닥')).join(' ') + ' | ' + w.said.filter((s) => (s.c.want ?? s.c.will)?.do === 'pose').map((s) => s.t - 68400 + ' ' + s.by + '→' + s.to + (s.c.not ? '싫다' : s.c.will ? '그러마' : s.c.want.p ? '자고가' : '재워줘')).join(' / '); });
