// cpuprofile 을 읽어 저 자신 시간과 그 안까지의 시간이 큰 함수, 그리고 K 를 부른 길을 낸다
import fs from 'node:fs';
const [f, K] = process.argv.slice(2), P = JSON.parse(fs.readFileSync(f)), N = new Map(P.nodes.map((n) => [n.id, n])), up = new Map();
for (const n of P.nodes) for (const c of n.children ?? []) up.set(c, n.id);
const self = {}, tot = {}, via = {}; let all = 0; const nm = (n) => `${n.callFrame.functionName || '·'} ${n.callFrame.url.split('/').slice(-2).join('/')}:${n.callFrame.lineNumber + 1}`;
P.samples.forEach((id, i) => { const d = P.timeDeltas[i] / 1000; all += d; self[nm(N.get(id))] = (self[nm(N.get(id))] ?? 0) + d; const S = new Set(), L = []; for (let x = id; x !== undefined; x = up.get(x)) { const q = nm(N.get(x)); L.push(q); S.add(q); } for (const q of S) tot[q] = (tot[q] ?? 0) + d; const j = K ? L.findIndex((q) => q.startsWith(K)) : -1; if (j >= 0) { const p = L.slice(j, j + 9).join(' < '); via[p] = (via[p] ?? 0) + d; } });
const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).forEach(([k, v]) => console.log(String(Math.round(v)).padStart(7), (100 * v / all).toFixed(0) + '%', k));
console.log('모두', Math.round(all)); console.log('저 자신'); top(self, 14); console.log('안까지'); top(tot, 45); if (K) { console.log('부른 길', K); top(via, 8); }
