// 처음 사람들의 피. 자료에 성격이 적힌 사람은 그것을 타고난 것으로 치고, 안 적힌 칸은 부모에게서 물려받는다
// 어떤 칸이 있는지는 자료가 정한다. 여기서는 칸의 이름을 모른다
import { first, pass, show } from '../0-kernel/gene.js';
// faces 의 kids 에는 손주도 적혀 있다. 다른 어버이의 어버이인 사람은 뺀다
export const parents = (F, i) => ((L) => L.filter((k) => !L.some((q) => F[k].kids.includes(q))))(F.flatMap((f, k) => (f.kids?.includes(i) ? [k] : [])));
// 사람마다 { genes: { 칸: [값, 값] }, nature: { 칸: 드러난 값 } }
export const make = (people, F = []) => {
  const names = [...new Set(people.flatMap((q) => Object.keys(q.nature ?? {})))],
    of = people.map(() => null),
    at = (i) => (of[i] ??= (() => {
        const q = people[i],
          P = parents(F, q.face ?? i).filter((k) => people[k] && k !== i),
          G = Object.fromEntries(
            names.flatMap((n) => {
              const v = q.nature?.[n];
              if (v !== undefined) return [[n, first(v, q.key, n)]];
              const L = P.map((k) => at(k)[n]).filter(Boolean);
              return L.length ? [[n, pass(L[0], L[1] ?? null, q.key, n)]] : [];
            }),
          );
        return G;
      })());
  return people.map((_, i) => ((G) => ({ genes: G, nature: Object.fromEntries(Object.entries(G).map(([n, g]) => [n, show(g)])) }))(at(i)));
};
