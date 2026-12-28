// 검토 34(44번)가 남기는 짝. engine/test/ 로 옮길 때 '../engine/test/' 를 './' 로 바꾼다. 넷 다 지금 떨어진다
import test from 'node:test';
import ok from 'node:assert/strict';
import { man, rest } from '../../engine/test/kit.js';
import { scene } from '../../engine/test/kit4.js';
import { dim, eve, tale } from '../../engine/test/lives.js';
const grip = (p, like) => ({ act: { do: 'join', how: 'grip', what: { p, like }, n: 1 } }),
  /* 마른 옷 위에 물을 n kg 쏟는다 */ pour = (n, cloth = 1) => {
    const w = scene([{ kind: '양동이', at: { p: [-1, 0, 0.3] } }, { kind: '물', n: 5, at: { in: 0 } }, ...(cloth ? [{ kind: '옷', at: { p: [0.4, 0, 0] } }] : [])], { people: [man(1, [-0.5, 0, 0], { dir: [1, 0] })], plans: { 1: [[grip([-1, 0, 0.3], '양동이'), { act: { do: 'join', how: 'lay', what: { hand: 0, in: '물' }, n, to: { p: [0.4, 0.1, 0] } } }, rest(50)]] } });
    w.run(60);
    return w;
  },
  /* 하늘에는 이제 이름이 없다. 어두운 하늘의 줄을 지각이 준 빛으로 고른다. 한 줄도 못 바꾸면 아무것도 안 재는 시험이 된다 */ chill = (l) => {
    const L = dim(l).map((r) => r.l.find((x) => x.what === 'cold')).filter(Boolean);
    if (!L.length) throw new Error('추운 밤의 줄이 하나도 없다. 이 시험은 아무것도 안 잰다');
    for (const c of L) c.rate = 6;
  },
  by = { bed: [-0.3, 0, -1.5] };
test('옷이 다 머금을 만큼만 쏟아도 세계가 멈추지 않는다', () => {
  for (const n of [0.05, 0.2, 0.5]) {
    ok.doesNotThrow(() => pour(n), `${n}kg`);
    ok.ok(pour(n).even() < 1e-6);
  }
});
test('적게 쏟으면 덜 젖고 많이 쏟으면 더 젖는다', () => {
  const wet = [0.1, 0.4, 2].map((n) => pour(n).find('옷').s.wet ?? 0);
  ok.ok(wet[0] > 0 && wet[0] < wet[1] && wet[1] < wet[2], String(wet));
});
test('불 곁의 잠자리에서 나뭇가지와 재를 번갈아 쥐지 않는다', () => {
  const n = tale(eve(chill, by)).n;
  ok.ok((n['grip:재'] ?? 0) <= 4 && (n['grip:나뭇가지'] ?? 0) <= 10, JSON.stringify(n));
});
test('제가 방금 놓은 나뭇가지가 있는 자리에 또 놓으려 하지 않는다', () => {
  const w = eve(chill, by),
    bad = w.did(1).filter((d) => d.act.how === 'lay' && d.act.to?.p && d.no && !d.cut);
  ok.deepEqual(bad.map((d) => d.act.to.p), []);
});
