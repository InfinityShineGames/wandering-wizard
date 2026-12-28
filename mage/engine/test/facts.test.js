// 하루 보기에서 물건을 누르면 엔진과 자료에 있는 것이 하나도 빠지지 않고 나오나. 칸의 목록은 적어 두지 않고 자료와 엔진에서 스스로 꺼낸다
import test from 'node:test';
import assert from 'node:assert/strict';
import { yard } from '../../scenes/tmp/kit.mjs';
import { load, LAND_NAMES } from '../0-land/load.js';
import { READS, LANDS, SKIES, names, unsorted, recorder } from '../../tools/facts.mjs';
import { rowsOf, WORDS, fold, write } from '../../tools/whyfacts.js';
/* 여러 갈래의 물건이 있는 마당: 날것, 그릇, 타는 나무, 천, 물, 돌, 열매, 끈 */ const SETS = ['디딤나무', '산열매', '그릇', '끈', '돌'],
  place = (more = {}) =>
    yard({ n: 2, H: 0, h: 6, food: ['마'], x: 5, pick: SETS, who: { clad: [{ kind: '옷' }] }, more: SETS.map((kind, i) => ({ kind, at: { p: [-1 + i * 0.6, 0, -1.5] } })), init: (w) => w.own.fire.do.light({ k: w.T.all().find((o) => o.kind === '디딤나무').k, t: w.own.time.read.now() }), ...more });
// 십 분을 살리며 적은 것. 하루 뽑기(tools/why.mjs)와 같은 이가 적는다
const lived = (w) => {
  const ids = new Map(),
    id = (k) => ids.get(k) ?? ids.set(k, ids.size).get(k),
    me = w.k(1),
    now = w.own.time.read.now,
    seen = new Map(),
    R = recorder(w, { id, me, mind: () => w.mind(1), kinds: () => [...seen.values()] });
  for (let i = 0; i < 20; i++) {
    R.survey(i % 10 === 0);
    w.run(30);
  }
  R.survey(true);
  for (const o of w.T.all()) if (o.k !== me) seen.set(id(o.k), o.kind);
  return { D: { ...R.data(), things: Object.fromEntries([...seen].map(([i, kind]) => [i, { kind }])) }, id, me, t: now(), fails: R.fails };
};
/* 여러 겹의 값의 끝 [이름, 값] */ const ends = (o, p, L = []) => {
  if (o === undefined || o === null) return L;
  if (typeof o !== 'object' || (Array.isArray(o) && o.length && o.length < 5 && o.every((v) => typeof v === 'number'))) L.push([p, o]);
  else for (const k of Object.keys(o)) ends(o[k], Array.isArray(o) ? `${p}[${k}]` : `${p}/${k}`, L);
  return L;
};
const near = (a, b) => (typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) <= 0.02 * Math.max(Math.abs(a), 1e-6) + 1e-9 : true);
const w = place(),
  Q = lived(w);
test('엔진이 읽게 내놓은 것마다 어떻게 묻는지나 왜 안 묻는지가 적혀 있다', () => {
  assert.deepEqual(unsorted(w), []);
  const has = new Set(names(w));
  assert.deepEqual(Object.keys({ ...READS, ...LANDS, ...SKIES }).filter((n) => !has.has(n)), [], '엔진에서 없어진 이름이 표에 남았다');
  assert.deepEqual(Q.fails, {}, '묻다가 던진 것');
});
test('물건마다 자료의 칸, 상태의 칸, 셈한 값이 하나도 빠지지 않는다', () => {
  const { known, truth } = w.land,
    miss = [];
  for (const o of w.T.all()) {
    const L = rowsOf(Q.D, o.k === Q.me ? 'me' : Q.id(o.k), Q.t),
      M = new Map(L.map((r) => [(r.on ? r.on + ' ' : '') + r.n, r])),
      want = (n, v, on) => {
        const r = M.get((on ? on + ' ' : '') + n);
        if (!r || !near(r.v, v)) miss.push(`${o.kind} ${on ?? ''} ${n} = ${JSON.stringify(v)} / ${JSON.stringify(r?.v)}`);
      };
    const { parts, ...K } = known.kinds[o.kind];
    for (const [n, v] of ends(K, 'known')) want(n, v);
    for (const [n, v] of ends(truth.kinds[o.kind] ?? {}, 'truth')) want(n, v);
    for (const m of new Set([K.mat, ...(parts ?? []).map((p) => p.mat)].filter(Boolean))) for (const [n, v] of ends(truth.mats[m], 'mat')) want(n, v, m);
    for (const s of Object.keys(w.T.made(o) ?? {})) for (const [n, v] of ends(truth.stuff[s], 'stuff')) want(n, v, s);
    for (const [n, v] of ends(o.s, 'things.of/s')) want(n, v);
    want('things.of/n', o.n);
    /* 조각마다의 모양 */ for (const [n, v] of ends(o.shape ?? (K.flows ? [] : parts), o.shape ? 'things.of/shape' : 'things.form/parts')) want(n, v);
    const b = w.own.bodies.read.of(o.k),
      f = w.own.fire.read.of(o.k);
    if (b) for (const [n, v] of ends((({ k, did, felt, hands, feet, mouth, told, sun, gasp, arm, burn, ...x }) => x)(b), 'bodies.of')) want(n, v);
    if (f) for (const [n, v] of ends((({ k, ...x }) => x)(f), 'fire.of')) want(n, v);
    if (b) for (const [n, v] of ends(w.mind(1).nature, 'mind/nature')) want(n, v);
  }
  assert.deepEqual(miss, []);
});
test('땅과 하늘도 빠지지 않는다', () => {
  const land = Object.keys(Q.D.facts).filter((k) => k.startsWith('land '));
  assert.ok(land.length >= 2, '땅과 개울이 갈려야 한다');
  for (const id of land) {
    const L = new Set(rowsOf(Q.D, id, Q.t).map((r) => r.n.split(/[/[]/)[0]));
    for (const n of ['ground.y', 'ground.damp', 'ground.soil', 'from.soil', 'from.bed', 'soil', 'ground', 'mat']) assert.ok(L.has(n), `${id}에 ${n}`);
  }
  const wet = land.find((id) => rowsOf(Q.D, id, Q.t).some((r) => r.k === 'ground.pool/kind'));
  assert.ok(rowsOf(Q.D, wet, Q.t).some((r) => r.n === 'mat/boils' && r.on === '물'), '개울을 누르면 물의 성질도 나온다');
  for (const n of Object.keys(SKIES)) if (n !== 'sky.plan') assert.ok(rowsOf(Q.D, 'sky', Q.t).some((r) => r.k === n), n);
});
test('없던 칸을 자료에 넣으면 고치지 않아도 나온다', () => {
  const v = lived(
      place({
        mats: (m) => (m.나무.새칸 = 7),
        kinds: (k) => (k.마.새칸 = { 속: 3 }),
      }),
    ),
    of = (kind) => rowsOf(v.D, Object.keys(v.D.things).find((i) => v.D.things[i].kind === kind), v.t);
  const a = of('양동이').find((r) => r.n === 'mat/새칸' && r.on === '나무'),
    b = of('마').find((r) => r.n === 'known/새칸/속');
  assert.equal(a?.v, 7);
  assert.equal(b?.v, 3);
  assert.ok(a.raw && a.name === 'mat/새칸', '말로 옮긴 적 없는 칸은 원래 이름 그대로');
});
test('네 땅의 자료에 있는 칸 가운데 아직 말로 옮기지 않은 것을 알린다', (t) => {
  const L = new Set();
  for (const land of LAND_NAMES) {
    const { known, truth } = load(land),
      add = (o, p) => ends(o, p).forEach(([n]) => WORDS[fold(n)[0]] || L.add(fold(n)[0]));
    for (const m of Object.values(truth.mats)) add(m, 'mat');
    for (const { parts, ...k } of Object.values(known.kinds)) add(k, 'known');
    for (const k of Object.values(truth.kinds)) add(k, 'truth');
    for (const s of Object.values(truth.stuff)) add(s, 'stuff');
  }
  /* 떨어뜨리지는 않는다. 원래 이름으로 이미 나온다 */ t.diagnostic(`말로 안 옮긴 칸 ${L.size}: ${[...L].join(' · ')}`);
});
test('값은 단위를 붙여 뜻있는 자리까지만 적는다', () => {
  assert.equal(write('kg', 0.4999), '500g');
  assert.equal(write('Pa', 3e7), '30MPa');
  assert.equal(write('m', 0.076), '7.6cm');
  assert.equal(write('r', 0.696), '70%');
  assert.equal(write('L', 11.898), '11.9L');
});
