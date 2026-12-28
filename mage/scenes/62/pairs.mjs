// 검토 62: 눈 · 코 · 살, 섞기 하나, 몸이 태운 것 하나, 성격이 서로 만나는 데의 짝. 엔진은 읽기만 한다. node scenes/62/pairs.mjs [이름의 한 토막 …]
// 짐작(「짐작:」)은 돌리기 앞에 적었고 고치지 않았다
import { man, rest } from '../../engine/test/kit.js';
import { scene, ground } from '../../engine/test/kit4.js';
import { yard, live } from '../../engine/test/yard.js';
import { load } from '../../engine/0-land/load.js';
import { build } from '../../engine/3-run/build.js';
import { make as blood } from '../../engine/3-run/blood.js';
import { chance } from '../../engine/0-kernel/rand.js';
const r = (v, n = 1e3) => (typeof v === 'number' ? Math.round(v * n) / n : v),
  only = process.argv.slice(2),
  J = JSON.stringify;
const pair = (name, guess, f) => {
  if (only.length && !only.some((o) => name.includes(o))) return;
  const t0 = Date.now();
  let ok = false, say;
  try { [ok, say] = f(); } catch (e) { say = '멈춤: ' + (e.stack ?? e.message).slice(0, 600); }
  console.log((ok ? '됨     ' : '떨어짐 ') + name + ` (${r((Date.now() - t0) / 1000, 10)}초)\n       짐작: ${guess}\n       ` + say);
};
const safe = (f) => { try { return f(); } catch (e) { return '멈춤(' + e.message.slice(0, 160) + ')'; } };
const empty = (first = []) => live(yard('hill', { start: 36000, first }), { plans: {} });

pair('섞기의 합: 상태가 다른 둘을 한 그릇에 섞어도 무게 · 물 · 열 · 먹을 힘이 앞뒤로 같다. 넣은 차례도 상관없다', '무게와 열은 맞고, 먹을 힘은 익은 몫과 붙은 몫이 갈린 데서 조금 어긋난다', () => {
  const w = empty([{ kind: '대야', at: { p: [0, 0, 0] } }, { kind: '대야', at: { p: [2, 0, 0] } }, { kind: '대야', at: { p: [4, 0, 0] } }]), D = w.own.things.do, T = w.T, pots = T.all().filter((o) => o.kind === '대야').map((o) => o.k),
    air = w.own.sky.read.air(w.own.time.read.now()), flows = Object.keys(w.known?.kinds ?? load('hill').known.kinds).filter((k) => load('hill').known.kinds[k].flows);
  const worst = {}, seen = [];
  let no = 9e6;
  const sum = (k) => { const o = T.of(k), e = T.meal({ ...o, s: { ...o.s, spent: 0 } }); return { 무게: T.kg(k), 열: T.warmth(k) * ((o.s.heat ?? air) - air), '먹을 힘': e.kcal * o.n, 해로움: (e.taint ?? 0) * o.n }; };
  for (const kind of flows) for (let i = 0; i < 40; i++) {
    const c = (n) => chance(kind, i, n), S = (n) => { const s = {}; for (const [k, top] of [['heat', 90], ['wet', 1], ['sere', 0.9], ['rot', 0.9], ['burnt', 0.8], ['set', 1], ['brown', 1], ['knit', 1]]) if (c(n + k) < 0.4) s[k] = top * c(n + k + '값'); return s; };
    const a = { kind, n: 0.1 + 2 * c('a'), s: S('a') }, b = { kind, n: 0.1 + 2 * c('b'), s: S('b') };
    const put = (pot, L) => L.map((x) => D.gain({ ...x, s: { ...x.s } }, { in: pot }, no++));
    const A = safe(() => { const [k1] = put(pots[0], [a]), q1 = sum(k1); D.lose(k1, T.of(k1).n); const [k2] = put(pots[0], [b]), q2 = sum(k2); D.lose(k2, T.of(k2).n); const L = put(pots[1], [a, b]), k = L[1], q = sum(k), s = J([r(T.of(k).n, 1e6), Object.fromEntries(Object.entries(T.of(k).s).sort().map(([n, v]) => [n, r(v, 1e6)]))]); D.lose(k, T.of(k).n); const k3 = put(pots[2], [b, a])[1], s2 = J([r(T.of(k3).n, 1e6), Object.fromEntries(Object.entries(T.of(k3).s).sort().map(([n, v]) => [n, r(v, 1e6)]))]); D.lose(k3, T.of(k3).n); return { q1, q2, q, same: s === s2, bad: Object.values(q).some((v) => !Number.isFinite(v)) }; });
    if (typeof A === 'string') { seen.push([kind, A]); continue; }
    if (!A.same || A.bad) seen.push([kind, a.s, b.s, A.same ? '깨진 수' : '차례가 가름']);
    for (const n in A.q) { const d = A.q[n] - A.q1[n] - A.q2[n], z = Math.max(1e-9, Math.abs(A.q1[n]) + Math.abs(A.q2[n])), e = Math.abs(d) / z; if (e > (worst[n]?.e ?? 1e-6)) worst[n] = { e: r(e, 1e4), kind, a: [r(a.n), a.s], b: [r(b.n), b.s], 앞: r(A.q1[n] + A.q2[n], 1e4), 뒤: r(A.q[n], 1e4) }; }
  }
  /* 처음에는 무게와 열만 물었다. 먹을 힘과 해로움이 어긋난 것을 보고 넷 다 묻게 바꿨다 */ return [!seen.length && !Object.keys(worst).length, `${flows.length}가지를 40번씩. 어긋난 몫이 가장 큰 것 ${J(worst)} · 이상한 것 ${seen.length} ${J(seen.slice(0, 3))}`];
});
pair('섞인 죽: 있을 만한 두 죽을 섞어도 먹을 힘과 해로움이 앞뒤로 같다', '반쯤 썩은 익은 것과 날것을 섞으면 먹을 힘이 생기고, 탄 것과 썩은 것을 섞으면 해로움이 는다', () => {
  const D0 = [['날것 1kg + 익고 반 썩은 것 1kg', {}, { set: 1, rot: 0.5 }], ['날것 1kg + 익은 것 1kg', {}, { set: 1 }], ['익은 것 1kg + 날것인데 반 썩은 것 1kg', { set: 1 }, { rot: 0.5 }], ['셋에 하나 탄 것 1kg + 반 썩은 것 1kg', { set: 1, burnt: 0.33 }, { set: 1, rot: 0.5 }], ['몸속: 반 빼 먹은 익은 것 1kg + 막 삼킨 날것 1kg', { set: 1, spent: 0.5 }, {}]], w = empty([{ kind: '대야', at: { p: [0, 0, 0] } }]), pot = w.T.all().find((o) => o.kind === '대야').k, D = w.own.things.do, L = {};
  let no = 9e6, ok = true;
  for (const [name, a, b] of D0) { const m = (k) => { const o = w.T.of(k), e = w.T.meal(o); return [e.kcal * o.n, e.taint * o.n]; }, one = (s) => { const k = D.gain({ kind: '메밀', n: 1, s }, { in: pot }, no++), v = m(k); D.lose(k, w.T.of(k).n); return v; }, x = one(a), y = one(b); D.gain({ kind: '메밀', n: 1, s: a }, { in: pot }, no++); const k = D.gain({ kind: '메밀', n: 1, s: b }, { in: pot }, no++), z = m(k); D.lose(k, w.T.of(k).n); L[name] = { 'kcal 앞': r(x[0] + y[0], 1), 뒤: r(z[0], 1), '해로움 앞': r(x[1] + y[1], 10), '해로움 뒤': r(z[1], 10) }; if (Math.abs(z[0] - x[0] - y[0]) > 0.02 * (x[0] + y[0]) || Math.abs(z[1] - x[1] - y[1]) > 0.02 * Math.max(1, x[1] + y[1])) ok = false; }
  return [ok, J(L)];
});
pair('적은 물로 이기기: 덩이 곁에 물을 조금씩 부으며 이겨도 무게가 맞다', '61-1의 줄이 그대로라 선다', () => {
  const run = (add) => safe(() => { const w = empty([{ kind: '대야', at: { p: [0, 0, 0] } }, { kind: '메밀', n: 1.2, at: { in: 0 }, s: { fine: 126700 } }, { kind: '샘물', n: 0.6, at: { in: 0 } }]), pot = w.T.all().find((o) => o.kind === '대야').k; let k0 = w.kg(), lump = 0; for (let i = 0; i < 16; i++) { const m = w.all('메밀')[0]; w.bench.sub.submit([['things.turn', m.k, { work: { knead: 1500 } }]], 0); if (i > 6 && add) { w.own.things.do.gain({ kind: '샘물', n: add }, { in: pot }, 8e6 + i); k0 += add; } w.run(120); lump ||= !!w.all('메밀')[0].shape; } return [lump, r(w.kg() - k0, 1e6)]; });
  const L = Object.fromEntries([0, 0.01, 0.03, 0.06, 0.2].map((n) => [n, run(n)]));
  return [Object.values(L).every(Array.isArray), '2분마다 부은 물 kg → [덩이가 됐나, 어긋남] ' + J(L)];
});
pair('뜬 몸의 열: 깊은 물에 떠서 버티는 몸은 마른 땅에서 쉬는 몸보다 더 태운다', '헤엄은 지침만 내고 태운 것을 안 적으므로 똑같다', () => {
  const run = (deep) => { const w = scene([], { people: [man(1, [0, -deep / 100, 0], { body: { hunger: 20, thirst: 20, tired: 10, sleepy: 5, gut: 0 } })], plans: { 1: [[rest(1e6)]] }, ground: ground(() => -deep, () => deep) }); w.run(120); const b = () => w.own.bodies.read.of(w.k(1)), a = { ...b().g }; w.run(600); const z = b(); return [r(z.g.hunger - a.hunger), r(z.g.tired - a.tired), r(z.g.cold - a.cold), r(z.warm, 10)]; };
  const L = { '마른 땅': run(0), '깊은 물(3m)': run(300) };
  return [L['깊은 물(3m)'][3] > 1.5 * L['마른 땅'][3], '열 분 동안 [허기, 지침, 추위, 몸을 데운 W] ' + J(L)];
});
pair('피: 사람 몇만 골라 세워도 부모가 맞다', '얼굴의 번호로 사람의 차례를 찾아 엉뚱한 사람을 부모로 삼거나 끝없이 돈다', () => {
  const F = [{ kids: [2] }, { kids: [2] }, { kids: [] }], P = [{ key: 'a', face: 0, nature: { 겁: 0.1 } }, { key: 'b', face: 1, nature: { 겁: 0.1 } }, { key: 'c', face: 2 }, { key: 'd', face: 3, nature: { 겁: 0.9 } }];
  const all = blood(P, [...F, { kids: [] }]), child = (L) => { const i = L.findIndex((q) => q.key === 'c'); return safe(() => blood(L, [...F, { kids: [] }])[i].nature.겁); };
  const L = { 다: all[2].nature.겁, '차례를 뒤집음': child([...P].reverse()), '하나를 뺌': child([P[1], P[2], P[3]]) };
  return [L['다'] === L['차례를 뒤집음'], '부모가 둘 다 0.1인 아이의 겁 ' + J(L) + ' · 진짜 땅의 people에 face 적힌 수 ' + J(Object.fromEntries(['hill', 'brook', 'river', 'sky'].map((n) => [n, [(load(n).truth.people ?? []).length, (load(n).truth.people ?? []).filter((q, i) => q.face !== undefined && q.face !== i).length]])))];
});
pair('저장: 비 속에서 떠는 이 둘과 식는 물을 끊어 이어도 같다(성격과 먹기와 이기기는 없다)', '된다', () => {
  const opt = { people: [man(1, [0, 0, 0], { body: { hunger: 60, thirst: 40, tired: 30, sleepy: 10, gut: 0, cold: 40 } }), man(2, [3, 0, 0], { body: { hunger: 60, thirst: 40, tired: 30, sleepy: 10, gut: 0 } })], plans: { 1: [[rest(1e6)]], 2: [[rest(1e6)]] }, sky: { rain: 4, air: { day: 5, night: 2 } } }, first = [{ kind: '양동이', at: { p: [1, 0, 1] } }, { kind: '물', n: 1, at: { in: 0 }, s: { heat: 80 } }];
  const show = (w) => J([w.own.things.read.all(), w.own.bodies.read.all().map((b) => [b.g, b.burn, b.warm, b.genes])]), L = {};
  const w = scene(first, opt), C = {}; let t = 0; for (const s of [61, 613, 1230]) { w.run(s - t); t = s; C[s] = JSON.parse(J(w.save())); } w.run(3600 - t);
  for (const s in C) { const v = scene(first, { ...opt, saved: C[s] }); v.run(3600 - s); L[s] = show(v) === show(w); }
  return [Object.values(L).every(Boolean), '끊은 초 → 같은가 ' + J(L)];
});
pair('느림: 사람 스물넷이 둘러보고 느끼는 데 걸리는 때', '작은 것을 딴 방이라고 안 거르므로 둘러보기가 두 배쯤 느리다', () => {
  const L = {}; for (const n of ['hill', 'river']) { const w = build(load(n), {}), S = w.bench.sense, P = w.bench.own.bodies.read.all().map((b) => b.k); const T0 = Date.now(); for (const k of P) S.round(k); const T1 = Date.now(); for (const k of P) S.round(k); const T2 = Date.now(); for (const k of P) S.near(k); const T3 = Date.now(), f = 24 / P.length; L[n] = { 사람: P.length, '처음 둘러보기 ms': r((T1 - T0) * f, 1), '다시 ms': r((T2 - T1) * f, 1), '닿은 것 ms': r((T3 - T2) * f, 1) }; }
  return [true, '스물넷으로 친 값 ' + J(L)];
});
