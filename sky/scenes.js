// 이 땅에서 세는 장면
import { LAND } from './land.js';
import * as SKY from './book.js';
import { named } from './said.js';
// 세계의 말에는 종류가 없다. 장면을 세는 쪽이 읽을 때 이름을 붙여 본다
const NAME = new WeakMap(),
  READ = new WeakMap(),
  nm = (e) => {
    let n = NAME.get(e);
    if (!n) NAME.set(e, (n = named(e)));
    return n;
  };
export const read = (L) => {
  let R = READ.get(L);
  if (!R || R.of !== L[0] || R.L.length > L.length) READ.set(L, (R = { of: L[0], L: [] }));
  while (R.L.length < L.length) R.L.push(nm(L[R.L.length]));
  return R.L;
};
export const SCENES = (
    LAND === 'sky' ? [...SKY.SCENES, ...(await import('./lands/works_book.js')).WORKS] : (await import(`./lands/${LAND}_book.js`)).SCENES
  ).map((s) => ({ ...s, test: (L, i, V) => s.test(read(L), i, V) })),
  GROUPS = [...new Set(SCENES.map((s) => s.group))];
// 그 장면을 누구를 따라가며 보나. 세운 것에 저절로 일어난 일은 사람이 아니라 그 자리를 본다(0)
export const whoOf = (e) => e.w || (e.a === '지음' || e.a === '물길' ? 0 : 1);
