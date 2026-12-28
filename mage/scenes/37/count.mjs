// 겪어 재기의 판 수와, 거꾸로 한 번 이을 때의 갈래 수를 센다
import { load } from '../../engine/0-land/load.js';
for (const l of ['brook', 'sky']) {
  const { known: K, truth: B } = load(l), N = Object.keys(K.kinds), m = (n) => B.mats[K.kinds[n].mat] ?? {};
  const st = N.map((n) => 1 + (m(n).sip ? 1 : 0) + (m(n).crit ? 2 : 0)), S = st.reduce((a, b) => a + b, 0) + 1, burn = N.filter((n) => m(n).crit), act = burn.length * 2 + N.filter((n) => K.kinds[n].flows).length + 1;
  const all = S * S * 7 * 4, live = (S * S - (S - act) ** 2) * 7 * 4;
  const mats = new Set(N.map((n) => K.kinds[n].mat)), Sm = [...mats].reduce((a, x) => { const q = B.mats[x] ?? {}; return a + 1 + (q.sip ? 1 : 0) + (q.crit ? 2 : 0); }, 1);
  console.log(l, '종류', N.length, '바탕(종류×처음 모습)', S, '| 판', all, '| 불·흐르는 것·몸이 하나는 든 판', live, '| 재질로 묶으면 재질', mats.size, '바탕', Sm, '판', Sm * Sm * 28);
  console.log('  한 판 0.45초(두 시간)면 시간', Math.round(all * 0.45 / 3600), Math.round(live * 0.45 / 3600), (Sm * Sm * 28 * 0.45 / 3600).toFixed(1));
  // 「내가 불꽃 곁이면 덜 춥다」 줄의 수: 타는 종류 × 떨어짐 셋
  console.log('  추위를 푸는 줄(타는 종류 × 거리 3)', burn.length * 3, ' 불을 붙이는 줄(타는 것 × 불꽃·숯 × 마름·젖음 × 놓임 5)', burn.length * burn.length * 2 * 2 * 5);
}
