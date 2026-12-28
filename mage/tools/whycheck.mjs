// 구운 화면을 브라우저로 열어 잰다. node tools/whycheck.mjs <하루.html>
// 성질이 빠졌나(무엇이든 눌러 접힌 칸을 다 펴고 줄마다 본다) · 휴대폰 크기 일곱에서 넘치거나 누르는 데가 작나 · 바깥을 부르나 · 던지나 · 여는 데 얼마나 걸리나
// 크롬과 playwright-core 가 있어야 한다(자리가 다르면 CHROME 과 PLAYWRIGHT 로 알려 준다). 줄을 만드는 셈은 engine/test/facts.test.js 가 따로 잰다
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const SIZES = [[390, 844], [844, 390], [360, 640], [740, 360], [390, 664], [820, 1180], [1280, 800]],
  /* 손가락으로 누르는 데(px) */ FINGER = 44;
const browser = async () => {
  for (const f of [process.env.PLAYWRIGHT, '/home/claude/.npm-global/lib/node_modules/@playwright/mcp/x.js', '/opt/npm-tools/node_modules/x.js', import.meta.filename].filter(Boolean))
    try {
      return await createRequire(f)('playwright-core').chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
    } catch (e) {
      if (!/Cannot find module/.test(e.message)) throw e;
    }
  throw new Error('playwright-core 가 없다. PLAYWRIGHT 에 그것이 깔린 폴더의 파일 하나를 적는다');
};
/* 화면 안에서 도는 것: 넘친 데와 작은 데 */ const LOOK = (least) => {
  const L = [],
    d = document.documentElement,
    list = document.getElementById('list');
  if (d.scrollHeight > innerHeight || d.scrollWidth > innerWidth) L.push('화면이 스크롤됨');
  for (const e of [list, document.getElementById('sheet-body')]) if (e.scrollWidth > e.clientWidth + 1) L.push('옆으로 넘침 ' + e.id);
  for (const e of document.querySelectorAll('button, summary')) {
    const r = e.getBoundingClientRect();
    if (!r.width) continue;
    if (r.height < least - 0.5 || r.width < least - 4.5) L.push(`작음 ${e.textContent.trim().slice(0, 12)} ${Math.round(r.width)}x${Math.round(r.height)}`);
    if (r.right > innerWidth + 1 || r.left < -1) L.push('밖으로 나감 ' + e.textContent.trim().slice(0, 12));
  }
  for (const e of document.querySelectorAll('body *')) if (e.getBoundingClientRect().width && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 13) L.push('작은 글자 ' + e.textContent.trim().slice(0, 12));
  return L;
};
/* 하루마다 세 때에, 모습이 다른 것마다 하나씩 눌러 접힌 칸을 모두 펴고 줄을 센다 */ const FULL = async () => {
  const out = { rows: 0, seen: 0, days: 0, miss: [] };
  for (let n = 0; n < HEADS.length; n++) {
    if (!HEADS[n].facts) continue;
    await load(n);
    await factsOf(n);
    out.days++;
    for (const t of [D.t0 + 60, (D.t0 + D.end) / 2, D.end - 5]) {
      go(t);
      const one = new Map(world(t).map((o) => [o.kind + JSON.stringify(looks(o.s)) + Object.keys(o.s), o.id]));
      for (const id of ['me', 'sky', landAt(0, 0), landAt((D.see.water[0] + D.see.water[1]) / 2, 0), ...one.values()]) {
        OPEN.clear();
        openThing(id);
        for (let k = 0; k < 4; k++) document.querySelectorAll('.fold[aria-expanded=false]').forEach((f) => OPEN.add(f.dataset.fold)), show(1);
        const has = new Set([...document.querySelectorAll('[data-n]')].map((e) => e.dataset.n)),
          L = FACTS.rowsOf(D, isMe(id) ? 'me' : id, t);
        out.rows += L.length;
        out.seen++;
        for (const r of L) if (!has.has(r.n + (r.on ? '@' + r.on : '')) && !has.has(r.n)) out.miss.push(`빠짐 ${nameOf(id)}: ${r.n} ${r.on ?? ''}`);
      }
    }
  }
  OPEN.clear();
  shutThing();
  return out;
};
// → { bad 잘못된 것들, rows 줄, seen 누른 것, days, ready 여는 데 든 ms }
export const check = async (file) => {
  const b = await browser(),
    bad = new Set(),
    page = async (w, h) => {
      const p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true })).newPage();
      p.on('pageerror', (e) => bad.add(`${w}x${h} 던짐: ${e.message}`));
      p.on('request', (r) => /^https?:/.test(r.url()) && bad.add('바깥을 부름 ' + r.url()));
      await p.goto('file://' + path.resolve(file));
      await p.waitForFunction(() => performance.getEntriesByName('뜸').length);
      return p;
    };
  try {
    const times = [];
    for (let i = 0; i < 3; i++) times.push(await (await page(390, 844)).evaluate(() => Math.round(performance.getEntriesByName('뜸')[0].startTime)));
    for (const [w, h] of SIZES) {
      const p = await page(w, h),
        look = async (where) => (await p.evaluate(LOOK, FINGER)).forEach((s) => bad.add(`${w}x${h} ${where}: ${s}`));
      await look('첫 화면');
      for (const t of ['느낌', '앎', '일지', '판단']) await p.click(`[data-tab="${t}"]`), await look(t);
      await p.click('#next');
      await look('고름');
      await p.click('#day');
      await look('하루 고르기');
      await p.click('#close');
      await p.click('#help');
      await look('읽는 법');
      await p.click('#close');
      if (!(await p.evaluate(async () => (await factsOf(0), !!D.facts)))) continue;
      await p.click('#all');
      await look('물건 모두');
      if (await p.$('.bunch summary')) await p.click('.bunch summary'), await look('펴서 고르기');
      await p.click('#close');
      for (const id of await p.evaluate(() => ['me', 'sky', landAt(0, 0), ...new Map(world(T).map((o) => [o.kind, o.id])).values()])) {
        await p.evaluate((id) => (OPEN.clear(), openThing(id)), id);
        await look('물건');
        await p.evaluate(() => { for (let k = 0; k < 4; k++) document.querySelectorAll('.fold[aria-expanded=false]').forEach((f) => OPEN.add(f.dataset.fold)), show(1); });
        await look('물건을 다 폄');
      }
      /* 지도를 누르면 무엇이든 열린다 */ await p.evaluate(() => (OPEN.clear(), shutThing()));
      const box = await p.locator('#map').boundingBox();
      await p.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.5);
      if (!(await p.evaluate(() => OBJ !== null || document.getElementById('sheet').classList.contains('on')))) bad.add(`${w}x${h} 지도를 눌러도 아무것도 안 열림`);
      await p.context().close();
    }
    const f = await (await page(390, 844)).evaluate(FULL);
    f.miss.forEach((s) => bad.add(s));
    return { ...f, bad: [...bad], ready: times.sort((x, y) => x - y)[1] };
  } finally {
    await b.close();
  }
};
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const o = await check(process.argv[2]);
  console.log(`하루 ${o.days}개 · 누른 것 ${o.seen}번 · 줄 ${o.rows}개 · 여는 데 ${o.ready}ms · 잘못 ${o.bad.length}`);
  for (const s of o.bad.slice(0, 20)) console.log('  ' + s);
  process.exit(o.bad.length ? 1 : 0);
}
