// 코. 숨과 함께 드는 냄새. 어디서 나는지도, 무엇이 내는지도 코는 모른다. 눈앞의 것에서 나는 냄새는 겉모습에 함께 온다(marks)
import { gist } from '../../0-kernel/gist.js';
import { COARSE } from '../../0-kernel/nose.js';
export const needs = { read: ['from.scents'] };
export const make = ({ from }) => ({
  // 냄새마다 겨우 맡을 만한 것의 몇 곱인가
  round: ({ k, e }) => ({ smells: Object.fromEntries(Object.entries(from.scents.at(e, k)).map(([n, v]) => [n, gist(v, 1, COARSE)]).sort((a, b) => (a[0] < b[0] ? -1 : 1))) }),
});
