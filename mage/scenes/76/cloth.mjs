// 검토 76. 입은 옷에 불이 붙은 산 사람(마음이 산다): 아픔을 언제 얼마나 느끼고 언제 벗나. 느낌은 그 초에 센 것인가. node scenes/76/cloth.mjs
import { yard, line } from '../tmp/kit.mjs';
for (const at of [59, 30]) {
  const w = yard({ H: 0, h: 10, n: 4, who: { clad: [{ kind: '옷' }] } }); w.run(at); const k = w.k(1), B = () => w.own.bodies.read.of(k), T = w.own.things.read, c = T.worn(k)[0], t0 = w.own.time.read.now();
  w.bench.sub.submit([['things.turn', c.k, { heat: 400 - (c.s.heat ?? 0) }], ['fire.light', { k: c.k, t: t0 }]], 0); const R = []; let last = '';
  for (let i = 1; i <= 150; i++) { w.run(1); const s = `아픔 ${(100 * Math.max(0, ...Object.values(B().sear).map((x) => x.p))).toFixed(0)} 상처 ${Object.values(B().wounds).reduce((s, v) => s + v, 0).toFixed(0)} ${B().alive ? '' : '숨짐'} 입은 것 ${T.worn(k).length}`; if (s !== last) R.push(`${i}초 ${s}`), (last = s); }
  console.log(`정각에서 ${at}초에 불이 붙음: ${R.slice(0, 14).join(' | ')}\n   한 일 ${w.did(1).filter((x) => x.t === undefined || x.t >= t0).slice(0, 8).map((x) => x.do + (x.how ? '.' + x.how : '') + (x.act?.pose ?? '')).join(' ')}`);
}
