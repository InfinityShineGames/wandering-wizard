// 젖은 침대에 시켜서 눕힌다: 침대의 물이 몸과 옷으로 스미나, 살이 더 식나. 짝: 마른 침대, 젖은 옷. node scenes/81/wetlie.mjs [도]
import { man, rest, pose } from '../../engine/test/kit.js';
import { scene } from '../../engine/test/kit4.js';
import { K } from '../tmp/kit.mjs';
const T0 = +(process.argv[2] ?? 12), kinds = Object.fromEntries(['침대', '옷', '뒷거름', '오줌'].map((k) => [k, structuredClone(K.kinds[k])]));
const go = (name, { bed = 0, cloth = 0, clad = 1, dung = 0 }) => {
  const w = scene([{ kind: '침대', at: { p: [0, 0, 0] } }], { sky: { air: { day: T0, night: T0 }, wind: 0 }, more: { top: { start: 22 * 3600 }, kinds, mats: structuredClone(K.mats) }, people: [man(1, [0, 0, 0], { at: { bed: 0 }, clad: clad ? [{ kind: '옷' }] : [], body: { hunger: 10, thirst: 10, tired: 5, sleepy: 5, gut: 0 } })], plans: { 1: [[pose('lie'), rest(1e7)]] } });
  const T = w.own.things, R = T.read, k = w.k(1), b = R.all().find((o) => o.kind === '침대').k; if (bed) T.do.turn(b, { wet: bed }); if (cloth) T.do.turn(R.worn(k)[0].k, { wet: cloth });
  if (dung) for (const [kind, n] of [['뒷거름', dung], ['오줌', dung]]) w.bench.sub.submit([['things.gain', { kind, n }, { p: [0, 0.42, 0.2] }, '놓는다']], 0);
  const L = []; for (const m of [5, 25, 30, 60, 120]) { w.run(m * 60); const q = w.own.bodies.read.of(k); L.push(`+${m}분 추위 ${q.g.cold.toFixed(0)} 살 ${(R.of(k).s.heat ?? 0).toFixed(1)}도 몸젖음 ${(R.of(k).s.wet ?? 0).toFixed(3)} 옷 ${(R.worn(k)[0]?.s.wet ?? 0).toFixed(3)} 침대 ${(R.of(b).s.wet ?? 0).toFixed(3)} 때 ${q.g.dirt.toFixed(1)}`); }
  console.log(name.padEnd(14), L.join(' | '));
};
go('마른 침대', {}); go('젖은 침대', { bed: 0.8 }); go('흠뻑 젖은', { bed: 1 }); go('맨몸 마른', { clad: 0 }); go('맨몸 젖은', { bed: 0.8, clad: 0 }); go('마른 침대 젖은 옷', { cloth: 0.8 }); go('똥오줌 위', { dung: 0.5 }); go('맨몸 똥오줌 위', { dung: 0.5, clad: 0 });
