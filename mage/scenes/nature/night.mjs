// 한 사람의 밤을 쪼개 본다: 쌓인 졸음 · 배김 · 추위 · 배고픔이 어떻게 가고 언제 잠들고 깨나. 며칠이든 이어 돌릴 수 있다
// node scenes/nature/night.mjs <저장할 데> <씨> <몇 시부터 몇 시간> [익은 마 몇 개] [이번에 돌 초] [몇 분마다]
import fs from 'node:fs';
import { scat, spots } from '../../engine/test/lives.js';
const [file, seed = 1, span = '18,18', food = 30, sec = 160, step = 15] = process.argv.slice(2),
  [from, hours] = span.split(',').map(Number),
  S = spots(+seed),
  t0 = Date.now(),
  old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : null,
  w = scat(S, { loose: 1, h: from, body: { sleepy: 50, hunger: 10, thirst: 10, tired: 20 }, more: +food ? [{ kind: '익은 마', n: +food, at: { p: [S.cooked[0] + 0.5, 0, S.cooked[1] + 0.5] } }] : [], ...(old ? { saved: old.w } : {}) }),
  B = () => w.own.bodies.read.of(w.k(1)),
  n1 = (x) => (Math.round(x * 10) / 10).toString().padStart(5),
  log = old?.log ?? [];
let min = old?.min ?? 0;
for (const l of log) console.log(l);
while (min < hours * 60 && Date.now() - t0 < +sec * 1000) {
  w.run(+step * 60);
  min += +step;
  const b = B(),
    t = w.own.time.read.now(),
    h = (t % 86400) / 3600,
    m = w.mind(1);
  if (!b.alive) {
    log.push(`${h.toFixed(2)} 숨졌다 ${b.how}`);
    console.log(log.at(-1));
    min = 1e9;
    break;
  }
  log.push(`${(h | 0).toString().padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')} ${b.asleep ? '잠' : '깸'} ${w.pose(1).padEnd(6)} 쌓인 ${n1(b.g.sleepy)} 배김 ${n1(b.g.sore)} 추위 ${n1(b.g.cold ?? 0)} 허기 ${n1(b.g.hunger)} 목 ${n1(b.g.thirst)} 변 ${n1(b.g.full)} 지침 ${n1(b.g.tired)} · ${b.asleep ? '' : (m.doing?.what ?? '-') + ' ' + JSON.stringify(m.self.act?.do ?? '')}`);
  console.log(log.at(-1));
}
fs.writeFileSync(file, JSON.stringify({ w: structuredClone(w.save()), min, log }));
console.log(((Date.now() - t0) / 1000) | 0, '초');
