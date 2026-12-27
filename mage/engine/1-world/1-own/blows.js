// 방금 난 부딪힘. 무엇의 어디를 어느 쪽으로 얼마나 세게 때렸나. 다침과 부서짐과 무너짐의 법칙이 그 초 안에 읽고 비운다. 초와 초 사이에는 비어 있다
// { on 맞은 것, p 세계의 점, dir 맞은 것이 밀리는 쪽, J 세기, P 밀어내는 힘(N·s), hard 때린 것의 단단함(Pa), by 때린 이, with 때린 것의 생김새, part 몸의 어디(정해졌으면) }
const freeze = (o) => {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    for (const k in o) freeze(o[k]);
    Object.freeze(o);
  }
  return o;
};
export const make = () => {
  let L = [];
  return {
    read: { all: () => L },
    can: {},
    do: {
      put: (o) => {
        L = [...L, freeze(structuredClone(o))];
      },
      clear: () => {
        L = [];
      },
    },
    rev: () => 0,
    save: () => L,
    load: (o) => {
      L = (o ?? []).map((x) => freeze(structuredClone(x)));
    },
  };
};
