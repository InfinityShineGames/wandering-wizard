// 법칙 167 · 168 · 169 의 장면. node scenes/laws/s59c-dry.mjs 이름 …  엔진은 ENG(없으면 여기 것), 뺀 엔진은 ENG=/tmp/s59c/engine CUT=167
const E = process.env.ENG ?? new URL('../../engine', import.meta.url).pathname,
  { scene, ground, cell } = await import(E + '/test/kit4.js'),
  { tub } = await import(E + '/test/kit.js'),
  { steady } = await import(E + '/test/skies.js');
const r = (v, n = 4) => Math.round(v * 10 ** n) / 10 ** n,
  put = (n, x) => console.log((process.env.CUT ? '[뺌 ' + process.env.CUT + '] ' : '') + n + ' ' + JSON.stringify(x)),
  box = (mat, h, x = {}) => ({ mat, parts: [{ block: [0, h[1], 0], h }], ...x }),
  cup = (a, x = {}) => ({ mat: '질그릇', holds: 500, opens: 1, parts: tub([a, 0.1, a], 0.005), ...x });
// first 를 두고 hours 를 살린 뒤 본다. S 처음 상태들
const live = (first, { S = [], hours = 6, at = 10, wind = 4.5, damp, air, cover = 0, kinds = {}, mats, truth, g, rain, after } = {}) => {
  const w = scene(first, { ground: g, more: { kinds, mats, truth, top: { start: at * 3600, first: S.map((s) => ({ s })), sky: steady({ wind, cover, ...(rain ? { rain } : {}), ...(damp !== undefined ? { damp } : {}), ...(air ? { air: { day: air[0], night: air[1] } } : {}) }) } } });
  after?.(w);
  const kg = () => w.T.all().map((o) => [o.kind, w.T.kg(o.k)]),
    a = kg();
  w.run(hours * 3600);
  return { w, a, b: kg(), lost: (k) => a.filter((x) => x[0] === k).reduce((s, x) => s + x[1], 0) - w.T.all().filter((o) => o.kind === k).reduce((s, o) => s + w.T.kg(o.k), 0) };
};
const pot = (n = 2, x = {}, a = 0.15) => ({ first: [{ kind: '독', at: { p: [0, 0, 0] } }, { kind: '물', n, at: { in: 0 } }], kinds: { 독: cup(a) }, ...x });
const water = (x) => ((q) => r(live(q.first, q).lost('물')))(x);
const S = {
  // 167
  물온도: () => [5, 20, 40, 60, 90].map((heat) => [heat, water(pot(2, { hours: 1, after: (w) => ['물', '독'].forEach((k) => w.own.things.do.turn(w.find(k).k, { heat })) }))]),
  바람: () => [0, 0.45, 4.5, 15, 45].map((wind) => [wind, water(pot(2, { wind }))]),
  이슬점: () => [-10, 0, 10, 17, 22, 26].map((damp) => [damp, water(pot(2, { damp, air: [22, 22] }))]),
  볕: () => [[10, 0], [10, 1], [22, 0]].map(([at, cover]) => ['시각' + at + ' 구름' + cover, water(pot(2, { at, cover, air: [20, 20], damp: 10 }))]),
  땅바람: () => [0, 4.5, 45].map((wind) => { const { w } = live([], { wind, hours: 6, g: ground((x, z) => (Math.abs(x) < 1 && Math.abs(z) < 1 ? -30 : 0), (x, z) => (Math.abs(x) < 1 && Math.abs(z) < 1 ? 20 : 0)) }); return [wind, r(w.own.ground.read.depth(cell(0.1, 0.1)), 6)]; }),
  넓은그릇: () => [0.05, 0.15, 0.5, 1.5].map((a) => [a, water(pot(2 * (a / 0.15) ** 2, {}, a)), '㎡당 ' + r(water(pot(2 * (a / 0.15) ** 2, {}, a)) / (4 * (a - 0.005) ** 2))]),
  물의양: () => [0.2, 2, 8].map((n) => [n, water(pot(n))]),
  단물: () => ['물', '단물'].map((k) => { const q = { first: [{ kind: '독', at: { p: [0, 0, 0] } }, { kind: k, n: 2, at: { in: 0 } }], kinds: { 독: cup(0.15), 단물: { mat: '물', flows: 1 }, 물: { mat: '물', flows: 1 } }, truth: { 단물: { of: { 물: 0.3, 당: 0.7 } } } }; return [k, r(live(q.first, q).lost(k))]; }),
  // 땅의 물: 지붕 밑과 한데. 칸의 물(cm)
  웅덩이: () => [0, 1].map((roof) => {
    const q = { first: roof ? [...[[-2.8, -2.8], [2.8, -2.8], [-2.8, 2.8], [2.8, 2.8]].map(([x, z]) => ({ kind: '기둥', at: { p: [x, 0, z] } })), { kind: '덮개', at: { p: [0, 2, 0] } }] : [], kinds: { 덮개: { mat: '나무', parts: [{ block: [0, 0.03, 0], h: [3, 0.03, 3] }] }, 기둥: box('돌', [0.15, 1, 0.15]) }, hours: 12, at: 8, g: ground((x, z) => (Math.abs(x) < 1 && Math.abs(z) < 1 ? -30 : 0), (x, z) => (Math.abs(x) < 1 && Math.abs(z) < 1 ? 20 : 0)) },
      { w } = live(q.first, q);
    return [roof ? '지붕 밑' : '한데', r(w.own.ground.read.depth(cell(0.1, 0.1)), 6), '덮인 몫', w.bench.from.covers([0.1, -0.05, 0.1]), roof ? w.T.at(w.find('덮개').k, 0).p[1] : ''];
  }),
  // 축축한 밤: 마른 옷 · 고인 물 · 마른 마가 무거워지나
  이슬: () => [[5, '마름'], [24, '축축']].map(([damp, n]) => {
    const q = { first: [{ kind: '옷', at: { p: [0, 0.4, 0], on: 3 } }, { kind: '독', at: { p: [1, 0, 0] } }, { kind: '물', n: 2, at: { in: 1 } }, { kind: '상', at: { p: [0, 0, 0] } }, { kind: '뿌리', at: { p: [3, 0, 0] } }].map((o) => (o.kind === '옷' ? { ...o, at: { p: [-2, 0, 0] } } : o)), S: [{}, {}, {}, {}, { sere: 0.5 }], kinds: { 독: cup(0.15), 상: box('나무', [0.3, 0.2, 0.3]), 뿌리: box('날것', [0.03, 0.03, 0.03]) }, truth: { 뿌리: { of: { 물: 0.7, 전분: 0.3 }, leak: 1 } }, air: [20, 20], damp, at: 21, hours: 8, wind: 2 },
      { w, a, b } = live(q.first, q);
    return [n, Object.fromEntries(['옷', '물', '뿌리'].map((k) => [k, r(b.filter((x) => x[0] === k)[0][1] - a.filter((x) => x[0] === k)[0][1], 5)])), '옷 wet ' + r(w.find('옷').s.wet ?? 0)];
  }),
  // 168. 젖은 천을 여러 꼴로
  쌓임: () => {
    const 천조각 = box('천', [0.25, 0.01, 0.25]),
      널 = box('돌', [0.4, 0.02, 0.4]),
      run = (first, x = {}) => { const S = first.map((o) => (o.kind === '천조각' ? { wet: 1 } : {})), { w } = live(first, { S, kinds: { 천조각, 널, 상: box('나무', [0.4, 0.3, 0.4]), 함지: { mat: '나무', holds: 60, opens: 1, parts: tub([0.3, 0.2, 0.3], 0.02) }, 병: { mat: '질그릇', holds: 60, opens: 1, parts: [...tub([0.3, 0.2, 0.3], 0.02).slice(0, 5), { block: [0.16, 0.41, 0], h: [0.14, 0.01, 0.3] }, { block: [-0.16, 0.41, 0], h: [0.14, 0.01, 0.3] }] }, 자루: { mat: '천', holds: 60, opens: 1, parts: tub([0.3, 0.2, 0.3], 0.02) } }, hours: 3, ...x }); const L = w.T.all().filter((o) => o.kind === '천조각'); return r(L.reduce((s, o) => s + (1 - (o.s.wet ?? 0)) * o.n, 0) / L.reduce((s, o) => s + o.n, 0)); };
    return { 하나: run([{ kind: '천조각', at: { p: [0, 0, 0] } }]), 'n8 한물건': run([{ kind: '천조각', n: 8, at: { p: [0, 0, 0] } }]), 포갠여덟: run(Array.from({ length: 8 }, (_, i) => ({ kind: '천조각', at: { p: [0, 0.02 * i, 0] } }))), 떨어진여덟: run(Array.from({ length: 8 }, (_, i) => ({ kind: '천조각', at: { p: [-4 + i, 0, 0] } }))), 돌널로덮음: run([{ kind: '천조각', at: { p: [0, 0, 0] } }, { kind: '널', at: { p: [0, 0.02, 0] } }]), 상위: run([{ kind: '상', at: { p: [0, 0, 0] } }, { kind: '천조각', at: { p: [0, 0.6, 0] } }]), 함지속1: run([{ kind: '함지', at: { p: [0, 0, 0] } }, { kind: '천조각', at: { in: 0 } }]), 함지속4: run([{ kind: '함지', at: { p: [0, 0, 0] } }, ...Array.from({ length: 4 }, () => ({ kind: '천조각', at: { in: 0 } }))]), 자루속1: run([{ kind: '자루', at: { p: [0, 0, 0] } }, { kind: '천조각', at: { in: 0 } }]) };
  },
  // 모양: 같은 부피의 나무 하나를 눕힌 널 · 정육면체 · 세운 기둥으로. 처음 젖은 채로, 한 시간에 나간 물(kg)
  모양: () => [['널', [0.3, 0.01, 0.3]], ['덩이', [0.0965, 0.0965, 0.0965]], ['세운막대', [0.03, 1, 0.03]]].map(([n, h]) => { const { a, b, w } = live([{ kind: '것', at: { p: [0, 0, 0] } }], { S: [{ wet: 1 }], hours: 1, kinds: { 것: box('나무', h) } }), A = 8 * (h[0] * h[1] + h[1] * h[2] + h[0] * h[2]), foot = 4 * h[0] * h[2]; return [n, '나간 kg', r(a[0][1] - b[0][1]), '겉㎡', r(A), '참 드러난 몫', r(1 - foot / A, 3), '드러난 ㎡당', r((a[0][1] - b[0][1]) / (A - foot))]; }),
  // 169
  두께: () => [0.002, 0.005, 0.02, 0.06, 0.2].map((h) => { const { w } = live([{ kind: '뿌리', at: { p: [0, 0, 0] } }], { hours: 24, kinds: { 뿌리: box('날것', [h, h, h]) }, truth: { 뿌리: { of: { 물: 0.7, 전분: 0.3 }, leak: 1 } } }); return [h, r(w.find('뿌리')?.s.sere ?? 0)]; }),
  껍질: () => [0, 0.05, 0.5, 1].map((leak) => { const { w } = live([{ kind: '뿌리', at: { p: [0, 0, 0] } }], { hours: 24, kinds: { 뿌리: box('날것', [0.02, 0.02, 0.02]) }, truth: { 뿌리: { of: { 물: 0.7, 전분: 0.3 }, leak } } }); return [leak, r(w.find('뿌리')?.s.sere ?? 0)]; }),
  // 틈에 밴 물: 굵기와 재질
  밴물: () => ['나무', '천', '질그릇', '흙'].map((mat) => [mat, ...[0.01, 0.05, 0.2].map((h) => { const { w } = live([{ kind: '것', at: { p: [0, 0, 0] } }], { S: [{ wet: 1 }], hours: 12, kinds: { 것: box(mat, [h, h, h]) } }); return r(1 - (w.find('것').s.wet ?? 0)); })]),
  // 물에 잠겨 젖기: 굵기
  젖기: () => [0.01, 0.05, 0.2].map((h) => { const { w } = live([{ kind: '것', at: { p: [0, -0.9, 0] } }], { hours: 1, kinds: { 것: { mat: '나무', parts: [{ block: [0, h, 0], h: [h, h, h], fill: 2 }] } }, g: ground(() => -90, () => 80) }); return [h, r(w.find('것')?.s.wet ?? 0)]; }),
  // 살과 틈의 비 PORE 가 답을 정하나는 같은 크기의 날것(품은 물)과 나무(밴 물)로 본다
};
for (const n of process.argv.slice(2)) { const t = Date.now(); try { put(n, S[n]()); } catch (e) { put(n, '못 돌림: ' + e.message.slice(0, 200)); } console.error(n, Date.now() - t, 'ms'); }
