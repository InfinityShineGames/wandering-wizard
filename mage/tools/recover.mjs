// 처음 기억에 「덮으면 · 걷으면」의 줄만 지금 법칙으로 겪어 넣는다. 불이 있는 모습에 <덮는 것>을 덮어 보고 걷어 본다. 겪는 길은 raise.mjs 의 states · work 그대로다
//   node tools/recover.mjs <덮는 것> [N초]     겪어 run/raise/cover 에 남기고 표를 찍는다. 하늘은 reraise 가 살아 둔 것(run/raise/re-dirt/h*.json)
//   node tools/recover.mjs <덮는 것> 표=<파일>   그 표를 lived.json 넷(과 방)에 넣는다. 지문이 어긋나면 안 쓴다
import fs from 'node:fs';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
const [cover, ...rest] = process.argv.slice(2);
const at = (f) => new URL(f, import.meta.url), json = (f) => JSON.parse(fs.readFileSync(at(f), 'utf8'));
const FILES = [['brook', '../engine/test/lived.json'], ['brook', '../engine/0-land/brook/lived.json'], ['hill', '../engine/0-land/hill/lived.json'], ['river', '../engine/0-land/river/lived.json'], ['brook', '../rooms/lived.json']];
const sum = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16);
const table = rest.find((x) => x.startsWith('표='));
if (table) {
  const text = fs.readFileSync(table.slice(2), 'utf8').trim().split('\n'), head = text.shift();
  if (sum(text.join('\n')) !== head) throw new Error('표가 어긋난다 ' + sum(text.join('\n')));
  for (const [n, line] of text.entries()) {
    const [, f] = FILES[n], d = json(f), [dropped, ...rows] = line.split(' ');
    // 「a.b.t-k,…[.B]」 a 불 있는 모습 b 덮는 모습 t 초 뒤에 k 모습이 된다 B 걷어 보니 그 빨감
    const fresh = rows.map((q) => { const [a, b, then, back] = q.split('/'); return { a: +a, b: +b, put: { over: 1 }, runs: 1, ...(then ? { then: then.split(',').map((x) => ((v) => [v[0], v[1], 1])(x.split(':').map(Number))) } : {}), ...(back ? { back: { lit: +back, at: 21600 } } : {}) }; });
    const gone = new Set(dropped.split(',').filter(Boolean).map(Number)), was = d.things.length;
    d.things = d.things.filter((r) => !(r.put?.over && gone.has(r.a) && d.look[r.b]?.like === cover));
    const cut = was - d.things.length;
    d.things.push(...fresh);
    fs.writeFileSync(at(f), JSON.stringify(d));
    console.log(f, '뺀 줄', cut, '넣은 줄', fresh.length, '그 가운데 걷어도 붉은 줄', fresh.filter((r) => r.back).length);
  }
  process.exit(0);
}
const { airs, make, states, work } = await import('./raise.mjs');
const { apart, many, rough } = await import('../engine/2-mind/lore.js');
const D = at('../run/raise/cover/'), LIMIT = 1000 * parseInt(rest.find((x) => /^\d+초$/.test(x)) ?? '1000000초'), t0 = Date.now();
fs.mkdirSync(D, { recursive: true });
const read = (n) => (fs.existsSync(new URL(n, D)) ? JSON.parse(fs.readFileSync(new URL(n, D), 'utf8')) : undefined), save = (n, v) => { const tmp = new URL(n + '.tmp' + process.pid, D); fs.writeFileSync(tmp, JSON.stringify(v)); fs.renameSync(tmp, new URL(n, D)); };
const A = airs([0, 1, 2, 3].flatMap((i) => json(`../run/raise/re-dirt/h${i}.json`)));
const data = FILES.map(([land, f]) => ({ land, d: json(f) }));
// 연기가 나거나 벌겋던 모습이 있는 것들. 그 것들을 도구가 하듯 다시 겪어 불 있는 모습을 얻는다
/* 긴 판은 저마다 남긴다. 끊겨도 묶음의 도중부터 잇는다 */
const R = new Map(), keep = (l, Q) => ({ ...Q, trial: (o) => {
  const n = 'm' + sum(l + JSON.stringify(o)) + '.trial', had = read(n);
  if (had) return Object.assign(had.T, had.x);
  const t1 = Date.now(), T = Q.trial(o);
  if (Date.now() - t1 > 1000) save(n, { T: [...T], x: Object.fromEntries(Object.entries(T).filter(([k]) => !/^\d+$/.test(k))) });
  return T;
} }), rig = (l) => R.get(l) ?? R.set(l, keep(l, make(l))).get(l);
const JOBS = new Map();
for (const { land, d } of data) for (const l of d.look) if (l.smell?.smoke || l.like === cover) { const g = rig(land).groups().find((q) => q.all.includes(l.like)); if (g && !JOBS.has(g.key)) JOBS.set(g.key, { land, g }); }
const name = (k) => sum(k) + '.json';
const [part, ways] = (rest.find((x) => /^\d+\/\d+$/.test(x)) ?? '/').split('/').map(Number);
const under = () => [...JOBS.values()].find((j) => j.g.all.includes(cover));
// 한 묶음: 불 있는 모습마다 덮어 본다. 떨어뜨려 두는 판은 겪지 않는다(빈 것을 돌려준다)
const live = ({ land, g }) => {
  const Q = rig(land), U = under(), C = states(Q, U.g, A).filter((q) => q.pair && !q.fire), S = states(Q, g, A).filter((q) => q.fire), all = [...S.map((q) => ({ ...q, pair: 1 })), ...C];
  const fake = { ...Q, trial: (o) => (o.b && o.put?.gap !== undefined ? Object.assign([], { dim: 0 }) : Q.trial(o)) };
  const W = work(fake, all, A, []), kinds = [...new Map(all.map((o) => [o.g + !!o.fire, 1])).keys()], c = kinds.indexOf(U.g.key + false);
  return { S: all.map((q) => ({ g: q.g, like: q.like, look: q.look, fire: !!q.fire })), rows: c < 0 ? [] : S.flatMap((_, i) => W.things(i, c, 0, []).filter((r) => r.x.put.over)).map((r) => ({ ...r.x, then: r.then, ...(r.back ? { back: r.back.lit } : {}) })) };
};
const todo = () => [...JOBS.keys()].filter((k) => !read(name(k)));
if (ways) {
  for (const [i, [k, j]] of [...JOBS].entries()) if (i % ways === part && !read(name(k)) && Date.now() - t0 < LIMIT) { try { save(name(k), live(j)); } catch (e) { save(name(k), { S: [], rows: [], err: `${k} ${e.message.slice(0, 200)}` }); } }
  process.exit(0);
}
const N = os.availableParallelism();
if (todo().length) await Promise.all(Array.from({ length: N }, (_, i) => new Promise((go) => spawn(process.execPath, [new URL(import.meta.url).pathname, cover, `${i}/${N}`, `${Math.max(1, Math.round(LIMIT / 1000))}초`], { stdio: 'inherit' }).on('close', go))));
if (todo().length) { console.error('남음', todo().length, '/', JOBS.size); process.exit(3); }
const lines = data.map(({ land, d }) => {
  const K = rig(land).K.kinds, gone = new Set(), out = new Map();
  for (const k of JOBS.keys()) {
    const { S, rows, err } = read(name(k));
    if (err) console.error(err);
    // 겪은 모습이 처음 기억의 몇째 모습에 가장 가까운가
    const near = (q) => d.look.map((l, i) => [l.g === q.g || l.like === q.like ? apart(rough(l, K[q.like]), rough(q.look, K[q.like])) + (K[q.like].flows ? many(q.look.n, l.n) : 0) : Infinity, i]).reduce((a, x) => (x[0] < a[0] - 1e-9 ? x : a), [Infinity, -1])[1];
    S.forEach((q) => q.fire && near(q) >= 0 && gone.add(near(q)));
    for (const r of rows) {
      const a = near(S[r.a]), b = near(S[r.b]);
      if (a < 0 || b < 0) continue;
      const then = r.then.map(([t, i]) => [Math.round(t), near(S[i] ?? S[r.a])]).filter(([, i]) => i >= 0 && i !== a);
      if ((then.length || r.back) && !out.has(a + ' ' + b)) out.set(a + ' ' + b, `${a}/${b}/${then.map((x) => x.join(':')).join(',')}/${r.back ?? ''}`);
    }
  }
  return [[...gone].join(','), ...out.values()].join(' ');
});
console.log(sum(lines.join('\n')));
console.log(lines.join('\n'));
