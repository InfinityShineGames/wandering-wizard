// 무너지는 밤을 분마다: 어디서 무엇을 하고, 무엇이 젖고, 왜 그 일을 골랐나. node scenes/81/night.mjs <life.json> [분] [고침: 마른|안눔]
import fs from 'node:fs';
import { yard } from '../tmp/kit.mjs';
const [F, MIN = 150, FIX = ''] = process.argv.slice(2), was = JSON.parse(fs.readFileSync(F));
const w = yard({ n: 12, food: ['익은 마', '익은 마'], h: 6, H: 0, who: { nature: { 성미: 0.3 }, clad: [{ kind: '옷' }] }, saved: was.w });
const T = w.own.things.read, k = w.k(1); let last = '', seen = w.did(1).length; const b = () => w.own.bodies.read.of(k); let ms = 0;
if (FIX === '마른') { const all = T.all().filter((o) => ['침대', '옷'].includes(o.kind)); for (const o of all) if (o.s.wet) w.own.things.do.turn(o.k, { wet: -o.s.wet }); }
for (let i = 0; i < +MIN; i++) {
  const t0 = Date.now(); w.run(60); const one = Date.now() - t0; ms = Math.max(ms, one);
  const p = T.at(k, w.own.time.read.now()).p, m = w.mind(1), D = w.did(1).slice(seen).filter((d) => !['go', 'rest'].includes(d.do)).map((d) => (d.how ?? d.act.pose ?? d.do) + (d.act.what?.like ? '=' + d.act.what.like : d.act.what?.gut ? '=눔' : d.act.what?.worn !== undefined ? '=옷벗음' : '') + (d.no ? '안됨' : '')); seen = w.did(1).length;
  const q = `${T.pose(k)}${b().asleep ? '(잠)' : ''} ${p.map((v) => v.toFixed(1)).join()} ${m.doing?.what ?? '-'} ${D.join(' ')}`;
  if (q !== last || i % 20 === 0) console.log(((w.own.time.read.now() / 3600)).toFixed(2), q, `| 추위 ${b().g.cold.toFixed(0)} 살젖음 ${(T.of(k).s.wet ?? 0).toFixed(2)} 옷 ${T.worn(k).map((o) => (o.s.wet ?? 0).toFixed(2)).join() || '벗음'} 찬 ${b().g.full.toFixed(0)}`, one > 3000 ? one + 'ms' : ''); last = q;
}
