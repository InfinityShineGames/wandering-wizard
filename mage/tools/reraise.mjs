// 처음 기억의 몸의 줄에서 한 느낌만 지금 법칙으로 다시 겪어 바꾼다. 딴 느낌의 줄은 그대로 둔다
//   node tools/reraise.mjs <느낌>=<처음 값> [갈래] [N초]   갈래를 안 대면 코어만큼 나눠 겪고, 다 겪었으면 써 넣는다. 끊겨도 run/raise/re-<느낌> 에 남아 이어 간다
// 겪는 길은 raise.mjs 의 것(trial · tell · crest · heavens)이다. 여러 파일이 함께 쓰는 겪음은 한 번만 한다
// 모습의 속(젖음 · 탐)은 되살리지 않고 그것의 처음 모습으로 겪는다. 하늘과 우연은 한 판이다
import fs from 'node:fs';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
/* 겪게 하는 것은 겪을 때만 부른다. 써 넣기만 할 때는 시험의 줄에 안 선다 */
let airs, BODY, EVE, make, skiesOf;
const rigs = async () => (({ airs, BODY, EVE, make } = await import('./raise.mjs')), ({ skiesOf } = await import('../engine/2-mind/lore.js')));
const HOUR = 3600, LONG = 6 * HOUR, NIGHT = 14 * HOUR;
const FILES = [['brook', '../engine/test/lived.json'], ['brook', '../engine/0-land/brook/lived.json'], ['hill', '../engine/0-land/hill/lived.json'], ['river', '../engine/0-land/river/lived.json'], ['rooms', '../rooms/lived.json']];
const [arg = '', ...rest] = process.argv.slice(2), [what, v0] = arg.split('=');
if (!what || !(+v0 >= 0)) throw new Error('느낌=처음 값 을 대야 한다');
const D = new URL(`../run/raise/re-${what}/`, import.meta.url),
  at = (f) => new URL(f, import.meta.url),
  data = FILES.map(([land, f]) => ({ land, f, d: JSON.parse(fs.readFileSync(at(f), 'utf8')) }));
fs.mkdirSync(D, { recursive: true });
const R = new Map(), rig = (land) => R.get(land) ?? R.set(land, make(land)).get(land);
const read = (n) => (fs.existsSync(new URL(n, D)) ? JSON.parse(fs.readFileSync(new URL(n, D), 'utf8')) : undefined),
  save = (n, v) => { fs.writeFileSync(new URL(n + '.tmp' + process.pid, D), JSON.stringify(v)); fs.renameSync(new URL(n + '.tmp' + process.pid, D), new URL(n, D)); };
// 한 줄이 어떤 겪음인가. 몸의 줄이 아니거나 이 느낌과 닿지 않는 것은 null
const keyOf = (r, look) => {
  if (r.no || r.damp || r.heal || r.do === 'part' || r.brink || r.hit) return null;
  if (r.b === undefined) return r.pose ? ['pose', r.pose, r.sky] : null;
  const like = look[r.b].like;
  if (r.worn) return ['worn', like];
  if (r.do === 'gulp') return ['gulp', like];
  if (r.deep !== undefined) return ['deep', like, r.pose, r.deep];
  if (r.under) return ['under', like, r.stay];
  if (r.over) return ['over', like, r.stay];
  if (r.gap !== undefined) return ['gap', like, r.gap, r.stay];
  return null;
};
const name = (land, k) => createHash('sha256').update(JSON.stringify([land === 'rooms' ? 'rooms' : 'land', k])).digest('hex').slice(0, 16) + '.json';
// 겪을 것: 한 번씩만. 땅의 것이 여럿에 있으면 먼저 가진 땅에서 겪는다
const JOBS = new Map();
for (const { land, d } of data) for (const r of d.body) { const k = keyOf(r, d.look); if (k) { const n = name(land, k); if (!JOBS.has(n)) JOBS.set(n, { land, k }); } }
const lives = () => [0, 1, 2, 3].flatMap((i) => read(`h${i}.json`));
const heavens = (i) => { if (!read(`h${i}.json`)) save(`h${i}.json`, rig('brook').heavens(6, 1 + i, false, 0, ['stand'])); };
const only = (L) => L.filter((x) => x.what === what);
const dirty = (b) => ({ ...b, [what]: +v0 });
const me = (b = BODY) => ({ like: 'me', body: dirty(b) });
const WALK = Array.from({ length: 900 }, (_, i) => ({ act: { do: 'go', path: [[i % 2 ? -6 : 6, 0, 0]] } }));
let A, SKY, NEAR;
const ALONE = new Map(), alone = (Q, land, o) => { const k = land + JSON.stringify([o.a, o.air.t, o.air.seed, o.pose, o.sec, o.step, o.fine, o.pool]); return ALONE.get(k) ?? ALONE.set(k, Q.trial(o)).get(k); };
const live = ({ land, k }) => {
  const Q = rig(land), [how, like, p, q] = k;
  A ??= airs(lives());
  if (how === 'pose') {
    const [, pose, sky] = k;
    if (!SKY) {
      const { skies, weigh } = data[0].d, L = lives(), { far } = skiesOf(L.map((o) => o.sky), weigh.sky), near = (s) => skies.map((c, i) => [far(s, c.sky), i]).sort((a, b) => a[0] - b[0])[0][1];
      NEAR = (i) => [...L].sort((a, b) => far(a.sky, skies[i].sky) - far(b.sky, skies[i].sky)).slice(0, 1);
      SKY = skies.map((c, i) => L.filter((o) => near(o.sky) === i).sort((a, b) => far(a.sky, c.sky) - far(b.sky, c.sky)));
    }
    /* 그 하늘인 때가 없었으면 가장 닮은 때 */ const H = SKY[sky].length ? SKY[sky].slice(0, 3) : NEAR(sky);
    const got = H.map(({ t, S, seed }) => {
      const T = Q.trial({ a: me(), air: { t, S, seed }, sec: HOUR, ...(pose === 'go' ? { does: WALK } : { pose }) });
      return T.at(-1)[1][what] - T[0][1][what];
    });
    const rate = Math.round((1000 * got.reduce((s, v) => s + v, 0)) / got.length) / 1000;
    return { l: rate ? [{ what, rate, for: HOUR }] : [] };
  }
  const K = Q.K.kinds[like];
  if (!K) return { skip: 1 };
  const b = { like, ...(K.flows ? { n: 2 } : {}), s: {} }, soak = Q.soaks(like);
  if (how === 'deep') {
    const o = { a: me(), air: A.day(0), pose: p, sec: HOUR }, T = Q.trial({ ...o, pool: like, deep: q });
    return T.no ? { skip: 1 } : { l: only(Q.tell(alone(Q, land, o), T, HOUR, 0, true)) };
  }
  if (how === 'gulp') {
    const p0 = soak ? Q.IN : [Q.size(like).r + 0.3, 0.02, 0], o = { a: me(), air: A.day(0), pose: 'stand', sec: HOUR, step: 60, ...(soak ? { pool: like } : {}) };
    const T = Q.trial({ ...o, ...(soak ? {} : { b, put: { gap: 0.1 } }), does: K.flows ? [{ act: { do: 'gulp', what: { p: p0, like }, n: 0.5 } }] : [{ act: { do: 'join', how: 'grip', what: { p: p0, like }, n: 1 } }, { act: { do: 'gulp', what: { hand: 0, like }, n: 1 } }] });
    if (T.no || !T.sec) return { skip: 1 };
    const c = Q.crest(alone(Q, land, o), T, HOUR);
    return { l: only(c.l), late: only(c.late) };
  }
  if (how === 'worn') {
    const o = { a: { ...me(), clad: [] }, air: A.hour(0), pose: 'sit', step: 300, fine: 1, sec: 2 * HOUR }, T = Q.trial({ ...o, b, put: { on: 1 }, leave: HOUR }), c = alone(Q, land, o);
    return T.no ? { skip: 1 } : { l: only(Q.tell(c, T, HOUR)), late: only(Q.tell(c, T, 2 * HOUR, HOUR)) };
  }
  const lie = how !== 'gap', from = lie ? q ?? p : q, put = lie ? { [how]: 1, hand: soak ? Q.IN : [Q.size(like).r + 0.3, 0.02, 0] } : { gap: p };
  const o = { a: me(lie ? EVE : BODY), air: A.night(0), pose: lie ? 'lie' : 'sit', sec: from + HOUR, step: 300, fine: 1 };
  const c = alone(Q, land, o), G = Q.trial({ ...o, b, put, leave: from });
  if (G.no) return { skip: 1 };
  return { l: only(Q.tell(c, G, Math.min(from, G.away ?? from))), late: G.away === undefined ? only(Q.tell(c, G, from + HOUR, from)) : [] };
};
// 표=<파일>: 딴 기계에서 겪은 결과를 받아 온다. 첫 줄은 「수 지문」, 다음부터 「l;late 이름 …」(rate/for), 못 겪은 것은 S, 안 적힌 것은 달라진 것이 없는 것. 지문이 어긋나면 안 쓴다
const table = rest.find((x) => x.startsWith('표='));
if (table) {
  const [head, ...lines] = fs.readFileSync(table.slice(2), 'utf8').trim().split('\n'), [n, sum] = head.split(' ');
  const C = new Map(lines.flatMap((q) => { const [c, ...ns] = q.split(' '); return ns.map((x) => [x, c]); }));
  const names = [...JOBS.keys()].sort(), got = createHash('sha256').update(names.map((x) => `${x.slice(0, 8)}=${C.get(x.slice(0, 8)) ?? ';'}`).join('\n')).digest('hex').slice(0, 16);
  if (names.length !== +n || got !== sum) throw new Error(`표가 어긋난다 ${names.length} ${got}`);
  for (const x of names) {
    const c = C.get(x.slice(0, 8)) ?? ';';
    save(x, c === 'S' ? { skip: 1 } : Object.fromEntries(['l', 'late'].map((q, i) => [q, c.split(';')[i].split(',').filter(Boolean).map((v) => ((v) => ({ what, rate: v[0], for: v[1] }))(v.split('/').map(Number)))])));
  }
  for (let i = 0; i < 4; i++) save(`h${i}.json`, []);
}
const [part, ways] = (rest.find((x) => /^\d+\/\d+$/.test(x)) ?? '/').split('/').map(Number),
  LIMIT = 1000 * parseInt(rest.find((x) => /^\d+초$/.test(x)) ?? '1000000초'), t0 = Date.now();
const todo = () => [...JOBS].filter(([n]) => !read(n));
if (ways) {
  await rigs();
  if (part < 4 && ways) for (let i = part; i < 4; i += ways) if (Date.now() - t0 < LIMIT) heavens(i);
  if ([0, 1, 2, 3].every((i) => read(`h${i}.json`)))
    for (const [n, j] of [...JOBS].filter((_, i) => i % ways === part)) {
      if (Date.now() - t0 > LIMIT) break;
      if (read(n)) continue;
      try { save(n, live(j)); } catch (e) { save(n, { skip: 1, err: `${JSON.stringify(j)} ${e.message.slice(0, 200)}` }); }
    }
  process.exit(0);
}
const N = os.availableParallelism();
const pass = () => Promise.all(Array.from({ length: N }, (_, i) => new Promise((go) => spawn(process.execPath, [new URL(import.meta.url).pathname, arg, `${i}/${N}`, `${Math.max(1, Math.round((LIMIT - (Date.now() - t0)) / 1000))}초`], { stdio: 'inherit' }).on('close', go))));
if (todo().length) await pass();
if (![0, 1, 2, 3].every((i) => read(`h${i}.json`))) { console.log('하늘을 더 살아야 한다'); process.exit(3); }
if (todo().length && Date.now() - t0 < LIMIT) await pass();
console.log(`겪을 것 ${JOBS.size} · 남음 ${todo().length}`);
if (todo().length) process.exit(3);
// 써 넣기. 그 느낌의 줄만 바꾼다
let skip = 0; const errs = [];
for (const { land, f, d } of data) {
  let changed = 0;
  for (const r of d.body) {
    const k = keyOf(r, d.look);
    if (!k) continue;
    const got = read(name(land, k));
    if (got.skip) { skip++; if (got.err) errs.push(got.err); continue; }
    const was = JSON.stringify(r);
    for (const part of ['l', 'late', 'turn']) {
      const L = r[part] ?? [], fresh = part === 'turn' ? [] : got[part] ?? [], i = L.findIndex((x) => x.what === what);
      if (i < 0 && !fresh.length) continue;
      const out = L.filter((x) => x.what !== what);
      out.splice(i < 0 ? out.length : i, 0, ...fresh);
      if (out.length || part === 'l') r[part] = out; else delete r[part];
    }
    if (JSON.stringify(r) !== was) changed++;
  }
  fs.writeFileSync(at(f), JSON.stringify(d));
  console.log(f, '바꾼 줄', changed);
}
console.log('못 겪어 그대로 둔 줄', skip, [...new Set(errs)].slice(0, 5));
