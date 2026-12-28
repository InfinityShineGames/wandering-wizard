// 검토 67: 밤의 슬롯에서 이은 세계가 줄곧 산 세계와 같은가. node scenes/67/resume.mjs <하루.json.save>
// 짐작(돌리기 앞): 글자까지 같다
import fs from 'node:fs';
import zlib from 'node:zlib';
import { yard } from '../tmp/kit.mjs';
const old = JSON.parse(zlib.gunzipSync(fs.readFileSync(process.argv[2]))).world;
const open = (saved) => yard({ n: 12, food: ['마', '마'], H: 0, h: 6, saved: structuredClone(saved), x: 5, pick: ['디딤나무'], who: { nature: { 성미: 0.3 }, clad: [{ kind: '옷' }] }, more: [{ kind: '디딤나무', at: { p: [-0.8, 0, 2] } }, ...[0, 1, 2, 3, 4, 5].map((i) => ({ kind: '나뭇가지', at: { p: [-1.2 + i * 0.25, 0, -2] } }))], init: () => {} });
const diff = (a, b, p = '', L = []) => { if (L.length > 8) return L; if (a && b && typeof a === 'object' && typeof b === 'object') { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diff(a[k], b[k], p + '.' + k, L); } else if (a !== b && !(a !== a && b !== b)) L.push(`${p}: ${JSON.stringify(a)?.slice(0, 60)} / ${JSON.stringify(b)?.slice(0, 60)}`); return L; };
const J = (w) => JSON.parse(JSON.stringify(w.save()));
const a = open(old), s = 1500; a.run(s); const A = J(a);
for (const cut of [1, 733]) { const b = open(old); b.run(cut); const c = open(J(b)); c.run(s - cut); const D = diff(A, J(c)); console.log(cut + '초에 끊어 이음:', D.length ? '다르다 ' + D.join(' | ') : '글자까지 같다'); }
