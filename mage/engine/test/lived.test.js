// 처음 기억은 지금 법칙에서 겪은 것이어야 한다. 법칙이 바뀌면 무엇이 바뀌었는지 이름을 대며 다시 재라고 한다(stamp.js)
import test from 'node:test';
import ok from 'node:assert/strict';
import fs from 'node:fs';
import { yet } from './yet.js';
import { LAND_NAMES, load } from '../0-land/load.js';
import { bare, changed, say, stale, stamp } from './stamp.js';
import { man, rest, world } from './kit.js';
import { ground, wild } from './kit4.js';
const LIVED = JSON.parse(fs.readFileSync(new URL('./lived.json', import.meta.url))),
  LIKES = [...new Set(LIVED.look.map((l) => l.like))];
yet('처음 기억은 지금 법칙에서 겪은 것이다', () => {
  const S = stale(LIVED);
  ok.ok(!Object.keys(S).length, say(S));
});
// 땅마다 그 땅의 모두를 겪은 것이 생기면(node tools/raise.mjs <땅> all) 그것도 지금 법칙의 것이어야 한다
for (const land of LAND_NAMES) {
  const F = new URL(`../0-land/${land}/lived.json`, import.meta.url);
  if (fs.existsSync(F))
    test(`${land}에서 겪은 것도 지금 법칙의 것이다`, () => {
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
// 처음 기억을 다시 잴 때마다 돈다. 느낌의 목록은 몸에서 읽는다: 하나가 통째로 빠지면 사람은 그것을 어쩔 줄 모른다
const FEELS = ((w) => (w.run(60), [...Object.keys(w.bench.sense.near(w.k(1)).self.g), 'sick']))(world([man(1, [0, 0, 0])], [], { 1: [[rest(3600)]] }, { ground: ground(), more: wild(null) })),
  /* 그 느낌이 이만큼 이쪽으로 움직인 줄 */ moved = (n, way) => LIVED.body.filter((r) => !r.no).flatMap((r) => [...r.l, ...(r.late ?? [])]).filter((x) => x.what === n && (way * x.rate * x.for) / 3600 >= 1).length,
  lacks = (L) => L.flatMap((n) => [[1, '느는 것'], [-1, '주는 것']].filter(([way]) => !moved(n, way)).map(([, s]) => `${n} ${s}`)),
  /* 아직 겪지 않는 것: 숨은 잠긴 때를 세는 셈을 고친 뒤에, 때는 씻기를 겪게 한 뒤에 */ LATER = ['breath', 'dirt'];
test('몸의 느낌마다 느는 것과 주는 것을 겪었다', () => {
  ok.ok(FEELS.length > 6, FEELS.join());
  ok.deepEqual(lacks(FEELS.filter((n) => !LATER.includes(n))), []);
});
for (const n of LATER) yet(`${n}도 느는 것과 주는 것을 겪었다`, () => ok.deepEqual(lacks([n]), []));
test('누우면 잠들더라는 것을 겪었다', () => {
  ok.ok(LIVED.body.some((r) => r.pose === 'lie' && r.sleep), '맨몸으로 누워 잔 줄이 없다');
  ok.ok(LIVED.body.some((r) => r.under && r.sleep), '깔고 누워 잔 줄이 없다');
});
