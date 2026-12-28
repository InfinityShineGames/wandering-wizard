import { eve, tale } from './p.mjs';
const c = tale(eve(() => {}, { cold: 0, H: 5 })); console.log('처음부터 안 추운 사람:', JSON.stringify(c.n), JSON.stringify(c.g));
const w = eve(() => {}, { H: 0.01 }); let k = 0, last = '';
for (let i = 0; i < 7200 && k < 40; i++) { w.run(1); const m = w.mind(1), n = w.did(1).filter((d) => d.how).length; if (n !== k) { k = n; const d = w.did(1).filter((q) => q.how).at(-1); console.log(m.t - 72000, d.how, '믿는 재', m.more.filter((q) => q.like === '재').map((q) => q.p.map((v) => v.toFixed(1)) + ' ' + q.n.toFixed(1)).join(' / '), '| 나뭇가지0 본 모습', JSON.stringify(Object.values(m.look)[0]), '없어짐', JSON.stringify(m.gone).slice(0, 80), '|', m.doing?.what, JSON.stringify(m.doing?.key)); } }
