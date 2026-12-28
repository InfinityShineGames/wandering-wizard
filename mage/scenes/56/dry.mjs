// 끓어 마르는 솥: 물이 다 마르는 그 분에 세계가 서나. node scenes/56/dry.mjs
import { scene } from '../../engine/test/kit4.js';
for (const kg of [0.05, 0.1, 0.2, 0.3, 0.5, 1, 2, 4]) for (const what of ['물', '국']) {
  const w = scene([{ kind: '가지', n: 4, at: { p: [0, 0, 0] } }, { kind: '솥', at: { p: [0, 0.17, 0] } }, { kind: what, n: kg, at: { in: 1 } }], { sky: '맑음', light: [['가지', 0]] });
  let m = 0, last = kg, err = '', c = '';
  try { for (; m < 150; m++) { const o = w.find(what); if (!o) break; last = o.n; c = `겉 ${o.s.heat?.toFixed(1)} 속 ${o.s.core?.toFixed(1)}`; w.run(60); } } catch (e) { err = '멈춤: ' + e.message + ' ' + (e.stack.match(/2-law\/\w+\.js:\d+/) ?? ''); }
  console.log(what, kg, 'kg', m + '분째', '그 앞 분에', last.toFixed(3) + 'kg', c, err || (w.find(what) ? '남음' : '다 마름, 서지 않음'));
}
