// 같은 하루를 두 줄기에서: 시간마다 삼킨 것(번 · 양), 잔 분, 눈 번, 느낌, 옷을 입고 벗은 번. 저장하며 잇는다. 오줌과 똥은 저마다 몇 번 몇 kg(뱃속에서 준 만큼). node scenes/80/life.mjs <폴더> [H] [벽시계 초] [먹을 것]
import fs from 'node:fs';
import { yard } from '../tmp/kit.mjs';
const [OUT, H = 24, WALL = 150, FOOD = '마'] = process.argv.slice(2), born = Date.now(), F = OUT + '/life.json';
fs.mkdirSync(OUT, { recursive: true });
const was = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F)) : null;
const w = yard({ n: 12, food: [FOOD, FOOD], h: 6, H: 0, who: { nature: { 성미: 0.3 }, clad: [{ kind: '옷' }] }, ...(was ? { saved: was.w } : {}) }), T = was?.T ?? {}; let s = was?.s ?? 0, seen = 0;
/* 나올 데에 모인 것(kg). 큰창자를 내려오는 중인 것(low 2)은 뺀다 */ const R = w.own.things.read, held = () => ['오줌', '뒷거름'].map((n) => R.gut(w.k(1)).filter((o) => o.kind === n && o.at.low === 1).reduce((v, o) => v + R.kg(o.k), 0)); let was2 = held();
for (; s < H * 3600 && Date.now() - born < WALL * 1000; s += 60) {
  const h = Math.floor(6 + s / 3600), t = (T[h] ??= { ms: 0, 먹: 0, 물: 0, 잔: 0, 눔: 0, 입: 0, 벗: 0 }), t0 = Date.now(); w.run(60); t.ms += Date.now() - t0;
  const now = held(); ['오줌', '똥'].forEach((n, i) => { if (now[i] < was2[i] - 0.004) { t[n] = [(t[n]?.[0] ?? 0) + 1, (t[n]?.[1] ?? 0) + was2[i]]; } }); was2 = now;
  const b = w.own.bodies.read.of(w.k(1)); if (b.asleep) t.잔++;
  for (const d of w.did(1).slice(seen)) { const a = d.act; if (d.do === 'gulp') { const q = d.got?.length ? 0 : (d.n ?? a.n ?? 1); if (/물/.test(a.what?.like)) t.물 += q; else t.먹 += q; } if (a.what?.gut) t.눔++; if (a.to?.worn !== undefined && !d.no) t.입++; if (a.what?.worn !== undefined && !d.no) t.벗++; }
  seen = w.did(1).length; t.g = Object.entries(b.g).map(([n, v]) => n + Math.round(v)).join(' ') + ' 앓음' + Math.round(b.sick ?? 0);
}
fs.writeFileSync(F, JSON.stringify({ s, T, w: w.save() }));
for (const h in T) { const t = T[h]; console.log(h, t.ms + 'ms', '마', t.먹.toFixed(2), '물', t.물.toFixed(2), '잔', t.잔, '눔', t.눔, ...['오줌', '똥'].map((n) => n + ' ' + (t[n] ? t[n][0] + '번 ' + t[n][1].toFixed(2) : 0)), '입벗', t.입 + '/' + t.벗, t.g); }
const all = (f) => Object.values(T).reduce((v, t) => v + (f(t) ?? 0), 0);
console.log('모두', (s / 3600).toFixed(1) + '시간', '먹', all((t) => t.먹).toFixed(2), '물', all((t) => t.물).toFixed(2), '잔 분', all((t) => t.잔), ...['오줌', '똥'].map((n) => `${n} ${all((t) => t[n]?.[0])}번 ${all((t) => t[n]?.[1]).toFixed(3)}kg`), '벽시계', (all((t) => t.ms) / 1000).toFixed(0) + '초');
process.exit();
