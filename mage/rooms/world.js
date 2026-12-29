// 뒤에서 세계를 돌리는 쪽(Web Worker). 화면이 시키는 만큼 엔진을 1초씩 돌리고, 엔진이 적은 자리와 상태를 그대로 넘긴다. 꾸며 넣는 것은 없다
import { LIST } from './list.js';
import { known } from './know.js';
const say = (o) => self.postMessage(o),
  r = (v, n = 1000) => Math.round(v * n) / n,
  FELT = { hunger: '배고픔', thirst: '목마름', tired: '지침', sleepy: '졸림', full: '볼일', dirt: '더러움', sore: '배김', cold: '추위', heat: '더위', breath: '숨참', sick: '앓음', hurt: '아픔' },
  WHY = { ...FELT, rest: '쉬려고', for: '물건을 챙기려고', 쉼: '할 것이 없어', 대본: '시킨 대로', 숨: '숨이 막혀', wet: '젖어서', odd: '처음 보는 것이라' },
  POSE = { stand: '일어선다', sit: '앉는다', lie: '눕는다' };
let room, X, shapes, s;
const like = (a) => a?.what?.like ?? (a?.what?.hand !== undefined ? '쥔 것' : ''),
  doing = (b) => {
    if (!b.alive) return '숨졌다';
    if (b.asleep) return '잔다';
    const a = b.hands?.act;
    if (!a) return b.feet ? '걷는다' : '가만히 있다';
    if (a.do === 'go') return '걷는다';
    if (a.do === 'rest') return '쉰다';
    if (a.do === 'pose') return POSE[a.pose] ?? '자세를 바꾼다';
    if (a.do === 'gulp') return `${like(a) || ''} 먹는다`.trim();
    if (a.do === 'join') return { grip: `${like(a)} 쥔다`, lay: `${like(a)} 놓는다`, wind: '감는다', stick: '붙인다' }[a.how] ?? '잇는다';
    if (a.do === 'part') return a.how === 'drop' ? '놓는다' : '뗀다';
    if (a.do === 'force') return '힘을 준다';
    return '움직인다';
  };
const frame = () => {
  const { w } = X,
    T = w.own.things.read,
    t = w.own.time.read.now(),
    fires = new Map(w.own.fire.read.all().map((f) => [f.k, f])),
    news = {},
    things = [],
    people = [];
  for (const o of T.all()) {
    if (o.at.gut !== undefined || o.at.worn !== undefined) continue;
    const b = w.own.bodies.read.of(o.k),
      go = T.ways().includes(o.k),
      put = [0, ...(go ? [0.25, 0.5, 0.75] : [])].map((d) => ((a) => [a.p.map((v) => r(v)), a.q.map((v) => r(v, 1e4))])(T.at(o.k, t + d)));
    if (b) {
      const m = w.bench.minds.get?.(o.k)?.save?.();
      people.push({ k: o.k, key: b.key, put, pose: T.pose(o.k), tall: b.tall, kg: r(T.kg(o.k), 10), asleep: !!b.asleep, alive: !!b.alive, act: doing(b), why: m?.doing && m.doing.what !== '대본' ? (WHY[m.doing.what] ?? null) : null, g: Object.fromEntries(Object.entries(b.g).map(([a, v]) => [FELT[a] ?? a, Math.round(v)])), hurt: Object.fromEntries(Object.entries(b.wounds).map(([a, v]) => [a, r(v, 10)])), pain: Math.round(100 * Math.max(0, ...Object.values(b.sear ?? {}).map((x) => x.p ?? 0))), held: T.held(o.k).map((x) => x.k ?? x) });
      continue;
    }
    const F = T.form(o.k);
    if (F.flows && o.at.in === undefined) {
      /* 땅에 쏟은 것 */ things.push({ k: o.k, put, pool: r(Math.sqrt(F.bulk / 1000) * 2, 100), heat: Math.round(o.s.heat ?? 20), n: r(o.n, 100) });
      if (!shapes.has(o.kind)) shapes.set(o.kind, 1), (news[o.kind] = { flows: 1, kind: o.kind });
      things.at(-1).f = o.kind;
      continue;
    }
    if (F.flows) {
      /* 그릇에 든 것은 그 그릇의 속에 찬 만큼 */ const c = T.of(o.at.in),
        Q = T.form(o.at.in),
        a = Math.max(0.02, (Q.hi[0] - Q.lo[0]) * 0.82),
        d = Math.max(0.02, (Q.hi[2] - Q.lo[2]) * 0.82);
      things.push({ k: o.k, put: put.length > 1 || !c ? put : [((q) => [q.p.map((v) => r(v)), q.q.map((v) => r(v, 1e4))])(T.at(o.at.in, t))], fill: [r(a), r(Math.min(Q.hi[1] * 0.95, F.bulk / 1000 / (a * d))), r(d)], f: o.kind, heat: Math.round(o.s.heat ?? 20) });
      if (!shapes.has(o.kind)) shapes.set(o.kind, 1), (news[o.kind] = { flows: 1, kind: o.kind });
      continue;
    }
    const key = o.kind + JSON.stringify(F.parts);
    if (!shapes.has(key)) {
      shapes.set(key, shapes.size + 1);
      news[shapes.get(key)] = { kind: o.kind, mat: T.formOf(o.kind).mat ?? null, parts: F.parts, boxes: F.boxes.map((x) => ({ c: x.c, h: x.h, u: x.u, v: x.v, w: x.w })) };
    }
    const f = fires.get(o.k);
    things.push({ k: o.k, f: shapes.get(key), put, heat: Math.round(o.s.heat ?? 20), ...(o.n > 1 ? { n: r(o.n, 10) } : {}), ...(o.s.wet ? { wet: r(o.s.wet, 100) } : {}), ...(o.s.burnt ? { burnt: r(o.s.burnt, 100) } : {}), ...(o.s.brown ? { brown: 1 } : {}), ...(f ? { fire: Math.round(f.W ?? 0) } : {}) });
  }
  const G = w.own.ground.read;
  return { s, t, news, things, people, water: Float32Array.from({ length: G.N * G.N }, (_, c) => G.depth(c)), joins: w.own.joins.read.all().map((j) => [j.a, j.pa, j.b, j.pb]), tell: X.tell() };
};
const open = (id, o) => {
  room = LIST.find((x) => x.id === id);
  shapes = new Map();
  s = 0;
  X = room.make(o);
  const G = X.w.own.ground.read;
  say({ do: 'open', id, N: G.N, C: G.C, low: Float32Array.from({ length: G.N * G.N }, (_, c) => G.low(c)), frame: frame() });
};
self.onmessage = ({ data: q }) => {
  try {
    if (q.do === 'list') say({ do: 'list', at: ENGINE_AT, list: LIST.map(({ make, ...x }) => x) });
    else if (q.do === 'open') open(q.id, q.o);
    else if (q.do === 'run') {
      const L = [],
        t0 = performance.now();
      /* 한 번에 0.2초 넘게 붙들지 않는다. 빠르게 돌릴 때는 몇 초를 건너뛰며 보낸다 */ for (let i = 0; i < q.n && performance.now() - t0 < 200; i++) {
        s++;
        X.each?.(s);
        X.w.run(1);
        if (s % q.skip === 0) L.push(frame());
      }
      say({ do: 'frames', run: q.run, L, s });
    } else if (q.do === 'ask') {
      const T = X.w.own.things.read,
        o = T.of(q.k);
      if (!o) return say({ do: 'told', k: q.k, gone: 1 });
      const b = X.w.own.bodies.read.of(q.k);
      if (b) return say({ do: 'told', k: q.k, knows: b.alive && !b.asleep ? known(X.w, b.key) : [], of: [] });
      const of = Object.entries(T.mix(q.k)?.of ?? o.of ?? {}).sort((a, b) => b[1] - a[1]).slice(0, 5);
      say({ do: 'told', k: q.k, kind: o.kind, kg: r(T.kg(q.k), 100), heat: Math.round(o.s.heat ?? 20), of: of.map(([n, v]) => [n, r(v, 100)]) });
    }
  } catch (e) {
    say({ do: 'broke', say: String(e.message ?? e).slice(0, 300) });
  }
};
