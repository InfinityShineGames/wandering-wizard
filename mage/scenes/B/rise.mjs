// 누운 몸 위의 판자. 몸(키 · 무게)과 판자(두께)와 붙든 것(없음 · 못 · 짐 · 낮은 천장)을 바꿔 가며 일어난다. 들려 떨어지나, 부러지나, 못이 빠지나, 못 일어나나
import { world, man, rest, pose } from '../../engine/test/kit.js';
import { more } from '../../engine/test/tools.js';
import { bodyShape } from '../../engine/0-kernel/body.js';
const BOX = (mat, h) => ({ mat, parts: [{ block: [0, h[1], 0], h }] }), M = (th, top) => ({ ...more, kinds: { ...more.kinds, 판자: BOX('나무', [1, th / 2, 0.15]), 말뚝: { mat: '나무', parts: [{ rod: [[0, -0.8, 0], [0, 1, 0]], r: 0.06 }] }, 돌짐: BOX('돌', [0.2, 0.15, 0.2]), 천장: { mat: '돌', parts: [{ block: [0, top + 0.27, 0], h: [1.2, 0.06, 0.6] }, ...[-1.1, 1.1].map((x) => ({ block: [x, (top + 0.21) / 2, 0], h: [0.1, (top + 0.21) / 2, 0.6] }))] } } });
export const run = ({ tall = 1.7, kg = 63, th = 0.02, how = '', firm = 1, strong = 12 * (tall / 1.7) * (tall / 1.7), say = 0 } = {}) => {
  const /* 누운 몸 바로 위 */ top = 2 * bodyShape('lie', tall, kg, 1000)[0].r + 0.001, first = [{ kind: '판자', at: { p: [0, top, 0] } }];
  if (how === '못') first.push({ kind: '말뚝', at: { p: [-0.9, 0, 0] } }, { kind: '말뚝', at: { p: [0.9, 0, 0] } });
  if (how === '짐') first.push({ kind: '돌짐', at: { p: [-0.7, top + th, 0] } }, { kind: '돌짐', at: { p: [0.7, top + th, 0] } });
  if (how === '천장') first.push({ kind: '천장', at: { p: [0, 0, 0] } });
  const w = world([man(1, [0, 0, 0], { tall, kg, strong, dir: [0, 1], at: { pose: 'lie' } })], first, { 1: [[rest(2), pose('stand')], [rest(2), pose('stand')], [rest(60)]] }, { more: M(th, top) }), me = w.k(1), of = (k) => w.T.all().filter((o) => o.kind === k);
  if (how === '못') for (const s of [0, 1]) w.bench.sub.submit([['joins.tie', { a: of('판자')[0].k, pa: [s ? 0.9 : -0.9, th / 2, 0], b: of('말뚝')[s].k, pb: [0, top + th / 2, 0], by: { fit: 1 }, firm }]], 0);
  const n0 = of('판자').length, p0 = w.T.at(of('판자')[0].k, 0).p, L = [];
  let n1 = 0;
  for (let i = 0; i < 12; i++) { w.run(1); const t = w.own.time.read.now(); if (i === 1) n1 = of('판자').length; L.push(`${i + 1}초 ${w.T.pose(me)} ` + of('판자').map((o) => w.T.at(o.k, t).p.map((v) => v.toFixed(2)).join(',')).join(' | ')); }
  if (say) console.log(L.join('\n'));
  const t = w.own.time.read.now(), P = of('판자'), far = Math.max(...P.map((o) => Math.abs(w.T.at(o.k, t).p[1] - p0[1]) + Math.abs(w.T.at(o.k, t).p[2] - p0[2])));
  return `${w.T.pose(me) === 'stand' ? '일어섬' : '못 일어섬'} · 판자 ${P.length > n0 ? P.length + '토막' + (n1 > n0 ? `(일어나기 앞에 짐에 ${n1}토막)` : '(일어나며)') : far > 0.05 ? '비킴' : '그대로'} · 이음 ${w.own.joins.read.all().length} · 상처 ${JSON.stringify(Object.fromEntries(Object.entries(w.own.bodies.read.of(me).wounds).map(([k, v]) => [k, Math.round(v)])))}`;
};
if (process.argv[1].endsWith('rise.mjs')) {
  if (process.argv[2]) console.log(run({ ...JSON.parse(process.argv[2]), say: 1 }));
  else for (const [n, b] of [['아이', { tall: 1.1, kg: 18 }], ['어른', {}], ['거인', { tall: 3.4, kg: 504 }]]) for (const [how, th, firm] of [['', 0.02], ['못', 0.02], ['못', 0.05], ['못', 0.02, 0.01], ['짐', 0.02], ['짐', 0.05], ['천장', 0.02], ['천장', 0.05]]) console.log(n, (firm ? '약한 ' : '') + (how || '그냥 얹힘'), th, run({ ...b, how, th, firm }));
}
