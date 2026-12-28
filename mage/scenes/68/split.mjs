// 검토 68: 줄곧 산 세계와 이은 세계를 짧은 걸음으로 나란히 살려, 처음 갈라지는 초 · 물건 · 칸을 찾는다
// node scenes/68/split.mjs [끊는 초=5400] [걸음=30] [길이=7200] [땅=brook] [엔진 폴더]
import fs from 'node:fs';
const [cut = 5400, step = 30, len = 7200, land = 'brook', E = '../../engine/'] = process.argv.slice(2).map((x, i) => (i < 3 ? +x : x));
const { load } = await import(E + '0-land/load.js'), { build } = await import(E + '3-run/build.js');
const L = load(land), J = (w) => JSON.stringify(w.save());
export const diff = (a, b, p = '', O = [], max = 25) => {
  if (O.length > max) return O;
  if (a && b && typeof a === 'object' && typeof b === 'object') for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diff(a[k], b[k], p + '.' + k, O, max);
  else if (a !== b) O.push(`${p}: ${JSON.stringify(a)} / ${JSON.stringify(b)}`);
  return O;
};
const T0 = Date.now(), sec = () => ((Date.now() - T0) / 1000).toFixed(0) + 's';
const a = build(L, { strict: true });
a.run(cut);
const slot = J(a);
fs.writeFileSync(`/tmp/r68-${land}-${cut}.json`, slot);
console.log('저장', cut, sec());
const b = build(L, { strict: true, saved: JSON.parse(slot) });
{ const A = J(a), B = J(b); console.log('잇자마자', A === B ? '같다' : '다르다 ' + diff(JSON.parse(A), JSON.parse(B)).join('\n')); }
for (let t = 0; t < len; t += step) {
  a.run(step); b.run(step);
  const A = J(a), B = J(b);
  if (A !== B) {
    const PA = JSON.parse(A), PB = JSON.parse(B);
    console.log(`+${t + step}초에 갈라짐 (시각 ${a.bench.own.time.read.now()})`, sec());
    for (const m of Object.keys(PA.own)) { const d = diff(PA.own[m], PB.own[m], m); if (d.length) console.log(d.join('\n')); }
    const T = a.bench.own.things.read;
    for (const o of T.all()) { const q = b.bench.own.things.read.of(o.k); if (JSON.stringify(o) !== JSON.stringify(q)) console.log('물건', o.k, o.kind, 'n', o.n, JSON.stringify(o.at), '\n  a', JSON.stringify(o.s), '\n  b', JSON.stringify(q?.s)); }
    process.exit();
  }
}
console.log('끝까지 같다', sec());
