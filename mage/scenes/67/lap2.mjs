// 검토 67: 배 위에 얹은 양동이를 두고 일어서 걷는다. 얹은 데와 일어서는 데를 조금씩 바꾼다. node scenes/67/lap2.mjs [engine 폴더]
// 짐작(돌리기 앞): 어디에 얹었든, 어디로 한 걸음 옮기며 일어서든 양동이는 그 자리에 남는다
const E = process.argv[2] ?? new URL('../../engine', import.meta.url).pathname;
const { scene } = await import(E + '/test/kit4.js');
const { man, rest, grip, pose, go } = await import(E + '/test/kit.js');
const lay = (p) => ({ act: { do: 'join', how: 'lay', what: { hand: 0 }, to: { p } }, for: 20 });
let ride = 0, all = 0, stop = 0; const L = [];
for (const water of [9, 0]) for (const z of [-0.4, -0.15, 0.1, 0.4]) for (const x of [0, 0.25]) for (const night of [0]) for (const wait of [60, 0]) {
  const w = scene([{ kind: '양동이', at: { p: [0.5, 0, 0] } }, ...(water ? [{ kind: '물', n: water, at: { in: 0 } }] : [])], { people: [man(1, [0, 0, 0], { body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5 } })], plans: { 1: [[pose('stand'), grip([0.5, 0, 0], '양동이', 1), pose('lie'), lay([0, 0.3, z]), rest(night ? 847 : 30), pose('stand', x ? [x, 0, 0] : undefined), ...(wait ? [rest(wait)] : []), go([3, 0, 0], [3, 0, 3]), rest(1e6)]] } });
  const o = w.find('양동이'), k = w.k(1); let up = 0; all++;
  try { w.run(night ? 890 : 72); up = w.T.of(o.k).at.on === k; w.run(200); } catch (e) { stop++; L.push([water, z, x, night, e.message.slice(0, 80)]); continue; }
  const q = w.T.of(o.k), p = w.T.at(o.k, w.own.time.read.now()).p, m = w.T.at(k, w.own.time.read.now()).p;
  if (q.at.on === k && w.T.pose(k) === 'stand') { ride++; }
  L.push([`물 ${water}`, `얹은 z ${z}`, `옮긴 x ${x}`, `누워 쉰 초 ${night ? 847 : 30}`, `일어서서 걷기까지 ${wait}초`, w.T.pose(k), '사람 ' + m.map((v) => +v.toFixed(2)), '양동이 ' + p.map((v) => +v.toFixed(2)), q.at.on === k ? '따라왔다' : q.at.hand ? '손' : ''].join(' | '));
}
console.log(L.join('\n')); console.log(`따라온 것 ${ride}/${all}, 멈춤 ${stop}`);
