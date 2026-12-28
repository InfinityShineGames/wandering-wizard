// 불 곁의 잠자리, 밤이 추워지더라: 나뭇가지와 재를 번갈아 쥔다. node r34/twist.mjs [엔진]
const E = process.argv[2] ?? 'engine', { eve, tale } = await import(new URL('../' + E + '/test/lives.js', import.meta.url).href.replace('/r34/../', '/'));
const chill = (l) => l.body.forEach((r) => r.pose && r.sky === '밤' && (r.l.find((x) => x.what === 'cold').rate = 6));
const w = eve(chill, { bed: [-0.3, 0, -1.5], H: 0.0003 });
let last = '', k = 0;
for (let i = 0; i < +(process.argv[3] ?? 2400); i++) {
  w.run(1);
  const m = w.mind(1), s = JSON.stringify([m.doing?.what, m.doing?.key, m.doing?.acts?.map((a) => [a.act.do, a.act.how, a.act.what?.like ?? a.act.what?.hand, a.act.pose, a.act.to?.p?.map((v) => +v.toFixed(2))].filter((x) => x !== undefined))]);
  if (s !== last && k++ < 60) console.log(m.t - 72000, s.slice(0, 260), '추위', m.self.g.cold.toFixed(1), '손', m.self.hands.map((h) => h.like + (h.n ?? 1)).join());
  last = s;
}
console.log(JSON.stringify(tale(w).n));
