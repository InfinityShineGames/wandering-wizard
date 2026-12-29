// 여러 장면을 한 자리에서 차례로 돌린다. 줄을 서는 동안에도 목록을 고칠 수 있다. node scenes/76/turns.mjs <목록 파일(한 줄에 장면 하나와 그 인자)>
import '../../engine/test/line.js';
import fs from 'node:fs';
const L = fs.readFileSync(process.argv[2], 'utf8').split('\n').filter(Boolean), t0 = Date.now();
for (const [i, l] of L.entries()) { const [f, ...a] = l.split(' '), t = Date.now(); process.argv = [process.argv[0], f, ...a]; console.log(`\n== ${l}`); try { await import(new URL(f + '?' + i, import.meta.url)); } catch (e) { console.log('멈춤', e.stack?.split('\n').slice(0, 5).join('\n')); } console.log(`-- ${((Date.now() - t) / 1000).toFixed(0)}초`); if (Date.now() - t0 > 95000) { console.log('100초가 되어 남은 것은 안 돌린다:', L.slice(i + 1).join(' | ')); break; } }
process.exit(0);
