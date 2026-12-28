// 저장해 이어도 같은가. 흩뜨린 장면에서 살다 저장해, 줄곧 산 것과 이은 것을 글자로 견준다
import { spots, scat } from './lib.mjs';
const S = spots(+(process.argv[2] ?? 11)), a = scat(S), mind = (w) => JSON.stringify(w.mind(1)), all = (w) => JSON.stringify(w.save());
for (const h of [1.5, 2, 3.1]) {
  a.run(h * 3600);
  const s = JSON.parse(all(a)), b = (() => { try { return scat(S, { saved: s }); } catch (e) { console.log('이을 수 없음', String(e.stack).slice(0, 300)); } })();
  if (!b) break;
  const m = a.mind(1); console.log('at', h, 'know', JSON.stringify(m.know), 'felt', !!m.felt, 'full', m.full, 'same now', all(a) === all(b));
  const c = scat(S, { saved: s }); a.run(5400); c.run(5400);
  const x = all(a), y = all(c); let i = 0; while (i < x.length && x[i] === y[i]) i++;
  console.log('  뒤 90분', x === y ? '같음' : '다름 ' + x.slice(Math.max(0, i - 80), i + 60) + ' || ' + y.slice(Math.max(0, i - 80), i + 60), 'mind', mind(a) === mind(c));
}
