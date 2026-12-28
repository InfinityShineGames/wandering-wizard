// 뽑은 하루를 들여다보는 화면 하나로 굽는다. node tools/whypage.mjs <나올.html> <하루.json>[=이름] [<하루.json>=이름 …]
// 자료는 tools/why.mjs 가 뽑고, 화면의 틀은 tools/whypage.html 이다. 자료를 안에 넣으므로 파일 하나로 돌고 바깥을 부르지 않는다
// 여기서는 줄이기만 한다: 이름을 번호로 바꾸고, 못 느낄 만큼 작은 수를 뺀다. 고르거나 가리지 않는다
import fs from 'node:fs';
import path from 'node:path';
import { load } from '../engine/0-land/load.js';
const [out, ...files] = process.argv.slice(2);
if (!out || !files.length) throw new Error('node tools/whypage.mjs <나올.html> <하루.json>[=이름] …');
const { known: K } = load('brook');
const r = (v, d) => Math.round(v * 10 ** d) / 10 ** d,
  few = (o, least, d) => o && Object.fromEntries(Object.entries(o).filter(([, v]) => Math.abs(v) >= least).map(([k, v]) => [k, r(v, d)]));
const small = (d, name) => {
  const KEYS = [],
    at = new Map(),
    key = (k) => at.get(k) ?? (at.set(k, KEYS.push(k) - 1), at.get(k)),
    G = ['hunger', 'thirst', 'sleepy', 'tired', 'cold', 'full', 'sore', 'dirt', 'breath', 'sick', 'hurt', 'wet'],
    g = (k) => (G.includes(k) ? G.indexOf(k) : G.push(k) - 1);
  return {
    ...d,
    name,
    kinds: Object.fromEntries(Object.entries(d.kinds).map(([k, o]) => [k, { ...o, mat: K.kinds[k]?.mat }])),
    picks: d.picks.map((p) => {
      /* 지금도 앞으로도 없는 느낌은 뺀다 */ const some = (c, e) => e && Object.fromEntries(Object.entries(e).filter(([k]) => Math.max(p.g[k] ?? 0, c.to?.[k] ?? 0, c.still?.[k] ?? 0) >= 0.5));
      return { ...p, ghost: p.ghost?.length ? p.ghost : undefined, blind: p.blind?.length ? p.blind : undefined, more: p.more || undefined, L: p.L?.map((c) => ({ ...c, by: c.by?.map(([k, x]) => [key(k), x]), to: some(c, c.to), still: some(c, c.still), odd: c.odd && Object.keys(c.odd).length ? c.odd : undefined })) };
    }),
    learned: d.learned.map((o) => ({ t: o.t, jolt: o.jolt, g: o.g, know: o.know.filter((k) => Math.abs(k[3] - k[2]) >= 0.3).map(([k, x, a, b]) => [key(k), g(x), a, b]) })).filter((o) => o.know.length),
    beliefs: Object.fromEntries(Object.entries(d.beliefs).map(([k, L]) => [key(k), L.map(([t, v]) => [t, few(v.b, 0.1, 1), v.own.map(g), v.runs])])),
    keys: KEYS,
    G,
  };
};
const D = files.map((f) => {
    const [file, name] = f.split('='),
      d = JSON.parse(fs.readFileSync(file, 'utf8'));
    return small(d, name ?? d.yard);
  }),
  part = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8').replace(/(^|\*\/ )export (?=const )/gm, '$1'),
  page = fs.readFileSync(new URL('./whypage.html', import.meta.url), 'utf8').replace('/*말*/', () => part('./whyfacts.js')).replace('/*물건*/', () => part('./whything.js')).replace('/*자료*/null', () => JSON.stringify(D).replaceAll('<', '\\u003c').replaceAll('\u2028', '\\u2028'));
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
fs.writeFileSync(out, page);
console.log(`${out} · ${Math.round(page.length / 1024)}KB · 하루 ${D.length}개`);
