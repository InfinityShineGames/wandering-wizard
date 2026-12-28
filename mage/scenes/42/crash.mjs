// 추워지는 줄 알고, 옷을 덮고 누우면 따뜻하더라고 아는 사람의 저녁
import { eve, show } from './p.mjs';
const chill = (l) => l.body.forEach((r) => { if (r.pose) { const x = r.l.find((q) => q.what === 'cold'); if (x) x.rate = 12; else r.l.push({ what: 'cold', rate: 12, for: 7200 }); } });
try { show('옷 덮기', eve((l) => { chill(l); l.body.push({ b: 27, over: 1, l: [{ what: 'cold', rate: -80, for: 14400 }] }); }, { more: [{ kind: '옷', at: { p: [0, 0, 1] } }] })); } catch (e) { console.log('세계가 멈춤:', e.stack.split('\n').slice(0, 6).join('\n')); }
