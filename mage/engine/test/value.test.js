// 값과 앞날의 작은 장면들. 까닭을 뒤집은 짝으로 적는다(docs/BIG.md 의 ㄴ · ㄷ · ㄹ)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { home } from './home.js';
import { man, grip, gulp, rest } from './kit.js';
import { ground } from './kit4.js';
import { load } from '../0-land/load.js';
import { make as common } from '../2-mind/common.js';
import { scat, spots, tale } from './lives.js';
const { known: K, truth: B } = load('brook'),
  RAW = fs.readFileSync(new URL('./lived.json', import.meta.url));
// 마 셋을 둔 배고픈 사람. 둘은 시켜서 먹이고 그 뒤로는 제가 고른다. rot 마가 썩은 만큼
const farm = (rot, sec, nature = {}) => {
  const names = ['마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙', '뒷거름'],
    w = home([man(1, [0, 0, 1], { nature, body: { hunger: 60, thirst: 5, tired: 5, sleepy: 5, gut: 0 }, force: 1 })], [{ kind: '마', n: 3, at: { p: [0.6, 0, 1] } }], {
      ground: ground(),
      start: 9 * 3600,
      force: { 1: [[grip([0.6, 0, 1], '마', 2), gulp({ hand: 0, like: '마' }, 2)]] },
      more: { kinds: Object.fromEntries(names.map((k) => [k, K.kinds[k]])), truth: B.kinds, top: { dung: '뒷거름' }, known: { lived: JSON.parse(RAW) } },
    });
  if (rot) w.own.things.do.turn(w.T.all().find((o) => o.kind === '마').k, { rot });
  w.run(sec);
  return w;
};
test('겪은 것은 그때 지각한 모습으로 남는다: 썩은 마를 먹고 앓으면 썩은 마를 탓하고, 성한 마의 앎은 그대로다', () => {
  const A = common({ ...K, lived: JSON.parse(RAW) }).lore,
    fine = 'e ' + A.same(A.kin({ like: '마', n: 1, look: {} }).i),
    bad = farm(0.9, 7200).mind(1),
    good = farm(0, 7200).mind(1);
  assert.equal(bad.know[fine], undefined, '성한 마를 탓하지 않는다');
  assert.ok(Object.entries(bad.know).some(([k, v]) => /^(l )?e /.test(k) && v.sick > 3), '먹은 것이 앓게 했다고 안다');
  assert.ok(good.know[fine] && !(good.know[fine].sick > 0), '성한 마를 먹은 짝은 성한 마의 앎이 는다');
});
test('역한 것은 겪어 본 것이든 아니든 그만큼 못 견딜 것이다: 냄새를 꺼리지 않는 사람이 여느 사람보다 제 똥을 갑절 넘게 삼킨다', () => {
  const dung = (nature) => farm(0, 5 * 3600, nature).did(1).filter((d) => d.do === 'gulp' && d.act.what.like === '뒷거름').reduce((s, d) => s + d.n, 0),
    plain = dung({}),
    blunt = dung({ 끌림: 0 });
  assert.ok(blunt > 2 * plain && blunt > 0.2, `여느 ${plain}kg, 안 꺼리는 이 ${blunt}kg`);
});
test('그려 본 데와 정말 놓는 데가 같다: 놓았다 집었다를 되풀이하지 않는다', () => {
  for (const s of [1, 2]) {
    const w = scat(spots(s));
    w.run(7 * 3600);
    const { n } = tale(w);
    assert.ok((n['grip:마'] ?? 0) < 45 && (n.lay ?? 0) < 45, `${s}: ${JSON.stringify(n)}`);
  }
});
