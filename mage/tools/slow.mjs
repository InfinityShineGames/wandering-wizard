// 어디서 느린가. 한 땅을 15분 살리며 CPU 를 재고, 함수마다 제 안에서 쓴 초와 부른 것까지 합친 초를 찍는다. 합치는 문이 「느려짐」으로 막을 때 쓴다
//   node tools/slow.mjs [땅] [찾을 낱말(정규식)] [폴더의 mage]     예: node tools/slow.mjs brook '2-law' /home/claude/wtB/mage
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const HERE = path.resolve(fileURLToPath(new URL('..', import.meta.url))),
  [land = 'brook', like = '.', root = HERE] = process.argv.slice(2),
  room = fs.mkdtempSync(path.join(os.tmpdir(), 'slow-')),
  code = `const { pick } = await import('file://${root}/tools/village.mjs'); const at = (await pick('${land}')).land; const { build } = await import('file://${root}/engine/3-run/build.js'); const c = process.cpuUsage().user; build(at).run(900); console.log('${land} 15분에 CPU ' + ((process.cpuUsage().user - c) / 1e6).toFixed(2) + '초');`,
  r = spawnSync(process.execPath, ['--cpu-prof', '--cpu-prof-dir=' + room, '--input-type=module', '-e', code], { encoding: 'utf8' });
if (r.status) (console.error(r.stderr), process.exit(1));
console.log(r.stdout.trim());
const p = JSON.parse(fs.readFileSync(path.join(room, fs.readdirSync(room).find((f) => f.endsWith('.cpuprofile'))), 'utf8')),
  N = new Map(p.nodes.map((n) => [n.id, n])),
  up = new Map(p.nodes.flatMap((n) => (n.children ?? []).map((c) => [c, n.id]))),
  name = (n) => `${n.callFrame.url.split('/').slice(-2).join('/')}:${n.callFrame.functionName || '(이름 없음 ' + (n.callFrame.lineNumber + 1) + '줄)'}`,
  own = {},
  all = {};
p.samples.forEach((s, i) => {
  const t = p.timeDeltas[i] / 1e6,
    seen = new Set();
  own[name(N.get(s))] = (own[name(N.get(s))] ?? 0) + t;
  for (let x = s; x !== undefined; x = up.get(x)) {
    const k = name(N.get(x));
    if (!seen.has(k)) (seen.add(k), (all[k] = (all[k] ?? 0) + t));
  }
});
const show = (o) => Object.entries(o).filter(([k]) => new RegExp(like).test(k)).sort((a, b) => b[1] - a[1]).slice(0, 18).map(([k, v]) => `  ${v.toFixed(2)} ${k}`).join('\n');
console.log(`부른 것까지 합친 초\n${show(all)}\n제 안에서 쓴 초\n${show(own)}`);
fs.rmSync(room, { recursive: true, force: true });
