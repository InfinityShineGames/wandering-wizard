// 일어난 일의 기록. 화면과 시험만 읽는다. 법칙도 마음도 이것을 못 받는다
// 보는 쪽이 가져가면 비운다. 아무도 안 가져가도 끝없이 늘지 않게 오래된 것부터 버린다
const MOST = 20000;
export const make = () => {
  let L = [];
  return {
    read: { lines: () => L },
    can: {},
    do: {
      line: (o) => {
        L.push(o);
        if (L.length > MOST) L = L.slice(MOST / 2);
      },
      take: () => {
        const G = L;
        L = [];
        return G;
      },
    },
    rev: () => 0,
    save: () => [],
    load: () => {
      L = [];
    },
  };
};
