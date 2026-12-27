// 짧은 시험 몇 개만 차례로: node tools/only.mjs law give …
import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import path from 'node:path'; import { gate } from './pulse.mjs';
gate(); const root = path.resolve(fileURLToPath(new URL('..', import.meta.url))); let bad = 0;
for (const f of process.argv.slice(2)) {
  const t = Date.now(), r = spawnSync(process.execPath, ['--test', '--test-reporter=spec', '--test-skip-pattern=보여 주는|여러 날', `tests/${f}.test.js`], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28, timeout: 900000 }), o = r.stdout + r.stderr, n = (k) => new RegExp(`ℹ ${k} (\\d+)`).exec(o)?.[1] ?? '?';
  console.log(`${f} 통과 ${n('pass')} 안 됨 ${n('fail')} ${Math.round((Date.now() - t) / 1000)}초`);
  /* 신호로 죽어 끝 값이 없는 것도 안 된 것이다 */ if (r.status !== 0) { bad = 1; console.log((o.split('failing tests:')[1] ?? o.slice(-900)).split('\n').filter((l) => /^✖|Error|TypeError|^ +at .*sky/.test(l)).slice(0, 14).join('\n')); }
}
process.exit(bad);
