// 여느 하루와 흩뜨린 하루 둘. 빼면 여기서 무엇이 달라지나
import { day, scat, spots, tale, show, ate, sum, body } from './lib.mjs';
const id = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return h; };
const one = (n, w) => { const t = tale(w); show(n, 'id', id(t.id), '몸짓', w.did(1).length, '마', sum(ate(w, 1, '마')), '구운', sum(ate(w, 1, '구운 마')), '물', sum(ate(w, 1, '개울물')), body(w)); };
one('하루', day());
for (const s of [3, 8]) { const w = scat(spots(s)); w.run(14 * 3600); one('흩' + s, w); }
