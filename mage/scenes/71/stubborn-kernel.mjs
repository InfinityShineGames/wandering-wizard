// 검토 71 F × H: 한결같이 배고파지는 열흘에 「지난번과 같은 쪽으로 또 고쳤나」가 어떻게 쌓이나. 까닭을 가르려고 느낌의 눈금만 바꾼다
// node scenes/71/stubborn-kernel.mjs <합친 mage 폴더>. H 의 heed 를 그대로 부르고, 적힌 것(marks 의 fix)만 센다
const root = process.argv[2] ?? '/tmp/r71/all/mage', E = root + '/engine/';
const { credit } = await import(E + '2-mind/credit.js'), { feel } = await import(E + '0-kernel/gist.js'), { born, even, heed } = await import(E + '2-mind/bent.js');
const run = (see, rate, know) => {
  const m = { nature: even({}), self: { g: { hunger: 0 } }, know: {} }; born(m);
  let h = 0, b = know, n = 200, one = 1, was = null, at = 0, same = 0, turn = 0; const idle = { hunger: [rate, 0] };
  for (let i = 0; i < 14400; i++) {
    h += rate / 60; if (h >= 76) { h = 0; was = null; }
    const now = see(h); if (was === null) { was = now; at = i; continue; }
    const x = (i - at) / 60; if (!(x > 0)) continue;
    const L = [{ key: 'l stand', x, b: { hunger: b }, one, n: { hunger: n } }], o = { h: x, idle, doubt: 0.5 }, c = credit(L, { hunger: was }, { hunger: now }, o);
    if (!c.shock && x < 1) continue;
    heed(m, L, c, { hunger: was }, { hunger: now }, x * 3600, o);
    for (const [, , v] of c.know) b = Math.round(v * 100) / 100; ({ one } = c.seen.l ?? c.seen['l stand']); n = c.seen['l stand'].n.hunger; was = now; at = i;
  }
  for (const k of m.marks) for (const [, , , again] of k.fix) again > 0 ? same++ : again < 0 && turn++;
  return `또 같은 쪽 ${same} 거꾸로 ${turn}`;
};
for (const rate of [2.3, 6]) for (const know of [rate, 0]) console.log(`참 ${rate} 처음 앎 ${know} | 0.1까지: ${run((v) => Math.round(v * 10) / 10, rate, know)} | 여덟 칸: ${run(feel, rate, know)}`);
