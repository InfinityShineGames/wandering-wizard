// 검토 86: 땅 하나를 끊어 가며 산다. 열 초마다 끝낼지 본다. ROOT=<딴 폴더의 mage> START=<시작 시> node scenes/86/live.mjs <땅> <몇 분> <저장 파일> [이번에 쓸 초]
import fs from 'node:fs'; import zlib from 'node:zlib';
const [land, N, file, wall = 150] = process.argv.slice(2), R = process.env.ROOT ?? new URL('../../', import.meta.url).pathname;
const { load } = await import(R + '/engine/0-land/load.js'), { build } = await import(R + '/engine/3-run/build.js');
const get = () => JSON.parse(zlib.gunzipSync(fs.readFileSync(file))), put = (S) => (fs.writeFileSync(file + '.new', zlib.gzipSync(JSON.stringify(S), { level: 1 })), fs.renameSync(file + '.new', file));
const S = fs.existsSync(file) ? get() : { sec: 0, cpu: 0, rows: [] };
if (S.dead || S.sec >= +N * 60) { console.log(land, S.sec / 60 + '분', S.dead ?? '다 삶', 'CPU', Math.round(S.cpu), JSON.stringify(S.rows.slice(-3))); process.exit(); }
const L0 = load(land), L = process.env.START ? { ...L0, truth: { ...L0.truth, start: +process.env.START * 3600 } } : L0;
const w = build(L, { strict: true, ...(S.saved ? { saved: S.saved } : {}) }), T = w.bench.own.things.read, B = w.bench.own.bodies.read, t0 = Date.now();
const row = () => [S.sec / 60, T.all().length, Math.round(S.cpu), B.all().filter((b) => b.alive).length, B.all().filter((b) => b.asleep).length].join('/');
while (S.sec < +N * 60 && Date.now() - t0 < wall * 1000) {
  const c = process.cpuUsage().user;
  try { w.run(10); } catch (e) { S.dead = 'ㅁ 섬 ' + e.message.slice(0, 700) + ' ' + (e.stack ?? '').split('\n').slice(1, 6).join(' '); break; }
  S.sec += 10; S.cpu += (process.cpuUsage().user - c) / 1e6;
  if (S.sec % 300 === 0) S.rows.push(row());
}
if (!S.dead) S.saved = w.save();
put(S);
console.log(land, (S.sec / 60).toFixed(1) + '분', S.dead ?? '', 'CPU', Math.round(S.cpu), '분/물건/CPU/산/자는', S.rows.slice(-3).join(' '));
