// 감사 59나의 장면. 쓰기: ENG=<엔진 폴더> node scenes/laws/s59b.mjs <장면>. 폴더가 없으면 이 나무의 엔진
const ENG = process.env.ENG ?? new URL('../../engine', import.meta.url).pathname;
const { yard, live, one } = await import(ENG + '/test/yard.js');
const { load } = await import(ENG + '/0-land/load.js');
const DAY = 86400, HOUR = 3600, r = (v, n = 4) => (v === null || v === undefined ? v : +v.toFixed(n));
const mild = { day: 20, night: 20, rain: 0 }, rain = { sky: '비', mm: 1, air: mild };
const say = (...a) => console.log(...a);
// 겹치지 않게 놓는 자리들
const spot = (i) => [-6.25 + (i % 6) * 2.5, 0, -6.25 + Math.floor(i / 6) * 2.5];
const S = {
  // 162. 삭은 몫 · 무게 · 재가 될 몫 · 통 속 · 숨진 몸을 한 마당에
  흙: () => {
    const meat = (ash) => [{ mat: '날것', parts: [{ block: [0, 0.05, 0], h: [0.1, 0.05, 0.1] }] }, { of: { 물: 0.5, 단백질: 0.5 * (1 - ash), 광물: 0.5 * ash } }],
      tub = (th) => [{ mat: '나무', opens: 1, holds: 20, parts: [{ block: [0, th / 2, 0], h: [0.15, th / 2, 0.15] }, ...[1, -1].flatMap((s) => [{ block: [s * 0.145, 0.2, 0], h: [0.005, 0.2, 0.15] }, { block: [0, 0.2, s * 0.145], h: [0.14, 0.2, 0.005] }])] }, {}];
    const A = [0.3, 0.45, 0.49, 0.51, 0.6, 0.9], kinds = { ...Object.fromEntries(A.map((a) => ['고기' + a, meat(a)])), 통1: tub(0.01), 통6: tub(0.06) };
    const L = [
      ...[0.4, 0.5, 0.55, 0.75, 1].map((v) => ['나물 삭음 ' + v, { kind: '나물', n: 1, s: { rot: v } }]),
      ...[0.05, 0.5, 5].map((n) => ['거름 ' + n + 'kg', { kind: '거름', n }]),
      ...A.map((a) => ['재 ' + a, { kind: '고기' + a, n: 1, s: { rot: 1 } }]),
      ['조개 삭음 1', { kind: '조개', n: 10, s: { rot: 1 } }],
      ['달걀 삭음 1', { kind: '달걀', n: 10, s: { rot: 1 } }],
      ['물고기 삭음 1', { kind: '물고기', n: 5, s: { rot: 1 } }],
      ['갈대 삭음 1', { kind: '갈대', n: 1, s: { rot: 1 } }], ['옷 삭음 1', { kind: '옷', n: 1, s: { rot: 1 } }],
    ];
    const first = L.map(([, o], i) => ({ ...o, at: { p: spot(i) } }));
    const i1 = first.length; first.push({ kind: '통1', n: 1, at: { p: spot(i1) } }, { kind: '통6', n: 1, at: { p: spot(i1 + 1) } });
    first.push({ kind: '거름', n: 2, at: { in: i1 } }, { kind: '거름', n: 2, at: { in: i1 + 1 } });
    const w = live(yard('river', { ...rain, kinds, first, people: [one(1, spot(i1 + 2), { at: { pose: 'lie' } })] }), { plans: {} });
    const b = w.own.bodies.read.all()[0], sum = (p) => { let s = 0; for (const x of [-0.5, 0, 0.5]) for (const z of [-0.5, 0, 0.5]) s += w.own.ground.read.fed(p[0] + x, p[2] + z, 0); return s; };
    w.own.bodies.do.die(b.k, w.own.time.read.now(), '시험'); w.own.things.do.turn(b.k, { rot: 1 });
    const ks = L.map(([, o], i) => w.T.all().find((x) => x.kind === o.kind && x.at.p && Math.abs(x.at.p[0] - spot(i)[0]) < 0.3 && Math.abs(x.at.p[2] - spot(i)[2]) < 0.3)), kg0 = ks.map((x) => x && w.T.kg(x.k));
    const D = +(process.env.DAYS ?? 4); w.run(D * DAY);
    say('나흘 뒤 [처음 kg → 남은 kg, 땅심 g]', '젖음', r(w.own.ground.read.moist(0, 0)));
    L.forEach(([n], i) => say(' ', n, r(kg0[i], 3), '→', ks[i] && w.T.of(ks[i].k) ? r(w.T.kg(ks[i].k), 3) : 0, '땅심', r(1000 * sum(spot(i)), 3)));
    for (const [n, j] of [['바닥 1cm 통에 담은 거름 2kg', 0], ['바닥 6cm 통', 1], ['숨진 몸 63kg 삭음 1', 2]]) say(' ', n, '땅심', r(1000 * sum(spot(i1 + j)), 3), j < 2 ? '남은 ' + r(w.T.all().filter((o) => o.at.in !== undefined).map((o) => w.T.kg(o.k))[j] ?? 0, 3) : '삭음 ' + w.T.of(b.k).s.rot);
  },
  // 162. 같은 살 63kg: 숨진 몸과 고깃덩이 · 넓게 편 거름 · 통 속이 왜 안 섞이나 · 젖음과 따뜻함
  살: () => {
    for (const [name, air, sky] of [['20도 비', mild, 1], ['5도 비', { day: 5, night: 5, rain: 0 }, 1], ['35도 비', { day: 35, night: 35, rain: 0 }, 1], ['-5도 비', { day: -5, night: -5, rain: 0 }, 1], ['20도 맑음', mild, 0]]) {
      const kinds = { 살덩이: [{ mat: '살', parts: [{ block: [0, 0.12, 0], h: [0.15, 0.12, 0.85] }] }, { of: { 물: 0.64, 단백질: 0.17, 기름: 0.14, 광물: 0.05 } }], 편거름: [{ mat: '거름', parts: [{ block: [0, 0.01, 0], h: [1, 0.01, 1] }] }, { of: { 물: 0.55, 부식: 0.3, 광물: 0.15 } }] };
      const w = live(yard('river', { ...(sky ? rain : {}), air, kinds, first: [{ kind: '살덩이', at: { p: [-4, 0, -4] }, s: { rot: 1 } }, { kind: '편거름', at: { p: [4, 0, 4] } }, { kind: '거름', n: 0.5, at: { p: [-4, 0, 4] } }], people: [one(1, [4, 0, -4], { at: { pose: 'lie' } })] }), { plans: {} }), G = w.own.ground.read;
      const b = w.own.bodies.read.all()[0]; w.own.bodies.do.die(b.k, w.own.time.read.now(), '시험'); w.own.things.do.turn(b.k, { rot: 1 });
      const m = w.all('살덩이')[0], kg = w.T.kg(m.k); w.run(DAY);
      const C = []; for (let x = 2.75; x < 5.5; x += 0.5) for (let z = 2.75; z < 5.5; z += 0.5) if (G.fed(x, z, 0) > 0) C.push(r(1000 * G.fed(x, z, 0), 2));
      say(name, '젖음', r(G.moist(0, 0), 2), '| 고깃덩이', r(kg, 1), 'kg 땅심 g', r(1000 * G.fed(-4, -4, 1), 2), '| 숨진 몸', r(w.T.kg(b.k), 1), 'kg 땅심', r(1000 * G.fed(4, -4, 1), 2), '| 거름 0.5kg', r(1000 * G.fed(-4, 4, 1), 3), '| 2m로 편 거름: 땅심이 오른 칸마다 g', C.join(' '));
    }
  },
  // 163. 여윈 만큼 · 거리 · 많이 달리는 것과 적게 달리는 것 · 들의 풀
  땅심: () => {
    const g = { grown: 0.066, wears: 0.3, poor: { least: 0.68, slope: 1.08 } };
    const L = [['본디', 0, 0], ...[-0.0006, -0.003, -0.006, -0.06, -0.6, 0.006, 0.06].map((v) => [v + 'kg', 0, v]), ...[0.4, 0.8, 1.0, 1.5].map((d) => ['-0.006kg 이 ' + d + 'm 옆', d, -0.006])];
    const W = [['들의 채소 본디', 0], ['들의 채소 -0.06', -0.06], ['들의 채소 +0.06', 0.06]];
    const plants = [...L.map((_, i) => ({ kind: '밀 포기', p: spot(i), bears: ['밀'], t: { grown: 0, sown: 1 } })), ...W.map((_, i) => ({ kind: '채소 포기', p: spot(L.length + i), bears: ['채소'] }))];
    const w = live(yard('sky', { sky: '비', mm: 1, plants, grow: [{ kind: '밀', plants: L.map((_, i) => i), gives: { 밀: 18 }, ...g, grown: g.grown * L.length / L.length }, { kind: '채소', plants: W.map((_, i) => L.length + i), day: 30, wet: 30, max: 900 }] }), { plans: {} }), G = w.own.ground;
    L.forEach(([, d, v], i) => v && G.do.feed(spot(i)[0] + d, spot(i)[2], 0, v));
    W.forEach(([, v], i) => v && G.do.feed(spot(L.length + i)[0], spot(L.length + i)[2], 0, v));
    const f0 = plants.map((p) => G.read.fed(p.p[0], p.p[2], 0.9)); w.run(2 * DAY);
    const A = w.own.growth.read.all();
    L.forEach(([n], i) => say(' 밀', n, '이틀에 자란 몫', r(A[i].grown), '땅심이 달라진 만큼 g', r(1000 * (G.read.fed(plants[i].p[0], plants[i].p[2], 0.9) - f0[i]), 3)));
    W.forEach(([n], i) => { const j = L.length + i, H = w.T.kept(A[j].k); say(' ' + n, '달린 채소', r(H.reduce((s, x) => s + x.n, 0), 2), 'kg', r(H.reduce((s, x) => s + w.T.kg(x.k), 0), 2), '든 질소 g', r(H.reduce((s, x) => s + 1000 * w.T.kg(x.k) * 0.013 * 0.16, 0), 2), '땅심이 달라진 만큼 g', r(1000 * (G.read.fed(plants[j].p[0], plants[j].p[2], 0.9) - f0[j]), 3)); });
  },
  // 163. 뽑아 쓰는 양: 밭의 날마다 몫(fields.day)과 베어 낸 몫(wears). 달리는 양 · 가뭄 · 가득 달림
  뽑기: () => {
    const L = [['여느', { day: 4, max: 400 }], ['열 배 달림', { day: 40, max: 400 }], ['십분의 일', { day: 0.4, max: 400 }], ['가득 달려 안 남', { day: 4, max: 0.001 }], ['목이 말라 덜 남', { day: 4, max: 400, dry: { days: 5, times: 0.1, worst: 0.01 } }]];
    const plants = L.map((_, i) => ({ kind: '채소 포기', p: spot(i * 2), bears: ['채소'] })), poor = { least: 0.63, slope: 1.08 };
    const w = live(yard('sky', { plants, grow: L.map(([, g], i) => ({ kind: '채소', plants: [i], wet: g.day, poor, ...g })), fields: L.map((_, i) => ({ what: '밭' + i, plants: [i], tired: 0.0001, day: 0.05 })) }), { plans: {} }), G = w.own.ground;
    const f0 = plants.map((p) => G.read.fed(p.p[0], p.p[2], 0.9)); w.run(6 * DAY);
    const A = w.own.growth.read.all();
    L.forEach(([n], i) => { const H = w.T.kept(A[i].k); say(' ', n, '달린 kg', r(H.reduce((s, x) => s + w.T.kg(x.k), 0), 2), '든 질소 g', r(H.reduce((s, x) => s + 1000 * w.T.kg(x.k) * 0.013 * 0.16, 0), 3), '땅에서 빠진 질소 g', r(-1000 * (G.read.fed(plants[i].p[0], plants[i].p[2], 0.9) - f0[i]), 3)); });
    /* 밀은 */ const v = live(yard('sky', { first: [{ kind: '밀', n: 18, at: { p: [0, 0, 0] } }] }), { plans: {} }); say(' 밀 18', r(v.T.kg(v.all('밀')[0].k), 2), 'kg 에 든 질소 g', r(1000 * v.T.kg(v.all('밀')[0].k) * 0.122 * 0.16, 1), '· 벨 때 빠지는 질소 g', 0.3 * 6);
  },
  // 164. 깊이 · 키 · 물풀 · 뿌리만 잠김 · 정각을 비낀 물 · 갓 싹튼 것
  잠김: () => {
    const kinds = Object.fromEntries([0.1, 1, 10].map((x) => ['풀' + x, [{ mat: '생풀', fill: 0.03, parts: [{ block: [0, 0.15 * x, 0], h: [0.14, 0.15 * x, 0.14] }] }, {}]]));
    const L = [...[0, 0.12, 0.15, 0.18, 0.225, 0.3, 0.9].map((d) => ['풀1', d]), ...[0.012, 0.0225, 0.03].map((d) => ['풀0.1', d]), ...[1.2, 2.25, 3].map((d) => ['풀10', d]), ...[0.9, 1.25, 1.5, 2].map((d) => ['갈대 포기', d]), ['어린나무', 1.2], ['어린나무', 1.95]];
    const w = live(yard('river', { kinds, water: L.map(([, d], i) => [spot(i)[0], spot(i)[2], d * 100]).filter((x) => x[2]), plants: L.map(([kind, d], i) => ({ kind, p: [spot(i)[0], -d, spot(i)[2]], bears: ['나물'] })) }), { plans: {} }), G = w.own.ground.read;
    const D0 = L.map((_, i) => G.water(spot(i)[0], spot(i)[2])); w.run(6 * HOUR);
    const A = w.own.growth.read.all(), F = (k) => w.T.formOf(k).hi[1];
    L.forEach(([k, d], i) => say(' ', k, '키', r(F(k), 2), '물', r(D0[i], 3), '→', r(G.water(spot(i)[0], spot(i)[2]), 3), 'm · 키의', r(D0[i] / F(k), 2), '| 여섯 시간에 시든 몫', r(1 - A[i].live)));
  },
  // 164. 갓 싹튼 것 · 뿌리만 잠긴 스무 날 · 흙에 묻힘 · 정각을 비낀 물난리
  잠김2: () => {
    { const L = [[0.05, 60], [0.5, 60], [1, 60]], w = live(yard('sky', { water: L.map(([, d], i) => [spot(i)[0], spot(i)[2], d]), plants: L.map(([g, d], i) => ({ kind: '밀 포기', p: [spot(i)[0], -d / 100, spot(i)[2]], bears: ['밀'], t: { grown: g, sown: 1 } })) }), { plans: {} });
      w.run(6 * HOUR); say(' 밀 포기 키', r(w.T.formOf('밀 포기').hi[1], 2), 'm, 물 60cm · 자란 몫마다 시든 몫', L.map(([g], i) => g + ': ' + r(1 - w.own.growth.read.all()[i].live)).join(' · ')); }
    { const w = live(yard('brook', { dips: [[0.25, 0.25, 8]], plants: [{ kind: '마 덩굴', p: [0.25, -0.08, 0.25], bears: ['마'] }], grow: [{ kind: '마', plants: [0], day: 1, wet: 1, max: 99 }] }), { plans: {} }), G = w.own.ground, c = G.read.cellOf(0.25, 0.25), W = []; for (let i = 0; i < 20 * 8; i++) { G.do.pour(c, (0.08 - G.read.depth(c)) * 250); w.run(3 * HOUR - 60); W.push(G.read.depth(c)); w.run(60); }
      say(' 뿌리가 스무 날 물속(물 깊이', r(Math.min(...W), 3), '~ 0.08m, 키 0.24): 산 몫', r(w.own.growth.read.all()[0].live), '달린 마', w.many('마')); }
    { const w = live(yard('brook', { plants: [{ kind: '마 덩굴', p: [0.25, 0, 0.25], bears: ['마'] }], grow: [{ kind: '마', plants: [0], day: 1, wet: 1, max: 99 }] }), { plans: {} }), G = w.own.ground; for (const x of [-0.25, 0.25, 0.75]) for (const z of [-0.25, 0.25, 0.75]) G.do.dig(G.read.cellOf(x, z), 0.6);
      w.run(5 * DAY); say(' 흙 60cm 에 묻힌 덩굴 닷새: 땅 높이', r(G.read.y(0.25, 0.25), 2), '산 몫', r(w.own.growth.read.all()[0].live), '달린 마', w.many('마')); }
    for (const [n, a, b] of [['정각을 비낀 50분', 5, 55], ['정각에 걸친 10분', 55, 65]]) { const w = live(yard('brook', { dips: [[0.25, 0.25, 40]], plants: [{ kind: '마 덩굴', p: [0.25, -0.4, 0.25], bears: ['마'] }] }), { plans: {} }), G = w.own.ground, c = G.read.cellOf(0.25, 0.25), D = [];
      let at = 0; const to = (m) => (w.run((m - at) * 60), (at = m)); for (let i = 0; i < 10; i++) { to(60 * i + a); for (let m = a; m < b; m += 1) { G.do.pour(c, (0.38 - G.read.depth(c)) * 250); to(60 * i + m + 1); D.push(G.read.depth(c)); } G.do.pour(c, -G.read.depth(c) * 250); }
      to(605); say(' ' + n + ' 물난리 열 번(깊이', r(Math.min(...D), 2) + 'm): 시든 몫', r(1 - w.own.growth.read.all()[0].live)); }
  },
  // 165. 떠 있는 높이 · 다리 달린 상 · 빈 테두리 · 어린나무의 발치 · 겹친 반쪽 둘 · 성김
  덮임: () => {
    const plate = (h) => ({ block: [0, h + 0.01, 0], h: [0.5, 0.01, 0.5] }), legs = (h, k = 0.01) => [1, -1].flatMap((a) => [1, -1].map((b) => ({ block: [a * 0.49, h / 2, b * 0.49], h: [k, h / 2, k] })));
    const kinds = { 널: [{ mat: '나무', parts: [plate(0)] }, {}], 성긴널: [{ mat: '나무', fill: 0.02, parts: [plate(0)] }, {}], 반널: [{ mat: '나무', parts: [{ block: [-0.25, 0.01, 0], h: [0.25, 0.01, 0.5] }] }, {}],
      테두리: [{ mat: '나무', parts: [1, -1].flatMap((a) => [{ block: [a * 0.485, 0.01, 0], h: [0.015, 0.01, 0.5] }, { block: [0, 0.01, a * 0.485], h: [0.47, 0.01, 0.015] }]) }, {}],
      ...Object.fromEntries([0.04, 0.06, 0.3, 1.5].flatMap((h) => [['상' + h, [{ mat: '나무', parts: [plate(h), ...legs(h)] }, {}]], ['돌' + h, [{ mat: '돌', parts: [{ block: [0, h / 2, 0], h: [0.02, h / 2, 0.02] }] }, {}]]])) };
    const L = [['아무것도 없음', '마 덩굴', []], ['널 0cm', '마 덩굴', [['널', 0]]], ...[0.04, 0.06, 0.3, 1.5].map((h) => ['다리 달린 상 ' + h * 100 + 'cm (한 덩이)', '마 덩굴', [['상' + h, 0]]]), ...[0.04, 0.06, 0.3, 1.5].map((h) => ['돌 넷에 얹은 같은 널 ' + h * 100 + 'cm', '마 덩굴', [...[1, -1].flatMap((a) => [1, -1].map((b) => ['돌' + h, 0, a * 0.45, b * 0.45])), ['널', h]]]),
      ['빈 테두리(가운데 94cm 가 하늘)', '마 덩굴', [['테두리', 0]]], ['성긴 널(채운 몫 0.02)', '마 덩굴', [['성긴널', 0]]], ['반널 하나', '마 덩굴', [['반널', 0]]], ['반널 둘을 포갬', '마 덩굴', [['반널', 0], ['반널', 0.021]]], ['어린나무(키 2.6m) 발치의 널', '어린나무', [['널', 0]]], ['억새(키 1.5m) 발치의 널', '억새 포기', [['널', 0]]]];
    const first = [], plants = L.map(([, kind, T], i) => { const p = spot(i); for (const [k, y, x = 0, z = 0] of T) first.push({ kind: k, at: { p: [p[0] + x, y, p[2] + z] } }); return { kind, p, bears: ['마'] }; });
    const w = live(yard('brook', { kinds, first, plants }), { plans: {} }); w.run(5 * DAY);
    L.forEach(([n], i) => say(' ', n, '| 닷새에 시든 몫', r(1 - w.own.growth.read.all()[i].live)));
  },
  // 166. 무게 · 넓이 · 줄기 · 외다리 · 포갬 · 지나간 짐 · 사람
  눌림: () => {
    const block = (kg, h = 0.15) => [{ mat: '돌', parts: [{ block: [0, kg / 2500 / (8 * h * h), 0], h: [h, kg / 2500 / (8 * h * h), h] }] }, {}], KG = [500, 800, 1200, 1543, 2000, 2400, 5000];
    const kinds = { ...Object.fromEntries(KG.map((k) => ['짐' + k, block(k)])), 좁은짐: block(154, 0.0474), 풀0: [{ mat: '생풀', fill: 0.003, parts: [{ block: [0, 0.12, 0], h: [0.2, 0.12, 0.2] }] }, {}], 풀1: [{ mat: '생풀', fill: 0.03, parts: [{ block: [0, 0.12, 0], h: [0.2, 0.12, 0.2] }] }, {}], 풀2: [{ mat: '생풀', fill: 0.3, parts: [{ block: [0, 0.12, 0], h: [0.2, 0.12, 0.2] }] }, {}],
      외다리: [{ mat: '돌', parts: [{ block: [0, 0.1, 0], h: [0.1, 0.1, 0.1] }, { block: [0, 0.4, 0], h: [0.6, 0.2, 0.6] }] }, {}] };
    const L = [...KG.map((k) => ['짐 ' + k + 'kg / 30cm 네모', '풀1', [['짐' + k, 0]]]), ['같은 압력 · 넓이 십분의 일(154kg)', '풀1', [['좁은짐', 0]]], ['성긴 줄기 0.1배에 500kg', '풀0', [['짐500', 0]]], ['빽빽한 줄기 10배에 5000kg', '풀2', [['짐5000', 0]]], ['외다리 돌상(발 20cm 네모, 위 1.2m)', '풀1', [['외다리', 0]]], ['800kg 둘을 포갬', '풀1', [['짐800', 0], ['짐800', 2 * 800 / 2500 / 0.18 + 0.001]]]];
    const first = [], plants = L.map(([, kind, T], i) => { const p = spot(i); for (const [k, y] of T) first.push({ kind: k, at: { p: [p[0], y, p[2]] } }); return { kind, p, bears: ['마'] }; }), j = L.length;
    plants.push({ kind: '풀1', p: spot(j), bears: ['마'] });
    const w = live(yard('brook', { kinds, first, plants, people: [one(1, spot(j), { at: { pose: 'stand' } })] }), { plans: { 1: [[{ act: { do: 'rest' }, for: 9e6 }]] } }); w.run(2 * HOUR);
    L.forEach(([n, , T], i) => { const x = w.T.all().find((o) => o.kind === T[0][0] && o.at.p && Math.abs(o.at.p[0] - spot(i)[0]) < 0.1 && Math.abs(o.at.p[2] - spot(i)[2]) < 0.1); say(' ', n, '| 실린 무게', x && r(w.T.load(x.k), 0), '| 꺾인 몫', r(1 - w.own.growth.read.all()[i].live)); });
    say('  사람이 두 시간 서 있음 | 꺾인 몫', r(1 - w.own.growth.read.all()[j].live));
    for (const [n, a, b] of [['5000kg 이 정각을 비켜 50분 얹혔다 감', 5, 55], ['정각에 걸쳐 10분', 55, 65]]) { const v = live(yard('brook', { kinds, first: [{ kind: '짐5000', at: { p: [4, 0, 0] } }], plants: [{ kind: '풀1', p: [0, 0, 0], bears: ['마'] }] }), { plans: {} }), k = v.all('짐5000')[0].k, go = (x) => { const o = v.T.of(k); v.own.things.do.move(k, 1, o.at, { p: [x, 0, 0], q: o.at.q ?? [0, 0, 0, 1] }); };
      v.run(a * 60); go(0); v.run((b - a) * 60); const q = v.all('짐5000')[0]; go(4); v.run(3600); say('  ' + n, '| 꺾인 몫', r(1 - v.own.growth.read.all()[0].live), q.at.p.join()); }
  },
  // 185. 물의 깊이 · 키 · 몸무게 · 힘쓰는 몸 · 더미에 깔린 몸 · 지쳐 가라앉는 때 · 업힌 사람
  숨: async () => {
    const { world, man, rest, pose, go } = await import(ENG + '/test/kit.js'), { ground } = await import(ENG + '/test/kit4.js');
    const br = (w, k = 1) => r(w.bench.sense.near(w.k(k)).self.g.breath, 1), start = { more: { top: { start: 36000 } } };
    const pool = (cm, acts, x = {}, first = []) => world([man(1, [0, -cm / 100, 0], { tall: 1.7, kg: 63, ...x, body: { hunger: 10, thirst: 10, tired: 99, sleepy: 10, ...x.body } })], first, { 1: [acts] }, { ground: ground(() => -cm, () => cm), ...start });
    const L = []; for (const cm of [5, 12, 16, 18, 25, 60]) { const w = pool(cm, [pose('lie'), rest(1e6)]); w.run(63); L.push(cm + 'cm ' + br(w)); } say(' 누운 몸이 1분에 모자란 만큼 · 물 깊이마다:', L.join(' · '));
    const M = []; for (const [n, x] of [['키 1.0m 18kg', { tall: 1, kg: 18, age: 5 }], ['키 1.7m 63kg', {}], ['키 1.7m 126kg', { kg: 126 }], ['키 2.4m 200kg', { tall: 2.4, kg: 200 }], ['일흔', { age: 70 }]]) { const w = pool(60, [pose('lie'), rest(1e6)], x); w.run(123); const a = br(w); let t = 123; while (w.own.bodies.read.of(w.k(1)).alive && t < 400) w.run(5), (t += 5); M.push(n + ' 2분에 ' + a + ' 숨진 때 ' + t + '초'); } say(' 몸마다:', M.join(' · '));
    { const w = pool(210, [go([3, -2.1, 0], [-3, -2.1, 0], [3, -2.1, 0])]), v = pool(210, [rest(1e6)]); w.run(60); v.run(60); say(' 깊은 물 바닥에서 1분: 걷는 몸', br(w), w.at(1).map((q) => r(q, 1)).join(), '· 가만한 몸', br(v)); }
    { const kinds = { 짚더미: { mat: '날것', parts: [{ block: [0, 0.5, 0], h: [0.8, 0.5, 1.2] }], fill: 0.1 }, 흙더미: { mat: '흙', parts: [{ block: [0, 0.4, 0], h: [0.8, 0.4, 1.2] }] } }; for (const k of Object.keys(kinds)) { const w = world([man(1, [0, 0, 0], { at: { pose: 'lie' } })], [{ kind: k, at: { p: [0, 0.02, 0] } }], { 1: [[rest(1e6)]] }, { more: { kinds, ...start.more } }); w.run(300); say(' ' + k + '가 온몸을 덮은 5분 뒤 숨', br(w), '산 몸', w.own.bodies.read.of(w.k(1)).alive, '더미 자리', w.T.all().find((o) => o.kind === k).at.p?.map((q) => r(q, 2)).join() ?? '', '몸 자리', w.at(1).map((q) => r(q, 2)).join(), '상처', r(w.own.bodies.read.of(w.k(1)).sick, 1)); } }
    { const w = world([man(1, [0, -0.4, 0], { body: { hunger: 10, thirst: 10, sleepy: 10, tired: 97.5 }, at: { pose: 'crawl' } })], [], { 1: [[rest(1e6)]] }, { ground: ground(() => -250, () => 250), ...start }); let a = null, b = null, y = null; for (let t = 1; t < 1500 && b === null; t++) { w.run(1); const q = w.own.bodies.read.of(w.k(1)); if (a === null && q.g.tired >= 98) a = t; if (br(w) > 0) b = t; } say(' 떠 있던 몸: 지침이 98을 넘은 때', a, '초 · 숨이 막힌 때', b, '초'); }
    { const w = world([man(1, [0, -1.6, 0], { strong: 40, body: { hunger: 10, thirst: 10, sleepy: 10, tired: 98.5 } }), man(2, [0.5, -1.6, 0], { tall: 1.1, kg: 20, body: { hunger: 10, thirst: 10, sleepy: 10, tired: 99 } })], [], { 1: [[rest(10), pose('sit'), rest(1e6)]], 2: [[rest(1e6)]] }, { ground: ground(() => -160, () => 160), ...start }); w.bench.sub.submit([['things.move', w.k(2), 1, w.T.of(w.k(2)).at, { back: w.k(1) }]], 0); let a = null, b = null; const Y = [];
      for (let t = 1; t <= 150; t++) { w.run(1); const now = w.own.time.read.now(); if (t === 8 || t === 20) Y.push(r(w.T.at(w.k(2), now).p[1], 2)); if (t > 5 && a === null && w.bench.from.float.under(w.k(2), now)) a = t; if (t > 5 && b === null && w.own.bodies.read.of(w.k(2)).gasp.r > 0) b = t; } say(' 물 1.6m 에서 업은 이가 앉음: 아이 높이', Y.join(' → '), '| 입이 잠긴 때', a, '초 · 숨이 막혔다고 적힌 때', b, '초 · 150초의 숨', br(w, 2)); }
  },
};
const t0 = Date.now();
await S[process.argv[2]](...process.argv.slice(3));
say('(' + Math.round((Date.now() - t0) / 1000) + '초)');
