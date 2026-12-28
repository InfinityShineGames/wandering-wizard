// 검토 68: 같은 초 같은 점을 둘이 치면. 흙이 먹은 몫(blows.spend)과 남은 몫. node scenes/68/drive.mjs
// 짐작(돌리기 앞): 같은 점의 두 부딪힘은 서로의 몫까지 깎인다. 점이 1mm 다르면 저마다 깎인다
import { scene } from '../../engine/test/kit4.js';
import { steady } from '../../engine/test/skies.js';
const kinds = { 말뚝: { mat: '나무', parts: [{ rod: [[0, 0, 0], [0, 1, 0]], r: 0.04 }] } };
const run = (name, H) => {
  const w = scene([{ kind: '말뚝', at: { p: [0, -0.2, 0] } }], { more: { kinds, top: { start: 36000, sky: steady({ wind: 0 }) } } }), k = w.find('말뚝').k, { own, sub } = w.bench;
  w.run(5);
  const spend = own.blows.do.spend, log = [];
  own.blows.do.spend = (...a) => { const b = own.blows.read.all().map((x) => x.J); spend(...a); log.push([b.map((v) => +v.toFixed(1)), '→', own.blows.read.all().map((x) => +x.J.toFixed(1))].flat().join(' ')); };
  const y = own.things.read.at(k, 0).p[1];
  sub.submit(H.map(([J, x]) => ['blows.put', { on: k, p: [x, 0.8, 0], dir: [0, -1, 0], J, P: Math.sqrt(2 * J * 2), E: J, round: 0.05, hard: 3e8, foot: 0.004 }]), 0);
  try { w.run(1); console.log(name, '들어간 깊이(cm)', ((y - own.things.read.at(k, 0).p[1]) * 100).toFixed(2), '남은 세기(J)', log.join('  |  ')); } catch (e) { console.log(name, '멈춤', e.message.slice(0, 160)); }
};
run('하나 200J', [[200, 0]]);
run('둘 200J씩 · 같은 점', [[200, 0], [200, 0]]);
run('둘 200J씩 · 1mm 다른 점', [[200, 0], [200, 0.001]]);
run('셋 200J씩 · 같은 점', [[200, 0], [200, 0], [200, 0]]);
