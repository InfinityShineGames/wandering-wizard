// 침대 가장자리 열두 군데에 진짜 마음을 세운다: 발을 떼기까지 몇 초, 헛디딘 가기 몇. node scenes/82/rim.mjs
import { yard } from '../tmp/kit.mjs';
const R = [];
for (const [x, z] of [[0, 0.895], [0.2, 0.895], [-0.2, 0.895], [0, -0.795], [0.3, -0.795], [-0.3, -0.795], [0.38, 0.05], [0.38, 0.6], [0.38, -0.6], [-0.38, 0.05], [-0.38, 0.6], [-0.38, -0.6]]) {
  const w = yard({ n: 6, food: ['익은 마'], h: 10, H: 0, who: { p: [-3 + x, 0.3, 2 + z], at: {}, nature: { 성미: 0.3 }, body: { hunger: 70 } } }), T = w.own.things.read, k = w.k(1), P = () => T.at(k, w.own.time.read.now()).p; const a = P(); let off = null;
  for (let s = 1; s <= 240 && off === null; s++) { w.run(1); const p = P(); if (Math.hypot(p[0] - a[0], p[2] - a[2]) > 0.6) off = s; }
  const D = w.did(1).filter((d) => d.do === 'go'); R.push([x, z, '뗀 초 ' + off, '못 뗌 ' + D.filter((d) => !d.moved && !d.cut).length + '/' + D.length].join(' '));
}
console.log(R.join('\n')); process.exit();
