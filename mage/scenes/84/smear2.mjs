// 검토 84 · 묻는다, 짝 넷. node scenes/84/smear2.mjs
import { yard, one, live } from '../../engine/test/yard.js';
const on = (w, k) => w.T.all().filter((o) => o.at.smear === k).map((o) => o.kind + ' ' + (1000 * w.T.kg(o.k)).toFixed(2) + 'g').join(' ') || '0';
const P = (L) => ({ plans: { 1: [[...L, { act: { do: 'rest' }, for: 99999 }]] } }), rest = (n) => ({ act: { do: 'rest' }, for: n });
const kinds = { 판: [{ mat: '돌', parts: [{ block: [0, 0.02, 0], h: [1, 0.02, 1] }] }, {}], 덩이: [{ mat: '돌', parts: [{ block: [0, 0.05, 0], h: [0.05, 0.05, 0.05] }] }, {}] };
console.log('== 돌판 위에 선 사람(흙에 안 닿는다)과 맨땅에 선 사람');
for (const y of [0.04, 0]) { const w = live(yard('sky', { kinds, people: [one(1, [0, y, 0])], first: y ? [{ kind: '판', at: { p: [0, 0, 0] } }] : [] }), P([])); const L = []; for (const s of [1, 5, 130]) { w.run(s); L.push(on(w, w.k(1)) + ' 높이' + w.T.at(w.k(1), w.own.time.read.now()).p[1].toFixed(3)); } console.log(y ? '판' : '땅', L.join(' | ')); }
console.log('== 젖은 땅에 놓인 채인 돌: 내내 비 ↔ 비 온 뒤에 놓음');
for (const late of [0, 1]) { const w = live(yard('sky', { kinds, sky: '비', mm: 20, first: [{ kind: '덩이', at: { p: [0, 0, 0] } }] }), P([])); w.run(3600); const k = w.all('덩이')[0].k, o = w.T.of(k); if (late) w.bench.sub.submit([['things.move', k, 1, o.at, { ...o.at, p: [0.5, 0, 0] }]]); w.run(130); console.log(late ? '한 시간 뒤 50cm 옮김' : '그대로', on(w, k)); }
console.log('== 물 1kg과 흙 0.3kg이 든 대야에 돌을 담근다 ↔ 뒷거름만');
for (const [n, L] of [['흙 1 + 물 0.4', [['흙', 1], ['물', 0.4]]], ['뒷거름 1', [['뒷거름', 1]]], ['밀가루 반죽 되기', [['밀', 1], ['물', 0.6]]]]) { const w = live(yard('sky', { kinds, first: [{ kind: '대야', at: { p: [0, 0, 0] } }, ...L.map(([kind, m]) => ({ kind, n: m, at: { in: 0 }, ...(kind === '밀' ? { s: { fine: 126700 } } : {}) })), { kind: '덩이', at: { in: 0 } }] }), P([])); w.own.things.do.turn(w.all(L[0][0])[0].k, { work: { knead: 4e4 } }); w.run(190); console.log(n, '| 대야에', on(w, w.all('대야')[0].k), '| 담긴 돌에', on(w, w.all('덩이')[0].k), '| 든 것의 닿음', w.bench.from.bonds.mates(w.all(L[0][0])[0].k).length); }
console.log('== 뒷거름을 손에 쥔다 · 뒷거름 묻은 덩이를 쥔다');
{ const w = live(yard('sky', { kinds, people: [one(1, [0, 0, 0], { dir: [0, 1] })], first: [{ kind: '덩이', at: { p: [0, 0, 0.45] } }] }), P([rest(2), { act: { do: 'join', how: 'grip', what: { p: [0, 0, 0.45], like: '덩이' }, n: 1 } }])); const k = w.all('덩이')[0].k; w.own.things.do.gain({ kind: '뒷거름', n: 0.01, s: { wet: 1 } }, { smear: k }, 999); w.run(200); console.log('쥐었나', !!w.T.of(k).at.hand, '덩이에', on(w, k), '손에', on(w, w.k(1))); }
