// 검토 85: 땅 하나를 끊어 가며 산다. 분마다 물건 수와 CPU를 남기고, 서면 까닭을 남긴다. ROOT=<딴 폴더의 mage> node scenes/85/lives.mjs <땅> <몇 분> <저장 파일> [이번에 쓸 초]
import fs from 'node:fs';
const [land, N, file, wall = 140] = process.argv.slice(2), R = process.env.ROOT ?? new URL('../../', import.meta.url).pathname;
const { load } = await import(R + '/engine/0-land/load.js'), { build } = await import(R + '/engine/3-run/build.js');
const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : null, S = old ?? { min: 0, cpu: 0, rows: [] };
if (S.dead || S.min >= +N) { console.log(land, S.min + '분', S.dead ?? '다 삶', JSON.stringify(S.rows.at(-1))); process.exit(); }
const w = build(load(land), { strict: true, ...(S.saved ? { saved: S.saved } : {}) }), T = w.bench.own.things.read, own = Object.values(w.bench.own), t0 = Date.now();
const row = () => ({ min: S.min, n: T.all().length, smear: T.all().filter((o) => o.at.smear !== undefined).length, cpu: Math.round(S.cpu) });
if (!S.rows.length) S.rows.push(row());
while (S.min < +N && Date.now() - t0 < wall * 1000) {
  const c = process.cpuUsage().user;
  try { for (let s = S.part ?? 0; s < 60; s += 10) { w.run(10); /* 느린 땅은 한 분을 다 못 살고 끊긴다. 열 초마다 저장한다 */ S.part = (s + 10) % 60; S.saved = w.save(); fs.writeFileSync(file, JSON.stringify(S)); } } catch (e) { S.dead = 'ㅁ 섬 ' + e.message.slice(0, 600) + ' ' + (e.stack ?? '').split('\n').slice(1, 5).join(' '); break; }
  S.min++; S.cpu += (process.cpuUsage().user - c) / 1e6;
  if (S.min % 5 === 0) S.rows.push(row());
  /* 서면 그 앞 분에서 본다 */ S.saved = w.save(); fs.writeFileSync(file, JSON.stringify(S));
}
if (!S.dead) S.saved = w.save(); 
S.state = w.save().minds.map(([, m]) => { const g = m.self?.g ?? {}; return [Math.round(g.hunger ?? 0), Math.round(g.thirst ?? 0), m.eerie ?? 0, m.doing?.what].join('/'); });
fs.writeFileSync(file, JSON.stringify(S));
console.log(land, S.min + '분', S.dead ?? '', S.rows.slice(-4).map((r) => JSON.stringify(r)).join(' '), S.state.join(' | '));
