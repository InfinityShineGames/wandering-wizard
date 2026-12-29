// 검토 77. 한낮 지붕 밑에서 볕이 드는 데와 안 드는 데에 돌과 자는 이가 있고, 지붕 밑에서 널을 밀며 일어선다. 저장해 잇는다(지붕의 그늘은 첫 셈 앞에는 비어 있다). node scenes/77/under.mjs
import { scene } from '../../engine/test/kit4.js';
import { man, rest, pose } from '../../engine/test/kit.js';
import { load } from '../../engine/0-land/load.js';
import { same } from '../74/same.mjs';
const { known: K, truth: B } = load('brook'), kinds = { 마: K.kinds.마, 납작돌: { mat: '돌', parts: [{ block: [0, 0.01, 0], h: [0.15, 0.01, 0.15] }] }, 널: { mat: '나무', parts: [{ block: [0, 0.01, 0], h: [0.5, 0.01, 0.15] }] }, 지붕틀: { mat: '돌', parts: [{ block: [0, 2.2, 0], h: [3, 0.05, 3] }, ...[[-2.9, -2.9], [2.9, -2.9], [-2.9, 2.9], [2.9, 2.9]].map(([x, z]) => ({ block: [x, 1.1, z], h: [0.05, 1.05, 0.05] }))] } };
const make = (saved) => scene([{ kind: '납작돌', at: { p: [0.5, 0, 1.4] } }, { kind: '납작돌', at: { p: [5, 0, 0] } }, { kind: '마', n: 3, at: { p: [2.9, 0, 0.4] } }, { kind: '지붕틀', at: { p: [0, 0, 0] } }, { kind: '널', at: { p: [-1, 0.281, 0] } }], { saved, sky: { sun: 1, wind: 1 }, people: [man(1, [-1, 0, 0], { dir: [0, 1], at: { pose: 'lie' }, clad: [{ kind: '옷' }] })], plans: { 1: [[rest(63), pose('stand'), rest(1e6)]] }, more: { kinds, truth: { 마: B.kinds.마 }, top: { start: 12 * 3600 } } });
same('지붕 밑', make, { at: [1, 59, 60, 61, 64, 65, 119, 121], len: 130, step: 1 });
