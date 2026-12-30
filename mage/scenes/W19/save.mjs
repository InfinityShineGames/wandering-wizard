// 남의 몸이 물이나 찬 땅에 있을 때 곁의 사람이 옮기나. 깊이 · 헤엄칠 힘 · 아는 사이 · 인정을 바꿔 가며 구해졌나와 둘의 상처를 잰다
// node scenes/W19/save.mjs [이름 앞머리] · ROOT=<다른 mage 폴더>/ 이면 그 엔진으로 · SHOW=1 이면 초마다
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
  STILL = -2;
// d 깊이 · far 물가까지 · weak 힘이 다해 못 나온다 · know 한집 사람 · pity 인정 · dead 이미 숨졌다 · doll 사람 대신 사람만 한 돌 · lie 그이의 자세 · hot 불이 있는 데 · air 하늘 · lived 처음 기억을 고친다
export const save = ({ d = 2.4, far = 3, weak = 1, know = 1, pity = 0.5, dead, doll, pose, air = 24, sec = 300, fire, s = 0, lived, tired = 10, sick = 0, cold = 0, clad, bed = {}, alone, edge: EDGE = STILL, v = 0, like, say, first = [], show = process.env.SHOW, hold = 1e5 } = {}) => {
  const g = ground((x) => (x <= EDGE ? 0 : -100 * d), (x) => (x <= EDGE ? 0 : 100 * Math.max(0, d - (d > 0.3 ? 0.1 : 0))), v ? { rain: '개울물', waters: [{ kind: '개울물', top: -10, flows: [0, 0, v / 0.4], runs: Array.from({ length: 32 }, (_, j) => [j * 32 + Math.ceil((EDGE + 8) * 2), 31 - Math.ceil((EDGE + 8) * 2)]) }] } : { rain: '개울물' }),
    x = EDGE + far + 0.1 * s,
    raw = structuredClone(RAW),
    R = { act: { do: 'rest', bear: 100 }, for: hold };
  g.wet = g.wet.map((q) => q && '개울물');
  lived?.(raw);
  const land = d === 0,
    him = { ...man(0, [x, land ? 0 : Math.max(-d, -0.5), v ? -5 : 0], { dir: [0, 1], ...(pose ? { at: { pose, ...bed } } : {}), home: 0, roams: [0], nature: { 부지런: 0.5, 겁: 0.5, 창의력: 0, 성미: 0.5 }, body: { hunger: 5, thirst: 5, tired: weak ? 99.85 : 10, sleepy: 5, gut: 0, sick, cold } }), ...(clad ? { clad } : {}) },
    me = man(1, [Math.max(-7.5, EDGE - 2), 0, (v ? -5 : 0) + 0.3 * s], { dir: [1, 0], home: know ? 0 : 1, roams: [0], likes: { 0: like ?? (know ? 75 : 0) }, nature: { 부지런: 0.5, 겁: 0.3, 창의력: 0, 성미: 0.5, 인정: pity }, body: { hunger: 5, thirst: 5, tired, sleepy: 5, gut: 0 } }),
    w = home([...(doll ? [] : [him]), me], [{ kind: '마', n: 1, at: { p: [-6, 0, 6] } }, ...first, ...(doll ? [{ kind: '돌', at: { p: [x, -d, 0] } }] : [])], {
      ground: g,
      start: 10 * 3600,
      sky: { air: { day: air, night: air } },
      force: { ...(weak || dead ? { 0: [[R]] } : {}), ...(alone ? { 1: [[R]] } : like !== undefined ? { 1: [[rest(3)]] } : {}) },
      more: { kinds: Object.fromEntries(NAMES.map((k) => [k, K.kinds[k]])), truth: B.kinds, top: { dung: '뒷거름', urine: '오줌', people: [him, me] }, known: { lived: raw, faces: know ? [0, 1].map((i) => ({ name: '가' + i, home: 0, sex: 'm', age: 30 })) : [], places: [{ p: [-5, 0, 0], r: 1.5 }] } },
    }),
    b = (k) => w.own.bodies.read.of(w.k(k)),
    hurt = (k) => Math.round(Object.values(b(k).wounds).reduce((a, v) => a + v, 0));
  if (dead) w.bench.sub.submit([['bodies.die', w.k(0), w.own.time.read.now(), 'breath']], w.k(0));
  w.run(1);
  if (like !== undefined) ((m) => (m.rel[0] = { like, sore: like < 0 ? 60 : 0, no: -1e9, base: like }))(w.mind(1));
  if (fire) { for (const o of w.own.things.read.all().filter((q) => q.kind === '나뭇가지')) { w.own.things.do.turn(o.k, { heat: 500 }); w.own.fire.do.light({ k: o.k, t: w.own.time.read.now() }); } }
  let out = null, took = null, last = '', wet = 0, went = 0, cried = 0;
  const p0 = doll ? null : [...w.at(0)];
  for (let t = 1; t <= sec; t++) {
    w.run(1);
    const q = w.mind(1).doing, l = q?.what + ' ' + JSON.stringify(q?.key) + ' ' + (q?.acts ?? []).map((o) => (o.act.how ?? o.act.pose ?? o.act.do) + (o.act.what?.face !== undefined ? ':그이' : o.act.what?.back !== undefined ? ':등' : '')).join('/');
    if (show && t === 2) console.log('  앎', JSON.stringify(w.mind(1).who), JSON.stringify(w.mind(1).rel), JSON.stringify(w.mind(1).folk));
    if (show && l !== last) console.log('  ', t, l.slice(0, 230), '나', w.at(1).map((n) => n.toFixed(1)).join(), '그이', doll ? '' : w.at(0).map((n) => n.toFixed(1)).join(), doll ? '' : w.pose(0));
    last = l;
    if (q?.acts?.some((o) => o.act.to?.back)) went = went || t;
    if (w.mind(1).talk.cried?.[0]) cried = cried || t;
    if (w.at(1)[0] > EDGE + 0.1) wet++;
    if (!doll && took === null && w.T.of(w.k(0)).at.back !== undefined) took = t;
    if (!doll && out === null && !land && w.at(0)[0] < EDGE + 0.05) out = t;
  }
  return { ...(doll ? {} : { 구함: out, 업음: took, 옮김: +Math.hypot(w.at(0)[0] - p0[0], w.at(0)[2] - p0[2]).toFixed(1), 그이: b(0).alive ? '산' : '숨진', 그이상처: hurt(0), 그이앓음: Math.round(b(0).sick), 그이추위: Math.round(b(0).g.cold), 배김: Math.round(b(0).g.sore), 잠김: b(0).told.deep }), 나: b(1).alive ? '산' : '숨진', 내상처: hurt(1), 물에: wet, 나섬: went, 외침값: Math.round(cried * 10) / 10, 외침: w.said?.filter((q) => q.c.s === 'sunk').length };
};
const twigs = (x, z) => Array.from({ length: 10 }, (_, i) => ({ kind: '나뭇가지', at: { p: [x + (i % 2) * 0.1, 0, z - 0.4 + i * 0.09] } }));
export const S = {};
for (const d of [1.6, 2.4]) for (const weak of [1, 0]) for (const know of [1, 0]) for (const pity of [0, 0.5, 1]) S[`물${d} ${weak ? '못' : '잘'} ${know ? '아는' : '남'} ${pity}`] = { d, weak, know, pity };
Object.assign(S, {
  '짝 숨진': { dead: 1 }, '짝 돌': { doll: 1 }, '짝 얕은0.5': { d: 0.5, tired: 10, weak: 1 }, '짝 얕은0.2': { d: 0.2 }, '짝 물없음': { d: 0 },
  '추위 누운': { d: 0, air: 2, pose: 'lie', sick: 70, cold: 60, sec: 900, first: [{ kind: '침대', at: { p: [-4, 0, 3] } }] }, '추위 누운 불': { d: 0, air: 2, pose: 'lie', sick: 70, cold: 60, sec: 900, fire: 1, first: twigs(-5, -3) }, '혼자 추위 땅': { d: 0, air: 2, pose: 'lie', sick: 70, cold: 60, sec: 900, alone: 1 }, '혼자 추위 침대': { d: 0, air: 2, pose: 'lie', sick: 70, cold: 60, sec: 900, alone: 1, bed: { bed: 1 }, first: [{ kind: '침대', at: { p: [-4, 0, 3] } }] }, '더운날 누운': { d: 0, air: 24, pose: 'lie', sick: 70, sec: 600, first: [{ kind: '침대', at: { p: [-4, 0, 3] } }] },
  '불 곁 누운': { d: 0, pose: 'lie', sick: 70, sec: 120, fire: 1, first: twigs(1.55, 0) },
});
if (process.argv[1] === fileURLToPath(import.meta.url)) for (const [n, o] of Object.entries(S)) if (n.startsWith(process.argv[2] ?? '')) { const t = Date.now(); let r; try { r = save({ ...o, s: +(process.env.S ?? 0) }); } catch (e) { r = 'ERR ' + e.stack.slice(0, 400); } console.log(n, JSON.stringify(r), ((Date.now() - t) / 1000).toFixed(1) + '초'); }
