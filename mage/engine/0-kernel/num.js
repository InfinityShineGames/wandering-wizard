// 셈. 더하고 빼고 곱하고 나누고 제곱근만 쓴다: 어느 기계에서 돌려도 끝자리까지 같다. 2의 거듭제곱 · e의 거듭제곱 · 자연로그 · 제곱 · 사인
const LN2 = 0.6931471805599453,
  PI = 3.141592653589793;
/* 반 바퀴(라디안) */ export const HALFTURN = PI;
// 2의 x 제곱. 정수 몫은 곱해서, 나머지(-1/2 ~ 1/2)는 e 의 거듭제곱의 급수로
export const twice = (x) => {
  if (!(x > -1000)) return 0;
  const n = Math.round(Math.min(1000, x)),
    f = (Math.min(1000, x) - n) * LN2;
  let v = 1;
  for (let i = 13; i > 0; i--) v = 1 + (v * f) / i;
  let p = 2;
  for (let i = Math.abs(n); i > 0; i = Math.floor(i / 2)) {
    if (i % 2) v = n > 0 ? v * p : v / p;
    p *= p;
  }
  return v;
};
export const exp = (x) => twice(x / LN2);
// 자연로그. 0 이하는 끝없이 작다
export const ln = (v) => {
  if (!(v > 0)) return -Infinity;
  if (v === Infinity) return v;
  let n = 0,
    m = v;
  for (; m > 1.4142135623730951; m /= 2) n++;
  for (; m < 0.7071067811865476; m *= 2) n--;
  const x = (m - 1) / (m + 1),
    y = x * x;
  let s = 0;
  for (let i = 21; i > 0; i -= 2) s = 1 / i + y * s;
  return n * LN2 + 2 * x * s;
};
// a 의 b 제곱(a 는 0보다 크거나 같다)
export const pow = (a, b) => (a > 0 ? exp(b * ln(a)) : b === 0 ? 1 : 0);
// 사인. x 라디안
export const sin = (x) => {
  const t = x - 2 * PI * Math.round(x / (2 * PI)),
    /* 끝에 가까우면 접어서 */ u = t > PI / 2 ? PI - t : t < -PI / 2 ? -PI - t : t,
    y = u * u;
  let s = 0;
  for (let i = 19; i > 1; i -= 2) s = -(y * (1 + s)) / (i * (i - 1));
  return u * (1 + s);
};
export const cos = (x) => sin(x + PI / 2);
