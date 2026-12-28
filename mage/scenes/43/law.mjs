// 합쳐진 법칙의 짝: 부딪힘 · 담기 · 대기
import { world, man, land, lay, grip, gulp, pose, rest, force, drop, kinds, tub, give } from '../../engine/test/kit.js';
import { scene, ground } from '../../engine/test/kit4.js';
const T = (f) => { try { return JSON.stringify(f()); } catch (e) { return 'ERR ' + String(e.stack).slice(0, 260); } };
// 1. 잔을 상 끝에서 떨어뜨리기: 높이를 조금씩 바꿔 남는 물
console.log('떨어뜨린 통의 물', [0.1, 0.2, 0.3, 0.4, 0.6, 0.8, 1, 1.5, 2, 3].map((h) => T(() => { const w = world([], [{ kind: '통', at: { p: [0, h, 0] } }], {}, { more: {} }); w.run(5); return w.show('통'); })).join(' '));
// 2. 든 물통을 놓으면 얼마나 쏟나
const pail = (n, h) => { const w = world([man(1, [0, 0, 0])], [{ kind: '통', at: { p: [0, 0, 0.5] } }, { kind: '물', n, at: { in: 0 } }], { 1: [[grip([0, 0, 0.5], '통'), rest(2), drop(0), rest(5)]] }); w.run(30); return [w.show('통'), w.show('물'), w.own.ground.read.total?.()]; };
for (const n of [2, 5, 8, 9.9]) console.log('놓은 통', n, T(() => pail(n)));
// 3. 기울인 채로 담기
// 4. 콩: 온전한 것 붓기
const beans = (kg) => { const w = world([man(1, [0, 0, 0])], [{ kind: '잔', at: { p: [0.2, 0, 0.5] } }, { kind: '통', at: { p: [-0.2, 0, 0.5] } }, { kind: '콩', n: kg, at: { in: 0 } }], { 1: [[grip([0.2, 0, 0.5], '잔'), { act: { do: 'join', how: 'lay', what: { p: [0.2, 0, 0.5], like: '콩' }, to: { in: { p: [-0.2, 0, 0.5], like: '통' } } } }, rest(3)]] }); w.run(40); return [w.did(1).map((d) => [d.act.how ?? d.act.do, d.no ? 1 : 0, d.n]), w.show('콩')]; };
for (const n of [3, 20]) console.log('콩 붓기', n, T(() => beans(n)));
