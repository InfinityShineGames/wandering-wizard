// 검토 71 합침: 넷을 다 합친 판. MAGE=<합친 mage 폴더> node scenes/71/merged.mjs
// 마음에 온 느낌의 칸 이름과, 이틀을 산 뒤의 성격. 고집이 여덟 칸 때문에 옮아가나
const root = process.env.MAGE ?? decodeURIComponent(new URL('../..', import.meta.url).pathname).replace(/\/$/, ''), H = +(process.argv[2] ?? 12);
const { yard } = await import(root + '/scenes/tmp/kit.mjs');
const w = yard({ H: 0, h: +(process.argv[3] ?? 9), n: 30, who: { body: JSON.parse(process.argv[4] ?? '{}'), clad: [{ kind: '옷' }] } }), me = () => w.bench.minds.get(w.k(1)).save(), b = () => w.own.bodies.read.of(w.k(1));
const T0 = Date.now(); let wakes = 0, was = 0, i = 0; const N = [], bad = new Set();
for (; i < H * 60 && Date.now() - T0 < +(process.env.WALL ?? 88) * 1000; i++) { w.run(60); const s = b().asleep ? 1 : 0; if (was && !s) wakes++; was = s; const m = me(); const n = JSON.stringify(m.bent ?? null); if (N.at(-1)?.[1] !== n) N.push([i, n]); JSON.stringify(m, (k, v) => (typeof v === 'number' && !Number.isFinite(v) && bad.add(k), v)); }
const m = me();
console.log(root.split('/').at(-2), `${(i / 60).toFixed(1)}시간. 느낌의 칸 ${Object.keys(m.self.g).join(' ')} | 값 ${JSON.stringify(m.self.g)}`);
console.log('깬 번', wakes, '수가 아닌 칸', [...bad].join(), '산가', b().alive, '다침', JSON.stringify(b().wounds));
console.log('성격', JSON.stringify(m.nature)); console.log('오늘 겪은 것', JSON.stringify(m.today), '쌓인 것', JSON.stringify(N.slice(-6)));
