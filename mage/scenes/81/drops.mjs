// 볼일이 막 내려오는 초: 먹을 것 · 양 · 처음 찬 만큼 · 재는 사이를 마구 섞어 열다섯 시간. 서나, 무게가 맞나. node scenes/81/drops.mjs [판 수] [씨]
import { man, rest } from '../../engine/test/kit.js';
import { scene } from '../../engine/test/kit4.js';
import { K, B } from '../tmp/kit.mjs';
const [N = 60, S0 = 1] = process.argv.slice(2).map(Number);
const F = ['마', '익은 마', '물앵두', '재', '개울물', '뒷거름', '오줌', '흙', '돌'].filter((k) => K.kinds[k]), kinds = Object.fromEntries([...F, '양동이'].map((k) => [k, structuredClone(K.kinds[k])]));
let bad = 0, worst = 0; const t0 = Date.now();
for (let s = S0; s < S0 + N; s++) {
  let x = s * 7919 % 2147483647; const r = () => (x = (x * 48271) % 2147483647) / 2147483647;
  const kg = 4 + r() * 200, log = [];
  try {
    const w = scene([], { sky: { air: { day: 20, night: 20 }, wind: 0 }, more: { kinds, mats: structuredClone(K.mats), truth: B.kinds }, people: [man(1, [0, 0, 0], { at: { pose: 'sit' }, kg, tall: 0.55 + Math.cbrt(kg / 63) * 1.1, body: { hunger: r() * 90, thirst: r() * 90, tired: 5, sleepy: r() * 80, gut: r() * 100 } })], plans: { 1: [[rest(1e7)]] } }), k = w.k(1), T = w.own.things;
    for (let i = 0; i < 40; i++) {
      if (r() < 0.6) { const kind = F[Math.floor(r() * F.length)], n = 10 ** (-7 * r()) * (kind === '돌' ? 0.01 : 1); w.bench.sub.submit([['things.gain', { kind, n, s: { heat: 20 } }, { gut: k }, '담는다']], k); log.push(kind + n.toExponential(1)); }
      w.run([1, 7, 60, 61, 599, 1800][Math.floor(r() * 6)] * (1 + Math.floor(r() * 3)));
    }
    const lo = T.read.gut(k).filter((o) => !(o.n > 0) || !Number.isFinite(T.read.kg(o.k)));
    if (lo.length) { bad++; console.log(s, '이상한 양', JSON.stringify(lo).slice(0, 300)); }
  } catch (e) { bad++; console.log(s, 'kg', kg.toFixed(0), '!! 섰다', log.slice(-4).join(' '), e.stack.split('\n').slice(0, 4).join(' / ').slice(0, 420)); }
}
console.log('판', N, '선 것', bad, ((Date.now() - t0) / 1000).toFixed(0) + '초');
