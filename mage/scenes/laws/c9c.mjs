// 카드 9: 얼마나 아쉬운지에 따라 다시 해 보는 때가 달라지나
import { yard, acts, body, show } from './lib.mjs';
for (const hunger of [35, 95]) { const w = yard({ food: ['구운 마'], n: 1, mats: (m) => (m.날것.dens = 300000), H: 7, who: { body: { hunger } } }); show('배고픔', hunger, '쥐어 본 때', acts(w).filter((x) => x[1] === 'grip' && x[2] === '구운 마').map((x) => x[0]), body(w).hunger); }
