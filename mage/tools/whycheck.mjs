// 구운 화면에서 무엇이든 눌러 접힌 칸을 모두 펴고, 성질의 줄이 하나라도 화면에 없으면 이름을 대고 1로 끝난다. node tools/whycheck.mjs <하루.html>
// 크롬과 playwright-core 가 있어야 한다. 줄을 만드는 셈은 engine/test/facts.test.js 가 따로 잰다
import path from 'node:path';
import { createRequire } from 'node:module';
const from = ['/home/claude/.npm-global/lib/node_modules/@playwright/mcp/x.js', '/opt/npm-tools/node_modules/x.js', import.meta.filename];
let pw;
for (const f of from) try {
  pw ??= createRequire(f)('playwright-core');
} catch {}
if (!pw) throw new Error('playwright-core 가 없다');
const b = await pw.chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] }),
  p = await b.newPage({ viewport: { width: 390, height: 844 } }),
  bad = [];
p.on('pageerror', (e) => bad.push('화면이 던짐: ' + e.message));
p.on('request', (r) => /^https?:/.test(r.url()) && bad.push('바깥을 부름: ' + r.url()));
await p.goto('file://' + path.resolve(process.argv[2]));
const R = await p.evaluate(() => {
  const out = { rows: 0, seen: 0, miss: [], days: 0 };
  DAYS.forEach((d, n) => {
    if (!d.facts) return;
    load(n);
    out.days++;
    for (const t of [D.t0 + 60, (D.t0 + D.end) / 2, D.end - 5]) {
      go(t);
      const one = new Map(world(t).map((o) => [o.kind + JSON.stringify(looks(o.s)) + Object.keys(o.s), o.id]));
      for (const id of ['me', 'sky', landAt(0, 0), landAt((D.see.water[0] + D.see.water[1]) / 2, 0), ...one.values()]) {
        openThing(id);
        for (let k = 0; k < 4; k++) document.querySelectorAll('.fold[aria-expanded=false]').forEach((f) => OPEN.add(f.dataset.fold)), show(1);
        const has = new Set([...document.querySelectorAll('[data-n]')].map((e) => e.dataset.n.split('@')[0] + '@' + (e.dataset.n.split('@')[1] ?? ''))),
          L = FACTS.rowsOf(D, isMe(id) ? 'me' : id, t);
        out.rows += L.length;
        out.seen++;
        for (const r of L) if (!has.has(r.n + '@' + (r.on ?? '')) && !has.has(r.n + '@')) out.miss.push(`${nameOf(id)} ${r.n} ${r.on ?? ''}`);
      }
    }
  });
  return out;
});
await b.close();
console.log(`하루 ${R.days}개 · 누른 것 ${R.seen}번 · 줄 ${R.rows}개 · 빠진 것 ${R.miss.length}`);
for (const s of [...new Set([...bad, ...R.miss])].slice(0, 20)) console.log('  ' + s);
process.exit(bad.length || R.miss.length || !R.days ? 1 : 0);
