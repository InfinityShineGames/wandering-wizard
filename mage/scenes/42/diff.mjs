// 짝 두 줄기에서 처음 갈리는 몸짓을 보인다
import { eve, day, tale, gulp } from './p.mjs';
const d = (n, a, b) => { const A = JSON.parse(tale(a).id), B = JSON.parse(tale(b).id); let i = 0; while (i < A.length && JSON.stringify(A[i]) === JSON.stringify(B[i])) i++; console.log(n, '몸짓', A.length, B.length, '갈린 데', i, '\n   앞', JSON.stringify(A.slice(i, i + 3)).slice(0, 260), '\n   뒤', JSON.stringify(B.slice(i, i + 3)).slice(0, 260)); };
const hurt = (l) => { l.body.forEach((r) => { if (r.b !== undefined && !r.do) r.l = r.l.filter((x) => x.what === 'hurt'); }); l.body = l.body.filter((r) => r.l.length); };
d('28 불은 다치게만', eve(() => {}, {}), eve(hurt, {}));
d('0 안 추운', eve(() => {}, { c: 45 }), eve(() => {}, { c: 0 }));
d('0 안 추운(cold)', eve(() => {}, { cold: 45 }), eve(() => {}, { cold: 0 }));
