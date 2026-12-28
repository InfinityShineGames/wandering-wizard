// 어림. 사람은 양을 그대로 알지 못하고, 어긋나는 만큼 넓은 구간으로 안다. 보는 법칙과, 알던 것이 그 구간에 드는지 묻는 마음이 함께 쓴다
// 구간의 비율은 모두에게 같고 재는 자(unit)는 저마다의 몸이다. 구간의 끝은 자의 몇 배인가로만 정해진다
/* 어림이 본디 어긋나는 몫. 점 10 ~ 80개를 보고 말한 답이 0.23 만큼 흩어진다(Revkin 외 2008) */ export const BLUR = 0.23;
/* 세지 않고도 아는 수. 평균 4.4(같은 글) */ export const FEW = 4;
// 구간의 비율. 다섯 결이고, 거친 결의 끝은 고운 결의 끝이기도 하다: 거칠게 본 것과 곱게 본 것이 서로 어긋나지 않는다. 2의 넷째 제곱근 · 제곱근 · 2 · 4 · 16
const RATIO = [1.189207115002721, 1.4142135623730951, 2, 4, 16];
// 어긋나는 몫 w 에 맞는 결 1 ~ 5. 두 끝이 가운데에서 w 만큼 떨어진 구간(1 + w) ÷ (1 - w)보다 곱지 않다
export const grain = (w) => 1 + Math.min(RATIO.length - 1, RATIO.filter((q) => (q - 1) / (q + 1) < w).length);
/* 코앞에서 보거나 쥐어 본 것을 가르는 결(본디 어긋나는 만큼의 결). 이보다 거칠게 본 것에만 결을 적는다 */ export const PLAIN = grain(BLUR);
// 두 까닭으로 어긋나는 몫을 함께: 눈에 맺힌 크기가 겨우 보일 크기의 clear 배면 그만큼 더 어긋난다. keen 은 눈이 밝은 만큼
export const blur = (clear = Infinity, keen = 1) => Math.sqrt((BLUR / keen) * (BLUR / keen) + 1 / (clear * clear));
// x 가 드는 구간의 가운데(비율로). 끝은 자의 비율 곱절들이고, 위 끝은 구간에 든다. 없는 것은 없는 것이다
export const gist = (x, unit, g) => {
  if (!(x > 0)) return x < 0 ? -gist(-x, unit, g) : 0;
  const q = RATIO[g - 1],
    v = x / unit;
  let hi = 1;
  while (hi < v) hi *= q;
  while (hi / q >= v) hi /= q;
  return (hi / Math.sqrt(q)) * unit;
};
// 제 몸의 느낌 0 ~ 100. 견딜 수 있는 끝까지를 한 줄로 놓고 짚게 하면 13쯤 달라야 달라진 줄 알고, 그 폭은 약할 때나 셀 때나 같다(아픔을 짚은 것: Todd 외 1996 · Kelly 2001). 여덟 칸으로 둔다
// 첫 칸의 반에 못 미치면 못 느끼고, 끝 칸의 반을 넘으면 더는 못 견디는 것으로 느낀다
const STEP = 12.5;
export const feel = (x) => Math.round(Math.max(0, Math.min(100, x)) / STEP) * STEP;
/* 셈의 끝자리와 둥글린 만큼 */ const EDGE = 1.02;
// 결 g 로 now 라고 본 것이, 알던 old 를 품나. 품으면 알던 것을 그대로 둔다
export const holds = (old, now, g) => {
  if (!(now > 0) || !(old > 0)) return now < 0 && old < 0 ? holds(-old, -now, g) : old === now;
  const r = Math.sqrt(RATIO[g - 1]) * EDGE;
  return old <= now * r && old >= now / r;
};
// 그 구간의 작은 끝. 틀림없이 그만큼은 되나를 물을 때
export const least = (x, g) => x / Math.sqrt(RATIO[g - 1]);
// 몇 개인가. 하나하나가 눈에 띄면(each) 넷까지는 그대로 알고, 그 위와 못 가르는 것은 부피로 어림한다. vol 하나의 부피, unit 제 몸의 한 배(같은 단위)
// 베어 먹던 하나는 남은 몫을 어림한다
export const count = (n, vol, unit, g, each) => {
  const f = n - Math.floor(n),
    part = f < 1e-6 ? 0 : gist(f, 1, g);
  if (n <= FEW && (each || n <= 1)) return Math.floor(n) + part;
  const v = Math.round(gist(n * vol, unit, g) / vol);
  return each ? Math.max(FEW + 1, v) : Math.max(1, v);
};
