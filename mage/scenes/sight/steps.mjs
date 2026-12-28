// 여덟 칸으로 느끼는 사람이 배우는 것을 깨 보기. node scenes/sight/steps.mjs [mage 폴더]
// 한결같이 느는 것 · 틀리게 알던 것 · 칸의 경계를 오가는 것 · 한 번에 두 칸 뛰는 것
import path from 'node:path';
const E = path.resolve(process.argv[2] ?? new URL('../..', import.meta.url).pathname) + '/engine/',
  { credit, shocked } = await import(E + '2-mind/credit.js'),
  { feel } = await import(E + '0-kernel/gist.js'),
  exact = (v) => Math.round(v * 10) / 10;
// 한 시간에 rate 점씩 느는 느낌. b 처음 앎, n 겪은 셈. 76에 닿으면 풀려 0이 된다. 날마다의 믿음
const live = (see, rate, b, n, days = 10) => {
  let h = 0, one = 1, was = null, at = 0, jolts = 0;
  const idle = { hunger: [rate, 0] }, B = [];
  for (let i = 0; i < days * 1440; i++) {
    h += rate / 60;
    if (h >= 76) (h = 0), (was = null);
    const now = see(h);
    if (was === null) { was = now; at = i; continue; }
    const x = (i - at) / 60;
    if (!(x > 0)) continue;
    const c = credit([{ key: 'l', x, b: { hunger: b }, one, n: { hunger: n } }], { hunger: was }, { hunger: now }, { h: x, idle, doubt: 0.5 });
    if (c.shock || x >= 1) {
      if (c.shock) jolts++;
      for (const [, , v] of c.know) b = Math.round(v * 100) / 100;
      ({ one } = c.seen.l); n = c.seen.l.n.hunger; was = now; at = i;
    }
    if (i % 1440 === 1439) B.push(b);
  }
  return `놀람 ${jolts} · 날마다의 믿음 ${B.map((v) => v.toFixed(1)).join(' ')}`;
};
for (const [t, rate, b, n] of [['바르게 많이 앎', 2.3, 2.3, 200], ['거꾸로 많이 앎', 2.3, -2, 200], ['안 는다고 조금 앎', 2.3, 0, 2], ['안 는다고 많이 앎', 6, 0, 200], ['바르게 앎, 느림', 0.5, 0.5, 200]]) for (const [m, see] of [['0.1까지', exact], ['여덟 칸', feel]]) console.log(`${t}(참 ${rate}) | ${m} | ${live(see, rate, b, n)}`);
const once = (a, b, sec = 60) => shocked([{ key: 'l', x: sec / 3600, b: { cold: 0 }, one: 1, n: { cold: 200 } }], { cold: feel(a) }, { cold: feel(b) }, { h: sec / 3600, idle: { cold: [1, 1] }, doubt: 0.5 });
console.log('1분에 18.7 → 18.8(한 칸):', once(18.7, 18.8), '· 20 → 45(두 칸):', once(20, 45), '· 6.3 → 81(여섯 칸):', once(6.3, 81), '· 20 → 24(같은 칸):', once(20, 24));
