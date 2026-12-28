// 검토 67: 누운 몸 위에 얹은 것은 일어서면 어디로 가나. node scenes/67/lap.mjs   앞 판: R67_ENGINE=<그 판의 engine 폴더> 를 앞에
// 짐작(돌리기 앞): 일어서면 흘러내려 그 자리에 남는다. 가벼우나 무거우나, 담겼으나 비었으나 같다. 그 위에 누우려 하면 안 될 뿐 세계가 서지는 않는다
const E = process.env.R67_ENGINE ?? new URL('../../engine', import.meta.url).pathname;
const { scene } = await import(E + '/test/kit4.js');
const { man, rest, grip, pose, go } = await import(E + '/test/kit.js');
const box = (h, mat) => ({ mat, parts: [{ block: [0, h[1], 0], h }] });
const kinds = { 널: box([0.3, 0.01, 0.2], '나무'), 돌판: box([0.12, 0.05, 0.12], '돌'), 천토막: box([0.2, 0.01, 0.2], '천') };
const lay = (p) => ({ act: { do: 'join', how: 'lay', what: { hand: 0 }, to: { p } }, for: 20 });
const r = (p) => p.map((v) => +v.toFixed(2)).join(' ');
for (const [name, kind, water, again] of [['빈 양동이', '양동이', 0], ['물 9kg 양동이', '양동이', 9], ['널', '널', 0], ['돌', '돌판', 0], ['천', '천토막', 0], ['물 9kg 양동이, 그 위에 눕기', '양동이', 9, 1], ['널, 그 위에 눕기', '널', 0, 1]]) {
  const w = scene([{ kind, at: { p: [0.5, 0, 0] } }, ...(water ? [{ kind: '물', n: water, at: { in: 0 } }] : [])], { more: { kinds }, people: [man(1, [0, 0, 0], { body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5 } })], plans: { 1: [[pose('stand'), grip([0.5, 0, 0], kind, 1), pose('lie'), lay([0, 0.3, 0.1]), rest(60), pose('stand'), rest(30), go([0, 0, 0], [3, 0, 0], [3, 0, 3]), rest(60), ...(again ? [{ act: { do: 'pose', pose: 'lie', at: [2.9, 0.36, 2.9] }, for: 5 }] : []), rest(1e6)]] } });
  const o = w.find(kind), k = w.k(1);
  const at = () => { const q = w.T.of(o.k); return `${w.T.pose(k)} (${r(w.T.at(k, w.own.time.read.now()).p)}) | ${kind} (${r(w.T.at(o.k, w.own.time.read.now()).p)})${q.at.on === k ? ' 몸 위' : q.at.hand ? ' 손' : ''}`; };
  const L = [];
  try { for (const s of [40, 60, 30, 60, 60, 600]) { w.run(s); L.push(at()); } } catch (e) { L.push('멈춤: ' + e.message.slice(0, 160)); }
  console.log(name + '\n   ' + L.join('\n   '));
}
