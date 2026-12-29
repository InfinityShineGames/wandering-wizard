// 검토 71 H: 밤에 깰 때마다 하루치가 새로 배나. 진짜 마음에 낮의 일을 건네고, 몸을 재웠다 깨운다. MAGE=<H 의 mage> node scenes/71/wake.mjs
const root = process.env.MAGE ?? decodeURIComponent(new URL('../..', import.meta.url).pathname).replace(/\/$/, '');
const { yard } = await import(root + '/scenes/tmp/kit.mjs');
const { tell } = await import(root + '/engine/2-mind/bent.js');
for (const n of [1, 3, 6]) {
  const w = yard({ H: 0, h: 21, n: 6, who: { clad: [{ kind: '옷' }] } }), k = w.k(1), me = () => w.bench.minds.get(k).save(), D = w.own.bodies.do, now = w.own.time.read.now;
  w.run(5); let up = 0;
  for (let i = 0; i < n; i++) { tell(me(), '겁', 22500 / n, 0); D.sleep(k, now()); w.run(900); D.wake(k, now()); w.run(120); }
  console.log(`낮에 겪은 것 열 날치를 ${n}번에 나눠, ${n}번 깸: 겁 ${me().nature.겁} 쌓인 것 ${JSON.stringify(me().bent.겁)}`);
}
