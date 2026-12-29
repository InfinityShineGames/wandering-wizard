// 방을 띄워 찍는다: node rooms/shot.mjs <담을 폴더> <가로x세로> <방:초[:{고른 것}]> …
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const HERE = fileURLToPath(new URL('.', import.meta.url)),
  { chromium } = createRequire(process.env.PLAYWRIGHT ?? '/opt/npm-tools/node_modules/x.js')('playwright-core'),
  [out, size, ...L] = process.argv.slice(2),
  [w, h] = size.split('x').map(Number),
  srv = http.createServer((q, r) => {
    const f = HERE + 'site' + (q.url === '/' ? '/index.html' : q.url.split('?')[0]);
    if (!fs.existsSync(f)) return r.writeHead(404).end();
    r.writeHead(200, { 'content-type': f.endsWith('js') ? 'text/javascript' : 'text/html' }).end(fs.readFileSync(f));
  }).listen(0),
  b = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }),
  p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|fonts|ERR_/.test(m.text()) && console.log('화면:', m.text().slice(0, 300)));
p.on('pageerror', (e) => console.log('오류:', e.message));
await p.goto(`http://localhost:${srv.address().port}/`);
await p.waitForFunction(() => window.rooms?.now, null, { timeout: 60000 });
for (const q of L) {
  const [id, sec, ...o] = q.split(':'),
    t0 = Date.now();
  await p.evaluate(([id, o]) => window.rooms.start(id, o), [id, o.length ? JSON.parse(o.join(':')) : {}]);
  await p.waitForFunction(() => window.rooms.now);
  if (+sec > 40) await p.evaluate(() => (window.rooms.speed = 120));
  await p.waitForFunction((s) => window.rooms.now?.s >= s || window.rooms.done, +sec, { timeout: 120000 }).catch((e) => console.log(id, '못 기다림', e.message.slice(0, 80)));
  const f = `${out}/${id}-${sec}-${size}.png`;
  await p.screenshot({ path: f });
  console.log(f, await p.evaluate(() => JSON.stringify([window.rooms.now.s, window.rooms.now.tell])), `${Date.now() - t0}ms`);
}
await b.close();
srv.close();
