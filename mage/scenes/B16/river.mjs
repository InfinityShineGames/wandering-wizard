// 강 마을을 처음부터 몇 분 살린다. 무게가 어긋나면 그 자리의 것을 적는다. node scenes/B16/river.mjs <땅> <분> [엔진 폴더]
const [, , n = 'river', min = '10', dir = new URL('../../', import.meta.url).pathname] = process.argv;
const at = (f) => import(dir + '/' + f);
const { pick } = await at('tools/village.mjs'), { build } = await at('engine/3-run/build.js'), { make: mindOf } = await at('engine/2-mind/mind.js'), { make: firstOf } = await at('engine/3-run/first.js');
const { land, ...from } = await pick(n), M = mindOf(land.known), F = firstOf({ ...land, mind: M });
const w = build(land, { ...from, strict: true, minds: { born: F, receive: M.receive, judge: M.judge } });
const T = w.bench.own.things.read, t0 = Date.now();
for (let s = 0; s < +min * 60; s += 5) {
  const was = new Map(T.all().map((o) => [o.k, o]));
  try { w.run(5); } catch (e) {
    console.log('섬', s, '초', e.message.slice(0, 1500), e.stack.split('\n').slice(1, 7).map((x) => x.trim().split('/').pop()).join(' < '));
    for (const k of new Set((e.message.match(/\d{6,}/g) ?? []).map(Number))) if (was.get(k)) console.log(k, JSON.stringify(was.get(k)).slice(0, 600), '\n지금', JSON.stringify(T.of(k))?.slice(0, 600));
    process.exit(1);
  }
  if (s % 60 === 0) console.log(s / 60, '분', ((Date.now() - t0) / 1000).toFixed(0) + '초');
}
