// H-1: 물가에서 배긴 사람이 물 밑에 누워 쉬다 숨지나. 씨 1, 먹을 것은 있는 그대로, 하루
//   node scenes/nature/shore.mjs [씨] [시간]
import { scat, spots } from '../../engine/test/lives.js';
const [seed = 1, hours = 24] = process.argv.slice(2), w = scat(spots(+seed), { nature: {}, more: [] });
let gasp = 0;
for (let h = 0; h < +hours * 6; h++) { w.run(600); const g = w.mind(1)?.self?.g; if (!g) break; gasp = Math.max(gasp, g.breath ?? 0); }
const b = w.own.bodies.read.of(w.k(1));
console.log(`씨 ${seed} ${hours}시간: ${b.alive ? '살았다' : '숨졌다'} · 가장 숨차던 때 ${Math.round(gasp)} · 앓음 ${Math.round(b.sick)}`);
