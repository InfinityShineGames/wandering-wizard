import { yard, line, g, know } from './kit.mjs';
for (const [s, n, food, d] of [[0.2, 30, undefined, 1.5], [0.2, 6, undefined, 1.5], [0.3, 30, undefined, 1.5], [0.2, 30, ['구운 마'], 1.5]]) {
  const w = yard({ H: 0, n, food, who: { nature: { 성미: s } } }); const t = Date.now();
  let out = [];
  for (let i = 0; i < d * 2; i++) { w.run(12 * 3600); out.push(Math.round(w.mind(1).self.g.hunger)); }
  const D = w.did(1);
  console.log('성미', s, '개', n, food ?? '둘 다', '배고픔', out.join(' '), JSON.stringify(line(w)), Date.now() - t, 'ms');
  if (n === 30 && s === 0.2) { console.log('  ', D.slice(-8).map((x) => x.do + (x.no ? '!' + x.no : '') + (x.act.pose ?? x.act.what?.like ?? '') + Math.round(x.sec ?? 0)).join(' ')); console.log('  ', Object.entries(know(w)).filter(([k]) => /먹|불|끝/.test(k)).map(([k, e]) => k + JSON.stringify(e)).join(' ')); }
}
