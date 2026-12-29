// 73-1을 다시 잰다(V, 12-29): 불에 덴 이가 무엇을 탓하나. 제 마음인 이를 불붙은 디딤나무에서 [거리]m에 세우고, 곁에 나뭇가지와 마를 둔다. 120초
//   볼 것: 상처가 났을 때 불(디딤나무)의 앎이 느나, 곁에 있기만 한 나뭇가지와 마의 앎은 얼마인가, 딴 느낌(볼일 · 목마름 …)을 푸는 것이 상처를 낫게 한다고 믿나(크게 튀는 값)
//   짝: 불을 안 붙이면 아무것도 안 배워야 한다
// node scenes/due/blame.mjs [거리 0.3] [초 120]
const E = decodeURIComponent(new URL('../../engine/', import.meta.url).pathname);
const { man } = await import(E + 'test/kit.js'), { ground } = await import(E + 'test/kit4.js'), { home } = await import(E + 'test/home.js'), { steady } = await import(E + 'test/skies.js'), { load } = await import(E + '0-land/load.js');
const fs = await import('node:fs'), { known: K, truth: B } = load('brook'), RAW = fs.readFileSync(E + 'test/lived.json'), D = +(process.argv[2] ?? 0.3), Z = +(process.argv[3] ?? 120), r = (v, d = 1) => Math.round(v * 10 ** d) / 10 ** d;
// 열쇠는 번호라 무엇인지 안 보인다. 하나씩 빼고 돌려 사라지는 열쇠로 가린다: 다 있음 · 옷 없음 · 나뭇가지 없음 · 마 없음 · 불 없음(짝)
for (const [name, lit, clad, twig, yam] of [['다 있음', 1, 1, 1, 1], ['옷 없음', 1, 0, 1, 1], ['나뭇가지 없음', 1, 1, 0, 1], ['마 없음', 1, 1, 1, 0], ['짝: 불 없음', 0, 1, 1, 1]]) {
  const w = home([man(1, [0, 0, 0], { at: { pose: 'stand' }, clad: clad ? [{ kind: '옷' }] : [], nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5 }, body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0, cold: 40 } })], [{ kind: '디딤나무', at: { p: [D, 0, 0] } }, ...(twig ? [{ kind: '나뭇가지', at: { p: [-0.4, 0, 0] } }] : []), ...(yam ? [{ kind: '마', at: { p: [0, 0, 0.4] } }] : [])], { ground: { ...ground(), rain: '개울물' }, start: 6 * 3600, more: { kinds: Object.fromEntries(['마', '돌', '개울물', '나뭇가지', '디딤나무', '재', '옷', '흙'].map((k) => [k, K.kinds[k]])), truth: B.kinds, known: { lived: JSON.parse(RAW) }, top: { sky: steady({ air: { day: 14, night: 8 } }) } } });
  const k = w.k(1), b = () => w.own.bodies.read.of(k), hurt = () => Object.fromEntries(Object.entries(w.mind(1).know).filter(([, v]) => Math.abs(v.hurt ?? 0) > 0.5).map(([q, v]) => [q, r(v.hurt)])), k0 = hurt();
  if (lit) { const f = w.T.all().find((q) => q.kind === '디딤나무'); w.own.things.do.turn(f.k, { heat: 600 }); w.own.fire.do.light({ k: f.k, t: w.own.time.read.now() }); }
  let was = '';
  for (let s = 5; s <= Z; s += 5) { w.run(5); const p = w.T.at(k, w.own.time.read.now()).p, l = `${w.T.pose(k)} 불에서 ${r(Math.hypot(p[0] - D, p[2]), 2)}m 상처 ${JSON.stringify(Object.fromEntries(Object.entries(b().wounds).map(([n, v]) => [n, r(v)])))}`; if (l !== was && name === '다 있음' && s % 20 === 0) console.log(`  ${s}초 ${l}`); was = l; }
  const k1 = hurt(), ch = Object.fromEntries([...new Set([...Object.keys(k0), ...Object.keys(k1)])].filter((q) => (k0[q] ?? 0) !== (k1[q] ?? 0)).map((q) => [q, [k0[q] ?? 0, k1[q] ?? 0]]));
  console.log(name, '| 상처', JSON.stringify(Object.fromEntries(Object.entries(b().wounds).map(([n, v]) => [n, r(v)]))), '| 다침의 앎이 달라진 것(앞, 뒤):', JSON.stringify(ch), '| 가장 큰 값', Math.max(0, ...Object.values(k1)), '가장 작은 값', Math.min(0, ...Object.values(k1)));
}
