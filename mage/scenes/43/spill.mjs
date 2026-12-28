// 누가 물을 얼마나 흘리나: 든 채 내려놓고 다시 집는 스무 장면에서 물통 쥔 수와 땅에 쏟은 물
import { spots, scat } from './lib.mjs';
for (const s of [9, 19, 0, 1]) { const w = scat(spots(s)); let g0 = 0, last = '', flip = 0, h = null; const key = (m) => m.doing ? m.doing.what + JSON.stringify(m.doing.key) : ''; const Q = [];
 for (let i = 0; i < 24 * 720; i++) { w.run(5); const m = w.mind(1), k = key(m); if (k !== last) { if (/^for/.test(k)) Q.push(k.slice(3)); last = k; } }
 for (let i = 2; i < Q.length; i++) if (Q[i] === Q[i - 2] && Q[i] !== Q[i - 1]) flip++;
 const D = w.did(1); console.log(s, '이루기 고른 수', Q.length, '둘 사이를 되돌아간 수', flip, '양동이 쥠', D.filter((d) => d.how === 'grip' && d.act.what.like === '양동이').length, '손을 편 수', D.filter((d) => d.act.do === 'part' && !d.act.what.gut).length); }
