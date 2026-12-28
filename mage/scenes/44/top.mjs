import fs from 'node:fs';
const d = process.argv[2], P = JSON.parse(fs.readFileSync(d + '/' + fs.readdirSync(d)[0])), by = new Map(P.nodes.map((n) => [n.id, n])), self = {}, tot = {}, dt = P.timeDeltas; let all = 0;
const par = new Map(); for (const n of P.nodes) for (const c of n.children ?? []) par.set(c, n.id);
const nm = (n) => n.callFrame.functionName + ' ' + n.callFrame.url.split('/').slice(-2).join('/') + ':' + (n.callFrame.lineNumber + 1);
P.samples.forEach((s, i) => { const t = dt[i] / 1000; all += t; self[nm(by.get(s))] = (self[nm(by.get(s))] ?? 0) + t; const seen = new Set(); for (let q = s; q; q = par.get(q)) { const k = nm(by.get(q)); if (!seen.has(k)) { seen.add(k); tot[k] = (tot[k] ?? 0) + t; } } });
const top = (o, n, re) => Object.entries(o).filter(([k]) => !re || re.test(k)).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${v.toFixed(0)}ms ${(v / all * 100).toFixed(0)}% ${k}`).join('\n');
console.log('온', all.toFixed(0)); console.log('--저만\n' + top(self, 10)); console.log('--통틀어 마음\n' + top(tot, 18, /life|think|lore|way|memory|mind/));
