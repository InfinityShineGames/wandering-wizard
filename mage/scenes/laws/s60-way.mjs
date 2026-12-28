// 감사 60. 카드 188: 두 점 사이에서 소리가 남는 몫(from.muffles). 가운데에 무엇이든 놓아 본다
//   node scenes/laws/s60-way.mjs <장면> …   ENG 로 엔진 사본을 고른다
const ENG = process.env.ENG ?? new URL('../..', import.meta.url).pathname.replace(/\/$/, '');
const { world, man, rest } = await import(ENG + '/engine/test/kit.js');
const { ground } = await import(ENG + '/engine/test/kit4.js');
const { around, layers, narrow, through, farther } = await import(ENG + '/engine/0-kernel/sound.js');
const { fade } = await import(ENG + '/engine/0-kernel/say.js');
const r = (x, n = 3) => (typeof x === 'number' ? +x.toPrecision(n) : x),
  show = (...x) => console.log(...x.map((v) => (typeof v === 'string' ? v : JSON.stringify(v, (k, q) => (typeof q === 'number' ? r(q) : q)))));
const dB = (v) => (v > 0 ? Math.round(-100 * Math.log10(v)) / 10 + 'dB' : '안 들림');
// 재질 이름마다 1㎥의 무게만 다르다
const MATS = { 막: { dens: 2500 }, 짚막: { dens: 100, sip: 2, wick: 0.3 }, 가벼운막: { dens: 25 } },
  box = (c, h, x = {}) => ({ block: c, h, ...x });
// parts 로 한 물건, first 로 여럿을 놓는다
const make = (kinds, first, { people = [], g, mats = {}, init, joins, truth } = {}) => {
  const w = world(people, first, Object.fromEntries(people.map((p) => [p.key, [[rest(1e6)]]])), { ...(g ? { ground: g } : {}), more: { kinds, mats: { ...MATS, ...mats }, ...(joins ? { joins } : {}), truth } });
  init?.(w);
  return w;
};
const L = 1.5 /* 앞뒤로 이만큼 떨어진 두 귀 */,
  pass = (w, a = [0, 1.4, -L], b = [0, 1.4, L]) => w.bench.from.muffles(a, b, 1e-9);
const say = (name, v, ...x) => show(name, '남는 몫', v, dB(v), ...x);
// 너비 6 높이 4 두께 0.2 의 벽을 한 변 s 의 조각으로. sep 조각 사이의 틈
const wall = (s, sep = 0, { W = 6, H = 4, T = 0.2, mat = '막' } = {}) => {
  const nx = Math.round(W / s), ny = Math.round(H / s), a = W / nx, b = H / ny;
  return { kinds: { 조각: { mat, parts: [box([0, b / 2, 0], [a / 2 - sep / 2, b / 2 - sep / 2, T / 2])] } }, first: Array.from({ length: nx * ny }, (_, i) => ({ kind: '조각', at: { p: [-W / 2 + a * ((i % nx) + 0.5), b * Math.floor(i / nx), 0] } })) };
};
// 한 변 4m 높이 2.6m 닫힌 돌방. 벽마다 n × n 조각을 저마다 딴 물건으로. 지붕은 한 장(쪼개면 받칠 것이 없어 떨어진다)
const cell = (n) => {
  const a = 4 / n, b = 2.6 / n, K = { 앞: { mat: '막', parts: [box([0, b / 2, 0], [a / 2, b / 2, 0.15])] }, 옆: { mat: '막', parts: [box([0, b / 2, 0], [0.15, b / 2, a / 2])] }, 위: { mat: '막', parts: [box([0, 0.15, 0], [2.15, 0.15, 2.15])] } }, F = [{ kind: '위', at: { p: [0, 2.6, 0] } }];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const u = -2 + a * (i + 0.5); F.push({ kind: '앞', at: { p: [u, b * j, 2] } }, { kind: '앞', at: { p: [u, b * j, -2] } }, { kind: '옆', at: { p: [2, b * j, u] } }, { kind: '옆', at: { p: [-2, b * j, u] } }); }
  return [K, F];
};
const D = {
  // 1. 안 적힌 것을 바꾼다
  '조각 수': () => {
    for (const s of [6, 2, 1, 0.8, 0.66, 0.58, 0.5, 0.25]) { const o = s === 6 ? wall(6, 0, { H: 4 }) : wall(s); if (s === 6) (o.kinds.조각.parts = [box([0, 2, 0], [3, 2, 0.1])]), (o.first = [{ kind: '조각', at: { p: [0, 0, 0] } }]); say(`너비 6m 높이 4m 두께 20cm 돌벽. 한 변 ${s}m 조각 ${o.first.length}개`, pass(make(o.kinds, o.first))); }
    for (const n of [1, 4, 20]) say(`같은 벽을 한 물건의 부분 ${n}개로`, pass(make({ 벽: { mat: '막', parts: Array.from({ length: n }, (_, i) => box([-3 + (6 / n) * (i + 0.5), 2, 0], [3 / n, 2, 0.1])) } }, [{ kind: '벽', at: { p: [0, 0, 0] } }])));
  },
  '산 것': () => {
    const form = { mat: '살', parts: [box([0, 0.85, 0], [0.22, 0.85, 0.12], { fill: 0.7 })] };
    say('아무것도 없음', pass(make({}, [])));
    say('사이에 사람 하나', pass(make({}, [], { people: [man(1, [0, 0, 0])] })));
    say('사이에 아이 하나(귀 높이 0.8m)', pass(make({}, [], { people: [man(1, [0, 0, 0], { tall: 1.1, kg: 18, age: 6 })] }), [0, 0.8, -L], [0, 0.8, L]));
    say('어깨를 맞대고 선 사람 일곱', pass(make({}, [], { people: [-3, -2, -1, 0, 1, 2, 3].map((i) => man(i + 4, [i * 0.45, 0, 0])) })));
    for (const n of [1, 7]) say(`같은 살덩이(산 것이 아님, 높이 1.7m 너비 0.44m) ${n}개`, pass(make({ 고기: form }, Array.from({ length: n }, (_, i) => ({ kind: '고기', at: { p: [(i - (n - 1) / 2) * 0.45, 0, 0] } })))));
    say('같은 살덩이. 너비 0.62m', pass(make({ 고기: { mat: '살', parts: [box([0, 0.85, 0], [0.31, 0.85, 0.12], { fill: 0.7 })] } }, [{ kind: '고기', at: { p: [0, 0, 0] } }])));
  },
  매달림: () => {
    const kinds = { 널: { mat: '막', parts: [box([0, 1.5, 0], [2, 1.5, 0.05])] }, 말뚝: { mat: '막', parts: [box([0, 0.1, 0], [0.05, 0.1, 0.05])] } };
    say('세워 놓은 돌널(4 × 3m, 10cm)', pass(make(kinds, [{ kind: '널', at: { p: [0, 0, 0] } }])));
    say('같은 널을 말뚝에 매달아 둠', pass(make(kinds, [{ kind: '말뚝', at: { p: [6, 0, 6] } }, { kind: '널', at: { hung: 0, p: [0, 0, 0] } }])));
  },
  '흐르는 것과 담긴 것': () => {
    const w = make({ 큰통: { mat: '나무', holds: 4000, opens: 1, parts: [box([0, 1, 0.98], [1, 1, 0.02]), box([0, 1, -0.98], [1, 1, 0.02]), box([0.98, 1, 0], [0.02, 1, 1]), box([-0.98, 1, 0], [0.02, 1, 1]), box([0, 0.02, 0], [1, 0.02, 1])] }, 모래: { mat: '흙', flows: 1 } }, [{ kind: '모래', n: 8000, at: { p: [0, 0, 0] } }]);
    show('모래 8t 더미의 모양', w.T.form(w.T.all()[0].k).hi);
    say('모래 8t 더미(귀 높이 0.6m)', pass(w, [0, 0.6, -3], [0, 0.6, 3]));
    say('같은 모양의 흙으로 쌓은 땅', pass(make({}, [], { g: ground((x, z) => (Math.max(Math.abs(x), Math.abs(z)) < 1.3 ? 150 : 0)) }), [0, 0.6, -3], [0, 0.6, 3]));
    for (const n of [0, 3500]) say(`두께 4cm 나무통(2m). 담긴 물 ${n}kg`, pass(make({ 큰통: { mat: '나무', holds: 4000, opens: 1, parts: [box([0, 1, 0.98], [1, 1, 0.02]), box([0, 1, -0.98], [1, 1, 0.02]), box([0.98, 1, 0], [0.02, 1, 1]), box([-0.98, 1, 0], [0.02, 1, 1]), box([0, 0.02, 0], [1, 0.02, 1])] } }, [{ kind: '큰통', at: { p: [0, 0, 0] } }, ...(n ? [{ kind: '물', n, at: { in: 0 } }] : [])]), [0, 1, -L], [0, 1, L]));
    say('물속 2m에 잠긴 귀와 물 밖 1m의 입', pass(make({}, [], { g: ground((x, z) => (Math.max(Math.abs(x), Math.abs(z)) < 6 ? -300 : 0), (x, z) => (Math.max(Math.abs(x), Math.abs(z)) < 6 ? 290 : 0)) }), [0, -2, 0], [0.5, 1, 0]));
  },
  '젖음과 탐': () => {
    const kinds = { 짚벽: { mat: '짚막', parts: [box([0, 2, 0], [3, 2, 0.05])] } };
    for (const s of [{}, { wet: 1 }, { burnt: 0.9 }]) { const w = make(kinds, [{ kind: '짚벽', at: { p: [0, 0, 0] } }], { init: (w) => { if (Object.keys(s).length) w.own.things.do.turn(w.T.all()[0].k, s); } }); say('짚벽 ' + JSON.stringify(s), pass(w), '1㎡ 무게(진짜 kg)', w.T.kg(w.T.all()[0].k) / 24, '하중', w.T.load(w.T.all()[0].k) / 24); }
  },
  '쪼갠 방': async () => {
    const { chance } = await import(ENG + '/engine/0-kernel/rand.js'), { least } = await import(ENG + '/engine/0-kernel/sound.js');
    for (const n of [1, 2, 3, 4]) {
      const [K, F] = cell(n), w = make(K, F), V = []; let heard = 0;
      for (let i = 0; i < 60; i++) { const c = (k) => chance(7, i, k, 0), A = [-1.7 + 3.4 * c('a'), 1.2, -1.7 + 3.4 * c('b')], B = [-1.7 + 3.4 * c('e'), 1.6, 2.5 + 4 * c('d')], d = Math.hypot(A[0] - B[0], 0.4, A[2] - B[2]), p = w.bench.from.muffles(B, A, least(1, d, 0.02)); if (fade(1, farther(d, p)) > 0.02) heard++; V.push(p); }
      V.sort((a, b) => a - b);
      show(`닫힌 돌방(벽 30cm). 벽마다 ${n * n}조각. 멈춰 선 것 ${w.T.all().filter((o) => w.T.still(o.k)).length}/${F.length}. 안팎 예순 쌍 가운데 외침이 들리는 쌍`, heard, '남는 몫 가운데', V[30], '가장 큰', V[59], '벽을 바로 지나는 몫', through(750));
    }
  },
  '방의 자리': async () => {
    const { chance } = await import(ENG + '/engine/0-kernel/rand.js'), { least } = await import(ENG + '/engine/0-kernel/sound.js');
    for (const n of [1, 3]) for (const s of [0, 0.3, 0.7, 1, 1.5]) {
      const [K, F] = cell(n), w = make(K, F.map((o) => ({ ...o, at: { p: [o.at.p[0] + s, o.at.p[1], o.at.p[2] + s] } }))); let heard = 0, most = 0;
      for (let i = 0; i < 60; i++) { const c = (k) => chance(7, i, k, 0), A = [-1.7 + 3.4 * c('a') + s, 1.2, -1.7 + 3.4 * c('b') + s], B = [-1.7 + 3.4 * c('e') + s, 1.6, 2.5 + 3 * c('d') + s], d = Math.hypot(A[0] - B[0], 0.4, A[2] - B[2]), p = w.bench.from.muffles(B, A, least(1, d, 0.02)); if (fade(1, farther(d, p)) > 0.02) heard++; most = Math.max(most, p); }
      show(`벽마다 ${n * n}조각인 닫힌 방을 통째로 ${s}m 옮김. 예순 쌍 가운데 들리는 쌍`, heard, '가장 큰 몫', most);
    }
  },
  // 2. 적힌 것을 열 배 · 십분의 일
  무게: () => { for (const dens of [0.05, 0.5, 5, 50, 500, 5000, 50000]) say(`너비 30m 높이 30m 두께 10cm. 1㎡에 ${dens / 10}kg`, pass(make({ 벽: { mat: '막', parts: [box([0, 15, 0], [30, 15, 0.05])] } }, [{ kind: '벽', at: { p: [0, 0, 0] } }], { mats: { 막: { dens } } }))); },
  '돌아온 길': () => { for (const h of [1.2, 1.39, 1.4, 1.41, 1.5, 1.8, 2.4, 4, 8, 16]) say(`담의 높이 ${h}m(귀는 1.4m)`, pass(make({ 벽: { mat: '막', parts: [box([0, h / 2, 0], [40, h / 2, 0.1])] } }, [{ kind: '벽', at: { p: [0, 0, 0] } }]))); },
  너비: () => { for (const d of [0.05, 0.2, 0.4, 0.59, 0.62, 0.8, 1.2, 2, 4]) say(`둥근 것 대신 한 변 ${d}m 기둥(높이 8m)`, pass(make({ 벽: { mat: '막', parts: [box([0, 4, 0], [d / 2, 4, d / 2])] } }, [{ kind: '벽', at: { p: [0, 0, 0] } }]), [0, 1.4, -3], [0, 1.4, 3])); },
  틈: () => {
    for (const g of [0, 0.02, 0.05, 0.09, 0.1, 0.11, 0.15, 0.3, 1, 3]) say(`높이 20m 돌벽 가운데의 세로 틈 ${g}m(두 귀가 틈에서 옆으로 1.5m)`, pass(make({ 벽: { mat: '막', parts: [box([10 + g / 2, 10, 0], [10, 10, 0.1]), box([-10 - g / 2, 10, 0], [10, 10, 0.1])] } }, [{ kind: '벽', at: { p: [0, 0, 0] } }]), [1.5 + g / 2, 1.4, -L], [1.5 + g / 2, 1.4, L]));
    for (const g of [0.05, 0.11, 1, 3]) say(`두 귀가 틈과 한 줄에. 틈 ${g}m`, pass(make({ 벽: { mat: '막', parts: [box([10 + g / 2, 10, 0], [10, 10, 0.1]), box([-10 - g / 2, 10, 0], [10, 10, 0.1])] } }, [{ kind: '벽', at: { p: [0, 0, 0] } }])));
  },
  '틈의 수': () => {
    for (const n of [1, 2, 3, 5]) { const W = 0.8, at = Array.from({ length: n }, (_, i) => (i % 2 ? -1 : 1) * (1.5 + 1.8 * Math.floor(i / 2))).sort((a, b) => a - b), E = [-7.8, ...at.flatMap((x) => [x - W / 2, x + W / 2]), 7.8], P = []; for (let i = 0; i < E.length; i += 2) P.push(box([(E[i] + E[i + 1]) / 2, 10, 0], [(E[i + 1] - E[i]) / 2, 10, 0.1])); say(`높이 20m 돌벽의 문(너비 0.8m) ${n}개`, pass(make({ 벽: { mat: '막', parts: P } }, [{ kind: '벽', at: { p: [0, 0, 0] } }]))); }
  },
  울타리: () => { for (const g of [0, 0.04, 0.08, 0.09, 0.11, 0.15, 0.3]) { const a = 0.1, n = Math.floor(16 / (a + g)); const K = { 울: { mat: '막', parts: Array.from({ length: n }, (_, i) => box([(i - (n - 1) / 2) * (a + g), 5, 0], [a / 2, 5, 0.02])) } }; const w = make(K, [{ kind: '울', at: { p: [0, 0, 0] } }]); const V = [0, 0.03, 0.07, 0.11, 0.17].map((x) => pass(w, [x, 1.4, -L], [x, 1.4, L])); show(`살 10cm, 사이 ${g * 100}cm(트인 몫 ${Math.round((100 * g) / (a + g))}%). 귀를 옆으로 조금씩 옮기며 남는 몫`, V); } },
  '물결의 길이': () => { show('너비 0.2 · 0.7 · 2m 것이 막는 몫', [0.2, 0.7, 2].map(narrow), '소리마다 달리 줄 수 있는 칸이 있나: pass 에 넘기는 것은 두 점과 바닥뿐이다'); },
  거리: () => { for (const d of [0.3, 1, 3, 10, 30, 100, 1000]) show('거리', d, '크기 1의 소리', fade(1, d), '벽(100kg/㎡) 너머', fade(1, farther(d, through(100)))); },
  // 4. 구멍에 든 힘보다 많이 나오나
  // 제 물건에 갇힌 소리: 넘어진 돌판이 제 자리에서 내는 소리. 듣는 쪽만 바꾼다
  '제 몸': () => {
    for (const [n, h] of [['돌멩이(0.2m)', [0.1, 0.07, 0.08]], ['돌(0.7m)', [0.35, 0.07, 0.08]], ['돌판(2 × 2 × 0.2m)', [1, 0.1, 1]], ['돌덩이(1.5m)', [0.75, 0.75, 0.75]]]) { const w = make({ 것: { mat: '막', parts: [box([0, h[1], 0], h)] } }, [{ kind: '것', at: { p: [0, 0, 0] } }]); show(n + '이 떨어져 난 소리(그것의 밑바닥 가운데). 3m 떨어진 귀에 남는 몫', Object.fromEntries(Object.entries({ '+x쪽': [3, 1.6, 0], '-x쪽': [-3, 1.6, 0], '+z쪽': [0, 1.6, 3], '-z쪽': [0, 1.6, -3] }).map(([k, e]) => [k, pass(w, e, w.T.at(w.T.all()[0].k, 0).p)]))); }
  },
  // 같은 일을 엔진으로: 1m 위에서 떨어진 것의 소리를 네 쪽 4m에 선 사람이 듣는다
  '떨어진 돌판': () => {
    for (const [n, h, dens] of [['돌판 2 × 2 × 0.2m', [1, 0.1, 1], 2500], ['같은 무게의 덩이 0.58m', [0.29, 0.29, 0.29], 10251], ['돌덩이 0.7m', [0.35, 0.35, 0.35], 2500], ['돌덩이 0.55m', [0.275, 0.275, 0.275], 2500]]) {
      const w = world([man(1, [4, 0, 0]), man(2, [-4, 0, 0]), man(3, [0, 0, 4]), man(4, [0, 0, -4])], [{ kind: '것', at: { p: [0, 1, 0] } }], Object.fromEntries([1, 2, 3, 4].map((k) => [k, [[rest(1e6)]]])), { more: { kinds: { 것: { mat: '막', parts: [box([0, h[1], 0], h)] } }, mats: { 막: { dens } } } });
      w.run(6);
      show(n, 'kg', w.T.kg(w.T.all().find((o) => o.kind === '것').k), '들린 크기 [+x, -x, +z, -z]', [1, 2, 3, 4].map((k) => (w.log[k] ?? []).flatMap((v) => v.heard ?? []).map((o) => o.loud)[0] ?? 0));
    }
  },
  // 부르는 데: 자는 사람과 벽
  부름: () => {
    const K = { 벽: { mat: '막', parts: [box([0, 5, 0], [8, 5, 0.15])] } };
    for (const [n, F] of [['벽 없음', []], ['한 덩이 돌벽', [{ kind: '벽', at: { p: [0, 0, 0] } }]], ['반 미터 돌을 쌓은 벽', wall(0.5, 0, { W: 15, H: 10, T: 0.3 }).first]]) {
      const w = world([man(1, [0, 0, -2], { at: { pose: 'lie', asleep: 1 }, body: { hunger: 5, thirst: 5, tired: 60, sleepy: 90, gut: 0 } }), man(2, [0, 0, 2])], F, { 1: [[rest(1e6)]], 2: [{ acts: [rest(50)], say: { to: 'all', loud: 1, c: { s: 'hunger', w: 'i' } } }] }, { more: { kinds: { ...K, ...wall(0.5, 0, { W: 15, H: 10, T: 0.3 }).kinds }, mats: MATS } });
      w.run(8);
      show(n, '자던 사람이 깼나', !w.own.bodies.read.of(w.k(1)).asleep);
    }
  },
};
for (const n of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(D)) { show('\n== ' + n); try { await D[n](); } catch (e) { show('돌릴 수 없음', String(e.stack).slice(0, 500)); } }
