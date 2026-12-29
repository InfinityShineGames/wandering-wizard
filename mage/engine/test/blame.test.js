// 덕과 탓: 내다본 것과의 차이를, 이번에 한 만큼과 아직 모르는 만큼대로 나눈다. 같은 차이를 두 번 세지 않는다. 누구 탓인지는 틀릴 수 있다
import test from 'node:test';
import ok from 'node:assert/strict';
import fs from 'node:fs';
import { make as common } from '../2-mind/common.js';
import { pains } from '../0-kernel/harm.js';
import { credit } from '../2-mind/credit.js';
import { looked } from '../2-mind/trust.js';
import { day } from './lives.js';
import { home } from './home.js';
import { man } from './kit.js';
import { ground } from './kit4.js';
import { steady } from './skies.js';
import { load } from '../0-land/load.js';
import { yet } from './yet.js';
const o = (h) => ({ h, idle: { thirst: [5, 0], cold: [30, 25] }, doubt: 0.5 });
/* x 는 마신 만큼이나 있은 시간. held 몇 번 겪은 셈인가 */ const by = (key, b, x, held = 30, one = 1) => ({ key, x, b, one, /* 이런 것 한 번에 느낌이 20쯤 달라지던 사람 */ wide: () => 400, ...(held ? { held, like: 1 } : { n: {} }) });
/* 저마다 받은 점수: 새로 믿는 것과 앞의 것의 차이에 한 만큼을 곱한다 */ const got = (cues, g, was, now, h) => Object.fromEntries(credit(cues, { [g]: was }, { [g]: now }, o(h)).know.map(([k, , v]) => [k, (v - (cues.find((c) => c.key === k).b[g] ?? 0)) * cues.find((c) => c.key === k).x]));
/* H 시간을 살리며 돌아볼 때마다 무엇이 몇 점을 받았나 적는다. of(느낌) { off 내다본 것과 어긋난 만큼, all 나눠 받은 것 모두, at(고르기) 그 가운데 이것들이 받은 것 } */ const watch = (w, H) => {
  const R = [],
    M = w.bench.minds.get(w.k(1));
  let last = null;
  for (let t = 0; t < H * 3600; t += 4) {
    w.run(4);
    const q = looked.get(M.save());
    /* 돌아보는 것은 느낌마다 따로라, 한 번에 여럿일 수 있다 */ for (let r = q; r && r !== last; r = r.also)
      R.push((g) => (r.now[g] === undefined ? { off: 0, got: [] } : { off: r.now[g] - Math.max(0, Math.min(100, r.was[g] + r.L.reduce((s, c) => s + (c.b?.[g] ?? 0) * c.x, 0))), got: r.know.filter((k) => k[1] === g).map(([k, , v]) => ((c) => [k, (v - (c.b?.[g] ?? 0)) * c.x])(r.L.find((c) => c.key === k))) }));
    last = q;
  }
  return { of: (g) => ((L) => ({ off: L.reduce((s, r) => s + r.off, 0), all: L.reduce((s, r) => s + r.got.reduce((n, [, v]) => n + v, 0), 0), at: (f) => L.reduce((s, r) => s + r.got.reduce((n, [k, v]) => n + (f(k) ? v : 0), 0), 0) }))(R.map((r) => r(g))) };
};
test('차이를 다 더해도 정말 어긋난 만큼을 넘지 않는다. 한 차이를 두 번 세지 않는다', () => {
  for (const [was, now] of [[15, 6], [40, 35], [10, 60]]) {
    const cues = [by('불', { thirst: -20 }, 0.5), by('물통', {}, 0.5, 0), by('그늘', { thirst: 4 }, 1, 3)],
      off = now - Math.max(0, was - 10 + 4),
      sum = Object.values(got(cues, 'thirst', was, now, 1)).reduce((s, v) => s + v, 0);
    ok.ok(sum * off > 0 && Math.abs(sum) <= Math.abs(off) + 1e-9, [was, now, off, sum].join());
  }
});
test('덜 겪어 본 것이 더 받고, 잠깐 있던 것은 거의 안 받는다', () => {
  const a = got([by('늘 있던 것', {}, 1), by('처음 보는 것', {}, 1, 0)], 'cold', 0, 30, 1),
    b = got([by('물', { thirst: -38 }, 0.4, 30, 0.5), by('물가', {}, 0.004, 0)], 'thirst', 15, 6, 0.004);
  ok.ok(a['처음 보는 것'] > 5 * a['늘 있던 것'], JSON.stringify(a));
  ok.ok(b.물 > 50 * b.물가, JSON.stringify(b));
});
// 검토 67-2 · 70-4. 갑자기 크게 온 것의 탓: 찬물에 9초 만에 온 추위 22.8을 늘 입던 옷이 뒤집어쓰면 안 되고, 불 곁 10초에 온 다침 30은 불을 탓해야 한다. 가르는 것은 얼마나 겪어 봤나다
test('갑자기 크게 온 것은 안 겪어 본 것의 탓이다. 늘 곁에 있던 것도, 잠깐 본 것뿐인 것도 저마다 겪은 만큼만 진다', () => {
  const [cold, burn] = [got([by('찬물', {}, 9 / 3600, 0), by('옷', {}, 9 / 3600)], 'cold', 0, 22.8, 9 / 3600), got([by('불', {}, 10 / 3600, 0), by('마', {}, 10 / 3600)], 'hurt', 0, 30, 10 / 3600)],
    none = got([by('옷', {}, 10 / 3600), by('마', {}, 10 / 3600)], 'hurt', 0, 30, 10 / 3600),
    long = got([by('처음 입은 옷', {}, 1, 0), by('침대', {}, 1)], 'cold', 0, 22.8, 1),
    /* 한 시간에 얼마로 믿나 */ hour = (x, sec) => (x * 3600) / sec;
  ok.ok(cold.찬물 > 5 && hour(cold.옷, 9) < 10, JSON.stringify(cold));
  ok.ok(burn.불 > 8 && hour(burn.마, 10) < 10, JSON.stringify(burn));
  /* 다 잘 아는 것뿐이면 까닭을 모른다 */ ok.ok(hour(none.옷 + none.마, 10) < 10, JSON.stringify(none));
  /* 오래 함께 있었으면 처음 입은 옷을 탓한다 */ ok.ok(long['처음 입은 옷'] > 100 * cold.옷 && long['처음 입은 옷'] > 5 && long.침대 < 1, JSON.stringify(long));
});
test('늘 괜찮던 것도 거듭 다치게 하면 넷째에는 그런 줄 안다. 한 번뿐이면 우연으로 친다', () => {
  let c = by('불', {}, 1);
  const L = [];
  for (let i = 0; i < 4; i++) {
    const r = credit([c], { hurt: 0 }, { hurt: 45 }, o(1));
    c = { ...c, b: { hurt: r.know.find(([k]) => k === '불')?.[2] ?? c.b.hurt }, n: r.seen.불.n };
    L.push(c.b.hurt);
  }
  ok.ok(L[0] < 5 && L[3] > 20, L.join());
});
// 물음 43. 폭은 겪은 줄들 사이에서 퍼진 만큼이다. 좁은 데서는 조금 온 것을 저절로 그랬으려니 하지만, 크게 온 것은 그 덕으로 배운다
test('폭이 좁아도 처음 먹은 것에 크게 풀리면 그 덕으로 배운다. 조금 풀린 것은 폭이 넓은 사람보다 덜 배운다', () => {
  const eat = (wide, v) => -got([{ ...by('처음 먹은 것', {}, 1, 0), wide: () => wide }], 'thirst', 60, 60 - v, 0.2)['처음 먹은 것'];
  ok.ok(eat(1, 40) > 10 && eat(1, 8) < 0.6 * eat(400, 8), [eat(1, 40), eat(1, 8), eat(400, 8)].join());
});
// 검토 73-1: 불을 쥐어 덴 뒤 지나온 나뭇가지(한 시간에 711)와 마(507)를 탓하고 불의 앎은 안 늘었다. 쥐기 앞의 2분까지 쥐고 있던 것으로 세기도 했다
test('처음 쥔 불에 데면 그 불을 탓한다. 지나온 나뭇가지와 마는 거의 안 탓한다. 아는 불이면 새로 탓할 것이 없다', () => {
  const near = (l, x) => x.gap === 0 && l.look[x.b].lit,
    first = [...[0, 1, 2].map((i) => ({ kind: '나뭇가지', at: { p: [1.5 + 0.2 * i, 0, 0.5] } })), ...[0, 1, 2].map((i) => ({ kind: '마', at: { p: [1.5 + 0.2 * i, 0, -0.5] } })), { kind: '디딤나무', at: { p: [4, 0, 0] } }],
    does = [{ act: { do: 'rest' }, for: 400 }, { act: { do: 'go', path: [[3.4, 0, 0]] } }, { act: { do: 'join', how: 'grip', what: { p: [4, 0.1, 0], like: '디딤나무' }, n: 1 } }, { act: { do: 'rest' }, for: 90 }, { act: { do: 'rest' }, for: 1e5 }],
    [fresh, wise] = [(l) => (l.body = l.body.filter((x) => !near(l, x))), () => {}].map((mut) => sits({ h: 12, H: 0.14, lit: '디딤나무', first, does, mut })),
    /* 그 앎이 그동안 얼마나 달라졌나. 처음 기억과 견준다 */ hurt = (o, f) => Math.max(0, ...Object.entries(o.m.know).filter(([k]) => f.test(k)).map(([, e]) => e.hurt ?? 0));
  ok.ok(fresh.did.some((d) => d.how === 'grip' && !d.no), '장면이 틀렸다: 못 쥐었다');
  ok.ok(hurt(fresh, /^n \d{6,} 0$|^n 5[5-9] 0$/) > 100, JSON.stringify(fresh.m.know));
  for (const o of [fresh, wise]) ok.ok(hurt(o, /^(l )?n (18|0) /) < 10, JSON.stringify(o.m.know));
});
// 하루-8. 벗으라고 적은 데는 없다. 몸에 닿은 불이 다치게 하더라는 것과, 떼어 놓으면 안 닿는다는 것에서 나온다
test('입은 옷에 불이 붙으면 먹던 중이라도 벗는다. 안 붙었으면 입고 있는다', () => {
  const yams = [0, 1, 2].map((i) => ({ kind: '마', at: { p: [1, 0, 1 + 0.2 * i] } })),
    [burns, eats, calm] = [{ lit: '옷' }, { lit: '옷', at: 30 }, {}].map((x) => sits({ free: 1, h: 12, H: 0.1, body: { hunger: 60 }, first: yams, ...x }));
  ok.ok(eats.did.some((d) => d.do === 'gulp'), '장면이 틀렸다: 먹던 중이 아니다');
  ok.deepEqual([burns, eats, calm].map((o) => [o.wears, !!o.alive]), [[0, true], [0, true], [1, true]]);
});
// 처음 기억을 겪던 몸은 늘 옷을 입고 있었다. 맨몸은 그만큼이 없는 것이다
test('맨몸으로 추우면 곁의 옷을 입는다. 입고 있던 사람은 춥다고 벗지 않는다', () => {
  /* 옷이 보이는 아침이다. 별빛뿐인 밤에는 2m 앞의 40cm 것이 안 보인다 */ const cold = { sky: { air: { day: 6, night: 2 } }, free: 1, h: 8, H: 0.15, body: { cold: 20 } },
    [bare, clad] = [{ clad: [], first: [{ kind: '옷', at: { p: [1.2, 0, 0.5] } }] }, {}].map((x) => sits({ ...cold, ...x }));
  ok.deepEqual([bare.wears, clad.wears], [1, 1], JSON.stringify([bare.did.map((d) => [d.do, d.how, d.no]), bare.m.know]));
});
// 하루-8: 0.4m 곁이 따뜻하더라는 것을 겉에서 겉으로 재 놓고 가운데에서 가운데로 읽어, 불 겉에서 13cm 앞에 서서 옷에 불이 붙었다
test('추운 사람은 불에 데지 않을 만큼 떨어져 쬔다. 큰 불이든 작은 불이든', () => {
  for (const [kind, p] of [['디딤나무', [1.5, 0, 0]], ['침대', [2, 0, 0]]]) {
    const { m, did, pain } = sits({ free: 1, lit: kind, h: 6, H: 0.3, sky: { air: { day: 14, night: 8 } }, first: [{ kind, at: { p } }], body: { cold: 40 } }),
      d = Math.hypot(m.self.p[0] - p[0], m.self.p[2] - p[2]);
    ok.ok(did.length, '장면이 틀렸다: 아무것도 안 했다');
    ok.ok(!pain && !m.self.worn.some((q) => q.lit), JSON.stringify([kind, d, pain, m.self.worn, m.self.g.cold]));
  }
});
// 사용자가 하루 보기에서 찾은 아침(12-28 22:43 「거기 있으면 목마름이 줄었으니 줄었음을 배워야지」)
test('목을 축이고 덜 축여졌으면 물이 덜 듣는 줄로 안다. 곁의 것 탓은 그 반도 안 된다', () => {
  /* 두 칸 넘게 어긋나는 데서 본다. 한 칸 안쪽으로 어긋난 것은 느낄 수 없어 못 배운다 */ const w = day(() => {}, { h: 6, H: 0, body: { thirst: 70 } }),
    /* 마를 먹기 앞까지 */ R = watch(w, 0.03).of('thirst');
  ok.ok(w.mind(1).self.g.thirst < 70 && R.off > 3, '장면이 틀렸다 ' + JSON.stringify(R.off));
  ok.ok(R.at((k) => k[0] === 'e') > R.off / 3, JSON.stringify([R.off, R.at((k) => k[0] === 'e')]));
  ok.ok(R.at((k) => k[0] !== 'e') < R.at((k) => k[0] === 'e') / 2, JSON.stringify([R.off, R.at((k) => k[0] !== 'e')]));
});
// 다섯 장면의 짝. 세계와 마음은 진짜고, 가만히 있게 하고 느낌 하나만 대본대로 준다. 까닭을 뒤집으면 배우는 것도 달라야 한다
const RAW = fs.readFileSync(new URL('./lived.json', import.meta.url)),
  { known: K, truth: B } = load('brook'),
  wall = (p, h) => ({ block: p, h }),
  /* 네 귀에 기둥을 박은 지붕 */ 지붕 = { mat: '나무', parts: [wall([0, 2.2, 0], [2, 0.05, 2]), ...[[-1.9, -1.9], [1.9, -1.9], [-1.9, 1.9], [1.9, 1.9]].map(([x, z]) => ({ mat: '나무', rod: [[x, -0.5, z], [x, 2.16, z]], r: 0.04 }))] },
  line = (a, b, sec) => (t) => a + (b - a) * Math.min(1, t / sec);
/* clad 입은 것, first 놓인 것, lit 불붙일 것 · at 몇 초 뒤에, feel { 느낌: (초, 마지막으로 삼킨 뒤 몇 초) → 값 }, H 몇 시간, free 처음부터 제가 고른다, does 먼저 할 것(다 하면 제가 고른다. 묶음 여럿이면 하나씩), mut 처음 기억을 바꾼다 */ const sits = ({ sky = {}, first = [], clad = ['옷'], feel = {}, body = {}, pose = 'stand', h = 10, H = 1.1, lit, at = 0, free, does = [{ act: { do: 'rest' }, for: 7200 }], mut = () => {} } = {}) => {
  const lived = JSON.parse(RAW);
  mut(lived);
  const w = home([man(1, [0, 0, 0], { at: { pose }, clad: clad.map((kind) => ({ kind })), nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5 }, body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0, ...body } })], first, { ground: { ...ground(), rain: '개울물' }, start: h * 3600, force: free ? {} : { 1: Array.isArray(does[0]) ? does : [does] }, more: { kinds: { ...Object.fromEntries(['마', '돌', '개울물', '나뭇가지', '디딤나무', '재', '옷', '흙'].map((k) => [k, K.kinds[k]])), 지붕, 도롱이: { ...K.kinds.옷, mat: '마른풀' } }, truth: { ...B.kinds, 도롱이: B.kinds.옷 }, known: { lived }, top: { sky: steady(sky) } } }),
    M = w.bench.minds.get(w.k(1)),
    hear = M.receive,
    t0 = w.own.time.read.now();
  let ate = -Infinity;
  M.receive = (v) => {
    if (v.did?.some((d) => d.do === 'gulp' && d.n > 0)) ate = v.t;
    for (const g in feel) if (v.self) v.self.g[g] = feel[g](v.t - t0, v.t - ate);
    return hear(v);
  };
  if (at) w.run(at);
  if (lit) for (const q of w.T.all().filter((q) => q.kind === lit)) w.own.fire.do.light({ k: q.k, t: t0 + at });
  return { ...watch(w, H), m: w.mind(1), holds: w.T.held(w.k(1)).length, wears: w.T.worn(w.k(1)).length, alive: w.own.bodies.read.of(w.k(1)).alive, /* 정말 아픈 만큼. 마음에 건너간 것은 여린 아픔을 0으로 안다 */ pain: pains(w.own.bodies.read.of(w.k(1))), did: w.did(1) };
};
/* men 이 있으면 1은 스스로 고르고 2m 앞의 2가 가만히 있는다. 없으면 1이 가만히 있는다. know 1이 이미 아는 것 */ const scene = ({ men, first, know = {} }) => {
  const still = [{ act: { do: 'rest' }, for: 1e5 }],
    who = (k, p) => man(k, p, { clad: [{ kind: '옷' }], nature: { 부지런: 0.8, 성미: 0.5, 겁: 0.5, 인정: 1 }, body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0 } }),
    w = home([who(1, [0, 0, 0]), ...(men ? [who(2, [2, 0, 0])] : [])], first, { ground: ground(), start: 12 * 3600, force: men ? { 2: [still] } : { 1: [still] }, more: { kinds: Object.fromEntries(['마', '디딤나무', '옷'].map((k) => [k, K.kinds[k]])), truth: B.kinds, known: { lived: JSON.parse(RAW) }, top: { sky: steady({ air: { day: 26, night: 22 } }) } } });
  /* 둘러본 뒤에 그런 줄 알게 하고 다시 고르게 한다 */ if (men) {
    w.run(5);
    const m = w.bench.minds.get(w.k(1)).save();
    Object.assign(m, { know, kv: m.kv + 1, next: m.t + 1 });
  }
  return { w };
};
yet('비 오는데 지붕 밑이라 안 추웠으면 그 덕을 안다. 어긋난 만큼의 반은 넘게. 한데서는 거꾸로 안다', () => {
  const sky = { rain: 12, cover: 1, air: { day: 28, night: 24 } },
    under = sits({ sky, first: [{ kind: '지붕', at: { p: [0, 0, 0] } }], feel: { cold: () => 0 } }).of('cold'),
    open = sits({ sky }).of('cold');
  ok.ok(open.all > 0, JSON.stringify(open));
  ok.ok(under.off < -5 && under.all < under.off / 2, JSON.stringify(under));
});
test('추운 날 처음 입는 옷이라 안 추웠으면 그 옷의 덕을 안다. 겪어 온 하늘이 덜 춥다고 여기는 것보다 많이', () => {
  const m = sits({ sky: { cover: 1, air: { day: 14, night: 11 } }, clad: ['도롱이'], h: 21, /* 넘길 만큼을 넘어도 놀랄 만큼 쌓이기까지는 돌아보지 않는다. 벗고 있으면 한 시간에 20 추워진다고 아니 두 시간 반쯤이다 */ H: 3, /* 그동안은 가만히 있는다 */ does: [{ act: { do: 'rest' }, for: 3 * 3600 }], feel: { cold: () => 0 } }).of('cold');
  ok.ok(m.at((k) => k[0] === 'c') < 3 * m.at((k) => k[0] === 'p') && m.at((k) => k[0] === 'c') < m.off / 4, JSON.stringify([m.off, m.all, m.at((k) => k[0] === 'c')]));
});
test('까닭 모르게 숨이 차오르면 거기 있던 것들을 탓한다. 안 차오르면 아무것도 탓하지 않는다', () => {
  const thick = sits({ feel: { breath: line(0, 20, 120) } }).of('breath'),
    clear = sits().of('breath');
  ok.equal(clear.all, 0);
  ok.ok(thick.all > 10, JSON.stringify(thick));
});
test('불 곁에서 내다본 것과 달랐어도 어긋난 만큼까지만 안다. 여기가 어떻다고 한 번 더 알지 않는다', () => {
  const m = sits({ sky: { air: { day: 14, night: 10 } }, h: 21, pose: 'sit', lit: '나뭇가지', first: [0, 1, 2].map((i) => ({ kind: '나뭇가지', at: { p: [0.07 * i, 0, 0.8 + 0.1 * i] } })), body: { cold: 40 }, feel: { cold: line(40, 35, 3600) } }).of('cold');
  ok.ok(Math.abs(m.off) > 5 && m.all * m.off >= 0 && Math.abs(m.all) <= Math.abs(m.off), JSON.stringify(m));
});
// 검토 63-5. 안 되더라는 것도 겪은 것이다
test('삼켜 보니 안 되던 것은 먹어 보려고 쥐지 않는다. 그런 줄 모르면 먹어 본다', () => {
  const tries = (mut) => sits({ free: 1, mut, h: 9, H: 1.5, body: { hunger: 20 }, first: [0, 1, 2].map((i) => ({ kind: '나뭇가지', at: { p: [1 + i * 0.3, 0, 1] } })) }).did.filter((d) => d.do === 'gulp' && d.act.what.like === '나뭇가지').length,
    [knows, not] = [tries(() => {}), tries((l) => (l.body = l.body.filter((r) => !(r.do === 'gulp' && r.no))))];
  ok.ok(knows === 0 && not > 0, [knows, not].join());
});
// 894f7a77 의 하루: 재 위에 1초 누웠던 것을 한 시간 뒤에 온 때와 앓음의 까닭으로 삼아 「나중에」 -342만으로 적었다
test('잠깐 깔고 누운 것은 그만큼만 배운다. 오래 깔고 누워 그렇게 된 이는 그 자리를 그런 줄 안다. 달라진 것이 없으면 안 배운다', () => {
  const lies = (sec, up) => {
      const o = sits({ h: 12, H: 3.2, first: [{ kind: '재', at: { p: [0, 0, 0] } }], feel: { dirt: (t) => 10 + (up * Math.min(t, 10800)) / 3600 }, does: [{ act: { do: 'pose', pose: 'lie' } }, { act: { do: 'rest' }, for: sec }, { act: { do: 'pose', pose: 'stand' } }, { act: { do: 'rest' }, for: 1e5 }] }),
        /* 재를 깔고 누운 것과 그 나중 */ of = (late) => Object.entries(o.m.know).filter(([k]) => k.startsWith(late + 'u ')).reduce((a, [, e]) => (Math.abs(e.dirt ?? 0) > Math.abs(a) ? e.dirt : a), 0);
      return [of(''), of('l ')];
    },
    [touch, long, calm] = [lies(1, 12), lies(10800, 12), lies(10800, 0)];
  ok.ok(touch.every((v) => Math.abs(v) < 1), JSON.stringify({ touch, long, calm }));
  ok.ok(long[0] > 0.5 && long[0] <= 12 && long[0] > 10 * Math.abs(touch[0]), JSON.stringify({ touch, long, calm }));
  ok.ok(Math.abs(calm[0]) < 0.3 * long[0], JSON.stringify({ touch, long, calm }));
});
// V의 하루(12-28 06:39): 불붙은 토막을 11분 쥐고 있으면서 「볼일을 보면 다친다」를 배웠다
test('여럿 곁에 있었으면 있는 만큼 센다. 내다볼 때 있는 것마다 더하는 것과 같은 자다', () => {
  const near = [1, 3, 12].map((n) => sits({ sky: { air: { day: 24, night: 20 } }, H: 0.2, first: Array.from({ length: n }, (_, i) => ({ kind: '마', at: { p: [0.7 * Math.cos((i * 6.283) / n), 0, 0.7 * Math.sin((i * 6.283) / n)] } })) }).m.trace['n 0 0.4']);
  ok.ok(near[0] > 0, near.join());
  ok.deepEqual(near.map((v) => Math.round(v / near[0])), [1, 3, 12]);
});
test('쥔 것에 데면 쥔 것을 탓하고 놓는다. 안 타는 것이면 탓하지 않는다', () => {
  const hold = (lit) => sits({ lit, h: 12, H: 0.2, first: [{ kind: '디딤나무', at: { p: [0.3, 0, 0.7] } }], does: [{ act: { do: 'join', how: 'grip', what: { p: [0.3, 0, 0.7], like: '디딤나무' }, n: 1 } }, { act: { do: 'rest' }, for: 420 }] }),
    [hot, cool] = [hold('디딤나무'), hold()],
    held = (o) => Object.entries(o.m.know).filter(([k, e]) => /^n \d+ 0$/.test(k) && e.hurt >= 1);
  ok.ok(hot.did.some((d) => d.how === 'grip' && !d.no) && cool.did.some((d) => d.how === 'grip' && !d.no), '장면이 틀렸다: 못 쥐었다');
  /* 불붙은 것에 닿으면 덴다는 것을 처음 기억이 이제 안다(12-29에 1초 걸음으로 다시 잼: 5초에 100). 아는 불이면 새로 탓할 것이 없으므로 놓는지만 본다. 모르던 이가 배우는 것은 위의 「처음 쥔 불」이 본다 */ ok.ok(!hot.holds, JSON.stringify([hot.holds, hot.m.self.pain, hot.m.know]));
  ok.ok(!held(cool).length, JSON.stringify(cool.m.know));
});
// 검토 65-1: 옮겨 가 누운 232초를 떠나온 자리의 탓으로 적었다
test('옮겨 가 있은 동안은 옮겨 간 데와 그 자세의 것으로 센다. 지난번에 돌아본 데가 아니라', () => {
  const { m, did } = sits({ H: 0.07, first: [{ kind: '디딤나무', at: { p: [0.5, 0, 0] } }], does: [{ act: { do: 'go', path: [[-4, 0, 0]] } }, { act: { do: 'pose', pose: 'sit' } }, { act: { do: 'rest' }, for: 1200 }] }),
    by = (f) => Object.entries(m.trace).filter(([k]) => f.test(k)).reduce((s, [, n]) => s + n * 3600, 0);
  ok.ok(m.self.pose === 'sit', '장면이 틀렸다 ' + JSON.stringify([m.self.pose, m.self.p, did]));
  ok.ok(by(/^p sit/) > 150 && by(/^p stand/) < 20, JSON.stringify(m.trace));
  ok.ok(by(/^n (55|5[78]) /) < 20, '떠나온 토막 곁에 있은 것으로 셌다 ' + JSON.stringify(m.trace));
});
// 검토 60-8 · 물음 25 「제가 넣었거나 열어 본 것만 안다. 닫힌 것을 봐도 기억은 그대로다」
test('못 본 남의 속은 모른다. 제 집의 것은 알고, 들여다본 것은 본 대로 안다', () => {
  const C = common(load('brook').known),
    i = [...C.holds.keys()][0],
    me = (o = {}) => ({ look: {}, home: 1, homes: { 1: { from: i, to: i }, 2: { from: i + 1e6, to: i + 1e6 } }, ...o });
  ok.deepEqual(C.within(me(), i), C.holds.get(i));
  ok.equal(C.within(me({ home: 2 }), i), undefined);
  ok.equal(C.within(me({ home: null, homes: {} }), i), undefined);
  ok.deepEqual(C.within(me({ home: 2, look: { [i]: { in: [{ like: '마', n: 2 }] } } }), i), [{ like: '마', n: 2 }]);
});
test('놓으려던 데에 안 놓였으면 그 자리는 안 되는 데로 안다. 놓였으면 아니다', () => {
  const lay = (x) => sits({ h: 12, H: 0.02, first: [{ kind: '돌', at: { p: [0.6, 0, 0.6] } }, { kind: '나뭇가지', at: { p: [-0.5, 0, 0.5] } }], does: [{ act: { do: 'join', how: 'grip', what: { p: [-0.5, 0, 0.5], like: '나뭇가지' }, n: 1 } }, { act: { do: 'join', how: 'lay', what: { hand: 0 }, n: 1, to: { p: [x, 0, 0.6] } } }, { act: { do: 'rest' }, for: 60 }] }).m,
    [full, free] = [lay(0.6), lay(-0.7)],
    no = (m) => m.fails.filter((f) => f.do === 'lay').length;
  ok.ok(full.more.some((o) => o.like === '나뭇가지') && free.more.some((o) => o.like === '나뭇가지'), '장면이 틀렸다: 못 놓았다');
  ok.deepEqual([no(full), no(free)], [1, 0]);
});
test('뜨거워서 놓기 앞에 손에서 빠졌으면 놓으려던 자리가 아니라 그것을 놓친 것으로 안다', () => {
  const o = sits({ h: 12, H: 0.01, lit: '나뭇가지', first: [{ kind: '나뭇가지', at: { p: [-0.5, 0, 0.5] } }], does: [{ act: { do: 'join', how: 'grip', what: { p: [-0.5, 0, 0.5], like: '나뭇가지' }, n: 1 } }, { act: { do: 'join', how: 'lay', what: { hand: 0 }, n: 1, to: { p: [-0.7, 0, 0.6] } } }, { act: { do: 'rest' }, for: 60 }] });
  ok.ok(o.did.some((d) => d.how === 'lay' && d.no), '장면이 틀렸다: 안 놓쳤다');
  ok.deepEqual(o.m.fails.filter((f) => f.do === 'slip' || f.do === 'lay').map((f) => [f.do, f.like]), [['slip', '나뭇가지']]);
});
// 검토 74-6 · 75-1. 한 번 삼킨 것이 끝에 남기는 것과 잠깐 왔다 도로 풀리는 것은 한 겪음이다
const swallows = (r, like) => r.did.filter((d) => d.do === 'gulp' && d.n > 0 && (d.act.what.in ?? d.act.what.like) === like).length;
/* 볼일은 안 마렵다: 둘레 0.5m의 마에 오줌이 묻으면 낯선 것이 되어 먹은 덕이 아니라 냄새를 잰다. 스무 분마다 하나씩 네 번 먹고, 그 뒤로는 제가 고른다. low 먹고 나서 고픈 만큼, then 그 뒤에 고픈 만큼 */ const meals = (low, then) => {
  const at = (i) => [0.5 * Math.cos(i / 2), 0, 0.5 * Math.sin(i / 2)];
  return sits({ h: 9, H: 3, first: Array.from({ length: 12 }, (_, i) => ({ kind: '마', at: { p: at(i) } })), feel: { hunger: (t, s) => (t >= 5400 ? then : s < 900 ? low : 25), thirst: () => 0, cold: () => 0, full: () => 0 }, does: Array.from({ length: 4 }, (_, i) => [{ act: { do: 'join', how: 'grip', what: { p: at(i), like: '마' }, n: 1 } }, { act: { do: 'gulp', what: { hand: 0, like: '마' }, n: 1 } }, { act: { do: 'rest' }, for: 1020 }]) });
};
test('덜 고플 때 거듭 먹어 덜 가셨어도, 먹으면 더 배고파지는 줄로 알지 않는다. 많이 고프면 먹는다', () => {
  const ate = [12.5, 0].map((low) => swallows(meals(low, 62.5), '마') - 4);
  ok.ok(ate.every((n) => n > 0), ate.join());
});
/* 물통의 찬물을 스무 분마다 0.5kg씩 여섯 번 마시고, 그 뒤로는 추운 채로 제가 고른다. top 마시고 1분 뒤부터 십 분의 추위 */ const drinks = (top) =>
  sits({ h: 9, H: 3, first: [{ kind: '양동이', at: { p: [0.5, 0, 0] } }, { kind: '개울물', n: 3.5, at: { in: 0 } }], feel: { cold: (t, s) => (t >= 7800 ? 62.5 : s >= 60 && s < 660 ? top : 37.5), hunger: () => 0, thirst: () => 0 }, does: [[{ act: { do: 'join', how: 'grip', what: { p: [0.5, 0, 0], like: '양동이' }, n: 1 } }], ...Array.from({ length: 6 }, () => [{ act: { do: 'gulp', what: { hand: 0, in: '개울물' }, n: 0.5 } }, { act: { do: 'rest' }, for: 1190 }])] });
test('찬물의 추위가 안 느껴졌거나 늦게 왔어도, 찬물이 나중에 추위를 덜어 준다고 여겨 추워서 마시지 않는다', () => {
  const L = [37.5, 62.5].map((top) => drinks(top)),
    more = L.map((r) => swallows(r, '개울물') - 6);
  ok.deepEqual(more, [0, 0]);
});
// 처음 기억을 준 마을(개울, 12-29): 몇 분을 멀쩡히 곁에 있던 것 마흔 몇 가지가 한순간의 아픔을 나눠 졌고, 그것들을 남 곁에서 치우기만 했다
test('곁에 있던 것이 하나든 마흔이든 달라진 만큼은 하나다. 마흔이면 저마다 마흔에 하나씩 진다', () => {
  const [one, many] = [1, 40].map((n) => Object.values(got(Array.from({ length: n }, (_, i) => by('곁' + i, {}, 1, 0)), 'hurt', 0, 50, 1))),
    sum = (L) => L.reduce((s, v) => s + v, 0);
  ok.ok(sum(one) > 5 && sum(many) <= 50 + 1e-9, [sum(one), sum(many)].join());
  ok.ok(Math.max(...many) < one[0] / 10 && Math.max(...many) - Math.min(...many) < 1e-9, [one[0], many[0]].join());
});
test('갑자기 달라진 것은 그때 있던 것의 탓이다. 그 앞에 오래 곁에 있던 것은 탓하지 않는다. 서서히 달라졌으면 오래 있던 것도 탓한다', () => {
  /* 마 곁에 400초를 있다가 떠난다. 뒤쪽의 것 곁에서 갑자기, 또는 처음부터 서서히 추워진다 */ const run = (cold) => sits({ h: 12, H: 1.3, sky: { air: { day: 26, night: 22 } }, first: [0, 1, 2, 3].map((i) => ({ kind: '마', at: { p: [0.4, 0, -0.45 + 0.3 * i] } })), feel: { cold }, does: [{ act: { do: 'rest' }, for: 400 }, { act: { do: 'go', path: [[-6, 0, 0]] } }, { act: { do: 'rest' }, for: 1e5 }] }).of('cold'),
    [sudden, slow] = [(t) => (t < 500 ? 0 : 75), line(0, 75, 400)].map(run),
    yam = (o) => o.at((k) => /^n 0 /.test(k));
  ok.ok(sudden.off > 40 && slow.off > 40, '장면이 틀렸다 ' + JSON.stringify([sudden, slow]));
  ok.ok(yam(sudden) < 0.05, '떠나온 마를 탓했다 ' + yam(sudden));
  ok.ok(yam(slow) > 0.2 && yam(slow) > 10 * yam(sudden), '서서히 온 것인데 마를 안 탓했다 ' + [yam(slow), yam(sudden)]);
});
test('까닭을 못 보고 맞아 다치면 맞은 것을 탓한다. 곁에 가만히 있던 것이 아니라. 맞지 않았으면 맞은 탓이 없다', () => {
  const run = (hit) => {
      const o = scene({ first: [0, 1, 2].map((i) => ({ kind: '디딤나무', at: { p: [0.6, 0, -0.5 + 0.5 * i] } })) });
      o.w.run(300);
      if (hit) o.w.bench.sub.submit([['blows.put', { on: o.w.k(1), p: [0, 1, 0.17], dir: [0, 0, -1], J: 250, P: 0, hard: 3e5, foot: 0.18 }]], 0, '부딪힘');
      o.w.run(4200);
      return o.w.mind(1);
    },
    [struck, calm] = [run(1), run(0)],
    wood = (m) => Math.max(0, ...Object.entries(m.know).filter(([k]) => /^n (55|5[78]) /.test(k)).map(([, e]) => e.hurt ?? 0));
  ok.ok(struck.self.aches > 0, '장면이 틀렸다: 안 다쳤다');
  ok.ok(struck.know.hit?.hurt > 2 && wood(struck) < 1, JSON.stringify([struck.know.hit, wood(struck)]));
  ok.ok(!calm.know.hit && wood(calm) < 1, JSON.stringify([calm.know.hit, wood(calm)]));
});
test('남 곁의 것이 남에게 달라진 줄도 모를 만큼만 미치는 줄 알면 안 치운다. 정말 해로운 줄 알면 치운다', () => {
  const run = (e) => {
      const o = scene({ men: 1, first: [{ kind: '디딤나무', at: { p: [1.7, 0, 0.7] } }], know: Object.fromEntries([0, 0.4, 0.8, 1.6].map((d) => ['n 55 ' + d, e])) });
      o.w.run(120);
      return o.w.did(1).some((d) => d.how === 'grip' && d.act.what.like === '디딤나무' && !d.no);
    };
  const L = [run({ hunger: 0.5, thirst: 0.5 }), run({ hurt: 60 })];
  ok.deepEqual(L, [false, true]);
});
test('늘 겪던 것을 2초 하다 크게 아파도, 한 시간 내내 하면 그만큼씩 아프다고 불려 알지 않는다. 처음 겪는 것이면 그것의 탓이고, 더 아팠을수록 더 배운다', () => {
  const learn = (held, now) => credit([{ ...by('서기', {}, 2 / 3600, held), wide: () => 44 }], { hurt: 0 }, { hurt: now }, o(2 / 3600)).know.find(([k]) => k === '서기')[2];
  ok.ok(learn(30, 100) < 1, `겪어 온 것 ${learn(30, 100)}`);
  const [some, much] = [learn(0, 50), learn(0, 100)];
  ok.ok(some > 1000 && much > 1.5 * some, `처음 겪는 것 ${some}, ${much}`);
});
