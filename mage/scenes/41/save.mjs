// 저장해 잇기: a 줄곧 산 세계, b 도중에 저장해 이은 세계. 한 시간마다 견준다
import { make } from './s2.mjs';
const at = +(process.argv[2] ?? 3), end = +(process.argv[3] ?? 24), o = JSON.parse(process.argv[4] ?? '{}');
const a = make(o); a.run(at * 3600);
const b = make({ ...o, saved: JSON.parse(JSON.stringify(a.save())) });
let bad = 0;
for (let h = at; h < end && !bad; h += 0.25) { a.run(900); b.run(900); const x = JSON.stringify(a.save()), y = JSON.stringify(b.save()); if (x !== y) { bad = 1; const i = [...x].findIndex((c, i) => c !== y[i]); console.log('갈라짐', h + 0.25, '시간째', x.slice(Math.max(0, i - 120), i + 80), '\n   //  ', y.slice(Math.max(0, i - 120), i + 80)); } }
if (!bad) console.log('같다', at, '→', end, JSON.stringify(o));
