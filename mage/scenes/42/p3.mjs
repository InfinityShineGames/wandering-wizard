import { day, show, gulp, tale } from './p.mjs';
import { load } from '../../engine/0-land/load.js';
const { known: K, truth: B } = load('brook');
const b = show('낮 원본', day());
const T = (n, f, o, base = b) => { try { return show(n, day(f, o), base); } catch (x) { console.log(n, '터짐', x.message.slice(0, 200)); } };
const mud = { more: [{ kind: '흙', n: 20, at: { p: [0, 0, 1] } }], fx: 2, H: 16 };
T('31 흙을 먹으면 배부르더라(거짓)', (l) => { for (const i of [15, 16, 17]) gulp(l, i).push({ what: 'hunger', rate: -10, for: 14400 }); }, mud);
T('32 때 90, 물 곁에 있으면 때가 빠지더라(-60)', (l) => { for (const i of [2, 3, 4]) l.body.push({ b: i, gap: 0.6, l: [{ what: 'dirt', rate: -60, for: 3600 }] }); }, { body: { dirt: 90 } }, T('32짝 때 90', () => {}, { body: { dirt: 90 } }));
for (const x of [1.4, 1.9, 2.4]) T(`33 개울이 x=${x} (잠자리에서 ${(x + 2).toFixed(1)}m 남짓)`, () => {}, { x, fx: -4 });
T('34 먹을 것이 60m 밖', () => {}, { fx: 60 });
T('35 이름만 바꾼 구운 마', () => {}, {});
{
  const w = day(() => {}, { H: 4, kinds: [], own: { 마: { ...K.kinds['마'], see: K.kinds['구운 마'].see }, '구운 마': { ...K.kinds['구운 마'], see: K.kinds['마'].see } } });
  show('36 겉모습 낱말(see)만 맞바꿈, 4시간', w, tale(day(() => {}, { H: 4 })));
}
