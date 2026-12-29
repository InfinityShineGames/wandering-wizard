// 장면 방을 굽는다: node rooms/build.mjs → rooms/site/ (index.html · view.js · world.js)
// 엔진은 고치지 않고 그대로 묶는다. 시험의 도구가 쓰는 node 의 것(파일 · 줄 서기)만 브라우저에서 도는 것으로 바꾼다
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)),
  req = createRequire(process.env.ROOMS_LIB ? process.env.ROOMS_LIB + '/x.js' : import.meta.url),
  { build } = req('esbuild'),
  lived = fs.readFileSync(HERE + '/../engine/test/lived.json', 'utf8'),
  /* 파일을 읽는 데는 처음 기억 하나뿐이다 */ swap = {
    name: 'swap',
    setup(b) {
      b.onResolve({ filter: /^node:/ }, () => ({ path: 'fs', namespace: 'swap' }));
      b.onLoad({ filter: /.*/, namespace: 'swap' }, () => ({ contents: `export default { readFileSync: () => ${JSON.stringify(lived)} }`, loader: 'js' }));
      b.onLoad({ filter: /engine\/test\/line\.js$/ }, () => ({ contents: '', loader: 'js' }));
      b.onResolve({ filter: /^three$/ }, () => ({ path: path.join(path.dirname(req.resolve('three')), 'three.module.js') }));
    },
  },
  at = execFileSync('git', ['log', '-1', '--format=%h', '--', '../engine'], { cwd: HERE, encoding: 'utf8' }).trim(),
  common = { bundle: true, minify: true, format: 'esm', target: 'es2022', plugins: [swap], define: { 'import.meta.url': '"file:///m/engine/test/x.js"', ENGINE_AT: JSON.stringify(at) }, legalComments: 'none' },
  out = process.argv[2] ?? HERE + '/site';
fs.mkdirSync(out, { recursive: true });
await build({ ...common, entryPoints: [HERE + '/world.js'], outfile: out + '/world.js' });
if (fs.existsSync(HERE + '/view.js')) await build({ ...common, entryPoints: [HERE + '/view.js'], outfile: out + '/view.js' });
if (fs.existsSync(HERE + '/index.html')) fs.copyFileSync(HERE + '/index.html', out + '/index.html');
console.log(at, fs.readdirSync(out).map((f) => `${f} ${Math.round(fs.statSync(out + '/' + f).size / 1024)}KB`).join(' · '));
