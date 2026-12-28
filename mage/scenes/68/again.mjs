// 검토 68: 고친 판에서도 저장해 이으면 정말 같은가. 땅 · 날씨 · 때를 바꿔 본다. 줄곧 산 것 하나에, 마디마다 새로 이은 것을 붙여 짧은 걸음으로 견준다
// node scenes/68/again.mjs <엔진 폴더> <땅> <하늘: 그대로|비바람|바람|맑음> <첫 마디 초> <마디 초> <마디 수> [걸음=60]
import { pathToFileURL } from 'node:url';
const [E, land, sky, first, seg, many, step = 60] = process.argv.slice(2).map((x, i) => (i > 2 ? +x : x)), U = pathToFileURL(E.replace(/\/?$/, '/')).href;
const { load } = await import(U + '0-land/load.js'), { build } = await import(U + '3-run/build.js'), { steady } = await import(U + 'test/skies.js');
const L0 = load(land), L = sky === '그대로' ? L0 : { ...L0, truth: { ...L0.truth, sky: steady(sky === '비바람' ? { rain: 12, wind: 9, air: L0.truth.sky.air } : sky === '바람' ? { wind: 9, air: L0.truth.sky.air } : { air: L0.truth.sky.air }) } };
const J = (w) => JSON.stringify(w.save());
const diff = (a, b, p = '', O = []) => { if (O.length > 12) return O; if (a && b && typeof a === 'object' && typeof b === 'object') for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diff(a[k], b[k], p + '.' + k, O); else if (a !== b) O.push(`${p}: ${JSON.stringify(a)?.slice(0, 80)} / ${JSON.stringify(b)?.slice(0, 80)}`); return O; };
const T0 = Date.now(), sec = () => ((Date.now() - T0) / 1000).toFixed(0) + 's', tell = (w) => { const { own } = w.bench; return `시각 ${own.time.read.now()} 불 ${own.fire.read.all().length} 젖은 것 ${own.things.read.all().filter((o) => o.s.wet > 0.01).length} 뜨거운 것 ${own.things.read.hot().length} 바람 ${own.sky.read.wind().toFixed(1)} 비 ${own.sky.read.rain().toFixed(1)}`; };
const a = build(L, { strict: true, slots: 1 });
a.run(first);
console.log(`[${land} ${sky}] 첫 마디`, tell(a), sec());
for (let i = 0; i < many; i++) {
  const s = J(a), b = build(L, { strict: true, slots: 1, saved: JSON.parse(s) });
  if (J(b) !== s) console.log('  잇자마자 다르다', diff(JSON.parse(s), JSON.parse(J(b))).join(' | '));
  let bad = 0;
  for (let t = 0; t < seg && !bad; t += step) {
    a.run(step); b.run(step);
    const A = J(a), B = J(b);
    if (A !== B) { bad = 1; const PA = JSON.parse(A), PB = JSON.parse(B); console.log(`  마디 ${i} +${t + step}초에 갈라짐`, sec()); for (const m in PA.own) { const d = diff(PA.own[m], PB.own[m], m); if (d.length) console.log('   ', d.slice(0, 6).join('\n    ')); } const d = diff(PA.minds, PB.minds, 'minds'); if (d.length) console.log('   ', d.slice(0, 4).join('\n    ')); }
  }
  console.log(`  마디 ${i}`, bad ? '다르다' : '글자까지 같다', tell(a), sec());
}
