// 끈으로 묶은 5cm 뼈대에서 기둥 하나를 뺀 뒤 멎나. 30초마다 움직이는 수와 무게중심
import { frame, lose } from './frame.mjs';
for (const i of [0, 1]) { const w = frame({ tie: 1 }); w.run(3); const G = w.T.all().filter((x) => x.kind === '기'); lose(w, G[i].k); const L = [];
  for (let s = 0; s < 10; s++) { w.run(30); const t = w.own.time.read.now(), A = w.T.all().filter((o) => o.kind !== '끈'), c = [0, 2].map((a) => (A.reduce((n, o) => n + w.T.at(o.k, t).p[a], 0) / A.length).toFixed(3)); L.push(w.T.ways().length + '/' + c.join(',')); }
  console.log('뺀 기둥', i, L.join('  ')); }
