// 때 묻은 몸이 자세와 담긴 데를 바꿔 가며 삼킨다. node scenes/B16/gulp.mjs [엔진 폴더]
const dir = process.argv[2] ?? new URL('../../', import.meta.url).pathname;
const { yard, one, live } = await import(dir + '/engine/test/yard.js');
let n0 = 0, bad = {};
for (const kind of ['오줌', '개울물', '뒷거름']) for (const pose of ['stand', 'sit', 'lie', 'kneel', 'crawl']) for (const dirt of [0, 40, 80]) for (const mode of ['쥔', '땅0', '땅.3', '땅.6', '고인 물', '항아리 속']) for (const kg of [0.05, 0.3, 2]) {
  n0++;
  const x = mode.startsWith('땅') ? +mode.slice(1) : 0.4, W = mode === '고인 물';
  if (W && kind !== '개울물') continue;
  try {
    const me = one(1, [0, 0, 0], { dir: [1, 0], at: { pose }, body: { dirt }, ...(mode === '쥔' ? { hand: [{ kind, n: kg }] } : {}) });
    const water = []; if (W) for (let a = -0.75; a < 1; a += 0.5) for (let b = -0.75; b < 1; b += 0.5) water.push([a, b, kg * 10]);
    const w = live(yard('brook', { people: [me], ...(W ? { water } : {}), first: mode === '쥔' || W ? [] : mode === '항아리 속' ? [{ kind: '양동이', at: { p: [x, 0, 0] } }, { kind, n: kg, at: { in: 0 } }] : [{ kind, n: kg, at: { p: [x, 0, 0] } }] }), { plans: { 1: [[...Array(4).fill({ act: { do: 'gulp', what: mode === '쥔' ? { hand: 0, like: kind } : { p: [x, W ? -0.1 : 0, 0], like: kind }, n: kg / 2 }, for: 7 }), { act: { do: 'rest' }, for: 99999 }]] } });
    const a = w.kg(); w.run(120);
    if (Math.abs(w.kg() - a) > 1e-9) throw new Error('어긋남 ' + (w.kg() - a));
  } catch (e) { const m = e.message.slice(0, 40) + '…' + e.message.slice(-30) + (e.stack.match(/2-law\/\w+\.js:\d+/)?.[0]); (bad[m] ??= []).push([kind, pose, dirt, mode, kg].join(' ')); }
}
console.log(n0); for (const m in bad) console.log(m, bad[m].length, bad[m].slice(0, 6).join(' / '));
