// 먹을 것이 넉넉한 사흘. 날마다 한 줄. node scenes/44/rich.mjs <날> <씨…>
import { L, place } from './lib.mjs';
const [, , D, ...S] = process.argv;
for (const s of S) { const w = place(L.spots(+s), { cooked: 16, raw: 6 }), mx = {}; let bad = null; for (let h = 0; h < 24 * D; h++) { w.run(3600); const g = w.mind(1).self.g; for (const n in g) mx[n] = Math.round(Math.max(mx[n] ?? 0, g[n])); if (!bad && (g.hunger > 60 || g.thirst > 60)) bad = h; }
  const n = {}; for (const d of w.did(1)) { const k = (d.do === 'join' ? d.how : d.do) + (d.act.what?.like ? ':' + d.act.what.like : d.act.pose ? ':' + d.act.pose : '') + (d.no ? '!' : ''); if (!/^(rest|go)$/.test(k)) n[k] = (n[k] ?? 0) + 1; } console.log('씨' + s, D + '일 최고', JSON.stringify(mx), '넘은 때', bad, JSON.stringify(n)); }
