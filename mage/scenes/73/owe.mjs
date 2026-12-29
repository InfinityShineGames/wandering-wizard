// 검토 73 L: 하루를 저장한 데서 이어 「볼일」의 값과 남은 느낌의 값을 본다. MAGE=<L> node scenes/73/owe.mjs <하루.json.save>
const root = process.env.MAGE ?? decodeURIComponent(new URL('../..', import.meta.url).pathname).replace(/\/$/, ''), E = root + '/engine/', M2 = E + '2-mind/';
const fs = await import('node:fs'), zlib = await import('node:zlib');
const { yard, K } = await import(root + '/scenes/tmp/kit.mjs');
const [{ make: common }, { make: memory }, { make: ways }, { make: tools }, { make: nature }, { make: recall }, { make: trust }, { make: ahead }, { make: price }] = await Promise.all(['common', 'memory', 'way', 'tools', 'nature', 'recall', 'trust', 'ahead', 'price'].map((f) => import(M2 + f + '.js')));
const old = JSON.parse(zlib.gunzipSync(fs.readFileSync(process.argv[2] ?? '/tmp/r73/out-L.json.save')));
const w = yard({ n: 12, food: ['마', '마'], H: 0, h: 6, saved: old.world, x: 5, pick: ['디딤나무'], who: { nature: { 성미: 0.3 }, clad: [{ kind: '옷' }] }, more: old.more ?? [] });
const m = w.mind(1), C = common(w.land?.known ?? { ...K, lived: JSON.parse(fs.readFileSync(E + 'test/lived.json')) }), M = memory(C), W = ways(C, M), X = { ...tools(C, M, W), T: nature(C, M, W) }, R = recall(C, M, X), T = trust(C, M, X, R), F = ahead(C, X, R, T), V = price(C, X, R, T, F), t = V.tally(m), r = (v) => +(+v).toPrecision(4);
console.log('느낌', JSON.stringify(m.self.g), '앓음', m.self.sick, '상처', JSON.stringify(m.self.wounds)); console.log('볼일을 보면(나중에)', JSON.stringify(m.know['l s part']));
for (const g of ['sick', 'hurt', 'full']) console.log(g, '남은 값', [0, 0.1, 1, 3, 7, 15, 30, 60].map((x) => `${x}: ${r(t.owe(g, x))}`).join(' | '));
const o = t.O.find(({ o }) => o.self === 'part')?.o; if (o) { const add = Object.fromEntries(Object.entries(o.e).filter(([g]) => g !== 'sec')), G = t.gain(t.lasting(m.self.p, 'stand', t.R0, 0, o.min), add), L = t.late((at) => t.lasting(m.self.p, 'stand', t.R0, at, o.min), add); console.log('볼일: 달라지는 만큼', JSON.stringify(add), '값', r(G.u), JSON.stringify(Object.fromEntries(Object.entries(G.share).map(([g, v]) => [g, r(v)]))), '늦추면 잃는 것', [0.1, 1, 5, 12, 60].map((n) => `${n}분 ${r(L(n))}`).join(' | ')); }
