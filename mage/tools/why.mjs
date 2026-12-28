// 한 사람의 하루를 까닭과 함께 뽑는다. node tools/why.mjs <시간> <시작하는 시> <하루.json>
// 십 분 살 때마다 <하루.json>.save 에 세계째 적어 둔다. 끊기면 같은 명령을 다시 부른다. 적어 둔 데서 잇는다 · 화면으로 굽는 것은 tools/whypage.mjs
// 때마다 무엇을 느끼고, 무엇무엇을 견주어 무엇을 골랐고, 그 까닭이 된 앎은 어디서 왔고, 정말 어떻게 되었나
// 세계도 마음도 건드리지 않는다. 엔진이 들여다보라고 내놓은 것(think 의 compared, life 의 looked)만 읽는다
// 땅은 시험에 쓰는 마당 하나(개울 · 침대 · 양동이 · 마 · 나뭇가지 · 불붙은 토막)다. 마을은 여기서 돌리지 않는다
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { yard, K, B } from '../scenes/tmp/kit.mjs';
import { compared } from '../engine/2-mind/think.js';
import { looked } from '../engine/2-mind/parts/life.js';
import { make as marks } from '../engine/2-law/sense/marks.js';
const [H = 24, start = 6] = process.argv.slice(2, 4).map(Number),
  FILE = process.argv[4] ?? 'out/하루.json',
  SAVE = FILE + '.save',
  /* 끊겼던 데 */ old = fs.existsSync(SAVE) ? JSON.parse(zlib.gunzipSync(fs.readFileSync(SAVE))) : null,
  SEE = { water: [5, 7, -2.5, 2.5], half: 8 },
  FIRE = [-0.8, 0, 2],
  r = (v, d = 1) => (typeof v === 'number' ? Math.round(v * 10 ** d) / 10 ** d : v),
  each = (o, f) => Object.fromEntries(Object.entries(o ?? {}).map(([k, v]) => [k, f(v)])),
  few = (o, least = 0.05) => Object.fromEntries(Object.entries(o ?? {}).filter(([k, v]) => k !== 'sec' && Math.abs(v) >= least).map(([k, v]) => [k, r(v, 2)]));
const w = yard({ n: 12, H: 0, h: start, saved: old?.world, x: SEE.water[0], pick: ['디딤나무'], who: { nature: { 성미: 0.3 }, clad: [{ kind: '옷' }] }, more: [{ kind: '디딤나무', at: { p: FIRE } }, ...[0, 1, 2, 3, 4, 5].map((i) => ({ kind: '나뭇가지', at: { p: [-1.2 + i * 0.25, 0, -2] } }))], init: (w) => old || w.own.fire.do.light({ k: w.T.all().find((o) => o.kind === '디딤나무').k, t: w.own.time.read.now() }) }),
  me = w.k(1),
  M = w.bench.minds.get(me),
  now = w.own.time.read.now,
  X = marks({ things: w.T, fire: w.own.fire.read, from: w.bench.from }, { kinds: B.kinds, mats: B.mats }, { kinds: K.kinds });
fs.mkdirSync(path.dirname(path.resolve(FILE)), { recursive: true });
const { picks, keeps, learned, acts, kin, beliefs, things, last, body, feel } = old?.log ?? { picks: [], keeps: [], learned: [], acts: [], kin: {}, beliefs: {}, things: {}, last: {}, body: [], feel: [] };
// 닮은 것의 번호를 겪은 모습으로 푼다
const kinOf = (C, i) => {
  if (i === undefined || i === null || kin[i]) return;
  const b = C.lore.base(+i),
    { like, look } = ((l) => ({ like: l.like, look: Object.fromEntries(['lit', 'burnt', 'wet', 'thin', 'toast', 'foul', 'steam', 'n'].filter((k) => l[k]).map((k) => [k, l[k]])) }))(C.lore.looks[b]);
  kin[i] = { like, look, sure: r(Math.sqrt(C.lore.trust(+i)), 2) };
};
// 앎 하나를 지금 믿는 대로 적는다. 달라졌을 때만 한 줄 는다
const note = (m, S, key) => {
  const life = S.P.find((p) => p.name === 'life'),
    [k, a] = (key.startsWith('l ') ? key.slice(2) : key).split(' '),
    v = { b: few(life.belief(m, key)), own: Object.keys(m.know[key] ?? {}).sort(), runs: S.C.lore.times(key), n: r(Math.max(0, ...Object.values(m.seen[key]?.n ?? {})), 0) },
    L = (beliefs[key] ??= []);
  if ('enuo'.includes(k)) kinOf(S.C, a);
  if (!L.length || JSON.stringify([L.at(-1)[1].b, L.at(-1)[1].own]) !== JSON.stringify([v.b, v.own])) L.push([m.t, v]);
};
const keyOf = (c) => JSON.stringify([c.what, c.key ?? {}]);
// 저것을 첫째로 하면 모두 합쳐 얼마나 견디게 되나. think 의 first 가 가장 작게 하려는 그 수다. 첫째마다 가장 나은 차례로
const firsts = (L) => {
  const all = L.filter((c) => c.loss),
    A = all.map((c) => ({ c, l: c.loss(60) + (c.stay ? 0 : c.loss(c.D)) })).sort((a, b) => b.l - a.l || L.indexOf(a.c) - L.indexOf(b.c)).map((a) => a.c),
    Q = [...A.filter((c) => !c.may).slice(0, 5), ...A.filter((c) => c.may)],
    best = new Map();
  const go = (top, left, t, out, s) => {
    if (s >= (best.get(top) ?? Infinity)) return;
    if (left.every((c) => c.may)) return void best.set(top, s);
    for (const c of left) go(top, left.filter((o) => o !== c), t + c.D, c.stay ? out : out + c.D, s + (c.stay ? c.loss(out) : c.loss(t + c.D)));
  };
  for (const c of Q) go(c, Q.filter((o) => o !== c), c.D, c.stay ? 0 : c.D, c.stay ? c.loss(0) : c.loss(c.D));
  return best;
};
const act = (a) => ({ do: a.do === 'join' || a.do === 'part' ? a.how : a.do, like: a.what?.like ?? (a.what?.hand !== undefined ? 'hand' : undefined), pose: a.pose, n: r(a.n, 2), to: a.path ? a.path.at(-1).map((v) => r(v)) : (a.to?.p ?? a.at)?.map((v) => r(v)) });
// 있다고 믿는데 없는 것과, 있는데 모르는 것
const wrong = (m, C) => {
  const L = [...C.first.filter((o) => o.p && m.on[o.i] === 1).map((o) => ({ like: o.kind, p: o.p, t: m.look[o.i]?.t })), ...m.more.filter((o) => o.n > 0 && o.p)],
    T = w.T.all().filter((o) => o.at.p && o.k !== me).map((o) => ({ like: o.kind, p: w.T.at(o.k, now()).p })),
    far = (a, b) => Math.hypot(a.p[0] - b.p[0], a.p[2] - b.p[2]),
    out = (A, B) => A.filter((a) => !B.some((b) => b.like === a.like && far(a, b) < 0.4)).map((a) => [a.like, r(a.p[0]), r(a.p[2]), ...(a.t ? [a.t] : [])]);
  return { ghost: out(L, T), blind: out(T, L) };
};
let odd = old?.odd ?? 0;
const judge = M.judge,
  receive = M.receive;
M.judge = () => {
  const m = M.save(),
    why = { ...m.why },
    a = judge(),
    S = compared.get(m),
    fresh = S?.t === m.t && S !== M.last;
  M.last = S;
  if (a.keep) {
    keeps.push(m.t);
    return a;
  }
  const o = { t: m.t, by: Object.keys(why).filter((k) => k !== 'by').concat(why.by ?? []), g: { ...each(m.self.g, r), sick: r(m.self.sick), hurt: r(Math.min(100, Object.values(m.self.wounds ?? {}).reduce((s, v) => s + v, 0))) }, pose: m.self.pose, p: m.self.p.map((v) => r(v, 2)), hands: m.self.hands.map((h) => [h.like, r(h.n ?? 1, 2), ...(h.in ?? []).map((q) => [q.like, r(q.n, 2)])]), what: m.doing?.what, key: m.doing?.key, acts: (a.acts ?? []).map((x) => ({ ...act(x.act), sec: x.for })), ...(S ? wrong(m, S.C) : {}) };
  if (fresh) {
    const F = firsts(S.L),
      mine = keyOf({ what: m.doing.what, key: m.doing.key });
    o.L = S.L.slice(0, 9).map((c) => {
      const q = c.tell?.() ?? {};
      for (const i of q.kin ?? []) kinOf(S.C, i);
      for (const k of q.by ?? []) {
        note(m, S, k);
        if (q.add) note(m, S, 'l ' + k);
      }
      return { what: c.what, key: c.key, D: r(c.D), sum: r(F.get(c), 0), wait: r(c.loss?.(60), 0), stay: c.stay, may: c.may, part: c.part === 'life' ? undefined : c.part, at: c.at?.map((v) => r(v)), by: q.by, n: r(q.n, 2), add: q.add && few(q.add), rate: q.rate && few(each(q.rate, (v) => v * 60)), min: r(q.min), kin: q.kin, best: r(q.best), win: r(q.win ?? c.win, 0), ...(keyOf(c) === mine ? { mine: 1 } : {}), ...(S.out.includes(c) ? { out: 1 } : {}) };
    });
    o.more = Math.max(0, S.L.length - 9);
    /* 화면에 적는 수가 엔진이 견준 것과 같은가: 가장 작은 것이 첫째여야 한다 */ const least = [...F].reduce((a, c) => (c[1] < a[1] ? c : a), [null, Infinity])[0];
    if (least && least !== S.L[0] && F.get(S.L[0]) > F.get(least) + 1e-6) odd++;
  } else o.on = 1; /* 하던 뜻의 다음 차례라 견주지 않았다 */
  picks.push(o);
  return a;
};
M.receive = (v) => {
  const m = M.save(),
    was = looked.get(m);
  if (!v.floor) for (const d of v.did) acts.push({ t: v.t, ...act(d.act), sec: d.sec, no: d.no, cut: d.cut, n: r(d.n, 2), got: d.got.length ? d.got.map((q) => [q.like, r(q.n, 2)]) : undefined });
  const a = receive(v),
    o = looked.get(m);
  if (o && o !== was && o.know.length) {
    const pred = {};
    for (const c of o.L) for (const g in c.b ?? {}) if (o.now[g] !== undefined) pred[g] = (pred[g] ?? 0) + c.b[g] * c.x;
    const S = compared.get(m);
    if (S) for (const [key] of o.know) if ('enuo'.includes((key.startsWith('l ') ? key.slice(2) : key)[0])) kinOf(S.C, (key.startsWith('l ') ? key.slice(2) : key).split(' ')[1]);
    learned.push({ t: o.t, from: o.from, jolt: o.jolt ? 1 : undefined, g: Object.fromEntries([...new Set(o.know.map((k) => k[1]))].map((g) => [g, [r(o.was[g]), r(Math.max(0, Math.min(100, o.was[g] + (pred[g] ?? 0)))), r(o.now[g])]])), know: o.know.map(([key, g, x]) => [key, g, r(o.L.find((c) => c.key === key).b?.[g] ?? 0), r(x)]).filter((k) => Math.abs(k[2] - k[3]) >= 0.1), did: o.L.filter((c) => c.x > 0).map((c) => [c.key, r(c.x, 2)]) });
  }
  return a;
};
// 참으로 어떤가. 달라진 때만 적는다
const ids = new Map(old?.ids);
const id = (k) => ids.get(k) ?? ids.set(k, ids.size).get(k);
const shot = () => {
  const t = now(),
    here = new Set();
  for (const o of w.T.all()) {
    if (o.k === me || o.at.gut !== undefined) continue;
    const i = id(o.k),
      l = X.look(o),
      s = { ...(o.at.hand ? { hand: 1 } : o.at.in !== undefined ? { in: id(o.at.in) } : o.at.worn !== undefined ? { worn: 1 } : { p: w.T.at(o.k, t).p.map((v) => r(v, 2)) }), n: r(o.n, 1), ...(l.lit ? { lit: l.lit } : {}), ...(l.burnt ? { burnt: r(l.burnt) } : {}), ...(l.wet > 0.25 ? { wet: r(l.wet) } : {}), ...(l.toast ? { toast: r(l.toast) } : {}), ...(l.thin ? { thin: l.thin } : {}), ...(l.foul ? { foul: l.foul } : {}), ...(l.steam ? { steam: 1 } : {}) },
      j = JSON.stringify(s);
    here.add(i);
    things[i] ??= { kind: o.kind, L: [] };
    if (last[i] !== j) things[i].L.push([t, s]);
    last[i] = j;
  }
  for (const i in things) if (!here.has(+i) && last[i] !== 'x') {
    things[i].L.push([t, null]);
    last[i] = 'x';
  }
  const at = w.T.at(me, t),
    b = w.own.bodies.read.of(me),
    s = [r(at.p[0], 2), r(at.p[2], 2), w.T.pose(me), b.asleep ? 1 : 0, r(Math.atan2(2 * (at.q[0] * at.q[2] + at.q[3] * at.q[1]), 1 - 2 * (at.q[0] * at.q[0] + at.q[1] * at.q[1])), 1)];
  const j = JSON.stringify(s),
    moves = last.me !== j;
  if (moves) body.push([t, ...s]);
  last.me = j;
  return moves;
};
const t0 = start * 3600,
  end = t0 + H * 3600;
const at = (() => {
  try {
    return execFileSync('git', ['log', '-1', '--format=%h %cd', '--date=format:%m-%d %H:%M'], { encoding: 'utf8' }).trim();
  } catch {
    return '';
  }
})();
const put = () => fs.writeFileSync(FILE, JSON.stringify({ start, H, t0, end: now(), at, see: SEE, nature: M.save().nature, odd, picks, keeps, learned, acts, things, body, feel, kin, beliefs })),
  keep = () => {
    fs.writeFileSync(SAVE + '~', zlib.gzipSync(JSON.stringify({ world: w.save(), log: { picks, keeps, learned, acts, kin, beliefs, things, last, body, feel }, odd, ids: [...ids], next }), { level: 1 }));
    fs.renameSync(SAVE + '~', SAVE);
  };
let quiet = 0,
  next = old?.next ?? t0;
const began = Date.now();
while (now() < end) {
  quiet = shot() ? 0 : quiet + 1;
  if (now() >= next) {
    const s = w.bench.sense.near(me);
    feel.push([now(), ...['hunger', 'thirst', 'sleepy', 'tired', 'cold', 'full', 'sore', 'dirt'].map((g) => r(s.self.g[g], 0)), r(s.light ?? 0, 2), r(s.self.sick, 0)]);
    next += 600;
    keep();
    if ((next - t0) % 3600 === 600) put();
    process.stderr.write(`${((now() - t0) / 3600).toFixed(1)}시간 · 고른 것 ${picks.length} · ${Math.round((Date.now() - began) / 1000)}초\n`);
  }
  w.run(Math.min(end - now(), quiet > 3 ? 10 : 2));
}
shot();
put();
console.log('끝까지 살았다: ' + FILE);
