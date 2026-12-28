// 5-3 의 값을 글 그대로 지어 본다. 몸의 빠르기는 2-law/live.js 와 chill.js 의 식을 옮긴 것(60kg 어른)
// 상태 g, 동안(분)마다 act: 'walk' 'sit' 'stand' 'sleep'. 값의 단위: 못 견디는 만큼(0~100) × 분
export const press = (v) => (v <= 18 ? 0 : ((v - 18) / 82) ** 2 * 100);
const cl = (x, a, b) => Math.max(a, Math.min(b, x));
export const SIP = 45; // 물 1L 에 목마름이 주는 만큼. main 에서 자료 값으로 덮는다
export const step = (g, act, env = {}, m = 1) => {
  const sl = act === 'sleep', a = act === 'walk' ? 1 : 0,
    air = env.air ?? 1, T = env.T ?? 12, wind = env.wind ?? 0, wet = env.wet ?? 0, q = env.q ?? 0,
    cold = (0.03 + 0.005 * Math.max(0, 22 - T) + 0.05 * cl((wind - 4.5) / 4.5, 0, 1.5)) * (air < 0.3 ? 0 : air) + wet * (0.18 + 0.1 * air) - (sl ? 0.12 : 0) - (a ? 0.14 : 0) - 0.1 - q * 0.006,
    d = { hunger: sl ? 0.044 : 0.068 + 0.014 * a, thirst: sl ? 0.036 : 0.088, tired: sl ? -0.172 : a ? 0.071 : act === 'stand' ? 0.02 : -0.05, sleepy: sl ? -g.sleepy / 252 : (100 - g.sleepy) / 1092, cold };
  const n = { ...g };
  for (const k in d) n[k] = cl(g[k] + d[k] * m, 0, 100);
  return n;
};
export const pain = (g) => press(g.hunger) + press(g.thirst) + press(g.tired) + press(g.cold) + press(g.sleepy * 45 / 67);
// plan: [{ act, min, env, then: g=>g }] 끝난 뒤는 rest 로 H 까지. w(t) 무게
export const area = (g, plan, H, { w = () => 1, rest = 'sit', env = {}, policy } = {}) => {
  let A = 0, t = 0, s = { ...g }, steps = 0;
  const run = (act, min, e) => { for (let left = min; left > 1e-9 && t < H; ) { const m = Math.min(1, left, H - t); s = step(s, act, e ?? env, m); A += pain(s) * m * w(t); t += m; left -= m; steps++; } };
  for (const p of plan) { run(p.act, p.min, p.env); if (p.then) s = p.then(s); }
  while (t < H) { const p = policy?.(s, t); if (p) { for (const q of p) { run(q.act, q.min, q.env); if (q.then) s = q.then(s); } } else run(rest, 1); }
  return { A, g: s, steps };
};
