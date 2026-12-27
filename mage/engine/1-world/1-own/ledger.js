// 일어난 일의 기록. 화면과 시험만 읽는다. 법칙도 마음도 이것을 못 받는다
export const make = () => {
  let L = [];
  return {
    read: { lines: () => L },
    can: {},
    do: { line: (o) => L.push(o) },
    rev: () => 0,
    save: () => [],
    load: () => {
      L = [];
    },
  };
};
