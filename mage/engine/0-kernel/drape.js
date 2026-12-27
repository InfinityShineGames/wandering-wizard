// 감싸고 깐다. 무르고 넓은 것이 몸을 얼마나 덮나, 덮은 것과 깔린 것이 열을 얼마나 막나, 깔린 것이 몸을 얼마나 고르게 받치나. 옷과 이불과 멍석을 모른다: 넓이와 두께와 재질의 수치만 받는다
const sqrt = Math.sqrt;
// 몸의 겉넓이(m²). 키와 무게에서(Mosteller 1987)
export const skinOf = (tall, kg) => sqrt((tall * 100 * kg) / 3600);
// 펴면 얼마나 넓은가(m²). ply 는 그 재질을 짠 한 겹의 두께(m)다. 한 겹으로 펴지지 않는 재질은 0
export const sheet = (vol, m) => (m.ply ? vol / m.ply : 0);
// 몸에 걸리려면 어깨 너비보다 넓어야 한다(m). r 몸의 반 굵기
export const shoulder = (r) => 2 * r;
/* 겉넓이의 이만큼을 넘으면 감기지 않고 뭉치로 남는다. 가장 긴 두루마기감이 5 ~ 6m²로 셋쯤이다. 잠정 */ const PILE = 4;
// 선 몸에 걸쳐지나: 제 무게에 몸보다 짧게 늘어지고(bends, Peirce 1930의 늘어지는 길이), 어깨를 넘어 걸릴 만큼 넓고, 뭉치가 아닐 만큼 적다
export const wraps = (area, m, r, skin) => (m.bends ?? Infinity) < r && sqrt(area) >= shoulder(r) && area <= PILE * skin;
// 여느 차림의 사람이 열을 막는 만큼(m²K/W): 옷 한 벌 1clo에 겉의 공기 0.7clo. 1clo = 0.155(Gagge 1941). 식는 빠르기는 이 차림에 맞춰져 있다
const WORN = 1.7 * 0.155,
  /* 덮은 것과 살 사이에 갇힌 공기(m²K/W). 0.4clo쯤. 잠정 */ AIR = 0.06;
// 덮은 것들 [{ area 덮을 수 있는 넓이, thick 두께, cond 열을 전하는 만큼, wet 0~1 }] 이 몸을 덮은 몫과 { cover, keep 식는 몫 0~1, damp 살에 닿은 젖은 것의 몫 }
export const cover = (L, skin) => {
  const all = L.reduce((s, x) => s + x.area, 0),
    c = Math.min(1, all / skin);
  if (!(c > 0)) return { cover: 0, keep: 1, damp: 0 };
  /* 겹친 만큼 두껍다. 젖은 것은 공기를 품지 못한다 */ const R = L.reduce((s, x) => s + ((x.area / all) * (x.thick / x.cond + AIR) * (1 - x.wet)) * Math.max(1, all / skin), 0);
  return { cover: c, keep: 1 - c + (c * WORN) / (WORN + R), damp: c * L.reduce((s, x) => s + (x.area / all) * x.wet, 0) };
};
// 누운 살 가운데 바닥에 닿은 몫 · 깔린 옷이 막는 만큼(1clo) · 밤새(네 시간) 스미는 열이 √(πt)에 견주는 만큼 · 여느 잠자리의 짚 요(5cm)가 막는 만큼. 잠정
const TOUCH = 0.3,
  UNDER = 0.155,
  NIGHT = 213,
  STRAW = 0.8;
// 깔린 것이 여느 잠자리보다 열을 얼마나 더 앗아 가나(겉으로 식는 것에 견준 몫). 얇으면 두께가, 두꺼우면 데워지는 빠르기(√(전함 × 무게 × 열))가 정한다
export const chills = ({ thick, m }) => {
  const k = m.cond ?? 1,
    R = Math.min(thick / k, NIGHT / sqrt(k * m.dens * (m.c ?? 1000)));
  return Math.max(0, TOUCH * ((UNDER + STRAW) / (UNDER + R) - 1));
};
// 살 밑의 핏줄이 막히는 누름(Pa). 32mmHg(Landis 1930) · 살이 눌려 들어가는 깊이(m) · 짚과 털은 두께의 이만큼까지 꺼진다. 잠정
const PRESS = 4300,
  FLESH = 0.015,
  SINK = 0.5,
  /* 길이 가운데 어깨와 엉덩이와 다리가 정말 닿는 몫. 잠정 */ PARTS = 0.5;
// 누운 몸이 얼마나 고르게 받쳐지나 0 ~ 1. 무르고 두꺼우면 넓게 닿아 덜 배긴다. 몸보다 좁으면 그만큼만 닿는다
// kg 무게, r 반 굵기, long 닿은 길이, wide 바닥의 너비, thick 겉 켜의 두께
export const eases = ({ kg, r, long, wide, thick, m }) => {
  const d = Math.min(r, FLESH + (m.soft ? SINK * thick : 0)),
    A = PARTS * long * Math.min(wide, 2 * sqrt(2 * r * d));
  return A > 0 ? Math.min(1, (PRESS * A) / (kg * 9.8)) : 0;
};
