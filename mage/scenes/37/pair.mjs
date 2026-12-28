// 둘씩 놓고 재기. 겪는 사람의 눈(look)으로만 적는다. 때: 초
import { world, man, rest } from '../../engine/test/kit.js';
import { wild, ground } from '../../engine/test/kit4.js';
import { load } from '../../engine/0-land/load.js';
export const { known: K, truth: B } = load('brook');
export const pair = (name, first, S, { sky = null, lit = [], sec = 3600, step = 60, body = {}, at = [1.6, 0, 1.6], show, start, plan, x = {} } = {}) => {
  const w = world([man(1, at, { dir: [-1, -1], body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0, ...body } })], first, { 1: plan ?? Array.from({ length: Math.ceil(sec / step) + 5 }, () => [rest(step)]) }, { look: 1, ground: ground(), more: wild(sky, { kinds: K.kinds, truth: B.kinds, top: { first: S, ...(start ? { start } : {}) }, ...x }) });
  for (const [kind, n] of lit) w.own.fire.do.light({ k: w.T.all().filter((o) => o.kind === kind)[n].k, t: w.own.time.read.now() });
  const L = []; let was = null; const t0 = Date.now(); let t = 0;
  while (t < sec) { w.run(step); t += step;
    const v = w.log[1].findLast((q) => q.things); if (v) for (const o of v.things) if (o.like === undefined && o.i !== undefined) { o.like = first[o.i].kind; o.p = first[o.i].at.p; } const near = w.log[1].findLast((q) => q.self);
    const s = show(v, near, w); if (s !== was) { L.push(`${t}초 ${s}`); was = s; } w.log[1].length = 0; w.log[1].push(...[v, near].filter(Boolean)); }
  console.log(`■ ${name} [${Date.now() - t0}ms]`); for (const l of L.slice(0, 9)) console.log('   ', l); if (L.length > 9) console.log('    …', L.length, '줄. 끝', L.at(-1));
  return w;
};
const things = (...kinds) => (v) => v ? kinds.map((k) => k + ':' + (v.things.filter((o) => o.like === k).map((o) => JSON.stringify({ ...o.look })).join('+') || '안 보임')).join(' ') : '못 봄';
const br = { kind: '나뭇가지' }, P = (x, y = 0, z = 0) => ({ at: { p: [x, y, z] } });
const E = { s: { burnt: 0.8 } };
if (process.argv[2] === 'a') {
  const only = (n) => (v, _, w) => { const o = v?.things.filter((q) => q.like === '나뭇가지') ?? []; return o.map((q) => `x=${q.p[0]} lit${q.look?.lit ?? 0}`).join(' ') || '없음'; };
  for (const d of [0.12, 0.3, 0.5]) pair(`숯 곁 ${d}m 마른 가지`, [{ ...br, ...P(0) }, { ...br, ...P(d) }], [E, {}], { lit: [['나뭇가지', 0]], sec: 3600, step: 30, show: only() });
  pair('숯 곁 0.12m 젖은 가지', [{ ...br, ...P(0) }, { ...br, ...P(0.12) }], [E, { s: { wet: 1 } }], { lit: [['나뭇가지', 0]], sec: 7200, step: 60, show: only() });
  pair('숯 홀로', [{ ...br, ...P(0) }], [E], { lit: [['나뭇가지', 0]], sec: 5 * 3600, step: 300, show: only() });
}
if (process.argv[2] === 'b') {
  const f = things('나뭇가지', '재');
  pair('숯을 재 0.6kg 으로 덮음', [{ ...br, ...P(0) }, { kind: '재', n: 0.6, ...P(0, 0.02) }], [E, {}], { lit: [['나뭇가지', 0]], sec: 12 * 3600, step: 600, show: (v, n, w) => f(v) + ' | 참: 타는 것 ' + w.own.fire.read.all().length });
}
if (process.argv[2] === 'c') {
  const q = (v) => { const o = v?.things.find((q) => q.like === '옷'); return o ? '젖음 ' + (o.look?.wet ?? 0) + (o.look?.lit ? ' 불' + o.look.lit : '') : '없음'; };
  pair('비 맞는 마른 옷(12mm)', [{ kind: '옷', ...P(0) }], [{}], { sky: 'rain', sec: 7200, show: q });
  for (const d of [0.5, 0.8, 1.2, 3]) pair(`불꽃 가지 곁 ${d}m 젖은 옷`, [{ ...br, ...P(0) }, { kind: '옷', ...P(d) }], [{}, { s: { wet: 1 } }], { lit: [['나뭇가지', 0]], sec: 7200, show: (v) => q(v) + ' 가지 ' + (v?.things.find((o) => o.like === '나뭇가지')?.look?.lit ?? 0) });
  pair('젖은 옷 홀로, 맑음', [{ kind: '옷', ...P(0) }], [{ s: { wet: 1 } }], { sec: 8 * 3600, step: 600, show: q });
}
if (process.argv[2] === 'd') {
  const c = (v, n) => '추위 ' + n?.self.g.cold + ' 젖음 ' + n?.self.wet;
  for (const d of [0.7, 1.2, 3]) pair(`밤, 추위 50인 몸, 불꽃 가지 ${d}m`, [{ ...br, ...P(0) }], [{}], { at: [d, 0, 0], start: 2 * 3600, lit: [['나뭇가지', 0]], sec: 1800, step: 300, body: { cold: 50 }, show: c });
  pair('밤, 추위 50인 몸 홀로', [], [], { start: 2 * 3600, sec: 1800, step: 300, body: { cold: 50 }, show: c });
}
if (process.argv[2] === 'e') { // 덮었다가 걷는다 · 물을 부은 숯과 견줌
  const f = things('나뭇가지', '재');
  const w = pair('숯을 덮고 한 시간 뒤 재를 치움', [{ ...br, ...P(0) }, { kind: '재', n: 0.6, ...P(0, 0.02) }], [E, {}], { lit: [['나뭇가지', 0]], sec: 3600, step: 60, show: f });
  const o = w.T.all().find((q) => q.kind === '재'); w.bench.sub.submit([['things.move', o.k, o.n, o.at, { p: [1, 0, 0], q: [0, 0, 0, 1] }]], 0); w.run(120); console.log('    치운 뒤', f(w.log[1].findLast((q) => q.things)) , '||', f(w.log[1].findLast((q) => q.things)));
  const g = pair('숯에 물 3kg', [{ ...br, ...P(0) }, { kind: '개울물', n: 3, ...P(1) }], [E, {}], { lit: [['나뭇가지', 0]], sec: 60, step: 10, show: things('나뭇가지') });
}
