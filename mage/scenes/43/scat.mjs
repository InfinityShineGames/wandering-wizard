import { spots, scat, line } from './lib.mjs';
const [a, b, H = 24] = process.argv.slice(2).map(Number);
for (let s = a; s < b; s++) {
  const S = spots(s), t0 = Date.now(); let w, top = { hunger: 0, thirst: 0, tired: 0, sleepy: 0 }, err = '';
  try { w = scat(S); for (let h = 0; h < H * 2; h++) { w.run(1800); const g = w.mind(1).self.g; for (const k in top) top[k] = Math.max(top[k], Math.round(g[k])); } } catch (e) { err = String(e.stack).slice(0, 300); }
  const t = w && line(w), D = w?.did(1) ?? [];
  // 손에 든 것을 놓고 곧 다시 집는 흔들림: 같은 것을 쥐고 놓는 것이 이어진 수
  let shake = 0, run = 0, last = null; for (const d of D) { const g = d.act; if (g.do !== 'join') continue; if (g.how === 'grip') { if (last === g.what.like) { run++; shake = Math.max(shake, run); } else run = 0; last = g.what.like; } }
  const ok = !err && top.hunger < 60 && top.thirst < 60;
  console.log(s, ok ? '산' : '못산', 'max', JSON.stringify(top), 'end', t && JSON.stringify(t.g), t && JSON.stringify(t.n), t?.m + 'm', 'dt', Date.now() - t0, 'no', D.filter((d) => d.no).length + '/' + D.length, 'regrip', shake, JSON.stringify({ x0: +S.x0.toFixed(1), bed: S.bed.map(Math.round), pot: S.pot.map(Math.round), ck: S.cooked.map(Math.round), raw: S.raw.map(Math.round) }), err);
}
