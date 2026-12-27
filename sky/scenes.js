// 이 땅에서 세는 장면
import { LAND } from './land.js';
import * as SKY from './book.js';
export const SCENES =
    LAND === 'sky' ? [...SKY.SCENES, ...(await import('./lands/works_book.js')).WORKS] : (await import(`./lands/${LAND}_book.js`)).SCENES,
  GROUPS = [...new Set(SCENES.map((s) => s.group))];
// 그 장면을 누구를 따라가며 보나. 세운 것에 저절로 일어난 일은 사람이 아니라 그 자리를 본다(0)
export const whoOf = (e) => e.w || (e.a === '지음' || e.a === '물길' ? 0 : 1);
