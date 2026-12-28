// 방금 난 부딪힘. 무엇의 어디를 어느 쪽으로 얼마나 세게 때렸나. 다침과 부서짐과 무너짐의 법칙이 그 초 안에 읽고 비운다. 초와 초 사이에는 비어 있다
// { on 맞은 것, p 세계의 점, dir 맞은 것이 밀리는 쪽, J 세기, P 밀어내는 힘(N·s), E 한 데가 삼켜야 하는 세기(둘 가운데 물러나는 것과 나눠 닿은 것을 뺀 것), round 때린 것의 둥근 반지름(m), back 휘두른 것이 도로 받은 것, hard 때린 것의 단단함(Pa), by 때린 이, with 때린 것의 생김새, part 몸의 어디(정해졌으면) }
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
      // 한 번 부딪혀 친 쪽과 맞은 쪽이 받은 것을 함께 적는다. pair 는 그 한 번
      put: (...sides) => {
        const pair = L.length;
        L = [...L, ...sides.map((o) => freeze({ ...structuredClone(o), pair }))];
      },
      // k 가 부러지며 다 삼킨 것. i 를 주면 그 부딪힘에서 left 몫만 남긴다: 흙이 먼저 먹은 만큼은 친 것도 맞은 것도 다시 쓰지 않는다
      spend: (k, i, left) => {
        L = i === undefined ? L.filter((b) => b.on !== k) : L.map((b) => (b.pair === L[i].pair ? freeze({ ...b, J: b.J * left, P: b.P * Math.sqrt(left), E: (b.E ?? b.J) * left }) : b));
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
