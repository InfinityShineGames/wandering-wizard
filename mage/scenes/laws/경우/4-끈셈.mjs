// 엔진이 아니다. 감은 끈의 균형을 손으로 푼 식(오일러 · 아이텔바인)을 때마다 이어 센 것이다. 「끈이 천천히 미끄러지다 멎나」(경1-6)를 가리려고 만들었다. node scenes/laws/경우/4-끈셈.mjs
// 무는 힘 T0(N): 매듭이 꼬리를 무는 힘. 감은 각은 꼬리가 다 빠지기 앞까지 그대로다. 꼬리의 길이 tail(m)
const run = ({ n, mu, kg, T0 = 5, tail = 1, v0 = 0, floor = Infinity, R = 0.06 }) => {
  const g = 9.8, dt = 1e-3; let v = v0, s = 0, t = 0;
  for (; t < 600; t += dt) {
    const th = 2 * Math.PI * n * Math.min(1, Math.max(0, (tail + 2 * Math.PI * R * n - s) / (2 * Math.PI * R * n))), hold = s < tail ? T0 * Math.exp(mu * th) : T0 * 0;
    if (v <= 0 && hold >= kg * g) break;
    v = Math.max(0, v + (g - hold / kg) * dt); s += v * dt;
    if (s >= floor) return `${floor}m 미끄러져 땅에 닿아 멎음(${t.toFixed(1)}초)`;
    if (s >= tail + 2 * Math.PI * R * n) return `${t.toFixed(1)}초에 다 풀림(${s.toFixed(2)}m)`;
  }
  return s < 1e-6 ? '버팀(0m)' : `${s.toFixed(3)}m 미끄러지고 멎음(${t.toFixed(2)}초)`;
};
const mu = 0.65, wet = 0.33;
for (const n of [1, 2]) { const cap = 5 * Math.exp(mu * 2 * Math.PI * n) / 9.8; console.log(`${n}번 감음, 마른 끈. 버티는 무게 ${cap.toFixed(0)}kg`); for (const f of [0.5, 0.99, 1.01, 1.05, 1.2, 2]) console.log('   그 ', f, '배:', run({ n, mu, kg: cap * f })); }
const c = 5 * Math.exp(wet * 2 * Math.PI) / 9.8; console.log(`1번 감음, 젖은 끈. 버티는 무게 ${c.toFixed(1)}kg | 마른 끈이 버티던 20kg:`, run({ n: 1, mu: wet, kg: 20 }));
const cap = 5 * Math.exp(mu * 2 * Math.PI) / 9.8; console.log('툭 당겨진 것(처음 1m/s), 버티는 무게의 0.8배:', run({ n: 1, mu, kg: cap * 0.8, v0: 1 }), '| 0.5배:', run({ n: 1, mu, kg: cap * 0.5, v0: 1 }));
console.log('넘는 무게 1.05배인데 0.3m 밑이 땅:', run({ n: 1, mu, kg: cap * 1.05, floor: 0.3 }));
