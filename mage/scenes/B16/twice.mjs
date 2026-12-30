// 나란한 두 낯 사이를 물이 오가면 한 몸을 여러 번 지난다. node scenes/B16/twice.mjs [엔진 폴더]
const dir = process.argv[2] ?? new URL('../../', import.meta.url).pathname;
const { yard, one, live } = await import(dir + '/engine/test/yard.js');
for (const kind of ['개울물', '오줌']) for (const kg of [0.3, 1, 3, 10]) for (const two of [0, 1]) {
  let r;
  try {
    const P = [one(1, [0, 0, 0], { dir: [0, 1], at: { pose: 'lie' }, body: { dirt: 40 } }), ...(two ? [one(2, [0.3, 0, 0], { dir: [0, 1], at: { pose: 'lie' }, body: { dirt: 40 } })] : [])];
    const w = live(yard('brook', { people: P, first: [{ kind, n: kg, at: { p: [0.1, 0.6, 0] } }] }), { plans: Object.fromEntries([1, 2].map((k) => [k, [[{ act: { do: 'rest' }, for: 99999 }]]])) });
    const a = w.kg(), on = () => P.map((q) => w.bench.from.smears.on(w.k(q.key)).toFixed(4)).join('+'), b = on(); w.run(5);
    r = `${b} → ${on()} 양 ${(w.kg() - a).toExponential(0)}`;
  } catch (x) { r = '섬 ' + x.message.slice(0, 160) + (x.stack.match(/2-law\/\w+\.js:\d+/)?.[0]); }
  console.log(kind, kg, two ? '둘이 나란히' : '혼자', r);
}
