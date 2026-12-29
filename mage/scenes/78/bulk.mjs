// 검토 78 · 초점 3-3: 물을 밀어내는 부피는 성분의 빽빽함에서. node scenes/78/bulk.mjs
import { scene } from '../../engine/test/kit4.js';
const T0 = Date.now(), r = (v, n = 3) => Math.round(v * 10 ** n) / 10 ** n, block = (mat, h, x = {}) => ({ mat, parts: [{ block: [0, h[1], 0], h }], ...x });
// 통에 물 5kg. 거기에 무엇을 n 개 담고 물낯(cm)과 밀어낸 부피, 뜨나를 본다. 손셈: 성분마다 무게/빽빽함
const run = (name, kind, of, { n = 1, kg, s = 0.04, mat = '날것', truth = {}, k = 1 } = {}) => {
  const kinds = { 덩이: block(mat, [s, s, s], kg ? { kg } : {}), 통: undefined }; delete kinds.통;
  let w; try { w = scene([{ kind: '양동이', at: { p: [0, 0, 0] } }, { kind: '물', n: 5 * k, at: { in: 0 } }, ...(n ? [{ kind: '덩이', n, at: { in: 0 } }] : [])], { sky: { air: { day: 15, night: 15 }, wind: 0 }, more: { kinds, truth: of ? { 덩이: { of, guard: 1, leak: 0, ...truth } } : {} } }); } catch (e) { return console.log(name.padEnd(30), '못 세움', e.message.slice(0, 140)); }
  w.run(30);
  const F = w.bench.from, o = w.find('덩이'), b = w.find('양동이'), S = F.sunk ?? {}, q = S.inside?.(b.k), kgs = o ? w.T.kg(o.k) : 0, v = o ? S.bulk?.(o.k) : 0, D = { 물: 1000, 전분: 1590, 기름: 920, 섬유: 1300, 광물: 2650, 단백질: 1320, 셀룰로스: 1550, 나무질: 1500 }, mix = of ? (() => { const all = Object.values(of).reduce((s, v) => s + v, 0); return kgs * Object.entries(of).reduce((s, [k, v]) => s + v / all / D[k], 0); })() : null;
  console.log(name.padEnd(30), '무게', r(kgs), '밀어낸 부피 L', r((v ?? 0) * 1000), '손셈', mix === null ? '-' : r(mix * 1000), '빽빽함', v ? r(kgs / v, 0) : '-', v ? (kgs / v < 1000 ? '뜬다' : '가라앉는다') : '', '물낯cm', q ? r(q.deep * 100, 2) : '-', o ? '덩이 높이' + r(w.T.at(o.k, 30).p[1], 3) : '');
};
const probe = scene([], { sky: '맑음' }); console.log('from 칸', Object.keys(probe.bench.from).join(' ').slice(0, 700));
run('없음', '', null, { n: 0 });
for (const w of [0, 0.3, 0.7, 0.95, 1]) run(`물 ${w} 전분 ${r(1 - w, 2)}`, '덩이', { 물: w, 전분: 1 - w });
for (const f of [0, 0.5, 0.9, 1]) run(`기름 ${f} 전분 ${r(1 - f, 2)}`, '덩이', { 기름: f, 전분: 1 - f });
run('광물 1', '덩이', { 광물: 1 });
for (const n of [1, 3, 10]) run(`물 0.7 전분 0.3, ${n}개`, '덩이', { 물: 0.7, 전분: 0.3 }, { n });
for (const s of [0.0186, 0.04, 0.086]) run(`같은 속, 한 변 ${s * 2}m`, '덩이', { 물: 0.7, 전분: 0.3 }, { s });
for (const mat of ['나무', '돌', '쇠']) run(`${mat} (성분 안 적음)`, '덩이', null, { mat });
console.log('돈 때', Math.round((Date.now() - T0) / 1000) + '초');
