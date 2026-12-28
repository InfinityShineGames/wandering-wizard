// 자라기는 볕을 보나: 같은 가벼운 지붕, 밤만 이어지는 땅은 못 만들어 덮은 것과 안 덮은 것만. 옷 두 벌은 이름만 다르다
import { scene, say, man, rest, grip, wear } from './k.mjs';
import { load } from '../../engine/0-land/load.js';
const { truth: B, known: K } = load('brook');
const { use, ...k } = K.kinds.옷;
for (const n of ['옷', '옷나']) {
  const w = scene([{ kind: n, at: { p: [0.4, 0, 0.3] } }], { people: [man(1, [0, 0, 0])], plans: { 1: [[grip([0.4, 0.05, 0.3], n), wear(0)], [rest(1e6)]] }, more: { kinds: { 옷나: k }, truth: { 옷나: B.kinds.옷 } } });
  w.run(40); say('입기', n, JSON.stringify(w.show(n)));
}
for (const n of ['양동이', '양동이나']) {
  const { holds, opens, ...q } = K.kinds.양동이;
  const w = scene([{ kind: '그릇', at: { p: [0.5, 0, 0] } }, { kind: '국', n: 0.4, at: { in: 0 } }, { kind: n, at: { p: [-0.5, 0, 0] } }], { people: [man(1, [0, 0, 0])], plans: { 1: [[grip([0.5, 0.05, 0], '그릇'), { act: { do: 'join', how: 'lay', what: { hand: 0, in: '국' }, to: { p: [-0.5, 0.2, 0] } } }], [rest(1e6)]] }, more: { kinds: { 양동이나: q }, truth: { 양동이나: B.kinds.양동이 } } });
  w.run(60); say('붓기', n, JSON.stringify(w.show('국')), JSON.stringify(w.did(1).map((d) => [d.do, d.how, d.fail ?? d.got])).slice(0, 200));
}
