import { world, man, grip, rest } from '../../engine/test/kit.js';
import { scene } from '../../engine/test/kit4.js';
import { load } from '../../engine/0-land/load.js';
const { known: K, truth: B } = load('river');
const out = (...a) => console.log(...a);
const tryit = (n, f) => { try { f(); } catch (e) { out(n, '오류', e.message.slice(0, 300), e.stack.split('\n').slice(1, 4).join('|')); } };
// 15. 같은 모양 · 같은 재질의 그릇. 이름에 적힌 「깨지는 세기」만 다르다. 같은 높이에서 떨어뜨린다
tryit('15', () => {
  for (const h of [0.5, 1, 2]) for (const cracks of [B.kinds.그릇.cracks, undefined]) {
    const s = scene([{ kind: '사발', at: { p: [0, 0, 0] } }], { more: { kinds: { 사발: K.kinds.그릇 }, truth: { 사발: { ...B.kinds.그릇, cracks } }, mats: B.mats } });
    s.run(1); const o = s.find('사발');
    s.bench.sub.submit([['things.move', o.k, 1, o.at, { p: [0, h, 0], q: [0, 0, 0, 1] }]], 0); s.run(8);
    out('15. 질그릇', h, 'm에서. 적힌 세기', cracks ?? '없음(재질에서 셈)', '→ 조각', s.T.all().filter((q) => q.kind === '사발').length, JSON.stringify(s.T.all().filter((q) => q.kind === '사발').map((q) => q.marks ?? 0)));
  }
});
// 16. 같은 모양의 통. 「담는다」 표시만 다르다. 물을 붓는다
tryit('16', () => {
  for (const holds of [10, undefined]) {
    const w = world([man(1, [0, 0, 0])], [{ kind: '통', at: { p: [0, 0, 0.5] } }, { kind: '속빈것', at: { p: [0.5, 0, 0.3] } }, { kind: '물', n: 5, at: { in: 0 } }], { 1: [[grip([0, 0, 0.5], '통'), { act: { do: 'join', how: 'lay', what: { hand: 0, in: '물' }, n: 4, to: holds ? { in: { p: [0.5, 0, 0.3], like: '속빈것' } } : { p: [0.5, 0.3, 0.3] } } }]] }, { more: { kinds: { 속빈것: { mat: '나무', ...(holds ? { holds, opens: 1 } : {}), parts: [{ block: [0, 0.01, 0], h: [0.12, 0.01, 0.12] }, ...[[0.11, 0, 0.01, 0.12], [-0.11, 0, 0.01, 0.12], [0, 0.11, 0.12, 0.01], [0, -0.11, 0.12, 0.01]].map(([x, z, a, b]) => ({ block: [x, 0.15, z], h: [a, 0.15, b] }))] } } } });
    w.run(30);
    out('16. 벽 넷과 바닥이 있는 통. 담는 표시', !!holds, '→ 물', JSON.stringify(w.show('물')), '땅의 물 kg', Math.round(w.own.ground.read.total() * 10) / 10);
  }
});
