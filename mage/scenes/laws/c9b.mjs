// 카드 9의 틀릴 자유: 세 번 못 든 뒤 가벼워졌다. 언제 다시 해 보나
import { yard, acts, body, show } from './lib.mjs';
let M; const w = yard({ food: ['구운 마'], n: 1, mats: (m) => { m.날것.dens = 300000; M = m; }, H: 6.5, who: { body: { hunger: 50 } } });
const before = acts(w).filter((x) => x[1] === 'grip' && x[2] === '구운 마').map((x) => x[0]); M.날것.dens = 600;
const a = acts(w).length; let at = null;
for (let i = 0; i < 9 && at === null; i++) { w.run(3600); if (acts(w).slice(a).some((x) => x[1] === 'grip' && x[2] === '구운 마')) at = [6.5 + i, 7.5 + i]; }
show('앞서 쥐어 본 때', before, '6.5시에 가벼워짐 → 다시 쥔 때(사이)', at, acts(w).slice(a).filter((x) => /grip|gulp/.test(x[1]) && x[2] === '구운 마').map((x) => [x[1], x[3]]), '무게', w.T.all().filter((o) => o.kind === '구운 마').map((o) => w.T.kg(o.k)), body(w));
