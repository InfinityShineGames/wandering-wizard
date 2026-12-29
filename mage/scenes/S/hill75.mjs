// 비탈(hill)이 75분 뒤 느려지던 것(2026-12-29). 80분을 살리며 5분마다의 CPU(초)와 판단 횟수, 가장 많이 고른 이를 찍는다. node scenes/S/hill75.mjs [땅] [끝 분] [처음 분]
// 고치기 앞(7d554970): 75 ~ 80분 CPU 19.4초 · 판단 298번(한 사람이 186번). 온 땅을 곧바로 세우므로 이 기계에서는 줄 밖에서 돈다(20초쯤). MAGE=<딴 판의 mage>
const M = process.env.MAGE ?? new URL('../..', import.meta.url).pathname;
const { load } = await import(M + '/engine/0-land/load.js'),
  { build } = await import(M + '/engine/3-run/build.js');
const [name = 'hill', end = 80, from = 70] = process.argv.slice(2),
  w = build(load(name)),
  n = new Map(),
  cpu = () => process.cpuUsage().user / 1e6;
for (const [k, m] of w.bench.minds) {
  const judge = m.judge;
  m.judge = () => (n.set(k, (n.get(k) ?? 0) + 1), judge());
}
let c = cpu();
w.run(from * 60);
console.log(`${name} 처음 ${from}분 CPU ${(cpu() - c).toFixed(1)}초`);
for (let t = +from; t < +end; t += 5) {
  n.clear();
  c = cpu();
  w.run(300);
  const most = [...n].sort((a, b) => b[1] - a[1])[0];
  console.log(`${t} ~ ${t + 5}분 CPU ${(cpu() - c).toFixed(1)}초 · 판단 ${[...n.values()].reduce((s, v) => s + v, 0)}번 · 가장 많이 고른 이 ${most ? w.bench.own.bodies.read.of(most[0]).key + ' ' + most[1] + '번' : '없음'}`);
}
