// 검토 61: 물을 받는 법칙 하나 · 소리가 오는 길 · 하늘의 물 셈이 서로 만나는 데의 짝. 엔진은 읽기만 한다. node scenes/61/pairs.mjs [이름의 한 토막 …]
// 짐작(「짐작:」)은 돌리기 앞에 적었고 고치지 않았다
import { man, rest, pose, go, tub, world } from '../../engine/test/kit.js';
import { scene, ground, cell } from '../../engine/test/kit4.js';
import { yard, one, live } from '../../engine/test/yard.js';
import { load } from '../../engine/0-land/load.js';
import { build } from '../../engine/3-run/build.js';
import { calm, pass, column } from '../../engine/0-kernel/air.js';
const r = (v, n = 1e3) => (typeof v === 'number' ? Math.round(v * n) / n : v),
  only = process.argv.slice(2),
  J = JSON.stringify,
  B0 = { hunger: 10, thirst: 10, tired: 10, sleepy: 10, gut: 0 };
let bad = 0;
const pair = (name, guess, f) => {
  if (only.length && !only.some((o) => name.includes(o))) return;
  const t0 = Date.now();
  let ok = false, say;
  try { [ok, say] = f(); } catch (e) { say = '멈춤: ' + (e.stack ?? e.message).slice(0, 500); }
  if (!ok) bad++;
  console.log((ok ? '됨     ' : '떨어짐 ') + name + ` (${r((Date.now() - t0) / 1000, 10)}초)\n       짐작: ${guess}\n       ` + say);
};
const safe = (f) => { try { return f(); } catch (e) { return '멈춤(' + e.message.slice(0, 200) + ')'; } };
const CLAY = { soils: { 흙: { in: 0, hold: 0, film: 0.6 } }, damp: 0 },
  wetOf = (w, kind) => w.own.things.read.all().filter((o) => o.kind === kind).map((o) => r(o.s.wet ?? 0, 1e4)),
  heldOf = (w, kind) => w.own.things.read.all().filter((o) => o.kind === kind).reduce((s, o) => s + (o.s.wet ?? 0) * w.own.things.read.sips(o.k), 0);
// ── 비 ──
pair('비 웅덩이: 비가 셀수록 맨땅의 빨래가 더 젖는다', '센 비는 땅에 물이 고이고, 고인 물에 닿은 것은 비를 안 읽으므로 0.4쯤에서 멎는다', () => {
  const run = (mm, kind = '옷') => { const w = scene([{ kind, at: { p: [0, 0, 0] } }], { sky: { rain: mm }, ground: ground((x, z) => (Math.abs(x) < 2 && Math.abs(z) < 2 ? -10 : 0)), more: { ground: CLAY } }); w.own.things.do.move; w.run(3600); return [wetOf(w, kind)[0], r(w.own.ground.read.water(0, 0) * 1000, 10)]; };
  const at = (mm, kind) => { const w = scene([{ kind, at: { p: [0, -0.1, 0] } }], { sky: { rain: mm }, ground: ground((x, z) => (Math.abs(x) < 2 && Math.abs(z) < 2 ? -10 : 0)), more: { ground: CLAY } }); w.run(2 * 3600); return [wetOf(w, kind)[0], r(w.own.ground.read.water(0, 0) * 1000, 10)]; };
  const L = {}; for (const kind of ['통나무', '짚단', '옷']) for (const mm of [1, 4, 12, 40]) L[`${kind} ${mm}mm`] = at(mm, kind);
  void run;
  return [['통나무', '짚단', '옷'].every((k) => L[`${k} 40mm`][0] >= L[`${k} 4mm`][0] - 0.01), '두 시간 비 맞은 뒤 [젖음, 그 자리에 고인 물 mm] ' + J(L)];
});
pair('비 웅덩이 사람: 얕은 물에 선 사람의 옷도 비에 다 젖는다', '물에 발을 담그면 옷이 0.4에서 멎는다', () => {
  const run = (cm, mm, wet = 0, hrs = 1) => { const w = scene([{ kind: '옷', at: { p: [3, 0, 3] } }], { people: [man(1, [0, -cm / 100, 0], { body: B0 })], plans: { 1: [[rest(1e6)]] }, sky: { rain: mm, damp: 8 }, ground: ground(() => -cm, () => cm), more: { ground: CLAY, ...(wet ? { top: { first: [{ s: { wet } }], start: 36000 } } : {}) } }), o = w.find('옷'); w.bench.sub.submit([['things.move', o.k, 1, o.at, { worn: w.k(1) }]], 0); w.run(hrs * 3600); const b = w.own.bodies.read.of(w.k(1)); return [r(w.find('옷').s.wet ?? 0), r(w.own.things.read.of(w.k(1)).s.wet ?? 0), r(b.cold ?? b.chill ?? 0, 10)]; };
  const L = { '마른 땅, 비 12mm': run(0, 12), '2cm 물에 서서, 비 12mm': run(2, 12), '30cm 물에 서서, 비 12mm': run(30, 12), '2cm 물에 서서, 비 없음': run(2, 0) };
  return [L['2cm 물에 서서, 비 12mm'][0] >= L['마른 땅, 비 12mm'][0] - 0.02, '한 시간 뒤 [옷의 젖음, 몸의 젖음, 추위] ' + J(L)];
});
pair('발만 담근 사람: 물 밖의 젖은 옷은 볕에 마른다', '물에 닿아 있으면 하나도 안 마른다', () => {
  const run = (cm) => { const w = scene([{ kind: '옷', at: { p: [3, 0, 3] } }], { people: [man(1, [0, -cm / 100, 0], { body: B0 })], plans: { 1: [[rest(1e6)]] }, sky: { damp: 5 }, ground: ground(() => -cm, () => cm), more: { ground: CLAY, top: { first: [{ s: { wet: 0.9 } }], start: 36000 } } }), o = w.find('옷'); w.bench.sub.submit([['things.move', o.k, 1, o.at, { worn: w.k(1) }]], 0); w.run(3 * 3600); return r(w.find('옷').s.wet ?? 0); };
  const L = { '마른 땅': run(0), '1cm 물': run(1), '30cm 물': run(30) };
  return [L['1cm 물'] < 0.6, '0.9 젖은 옷이 한낮 세 시간 뒤 ' + J(L)];
});
pair('비의 양: 세계에 든 비는 내린 만큼이다', '땅이 온 비를 다 받고 물건이 또 받아, 물건이 받은 만큼 비가 더 온다', () => {
  const run = (n) => { const w = scene(Array.from({ length: n }, (_, i) => ({ kind: '옷', at: { p: [-6 + (i % 12), 0, -6 + 2 * Math.floor(i / 12)] } })), { sky: { rain: 2 }, more: { ground: { soils: { 흙: { in: 60, hold: 200, film: 0.6 } }, damp: 0 } } }); w.run(3600); const rain = Object.entries(w.out()).find(([k]) => k.includes('하늘'))?.[1] ?? 0; return [r(rain, 100), r(heldOf(w, '옷'), 100)]; };
  const L = { '빈 땅': run(0), '옷 48벌': run(48) };
  return [Math.abs(L['옷 48벌'][0] - L['빈 땅'][0]) < 0.5, '2mm 비 한 시간, 16m 땅(512kg이라야) [든 비 kg, 옷이 먹은 kg] ' + J(L)];
});
pair('비와 더미: 쌓아 둔 열은 하나보다 비를 덜 맞는다', '수를 곱하므로 하나하나가 똑같이 젖는다(한 자리에 비가 열 곱절)', () => {
  const run = (n, mm = 0.3) => { const w = scene([{ kind: '짚단', n, at: { p: [0, 0, 0] } }], { sky: { rain: mm } }); w.run(1800); const o = w.find('짚단'); return [r(o.s.wet ?? 0, 1e4), r((o.s.wet ?? 0) * w.own.things.read.sips(o.k)), r(0.5 * mm * 0.6 * 0.4)]; };
  const L = { 1: run(1), 10: run(10), 40: run(40) };
  return [L[40][1] < 3 * L[1][1], '0.3mm 비 30분, 짚단이 한 자리에 [젖음, 먹은 물 kg, 짚단 하나의 넓이에 내린 비 kg] ' + J(L)];
});
pair('담긴 빨래의 비: 열린 대야 속의 마른 옷도 비를 맞는다', '물이 0.05kg 고이기 앞에는 비를 안 읽는다. 고이면 먹는다', () => {
  const run = (mm, min) => { const w = scene([{ kind: '바구니', at: { p: [0, 0, 0] } }, { kind: '옷', at: { in: 0 } }, { kind: '옷', at: { p: [3, 0, 0] } }], { sky: { rain: mm } }); w.run(min * 60); return [wetOf(w, '옷'), r(w.find('물')?.n ?? 0)]; };
  const L = { '4mm 30분': run(4, 30), '4mm 2시간': run(4, 120) };
  return [L['4mm 30분'][0][0] > 0, '[옷의 젖음(담긴 것, 밖의 것), 바구니에 고인 물] ' + J(L)];
});
// ── 여럿이 한 물 ──
const bucket = (kg, first, salt, sky, kinds = {}) => scene([{ kind: '양동이', at: { p: [0, 0, 0] } }, ...first.map((o) => ({ at: { in: 0 }, ...o }))], { sky, more: { kinds: { 개울물: { mat: '물', flows: 1 }, 못물: { mat: '물', flows: 1 }, ...kinds } }, salt });
pair('두 물: 한 통에 이름이 다른 물이 둘이면 번호를 바꿔도 같은 물이 준다', '먼저 찾은 물 하나만 읽으므로 번호가 고른다', () => {
  const run = (salt) => { const w = bucket(0, [{ kind: '물', n: 0.5 }, { kind: '개울물', n: 0.5 }, { kind: '옷' }], salt); w.run(1210); return [r(w.find('물')?.n ?? 0), r(w.find('개울물')?.n ?? 0), wetOf(w, '옷')[0]].join(); };
  const L = [0, 1, 2, 3, 4, 5].map(run);
  return [new Set(L).size === 1, '[물, 개울물, 옷] 번호 여섯 벌 ' + J([...new Set(L)])];
});
pair('두 물 적음: 두 물이 0.04kg씩이면 옷은 0.08kg을 먹을 수 있다', '하나마다 0.05가 안 되면 물이 없는 것으로 친다', () => {
  const run = (L) => { const w = bucket(0, [...L, { kind: '옷' }]); w.run(1210); return [wetOf(w, '옷')[0], r(w.even(), 1e6)]; };
  const L = { '0.08 하나': run([{ kind: '물', n: 0.08 }]), '0.04 둘': run([{ kind: '물', n: 0.04 }, { kind: '개울물', n: 0.04 }]) };
  return [L['0.04 둘'][0] > 0.5 * L['0.08 하나'][0], J(L)];
});
pair('차례와 번호: 물 하나에 옷 셋 · 가지 · 짚이 든 통', '같다', () => {
  const run = (flip, salt) => { const X = [{ kind: '물', n: 0.6 }, { kind: '옷', marks: { a: 1 } }, { kind: '옷', marks: { b: 1 } }, { kind: '짚단' }, { kind: '가지' }], w = bucket(0, flip ? X.reverse() : X, salt, { rain: 3 }); w.run(3000); return J([['옷', '짚단', '가지'].map((k) => wetOf(w, k).sort()), r(w.find('물')?.n ?? 0, 1e4), r(w.even(), 1e6)]); };
  const L = [run(0, 0), run(1, 0), run(0, 5), run(1, 9)];
  return [new Set(L).size === 1, J([...new Set(L)])];
});
// ── 쏟은 물 ──
const pour = (first, at, { S = [], salt = 0, kinds = {}, people, plans, wear, sec = 2, light = [], g } = {}) => {
  const w = scene(first, { people, plans, more: { kinds, top: { first: S }, ground: { soils: { 흙: { in: 7, hold: 24, film: 0.6 } }, damp: 0.4 } }, ground: g ?? ground(() => 0), salt, light }), T = w.own.things;
  if (wear) for (const o of T.read.all().filter((o) => o.kind === '옷')) w.bench.sub.submit([['things.move', o.k, o.n, o.at, { worn: w.k(1) }]], 0);
  const a = T.read.total() + w.own.ground.read.total(), out0 = Object.values(w.out()).reduce((s, v) => s + v, 0);
  at.forEach(([p, n], i) => T.do.gain({ kind: '물', n }, { p }, 7777 + i * 10 + salt));
  w.bench.sub.placed(T.read.all().filter((o) => o.kind === '물' && o.at.p).map((o) => o.k));
  w.run(sec);
  w.off = T.read.total() + w.own.ground.read.total() - a - at.reduce((s, x) => s + x[1], 0) - (Object.values(w.out()).reduce((s, v) => s + v, 0) - out0);
  return w;
};
const wallOf = (n, m, h = 2, th = 0.2) => ({ 담: { mat: '나무', parts: Array.from({ length: n * m }, (_, i) => ({ block: [-h + (2 * h * ((i % n) + 0.5)) / n, (2 * (Math.floor(i / n) + 0.5)) / m, 0], h: [h / n, 1 / m, th / 2] })) } });
pair('담 곁에 쏟기: 담이 먹는 물은 담을 몇 조각으로 적었나와 상관없다', '옆이 닿는 넓이를 조각마다 온 길이로 더하므로 조각이 많으면 더 먹는다', () => {
  const run = (n, m) => { const w = pour([{ kind: '담', at: { p: [0, 0, 0] } }], [[[0, 0.5, 0.25], 4]], { kinds: wallOf(n, m) }); return [r(heldOf(w, '담')), r(w.off, 1e6)]; };
  const L = { '한 덩이': run(1, 1), '위아래 넷': run(1, 4), '위아래 스물': run(1, 20), '옆으로 여덟': run(8, 1) };
  const v = Object.values(L).map((x) => x[0]);
  return [Math.max(...v) - Math.min(...v) < 0.02, '물 4kg을 50cm 높이에서 담 곁 15cm에. [담이 먹은 kg, 어긋남] ' + J(L)];
});
pair('담 곁에 쏟기 길이: 같은 데에 쏟은 물은 담이 멀리까지 길다고 더 먹히지 않는다', '담의 온 길이를 곱하므로 길수록 다 먹는다', () => {
  const run = (h) => { const w = pour([{ kind: '담', at: { p: [0, 0, 0] } }], [[[0, 0.5, 0.25], 4]], { kinds: wallOf(1, 1, h) }); return r(heldOf(w, '담')); };
  const L = { '1m': run(0.5), '2m': run(1), '4m': run(2), '12m': run(6) };
  return [L['12m'] < 1.3 * L['1m'], '물 4kg 가운데 담이 먹은 kg ' + J(L)];
});
pair('넓은 낯에 쏟기: 바닥에 쏟은 물은 그 자리 둘레만 적신다', '낯 온 넓이에 퍼진다고 셈하므로 넓을수록 더 먹는다', () => {
  const run = (h, n = 1) => { const w = pour([{ kind: '마루', at: { p: [0, 0, 0] } }], [[[0, 0.5, 0], 6]], { kinds: { 마루: { mat: '나무', parts: Array.from({ length: n }, (_, i) => ({ block: [-h + (2 * h * (i + 0.5)) / n, 0.05, 0], h: [h / n, 0.05, h] })) } } }); return [r(heldOf(w, '마루')), r(w.off, 1e6)]; };
  const L = { '1m': run(0.5), '2m': run(1), '4m': run(2), '4m 널 여덟': run(2, 8) };
  return [Math.abs(L['4m'][0] - L['4m 널 여덟'][0]) < 0.02, '물 6kg [마루가 먹은 kg, 어긋남] ' + J(L)];
});
pair('넘침: 찬 양동이에 부으면 넘친 만큼이 밑의 옷으로 간다. 두 물이 같은 초에 와도 같다', '된다', () => {
  const run = (n, L, salt) => { const w = pour([{ kind: '양동이', at: { p: [0, 0, 0] } }, { kind: '물', n, at: { in: 0 } }, { kind: '옷', at: { p: [0.2, 0, 0] } }], L, { salt }), T = w.own.things.read; return [r(T.all().filter((o) => o.kind === '물').reduce((s, o) => s + o.n, 0)), wetOf(w, '옷')[0], r(w.off, 1e6)]; };
  const full = 30, two = [[[0.02, 0.8, 0], 1], [[-0.02, 0.8, 0], 2]];
  const L = { '빈 통': run(0.1, two), '거의 찬 통': run(7, two), '번호': run(7, two, 3), '하나로': run(7, [[[0, 0.8, 0], 3]]) };
  void full;
  return [J(L['거의 찬 통']) === J(L['번호']) && Object.values(L).every((v) => Math.abs(v[2]) < 1e-6), '[통의 물, 옷의 젖음, 어긋남] ' + J(L)];
});
pair('불에 두 물: 같은 초에 타는 가지에 두 물이 와도 선다. 번호와 상관없다', '된다', () => {
  const run = (n, salt) => { const w = pour([{ kind: '가지', at: { p: [0, 0, 0] } }, { kind: '짚단', at: { p: [0.5, 0, 0] } }, { kind: '옷', at: { p: [-0.4, 0, 0] } }], [[[0.05, 0.6, 0], n], [[-0.05, 0.6, 0.02], n], [[0.3, 0.6, 0], n]], { salt, light: [['가지'], ['짚단']], sec: 1 }); return [w.fires().length, ['가지', '짚단'].map((k) => r(w.find(k)?.s.heat ?? 0, 10)), wetOf(w, '옷')[0], r(w.off, 1e6)]; };
  const L = {}; for (const n of [0.02, 0.1, 0.5, 2]) L[n] = safe(() => run(n)), L[n + ' 번호'] = safe(() => run(n, 4));
  return [[0.02, 0.1, 0.5, 2].every((n) => Array.isArray(L[n]) && J(L[n]) === J(L[n + ' 번호']) && Math.abs(L[n][3]) < 1e-6), '[불, 온도, 옷, 어긋남] ' + J(L)];
});
pair('사람에게 쏟기: 옷 셋 입은 이에게 물을 끼얹으면 옷과 몸이 나눠 먹고 남은 것은 땅으로', '된다', () => {
  const run = (n, salt) => { const w = pour([{ kind: '옷', at: { p: [3, 0, 3] } }, { kind: '옷', at: { p: [3, 0, 2] } }], [[[0, 1.9, 0.1], n]], { people: [man(1, [0, 0, 0], { body: B0 })], plans: { 1: [[rest(1e6)]] }, wear: 1, salt }); return [wetOf(w, '옷'), r(w.own.things.read.of(w.k(1)).s.wet ?? 0), r(w.off, 1e6)]; };
  const L = { 0.3: run(0.3), 3: run(3), 8: run(8), '3 번호': run(3, 6) };
  return [J(L[3]) === J(L['3 번호']) && Object.values(L).every((v) => Math.abs(v[2]) < 1e-6 && v[0].every((x) => x <= 1.000001)), '[옷, 몸, 어긋남] ' + J(L)];
});
pair('웅덩이가 마를 때: 웅덩이의 물을 다 먹는 동안에도 무게가 맞고 세계는 이어진다', '된다', () => {
  const run = (mm, n, salt, start) => safe(() => { const w = scene([{ kind: '짚단', n, at: { p: [0.25, -0.1, 0.25] } }, { kind: '옷', at: { p: [0.35, -0.1, 0.15] } }, { kind: '가지', at: { p: [0.15, -0.1, 0.3] } }], { salt, sky: { wind: 9 }, ground: ground((x, z) => (cell(x, z) === cell(0.25, 0.25) ? -10 : 0), (x, z) => (cell(x, z) === cell(0.25, 0.25) ? mm : 0)), more: { ground: CLAY, top: { start } } }); w.run(4 * 3600); return [wetOf(w, '옷')[0], wetOf(w, '짚단')[0], r(w.own.ground.read.water(0.25, 0.25) * 1000), r(w.even(), 1e6)]; });
  const L = {}; for (const [mm, n] of [[1, 1], [1, 30], [3, 30], [5, 4]]) L[`${mm}cm 짚 ${n}`] = run(mm, n, 0, 36000), L[`${mm}cm 짚 ${n} 번호`] = run(mm, n, 3, 36000);
  return [Object.values(L).every((v) => Array.isArray(v) && v[3] < 1e-6) && [[1, 1], [1, 30], [3, 30], [5, 4]].every(([m, n]) => J(L[`${m}cm 짚 ${n}`]) === J(L[`${m}cm 짚 ${n} 번호`])), '[옷, 짚, 남은 mm, 어긋남] ' + J(L)];
});
// ── 이기기와 비 ──
pair('비 맞으며 이기기: 이기는 중에 비가 와도 무게가 맞고, 끊어 이어도 같다', '된다', () => {
  const mk = (saved) => live(yard('hill', { sky: '비', mm: 6, start: 36000, first: [{ kind: '대야', at: { p: [0, 0, 0] } }, { kind: '메밀', n: 1.2, at: { in: 0 }, s: { fine: 126700 } }, { kind: '샘물', n: 0.3, at: { in: 0 } }, { kind: '옷', at: { p: [2, 0, 0] } }, { kind: '나물', n: 5, at: { p: [2, 0, 1] }, s: { sere: 0.5, dead: 1 } }] }), { plans: {}, saved });
  const step = (w, i) => { const m = w.all('메밀')[0]; w.bench.sub.submit([['things.turn', m.k, { work: { knead: 1500 } }]], 0); void i; w.run(120); };
  const show = (w) => J(w.T.all().map((o) => [o.kind, r(o.n, 1e6), o.s, !!o.shape]).sort((a, b) => (J(a) < J(b) ? -1 : 1)));
  const w = mk(), k0 = w.kg(); let cut = null; const L = [];
  for (let i = 0; i < 30; i++) { if (i === 11) cut = w.save(); step(w, i); if (i % 6 === 5) { const m = w.all('메밀')[0]; L.push([!!m.shape, r(w.many('샘물')), r(m.s.wet ?? 0)]); } }
  const v = mk(cut); for (let i = 11; i < 30; i++) step(v, i);
  return [Math.abs(w.kg() - k0) < 1e-6 && show(w) === show(v), `[덩이, 물, 젖음] ${J(L)} · 어긋남 ${r(w.kg() - k0, 1e7)} · 이은 것과 ${show(w) === show(v) ? '같다' : '다르다'}`];
});
pair('저장: 비 · 웅덩이 · 통 · 빨래 · 쏟은 물 · 물소리를 끊어 이어도 같다', '된다', () => {
  const opt = { people: [man(1, [0, 0, 0], { body: B0 }), man(2, [3, 0, 0], { body: B0 })], plans: { 1: [[rest(600), go([2, 0, 3]), rest(1e6)]], 2: [[rest(1e6)]] }, sky: { rain: 9, wind: 6 }, ground: ground((x, z) => (Math.abs(z + 5) < 0.6 ? -30 - 5 * (8 - x) : 0)), more: { ground: { soils: { 흙: { in: 2, hold: 10, film: 0.6 } }, damp: 0.4 } } },
    first = [{ kind: '양동이', at: { p: [1, 0, 1] } }, { kind: '물', n: 1, at: { in: 0 } }, { kind: '옷', at: { in: 0 } }, { kind: '옷', at: { p: [-2, 0, 0] } }, { kind: '짚단', n: 4, at: { p: [-3, 0, 0] } }, { kind: '통나무', at: { p: [-3, 0, -5.8] } }, { kind: '판', at: { p: [5, 0, 5] } }];
  const see = (w) => J([w.own.things.read.all(), w.bench.sense.near(w.k(1)).heard, w.own.sky.read.up()]);
  const w = scene(first, opt), C = {}; let t = 0; for (const s of [613, 1200, 2411]) { w.run(s - t); t = s; C[s] = JSON.parse(J(w.save())); } w.run(5400 - t);
  const L = Object.entries(C).map(([s, saved]) => { const v = scene(first, { ...opt, saved }); v.run(5400 - s); return see(v) === see(w); });
  return [L.every(Boolean), J(L) + ' 들린 것 ' + J(w.bench.sense.near(w.k(1)).heard)];
});
// ── 하늘 ──
pair('못과 하늘: 물낯이 넓으면 하늘로 더 오른다', '흐르거나 솟는 물의 칸은 마르기를 건너뛰어 하늘에 0이 간다', () => {
  const run = (how) => { const all = Array.from({ length: 1024 }, (_, i) => i), w = scene([], { sky: { wind: 4 }, ground: ground(() => -100, () => (how ? 90 : 0), how === '못' ? { waters: [{ kind: '물', top: -10, springs: 1, day: 1e6, runs: [[0, 1024]], cells: all }] } : how === '내' ? { waters: [{ kind: '물', top: -10, flows: [0, 0, 1], runs: [[0, 1024]] }] } : {}), more: { top: { start: 36000 }, ground: { ...CLAY } } }); w.run(1740); return r(w.own.sky.read.up() / w.own.ground.read.wide(), 1e4); };
  const L = { '마른 진흙': safe(() => run(0)), '고인 물 90cm': safe(() => run('고임')), '솟는 못': safe(() => run('못')), '흐르는 내': safe(() => run('내')) };
  return [L['흐르는 내'] > 0.5 * L['고인 물 90cm'] && L['솟는 못'] > 0.5 * L['고인 물 90cm'], '한낮 29분에 하늘로 오른 물(mm) ' + J(L)];
});
pair('하늘의 물: 들고 난 물의 합이 맞고 수가 깨지지 않는다', '된다', () => {
  let seed = 7; const dice = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  const run = (up, T, h = 0.5, A = { steep: { mean: [0.6, 0.3], spread: 0.9 }, damp: { mean: 9.1, spread: 2.5 } }) => { let S = calm(A), off = 0, rain = 0, low = 1e9; for (let i = 0; i < 48 * 200; i++) { const a = S.V + S.low + S.cloud + S.mist, high = Math.max(0, Math.sin((i * h * 3.14159) / 12)), N = pass(S, A, { T: T + 5 * high, high, up, tilt: [0.02, 0] }, h, () => (dice() + dice() + dice() - 1.5) * 2); off = Math.max(off, Math.abs(N.V + N.low + N.cloud + N.mist + N.rain * h - a - N.came - up)); rain += N.rain * h; low = Math.min(low, N.V, N.low, N.cloud, N.mist, N.rain); S = N; if (![S.V, S.low, S.cloud, S.mist, S.p, S.q].every(Number.isFinite)) return 'NaN'; } return [r(off, 1e6), r(rain / 200, 100), r(low, 1e4)]; };
  const L = { '하루 3mm 오름': run(0.06, 15), '하루 48mm 오름': run(1, 25), '이슬 -0.02': run(-0.02, 12), '영하 15도': run(0.01, -15), '45도': run(0.2, 45) };
  void column;
  return [Object.values(L).every((v) => Array.isArray(v) && v[0] < 1e-6 && v[2] >= 0), '200일 [가장 큰 어긋남, 하루 비 mm, 가장 작은 양] ' + J(L)];
});
// ── 소리 ──
const ear = (w, k) => w.bench.sense.eye?.(w.k(k)) ?? null;
void ear;
const gap = (kinds, first, a, b, { g = ground(), salt = 0, mats = {} } = {}) => { const w = world([man(1, [-7, 0, -7])], first, { 1: [[rest(1e6)]] }, { ground: g, salt, more: { kinds, mats: { 막: { dens: 2500 }, ...mats } } }); return r(w.bench.from.muffles(a, b), 1e5); };
const box = (parts) => ({ 벽: { mat: '막', parts } });
pair('소리 조각: 같은 벽을 몇 조각으로 적었나와 상관없이 같은 만큼 남는다', '가장자리를 맞붙은 데까지 훑으므로 거의 같다', () => {
  const one = (n, m, W = 3, H = 2.4) => box(Array.from({ length: n * m }, (_, i) => ({ block: [-W + (2 * W * ((i % n) + 0.5)) / n, (H * (Math.floor(i / n) + 0.5)) / m, 0], h: [W / n, H / m / 2, 0.1] })));
  const L = {}; for (const [n, m] of [[1, 1], [2, 1], [6, 1], [1, 6], [6, 6], [12, 8]]) L[`${n}x${m}`] = [gap(one(n, m), [{ kind: '벽', at: { p: [0, 0, 0] } }], [0.2, 1.5, -2], [0.1, 1.5, 2]), gap(one(n, m), [{ kind: '벽', at: { p: [0, 0, 0] } }], [2.2, 1.5, -2], [1.9, 0.4, 2])];
  const v = (i) => Object.values(L).map((x) => x[i]);
  return [[0, 1].every((i) => Math.max(...v(i)) < 1.1 * Math.min(...v(i))), '[가운데 너머, 끝 가까이] ' + J(L)];
});
pair('소리 번호: 맞붙고 겹친 벽들의 번호를 바꿔도 남는 만큼이 같다', '첫 막은 것이 비기면 번호가 고를 수 있다', () => {
  const K = box([{ block: [0, 1.2, 0], h: [1, 1.2, 0.1] }]), F = [[-1.5, 0], [0.2, 0], [1.9, 0], [0.2, 0.05], [-0.4, 0.6], [1.1, 0.6]].map(([x, z]) => ({ kind: '벽', at: { p: [x, 0, z] } }));
  const L = []; let off = 0; for (const [a, b] of [[[0.1, 1.5, -2], [0, 1.5, 2]], [[-1, 1.5, -1], [1.5, 1.2, 1.5]], [[0.7, 0.4, -2], [0.7, 0.4, 2]], [[-0.8, 1.5, -2], [-0.8, 1.5, 2]]]) { const R = [0, 1, 2, 3, 4, 5].map((s) => gap(K, F, a, b, { salt: s })), Q = gap(K, [...F].reverse(), a, b); if (new Set([...R, Q]).size > 1) off++; L.push([...new Set([...R, Q])]); }
  return [!off, '자리 넷에서 나온 값들 ' + J(L)];
});
pair('소리 틈: 문이 열린 돌방은 문이 가까울수록 잘 들린다. 벽을 더하면 더 여려진다', '벽을 하나 더 둘러도 더 커지지는 않는다', () => {
  const room = (door, more = 0) => box([{ block: [-2, 1.25, 0], h: [0.15, 1.25, 2] }, { block: [2, 1.25, 0], h: [0.15, 1.25, 2] }, { block: [0, 1.25, -2], h: [2, 1.25, 0.15] }, { block: [0, 2.6, 0], h: [2.2, 0.1, 2.2] }, ...(door ? [{ block: [-1.25, 1.25, 2], h: [0.75, 1.25, 0.15] }, { block: [1.25, 1.25, 2], h: [0.75, 1.25, 0.15] }] : [{ block: [0, 1.25, 2], h: [2, 1.25, 0.15] }]), ...Array.from({ length: more }, (_, i) => ({ block: [0, 1.25, 3 + i * 0.7], h: [2 + i * 0.4, 1.25, 0.1] }))]);
  const at = (d, m, p) => gap(room(d, m), [{ kind: '벽', at: { p: [0, 0, 0] } }], [0, 1.5, 0], p);
  const P = [[0, 1.5, 6], [5, 1.5, 0], [-1, 1.5, 6.5]], L = {}; for (const [n, d, m] of [['열림', 1, 0], ['열림+1겹', 1, 1], ['열림+2겹', 1, 2], ['열림+3겹', 1, 3], ['닫힘', 0, 0], ['닫힘+2겹', 0, 2]]) L[n] = P.map((p) => at(d, m, p));
  return [P.every((_, i) => L['열림'][i] >= L['열림+1겹'][i] && L['열림+1겹'][i] >= L['열림+2겹'][i] && L['열림+2겹'][i] >= L['열림+3겹'][i] && L['닫힘'][i] <= L['열림'][i]), '[문 앞, 옆, 비스듬히] ' + J(L)];
});
pair('소리 땅: 땅에 난 소리는 발목 높이의 턱 하나에 셋에 하나로 줄지 않는다', '귀에서 땅의 소리로 가는 길이 턱에 스치면 뚝 준다', () => {
  const L = {}; for (const h of [0, 2, 5, 10, 30]) L[h + 'cm 턱'] = gap({}, [], [0, 1.5, -4], [0, 0, 4], { g: ground((x, z) => (z > 1 && z < 3 ? h : 0)) }); for (const s of [0, 1, 3, 10]) L[`비탈 ${s}%`] = gap({}, [], [0, 1.5 - 0.04 * s, -4], [0, 0.04 * s, 4], { g: ground((x, z) => s * z) });
  return [L['5cm 턱'] > 0.8 && L['비탈 3%'] > 0.8, '남는 몫 ' + J(L)];
});
pair('소리 침대: 누운 이도 곁의 말을 듣는다', '눈과 귀가 침대 속에 들지 않으면 1', () => {
  const run = (how) => { const w = world([man(1, [0, 0, 0], { body: { ...B0, tired: 90 } }), man(2, [2.5, 0, 0])], how ? [{ kind: '침대', at: { p: [0, 0, 1] } }] : [], { 1: [how ? [pose('lie', { on: { p: [0, 0, 1], like: '침대' } }), rest(1e6)] : [rest(1e6)]], 2: [[rest(1e6)]] }); w.run(30); const p = w.T.at(w.k(2), 30).p, q = w.T.at(w.k(1), 30).p; return [q.map((v) => r(v, 100)), J(w.own.things.read.of(w.k(1)).at).slice(0, 60), r(w.bench.from.muffles([q[0], q[1] + (how ? 0.15 : 1.5), q[2]], [p[0], p[1] + 1.2, p[2]]))]; };
  const L = { 선: run(0), 누운: run(1) };
  return [L.누운[2] > 0.9, J(L)];
});
pair('소리 느림: 사람 스물넷이 물건 많은 데서 물소리와 말을 듣는다', '물건이 네 곱절이면 네 곱절쯤 느려진다. 물길의 토막마다 길을 다 찾아 한 번에 수십 ms', () => {
  const run = (walls) => { const W = Array.from({ length: walls }, (_, i) => ({ kind: '벽', at: { p: [-7 + ((i * 2.7) % 14), 0, -5 + ((i * 1.9) % 11)], q: i % 2 ? [0, 0.7071, 0, 0.7071] : [0, 0, 0, 1] } })), w = world(Array.from({ length: 24 }, (_, i) => man(i + 1, [-7 + (i % 8) * 1.9 + 0.13, 0, -4.2 + 3 * Math.floor(i / 8)])), W, Object.fromEntries(Array.from({ length: 24 }, (_, i) => [i + 1, [[rest(1e6)]]])), { ground: ground((x, z) => (Math.abs(z - 6.7) < 0.3 ? -20 - 15 * (8 - x) : 0)), more: { kinds: box([{ block: [0, 1.2, 0], h: [1, 1.2, 0.1] }]), mats: { 막: { dens: 2500 } }, ground: { soils: { 흙: { in: 0, hold: 0, film: 0.6 } } } } }); for (let i = 0; i < 5; i++) { w.own.ground.do.pour(w.own.ground.read.cellOf(6, 6.7), 3600); w.run(60); } const src = w.bench.from.rushes.list().length, t0 = performance.now(); for (let i = 1; i <= 24; i++) { const p = w.T.at(w.k(i), 0).p; w.bench.from.rushes.hears([p[0] + 0.001, p[1] + 1.5, p[2]], 0.02); } const a = performance.now() - t0, t1 = performance.now(); for (let i = 1; i <= 24; i++) for (let j = 1; j <= 24; j++) if (i !== j) { const p = w.T.at(w.k(i), 0).p, q = w.T.at(w.k(j), 0).p; w.bench.from.muffles([p[0], p[1] + 1.5, p[2]], [q[0], q[1] + 1.2, q[2]]); } return { 물소리토막: src, '24명 물소리 ms': r(a, 10), '말 하나를 23명이 듣는 ms': r((performance.now() - t1) / 24, 10) }; };
  const L = {}; for (const n of [0, 10, 40, 160]) L['벽 ' + n] = run(n);
  return [L['벽 40']['24명 물소리 ms'] < 100, J(L)];
});
// ── 진짜 땅 ──
if (only.includes('땅')) for (const name of ['brook', 'hill', 'river', 'sky']) pair('진짜 땅 ' + name, '번호를 바꾸면 달라지는 데가 있다', () => {
  const L = load(name), mk = (salt) => build(L, { strict: true, salt, minds: { born: (q) => ({ key: q.key }), receive: () => ({ look: 0, think: 0 }), judge: () => ({ acts: [{ act: { do: 'rest' }, for: 1e6 }], why: '' }) } }), A = mk(0), B = mk(7), R = A.bench.own.ground.read;
  let seed = 11; const dice = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; }, spot = () => { for (;;) { const x = (dice() - 0.5) * 2 * R.half * 0.8, z = (dice() - 0.5) * 2 * R.half * 0.8, y = R.y(x, z); if (y !== null && y > -50) return [x, y + 1.4, z]; } };
  const P = Array.from({ length: 150 }, () => { const a = spot(), b = [a[0] + (dice() - 0.5) * 24, 0, a[2] + (dice() - 0.5) * 24], y = R.y(b[0], b[2]); return y === null || y < -50 ? null : [a, [b[0], y + 1.2, b[2]]]; }).filter(Boolean);
  const T = []; let off = []; for (const [a, b] of P) { const t = performance.now(), v = A.bench.from.muffles(a, b); T.push(performance.now() - t); const u = B.bench.from.muffles(a, b); if (Math.abs(u - v) > 1e-9) off.push([v, u, a.map((q) => r(q, 100)), b.map((q) => r(q, 100))]); }
  T.sort((x, y) => x - y); const list = A.bench.from.rushes.list(), H = [], E = P.slice(0, 24).map((x) => x[0]); for (const e of E) { const t = performance.now(); A.bench.from.rushes.hears(e, 0.02); H.push(performance.now() - t); } H.sort((x, y) => x - y);
  return [!off.length, `말 길 하나 ms 가운데 ${r(T[T.length >> 1], 100)} 열에 아홉 ${r(T[Math.floor(T.length * 0.9)], 100)} 끝 ${r(T.at(-1), 100)} · 물소리 토막 ${list.length}, 한 귀에 ms 가운데 ${r(H[12], 10)} 끝 ${r(H.at(-1), 10)}, 스물넷 합 ${r(H.reduce((a, b) => a + b, 0), 1)} · 번호로 달라진 데 ${off.length}/${P.length} ${J(off.slice(0, 3))}`];
});
console.log('떨어진 것 ' + bad);
void only, one;
