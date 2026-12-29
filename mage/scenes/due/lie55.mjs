// 55-4 의 나머지: 55cm 물에 눕혔다 놓은 사람이 셋째 분까지 어디서 무엇을 하나. node scenes/due/lie55.mjs
import * as KIT from './kit.mjs';
import { pose, rest } from '../../engine/test/kit.js';
const { place } = KIT;
const w = place({ h: 12, water: 1, who: { p: [2, -0.6, 0] }, sky: { air: { day: 24, night: 24 } }, force: [[pose('lie'), rest(20)]] });
let last = '';
for (let i = 3; i <= 240; i += 3) { w.run(3); const m = w.mind(1), k = w.k(1), b = w.own.bodies.read.of(k), g = b.hands ?? {}; const s = `${w.T.pose(k)} ${w.at(1).map((v) => v.toFixed(2))} 앎 ${m.deep} 몸 ${b.told.deep ?? '-'} 숨 ${Math.round(m.self.g.breath)} 할일 ${m.why ?? ''} ${JSON.stringify(g.act ?? null).slice(0, 80)} ${b.feet ? '걷는중' : ''}`; if (s !== last) console.log(i + '초', s); last = s; }
