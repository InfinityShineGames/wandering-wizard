// 한 사람의 하루를 까닭과 함께 뽑는다. node tools/why.mjs <시간> <시작하는 시> <하루.json> [마당] [처음 기억의 파일]
// 스무 초마다 <하루.json>.save 에 세계째 적어 둔다. 끊기면 같은 명령을 다시 부른다. 적어 둔 데서 잇는다 · 화면으로 굽는 것은 tools/whypage.mjs
// 때마다 무엇을 느끼고, 무엇무엇을 견주어 무엇을 골랐고, 그 까닭이 된 앎은 어디서 왔고, 정말 어떻게 되었나
// 세계도 마음도 건드리지 않는다. 엔진이 들여다보라고 내놓은 것(think 의 compared, trust 의 looked)만 읽는다
// 땅은 시험에 쓰는 마당 하나(개울 · 침대 · 양동이 · 마 · 나뭇가지 · 불붙은 토막)다. 마당의 이름은 아래 YARDS. 마을은 여기서 돌리지 않는다
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { yard, K, B } from '../scenes/tmp/kit.mjs';
import { compared } from '../engine/2-mind/think.js';
import { looked } from '../engine/2-mind/trust.js';
import { recorder } from './facts.mjs';
import { boxOf, bounds } from '../engine/0-kernel/shape.js';
const [H = 24, start = 6] = process.argv.slice(2, 4).map(Number),
  FILE = process.argv[4] ?? 'out/하루.json',
  SAVE = FILE + '.save',
  /* 끊겼던 데 */ old = fs.existsSync(SAVE) ? JSON.parse(zlib.gunzipSync(fs.readFileSync(SAVE))) : null,
  SEE = { water: [5, 7, -2.5, 2.5], half: 8 },
  FIRE = [-0.8, 0, 2],
  /* 마당마다 다른 것만. 규칙은 모두 하나다 */ YARDS = {
    '다 있는 마당': {},
    '날마만 있는 마당': { food: ['마', '마'] },
    '익은 마만 있는 마당': { food: ['익은 마'] },
    '불이 없는 마당': { cold: 1 },
  },
  YARD = process.argv[5] ?? '다 있는 마당',
  Y = YARDS[YARD],
  /* 견주어 볼 처음 기억. 안 대면 엔진에 있는 것(engine/test/lived.json) */ MEM = process.argv[6],
  r = (v, d = 1) => (typeof v === 'number' ? Math.round(v * 10 ** d) / 10 ** d : v),
  /* 세 자리까지 */ three = (v) => (typeof v === 'number' && Number.isFinite(v) ? +v.toPrecision(3) : undefined),
  each = (o, f) => Object.fromEntries(Object.entries(o ?? {}).map(([k, v]) => [k, f(v)])),
  few = (o, least = 0.05) => Object.fromEntries(Object.entries(o ?? {}).filter(([k, v]) => k !== 'sec' && Math.abs(v) >= least).map(([k, v]) => [k, r(v, 2)]));
if (!Y) throw new Error('그런 마당이 없다. 있는 것: ' + Object.keys(YARDS).join(' · '));
const w = yard({ n: 12, ...(Y.food ? { food: Y.food } : {}), ...(MEM ? { mut: (l) => Object.assign(l, JSON.parse(fs.readFileSync(MEM))) } : {}), H: 0, h: start, saved: old?.world, x: SEE.water[0], pick: ['디딤나무'], who: { nature: { 성미: 0.3 }, clad: [{ kind: '옷' }] }, more: [{ kind: '디딤나무', at: { p: FIRE } }, ...[0, 1, 2, 3, 4, 5].map((i) => ({ kind: '나뭇가지', at: { p: [-1.2 + i * 0.25, 0, -2] } }))], init: (w) => old || Y.cold || w.own.fire.do.light({ k: w.T.all().find((o) => o.kind === '디딤나무').k, t: w.own.time.read.now() }) }),
  me = w.k(1),
  M = w.bench.minds.get(me),
  now = w.own.time.read.now,
  /* 참으로 어떤가. 이 사람이 알아보는 것과는 다르다(속이 익은 것은 겉으로 다 안 보인다) */ truly = (o) => {
    const b = w.own.fire.read.of(o.k),
      q = { lit: b && w.bench.from.burn.shows(o.k) ? (b.ember ? 1 : b.W < 12000 ? 2 : b.W < 200000 ? 3 : 4) : 0, burnt: o.s.burnt, wet: o.s.wet > 0.25 ? o.s.wet : 0, thin: o.s.sere > 0.2 ? o.s.sere : 0, foul: o.s.rot > 0.15 ? o.s.rot : 0, cooked: o.s.set > 0.5 ? 1 : 0, /* 깨지거나 잘려 제 모양이 아니다 */ broken: o.shape ? 1 : 0 };
    return Object.fromEntries(Object.entries(q).filter(([, v]) => v >= 0.05).map(([k, v]) => [k, r(v)]));
  };
fs.mkdirSync(path.dirname(path.resolve(FILE)), { recursive: true });
const { picks, keeps, learned, acts, kin, beliefs, things, last, body, feel } = old?.log ?? { picks: [], keeps: [], learned: [], acts: [], kin: {}, beliefs: {}, things: {}, last: {}, body: [], feel: [] };
// 닮은 것의 번호를 겪은 모습으로 푼다
const kinOf = (C, i) => {
  if (i === undefined || i === null || kin[i]) return;
  const b = C.lore.base(+i),
    { like, look } = ((l) => ({ like: l.like, look: Object.fromEntries(['lit', 'burnt', 'wet', 'thin', 'toast', 'foul', 'steam', 'n'].filter((k) => l[k]).map((k) => [k, l[k]])) }))({ ...C.lore.looks[b], ...C.lore.looks[b].smell });
  kin[i] = { like, look, sure: r(Math.sqrt(C.lore.trust(+i)), 2) };
};
// 그림에 쓸 크기와 빛깔, 흐르는 것인지. 이름은 땅의 자료에 적힌 그대로다
const kinds = () => Object.fromEntries([...new Set(Object.values(things).map((o) => o.kind))].map((k) => {
  const Q = K.kinds[k],
    b = Q.parts ? bounds(Q.parts.map(boxOf)) : null;
  return [k, { ...(b ? { w: r(b.hi[0] - b.lo[0], 2), d: r(b.hi[2] - b.lo[2], 2) } : {}), hue: Q.hue ?? B.kinds[k]?.hue ?? B.mats[Q.mat]?.hue, ...(Q.flows ? { flows: 1 } : {}) }];
}));
// 앎 하나를 지금 믿는 대로 적는다. 달라졌을 때만 한 줄 는다
const note = (m, S, key) => {
  const life = S.P.find((p) => p.name === 'life'),
    [k, a] = (key.startsWith('l ') ? key.slice(2) : key).split(' '),
    v = { b: few(life.belief(m, key)), own: Object.keys(m.know[key] ?? {}).sort(), runs: S.C.lore.times(key), n: r(Math.max(0, ...Object.values(m.seen[key]?.n ?? {})), 0) },
    L = (beliefs[key] ??= []);
  if ('enuocd'.includes(k)) kinOf(S.C, a);
  if (!L.length || JSON.stringify([L.at(-1)[1].b, L.at(-1)[1].own]) !== JSON.stringify([v.b, v.own])) L.push([m.t, v]);
};
// 무엇을 무엇에 대면 저것이 되더라는 앎 { at 몇 분 뒤에, held 물려받았나, y 살면서 그렇게 된 번, n 안 된 번 }
const line = (m, C, [a, b, j]) => {
  const A = C.lore.base(a),
    Z = C.lore.base(b),
    to = j === undefined ? null : C.lore.base(j),
    r1 = C.lore.pair(a, b).find((q) => (to === null ? q.back : q.then?.some(([, x]) => x === to))),
    own = Object.entries(m.lines).filter(([k, c]) => k.startsWith(A + ' ' + Z + ' ') && (!c.then || c.then.some(([, x]) => x === to))).map(([, c]) => c);
  return { at: r(r1 ? (to === null ? r1.back.at : r1.then.find(([, x]) => x === to)[0]) / 60 : own[0]?.then?.[0][0] / 60), ...(r1 ? { held: 1 } : {}), y: r(own.reduce((s, c) => s + c.y, 0)), n: own.reduce((s, c) => s + c.n, 0) };
};
const keyOf = (c) => JSON.stringify([c.what, c.key ?? {}]);
// 저것을 첫째로 하면 모두 합쳐 얼마나 견디게 되나. think 의 first 가 가장 작게 하려는 그 수다. 첫째마다 가장 나은 차례로
// 하나의 값은 그 앞에 무엇무엇을 했는지에만 달려 있어서, 앞에 한 것의 모음마다 한 번만 센다. 꼭 할 일이 하나도 없으면 차례를 견주지 않는다
const firsts = (L) => {
  const A = L.filter((c) => c.loss)
      .map((c, i) => ({ c, i, l: c.loss(60) + (c.stay ? 0 : c.loss(c.D)) }))
      .sort((a, b) => b.l - a.l || a.i - b.i)
      .map((a) => a.c),
    must = A.filter((c) => !c.may).slice(0, 5),
    Q = [...must, ...A.filter((c) => c.may)],
    F = new Map(),
    out = new Map();
  if (!must.length) return out;
  const has = (S, i) => (S >> i) & 1,
    one = (S, i) => {
      const t = Q.reduce((s, c, j) => s + (has(S, j) ? c.D : 0), 0),
        o = Q.reduce((s, c, j) => s + (has(S, j) && !c.stay ? c.D : 0), 0);
      return Q[i].stay ? Q[i].loss(o) : Q[i].loss(t + Q[i].D);
    },
    rest = (S) => {
      if (F.has(S)) return F.get(S);
      const L = Q.map((_, i) => i).filter((i) => !has(S, i)),
        v = L.every((i) => Q[i].may) ? 0 : Math.min(...L.map((i) => one(S, i) + rest(S | (1 << i))));
      F.set(S, v);
      return v;
    };
  Q.forEach((c, i) => out.set(c, one(0, i) + rest(1 << i)));
  return out;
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
let odd = old?.odd ?? 0,
  skies = old?.skies ?? null,
  split = [];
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
  const o = { t: m.t, by: Object.keys(why).filter((k) => k !== 'by').concat(why.by ?? []), g: { ...each(m.self.g, r), sick: r(m.self.sick), hurt: r(m.self.pain ?? 0) }, pose: m.self.pose, p: m.self.p.map((v) => r(v, 2)), hands: m.self.hands.map((h) => [h.like, r(h.n ?? 1, 2), ...(h.in ?? []).map((q) => [q.like, r(q.n, 2)])]), what: m.doing?.what, key: m.doing?.key, acts: (a.acts ?? []).map((x) => ({ ...act(x.act), sec: x.for })), ...(S ? wrong(m, S.C) : {}) };
  if (S) skies ??= S.C.lore.skies;
  if (fresh) {
    const F = firsts(S.L),
      mine = keyOf({ what: m.doing.what, key: m.doing.key });
    /* 앞의 아홉. 「그대로 있으면」의 앎은 쉬며 기다리기에 있으므로 그것은 늘 넣는다 */ o.L = S.L.filter((c, i) => i < 9 || c.what === 'rest').map((c) => {
      const q = c.tell?.() ?? {};
      for (const i of q.kin ?? []) kinOf(S.C, i);
      /* 그 자리에서 달라질 줄 아는 것과, 나중에 올 줄 아는 것 */ for (const [k] of q.by ?? []) for (const x of [k, 'l ' + k]) note(m, S, x);
      const ends = (e) => e && each(e, r);
      /* 느낌마다 가른 것을 더하면 엔진이 센 값이 되나. 엔진은 「그대로 있으면」을 0.01분으로 끊어 붙들어 두므로 조금은(1초어치 아래) 다르다 */ if (q.gain !== undefined) {
        const mine = Object.values(q.share).reduce((s, v) => s + v, 0) + (q.luck ?? 0) - q.toil;
        if (Math.abs(mine - q.gain) > 1.7 + 0.01 * Math.abs(q.gain)) split.push([mine, q.gain, q.t]);
      }
      return {
        what: c.what, key: c.key, D: r(c.D), sum: three(F.get(c)), wait: three(c.loss?.(60)), stay: c.stay, may: c.may, part: c.part === 'life' ? undefined : c.part, at: c.at?.map((v) => r(v)),
        /* 기댄 앎과 몫. n 삼키는 만큼, t 내다본 동안(분), go 가는 분, to 그렇게 하면, still 여기 그대로 있으면, gain 그대로 있기보다 덜 견디는 불편과 그것을 느낌마다 가른 share, toil 그 수고, luck 몰라서 해 보는 값 */ by: q.by?.filter(([, x]) => x > 0.05).map(([k, x]) => [k, r(x, 2)]), n: r(q.n, 2), t: r(q.t, 2), go: r(q.go, 2), to: ends(q.to), still: ends(q.still), gain: three(q.gain), luck: three(q.luck), toil: three(q.toil), share: q.share && Object.fromEntries(Object.entries(q.share).filter(([, v]) => Math.abs(v) >= 0.5).map(([g, v]) => [g, three(v)])), seek: r(q.seek, 0),
        kin: q.kin, best: r(q.best), win: three(q.win ?? c.win), line: q.kin?.length > 1 ? line(m, S.C, q.kin) : undefined, ...(keyOf(c) === mine ? { mine: 1 } : {}), ...(S.out.includes(c) ? { out: 1 } : {}),
      };
    });
    o.more = S.L.length - o.L.length;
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
  if (!v.floor) for (const f of v.felt) if (acts.at(-1)?.felt !== f.what || v.t - acts.at(-1).t > 60) acts.push({ t: v.t, felt: f.what });
  const a = receive(v);
  /* 돌아보는 것은 느낌마다 따로라, 한 번에 여러 칸을 돌아볼 수 있다 */ const L = [];
  for (let o = looked.get(m); o && o !== was; o = o.also) L.unshift(o);
  for (const o of L) {
    if (!o.know.length) continue;
    const pred = {};
    for (const c of o.L) for (const g in c.b ?? {}) if (o.now[g] !== undefined) pred[g] = (pred[g] ?? 0) + c.b[g] * c.x;
    const S = compared.get(m);
    if (S) for (const [key] of o.know) if ('enuocd'.includes((key.startsWith('l ') ? key.slice(2) : key)[0])) kinOf(S.C, (key.startsWith('l ') ? key.slice(2) : key).split(' ')[1]);
    learned.push({ t: o.t, from: o.from, jolt: o.jolt ? 1 : undefined, g: Object.fromEntries([...new Set(o.know.map((k) => k[1]))].map((g) => [g, [r(o.was[g]), r(Math.max(0, Math.min(100, o.was[g] + (pred[g] ?? 0)))), r(o.now[g])]])), know: o.know.map(([key, g, x]) => [key, g, r(o.L.find((c) => c.key === key).b?.[g] ?? 0), r(x)]).filter((k) => Math.abs(k[2] - k[3]) >= 0.1), did: o.L.filter((c) => c.x > 0).map((c) => [c.key, r(c.x, 2)]) });
  }
  return a;
};
// 참으로 어떤가. 달라진 때만 적는다
const ids = new Map(old?.ids);
const id = (k) => ids.get(k) ?? ids.set(k, ids.size).get(k);
/* 엔진과 자료가 말할 수 있는 성질 모두 */ const REC = recorder(w, { id, me, kinOf, mind: () => M.save(), kinds: () => Object.values(things).map((o) => o.kind), old: old?.facts });
const forms = new Map();
const shot = () => {
  const t = now(),
    here = new Set();
  for (const o of w.T.all()) {
    if (o.k === me) continue;
    const i = id(o.k),
      s = { ...(o.at.gut !== undefined ? { gut: 1 } : o.at.hand ? { hand: 1 } : o.at.in !== undefined ? { in: id(o.at.in) } : o.at.worn !== undefined ? { worn: 1 } : { p: w.T.at(o.k, t).p.map((v) => r(v, 2)) }), n: r(o.n, 1), ...truly(o) },
      j = JSON.stringify(s);
    here.add(i);
    things[i] ??= { kind: o.kind, L: [] };
    /* 제 모양이 따로 있으면 그 조각들을 그대로 */ if (o.shape && forms.get(i) !== o.shape) (things[i].shapes ??= []).push([t, o.shape]);
    forms.set(i, o.shape);
    if (last[i] !== j) things[i].L.push([t, s]);
    last[i] = j;
  }
  for (const i in things) if (!here.has(+i) && last[i] !== 'x') {
    things[i].L.push([t, null]);
    last[i] = 'x';
  }
  /* 숨진 몸이 다 타거나 흙이 되어 없어졌다 */ if (!w.T.of(me)) return (gone = true);
  const at = w.T.at(me, t),
    b = w.own.bodies.read.of(me),
    s = [r(at.p[0], 2), r(at.p[2], 2), w.T.pose(me), !b.alive ? 2 : b.asleep ? 1 : 0, r(Math.atan2(2 * (at.q[0] * at.q[2] + at.q[3] * at.q[1]), 1 - 2 * (at.q[0] * at.q[0] + at.q[1] * at.q[1])), 1)];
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
const put = () => fs.writeFileSync(FILE, JSON.stringify({ yard: YARD, mem: MEM ? path.basename(MEM, '.json') : '', start, H, t0, end: now(), ...(gone ? { gone: 1 } : {}), ...(broke ? { broke } : {}), at, see: SEE, nature: each(M.save().nature, (v) => r(v, 2)), kinds: { ...kinds(), 개울물: { flows: 1, hue: K.kinds.개울물.hue } }, skies, odd, picks, keeps, learned, acts, things, body, feel, kin, beliefs, ...REC.data() })),
  keep = () => {
    fs.writeFileSync(SAVE + '~', zlib.gzipSync(JSON.stringify({ world: w.save(), log: { picks, keeps, learned, acts, kin, beliefs, things, last, body, feel }, facts: REC.save(), odd, skies, ids: [...ids], next }), { level: 1 }));
    fs.renameSync(SAVE + '~', SAVE);
  };
let broke = null,
  gone = false;
let quiet = 0,
  /* 성질을 모두 다시 살피는 때 · 마지막으로 본 견줌 */ swept = 0,
  saw = null;
let next = old?.next ?? t0;
const began = Date.now();
let kept = began;
while (now() < end) {
  quiet = shot() ? 0 : quiet + 1;
  if (gone) break;
  /* 성질은 물건이 달라졌을 때와 다섯 분마다 */ const whole = now() >= swept;
  if (whole) swept = now() + 300;
  REC.survey(whole);
  const mind = M.save(),
    seen = compared.get(mind);
  if (seen && (whole || seen !== saw)) REC.match(mind, seen.C);
  saw = seen;
  /* 숨지고 십 분까지만 본다. 그 뒤로는 고르는 이가 없다 */ if (body.at(-1)?.[4] === 2 && now() - body.find((b) => b[4] === 2)[0] >= 600) break;
  if (now() >= next) {
    const s = w.bench.sense.near(me);
    feel.push([now(), ...['hunger', 'thirst', 'sleepy', 'tired', 'cold', 'full', 'sore', 'dirt'].map((g) => r(s.self.g[g], 0)), r(s.light ?? 0, 2), r(s.self.sick, 0), r(s.self.pain ?? 0, 0)]);
    next += H > 2 ? 300 : 30;
    if ((next - t0) % 3600 < 300) put();
    process.stderr.write(`${((now() - t0) / 3600).toFixed(1)}시간 · 고른 것 ${picks.length} · ${Math.round((Date.now() - began) / 1000)}초\n`);
  }
  if (Date.now() - kept > 20000) {
    keep();
    kept = Date.now();
  }
  /* 세계가 스스로 안 된다고 멈추면(고장) 거기까지를 남기고 왜 멈췄는지 적는다 */ try {
    w.run(Math.min(end - now(), quiet > 3 ? 10 : 2));
  } catch (e) {
    broke = { t: now(), why: String(e.message).slice(0, 300) };
    break;
  }
}
if (!broke && !gone) shot();
put();
if (!broke) keep();
if (split.length) console.log(`느낌마다 가른 값이 엔진의 값과 다른 것이 ${split.length}개다(${split.slice(0, 5).map(([a, b, t]) => `${r(a)} 와 ${r(b)}, ${r(t, 3)}분`).join(' · ')}). 크게 다르면 peek.js 의 bears 를 price.js 의 cost 에 맞춘다`);
if (gone) console.log(`${((now() - t0) / 3600).toFixed(2)}시간에 숨진 몸이 다 타거나 흙이 되어 없어졌다`);
const dead = body.find((b) => b[4] === 2);
if (dead) console.log(`${((dead[0] - t0) / 3600).toFixed(2)}시간에 숨졌다`);
console.log(broke ? `세계가 ${((broke.t - t0) / 3600).toFixed(2)}시간에 멈췄다: ${broke.why}` : '끝까지 돌았다: ' + FILE);
