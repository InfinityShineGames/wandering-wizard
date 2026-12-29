// 검토 84 · 젖은 가루에 무엇이 닿아야 묻나. node scenes/84/touch.mjs
import { yard, one, live } from '../../engine/test/yard.js';
const on = (w, k) => w.T.all().filter((o) => o.at.smear === k).map((o) => o.kind + ' ' + (1000 * w.T.kg(o.k)).toFixed(2) + 'g').join(' ') || '0';
const WET = (kind) => ({ ...(kind === '밀' ? { fine: 126700 } : {}) });
const go = (kind, w0, mat, man) => {
  const w = live(yard('sky', { kinds: { 판: [{ mat: '돌', parts: [{ block: [0, 0.02, 0], h: [1, 0.02, 1] }] }, {}], 덩이: [{ mat, parts: [{ block: [0, 0.1, 0], h: [0.1, 0.1, 0.1] }] }, {}] }, people: man ? [one(1, [0, 0.04, 0])] : [], first: [{ kind: '판', at: { p: [0, 0, 0] } }, { kind, n: 3, at: { p: [0, 0.04, 0] }, s: { ...WET(kind), wet: w0 } }, ...(man ? [] : [{ kind: '덩이', at: { p: [0, 0.06, 0] } }])] }), { plans: { 1: [[{ act: { do: 'rest' }, for: 9999 }]] } });
  const kg = w.kg(); w.run(130);
  const o = w.all(kind)[0], h = man ? w.k(1) : w.all('덩이')[0].k;
  return `${on(w, h)} (찬 ${o ? w.T.soaked(o.k).toFixed(2) : '-'}${o && w.T.visc(o.k) !== undefined ? ' 흐름' : ''}, 닿음 ${o ? w.bench.from.bonds.mates(o.k).map((x) => w.T.of(x.k).kind + (x.C ?? 0).toFixed(3)).join('·') : ''}${Math.abs(w.kg() - kg) > 1e-3 ? ' 양 ' + (w.kg() - kg).toFixed(4) : ''})`;
};
for (const kind of ['흙', '밀', '재', '뒷거름']) for (const wet of [0, 0.3, 0.6, 1]) console.log(kind, '젖음', wet, '| 돌', go(kind, wet, '돌'), '| 사람', go(kind, wet, '돌', 1));
for (const mat of ['나무', '천', '쇠', '살', '밀랍']) console.log('뒷거름 위', mat, go('뒷거름', 0.6, mat));
