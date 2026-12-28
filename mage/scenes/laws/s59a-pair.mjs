// 짝: 떨어뜨리기와 누르기가 정말 힘을 주는 장면인가. 깨질 만한 것을 같은 자리에 둔다
import { yard, live, show, safe, r } from './lib59a.mjs';
const box = (h) => [{ block: [0, h, 0], h: [h, h, h], fill: 1 }];
const all = (w) => w.T.all().map((o) => [o.kind, r(o.n), o.marks ?? '', !!o.shape, r(w.T.at(o.k, w.own.time.read.now()).p[1])]);
for (const kind of ['달걀', '밀', '흙']) safe(kind, () => { const w = live(yard('sky', { first: [{ kind, n: 1, at: { p: [0, 0, 0] }, ...(kind === '흙' ? { shape: box(0.05), s: { knit: 1 } } : {}) }, { kind: '돌', at: { p: [0, 6, 0] } }] }), { plans: {} }); w.run(8); show('6m 에서 돌이 위로:', kind, all(w)); });
for (const kind of ['달걀', '대야', '그릇', '흙']) safe(kind, () => { const w = live(yard('sky', { first: [{ kind, n: 1, at: { p: [0, 8, 0] }, ...(kind === '흙' ? { shape: box(0.05), s: { knit: 1 } } : {}) }] }), { plans: {} }); w.run(5); show('8m 에서 떨어짐:', kind, all(w)); });
for (const [kind, top] of [['달걀', 0.05], ['그릇', 0.08], ['빵', 0.08], ['흙', 0.2]]) safe(kind, () => { const w = live(yard('sky', { first: [{ kind, n: 1, at: { p: [0, 0, 0] }, ...(kind === '흙' ? { shape: box(0.1), s: { knit: 0 } } : {}) }, { kind: '돌기둥', at: { p: [0, top, 0] } }] }), { plans: {} }); w.run(5); show('돌기둥이 누름:', kind, all(w)); });
