// 그 초의 마음이 곁의 것을 어떻게 믿나. node scenes/U18/probe.mjs <저장.save> <초들>
import fs from 'node:fs'; import zlib from 'node:zlib';
import { yard } from '../tmp/kit.mjs';
import { compared } from '../../engine/2-mind/think.js';
const [f, ...ts] = process.argv.slice(2), old = JSON.parse(zlib.gunzipSync(fs.readFileSync(f))),
  w = yard({ n: 12, food: ['마', '마'], H: 0, h: 6, saved: old.world, x: 5, pick: ['디딤나무'] }), me = w.k(1), M = w.bench.minds.get(me), now = w.own.time.read.now;
for (const t of ts.map(Number)) {
  w.run(t - now());
  const m = M.save(), S = compared.get(m);
  console.log('==', now(), 'S.t', S?.t, 'hurt', m.self.pain, 'hands', JSON.stringify(m.self.hands).slice(0, 200));
  if (!S) continue;
  const life = S.P.find((p) => p.name === 'life'), A = S.C.lore;
  for (const [k, x] of Object.entries(m.know).filter(([k, v]) => k[0] !== 'l' && Math.abs(v.hurt) > 1)) console.log('  앎', k, x.hurt, '→', life.belief(m, k)?.hurt);
  for (const o of m.more.filter((o) => o.like === '디딤나무' && o.p)) console.log('  곁', JSON.stringify({ ...o, shape: 0 }));
  for (const i of [56, 57, 58, 59]) console.log('  닮은 것', i, 'ends', A.ends(i), 'KEEP', A.trust(i));
  for (const c of S.L.slice(0, 3)) { const q = c.tell?.() ?? {}; console.log('  견줌', c.what, 'v', c.v, 'D', c.D, 'may', c.may, 'stay', c.stay, 'loss1', c.loss?.(1), 'loss60', c.loss?.(60), 'win', c.win, 'fresh', c.fresh, JSON.stringify(c.key), 'still.hurt', q.still?.hurt, 'to.hurt', q.to?.hurt, JSON.stringify(q.by?.filter(([k]) => k.includes('59')))); }
}
