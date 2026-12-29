// 검토 73: 디딤나무 불 곁. MAGE=<꺼낸 mage 폴더> node scenes/73/fire.mjs [서있기|마음]
const root = process.env.MAGE ?? decodeURIComponent(new URL('../..', import.meta.url).pathname).replace(/\/$/, ''), E = root + '/engine/';
const { man, rest } = await import(E + 'test/kit.js');
const { scene, ground } = await import(E + 'test/kit4.js');
const { home } = await import(E + 'test/home.js');
const { steady } = await import(E + 'test/skies.js');
const { load } = await import(E + '0-land/load.js');
const fs = await import('node:fs');
const { known: K, truth: B } = load('brook'), RAW = fs.readFileSync(E + 'test/lived.json');
const only = process.argv[2] ?? '', r = (v, d = 1) => Math.round(v * 10 ** d) / 10 ** d, W3 = (o) => JSON.stringify(Object.fromEntries(Object.entries(o).map(([k, v]) => [k, r(v)])));
const pick = (L) => Object.fromEntries(L.map((k) => [k, K.kinds[k]]));
const look = (w) => {
  const k = w.k(1), t = w.own.time.read.now(), p = w.T.at(k, t).p, b = w.own.bodies.read.of(k), f = w.bench.from.burn.fires().find((x) => w.T.of(x.k).kind !== '옷'), o = w.T.worn(k)[0],
    q = w.bench.from.burn.warmth(p, w.T.form(k).reach, k, w.T.boxes(k, t)).q, d = f ? Math.hypot(p[0] - f.p[0], p[2] - f.p[2]) : 0;
  return `W ${f ? Math.round(f.W) : 0} 거리 ${r(d, 2)} 몸 겉이 받는 ${Math.round(q)}W/㎡ 옷 ${o ? r(o.s.heat) + '도' + (w.own.fire.read.of(o.k) ? '(탐)' : '') : '없음'} 상처 ${W3(b.wounds)}${b.alive ? '' : ' 숨짐'}`;
};
if (!only || only === '서있기') for (const [kind, d, clad, n] of [['디딤나무', 1.23, 1, 1], ['디딤나무', 1.23, 0, 1], ['디딤나무', 2.5, 1, 1], ['디딤나무', 0.7, 1, 1]]) {
  const w = scene([{ kind, n, at: { p: [d, 0, 0] } }], { sky: { air: { day: 14, night: 8 } }, people: [man(1, [0, 0, 0], { at: { p: [0, 0, 0], pose: 'stand' }, clad: clad ? [{ kind: '옷' }] : [], body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0 } })], plans: { 1: [[rest(1e6)]] }, light: [[kind, 0]], more: { kinds: pick(['디딤나무', '옷', '재']), truth: B.kinds } });
  console.log(`[서있기 ${kind} ${d}m ${clad ? '옷' : '맨몸'}] ${r(w.T.kg(w.find(kind).k), 2)}kg`);
  for (const m of [1, 2, 4, 7, 10, 14, 18, 30]) { w.run(m * 60 - (w.was ?? 0)); w.was = m * 60; console.log(`  ${m}분 ${look(w)}`); }
}
if (!only || only === '마음') {
  const lived = JSON.parse(RAW), w = home([man(1, [0, 0, 0], { at: { pose: 'stand' }, clad: [{ kind: '옷' }], nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5 }, body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0, cold: 40 } })], [{ kind: '디딤나무', at: { p: [1.5, 0, 0] } }], { ground: { ...ground(), rain: '개울물' }, start: 6 * 3600, more: { kinds: pick(['마', '돌', '개울물', '나뭇가지', '디딤나무', '재', '옷', '흙']), truth: B.kinds, known: { lived }, top: { sky: steady({ air: { day: 14, night: 8 } }) } } });
  w.own.fire.do.light({ k: w.T.all().find((q) => q.kind === '디딤나무').k, t: w.own.time.read.now() });
  console.log('[마음]'); let was = '';
  for (let s = 0; s < 1080; s += 20) { w.run(20); const l = look(w), k = l.replace(/^W \d+/, ''); if (s % 120 === 0 || (k.split('상처')[1] !== was)) console.log(`  ${s + 20}초 ${w.T.pose(w.k(1))} ${l}`); was = k.split('상처')[1]; }
  console.log('  한 일', JSON.stringify(w.did(1).map((d) => [d.do, d.how, d.act.pose, d.act.path?.at(-1)?.map((v) => r(v, 2))])));
}
