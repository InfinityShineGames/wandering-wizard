// 날마만 먹는 사람의 하루. 한 분마다 저장하며 이어 돌고(끊겨도 다시 부르면 잇는다), LIM ms 를 넘는 분의 프로파일을 남긴다
// node scenes/80/slow.mjs <폴더> [H 24] [LIM 4000] [벽시계 초 160]
import inspector from 'node:inspector';
import fs from 'node:fs';
import { yard } from '../tmp/kit.mjs';
const [OUT, H = 24, LIM = 4000, WALL = 160] = process.argv.slice(2), born = Date.now();
fs.mkdirSync(OUT, { recursive: true });
const F = OUT + '/at.json', was = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F)) : null;
const S = new inspector.Session(); S.connect(); S.post('Profiler.enable'); S.post('Profiler.setSamplingInterval', { interval: 2000 });
const w = yard({ n: 12, food: ['마', '마'], h: 6, H: 0, who: { nature: { 성미: 0.3 }, clad: [{ kind: '옷' }] }, ...(was ? { saved: was.w } : {}) }), hour = was?.hour ?? {};
let s = was?.s ?? 0;
const keep = () => fs.writeFileSync(F, JSON.stringify({ s, hour, w: w.save() }));
for (; s < H * 3600 && Date.now() - born < WALL * 1000; ) {
  const t0 = Date.now(); S.post('Profiler.start');
  w.run(60);
  const d = Date.now() - t0, h = (6 + s / 3600).toFixed(2), i = Math.floor(6 + s / 3600); hour[i] = (hour[i] ?? 0) + d; s += 60;
  let P; S.post('Profiler.stop', (_, r) => (P = r.profile));
  if (d > +LIM) { const m = w.mind(1), A = w.own.things.read.all(), G = w.own.bodies.read.of(w.k(1)).g; fs.appendFileSync(OUT + '/slow.txt', `${h} ${d}ms 앎 ${Object.keys(m.know).length} 줄 ${m.more.length} 똥오줌 무더기 ${A.filter((o) => ['오줌', '뒷거름'].includes(o.kind) && o.at.gut === undefined).length} 물건 ${A.length} 추위 ${G.cold.toFixed(0)} ${w.did(1).slice(-3).map((x) => JSON.stringify(x.act).slice(0, 70)).join(' ')}\n`); fs.writeFileSync(`${OUT}/p${h}.cpuprofile`, JSON.stringify(P)); }
}
keep();
console.log((6 + s / 3600).toFixed(2), '산', w.own.bodies.read.of(w.k(1)).alive, JSON.stringify(hour));
process.exit();
