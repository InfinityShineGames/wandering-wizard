// 물에 든 사람이 겪은 줄만으로 나오나. 깊이 · 물살 · 옷과 짐 · 물가까지 · 기슭 · 추위를 바꿔 가며 숨졌나와 나온 때를 잰다
// node scenes/T18/out.mjs [이름 앞머리] · ROOT=<다른 mage 폴더>/ 이면 그 엔진으로 · SHOW=1 이면 초마다
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
const E = (process.env.ROOT ?? fileURLToPath(new URL('../../', import.meta.url))) + 'engine/',
  { home } = await import(E + 'test/home.js'),
  { man, rest } = await import(E + 'test/kit.js'),
  { ground } = await import(E + 'test/kit4.js'),
  { load } = await import(E + '0-land/load.js'),
  { known: K, truth: B } = load('brook'),
  RAW = JSON.parse(fs.readFileSync(E + 'test/lived.json')),
  NAMES = ['마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙', '뒷거름', '오줌'],
  EDGE = -2;
// d 깊이(m) · far 물가까지(m) · v 물살(m/s) · slope 기슭이 이만큼에 걸쳐 깊어진다(m, 0이면 낭떠러지) · air 하늘(도) · load 등에 진 것(kg) · bare 맨몸 · hold 처음 이만큼은 가만히 떠 있다(초) · lived 처음 기억을 고친다
export const out = ({ d = 2.4, far = 3, v = 0, slope = 0, air = 24, load: kg = 0, bare = 0, hold = 0, sec = 600, tired = 10, lived, body = {}, show = process.env.SHOW, hour = 10, nature = {} } = {}) => {
  const deep = (x) => (x <= EDGE ? 0 : slope ? Math.min(d, (d * (x - EDGE)) / slope) : d),
    wet = Array.from({ length: 32 }, (_, j) => [j * 32 + 12, 20]),
    g = ground((x) => -100 * deep(x), (x) => 100 * Math.max(0, deep(x) - (d > 0.3 ? 0.1 : 0)), v ? { rain: '개울물', waters: [{ kind: '개울물', top: -10, flows: [0, 0, v / 0.4], runs: wet }] } : { rain: '개울물' }),
    x = EDGE + far,
    raw = structuredClone(RAW);
  g.wet = g.wet.map((q) => q && '개울물');
  lived?.(raw);
  const w = home([{ ...man(1, [x, Math.max(-deep(x), -0.5), v ? -6 : 0], { dir: [0, 1], roams: [0], nature: { 부지런: 0.5, 겁: 0.5, 창의력: 0, 성미: 0.5, ...nature }, body: { hunger: 5, thirst: 5, tired, sleepy: 5, gut: 0, ...body } }), ...(bare ? { clad: [] } : {}), ...(kg ? { kg: 63 + kg } : {}) }], [{ kind: '마', n: 1, at: { p: [-6, 0, 6] } }], {
    ground: g,
    start: hour * 3600,
    sky: { air: { day: air, night: air } },
    force: hold ? { 1: [[rest(hold)]] } : {},
    more: { kinds: Object.fromEntries(NAMES.map((k) => [k, K.kinds[k]])), truth: B.kinds, top: { dung: '뒷거름', urine: '오줌' }, known: { lived: raw, places: [{ p: [-5, 0, 0], r: 1.5 }] } },
  });
  let at = null;
  const b = () => w.own.bodies.read.of(w.k(1));
  for (let s = 1; s <= sec; s++) {
    w.run(1);
    if (show && (s < 40 || s % 20 === 0)) console.log(s, w.at(1).map((n) => n.toFixed(2)).join(','), w.pose(1), b().told.deep, w.mind(1).doing?.what, (w.mind(1).doing?.acts ?? []).map((o) => o.act.do + (o.act.pose ?? '')).join('/'), Object.entries(b().g).map(([k, q]) => k + q.toFixed(0)).join(' '));
    if (!b().alive) return { 숨짐: s };
    if (at === null && w.at(1)[0] < EDGE + 0.05) at = s;
    if (at !== null && s > at + 30) break;
  }
  return { 나옴: at, 외침: w.said?.filter((q) => q.c.s === 'sunk').length, x: +w.at(1)[0].toFixed(1), 자세: w.pose(1), 숨: b().told.deep };
};
export const S = {};
for (const d of [1.6, 2.4]) for (const v of [0, 0.5]) for (const far of [3, 8]) for (const slope of [0, 6]) S[`깊이${d} 물살${v} 물가${far} ${slope ? '얕은' : '가파른'}`] = { d, v, far, slope };
Object.assign(S, { '추운물 3': { air: 4 }, '추운물 8': { air: 4, far: 8 }, '맨몸 3': { bare: 1 }, '맨몸 8': { bare: 1, far: 8 }, '무거운 3': { load: 15 }, '무거운 8': { load: 15, far: 8 }, '지친 3': { tired: 85 }, '밤 3': { hour: 23 }, '얕은물0.8 3': { d: 0.8 }, '얕은물0.8 1': { d: 0.8, far: 1 }, '무릎0.4 더운날': { d: 0.4, air: 32 }, '발목0.15 더운날': { d: 0.15, air: 32 } });
if (process.argv[1] === fileURLToPath(import.meta.url)) for (const [n, o] of Object.entries(S)) if (n.startsWith(process.argv[2] ?? '')) { const t = Date.now(); let r; try { r = out(o); } catch (e) { r = 'ERR ' + e.message.slice(0, 200); } console.log(n, JSON.stringify(r), ((Date.now() - t) / 1000).toFixed(1) + '초'); }
