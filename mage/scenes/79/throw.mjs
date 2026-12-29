// 검토 79 · 2: 누운 어른이 배 위의 돌을 두고 일어선다. 돌이 0.1초마다 어디 있나. node scenes/79/throw.mjs [kg …]
import { live, box, man, body, all } from '../laws/경우/lib.mjs';
const { rest, pose } = await import('../../engine/test/kit.js');
for (const kg of process.argv.length > 2 ? process.argv.slice(2).map(Number) : [10, 30, 50]) {
  const w = live([{ kind: '돌덩이', at: { p: [0, 0.35, 0] } }], { kinds: { 돌덩이: box('돌', [0.2, 0.08, kg / 320]) }, people: [man(1, [0, 0, 0], { body, dir: [0, 1], at: { pose: 'lie' } })], plans: { 1: [[rest(2), pose('stand'), rest(1e6)]] } });
  const k = all(w, '돌덩이')[0].k, at = () => w.T.at(k, w.own.time.read.now()).p;
  let far = 0, hi = 0; const L = [];
  for (let s = 1; s <= 12; s++) { w.run(1); const p = at(); far = Math.max(far, Math.hypot(p[0], p[2])); hi = Math.max(hi, p[1]); L.push(p.map((v) => v.toFixed(1)).join('/')); }
  console.log(`${kg}kg 가장 멀리 ${far.toFixed(2)}m 가장 높이 ${hi.toFixed(2)}m 자세 ${w.own.things.read.pose(w.k(1))} · ${L.join(' ')}`);
}
