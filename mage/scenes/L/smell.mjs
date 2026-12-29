// 처음 잡은 증상(12-29): 흙내 나는 마가 딴것으로 떠올려진다. node scenes/L/smell.mjs
// 물려받은 마는 냄새가 안 적혀 있다. 집는 초에 흙내까지 본 마를 먹으면 앎이 어느 열쇠에 생기나, 물려받은 마의 앎에는 얼마나 번지나
import fs from 'node:fs';
import { home } from '../../engine/test/home.js';
import { man, grip, gulp } from '../../engine/test/kit.js';
import { ground } from '../../engine/test/kit4.js';
import { load } from '../../engine/0-land/load.js';
import { make as common } from '../../engine/2-mind/common.js';
import { make as memory } from '../../engine/2-mind/memory.js';
import { make as recall } from '../../engine/2-mind/recall.js';
const { known: K, truth: B } = load('brook'),
  RAW = fs.readFileSync(new URL('../../engine/test/lived.json', import.meta.url));
const C = common({ ...K, lived: JSON.parse(RAW) }),
  A = C.lore;
const show = (name, look) => {
  const k = A.kin({ like: '마', n: 1, look });
  console.log(name, JSON.stringify(look), '→ 번호', k.i, '같은 것', A.same(k.i), '가장 닮은 겪은 것', k.base, '닮은 만큼', +k.sure.toFixed(3), '이어 보는 만큼', +A.trust(k.i).toFixed(3));
  return k;
};
const fine = show('냄새 없는 마', {});
show('흙내 0.125', { smell: { 흙내: 0.125 } });
show('흙내 0.25', { smell: { 흙내: 0.25 } });
show('흙내 0.5', { smell: { 흙내: 0.5 } });
show('썩은 0.9', { rot: 0.9 });
const names = ['마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙', '뒷거름'];
const farm = (rot, sec) => {
  const w = home([man(1, [0, 0, 1], { body: { hunger: 60, thirst: 5, tired: 5, sleepy: 5, gut: 0, cold: 0 }, force: 1 })], [{ kind: '마', n: 3, at: { p: [0.6, 0, 1] } }], {
    ground: ground(), start: 9 * 3600,
    force: { 1: [[grip([0.6, 0, 1], '마', 2), gulp({ hand: 0, like: '마' }, 2)]] },
    more: { kinds: Object.fromEntries(names.map((k) => [k, K.kinds[k]])), truth: B.kinds, top: { dung: '뒷거름' }, known: { lived: JSON.parse(RAW) } },
  });
  if (rot) w.own.things.do.turn(w.T.all().find((o) => o.kind === '마').k, { rot });
  w.run(sec);
  return w;
};
for (const [name, rot] of [['성한(흙내 나는) 마 둘', 0], ['썩은 마(0.9) 둘', 0.9]]) {
  const w = farm(rot, +(process.argv[2] ?? 7200)),
    m = w.mind(1),
    A2 = common(w.land.known).lore,
    R = recall(common(w.land.known), memory(common(w.land.known)), {});
  console.log('\n' + name + '을 먹은 뒤');
  for (const k of Object.keys(m.know).filter((k) => /^e /.test(k))) { const i = +k.split(' ')[1]; console.log('  열쇠', k, i === A2.base(i) ? '(겪은 것)' : '(처음 겪는 모습, 가장 닮은 겪은 것 ' + A2.base(i) + ', 이어 보는 만큼 ' + +A2.trust(i).toFixed(3) + ')', JSON.stringify(m.know[k]), '겪은 수', JSON.stringify(m.seen[k]?.n)); }
  console.log('  물려받은 마(e 0)의 앓음 믿음:', m.know['e 0']?.sick ?? '안 적힘', '· 앓게 한다고 아는 열쇠', JSON.stringify(Object.entries(m.know).filter(([k, v]) => v.sick > 3).map(([k, v]) => [k, v.sick])));
}
/* 전혀 안 닮은 것: 닮은 몫이 0이면 겪은 것의 열쇠로는 아무것도 안 넘어간다 */
{
  const R = recall(C, memory(C), {}),
    m = { nature: { 응용력: 0.5 }, know: {} },
    stone = A.kin({ like: '돌', n: 1, look: {} }),
    odd = A.kin({ like: '마', n: 1, look: { rot: 1, lit: 1, smell: { 썩은내: 1 } } });
  console.log('\n몫: 겪은 것', JSON.stringify(R.shares(m, 'e ' + A.same(fine.i))), '· 아주 딴 모습', JSON.stringify(R.shares(m, 'e ' + A.same(odd.i)).map(([k, w]) => [k, +w.toFixed(3)])), '· 돌', JSON.stringify(R.shares(m, 'e ' + A.same(stone.i))));
}
/* 짝: 흙내 나는 마 둘을 먹고 앓았다(0 → 30)와 멀쩡했다(0 → 0). 탓이 물려받은 마와 그 모습에 얼마씩 가나. 덕을 나누는 셈(credit) 그대로 */
{
  const { credit } = await import('../../engine/2-mind/credit.js');
  const o = { h: 1, idle: { sick: [1, 1] }, doubt: 0.5 };
  for (const k of [0.856, 0.3, 0.04]) for (const now of [30, 0]) {
    const cues = [{ key: '겪은 마', x: 2 * k, b: {}, one: 2, held: 30, like: 1 }, { key: '그 모습', x: 2, b: {}, one: 2, held: 30, like: k }],
      r = credit(cues, { sick: 0 }, { sick: now }, o);
    console.log(`이어 보는 만큼 ${k}, 앓음 0 → ${now}: 믿음(하나마다)`, JSON.stringify(Object.fromEntries(r.know.map(([key, , v]) => [key, +v.toFixed(2)]))), '겪은 수', JSON.stringify(Object.fromEntries(Object.entries(r.seen).map(([key, s]) => [key, s.n.sick]))));
  }
}
