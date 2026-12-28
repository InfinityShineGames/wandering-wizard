// 검토 69(대원칙) 3의 짝: 때가 탄 사람이 밤에 다니던 데를 도는 때. node scenes/69/tour.mjs [엔진 폴더의 부모]
// 배도 목도 안 마르고 안 졸리고 안 추운 사람, 때만 40. 짐작: 한 번 다 돌고 나면 꼭 3600초 뒤에 또 돈다
const HOME = process.argv[2] ?? new URL('../..', import.meta.url).pathname;
const { yard } = await import(HOME + '/scenes/tmp/kit.mjs');
const w = yard({ n: 6, x: 5, h: 10, H: 0, food: ['마'], who: { p: [0, 0, 0], body: { hunger: 0, thirst: 0, tired: 0, sleepy: 0, dirt: 40 }, at: { bed: 0, dir: [0, 1] }, nature: {} } }), k = w.k(1), M = w.bench.minds.get(k), t0 = w.own.time.read.now();
{ const m = structuredClone(M.save()); m.places = [[-4, 0, -4], [4, 0, -4], [4, 0, 4], [-4, 0, 4]].map((p) => ({ p, r: 0, t: t0 })); m.been = {}; M.load(m); }
let was = null; const L = [];
for (let i = 0; i < +(process.argv[3] ?? 200); i++) {
  w.run(60);
  for (const l of w.own.ledger.read.lines()) if (l.t > (was ?? 0) && l.why && l.acts) { L.push([Math.round((l.t - t0) / 60), l.why, JSON.stringify(l.acts).includes('"for":5') ? '둘러봄' : '']); was = l.t; }
}
console.log(L.map((x) => x.join(' ')).join(' | '));
const m = M.save(); console.log('다닌 때(분)', Object.values(m.been).map((t) => Math.round((t - t0) / 60)).join(' '), '| 때', w.own.bodies.read.of(k).g.dirt);
