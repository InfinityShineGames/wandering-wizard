// 마음 없이 다리만: river의 열셋이 진짜 땅을 아무 데로나 줄곧 걷는다. 가장 빠른 몸과 한 초에 가장 많이 태운 것을 본다
// node scenes/E17/walks.mjs <땅> <몇 분>   ROOT=<딴 폴더의 mage>
const [land, N] = process.argv.slice(2), R = process.env.ROOT ?? new URL('../../', import.meta.url).pathname;
const { load } = await import(R + '/engine/0-land/load.js'), { build } = await import(R + '/engine/3-run/build.js');
let s = 7; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
const minds = { born: (q) => ({ key: q.key }), receive: (m, v) => { if (v.self) m.self = v.self; return { look: 0, think: !v.floor && !v.self?.act ? 1 : 0 }; }, judge: (m) => ({ acts: [{ act: { do: 'pose', pose: 'stand' } }, ...[0, 1, 2].map(() => ({ act: { do: 'go', path: [[24 * rnd() - 12, 0, 24 * rnd() - 12]], pace: 0.2 + 0.8 * rnd() } })), { act: { do: 'rest' }, for: 3 }], why: '걷는다' }) };
const w = build(load(land), { strict: true, minds }), B = w.bench.own.bodies.read, T = w.bench.own.things.read;
let fast = 0, steps = 0, up = 0, far = 0; const was = new Map();
for (let i = 0; i < +N * 60; i++) {
  try { w.run(1); } catch (e) { console.log(land, (i / 60).toFixed(1) + '분에 섬', e.message.slice(0, 300)); break; }
  for (const b of B.all()) { const a = T.of(b.k)?.at, p = T.at(b.k, w.bench.own.time.read.now()).p, q = was.get(b.k); if (q) ((up += Math.abs(p[1] - q[1])), (far += Math.hypot(p[0] - q[0], p[2] - q[2]))); was.set(b.k, p); if (a?.way && !a.falls && !a.floats) ((fast = Math.max(fast, a.v)), steps++); }
  if (i % 600 === 599) console.log(land, (i + 1) / 60 + '분', '가장 빠른 걸음', fast.toPrecision(4) + 'm/s', '걸은 사람초', steps, '간 길', Math.round(far) + 'm', '오르내림', Math.round(up) + 'm', '산 사람', B.all().filter((b) => b.alive).length);
}
