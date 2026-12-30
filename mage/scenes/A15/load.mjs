// A15: 멈추는 힘은 지닌 것에도 간다. node scenes/A15/load.mjs   돌단 끝에서 한 발 내려선다. 지닌 것: 업힌 이, 안은 아이, 등에 진 달걀, 쥔 그릇, 담긴 달걀
import { scene } from '../../engine/test/kit4.js';
import { man, rest, carry } from '../../engine/test/kit.js';
const block = (mat, h) => ({ mat, parts: [{ block: [0, h[1], 0], h }] }), r = (v, n = 1) => Math.round(v * 10 ** n) / 10 ** n;
export const down = (name, H, { who = {}, two, inHand, onBack, load = [] } = {}) => {
  const kinds = { 단: block('돌', [0.6, H / 2, 0.6]), 달걀: { mat: '껍데기', parts: [{ block: [0, 0.028, 0], h: [0.022, 0.028, 0.022] }] } };
  const me = man(1, [0, H, 0], { ...who, ...(inHand ? { hand: [inHand] } : {}), ...(onBack ? { back: onBack } : {}) }), P = two ? [me, man(2, [0, H, 0.35], two)] : [me];
  let w; try { w = scene([{ kind: '단', at: { p: [0, 0, 0] } }, ...load], { sky: '맑음', people: P, plans: { 1: [[rest(2), ...(two ? [carry({ p: [0, H, 0.35], face: 2 }), rest(1)] : []), { act: { do: 'pose', pose: 'stand', at: [1, 0, 0] } }, rest(1e5)]] }, more: { kinds } }); } catch (e) { return console.log(name, '못 세움', e.message.slice(0, 200)); }
  w.run(20);
  const show = (k) => JSON.stringify(Object.fromEntries(Object.entries(w.own.bodies.read.of(w.k(k)).wounds).filter(([, v]) => v > 0.05).map(([p, v]) => [p, r(v)])));
  console.log(name.padEnd(34), show(1), two ? '| 지닌 이 ' + show(2) : '', '|', w.T.all().filter((o) => !['단', '사람', '옷'].includes(o.kind)).map((o) => o.kind + (o.marks ? JSON.stringify(o.marks) : ' 성함')).join(', '));
};
if (process.argv[1].endsWith('load.mjs')) {
  const kid = { age: 6, tall: 1.1, kg: 18, strong: 3 };
  for (const H of [0.7, 1.6, 2.2, 2.6, 3, 3.5, 5]) { down(`혼자 ${H}m`, H); down(`어른을 업고 ${H}m`, H, { two: {} }); down(`아이를 업고 ${H}m`, H, { two: kid }); down(`그릇을 쥐고 ${H}m`, H, { inHand: { kind: '그릇' } }); }
  down('자는 어른을 업고 2.6m', 2.6, { two: { body: { sleepy: 95, asleep: 1 } } }); down('거인(504kg)이 어른을 업고 2.6m', 2.6, { who: { tall: 3.4, kg: 504, strong: 48 }, two: {} }); down('힘 1/10 이 아이를 업고 2.6m', 2.6, { who: { strong: 1.2 }, two: kid });
}
