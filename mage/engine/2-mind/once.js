// 한 번 고르는 동안 거듭 묻는 것을 한 번만 센다. 기억이 바뀌면 비운다. 외운 것이라 저장하지 않는다
const MEMO = new WeakMap();
export const once = (m, what, f) => {
  const o = MEMO.get(m) ?? MEMO.set(m, {}).get(m);
  return (o[what] ??= { v: f() }).v;
};
export const forget = (m) => MEMO.delete(m);
