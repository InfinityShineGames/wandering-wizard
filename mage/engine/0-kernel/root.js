// 어느 기계에서나 끝자리까지 같은 로그. 네 번 제곱근을 씌워 1 가까이로 보낸 뒤 이어 더한다
export const ln = (x) => {
  const y = Math.sqrt(Math.sqrt(Math.sqrt(Math.sqrt(x)))),
    t = (y - 1) / (y + 1),
    q = t * t;
  return 32 * t * (1 + q * (1 / 3 + q * (1 / 5 + q * (1 / 7 + q / 9))));
};
