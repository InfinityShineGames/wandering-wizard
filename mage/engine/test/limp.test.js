// 무름과 트임. 물건에 적힌 표시가 아니라 뻣뻣함 · 두께 · 틈 · 모양에서 갈려 나오나
import './line.js';
import test from 'node:test';
import ok from 'node:assert/strict';
import { load, LAND_NAMES } from '../0-land/load.js';
import { cushions, droops } from '../0-kernel/drape.js';
import { drains } from '../0-kernel/seep.js';
import { hollow } from '../0-kernel/hollow.js';
import { moved } from '../0-kernel/shape.js';
import { scene } from './kit4.js';
import { yard, live } from './yard.js';
import { tub, world, man, grip, rest } from './kit.js';
const M = load('brook').truth.mats;
test('늘어지는 길이는 뻣뻣함과 두께에서 갈린다. 같은 천도 겹치면 덜 접히고, 얇은 껍질은 널보다 잘 휜다', () => {
  const cloth = [1, 2, 8, 27].map((n) => droops(M.천, n * M.천.ply));
  for (let i = 1; i < 4; i++) ok.ok(cloth[i] > 1.3 * cloth[i - 1], String(cloth));
  ok.ok(cloth[0] < 0.03 && droops(M.마른풀, 0.04) < 0.2 && droops(M.살, 0.02) < 0.2, String(cloth));
  ok.ok(droops(M.나무, 0.001) < 0.2 * droops(M.나무, 0.03) && droops(M.나무, 0.03) > 3);
  /* 젖은 흙은 마른 흙보다 먼저 처진다 */ ok.ok(droops(M.흙, 0.02, { wet: 1 }) < 0.8 * droops(M.흙, 0.02));
});
test('사람의 누름에 꺼지는 몫과 물이 새는 빠르기도 재질의 수에서 이어져 갈린다', () => {
  const soft = ['천', '마른풀', '꼰풀', '살', '흙', '나무', '돌'].map((k) => cushions(M[k]));
  for (let i = 1; i < soft.length; i++) ok.ok(soft[i] <= soft[i - 1], String(soft));
  ok.ok(soft[1] === 1 && soft[2] < 0.3 && soft[5] < 0.01, String(soft));
  const leaks = ['마른풀', '천', '흙', '나무'].map((k) => drains(M[k]));
  ok.ok(leaks[0] > leaks[1] && leaks[1] > 50 * leaks[2] && leaks[2] > 0 && leaks[3] === 0, String(leaks));
});
test('담은 물은 벽의 틈만큼 샌다. 촘촘히 짠 자루는 더디고 나무통은 안 샌다', () => {
  const left = (m) => {
    const w = scene([{ kind: '자루', at: { p: [0, 0, 0] } }, { kind: '물', n: 5, at: { in: 0 } }], { sky: '맑음', more: { mats: { 감: m }, kinds: { 자루: { mat: '감', parts: tub([0.15, 0.15, 0.15], 0.002) } } } });
    w.run(60);
    ok.ok(w.even() < 1e-6);
    return w.T.all().filter((o) => o.kind === '물' && o.at.in !== undefined).reduce((s, o) => s + o.n, 0);
  };
  const [loose, tight, wood] = [M.천, { ...M.천, mesh: 0.000004 }, M.나무].map(left);
  ok.ok(loose < 0.5 && tight > 1 && tight < 4.99 && wood > 4.9, JSON.stringify([loose, tight, wood]));
});
test('위로 트인 속은 모양에서 나온다. 엎은 통과 뚜껑 덮은 통에는 손이 안 들어간다', () => {
  const wide = (h, q = [0, 0, 0, 1]) => hollow(h.map((b) => moved(b, [0, 0, 0], q)))?.wide ?? 0,
    form = (lid) => {
      const w = scene([{ kind: '통', at: { p: [0, 0, 0] } }], { sky: '맑음', more: { kinds: { 통: { mat: '나무', parts: tub([0.15, 0.15, 0.15], 0.01, lid) } } } });
      return w.T.formOf('통').boxes;
    };
  ok.ok(wide(form()) > 0.2 && wide(form(), [1, 0, 0, 0]) < 0.03 && wide(form(1)) < 0.03);
});
test('날은 재질의 이름을 가리지 않는다. 같은 칼에 천과 밀랍은 곧 갈리고 나무는 오래 걸리고 돌은 안 갈린다', () => {
  const knife = load('sky').known.kinds.칼.edge,
    halves = (mat, sec) => {
      const w = world([man(1, [0, 0, 0.6], { dir: [0, -1] })], [{ kind: '토막', at: { p: [0, 0, 0] } }, { kind: '손칼', at: { p: [0.4, 0, 0.6] } }], { 1: [[rest(2), grip([0.4, 0, 0.6], '손칼'), { act: { do: 'force', with: { hand: 0 }, on: { p: [0, 0, 0], like: '토막', at: [0, 0.04, 0] }, dir: [0, -1, 0], size: 1 }, for: 3600 }, rest(9999)]] }, { more: { mats: M, kinds: { 토막: { mat, parts: [{ block: [0, 0.02, 0], h: [0.2, 0.02, 0.02] }] }, 손칼: { mat: '쇠', edge: knife, parts: [{ block: [0, 0.01, 0], h: [0.1, 0.002, 0.012] }] } } } });
      w.run(sec);
      return w.T.all().filter((o) => o.kind === '토막').length;
    };
  ok.deepEqual([halves('천', 120), halves('밀랍', 120), halves('나무', 120), halves('돌', 300)], [2, 2, 1, 1]);
});
test('어느 땅의 자료에도 무르다 · 트였다 · 늘어진다는 표시가 없다', () => {
  for (const n of LAND_NAMES) {
    const { known, truth } = load(n);
    for (const T of [known.kinds, truth.kinds, truth.mats]) for (const k in T) for (const f of ['soft', 'opens', 'drapes']) ok.equal(T[k][f], undefined, `${n} ${k} ${f}`);
  }
});
test('가지에 달린 것도 물에 잠기면 젖는다. 물낯 위에 달린 것은 마른 채다', () => {
  const wet = (hangs, y) => {
    const w = live(yard('brook', { water: [-2, -1, 0, 1, 2, 3, 4].flatMap((x) => [-2, -1, 0, 1, 2].map((z) => [x / 2, z / 2, 60])), first: [{ kind: '덤불', at: { p: [0, 0, 0] } }, { kind: '산열매', n: 1, at: { ...(hangs ? { twig: 0 } : {}), p: [1, y, 0] } }], plants: [{ kind: '덤불', of: 0, p: [0, 0, 0], bears: ['산열매'] }] }), { plans: {} });
    w.run(600);
    return w.all('산열매')[0].s.wet ?? 0;
  };
  const [up, down, over] = [wet(1, -0.3), wet(0, -0.3), wet(1, 0.5)];
  ok.ok(up > 0.05 && down > 0.05 && over < 0.01, JSON.stringify([up, down, over]));
});
test('옆에 놓인 것은 덮은 것이 아니다. 위에 걸친 넓은 천만 옆으로 늘어져 가린다', () => {
  const hides = (kind, p) => {
    const w = scene([{ kind: '낮은 돌', at: { p: [0, 0, 0] } }, { kind, at: { p } }], { sky: '맑음', more: { kinds: { '낮은 돌': { mat: '돌', parts: [{ block: [0, 0.02, 0], h: [0.05, 0.02, 0.05] }] }, 마: load('brook').known.kinds.마, 천: { mat: '천', parts: [{ block: [0, 0.001, 0], h: [0.4, 0.001, 0.4] }] }, 널: { mat: '나무', parts: [{ block: [0, 0.01, 0], h: [0.4, 0.01, 0.4] }] } } } });
    return w.bench.from.cloak.gather(w.k ? w.T.all().find((o) => o.kind === '낮은 돌').k : 0, 0, 0.5, 0, 0.01).drape.length;
  };
  ok.deepEqual([hides('마', [0.3, 0, 0]), hides('천', [0.7, 0.04, 0]), hides('천', [0, 0.04, 0])], [0, 0, 1]);
});
