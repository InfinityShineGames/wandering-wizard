// 저장했다 이으면 같은가, 번호만 바꾸면 같은가. 이번에는 저장한 것을 정말 읽힌다(own 과 마음 둘 다)
import { land, man } from '../../engine/test/kit.js';
import { build } from '../../engine/3-run/build.js';
import { make as mindOf } from '../../engine/2-mind/mind.js';
import { make as firstOf } from '../../engine/3-run/first.js';
import { yard, calmMass, name } from './kit.mjs';
// 54번 마당이 부르는 build 와 같은 땅을 쓰려고, 마당을 지은 뒤 그 own 과 마음에 저장한 것을 읽힌다
const more = [...Array.from({ length: 5 }, (_, i) => ({ kind: '마', at: { p: [1.5, 0, 1 + i * 0.25] } })), { kind: '돌', at: { p: [1.8, 0, 1.6] } }],
  mk = () => calmMass(yard({ h: 11, body: { hunger: 70, cold: 40, tired: 50 }, more }));
const seq = (w, t0) => w.did(1).map((d) => JSON.stringify([d.act, d.n, d.at?.map((v) => +v.toFixed(4))])), full = (w) => JSON.stringify(w.mind(1));
const A = mk(); A.run(5400); const s = JSON.parse(JSON.stringify(A.save())), n = A.did(1).length;
const raw = JSON.stringify(A.save()); console.log('저장에 드는 칸', ['trace', 'odd', 'next', 'ep', 'phase', 'hunt', 'tried'].map((k) => k + ':' + (s.minds[0][1][k] !== undefined ? 'O' : 'X')).join(' '), '마음의 크기', JSON.stringify(s.minds[0][1]).length);
{ const w = A.mind(1), bad = []; const walk = (o, p) => { if (typeof o === 'number' && !Number.isFinite(o)) bad.push(p + '=' + o); else if (o === undefined) bad.push(p + '=undefined'); else if (o && typeof o === 'object') for (const k in o) walk(o[k], p + '.' + k); }; walk(w, 'm'); console.log('글로 못 적는 값', bad.slice(0, 8).join(' ') || '없음'); }
A.run(5400);
const B = mk(); for (const k in B.own) if (s.own[k] !== undefined) B.own[k].load(structuredClone(s.own[k]));
for (const [k, m] of s.minds) B.bench.minds.get(k)?.load(structuredClone(m)) ?? 0;
B.run(5400);
const a = seq(A).slice(n), b = seq(B), i = a.findIndex((v, j) => v !== b[j]);
console.log('이은 뒤 몸짓', a.length, b.length, i < 0 && a.length === b.length ? '모두 같음' : '다른 첫 자리 ' + i + '\n ' + a[i] + '\n ' + b[i], '| 마음까지 같은가', full(A) === full(B));
if (full(A) !== full(B)) { const x = A.mind(1), y = B.mind(1); console.log('다른 칸', Object.keys(x).filter((k) => JSON.stringify(x[k]) !== JSON.stringify(y[k])).map((k) => k + ' ' + JSON.stringify(x[k])?.slice(0, 120) + ' / ' + JSON.stringify(y[k])?.slice(0, 120)).slice(0, 5).join('\n ')); }
console.log('무엇의 수', Object.fromEntries(['trace', 'know', 'seen', 'phase', 'odd', 'tried', 'fails', 'more'].map((k) => [k, Object.keys(A.mind(1)[k]).length])));
