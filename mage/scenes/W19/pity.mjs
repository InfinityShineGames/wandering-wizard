// 위하는 만큼 · 사이 · 물살(제 위험) · 거리를 바꾸면 건지나, 외치기만 하나, 두나가 이어져 갈리나. node scenes/W19/pity.mjs [사이 앞머리] [지친 만큼들]
import { save } from './save.mjs';
const WHO = { 아는: { know: 1 }, 남: { know: 0 }, 미움: { know: 0, like: -60 } }, C = [];
for (const [who, o] of Object.entries(WHO)) if (who.startsWith(process.argv[2] ?? '')) for (const tired of (process.argv[3] ?? '10,60,85,95').split(',').map(Number)) for (const v of tired === 85 ? [0, 0.5, 1] : [0]) for (const far of [3, 6, 10]) {
  const L = [0, 0.25, 0.5, 1].map((pity) => { try { const r = save({ ...o, v, tired, far, pity, edge: -6.5, sec: 240 }); return (r.나섬 ? '감' : r.외침값 ? '외침' : '둠') + (r.업음 ? '·업음' : '') + (r.그이 === '산' ? '·삶' : '') + (r.나 === '산' ? '' : '·나죽음'); } catch (e) { return 'ERR ' + e.message.slice(0, 60); } });
  console.log(`${who} 지침${tired} 물살${v} 헤엄${far}m | 인정 0 ${L[0]} | .25 ${L[1]} | .5 ${L[2]} | 1 ${L[3]}`);
}
