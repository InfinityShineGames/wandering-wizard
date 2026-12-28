// 처음 사람들의 피. 자료에 성격이 적힌 사람은 그것을 타고난 것으로 치고, 안 적힌 칸은 부모에게서 물려받는다
// 어떤 칸이 있는지는 자료가 정한다. 여기서는 칸의 이름을 모른다
import { first, pass, show } from '../0-kernel/gene.js';
// faces 의 kids 에는 손주도 적혀 있다. 다른 어버이의 어버이인 사람은 뺀다
export const parents = (F, i) => ((L) => L.filter((k) => !L.some((q) => F[k].kids.includes(q))))(F.flatMap((f, k) => (f.kids?.includes(i) ? [k] : [])));
// people 세울 사람들, F 얼굴들(kids 가 얼굴의 번호를 가리킨다), all 그 땅의 온 사람들(얼굴의 차례대로). 누가 누구인지는 놓인 차례가 아니라 face 로 안다
// 몇만 골라 세워도 부모는 그 땅의 부모다. 사람마다 { genes: { 칸: [값, 값] }, nature: { 칸: 드러난 값 } }
export const make = (people, F = [], all = []) => {
  const WHO = new Map([...all.map((q, i) => [q.face ?? i, q]), ...people.map((q, i) => [q.face ?? i, q])]),
    names = [...new Set([...WHO.values()].flatMap((q) => Object.keys(q.nature ?? {})))],
    of = new Map();
  const at = (k) => {
    if (of.has(k)) return of.get(k);
    const q = WHO.get(k),
      P = parents(F, k).filter((p) => p !== k && WHO.has(p)),
      G = Object.fromEntries(
        names.flatMap((n) => {
          const v = q.nature?.[n];
          if (v !== undefined) return [[n, first(v, q.key, n)]];
          const L = P.map((p) => at(p)[n]).filter(Boolean);
          return L.length ? [[n, pass(L[0], L[1] ?? null, q.key, n)]] : [];
        }),
      );
    of.set(k, G);
    return G;
  };
  return people.map((q, i) => ((G) => ({ genes: G, nature: Object.fromEntries(Object.entries(G).map(([n, g]) => [n, show(g)])) }))(at(q.face ?? i)));
};
