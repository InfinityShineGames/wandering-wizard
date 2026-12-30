// A15: 멈추는 힘은 지닌 것에도 간다. node scenes/A15/load.mjs   돌단 끝에서 한 발 내려선다. 지닌 것: 업힌 이, 안은 아이, 등에 진 달걀, 쥔 그릇, 담긴 달걀
import { scene } from '../../engine/test/kit4.js';
import { load as land } from '../../engine/0-land/load.js';
import { man, rest, carry } from '../../engine/test/kit.js';
const L = land('river');
const block = (mat, h) => ({ mat, parts: [{ block: [0, h[1], 0], h }] }), r = (v, n = 1) => Math.round(v * 10 ** n) / 10 ** n;
export const down = (name, H, { who = {}, two, arms, inHand, onBack, basket } = {}) => {
  const kinds = { 단: block('돌', [0.6, H / 2, 0.6]) , 달걀: L.known.kinds.달걀, 솥: L.known.kinds.솥 };
  const me = man(1, [0, H, 0], { ...who, ...(inHand ? { hand: [inHand] } : {}) }), P = two ? [me, man(2, [0, H, 0.35], two)] : [me];
  let w; try { w = scene([{ kind: '단', at: { p: [0, 0, 0] } }, ...(onBack ? [{ ...onBack, at: { p: [0.3, H, 0.3] } }] : [])], { sky: '맑음', people: P, plans: { 1: [[rest(2), ...(two ? [arms ? { act: { do: 'join', how: 'grip', what: { p: [0, H, 0.35], face: 2 } } } : carry({ p: [0, H, 0.35], face: 2 }), rest(1)] : []), { act: { do: 'pose', pose: 'stand', at: [1, 0, 0] } }, rest(1e5)]] }, more: { kinds, mats: L.truth.mats, truth: { 달걀: L.truth.kinds.달걀, 솥: L.truth.kinds.솥 } } }); } catch (e) { return console.log(name, '못 세움', e.message.slice(0, 200)); }
  const mv = (o, at) => w.bench.sub.submit([['things.move', o.k, o.n, o.at, at]], 0, '지닌다');
  if (onBack) mv(w.find(onBack.kind), { back: w.k(1) });
  if (basket) w.own.things.do.gain({ kind: '달걀', n: 1, s: {} }, { in: w.find(inHand.kind).k }, 9001);
  w.run(20);
  const show = (k) => JSON.stringify(Object.fromEntries(Object.entries(w.own.bodies.read.of(w.k(k)).wounds).filter(([, v]) => v > 0.05).map(([p, v]) => [p, r(v)])));
  console.log(name.padEnd(34), show(1), two ? '| 지닌 이 ' + show(2) : '', '|', w.T.all().filter((o) => !['단', '사람', '옷'].includes(o.kind)).map((o) => o.kind + (o.marks ? JSON.stringify(o.marks) : ' 성함')).join(', '));
};
if (process.argv[1].endsWith('load.mjs')) {
  const kid = { age: 6, tall: 1.1, kg: 18, strong: 3 };
  for (const H of [0.7, 1.6, 2.2, 2.6, 3, 3.5, 5]) { down(`혼자 ${H}m`, H); down(`어른을 업고 ${H}m`, H, { two: {} }); down(`아이를 업고 ${H}m`, H, { two: kid }); down(`그릇을 쥐고 ${H}m`, H, { inHand: { kind: '그릇' } }); }
  for (const H of [0.7, 1.2, 1.4, 1.6, 2, 2.6]) { const egg = { kind: '달걀' }; down(`달걀을 쥐고 ${H}m`, H, { inHand: egg }); down(`달걀을 등에 지고 ${H}m`, H, { onBack: egg }); down(`바구니에 달걀을 담아 쥐고 ${H}m`, H, { inHand: { kind: '바구니' }, basket: 1 }); down(`질그릇 솥을 쥐고 ${H}m`, H, { inHand: { kind: '솥' } }); down(`아이를 안고 ${H}m`, H, { two: kid, arms: 1 }); }
  down('자는 어른을 업고 2.6m', 2.6, { two: { body: { sleepy: 95, asleep: 1 } } }); down('거인(504kg)이 어른을 업고 2.6m', 2.6, { who: { tall: 3.4, kg: 504, strong: 48 }, two: {} }); down('힘 1/10 이 아이를 업고 2.6m', 2.6, { who: { strong: 1.2 }, two: kid });
}
