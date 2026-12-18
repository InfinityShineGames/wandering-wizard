// 수학 바탕 — 엔진 모든 층이 쓴다. DOM · 시계 · 난수를 모른다.
export const PI = Math.PI;
export const S2 = Math.SQRT1_2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const hypot = Math.hypot;
/** 각도 a에서 b로 t만큼(짧은 쪽으로) */
export function lerpAng(a, b, t) { const d = ((b - a + PI * 3) % (PI * 2)) - PI; return a + d * t; }
/** 수를 n자리로 줄인다(사건 · 장면 기대값을 짧게 — 틀: 기본 3자리) */
export const round = (v, n = 3) => { const k = 10 ** n; return Math.round(v * k) / k; };
