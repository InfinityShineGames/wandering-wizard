// 부딪힌 것을 받는 땅과 물이 얼마나 비키나. 물인지 흙인지 모르고 단단함(Pa)과 빽빽함(kg/m³)과 깊이만 안다
// M 받는 것 { hard 비키기 시작하는 압력, dens, deep 그 깊이(m), stiff 눌렸다 돌아오는 뻣뻣함 }, 부딪힌 것 { J 세기, v 빠르기, foot 닿은 넓이(m²) }
const sqrt = Math.sqrt,
  G = 9.8,
  /* 밀려난 것 가운데 날아오르는 몫. 나머지는 옆으로 밀릴 뿐이다. 잠정 */ UP = 0.2;
// 이 빠르기로 들어오는 것을 버티는 압력(Pa). 앞의 것은 재질이 버티는 힘, 뒤의 것은 비켜 주느라 함께 움직여야 하는 무게다. 천천히 들어가는 물은 거의 안 버티고, 아주 빠르면 물도 살만큼 단단하다
export const stands = (M, v = 0) => M.hard + 0.5 * M.dens * v * v;
// 다 눌리거나 밀려날 때까지 삼키는 세기(J). 두께가 다하면 나머지는 그 밑의 것이 받는다
export const room = (M, { v, foot }) => stands(M, v) * foot * (M.deep ?? Infinity);
// { V 밀려난 부피(m³), J 여기서 삼킨 세기, flung 날아오른 무게(kg), far 날아가 떨어지는 데까지(m), stays 자국이 남나 }
export const parted = (M, { J, v, foot }) => {
  const p = stands(M, v),
    /* 살짝 눌린 것은 도로 펴진다. 버티는 압력까지 눌리며 품는 세기다 */ back = M.stiff ? ((M.hard * M.hard) / (2 * M.stiff)) * foot * sqrt(foot) : 0,
    V = Math.min(Math.max(0, J - back) / p, foot * (M.deep ?? Infinity)),
    /* 너비에 견준 빠르기(프루드 수). 천천히 들어가면 물은 옆으로 비킬 뿐 튀지 않는다 */ Fr = (v * v) / (G * sqrt(foot)),
    /* 들어온 힘 가운데 받는 것을 움직이는 데 간 몫만 날아오른다. 무른 물은 거의 다, 흙은 거의 없다 */ share = (((0.5 * M.dens * v * v) / p) * Fr) / (1 + Fr);
  return { V, J: V * p, flung: UP * share * M.dens * V, /* 물기둥과 구멍의 크기는 들어간 것의 너비 × 빠르기²을 따른다(D·Fr^½) */ far: sqrt((sqrt(foot) * v * v) / G), stays: M.hard > (M.dens * G * V) / foot };
};
// 고리로 퍼지는 물결의 높이(m). J 물에 남은 세기, r 거기까지, wide 물결 하나의 길이(m)
export const swell = (M, J, r, wide) => sqrt(J / (M.dens * G * 3.1416 * Math.max(r, wide) * wide));
