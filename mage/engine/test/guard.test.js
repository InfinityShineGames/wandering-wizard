// 지키는 장치(DESIGN 11절). 시험마다 그것을 속이는 엔진을 하나씩 지어 떨어지는지 함께 본다
import './line.js';
import test from 'node:test';
import ok from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { load } from '../0-land/load.js';
import { build } from '../3-run/build.js';
import { make as mindOf } from '../2-mind/mind.js';
import { make as firstOf } from '../3-run/first.js';
import { chance } from '../0-kernel/rand.js';
import { balance } from '../0-kernel/strain.js';
const ROOT = new URL('../', import.meta.url),
  DIRS = ['0-kernel', '0-land', '1-world/1-own', '1-world/2-from', '1-world/3-submit', '2-law', '2-law/sense', '2-mind', '2-mind/parts', '3-run'],
  FILES = DIRS.flatMap((d) => readdirSync(new URL(d + '/', ROOT)).filter((f) => f.endsWith('.js')).map((f) => ({ d, f, s: readFileSync(new URL(`${d}/${f}`, ROOT), 'utf8') }))),
  /* 갈래의 폴더는 그 층의 것이다 */ top = (d) => (d.startsWith('1-world/') ? d : d.split('/')[0]),
  rank = (d) => +d[0] * 10 + (d.startsWith('1-world/') ? +d[8] : 0);
const bare = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
test('S1 층: 아래 숫자만 부른다. 마음은 세계도 법칙도 참 수치도 못 부른다', () => {
  const bad = [];
  for (const { d, f, s } of FILES)
    for (const [, to] of s.matchAll(/from '(\.[^']+)'/g)) {
      const at = new URL(to, new URL(`${d}/${f}`, 'file:///')).pathname.slice(1),
        D = DIRS.find((x) => at.startsWith(x + '/'));
      if (!D || (top(D) !== top(d) && rank(D) >= rank(d))) bad.push(`${d}/${f} → ${at}`);
      if (top(d) === '2-mind' && (at.includes('truth') || at.includes('load.js') || rank(D) >= 10 && top(D) !== '2-mind')) bad.push(`마음이 ${at}`);
    }
  ok.deepEqual(bad, []);
});
test('S2 · S16 파일 맨 위에 변하는 값, class, this, 기기마다 다른 계산이 없다', () => {
  const bad = [];
  for (const { d, f, s } of FILES) {
    const t = bare(s);
    for (const re of [/^let /m, /^const \w+ = new (Map|Set|Array)\(\)/m, /\bclass\b/, /\bthis\b/, /\.prototype\b/, /globalThis/, /\bDate\b/, /Math\.(random|sin|cos|tan|atan2?|exp|log\d*|pow|hypot|cbrt)\b/, /\*\*/]) if (re.test(t)) bad.push(`${d}/${f} ${re}`);
  }
  ok.deepEqual(bad, []);
});
test('S10 엔진 파일에 물건 · 땅 · 사람의 이름이 없다', () => {
  const N = new Set();
  for (const l of ['sky', 'river', 'hill', 'brook']) {
    const { known, truth } = load(l);
    for (const k in known.kinds) N.add(k);
    for (const k in truth.mats) N.add(k);
    for (const q of known.faces) N.add(q.name);
    N.add(known.name);
  }
  const bad = [];
  for (const { d, f, s } of FILES) if (d !== '0-land') for (const [, w] of bare(s).matchAll(/'([^'\n]+)'/g)) if (N.has(w)) bad.push(`${d}/${f} '${w}'`);
  ok.deepEqual(bad, []);
});
const land = load('brook'),
  day = (w) => JSON.stringify(w.save());
test('S6 · S14 세계가 서면 아무것도 떨어지지 않고, 한나절을 살아도 무게가 까닭만큼만 달라진다', () => {
  for (const l of ['brook', 'hill']) {
    const w = build(load(l), { strict: true }),
      { own, sub } = w.bench,
      kg = own.things.read.total() + own.ground.read.total();
    ok.equal(own.things.read.ways().length, 0);
    w.run(l === 'brook' ? 43200 : 14400);
    const d = own.things.read.total() + own.ground.read.total() - kg;
    ok.ok(Math.abs(d - Object.values(sub.outside()).reduce((a, b) => a + b, 0)) < 1e-6);
    ok.ok(own.things.read.all().every((o) => o.at.p || o.at.way || o.at.in || o.at.gut || o.at.hand || o.at.worn || o.at.back || o.at.hung || o.at.twig));
  }
});
test('S6 네 땅의 처음을 힘으로 재면 풀릴 이음도, 부러질 막대도, 못 견디는 조각도, 허공에 뜬 것도 없다', () => {
  for (const l of ['brook', 'hill', 'river', 'sky']) {
    const { own, from } = build(load(l), { strict: true }).bench,
      T = own.things.read,
      body = (k) => own.bodies.read.of(k),
      done = new Set();
    /* 세우는 초에 받침 없는 것은 떨어지기 시작한다 */ ok.deepEqual(T.ways().map((k) => l + ' ' + T.of(k).kind), []);
    for (const o of T.all()) {
      if (done.has(o.k) || !T.still(o.k) || body(o.k)) continue;
      const g = from.group([o.k]);
      for (const k of g.ks) done.add(k);
      const F = from.frame(g.ks, { T: g.T, push: g.ks.flatMap((k) => from.currents(k, 0).map(([p, f]) => [k, p, f])) }),
        r = balance(F.P, F.L);
      F.L.forEach((x, i) => ok.ok(x.kind === 'lean' || r.r[i] <= 1, l + ' ' + x.kind + ' ' + T.of(F.K[x.a]).kind + ' ' + r.r[i]));
      F.K.forEach((k, i) => {
        if (body(k)) return;
        ok.ok(!r.moves[i], l + ' ' + T.of(k).kind + ' ' + T.at(k, 0).p);
        if (T.form(k).parts.length > 1 || T.form(k).flows) return;
        const b = from.bent(k, from.loads(k, F, r));
        ok.ok(!b || b.r <= 1, l + ' ' + T.of(k).kind + ' ' + b?.r);
      });
    }
  }
});
test('S7 저장하고 이으면 줄곧 산 세계와 똑같다', () => {
  const a = build(land, { strict: true });
  a.run(5400);
  for (let i = 0; i < 4; i++) {
    const b = build(land, { strict: true, saved: JSON.parse(day(a)) });
    a.run(3600 + 137 * i);
    b.run(3600 + 137 * i);
    ok.equal(day(b), day(a));
  }
});
test('S3 마음의 값은 글로 적었다 읽어도 같다', () => {
  const w = build(land, { strict: true });
  w.run(7200);
  for (const [, m] of w.save().minds) ok.deepEqual(JSON.parse(JSON.stringify(m)), m);
});
test('S8 사람 자료의 줄 차례를 뒤섞어도 저마다의 하루가 같다', () => {
  const run = (L) => {
    const w = build(land, { strict: true, people: L });
    w.run(36000);
    return Object.fromEntries(w.save().own.bodies.map((b) => [b.key, JSON.stringify([b.g, w.bench.own.things.read.at(b.k, 0).p])]));
  };
  const P = land.truth.people.map((q, i) => ({ ...q, face: i }));
  ok.deepEqual(run([P[2], P[0], P[1]]), run(P));
});
// 못 본 것은 못 쓴다: 그 사람이 볼 수 없는 데를 흔들어도, 처음 다른 것을 볼 때까지 입력과 몸짓이 글자까지 같다
const twin = (shake, cheat) => {
  const M = mindOf(land.known),
    F = firstOf({ ...land, mind: M }),
    world = (on) => {
      const log = [];
      let w;
      const minds = {
        born: F,
        receive: (m, v) => {
          if (cheat) cheat(w, m, v);
          log.push([m.me, JSON.stringify(v)]);
          return M.receive(m, v);
        },
        judge: (m) => {
          const r = M.judge(m);
          log.push([m.me, JSON.stringify(r)]);
          return r;
        },
      };
      w = build(land, { strict: true, minds });
      if (on) shake(w.bench);
      w.run(7200);
      return log;
    };
  return [world(0), world(1)];
};
const cut = ([a, b], me) => {
  const A = a.filter((x) => x[0] === me).map((x) => x[1]),
    B = b.filter((x) => x[0] === me).map((x) => x[1]);
  let i = 0;
  while (i < A.length && A[i] === B[i]) i++;
  return [i, A, B];
};
test('S5 집 안의 사람은 다른 집 안의 것이 바뀐 것을 가 보기 전에는 모른다. 보이는 데가 바뀌면 바로 안다', () => {
  /* 유발의 집 선반의 것을 없앤다. 라멕과 실라는 제 집에 누워 있다 */ const home = land.known.first[land.truth.people[2].at.bed].at.p,
    near = (p) => Math.abs(p[0] - home[0]) < 3.2 && Math.abs(p[2] - home[2]) < 3.2,
    empty = ({ own }) => {
      for (const o of own.things.read.all()) if (land.truth.common.eaten.includes(o.kind) && own.things.read.still(o.k) && near(own.things.read.at(o.k, 0).p)) own.things.do.lose(o.k, o.n);
    },
    T = twin(empty);
  for (const me of [0, 1]) {
    const [i, A, B] = cut(T, me);
    /* 둘 가운데 하나에는 둘러본 것, 제가 한 일, 움직이는 사람이나 들은 말이 있어야 한다 */ const met = (x) => ((v) => v.floor || ['did', 'movers', 'heard', 'happened', 'felt'].some((k) => v[k]?.length))(JSON.parse(x));
    if (i < A.length) ok.ok(met(A[i]) || met(B[i]), '본 것이나 겪은 것에서 처음 갈려야 한다');
    ok.ok(i > 6, `${me}: ${i}`);
  }
  ok.ok(cut(T, 2)[0] < cut(T, 0)[0], '제 집의 것이 없어진 사람이 먼저 안다');
  /* 속이는 엔진: 세계의 수를 입력에 섞으면 처음부터 갈린다 */ const C = twin(empty, (w, m, v) => (v.leak = w.bench.own.things.read.all().length));
  ok.equal(cut(C, 0)[0], 0);
});
test('S15 물건의 번호를 모두 새로 매겨도 입력과 몸짓이 글자까지 같다', () => {
  const M = mindOf(land.known),
    F = firstOf({ ...land, mind: M });
  const run = (salt) => {
    const log = [];
    const w = build(land, { strict: true, salt, minds: { born: F, receive: (m, v) => (log.push(JSON.stringify([m.me, v])), M.receive(m, v)), judge: (m) => ((r) => (log.push(JSON.stringify([m.me, r])), r))(M.judge(m)) } });
    w.run(21600);
    return log;
  };
  const a = run(0),
    b = run(7).sort(),
    c = a.slice().sort();
  ok.deepEqual(b, c);
});
test('S9 마음을 통째로 비워도 법칙은 돈다', () => {
  const w = build(land, { strict: true, minds: { born: () => ({}), receive: () => ({ look: 0, think: 1 }), judge: () => ({ acts: [], why: '' }) } });
  w.run(7200);
  ok.equal(w.bench.own.bodies.read.all().length, 3);
  void chance;
});
