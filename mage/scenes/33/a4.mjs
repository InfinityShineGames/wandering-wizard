import { go, sum, fine } from './s.js';
import { ground } from '../../engine/test/kit4.js';
const t0 = Date.now();
const wideX = (a, b, d) => { const I = (x, z) => x > a && x < b && Math.abs(z) < 6.5; return ground((x, z) => (I(x, z) ? -d : 0), (x, z) => (I(x, z) ? Math.max(0, d - 15) : 0)); };
// 무작위로 훑어 건지러 간 이가 죽는 때를 찾는다
let s = 7; const R = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
let N = 0, dead0 = 0, dead1 = 0, both = [], ways = {};
while ((Date.now() - t0) / 1000 < 45 && N < 160) {
  const T = Math.round(R() * 90), d = 150 + Math.round(R() * 150), age = [30, 30, 12, 70][Math.floor(R() * 4)], kg = 20 + Math.round(R() * 50), n = R() < 0.4 ? 2 : 1, 겁 = R(), 인정 = R(), sleepy = Math.round(R() * 60);
  const o = { gnd: wideX(-5, 7, d), x0: -3 + R() * 8, tired: 88 + R() * 10, hold: 300, v: { kg, mate: undefined }, mate: { mate: undefined, age, at: [-6, 0, R() * 4 - 2], body: { ...fine, tired: T, sleepy }, nature: { 겁, 인정 }, strong: age === 30 ? 12 : 8 }, sec: 700, more: n > 1 ? [{ home: 0, at: [-6.5, 0, 3], dir: [1, 0], nature: { 겁: R(), 인정: R() }, body: { ...fine, tired: Math.round(R() * 90) } }] : [] };
  let w; try { w = go(o); } catch (e) { console.log('ERR', JSON.stringify(o.mate), e.message.slice(0, 200)); N++; continue; }
  N++;
  const A = [0, 1, 2].slice(0, 1 + n).map((k) => !!w.own.bodies.read.of(w.k(k)).alive);
  if (!A[0]) dead0++;
  if (A.slice(1).some((v) => !v)) { dead1++; both.push(JSON.stringify({ T, d, age, kg, n, 겁: +겁.toFixed(2), 인정: +인정.toFixed(2), x0: +o.x0.toFixed(1) }) + ' ' + sum(w)); }
}
console.log({ N, dead0, dead1, sec: (Date.now() - t0) / 1000 });
console.log(both.slice(0, 6).join('\n'));
