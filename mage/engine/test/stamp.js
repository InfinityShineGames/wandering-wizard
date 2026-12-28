// 법칙의 지문. 처음 기억(lived.json)은 세계의 법칙을 겪어서 얻은 것이라, 법칙이 바뀌면 다시 겪어야 한다
// 법칙 파일마다, 겪어 본 것들의 자료마다 따로 적어서 무엇이 달라졌는지 이름을 댈 수 있다. 말풀이와 줄 바꿈은 셈에 넣지 않는다
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { load } from '../0-land/load.js';
const ROOT = new URL('../', import.meta.url),
  hash = (s) => createHash('sha256').update(s).digest('hex').slice(0, 8);
/* 말풀이를 빼고 빈칸을 줄인 코드 */ export const bare = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '').replace(/\s+/g, '');
const files = (d) => fs.readdirSync(new URL(d + '/', ROOT), { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(`${d}/${f.name}`) : f.name.endsWith('.js') ? [`${d}/${f.name}`] : []));
// 땅 자료 가운데 겪어 본 것들(likes)과 그 재질이 나오는 줄만. 무엇이 어디 놓였는지는 겪은 것과 상관없다
const PLACED = ['start', 'first', 'joins', 'ways', 'people', 'common', 'beasts', 'plants', 'grow', 'fields', 'sky', 'ground', 'embers', 'mice', 'carried', 'why'];
const about = (o, likes, names) => {
  const has = (x) => likes.some((k) => JSON.stringify(x).includes(`"${k}"`));
  if (Array.isArray(o)) return o.filter(has);
  if (!o || typeof o !== 'object') return o;
  const L = Object.entries(o).filter(([k]) => names.has(k));
  /* 이름으로 나뉜 표가 아니면 통째로 */ return L.length ? Object.fromEntries(L.sort(([a], [b]) => (a < b ? -1 : 1))) : o;
};
export const stamp = (land, likes, { known: K, truth: B } = load(land)) => {
  const names = new Set([...likes, ...likes.flatMap((k) => [K.kinds[k]?.mat, ...(K.kinds[k]?.parts ?? []).map((p) => p.mat)])]),
    out = {};
  for (const d of ['0-kernel', '1-world', '2-law']) for (const f of files(d)) out[f] = hash(bare(fs.readFileSync(new URL(f, ROOT), 'utf8')));
  out['0-land 겉모습'] = hash(JSON.stringify(about(K.kinds, likes, names)));
  for (const k of Object.keys(B).sort()) if (!PLACED.includes(k)) out[`0-land ${k}`] = hash(JSON.stringify(about(B[k], likes, names)) ?? '');
  return out;
};
// 두 지문에서 달라진 것 · 없어진 것 · 새로 생긴 것의 이름
export const changed = (was, now) => [...new Set([...Object.keys(was ?? {}), ...Object.keys(now)])].filter((k) => was?.[k] !== now[k]).sort();
// 겪은 줄의 몫마다 무엇이 달라졌나 { things: [이름 …], body: [ … ] }. 물건끼리의 줄(손으로 되나도)과 몸의 줄은 따로 잴 수 있다
export const PARTS = { things: '물건끼리의 줄', body: '몸의 줄' };
/* 겪은 것들의 이름. 땅의 모두를 겪었으면(law.all) 그 땅의 모두다 */ export const likesOf = (lived, land) => (lived.law?.all ? Object.keys(load(land).known.kinds) : [...new Set(lived.look.map((l) => l.like))]);
export const stale = (lived, land = 'brook', now = stamp(land, likesOf(lived, land))) => Object.fromEntries(Object.keys(PARTS).map((p) => [p, lived.law?.[p] ? changed(lived.law[p], now) : ['지문이 없음']]).filter(([, L]) => L.length));
export const say = (S, how = 'brook again') =>
  Object.entries(S)
    .map(([p, L]) => `${PARTS[p]}을 다시 재야 한다: ${L.slice(0, 8).join(' · ')}${L.length > 8 ? ` 말고도 ${L.length - 8}` : ''} 이 겪은 때와 다르다`)
    .join('\n') + `\n재는 길: node tools/raise.mjs ${how}`;
