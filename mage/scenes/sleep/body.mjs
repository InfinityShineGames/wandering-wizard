// 몸만 있는 작은 세계에서 하룻밤과 나흘을 재운다. node scenes/sleep/body.mjs [밤|굶은몸]
const part = process.argv[2];
// 옷 입은 어른이 21시에 졸음 60으로 눕는다. 덮은 것과 밤공기만 바꾼다
const { man, rest } = await import('../../engine/test/kit.js'), { scene } = await import('../../engine/test/kit4.js'), { NAMES, steady } = await import('../../engine/test/skies.js');
const box = (mat, h, x = {}) => ({ mat, parts: [{ block: [0, h[1], 0], h }], ...x }), kinds = { 짚더미: box('마른풀', [0.7, 0.1, 0.95], { fill: 0.15 }), 이불: box('천', [0.7, 0.03, 0.95], { fill: 0.2 }) };
if (part !== '굶은몸') for (const night of [10, 16, 22]) for (const [name, clad, cover, bed] of [['맨몸에 가까움(옷 하나)', 1], ['옷 둘', 2], ['옷 하나 + 이불', 1, 1], ['짚 위 + 이불', 1, 1, 1]]) {
  const y = bed ? 0.2 : 0, w = scene(bed ? [{ kind: '짚더미', at: { p: [0, 0, 0] } }] : [], { people: [man(1, [0, y, 0], { at: { p: [0, y, 0], dir: [0, 1], pose: 'lie' }, body: { hunger: 5, thirst: 5, tired: 20, sleepy: 60, gut: 0, cold: 0 }, clad: Array.from({ length: clad }, () => ({ kind: '옷' })) })], plans: { 1: [[rest(1e7)]] }, more: { kinds, top: { start: 21 * 3600, sky: steady({ ...NAMES['맑음'], air: { day: night + 8, night } }) } } }), k = w.own.bodies.read.all()[0].k;
  if (cover) w.own.things.do.gain({ kind: '이불', n: 1, s: {} }, { on: k, p: [0, w.own.things.read.form(k).hi[1], 0] }, 999);
  let first = null, sum = 0, at = null, mid = 0;
  for (let i = 1; i <= 132; i++) { w.run(300); const b = w.own.bodies.read.of(k); if (b.asleep) sum += 1 / 12, mid = Math.max(mid, b.g.cold); else if (sum && !first) first = 21 + i / 12, at = [b.g.sleepy, b.g.cold, b.g.hunger, b.g.full].map((v) => Math.round(v)); }
  console.log(`밤 ${night}도 ${name}: 처음 깬 때 ${first ? (first % 24).toFixed(1) : '아침 8시까지 안 깸'} [졸음 추위 허기 변] ${at} · 자는 동안 가장 추웠던 것 ${Math.round(mid)} · 아침 8시까지 잔 시간 ${sum.toFixed(1)}`);
}
// 먹지도 마시지도 못한 몸이 맨땅에 누워 있다. 언제 들고 언제 깨나
if (part !== '밤') {
  const w = scene([], { people: [man(1, [0, 0, 0], { at: { p: [0, 0, 0], dir: [0, 1], pose: 'lie' }, body: { hunger: 100, thirst: 100, tired: 20, sleepy: 60, gut: 0 }, clad: [{ kind: '옷' }, { kind: '옷' }] })], plans: { 1: [[rest(1e7)]] }, more: { top: { start: 20 * 3600, sky: steady({ ...NAMES['맑음'], air: { day: 18, night: 16 } }) } } }), k = w.own.bodies.read.all()[0].k, L = [];
  let was = false, sum = 0;
  for (let i = 1; i <= 96 * 12; i++) { w.run(300); const b = w.own.bodies.read.of(k), sl = !!b.asleep; if (!b.alive) { L.push('숨짐 ' + b.how); break; } if (sl) sum += 1 / 12; if (sl !== was) L.push(`${(20 + i / 12) / 24 | 0}일 ${((20 + i / 12) % 24).toFixed(1)}시 ${sl ? '잠' : '깸'} 졸음 ${b.g.sleepy.toFixed(0)}`); was = sl; }
  console.log('굶고 마른 몸 나흘 동안 잔 시간 ' + sum.toFixed(1) + '\n  ' + L.join('\n  '));
}
