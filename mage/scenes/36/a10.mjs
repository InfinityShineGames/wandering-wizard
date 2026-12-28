// 지금 마음이 받는 값만으로 「무엇을 하니 무엇이 달라지더라」를 뽑을 수 있나. 엔진은 안 고친다
import { man, rest, grip, go, lay } from '../../engine/test/kit.js';
import { scene, ground } from '../../engine/test/kit4.js';
const pour = (p, n = 6) => ({ act: { do: 'join', how: 'lay', what: { hand: 0, in: '물' }, n, to: { p } } });
const pool = ground((x, z) => (x > 3 ? -30 : 0), (x, z) => (x > 3 ? 30 : 0));
const s = scene([{ kind: '짚단', at: { p: [0, 0, 0] } }, { kind: '양동이', at: { p: [1.6, 0, 0.6] } }], { ground: pool, light: [['짚단']], people: [man(1, [1.6, 0, 0], { dir: [-1, 0] }), man(2, [1.2, 0, -2.4], { dir: [0, 1] })], plans: { 1: [[rest(2)], [grip([1.6, 0, 0.6], '양동이')], [go([2.7, 0, 0])], [{ act: { do: 'join', how: 'lay', what: { p: [3.25, 0, 0.25], like: '물' }, n: 6, to: { in: { hand: 0 } } } }], [go([0.95, 0, 0])], [pour([0, 0.3, 0])], [rest(5)], [rest(500)]], 2: Array(60).fill([rest(2)]) } });
// 둘러보기는 대역 마음이 청할 때만 온다. kit 의 look 을 켤 수 없어 초마다 스스로 청하지 못하므로, 겉모습은 닿은 초마다 세계에서 같은 함수로 뽑지 않고 둘러본 것만 쓴다
s.run(90);
for (const k of [1, 2]) {
  const V = s.log[k];
  console.log(k === 1 ? '한 사람' : '본 사람', '| 닿은 것', V.filter((v) => !v.floor).length, '번, 둘러본 것', V.filter((v) => v.floor).length, '번');
  for (const v of V) { const d = (v.did ?? []).map((q) => (q.how ?? q.act.do) + (q.no ? '✗' : '')), h = (v.happened ?? []).map((q) => JSON.stringify(q).slice(0, 170)); if ((d.length && k === 1) || h.length) console.log('  ', v.t - 36000, d.join(), JSON.stringify(v.self.hands.map((o) => [o.like, o.in?.map((i) => i.like + i.n)])), h.join(' ')); }
}
console.log('불', s.fires().length, '양동이', JSON.stringify(s.show('물')));
