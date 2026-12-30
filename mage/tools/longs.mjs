// 진짜 땅을 오래 살린 기록을 읽는다. 적는 것은 tools/long.mjs, 보는 것은 pulse.mjs 다. village.mjs 가 pulse.mjs 를 부르므로 돌고 돌지 않게 읽는 쪽만 따로 둔다
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LAND_NAMES } from '../engine/0-land/load.js';
import { keyOf } from './whyread.mjs';
/* 검토를 띄우는 데 드는 시간. 묶음이 세 번 이 안팎에서 섰다(12-29 · 12-30) */ export const NEED = 2,
  BOX = path.join(process.env.VILLAGE ?? fileURLToPath(new URL('../run', import.meta.url)), 'long'),
  file = (key) => path.join(BOX, key + '.json');
const had = (at) => (fs.existsSync(file(keyOf(at))) ? JSON.parse(fs.readFileSync(file(keyOf(at)), 'utf8')) : {});
// 그 커밋의 엔진으로 처음부터 이만큼을 못 산 땅들
export const lacks = (at, H = had(at)) => LAND_NAMES.filter((n) => !(H[n]?.hours >= NEED));
// 살기는 했는데 쉬기만 한 땅. 서지 않았다는 말이 아무것도 못 잰 말이다
export const idle = (at) => Object.entries(had(at)).filter(([, r]) => !(r.몸짓 > 0)).map(([n]) => n);
