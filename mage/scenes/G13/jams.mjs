// 막힌 기억(jams)이 언제 쌓이나. 몸은 대본, 기억은 진짜. 뒤는 진짜 마음: 잠깐 막혔던 길이 트이면 언제 나서나. node scenes/82/jams.mjs [진짜]
import { yard, one, live } from '../../engine/test/yard.js';
const LAND = 'sky', FOOD = '빵';
const wall = (x, z, hx, hz, h = 0.6) => ({ block: [x, h, z], h: [hx, h, hz] }), go = (p) => ({ act: { do: 'go', path: [p], pace: 0.3 } }), REST = { act: { do: 'rest' }, for: 1 };
const J = (w, i) => (w.bench.minds.get(w.k(+i)).save().jams ?? []).map((j) => j.n + '번 ' + j.u.map((v) => v.toFixed(1)).join() + '쪽').join(' ; ') || '없음';
const P = (w, i) => w.T.at(w.k(+i), w.own.time.read.now()).p.map((v) => v.toFixed(2)).join();
const G = (w, i) => { const D = w.did(+i - 1).filter((d) => d.do === 'go'); return `가기 ${D.length} · 못 뗌 ${D.filter((d) => !d.moved).length} · 끊김 ${D.filter((d) => d.cut).length}`; };
const run = (name, o, acts, sec, init) => { try { const w = live(yard('sky', o), { acts }); init?.(w); w.run(sec); for (const i of Object.keys(acts)) console.log(name, i, '|', P(w, i), '|', G(w, i), '| 막힘', J(w, i)); return w; } catch (e) { console.log(name, '!!', e.stack.split('\n').slice(0, 3).join(' ').slice(0, 300)); } };
if (process.argv[2] !== '진짜') {
  // 좁은 문에서 마주 지나감(문 너비 0.6 · 0.9), 세 사람
  for (const half of [0.3, 0.45]) { const L = 1.5, kinds = { 담: [{ mat: '나무', parts: [wall(0, half + L, 0.1, L), wall(0, -half - L, 0.1, L)] }, {}] }; run('좁은 문 ' + 2 * half, { kinds, first: [{ kind: '담', at: { p: [0, 0, 0] } }], people: [one(1, [-1.5, 0, 0]), one(2, [1.5, 0, 0]), one(3, [2.2, 0, 0.1])] }, { 1: Array(60).fill([go([2.5, 0, 0]), REST]), 2: Array(60).fill([go([-2.5, 0, 0]), REST]), 3: Array(60).fill([go([-2.5, 0, 0.4]), REST]) }, 60); }
  // 물가: 물로 들어갔다 나오기, 둔덕 높이 20 · 60cm
  for (const d of [20, 60, 120]) { const water = Array.from({ length: 160 }, (_, i) => [1.25 + 0.5 * (i % 8), -4.75 + 0.5 * Math.floor(i / 8), d]); run('물가 ' + d + 'cm', { water, people: [one(1, [0.9, 0, 0])] }, { 1: [[go([2.5, -d / 100, 0])], [go([0, 0, 0])], ...Array(20).fill([go([0, 0, 0]), REST])] }, 40); }
  // 무른 흙: 땅에 파인 데가 이어진 데
  { const dips = Array.from({ length: 1024 }, (_, i) => [-7.75 + 0.5 * (i % 32), -7.75 + 0.5 * Math.floor(i / 32), ((i % 32) + Math.floor(i / 32)) % 2 ? 8 : 0]); run('울퉁불퉁 8cm', { dips, sky: '비', people: [one(1, [0, 0, 0])] }, { 1: [[go([3, 0, 0])], [go([0, 0, 0])]] }, 40); }
  // 무거워 못 뗀 것을 길 탓으로 돌리나: 업은 몸 63 · 120kg
  for (const kg of [20, 63, 130]) run('업고 ' + kg, { people: [one(1, [0, 0, 0]), one(2, [0, 0, 1], { kg })] }, { 1: Array(60).fill([go([3, 0, 0]), REST]) }, 12, (w) => { const T = w.own.things; T.do.move(w.k(2), 1, T.read.of(w.k(2)).at, { back: w.k(1) }); });
  // 앉은 채 가라 하면
  run('앉은 채', { people: [one(1, [0, 0, 0], { at: { pose: 'sit' } })] }, { 1: Array(60).fill([go([3, 0, 0]), REST]) }, 12);
} else {
  // 세 쪽이 막힌 칸, 나머지 한 쪽은 문. 문을 T초 뒤 치운다. 저쪽에 먹을 것
  for (const off of [20, 60, 120]) for (const seed of [1, 2]) {
    const kinds = { 담: [{ mat: '나무', parts: [wall(-0.45, 0, 0.05, 0.5), wall(0, 0.45, 0.4, 0.05), wall(0, -0.45, 0.4, 0.05)] }, {}], 문: [{ mat: '나무', parts: [wall(0, 0, 0.05, 0.5)] }, {}] };
    const w = live(yard(LAND, { kinds, first: [{ kind: '담', at: { p: [0, 0, 0] } }, { kind: '문', at: { p: [0.45, 0, 0] } }, ...[0, 1, 2, 3].map((i) => ({ kind: FOOD, at: { p: [3, 0, 0.3 * i] } }))], people: [one(1, [0, 0, 0], { body: { hunger: 80 } })] }), { seed });
    let out = null, most = 0; const D = []; for (let s = 1; s <= 600 && out === null; s++) { w.run(1); if (s === off) { const T = w.own.things, k = w.all('문')[0].k; T.do.move(k, 1, T.read.of(k).at, { p: [-6, 0, -6] }); } if (+P(w, 1).split(',')[0] > 0.6) out = s; most = Math.max(most, ...(w.bench.minds.get(w.k(1)).save().jams ?? []).map((j) => j.n)); }
    console.log('문을', off, '초에 치움, 판', seed, '| 나온 초', out, '|', G(w, 1), '| 가장 많이 막힌 수', most);
  }
}
process.exit();
