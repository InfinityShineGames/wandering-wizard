// 성미 하나로 혼자 사흘. 물도 먹을 것도 넉넉하다. 볼일을 못 보게 되나
import { yard, line, g, know } from './kit.mjs';
for (const s of process.argv.slice(2).map(Number)) {
  const w = yard({ H: 0, n: 30, who: { nature: { 성미: s } } }), m = () => w.mind(1);
  let worst = 0, out = [];
  for (let d = 0; d < 12; d++) { w.run(6 * 3600); const b = m().know['s part']?.full; out.push(`${(d + 1) * 6 + 6}시 급함 ${Math.round(m().self.g.full)} 배고픔 ${Math.round(m().self.g.hunger)} 볼일 ${line(w)['part'] ?? 0} 믿음 ${b ?? '처음'}`); }
  console.log('성미', s, '\n  ' + out.join('\n  '), '\n  앓음', m().self.sick, JSON.stringify(know(w)['움직이기']));
}
