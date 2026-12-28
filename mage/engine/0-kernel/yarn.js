// 올의 셈. 가늘고 긴 올의 다발은 비틀면 서로 눌러 물려 한 가닥이 된다. 가닥의 굵기는 비튼 힘이, 버티는 힘은 올의 세기 · 굵기 · 물린 만큼이 정한다. 무엇의 올인지는 모른다
import { boxOf, cbrt, volumeOf } from './shape.js';
import { sheet } from './drape.js';
const sqrt = Math.sqrt,
  PI = 3.14159265;
// 꼰 가닥의 부피에서 올의 살이 차지하는 몫. 풀을 꼰 끈의 빽빽함(500 ÷ 1500). 옛 자료의 끈
export const PACK = 1 / 3;
const /* 물리지 않은 올은 당기면 서로 미끄러져 빠진다. 그 끊기는 힘의 이만큼. 옛 자료의 억새(한 번에 20N쯤)에서. 잠정 */ LOOSE = 0.005,
  /* 감은 끈 한 번은 가닥 하나가 끊기는 힘의 이만큼까지 버틴다: 매듭에서 꺾이고 미끄러진다. 옛 판의 끈(굵기 12mm)이 한 번에 170N이던 것에 맞췄다. 잠정 */ GRIPS = 0.1735,
  /* 비비는 손이 움직이는 빠르기(m/s). 잠정 */ RUB = 0.4,
  /* 올이 가닥의 축과 이루는 기울기(탄젠트 30도). 손으로 꼰 끈 */ LEAN = 0.577,
  /* 비튼 일 가운데 꼬임으로 남는 몫. 놓을 때마다 도로 풀린다. 억새 1kg에 24kJ이던 옛 자료에 맞췄다. 잠정 */ STAYS = 0.032,
  /* 올이 제 굵기의 이만큼은 길어야 서로 물린다. 잠정 */ SLIM = 20;
// 이것 하나를 끈으로 쓰면 { r 가닥의 반지름(m), long 길이(m), N 한 번 감은 것이 버티는 힘 }. f 모양과 무게(things.form), m 재질, per 그 모양 하나에 든 수. 올이 없거나 흐르는 것이면 null
export const strand = (f, m, per = 1) => {
  const y = m.yarn;
  if (!y || f.flows) return null;
  const V = f.kg / (m.pile?.solid ?? m.dens) /* 올의 살만 친 부피 */,
    P = f.parts.find((p) => p.cord),
    all = f.parts.reduce((s, p) => s + volumeOf({ ...p, fill: 1 }), 0) / per,
    /* 꼰 것은 적힌 굵기로 길이를 안다. 짠 것은 펴서 돌돌 만 것이고, 다발은 제 긴 쪽이다 */ long = P ? (P.rod ? 2 * boxOf(P).h[1] : all / (PI * P.cord * P.cord)) : m.ply ? sqrt(sheet(f.kg / m.dens, m)) : 2 * Math.max(...f.parts.flatMap((p) => boxOf(p).h));
  return { r: P ? P.cord : sqrt((m.ply ? V / PACK : all) / long / PI), long, N: (V / long) * y.pull * (P || m.ply ? 1 : LOOSE) * GRIPS };
};
// 힘 F(N)로 비비면 다발이 어떤 가닥이 되나 { r 가닥의 반지름, long, J 다 꼬는 데 드는 일 }. 비트는 힘이 올이 버티는 만큼까지만 굵게 꼬인다. V 올의 살(m³), L 올의 길이(m), d 올의 굵기(m). r 을 주면 그 굵기로. 짧은 부스러기는 안 꼬인다
export const twine = ({ V, L, d, shear }, { F, r }) => {
  if (!(V > 0) || L < SLIM * d) return null;
  const s = Math.min(V / (L * PI), r === undefined ? (3 * F) / (PI * shear) : r * r * PACK),
    long = V / (PI * s);
  return { r: sqrt(s / PACK), long, J: (long * ((s * PI * shear) / 3) * LEAN) / STAYS };
};
// 이어서 비비는 힘(N). W 손이 이어 내는 일
export const rubs = (W) => W / RUB;
// 다 꼰 가닥을 사린 모양. 옛 자료의 끈과 같은 생김새의 덩이. V 올의 살(m³)
export const coil = (V, r, m) => {
  const a = cbrt(V / PACK / 2.856);
  return [{ block: [0, 0.357 * a, 0], h: [a, 0.357 * a, a], cord: Math.round(r * 1e5) / 1e5, fill: ((m.pile?.solid ?? m.dens) * PACK) / m.dens }];
};
