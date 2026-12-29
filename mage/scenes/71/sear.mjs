// 검토 71 R: 데는 것. MAGE=<R 의 mage 폴더> node scenes/71/sear.mjs [이름]
const root = process.env.MAGE ?? decodeURIComponent(new URL('../..', import.meta.url).pathname).replace(/\/$/, ''), E = root + '/engine/';
const kit = await import(E + 'test/kit.js'), { man, rest } = kit;
const { scene } = await import(E + 'test/kit4.js');
const only = process.argv[2] ?? '';
const say = (n, f) => { if (only && !n.startsWith(only)) return; const t0 = Date.now(); try { console.log(`[${n}]`, f(), `(${((Date.now() - t0) / 1000).toFixed(1)}초)`); } catch (e) { console.log(`[${n}] 선다:`, e.stack.slice(0, 500)); } };
const box = (mat, h, x = {}) => ({ mat, parts: [{ block: [0, h[1], 0], h }], ...x });
const kinds = { 판돌: box('돌', [0.5, 0.05, 1]), 반돌: box('돌', [0.5, 0.05, 0.5]), 큰토막: box('나무', [0.12, 0.12, 0.35]) };
const who = (p, pose, body = {}) => man(1, p, { body: { hunger: 20, thirst: 20, tired: 20, sleepy: 8, gut: 0, ...body }, at: { p, dir: [0, 1], pose } });
const set = (first, o = {}) => scene(first, { sky: '맑음', plans: { 1: [[rest(1e6)]] }, ...o, more: { kinds, ...o.more } });
const B = (w) => w.own.bodies.read.of(w.k(1)), r = (v) => +v.toFixed(3);
const heat = (w, o, T) => w.own.things.do.turn(o.k, { heat: T - (o.s.heat ?? 0), ...(o.s.spot ? { spot: -o.s.spot } : {}) });
const all = (w, kind) => w.T.all().filter((o) => o.kind === kind);
const wounds = (w) => JSON.stringify(Object.fromEntries(Object.entries(B(w).wounds).map(([k, v]) => [k, r(v)]))) + ` 앓음 ${r(B(w).sick)} ${B(w).alive ? '' : '숨짐'}`;
// 구들: T 도에 pre 분, 그다음 hot 도에 sec 초, 다시 T 도에 두 분
const ondol = (T, pre, hot, sec) => {
  const w = set([{ kind: '판돌', at: { p: [0, 0, 0] } }], { people: [who([0, 0.1, 0], 'lie')] });
  for (let i = 0; i < pre; i++) { heat(w, w.find('판돌'), T); w.run(60); }
  const a = wounds(w);
  if (sec) { heat(w, w.find('판돌'), hot); w.run(sec); }
  heat(w, w.find('판돌'), T); w.run(60); heat(w, w.find('판돌'), T); w.run(60);
  return `${pre}분 뒤 ${a} | 끝 ${wounds(w)}`;
};
for (const T of [46, 50, 54, 56]) say('자국 ' + T, () => { const w = set([{ kind: '판돌', at: { p: [0, 0, 0] } }], { people: [who([0, 0.1, 0], 'lie')] }); for (let i = 0; i < 120; i++) { heat(w, w.find('판돌'), T); w.run(60); } return wounds(w) + ' 적힌 자국 ' + JSON.stringify(Object.values(B(w).sear).map((x) => [x.w, r(x.u), r(x.p)])); });
for (const T of [50, 54]) for (const pre of [1, 10, 120]) for (const hot of [0, 66]) say(`구들 ${T}도 ${pre}분 뒤 ${hot ? hot + '도 한 분' : '그대로'}`, () => ondol(T, pre, hot, hot ? 60 : 0));
say('구들 30도 120분 뒤 66도 한 분', () => ondol(30, 120, 66, 60));
// 같은 돌을 반으로 갈라 놓으면
const lie = (kind, n) => { const w = set(n === 1 ? [{ kind: '판돌', at: { p: [0, 0, 0] } }] : [{ kind: '반돌', at: { p: [0, 0, -0.5] } }, { kind: '반돌', at: { p: [0, 0, 0.5] } }], { people: [who([0, 0.1, 0], 'lie')] }); for (let i = 0; i < 3; i++) { for (const o of all(w, kind)) heat(w, o, 70); w.run(60); } return wounds(w); };
say('조각 하나', () => lie('판돌', 1));
say('조각 둘', () => lie('반돌', 2));
// 생채기 하나가 가라앉은 앓음을 되살리나
say('생채기', () => { const w = set([], { people: [who([0, 0, 0], 'lie')] }), k = w.k(1), S = (o) => w.bench.sub.submit([o], 0); w.run(2); S(['bodies.hurt', k, 'body', 45]); w.run(3); const a = B(w).sick; S(['bodies.ail', k, -a]); w.run(3); const b = B(w).sick; S(['bodies.hurt', k, 'leg', 0.01]); w.run(3); return `맞은 뒤 ${r(a)}, 다 가라앉은 뒤 ${r(b)}, 다리에 0.01 긁힌 뒤 ${r(B(w).sick)}`; });
// 저장해 이으면 같은가: 데는 가운데에 저장
say('저장', () => {
  const mk = (saved) => set([{ kind: '판돌', at: { p: [0, 0, 0] } }], { people: [who([0, 0.1, 0], 'lie')], ...(saved ? { saved } : {}) });
  const w = mk(); heat(w, w.find('판돌'), 62); w.run(97);
  const s = JSON.parse(JSON.stringify((w.save ?? w.bench.save)())), v = mk(s); w.run(400); v.run(400);
  return `줄곧 ${wounds(w)} | 이은 ${wounds(v)} | 몸이 글자까지 같나 ${JSON.stringify(B(w)) === JSON.stringify(B(v))}`;
});
// 아무 일도 없어야 하는 장면: 맑은 날 맨땅에 누운 이 한 시간, 36도 돌
say('짝 맨땅', () => { const w = set([], { people: [who([0, 0, 0], 'lie')] }); w.run(3600); return wounds(w) + ' sear ' + JSON.stringify(B(w).sear); });

// 진짜 불: 1.1m 곁에 누운 이. 토막 하나가 타는 곁에 두 시간 뒤(또는 5분 뒤) 짚 한 단이 던져진다. 셈은 법칙이 한다
const fire = (pre, d, n) => {
  const w = set([{ kind: '큰토막', at: { p: [d, 0, 0] } }], { people: [who([0, 0, 0], 'lie')], light: [['큰토막', 0]] }), L = [];
  for (let i = 0; i < pre; i++) { w.run(60); if (i % Math.ceil(pre / 6) === 0) L.push(r(w.bench.from.burn.warmth([0, 0.2, 0], 0.2, w.k(1)).q)); }
  const a = wounds(w);
  if (n) { w.bench.sub.submit([['things.gain', { kind: '짚단', n }, { p: [d, 0.25, 0] }, '재어 봄']], 0); }
  const M = []; for (let i = 0; i < 6; i++) { w.run(60); M.push(r(w.bench.from.burn.warmth([0, 0.2, 0], 0.2, w.k(1)).q)); }
  return `쬔 열 ${L.join(' ')} ${a} | 짚 ${n}: ${M.join(' ')} 끝 ${wounds(w)}`;
};
for (const [pre, d, n] of [[90, 1, 0], [90, 1, 1], [5, 1, 0], [5, 1, 1]]) say(`불 ${pre}분 ${d}m 짚${n}`, () => fire(pre, d, n));

// 상관없는 일이 셈을 바꾸나: 50도에서 한 분에 1도씩 오르는 돌에 누운 이. 6m 떨어진 데서 딴 사람이 자꾸 자세를 바꾼다
for (const busy of [0, 1]) say('곁의 딴 일 ' + busy, () => {
  const { pose } = kit;
  const w = scene([{ kind: '판돌', at: { p: [0, 0, 0] } }], { sky: '맑음', people: [who([0, 0.1, 0], 'lie'), man(2, [6, 0, 0], { body: { hunger: 20, thirst: 20, tired: 5, sleepy: 8, gut: 0 }, at: { p: [6, 0, 0] } })], plans: { 1: [[rest(1e6)]], 2: busy ? Array.from({ length: 400 }, (_, i) => [pose(i % 2 ? 'stand' : 'sit'), rest(3)]) : [[rest(1e6)]] }, more: { kinds } });
  for (let i = 0; i < 16; i++) { heat(w, w.find('판돌'), 50 + i); w.run(60); }
  return wounds(w);
});
// 맞은 것으로도 가라앉은 앓음이 되살아나나(줄기에도 있던 것인지)
say('생채기맞음', () => { const w = set([], { people: [who([0, 0, 0], 'lie')] }), k = w.k(1), hit = (J, y) => w.bench.sub.submit([['blows.put', { on: k, p: [0, 0.2, y], at: [0, 0.2, y], dir: [0, -1, 0], J, P: 20, E: J, foot: 0.005, round: 0.03, hard: 1e9 }]], 0); w.run(2); hit(90, 0); w.run(3); const a = B(w).sick, u = wounds(w); w.bench.sub.submit([['bodies.ail', k, -a]], 0); w.run(3); hit(8, -0.7); w.run(3); return `맞은 뒤 ${u}, 앓음을 0으로 되돌린 뒤 살짝 맞으면 ${wounds(w)}`; });

for (const [pre, d, n] of [[90, 1.2, 0], [90, 1.2, 0.15], [40, 1.2, 0.15], [10, 1.2, 0.15]]) say(`모닥불 ${pre}분 ${d}m 짚${n}`, () => fire(pre, d, n));

// 모닥불 곁에 오래 앉았다가 짚 한 줌이 확 탄다(짚은 처음부터 거기 있고, pre 분 뒤에 붙인다). alone 이면 모닥불 없이 짚만
const flare = (pre, n, alone) => {
  const w = set([...(alone ? [] : [{ kind: '큰토막', at: { p: [1.2, 0, 0] } }]), { kind: '짚단', n, at: { p: [-1, 0, 0] } }], { people: [who([0, 0, 0], 'lie')], light: alone ? [] : [['큰토막', 0]] }), Q = () => r(w.bench.from.burn.warmth([0, 0.2, 0], 0.2, w.k(1)).q);
  w.run(pre * 60); const a = `${Q()}W ${wounds(w)}`, o = w.find('짚단'), t = w.own.time.read.now();
  w.own.things.do.turn(o.k, { heat: 500 - (o.s.heat ?? 0) }); w.own.fire.do.light({ k: o.k, t });
  const M = []; for (let i = 0; i < 5; i++) { w.run(60); M.push(Q()); }
  return `앞 ${a} | 짚이 탄 다섯 분 ${M.join(' ')} 끝 ${wounds(w)}`;
};
for (const n of [0.5, 1]) for (const [pre, alone] of [[2, 1], [5, 0], [30, 0], [90, 0]]) say(`확탐 짚${n} ${alone ? '짚만' : '모닥불 ' + pre + '분 뒤'}`, () => flare(pre, n, alone));
