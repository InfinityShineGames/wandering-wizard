// 침대에 눕혀 네 시간: 묻는 것과 스미는 것. 짝: 마른 침대, 맨몸, 마른 흙, 이름만 바꾼 똥. node scenes/K13/lie.mjs [분]
import { man, rest, pose } from '../../engine/test/kit.js';
import { scene } from '../../engine/test/kit4.js';
import { K } from '../tmp/kit.mjs';
const kinds = Object.fromEntries(['침대', '옷', '뒷거름', '오줌', '흙'].map((k) => [k, structuredClone(K.kinds[k])]));
const N = +(process.argv[2] ?? 240), only = process.argv[3];
const go = (name, { bed = 0, cloth = 0, clad = 1, put = [], wet = 0 }) => {
  if (only && !name.includes(only)) return;
  const w = scene([{ kind: '침대', at: { p: [0, 0, 0] } }], { sky: { air: { day: 12, night: 12 }, wind: 0 }, more: { top: { start: 22 * 3600 }, kinds: { ...kinds, 앙금: kinds.뒷거름 }, mats: structuredClone(K.mats) }, people: [man(1, [0, 0, 0], { at: { bed: 0 }, clad: clad ? [{ kind: '옷' }] : [], body: { hunger: 10, thirst: 10, tired: 5, sleepy: 5, gut: 0 } })], plans: { 1: [[pose('lie'), rest(1e7)]] } });
  const T = w.own.things, R = T.read, k = w.k(1), b = R.all().find((o) => o.kind === '침대').k;
  if (bed) T.do.turn(b, { wet: bed });
  if (cloth) T.do.turn(R.worn(k)[0].k, { wet: cloth });
  const all = () => R.total() + w.own.ground.read.total(), out = () => Object.values(w.out()).reduce((a, v) => a + v, 0);
  for (const [kind, n] of put) w.bench.sub.submit([['things.gain', { kind, n, ...(wet ? { s: { wet } } : {}) }, { p: [0, 0.42, 0.2] }, '놓는다']], 0);
  const was = all() - out(), L = [];
  let at = 0;
  for (const m of [5, 60, N]) { w.run((m - at) * 60); at = m; const c = R.worn(k)[0], g = (h) => (h ? (1000 * w.bench.from.smears.on(h.k)).toFixed(1) : '-'); L.push(`${m}분 때 ${w.own.bodies.read.of(k).g.dirt.toFixed(1)} 살 ${g(R.of(k))}g 옷 ${g(c)}g 침대 ${g(R.of(b))}g 젖음 살 ${(R.of(k).s.wet ?? 0).toFixed(3)} 옷 ${(c?.s.wet ?? 0).toFixed(3)} 침대 ${(R.of(b).s.wet ?? 0).toFixed(3)}`); }
  console.log(name.padEnd(12), L.join(' | '), '어긋난 무게', (all() - out() - was).toExponential(1));
};
go('마른 침대', {});
go('똥오줌 위', { put: [['뒷거름', 0.5], ['오줌', 0.5]] });
go('맨몸 똥오줌', { put: [['뒷거름', 0.5], ['오줌', 0.5]], clad: 0 });
go('이름 바꾼 똥', { put: [['앙금', 0.5], ['오줌', 0.5]] });
go('마른 흙', { put: [['흙', 0.5]] });
go('젖은 흙', { put: [['흙', 0.5]], wet: 1 });
go('흠뻑 젖은', { bed: 1 });
go('반 젖은', { bed: 0.5 });
go('맨몸 젖은', { bed: 1, clad: 0 });
go('젖은 옷', { cloth: 0.8 });
/* 이어 바꾼 것: 흙의 물기, 똥의 양 */ for (const w of [0.4, 0.6, 0.8]) go(`물기 ${w} 흙`, { put: [['흙', 0.5]], wet: w });
for (const n of [0.05, 5]) go(`양 ${n}kg 똥만`, { put: [['뒷거름', n]] });
