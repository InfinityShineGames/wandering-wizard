// 뽑은 하루를 화면과 같은 셈으로 읽는다. 화면(tools/whypage.mjs)과 하루를 재는 도구가 함께 쓰는 길이다
// open(파일들) → { days, run(글) }: 하루마다 이상한 고름과 되풀이까지 다 세어 둔 자료와, 그 셈의 이름(title · strange · know · say …)을 부르는 길. run 의 글에서 하루는 DAYS 다
import fs from 'node:fs';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { load } from '../engine/0-land/load.js';
const { known: K } = load('brook'),
  text = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8').replace(/(^|\*\/ )export (?=const )/gm, '$1');
/* 화면에 그대로 끼우는 글 */ export const WORDS = () => text('./whyfacts.js'),
  SUMS = () => text('./whyday.js'),
  THING = () => text('./whything.js');
const r = (v, d) => Math.round(v * 10 ** d) / 10 ** d,
  few = (o, least, d) => o && Object.fromEntries(Object.entries(o).filter(([, v]) => Math.abs(v) >= least).map(([k, v]) => [k, r(v, d)]));
// 줄이기만 한다: 이름을 번호로 바꾸고, 못 느낄 만큼 작은 수를 뺀다. 고르거나 가리지 않는다
export const small = (d, name) => {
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
// files [[파일, 이름], …]
export const open = (files) => {
  const days = files.map(([f, name]) => ((d) => small(d, name ?? d.yard))(typeof f === 'string' ? JSON.parse(fs.readFileSync(f, 'utf8')) : f)),
    C = vm.createContext({ console, DAYS: days }),
    run = (js) => vm.runInContext(js, C);
  vm.runInContext(SUMS(), C, { filename: 'whyday.js' });
  run('DAYS.forEach((d) => { D = d; T = d.end; d.pre = ready(); d.brief = total(); d.about = about(d); })');
  return { days, run };
};
// 사람의 하루를 바꾸는 파일만의 지문. 글이나 시험만 바뀐 커밋은 다시 살리지 않는다
export const keyOf = (at = 'HEAD') => {
  const L = execFileSync('git', ['ls-tree', '-r', at, '--', 'engine', 'scenes/tmp/kit.mjs'], { cwd: fileURLToPath(new URL('../', import.meta.url)), encoding: 'utf8', maxBuffer: 1 << 26 }).trim().split('\n');
  return createHash('sha1').update(L.filter((l) => !/\.test\.js$|\.md$/.test(l)).join('\n')).digest('hex').slice(0, 10);
};
