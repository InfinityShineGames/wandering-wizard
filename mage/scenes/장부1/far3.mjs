// 42-2-7: 64m 땅. 마 열 개가 25m 밖 담 뒤에 있다(안 보인다). 물과 잠자리는 곁에
import { home } from '../../engine/test/home.js';
import { man } from '../../engine/test/kit.js';
import { RAW, K, B } from '../../scenes/48/kit.mjs';
import { cnt, G } from './mlib.mjs';
const T = Date.now(), half = 32, N = half * 4, mid = (c) => [((c % N) + 0.5) * 0.5 - half, (Math.floor(c / N) + 0.5) * 0.5 - half], IN = (x, z) => x > 3 && x < 5 && Math.abs(z) < 2.5, A = Array.from({ length: N * N }, (_, c) => IN(...mid(c)));
const g = { N, C: 0.5, y: A.map((q) => (q ? -60 : 0)), water: A.map((q) => (q ? 55 : 0)), wet: A.map((q) => (q ? '개울물' : null)), soil: A.map((q) => (q ? '뻘' : '흙')), rain: '개울물', path: { N: half * 10, C: 0.2, way: Array(half * half * 100).fill(10), wall: Array(half * half * 100).fill(0) } };
const pick = (L) => Object.fromEntries(L.map((k) => [k, K.kinds[k]]));
for (const hunger of (process.argv[2] ?? '62,90').split(',').map(Number)) {
  const w = home([man(1, [0, 0, 0], { at: { bed: 0 }, clad: [{ kind: '옷' }], nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5 }, body: { hunger, thirst: 10, tired: 5, sleepy: 5, gut: 0 } })], [{ kind: '침대', at: { p: [-2, 0, 0] } }, { kind: '긴담', at: { p: [-20, 0, 0] } }], { ground: g, start: 9 * 3600, more: { kinds: { ...pick(['마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙']), 긴담: { mat: '나무', parts: [{ block: [0, 1.5, 0], h: [0.1, 1.5, 6] }] } }, truth: B.kinds, ground: { soils: { 흙: { in: 7, hold: 24, film: 0.6 }, 뻘: { in: 0, hold: 5, film: 0.6 } } }, known: { lived: structuredClone(RAW) } } });
  w.run(5); for (let i = 0; i < 10; i++) { w.own.things.do.gain({ kind: '마', n: 1 }, { p: [-25, 0, -2 + i * 0.4], q: [0, 0, 0, 1] }, 7000 + i); } const o = []; let far = 0, ate = null; for (let i = 0; i < 12; i++) { w.run(900); const m = w.mind(1); far = Math.max(far, Math.hypot(m.self.p[0], m.self.p[2])); o.push(`${Math.round(m.self.g.hunger)}:${m.doing?.what}${m.doing?.hunt ? '(찾음)' : ''}`); if (!ate && w.did(1).some((d) => d.do === 'gulp' && d.act.what.like === '마')) ate = (i + 1) * 15; if (Date.now() - T > 150000) break; }
  console.log('허기', hunger, '| 15분마다', o.join(' '), '| 가장 멀리', far.toFixed(1) + 'm', '마를 먹은 때(분)', ate, cnt(w.did(1)).slice(0, 300), ((Date.now() - T) / 1000) | 0); }
