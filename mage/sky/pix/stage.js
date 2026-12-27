// 어느 땅의 바닥과 하늘인가. 때와 재질은 어디서나 같고, 땅의 모양만 다르다
import { LAND } from '../land.js'; const S = await import(LAND === 'sky' ? './skystage.js' : `./${LAND}stage.js`);
export const { STAGE, MATS, todAt, TIMES, landH, rimAt, bare, soil, hs, nn, FAR = [] } = S;
