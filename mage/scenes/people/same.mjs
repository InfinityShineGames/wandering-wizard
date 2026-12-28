// 같은 장면이 글자까지 같은가. 장면마다 끝난 세계 전체(저장)와 한 몸짓 모두를 한 수로 적는다. 판 둘에서 돌려 견준다
//   node scenes/people/same.mjs <판의 폴더> [장면 …]      한 줄에 장면 하나: 이름, 수, 몸짓 몇 번, 걸린 때
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
const ROOT = path.resolve(process.argv[2]), only = process.argv.slice(3),
  E = (p) => import(path.join(ROOT, 'engine', p));
const L = await E('test/lives.js'), { town } = await E('test/kit.js'), { ground } = await E('test/kit4.js'), { load } = await E('0-land/load.js'),
  { known: K, truth: B } = load('brook'), RAW = JSON.parse(fs.readFileSync(path.join(ROOT, 'engine/test/lived.json')));
const pick = (N) => Object.fromEntries(N.map((k) => [k, structuredClone(K.kinds[k])]));
const yard = (P, F, { H, h = 10, mut } = {}) => {
  const lived = structuredClone(RAW); mut?.(lived);
  const IN = (x, z) => x > 6 && x < 8 && z > -2.5 && z < 2.5, g = ground((x, z) => (IN(x, z) ? -60 : 0), (x, z) => (IN(x, z) ? 55 : 0));
  g.wet = g.water.map((v) => (v > 0 ? '개울물' : null)); g.soil = g.water.map((v) => (v > 0 ? '뻘' : '흙')); g.rain = '개울물';
  const w = town(P.map((q) => ({ nature: {}, clad: [{ kind: '옷' }], ...q })), F, { homes: [[-4, 0], [4, 5]], ground: g, start: h * 3600, more: { kinds: pick(['마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙']), mats: structuredClone(B.mats), truth: { ...B.kinds }, top: { ground: { soils: { 흙: { in: 7, hold: 24, film: 0.6 }, 뻘: { in: 0, hold: 5, film: 0.6 } } } }, known: { lived } } });
  w.run(H * 3600);
  return w;
};
const body = (o) => ({ hunger: 30, thirst: 30, tired: 15, sleepy: 10, gut: 0, ...o }),
  things = [{ kind: '침대', at: { p: [-5, 0, 0] }, home: 0 }, { kind: '침대', at: { p: [5, 0, 5] }, home: 1 }, { kind: '양동이', at: { p: [-3, 0, 1] }, home: 0 }, ...[0, 1, 2, 3, 4, 5].map((i) => ({ kind: '마', at: { p: [-2 + i * 0.4, 0, 2] } })), ...[0, 1, 2].map((i) => ({ kind: '나뭇가지', at: { p: [1 + i * 0.3, 0, -3] } }))];
const S = {
  하루: () => L.day(),
  '배고픈 하루': () => L.day(undefined, { body: { hunger: 70, thirst: 60 }, H: 10 }),
  '구운 마는 앓는다고 안다': () => L.day((l) => L.gulp(l, L.cooked(l)).push({ what: 'sick', by: 30 }), { H: 10 }),
  '추운 저녁': () => L.eve(),
  '재로 덮으면': () => L.eve(undefined, { twigs: 2, h: 18, H: 8 }),
  ...Object.fromEntries([1, 2, 3, 4].map((s) => ['흩뜨린 ' + s, () => { const w = L.scat(L.spots(s)); w.run(20 * 3600); return w; }])),
  '성미 급하고 겁 없는': () => { const w = L.scat(L.spots(5), { nature: { 성미: 0.95, 겁: 0.05, 부지런: 0.9 } }); w.run(14 * 3600); return w; },
  셋: () => yard([{ at: [0, 0, 0], home: 0, body: body({ hunger: 60 }) }, { at: [1, 0, 1], home: 0, age: 6, tall: 1.1, kg: 19, strong: 4, body: body({ thirst: 70 }) }, { at: [3, 0, 4], home: 1, body: body({ tired: 70 }) }], things, { H: 2 }),
  '밤의 넷': () => yard([{ at: [0, 0, 0], home: 0, body: body({ sleepy: 60 }) }, { at: [1, 0, 1], home: 0, body: body({ hunger: 80 }) }, { at: [3, 0, 4], home: 1, body: body({ thirst: 80 }) }, { at: [2, 0, 2], home: 1, clad: [], body: body({ cold: 40 }) }], things, { H: 2, h: 20 }),
};
for (const [n, f] of Object.entries(S)) {
  if (only.length && !only.includes(n)) continue;
  const t = Date.now(), w = f(), keys = w.bench.own.bodies.read.all().map((b) => b.k),
    did = keys.map((k) => (w.did ? w.did(1) : (w.log?.[w.bench.own.bodies.read.of(k).face] ?? []).flatMap((v) => v.did ?? []))),
    s = JSON.stringify([did, keys.map((k) => w.bench.minds.get(k).save()), w.save()]);
  console.log(n.padEnd(16), crypto.createHash('sha1').update(s).digest('hex').slice(0, 12), did.map((d) => d.length).join('/'), s.length + '자', Math.round((Date.now() - t) / 100) / 10 + '초');
}
