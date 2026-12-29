// 처음 기억은 지금 법칙에서 겪은 것이어야 한다. 법칙이 바뀌면 무엇이 바뀌었는지 이름을 대며 다시 재라고 한다(stamp.js)
import test from 'node:test';
import ok from 'node:assert/strict';
import fs from 'node:fs';
import { LAND_NAMES, load } from '../0-land/load.js';
import { bare, changed, say, stale, stamp } from './stamp.js';
import { man, rest, world } from './kit.js';
import { ground, wild } from './kit4.js';
import { rough } from '../2-mind/lore.js';
const LIVED = JSON.parse(fs.readFileSync(new URL('./lived.json', import.meta.url))),
  LIKES = [...new Set(LIVED.look.map((l) => l.like))];
test('처음 기억은 지금 법칙에서 겪은 것이다', { todo: '세계의 법칙이 다 선 뒤 맨 끝에 다시 잰다(BIG.md 차례 4단계)' }, () => {
  const S = stale(LIVED);
  ok.ok(!Object.keys(S).length, say(S));
});
// 땅마다 그 땅의 모두를 겪은 것이 생기면(node tools/raise.mjs <땅> all) 그것도 지금 법칙의 것이어야 한다
for (const land of LAND_NAMES) {
  const F = new URL(`../0-land/${land}/lived.json`, import.meta.url);
  if (fs.existsSync(F))
    test(`${land}에서 겪은 것도 지금 법칙의 것이다`, { todo: '세계의 법칙이 다 선 뒤 맨 끝에 다시 잰다(BIG.md 차례 4단계)' }, () => {
      const S = stale(JSON.parse(fs.readFileSync(F, 'utf8')), land);
      ok.ok(!Object.keys(S).length, say(S, land + ' all'));
    });
}
test('지문은 달라진 것의 이름을 댄다: 법칙 파일, 재질, 겪어 본 것. 말풀이와 놓인 자리는 안 센다', () => {
  const now = stamp('brook', LIKES),
    { known, truth } = load('brook'),
    look = (f) => {
      const D = structuredClone({ known, truth });
      f(D);
      return changed(now, stamp('brook', LIKES, D));
    };
  ok.deepEqual(stale({ look: LIVED.look, law: { things: now, body: now } }), {});
  ok.deepEqual(stale({ look: LIVED.look, law: { things: now, body: { ...now, '2-law/chill.js': '옛것' } } }), { body: ['2-law/chill.js'] });
  ok.match(say({ body: ['2-law/chill.js'] }), /몸의 줄을 다시 재야 한다: 2-law\/chill\.js/);
  ok.deepEqual(look((D) => (D.truth.mats[D.known.kinds.나뭇가지.mat].dens *= 2)), ['0-land mats']);
  ok.deepEqual(look((D) => (D.known.kinds.나뭇가지.parts[0].r *= 2)), ['0-land 겉모습']);
  ok.deepEqual(look((D) => D.truth.first.splice(0, 5)), []);
  ok.equal(bare('/* 가 */ const a = 1; // 나\n\n  const b = 2;'), bare('const a = 1;\nconst b = 2; // 다'));
  ok.notEqual(bare('const a = 1;'), bare('const a = 2;'));
});
// 기억에 적힌 칸은 모두 지금의 눈과 코와 몸이 보내는 칸이어야 한다. 이름이 어긋나면 겪은 것을 못 알아본다(검토 63: 썩은 마의 냄새)
test('처음 기억에 적힌 칸은 모두 지금 지각이 보내는 칸이다', () => {
  const K = load('brook').known.kinds,
    /* 젖고 뜨거운 것 · 썩은 것 · 타고 마른 것 · 뜨겁게 익은 것 · 불붙은 것 · 무엇이 든 것 */ S = [{ kind: '마', s: { wet: 1, heat: 90 } }, { kind: '마', s: { rot: 0.6 } }, { kind: '마', s: { burnt: 0.6, sere: 0.9 } }, { kind: '마', s: { brown: 0.9, heat: 60 } }, { kind: '나뭇가지' }, { kind: '물통' }, { kind: '마', in: 5 }],
    w = world([man(1, [0, 0, 0], { dir: [0, 1] })], S.map((o, i) => ({ kind: o.kind, at: o.in !== undefined ? { in: o.in } : { p: [i * 0.35 - 0.8, 0, 0.7] } })), { 1: [[rest(3600)]] }, { ground: ground(), look: 1, more: wild(null, { kinds: Object.fromEntries(['마', '나뭇가지', '물통', '재'].map((n) => [n, K[n]])), truth: load('brook').truth.kinds, top: { start: 43200, first: S.map((o) => ({ s: o.s ?? {} })) } }) });
  w.bench.own.fire.do.light({ k: w.bench.own.things.read.all().find((o) => o.kind === '나뭇가지').k, t: 43200, /* 타고 있어야 연기가 난다. 처음 기억의 불붙은 나뭇가지만큼 */ W: 5800 });
  const near = w.bench.sense.near(w.k(1)),
    round = w.bench.sense.round(w.k(1)),
    sent = new Set(round.things.flatMap((o) => Object.keys(rough(o.look ?? {}, null)))),
    kept = new Set([...LIVED.look.flatMap((l) => Object.keys(rough(l, null))), /* 「칸?」은 그 칸이 있나 없나의 무게다 */ ...Object.keys(LIVED.weigh.look).map((n) => n.replace(/\?$/, ''))]),
    sky = new Set([...Object.keys(near.weather ?? round.weather), 'light']),
    body = new Set([...Object.keys(near.self.g), ...Object.keys(near.self), 'hurt', 'sleeps']);
  ok.deepEqual([...kept].filter((n) => !sent.has(n)), []);
  ok.deepEqual([...new Set(LIVED.skies.flatMap((o) => Object.keys(o.sky)))].filter((n) => !sky.has(n)), []);
  ok.deepEqual([...new Set(LIVED.body.flatMap((r) => [...r.l, ...(r.late ?? [])].map((x) => x.what)))].filter((n) => !body.has(n)), []);
});
// 처음 기억을 다시 잴 때마다 돈다. 느낌의 목록은 몸에서 읽는다: 하나가 통째로 빠지면 사람은 그것을 어쩔 줄 모른다
const FEELS = ((w) => (w.run(60), [...Object.keys(w.bench.sense.near(w.k(1)).self.g), 'sick']))(world([man(1, [0, 0, 0])], [], { 1: [[rest(3600)]] }, { ground: ground(), more: wild(null) })),
  /* 그 느낌이 이만큼 이쪽으로 움직인 줄 */ moved = (n, way) => LIVED.body.filter((r) => !r.no).flatMap((r) => [...r.l, ...(r.late ?? [])]).filter((x) => x.what === n && (way * x.rate * x.for) / 3600 >= 1).length,
  lacks = (L) => L.flatMap((n) => [[1, '느는 것'], [-1, '주는 것']].filter(([way]) => !moved(n, way)).map(([, s]) => `${n} ${s}`));
test('몸의 느낌마다 느는 것과 주는 것을 겪었다', { todo: '더위(heat)를 아직 안 겪었다. 세계의 법칙이 다 선 뒤 맨 끝에 다시 잰다(BIG.md 차례 4단계)' }, () => {
  ok.ok(FEELS.length > 6, FEELS.join());
  ok.deepEqual(lacks(FEELS), []);
});
test('누우면 잠들더라는 것을 겪었다', { todo: '세계의 법칙이 다 선 뒤 맨 끝에 다시 잰다(BIG.md 차례 4단계)' }, () => {
  ok.ok(LIVED.body.some((r) => r.pose === 'lie' && r.sleep), '맨몸으로 누워 잔 줄이 없다');
  ok.ok(LIVED.body.some((r) => r.under && r.sleep), '깔고 누워 잔 줄이 없다');
});
