// 층 검사 — 엔진 · host · 뷰의 경계를 import와 금지 이름으로 확인한다(docs/ARCHITECTURE.md 3절).
//   엔진(engine/<n>-<이름>/): 아래 숫자 층만 import. DOM · three.js · 창 · 저장 · OS 시계 · OS 난수를 쓰지 않는다.
//   뷰(view/): engine/ · host/를 import하지 않는다(통로만 안다).
//   host/: view/를 import하지 않는다.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, resolve, relative } from 'node:path';
const root = resolve(dirname(new URL(import.meta.url).pathname), '..');
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.js') || p.endsWith('.mjs') ? [p] : []; });
const bad = [];
const layerOf = (p) => { const m = relative(root, p).match(/^engine\/(\d)-/); return m ? +m[1] : null; };
const FORBID = ['Math.random', 'performance.', 'Date.now', 'new Date', 'window', 'document', 'THREE', 'localStorage', 'setTimeout', 'setInterval', 'requestAnimationFrame', 'fetch(', 'navigator'];
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1').replace(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g, "''");
for (const dir of ['engine', 'host', 'view', 'shared']) {
  let files = []; try { files = walk(join(root, dir)); } catch { continue; }
  for (const f of files) {
    const src = readFileSync(f, 'utf8'), rel = relative(root, f);
    const imps = [...src.matchAll(/(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g)].map((m) => m[1] || m[2]);
    for (const imp of imps) {
      if (!imp.startsWith('.')) continue;
      const target = relative(root, resolve(dirname(f), imp));
      if (dir === 'view' && (target.startsWith('engine/') || target.startsWith('host/'))) bad.push(`${rel}: 뷰가 ${target}를 import함`);
      if (dir === 'host' && target.startsWith('view/')) bad.push(`${rel}: host가 ${target}를 import함`);
      if (dir === 'shared' && !target.startsWith('shared/')) bad.push(rel); if (dir === 'engine' && !target.startsWith('shared/')) {
        if (!target.startsWith('engine/')) bad.push(`${rel}: 엔진이 엔진 밖 ${target}를 import함`);
        const a = layerOf(f), b = layerOf(resolve(dirname(f), imp));
        if (a != null && b != null && b > a) bad.push(`${rel}: ${a}층이 위 ${b}층 ${target}를 import함`);
      }
    }
    if (dir === 'engine' || dir === 'shared') { const s = strip(src); for (const w of FORBID) if (s.includes(w)) bad.push(`${rel}: 엔진에서 쓰지 않는 것 — ${w}`); }
  }
}
if (bad.length) { console.error('층 검사 실패:\n  ' + bad.join('\n  ')); process.exit(1); }
console.log('층 검사 통과');
