// 검토 68: 고친 판에서 불 · 비 · 바람 · 젖은 천 · 누운 사람 · 썩는 것 · 솥이 함께 있는 마당을 어긋난 초에 저장해 잇는다
// node scenes/68/mixed.mjs <엔진 폴더>
import { pathToFileURL } from 'node:url';
const E = process.argv[2] ? pathToFileURL(process.argv[2].replace(/\/?$/, '/')).href : '../../engine/';
const { scene } = await import(E + 'test/kit4.js'), { steady } = await import(E + 'test/skies.js'), { man, rest, grip, pose, wear } = await import(E + 'test/kit.js');
const box = (mat, h, x = {}) => ({ mat, parts: [{ block: [0, h[1], 0], h }], ...x }), kinds = { 성긴천: box('천', [0.3, 0.03, 0.3], { fill: 0.3 }), 덩이돌: box('돌', [0.12, 0.1, 0.12]), 성긴단: box('마른풀', [0.2, 0.1, 0.2], { fill: 0.3 }), 낟더미: { mat: '날것', flows: 1 } };
const J = (w) => JSON.stringify(w.save());
const diff = (a, b, p = '', O = []) => { if (O.length > 5) return O; if (a && b && typeof a === 'object' && typeof b === 'object') for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diff(a[k], b[k], p + '.' + k, O); else if (a !== b) O.push(`${p}: ${JSON.stringify(a)?.slice(0, 40)} / ${JSON.stringify(b)?.slice(0, 40)}`); return O; };
const run = (name, sky, { fire = 1, start = 36000, roof = 0, seg = 1500, step = 60 } = {}) => {
  const F = [{ kind: '가지', at: { p: [0, 0, 0] } }, { kind: '가지', at: { p: [0.3, 0, 0] } }, { kind: '가지', at: { p: [-0.3, 0, 0.1] } }, { kind: '덩이돌', at: { p: [0.6, 0, 0.2] } }, { kind: '성긴천', at: { p: [0.6, 0.2, 0.2] } }, { kind: '성긴단', at: { p: [-1, 0, 0.6] } }, { kind: '성긴천', at: { p: [-1, 0.2, 0.6] } }, { kind: '솥', at: { p: [0.7, 0, -0.7] } }, { kind: '물', n: 2, at: { in: 7 } }, { kind: '낟더미', n: 1, at: { p: [-0.7, 0, -0.7] } }, { kind: '성긴천', at: { p: [1.6, 0, 1.2] } }],
    S = [{}, {}, {}, { heat: 80 }, { wet: 0.7 }, { wet: 0.3 }, { wet: 0.9 }, { heat: 70 }, { heat: 70 }, { rot: 0.05, wet: 0.2 }, { wet: 0.5 }],
    mk = (saved) => scene(F, { saved, people: [man(1, [0, 0, 0], { at: { p: [1.2, 0, 1], dir: [1, 0], pose: 'lie' }, clad: [{ kind: '옷', s: { wet: 0.4 } }], body: { hunger: 10, thirst: 10, tired: 10, sleepy: 10, gut: 0, cold: 30 } })], plans: { 1: [[rest(700), pose('stand'), rest(500), pose('lie'), rest(1e6)]] }, light: fire && !saved ? [['가지', 0], ['가지', 1]] : [], more: { kinds, top: { start, sky: steady(sky), first: S.map((s) => ({ s })) } } });
  const a = mk(), out = []; a.run(317);
  for (const add of [0, 473, 611]) {
    if (add) a.run(add);
    const b = mk(JSON.parse(J(a))); let bad = '';
    for (let t = step; t <= seg && !bad; t += step) { a.run(step); b.run(step); if (J(a) !== J(b)) bad = `+${t}초 ` + diff(JSON.parse(J(a)).own, JSON.parse(J(b)).own).slice(0, 3).join(' ; '); }
    out.push(bad || '같다');
  }
  console.log(name, `(불 ${a.fires().length}, 비 ${a.own.sky.read.rain().toFixed(1)}, 바람 ${a.own.sky.read.wind().toFixed(1)}) :`, out.join(' | '));
};
run('불 · 바람 4.5', { wind: 4.5 });
run('불 · 바람 12', { wind: 12 });
run('불 · 비 12 · 바람 9', { rain: 12, wind: 9 });
run('불 없음 · 비 3 · 바람 6', { rain: 3, wind: 6 }, { fire: 0 });
run('불 · 밤 · 안개', { cover: 1, wind: 1.5 }, { start: 0 });
