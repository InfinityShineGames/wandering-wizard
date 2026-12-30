// 올의 셈. 가늘고 긴 올의 다발은 비틀면 서로 눌러 물려 한 가닥이 된다. 가닥의 굵기는 비튼 힘이, 버티는 힘은 올의 세기 · 굵기 · 물린 만큼이 정한다. 무엇의 올인지는 모른다
import { boxOf, cbrt, volumeOf } from './shape.js';
import { leaf } from './drape.js';
const sqrt = Math.sqrt,
  PI = 3.14159265;
// 꼰 가닥의 부피에서 올의 살이 차지하는 몫. 풀을 꼰 끈의 빽빽함(500 ÷ 1500). 옛 자료의 끈
export const PACK = 1 / 3;
const /* 비비는 손이 움직이는 빠르기(m/s). 잠정 */ PACE = 0.4,
  /* 올이 가닥의 축과 이루는 기울기(탄젠트 30도). 손으로 꼰 끈 */ LEAN = 0.577,
  /* 비튼 일 가운데 꼬임으로 남는 몫. 놓을 때마다 도로 풀린다. 억새 1kg에 24kJ이던 옛 자료에 맞췄다. 잠정 */ STAYS = 0.032;
// 온 모양의 가장 긴 쪽(m). 몇 조각으로 적었든 어디로 돌려 적었든 같다
export const stretch = (parts) => {
  const B = parts.map(boxOf);
  return Math.max(
    ...B.flatMap((o) =>
      [o.u, o.v, o.w].map((x) => {
        const S = B.map((b) => [x[0] * b.c[0] + x[1] * b.c[1] + x[2] * b.c[2], [b.u, b.v, b.w].reduce((s, y, i) => s + Math.abs(x[0] * y[0] + x[1] * y[1] + x[2] * y[2]) * b.h[i], 0)]);
        return Math.max(...S.map(([c, e]) => c + e)) - Math.min(...S.map(([c, e]) => c - e));
      }),
    ),
  );
};
// 당기면 비스듬한 올이 안쪽을 누르고, 눌린 만큼 이웃과 문질려 당기는 힘을 이어 받는다. 올 하나가 다 이어 받는 데 드는 길이가 제 길이보다 짧으면 물리고, 길면 빠져나온다. 올들이 평균으로 이어 받은 몫 0 ~ 1
// 한 올의 균형에서 손으로 푼 것이다: 문지름 × 누름(당기는 힘 × 기울기의 사인 제곱 ÷ 2) × 둘레 × 길이 = 당기는 힘 × 넓이. L 올의 길이, d 올의 굵기(m), rub 올끼리의 문질림
const bites = ({ L, d, rub }) => {
  const x = (d / 2) * (1 + LEAN * LEAN) / (rub * LEAN * LEAN * L);
  return x < 0.5 ? 1 - x : 0.25 / x;
};
// 힘 F(N)로 비비면 다발이 어떤 가닥이 되나 { r 가닥의 반지름(m), long 다 꼬면 몇 m, J 다 꼬는 데 드는 일, L 올의 길이, held 올이 물린 몫 }. 비트는 힘이 올이 버티는 만큼까지만 굵게 꼬인다. V 올의 살(m³), L 올의 길이(m), d 올의 굵기(m). r 을 주면 그 굵기로
export const twine = ({ V, L, d, shear, rub }, { F, r }) => {
  if (!(V > 0 && L > 0)) return null;
  const s = Math.min(V / (L * PI), r === undefined ? (3 * F) / (PI * shear) : r * r * PACK),
    long = V / (PI * s);
  return { r: sqrt(s / PACK), long, J: (long * ((s * PI * shear) / 3) * LEAN) / STAYS, L, held: bites({ L, d, rub }) };
};
// 올이 한 장으로 이어져 있나: 올뿐인 것이 판으로 서 있거나 겹겹이 접히려면 올이 서로 얽혀야 한다. 다발은 접으면 흩어진다
export const knit = (parts) => parts.length > 0 && parts.every((p) => p.plate || p.layers);
// 이것 하나를 끈으로 쓰면 { r 가닥의 반지름(m), long 길이(m), N 가닥이 끊기는 힘 }. f 모양과 무게(things.form), m 재질, per 그 모양 하나에 든 수, d 올의 굵기, rub 올끼리의 문질림. 올이 없거나 흐르는 것이면 null
// spun { t 꼬던 가닥(twine), part 그 가운데 꼬인 몫 }. 다발은 한쪽 끝에서부터 꼬여 나온다. 꼬인 데까지가 가닥이고 나머지는 아직 물리지 않은 올이다
export const strand = (f, m, { per = 1, d, rub, spun } = {}) => {
  const y = m.yarn;
  if (!y || f.flows) return null;
  const V = f.kg / (m.pile?.solid ?? m.dens) /* 올의 살만 친 부피 */,
    P = f.parts.find((p) => p.cord),
    all = (f.parts.reduce((s, p) => s + volumeOf({ ...p, fill: 1 }), 0) || 0) / per,
    of = (r, long, V, held) => ({ r, long, N: long > 0 ? (V / long) * y.pull * held : 0 });
  /* 꼰 것은 부피를 굵기로 나누면 길이다 */ if (P) {
    if (!(P.lay > 0 && d > 0)) throw new Error('꼰 것에 올의 길이(lay)나 굵기(grain)가 없다');
    return of(P.cord, all / (PI * P.cord * P.cord), V, bites({ L: P.lay, d, rub }));
  }
  /* 한 장으로 이어진 것은 펴서 돌돌 만 것으로 친다. 올은 다 물려 있다 */ if (knit(f.parts)) return ((l) => of(sqrt(V / PACK / l / PI), l, V, 1))(sqrt(leaf(f.parts).A));
  return spun ? of(spun.t.r, spun.t.long * spun.part, V * spun.part, spun.t.held) : of(sqrt(all / stretch(f.parts) / PI), 0, 0, 0);
};
// 이어서 비비는 힘(N). W 손이 이어 내는 일
export const rubs = (W) => W / PACE;
// 다 꼰 가닥을 사린 모양. 옛 자료의 끈과 같은 생김새의 덩이. V 올의 살(m³), L 올의 길이
export const coil = (V, r, m, L) => {
  const a = cbrt(V / PACK / 2.856);
  return [{ block: [0, 0.357 * a, 0], h: [a, 0.357 * a, a], cord: Math.round(r * 1e5) / 1e5, lay: Math.round(L * 1e4) / 1e4, fill: ((m.pile?.solid ?? m.dens) * PACK) / m.dens }];
};
