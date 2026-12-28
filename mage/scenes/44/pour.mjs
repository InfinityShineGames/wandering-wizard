// 마른 옷 위에 물을 조금 쏟는다: 옷이 다 머금으면 쏟은 물이 없어지는데 또 없애려다 세계가 멈춘다
import { scene } from '../../engine/test/kit4.js';
import { man, rest } from '../../engine/test/kit.js';
const grip = (p, like) => ({ act: { do: 'join', how: 'grip', what: { p, like }, n: 1 } });
for (const [n, cloth] of [[0.05, 1], [0.2, 1], [0.5, 1], [1, 1], [4, 1], [0.2, 0]]) {
  let w; try {
    w = scene([{ kind: '양동이', at: { p: [-1, 0, 0.3] }}, { kind: '물', n: 5, at: { in: 0 } }, ...(cloth ? [{ kind: '옷', at: { p: [0.4, 0, 0] } }] : [])], { people: [man(1, [-0.5, 0, 0], { dir: [1, 0] })], plans: { 1: [[grip([-1, 0, 0.3], '양동이'), { act: { do: 'join', how: 'lay', what: { hand: 0, in: '물' }, n, to: { p: [0.4, 0.1, 0] } } }, rest(50)]] } });
    w.run(60);
    console.log(n, 'kg', cloth ? '옷 위' : '맨땅', '멀쩡', '옷 젖음', w.find('옷')?.s.wet);
  } catch (e) { console.log(n, 'kg', cloth ? '옷 위' : '맨땅', '멈춤:', e.message.slice(0, 80), e.stack.split('\n').slice(1, 6).map((s) => s.trim().split('/').slice(-1)[0]).join(' < ')); }
}
