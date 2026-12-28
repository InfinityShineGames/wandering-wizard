// 74-3: 살던 세계와 거기서 저장해 이은 세계가 같은 때에 읽는 둘레의 기온이 같나. node scenes/74/stale.mjs <땅> [engine 폴더]
const [land = 'hill', E = new URL('../../engine', import.meta.url).pathname] = process.argv.slice(2);
await import(E + '/test/line.js');
const { build } = await import(E + '/3-run/build.js'), { load } = await import(E + '/0-land/load.js'), L = load(land);
const w = build(L, { strict: true });
for (const m of [5, 1, 4]) {
  w.run(m * 60);
  const b = build(L, { strict: true, saved: JSON.parse(JSON.stringify(w.save())) }), T = w.bench.own.things.read.all(), at = (w, k) => w.bench.from.air(k).T;
  const D = T.map((o) => Math.abs(at(w, o.k) - at(b, o.k)));
  console.log(land, w.bench.own.time.read.now() % 86400, '물건', T.length, '둘레의 기온이 다른 것', D.filter((v) => v > 1e-9).length, '가장 크게', Math.max(...D).toFixed(3));
}
