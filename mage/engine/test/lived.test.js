// 처음 기억은 지금 법칙에서 겪은 것이어야 한다. 법칙이 바뀌면 무엇이 바뀌었는지 이름을 대며 다시 재라고 한다(stamp.js)
import test from 'node:test';
import ok from 'node:assert/strict';
import fs from 'node:fs';
import { yet } from './yet.js';
import { LAND_NAMES, load } from '../0-land/load.js';
import { bare, changed, say, stale, stamp } from './stamp.js';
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
