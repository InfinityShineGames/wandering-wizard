// 71-6: 기슭에 걸쳐 반쯤 물에 뜬 것이 멎나. node scenes/71/bank.mjs [engine 폴더]
const E = process.argv[2] ?? new URL('../../engine', import.meta.url).pathname;
const { scene, ground } = await import(E + '/test/kit4.js'), { load } = await import(E + '/0-land/load.js');
const { known: K, truth: B } = load('brook');
const run = (name, kind, p, q, { cm = 55, salt, more = {} } = {}) => {
  const w = scene([{ kind, at: { p, q } }], { salt, ground: ground((x) => (x > 5 && x < 7 ? -60 : 0), (x) => (x > 5 && x < 7 ? cm : 0)), more: { kinds: { 마: K.kinds.마, 양동이: K.kinds.양동이, ...more }, truth: { 마: B.kinds.마, 양동이: B.kinds.양동이 } } }), T = w.own.things.read;
  let go = 0;
  for (let i = 0; i < 60; i++) { w.run(1); for (const o of T.all()) if (o.at.go) go++; }
  const o = T.all().find((x) => x.kind === kind);
  console.log(name, '60초 가운데 구른 초', go, '자리', T.at(o.k, 60).p.map((v) => v.toFixed(3)).join());
};
const yam = [[4.98892, -0.04132, 0.20472], [-0.648034, -0.100483, -0.745695, -0.117875]], pail = [[4.88919, -0.04535, 0.71874], [0.390516, 0.787563, 0.372821, -0.297063]];
run('마', '마', ...yam);
run('마, 물이 없음', '마', ...yam, { cm: 0 });
run('마, 물이 얕음(30cm)', '마', ...yam, { cm: 30 });
run('마, 번호를 바꿈', '마', ...yam, { salt: 7 });
run('같은 자리의 나뭇가지', '가지', ...yam);
run('같은 자리의 돌', '돌', ...yam);
run('엎어진 양동이', '양동이', ...pail);
run('나뭇가지, 기슭에 비스듬히', '가지', [4.8603, 0.0347, -4.35], [0.532, 0.466, 0.466, 0.532]);
