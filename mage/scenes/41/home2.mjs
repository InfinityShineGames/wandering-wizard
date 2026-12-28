// 진짜 마음이 사는 작은 살림: 살아 있는 땅의 물건 종류와 물, 불, 하늘
import { load } from '../../engine/0-land/load.js';
import { live } from './live2.mjs';
import { wild, ground } from '../../engine/test/kit4.js';
const { known } = load('brook');
export const kinds = Object.fromEntries(['물통', '양동이', '침상', '나뭇가지', '화로', '재', '옷'].filter((x) => known.kinds[x]).map((x) => [x, known.kinds[x]]));
// 물은 여기서도 씻고 마시는 것이다
const 물 = { mat: '물', flows: 1, use: [known.uses.wash, known.uses.drink] };
export const home = (people, first, { sky, more = {}, ...o } = {}) => {
  const W = wild(sky, more);
  return live(people, first, { ground: ground(), ...o, more: { ...W, kinds: { ...W.kinds, ...kinds, 물, ...more.kinds }, known: { uses: known.uses, leaky: known.leaky, cinder: known.cinder, ...more.known } } });
};
