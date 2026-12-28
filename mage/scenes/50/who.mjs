// 무엇을 왜 하는지 차례로 찍는다
import { yard, line, g, L } from '../45/kit.mjs';
const H = +process.argv[2], body = JSON.parse(process.argv[3]);
const w = yard({ n: 6, H: 0, who: { body } }); let last = '';
for (let s = 0; s < H * 360; s++) { w.run(10); const m = w.mind(1), k = m.key ?? {}, q = [m.doing?.what, JSON.stringify(m.doing?.key), (m.doing?.acts ?? []).map((a) => (a.act.how ?? a.act.do) + (a.act.pose ?? '') + (a.act.what?.like ?? '') + (a.for ?? '')).join('>')].join(' '); if (q !== last) { last = q; const T = m.doing?.key?.try; console.log((s / 6).toFixed(1) + '분', m.self.pose, w.at(1).map((x) => x.toFixed(1)).join(','), q, T !== undefined ? '[' + L[T].like + ']' : '', JSON.stringify(g(w))); } }
