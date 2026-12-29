// 검토 78 · 뽑은 하루에서 먹은 양과 느낌의 끝, 고른 때마다 셈을 본다. node scenes/78/day.mjs <하루.json> [부터 초] [까지 초]
import fs from 'node:fs';
const D = JSON.parse(fs.readFileSync(process.argv[2])), a = +process.argv[3], b = +process.argv[4];
const hms = (t) => ((s) => [s / 3600, (s / 60) % 60, s % 60].map((v) => String(Math.floor(v)).padStart(2, '0')).join(':'))(t % 86400), r = (v) => Math.round(v * 10) / 10;
if (!(a >= 0)) {
  const E = {}; for (const x of D.acts) if (x.do === 'gulp') { const q = (E[x.like] ??= { 번: 0, 양: 0 }); q.번++; q.양 += x.n ?? 0; }
  console.log('먹고 마심', JSON.stringify(E));
  const G = {}; for (const p of D.picks) for (const g in p.g) if (p.g[g] > (G[g]?.[0] ?? 0)) G[g] = [p.g[g], hms(p.t)];
  console.log('고를 때 본 가장 큰 느낌', JSON.stringify(G));
  const C = {}; for (const x of D.acts) if (x.do) { const k = x.do + (x.pose ? ':' + x.pose : ''); C[k] = (C[k] ?? 0) + 1; } console.log('한 일', JSON.stringify(C)); console.log('마지막 몸', JSON.stringify(D.body.at(-1)));
} else for (const p of D.picks.filter((p) => p.t >= a && p.t < b)) {
  console.log(`\n${hms(p.t)} ${p.pose} 까닭 ${p.what} ${JSON.stringify(p.key)} | ${Object.entries(p.g).filter(([, v]) => v > 5).map(([k, v]) => k + r(v)).join(' ')} | ${(p.acts ?? []).map((x) => x.do + (x.like ? ':' + x.like : x.pose ? ':' + x.pose : '') + (x.n ? '×' + x.n : '')).join(' ')}`);
  for (const c of (p.L ?? []).slice(0, 7)) console.log('   ', c.what, JSON.stringify(c.key), 'D', c.D, 'sum', c.sum, 'gain', c.gain, 'luck', c.luck, 'win', c.win, c.mine ? '<<' : '', c.by ? JSON.stringify(c.by) : '', c.share ? JSON.stringify(c.share) : '', c.to ? '끝 추위' + r(c.to.cold ?? 0) + '/' + r(c.still?.cold ?? 0) : '');
}
