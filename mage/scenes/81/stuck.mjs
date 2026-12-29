// 헛도는 저장에서: 한 일의 끝과 안 된 까닭, 얼마나 이어지나. 저장은 nights.mjs 가 만든 것(마 · 나 · 13.7시). node scenes/81/stuck.mjs <저장> <먹을 것> [초]
import fs from 'node:fs';
import { yard } from '../tmp/kit.mjs';
const [F, FOOD, SEC = 100] = process.argv.slice(2), was = JSON.parse(fs.readFileSync(F));
const w = yard({ n: 12, food: [FOOD, FOOD], h: 6, H: 0, who: { nature: { 성미: 0.3 }, clad: [{ kind: '옷' }] }, saved: was.w }), T = w.own.things.read, k = w.k(1), P = () => T.at(k, w.own.time.read.now()).p.map((v) => v.toFixed(2)).join(); const a = P(); const n0 = w.did(1).length; let moved = null, picks = 0, last = '';
for (let i = 0; i < +SEC; i++) { w.run(1); const q = JSON.stringify(w.mind(1).doing?.key ?? ''); if (q !== last) picks++; last = q; if (moved === null && P() !== a) moved = i + 1; }
const D = w.did(1).slice(n0), c = {}; for (const d of D) { const x = d.do + (d.act.pose ?? '') + (d.no ? ' 안됨' : '') + (d.cut ? ' 끊김' : ''); c[x] = (c[x] ?? 0) + 1; }
console.log(a, '움직인 초', moved, '고른 것 바뀐 번', picks, JSON.stringify(c), JSON.stringify(D.at(-1) ?? null).slice(0, 260)); process.exit();
