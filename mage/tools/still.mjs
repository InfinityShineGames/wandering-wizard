// 안 바뀐 것을 얼마나 다시 세나. 겉모습(marks look) · 버티는 계산의 견줌(strain gauge) · 열(heat solve 의 조각마다)을 한 땅에서 살리며 잰다. 재기만 한다
//   node tools/still.mjs [땅] [분] [폴더의 mage]      예: node tools/still.mjs sky 60 · 「240+60」이면 240분을 그냥 살고 그 뒤 60분을 잰다
// 엔진 파일은 안 고친다. 불러오는 때에 세 파일의 글에 재는 줄을 끼운다. 끼울 데가 달라졌으면 멈춘다. 세계는 똑같이 돈다(끝에 지문이 나온다)
// 두 번 산다. 한 번은 부를 때마다 든 초만 재고, 또 한 번은 읽은 것과 답을 앞과 견준다. 같은 세계라 몇째 부름인지로 둘을 잇는다
// 나오는 것: 부른 수 · 답이 앞과 글자까지 같은 몫 · 읽은 것이 하나도 안 바뀐 몫과 거기 든 초 · 읽은 것 가운데 무엇이 바뀌었나
//   「목록」은 things.moved 만 보고 건너뛰는 길이다: 그것이 읽은 것들과 보는 이가 앞에 센 뒤로 목록에 없으면 건너뛴다. 틀릴 답의 수와, 그때 정말 바뀐 것이 무엇이었나(겉모습은 답의 어느 칸이 달랐나)
import { registerHooks } from 'node:module';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ME = fileURLToPath(import.meta.url),
  [land = 'brook', min = '60', root = path.resolve(path.dirname(ME), '..'), pass, room] = process.argv.slice(2);
if (!pass) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'still-')),
    r = ['초', '견줌'].map((p) => spawnSync(process.execPath, ['--max-old-space-size=6000', ME, land, min, path.resolve(root), p, dir], { stdio: ['ignore', 'inherit', 'inherit'] }).status);
  fs.rmSync(dir, { recursive: true, force: true });
  process.exit(r.some((x) => x) ? 1 : 0);
}
const J = JSON.stringify,
  TIMES = pass === '초';
let own = null;
const KINDS = ['겉모습', '견줌', '열'],
  sec = { 겉모습: [], 견줌: [], 열: [] },
  S = Object.fromEntries(KINDS.map((n) => [n, { n: 0, again: 0, same: 0, kept: 0, keptT: 0, odd: 0, why: {}, skip: 0, skipT: 0, wrong: 0, bad: {}, last: new Map() }])),
  took = TIMES ? null : JSON.parse(fs.readFileSync(path.join(room, 't.json'), 'utf8'));
// 자리가 바뀐 것의 목록을 따라 읽으며, 그것마다 마지막으로 적힌 차례를 쥔다
const at = new Map();
let to = 0,
  lost = 0;
const follow = () => {
  const m = own.things.read.moved(to);
  if (!m) return void ((lost = own.things.read.last()), (to = lost));
  m.ks.forEach((k, i) => at.set(k, to + i));
  to = m.to;
};
const more = (o, k) => (o[k] = (o[k] ?? 0) + 1);
// 까닭의 이름. 바깥의 것이 바뀌었으면 그것만 적는다: 제 온도와 닿은 넓이는 그것을 따라 바뀐다
const blame = (names) => ((L) => (L.length ? L : names).sort().join(' + ') || '안 적힌 것')(names.filter((n) => !['제 온도와 상태', '넓이', '닿음'].includes(n)));
// 견준 끝에 무리를 다시 세었나. 그 무리를 다음에 견줄 때 안다
const G = { n: 0, again: 0, missed: 0, bad: {}, last: new Map() };
// 한 번 센 것을 앞과 견준다. key 무엇을 센 것인가, now 읽은 것 { 갈래: 글 }, ids 읽은 물건들, out 답(글), still 답이 「그대로 두라」인가(열)
const weigh = (sort, key, now, ids, out, still, why) => {
  const s = S[sort],
    dt = took[sort][s.n++] ?? 0,
    a = s.last.get(key);
  follow();
  s.last.set(key, { now, out, i: to });
  if (!a) return null;
  s.again++;
  const same = still ?? a.out === out,
    names = [...new Set([...Object.keys(now), ...Object.keys(a.now)])].filter((n) => now[n] !== a.now[n]);
  if (same) s.same++;
  if (!names.length) (s.kept++, (s.keptT += dt), a.out !== out && s.odd++);
  for (const n of names) more(s.why, n);
  const skips = a.i >= lost && ids.every((k) => !((at.get(k) ?? -1) >= a.i));
  if (skips) {
    s.skip++;
    s.skipT += dt;
    if (!same) (s.wrong++, more(s.bad, why?.(a.out) ?? blame(names)));
  }
  return { skips, names };
};
const timed = (sort, f) => {
  const c = process.hrtime.bigint(),
    r = f();
  sec[sort].push(Number(process.hrtime.bigint() - c) / 1e9);
  return r;
};
// 읽는 함수마다 어느 갈래인가
const SORT = { 'things.at': '자리', 'things.in': '담긴 것', 'things.open': '담긴 것', 'sky.air': '하늘', 'sky.dew': '하늘', 'from.rain.drips': '하늘', 'fire.of': '불', 'from.burn.shows': '불', 'from.see.lit': '빛', 'from.see.into': '눈길', 'from.see.broad': '모양', 'from.scents.to': '냄새', 'from.built': '이음과 흠' };
/* 겉모습의 칸 */ const FIELD = { n: '양', wet: '젖음', burnt: '탐', thin: '마름', hue: '빛깔', steam: '김', smell: '냄새', lit: '불꽃', drips: '물방울', in: '속', deep: '속이 안 보임', r: '거칠게 봄' };
let log = null;
const spy = (o, name) =>
  typeof o === 'function'
    ? Object.assign((...a) => {
        const r = o(...a);
        if (log) {
          if (typeof a[0] === 'number' && name.startsWith('things.')) log.ids.add(a[0]);
          log.L.push([SORT[name] ?? (name.startsWith('things.') ? '물건의 상태' : name), name.includes('form') ? `${r.wide} ${r.bulk} ${r.reach}` : J(r)]);
        }
        return r;
      }, Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'function' ? spy(v, `${name}.${k}`) : v])))
    : o && typeof o === 'object' && !Array.isArray(o)
      ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, spy(v, `${name}.${k}`)]))
      : o;
const group = (L) => {
  const o = {};
  for (const [n, v] of L) o[n] = (o[n] ?? '') + '\n' + v;
  return o;
};
const T = () => own.things.read;
// 이것과 이것에 딸린 것들의 상태
const inside = (k, L = []) => {
  const o = T().of(k);
  if (o) (L.push([k, o.n, J([o.s, o.of, o.shape, o.marks])]), T().kept(k).forEach((c) => inside(c.k, L)));
  return L;
};
globalThis.STILL = {
  reads: (read) => (TIMES ? read : { things: spy(read.things, 'things'), fire: spy(read.fire, 'fire'), sky: spy(read.sky, 'sky'), from: spy(read.from, 'from') }),
  look: (f, o, v) => {
    if (!own) return f(o, v);
    if (TIMES) return timed('겉모습', () => f(o, v));
    log = { ids: new Set([o.k, v.k]), L: [] };
    const r = f(o, v),
      { ids, L } = log;
    log = null;
    weigh('겉모습', `${v.k} ${o.k}`, { ...group(L), '보는 이의 눈': J([v.e, v.bow]), '보는 이의 배': J(v.L), '물건의 상태': J([o.n, o.s, o.of, o.shape, o.at]) + (group(L)['물건의 상태'] ?? '') }, [...ids], J(r), undefined, (was) => ((o) => [...new Set([...Object.keys(o), ...Object.keys(r)])].filter((n) => J(o[n]) !== J(r[n])).map((n) => FIELD[n] ?? n).sort().join(' + ') || '칸의 차례')(JSON.parse(was)));
    return r;
  },
  gauge: (f, g) => {
    if (!own) return f(g);
    if (TIMES) return timed('견줌', () => f(g));
    const r = f(g),
      soil = own.ground.read,
      t = own.time.read.now(),
      I = g.ks.map((k) => inside(k)),
      P = [...g.T].map(([k, L]) => [k, T().at(k, t).p, L.filter((x) => !x.k).map((x) => x.P[0])]);
    const was = G.last.get(g);
    /* 처음 본 무리는 늘 세므로 뺀다 */ if (was?.x) (G.n++, g.at === was.r && (G.again++, was.x.skips && (G.missed++, more(G.bad, blame(was.x.names)))));
    const x = weigh('견줌', g.ks.join(), { '물건의 상태': J(I), '자리와 닿은 데': J([P, g.ks.map((k) => T().at(k, t).q), [...g.T].map(([, L]) => L.map((x) => [x.k, x.n, x.P, x.d]))]), '땅의 물기': J(P.map(([, p, L]) => [p, ...L].map((q) => ((c) => (c < 0 ? 0 : [soil.damp(c), soil.runny(c), soil.dug(c), soil.pool(c)]))(soil.cellOf(q[0], q[2]))))), '흐르는 물': J(P.map(([, p]) => [soil.run(p[0], p[2]), soil.level(p[0], p[2])])), 이음: J(g.ks.map((k) => own.joins.read.of(k))) }, I.flat().map((x) => x[0]), J(r));
    G.last.set(g, { r, x });
    return r;
  },
  solve: (f) => (own && TIMES ? timed('열', f) : f()),
  heat: ({ only, N, L, O }) => {
    if (!own) return;
    if (TIMES) return;
    const by = new Map(),
      of = new Map(),
      ops = new Map(),
      add = (m, k, v) => (m.has(k) ? m.get(k).push(v) : m.set(k, [v]));
    N.forEach((n, i) => add(by, n.o.k, i));
    for (const l of L) (add(of, l.i, [l.j, l]), add(of, l.j, [l.i, l]));
    for (const q of O) add(ops, q[1]?.k ?? q[1], [q[0], q[2] && Object.fromEntries(Object.entries(q[2]))]);
    /* 한 풀이의 초를 조각의 수로 고르게 나눈다 */ const dt = (took.열[STILL.round] ?? 0) / only.length;
    STILL.round++;
    for (const k of only) {
      const at = by.get(k) ?? [],
        near = at.flatMap((i) => (of.get(i) ?? []).filter(([j]) => N[j].o.k !== k)),
        I = inside(k),
        A = I.flatMap(([i]) => ops.get(i) ?? []),
        s = S.열;
      took.each ??= [];
      took.each[s.n] = dt;
      weigh('열', k, { '제 온도와 상태': J(I), 하늘과공기: J(at.map((i) => [N[i].air, N[i].hc, N[i].sky, N[i].self])), 땅: J(at.map((i) => N[i].E)), 불: J(at.map((i) => [N[i].W, N[i].heat?.q, N[i].lit])), '닿은 것의 온도': J(near.map(([j]) => N[j].T)), 닿음: J(near.map(([, l]) => [l.G, l.K, l.S])), 넓이: J(at.map((i) => [N[i].A, N[i].C, N[i].Ri])) }, I.map((x) => x[0]), J(A), A.every(([n, o]) => n === 'things.turn' && Object.values(o).every((v) => typeof v === 'number' && Math.abs(v) <= 1e-3)));
    }
  },
  round: 0,
};
if (took) ((took.solve = took.열), (took.열 = new Proxy([], { get: (_, i) => took.each?.[i] ?? took.solve[i] })));
const PUT = {
  '2-law/sense/marks.js': [
    ['export const make = ({ things, fire, sky, from }, truth, known) => {', 'export const make = (read, truth, known) => {\n  const { things, fire, sky, from } = STILL.reads(read);'],
    ['  const look = (o, v) => {', '  const look = (o, v) => STILL.look(look0, o, v);\n  const look0 = (o, v) => {'],
  ],
  '2-law/strain.js': [['  const gauge = (g) => {', '  const gauge = (g) => STILL.gauge(gauge0, g);\n  const gauge0 = (g) => {']],
  '2-law/heat.js': [
    ['  const solve = (only, still, T, t) => {\n    if (!only.length) return;', '  const solve = (...a) => a[0].length && STILL.solve(() => solve0(...a));\n  const solve0 = (only, still, T, t) => {'],
    ['    if (O.length) submit(O, 0);\n  };\n  // 산 몸이 입은', '    STILL.heat({ only, N, L, O });\n    if (O.length) submit(O, 0);\n  };\n  // 산 몸이 입은'],
  ],
};
const done = new Set();
registerHooks({
  load: (url, ctx, next) => {
    const r = next(url, ctx),
      f = Object.keys(PUT).find((x) => url.endsWith('/engine/' + x));
    if (!f) return r;
    let s = String(r.source);
    for (const [a, b] of PUT[f]) {
      if (s.split(a).length !== 2) throw new Error(`${f}: 재는 줄을 끼울 데가 달라졌다: ${a.slice(0, 60)}`);
      s = s.replace(a, () => b);
    }
    done.add(f);
    return { ...r, source: s };
  },
});
const { pick } = await import(`file://${root}/tools/village.mjs`),
  { build } = await import(`file://${root}/engine/3-run/build.js`),
  W = build((await pick(land)).land);
if (done.size !== Object.keys(PUT).length) throw new Error('재는 줄을 못 끼웠다');
const [pre, now] = min.includes('+') ? min.split('+').map(Number) : [0, +min];
if (pre) W.run(60 * pre);
own = W.bench.own;
to = own.things.read.last();
const c = process.cpuUsage().user;
W.run(60 * now);
const cpu = (process.cpuUsage().user - c) / 1e6,
  mark = createHash('md5').update(J(W.save())).digest('hex').slice(0, 10),
  sum = (L) => L.reduce((a, b) => a + b, 0);
if (TIMES) {
  fs.writeFileSync(path.join(room, 't.json'), J(sec));
  fs.writeFileSync(path.join(room, 'all.json'), J({ cpu, mark }));
} else {
  const a = JSON.parse(fs.readFileSync(path.join(room, 'all.json'), 'utf8')),
    pc = (x, n) => `${((100 * x) / Math.max(1, n)).toFixed(1)}%`,
    top = (o, n, m) => Object.entries(o).sort((x, y) => y[1] - x[1]).slice(0, m).map(([k, v]) => `${k} ${v}(${pc(v, n)})`).join(', ');
  console.log(`${land} ${min}분 CPU ${a.cpu.toFixed(1)}초, 세계 ${a.mark}${a.mark === mark ? '' : ` ≠ ${mark}`}`);
  for (const n of KINDS) {
    const s = S[n],
      all = sum(n === '열' ? took.solve : took[n]);
    console.log(`  ${n}: ${s.n}번, ${all.toFixed(2)}초(${pc(all, a.cpu)}). 앞에 센 적이 있는 것 ${s.again}, ${n === '열' ? '온도가 1000분의 1도도 안 바뀐 몫' : '답이 똑같은 몫'} ${pc(s.same, s.again)}, 읽은 것이 하나도 안 바뀐 몫 ${pc(s.kept, s.again)}(${s.keptT.toFixed(2)}초, 그런데 답이 다른 것 ${s.odd})`);
    console.log(`     바뀐 것: ${top(s.why, s.again, 7)}`);
    console.log(`     목록만 보면 건너뛸 것 ${s.skip}(${pc(s.skip, s.again)}, ${s.skipT.toFixed(2)}초), 틀릴 답 ${s.wrong}(${pc(s.wrong, s.skip)}): ${top(s.bad, s.wrong, 5)}`);
    if (n === '견줌') console.log(`     견준 끝에 무리를 다시 센 것 ${G.again}(${pc(G.again, G.n)}). 목록만 보았으면 놓칠 것 ${G.missed}: ${top(G.bad, G.missed, 5)}`);
  }
}
