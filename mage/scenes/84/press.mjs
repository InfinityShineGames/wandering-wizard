// 검토 84 · 누른다. 달걀 넷 위에 같은 무게: 돌판 · 흙무더기를 얹은 돌판 · 사람이 얹힌 돌판 · 흙무더기를 바로. node scenes/84/press.mjs
import { live, all, man, body, box } from '../laws/경우/lib.mjs';
const E = [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]].map(([x, z]) => ({ kind: '달걀', at: { p: [x, 0, z] } }));
const ok = (w) => all(w, '달걀').filter((o) => !Object.keys(o.marks ?? {}).some((m) => m !== 'worn')).length;
const go = (who, kg) => {
  const top = 0.052, K = { 판: box('나무', [0.2, 0.005, 0.2]), 짐: ((b) => (b[0].parts[0].fill = kg / (0.027 * 2600), b))(structuredClone(box('돌', [0.15, 0.15, 0.15]))) };
  const w = live([...E, ...(who === '흙 바로' ? [] : [{ kind: '판', at: { p: [0, top + 0.6, 0] } }])], { kinds: K, people: /사람/.test(who) ? [man(1, [0, top + 0.62, 0], { body, kg })] : [], plans: { 1: [[{ act: { do: 'rest' }, for: 9999 }]] } });
  return w;
};
const w0 = live([...E], { kinds: {} }); console.log('달걀 높이', w0.T.form(all(w0, '달걀')[0].k).hi, '재질', JSON.stringify(all(w0, '달걀')[0].kind));
const H = w0.T.form(all(w0, '달걀')[0].k).hi[1];
const run = (who, kg) => {
  const K = { 판: box('나무', [0.2, 0.005, 0.2]), 짐: ((b) => { const q = (b[0]?.parts ?? b.parts ?? b.known?.parts)[0]; q.fill = kg / (0.027 * 2600); return b; })(structuredClone(box('돌', [0.15, 0.15, 0.15]))) }, y = H + 0.0101;
  const w = live([...E, { kind: '판', at: { p: [0, H + 1e-4, 0] } }, ...(who === '돌' ? [{ kind: '짐', at: { p: [0, y, 0] } }] : who === '흙' ? [{ kind: '흙', n: kg, at: { p: [0, y, 0] } }] : [])], { kinds: K, people: who === '사람' ? [man(1, [0, y, 0], { body, kg })] : [], plans: { 1: [[{ act: { do: 'rest' }, for: 9999 }]] } });
  w.run(1); const o = w.T.all().find((q) => (who === '사람' ? w.own?.bodies?.read.of(q.k) ?? w.bench.own.bodies.read.of(q.k) : q.kind === (who === '돌' ? '짐' : '흙')) && q.at.p);
  if (o) w.bench.sub.submit([['things.move', o.k, o.n, o.at, { ...o.at, p: [0.004, o.at.p[1], 0] }]]); w.run(20); return ok(w) + '/4';
};
for (const who of ['없음', '돌', '흙', '사람']) console.log(who, [2, 20, 63, 300].map((k) => { try { return k + 'kg 성한 알 ' + run(who, k); } catch (e) { return k + 'kg 멎음 ' + e.message.slice(0, 80); } }).join(' | '));
