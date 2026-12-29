// 산 몸은 성분의 그릇이다. 먹고 마신 것은 몸에 남거나 똥오줌과 숨과 땀으로 나가고, 몸무게는 남은 것을 더한 값이다. 배고픔은 당이 빈 만큼, 목마름은 물이 모자란 만큼이고 따로 적지 않는다
// 어느 성분이 무엇을 하는지는 몸의 재질이 말한다(L { sap 물 · fuel 태우는 것 · store 쌓아 두는 것 · meat 힘을 내는 것 · dross 살을 태우고 남는 것, … }). 여기서는 양만 센다
import { points } from './body.js';
import { size } from './gut.js';
import { KCAL, LUNG } from './toil.js';
import { latent } from './steam.js';
const /* 콩팥은 찌꺼기 1kg 을 적어도 물 이만큼(kg)에 녹여 내보낸다: 가장 진한 오줌 1L 에 요소 36g(1200mOsm 의 반). 남는 물은 그대로 나간다. 교과서의 값을 기억으로 적음. 잠정 */ BRINE = 28,
  /* 넘치는 물을 한 분에 이만큼까지 거른다(kg, 60kg 어른). 콩팥이 가장 많이 거르는 것이 한 시간에 1L 남짓이다. 몸이 쓰는 빠르기를 따른다. 교과서의 값을 기억으로 적음. 잠정 */ POURS = 0.016,
  /* 숨과 살로 스며 나가는 물의 온도(도) */ SKIN = 34,
  /* 몸이 하루에 새로 짓는 살이 성한 때 살의 몇 몫인가. 가만히 있는 어른의 힘살이 한 시간에 0.05 ~ 0.07%씩 새로 지어진다(PMC4725426, H가 찾음). 모자란 것 없는 몸의 값이다. 잠정 */ BUILDS = 0.015;
const cl = (x, a, b) => Math.max(a, Math.min(b, x));
// 여느 살(of)에서 기름의 몫만 그 몸집의 것으로 바꾼다. 몸무게와 키와 나이와 성별에서 기름을 짐작하는 식(Deurenberg 1991)을 기억으로 적음. 잠정
export const fatOf = ({ kg, tall, age, sex }) => {
  const b = kg / (tall * tall),
    m = sex === 'm' ? 1 : 0;
  return cl((age < 16 ? 1.51 * b - 0.7 * age - 3.6 * m + 1.4 : 1.2 * b + 0.23 * age - 10.8 * m - 5.4) / 100, 0.04, 0.5);
};
// 처음의 몸 { 성분: 몫 }. 배고픈 만큼 당이, 목마른 만큼 물이 덜 들어 있고, 그만큼 가볍다
export const born = (of, L, q) => {
  const P = points(q.kg),
    sugar = 100 / P.kcal / L.kcal / q.kg,
    fat = fatOf(q),
    rest = (1 - fat - sugar) / (1 - (of[L.store] ?? 0) - (of[L.fuel] ?? 0)),
    out = Object.fromEntries(Object.entries(of).map(([n, x]) => [n, x * rest]));
  out[L.store] = fat;
  out[L.fuel] = sugar * (1 - (q.hunger ?? 0) / 100);
  out[L.sap] -= (q.thirst ?? 0) / P.L / q.kg;
  return out;
};
// 지닌 것 A { water, fuel, store, meat }(kg)와 몸무게에서 { hunger, thirst 0 ~ 100, over 넘치는 물(kg), lost 모자란 물이 몸무게에서 차지하는 몫 }. wet 살 1kg 에 딸린 물(kg)
export const lacks = (A, kg, L) => {
  const P = points(kg),
    dry = L.wet * A.meat - A.water;
  return { hunger: cl(100 - A.fuel * L.kcal * P.kcal, 0, 100), thirst: cl(dry * P.L, 0, 100), over: Math.max(0, -dry), lost: Math.max(0, dry) / kg };
};
// sec 초 동안 새로 지을 수 있는 살(kg). full 성한 때의 살. 가장 모자란 것이 끝을 정한다: 굶주리거나 바싹 마른 몸은 못 짓는다
// 여윈 살이 도로 붙는 것도 상한 데가 아무는 것(73-6)도 같은 식이다. 상한 데는 full 자리에 그 부위의 성한 때 살을 넣는다
export const builds = (full, { hunger, thirst }, sec) => ((full * BUILDS * sec) / 86400) * Math.min(1 - hunger / 100, 1 - thirst / 100);
// sec 초 동안 먹고 태운 뒤의 몸. A 지닌 것, J 태운 것, got { kcal 삭은 기운, meat 삭은 살감(kg), dross 거기서 나오는 찌꺼기(kg), water 든 물(kg) }, full 다 자란 살(kg), kg 몸무게
// → { D 성분마다 달라진 kg, waste 똥오줌으로 갈 { dross, water }, air 숨과 살로 스며 나간 물(kg) }
// 태우는 것은 당 하나이고, 당이 빈 만큼 기름과 살이 지닌 기운의 몫대로 헐려 당을 채운다. 넘치는 기운은 기름이 된다. 든 살감은 준 살부터, 지을 수 있는 만큼(builds)만 채우고 나머지는 태운다
export const lives = (A, J, got, full, kg, sec, L) => {
  const cap = 100 / points(kg).kcal / L.kcal,
    grown = Math.min(got.meat, Math.max(0, full - A.meat), builds(full, lacks(A, kg, L), sec)),
    part = got.meat > 0 ? grown / got.meat : 0,
    burn = J / KCAL,
    E = [A.store * L.rich, A.meat * L.lean],
    all = E[0] + E[1];
  let fuel = A.fuel * L.kcal + got.kcal - grown * L.lean - burn,
    owed = burn * cl(1 - A.fuel / cap, 0, 1);
  /* 당이 바닥나면 모자란 만큼을 마저 헌다 */ owed = Math.min(all, Math.max(owed, -fuel));
  fuel += owed;
  const eaten = all > 0 ? (owed * E[1]) / all / L.lean : 0,
    spare = Math.max(0, fuel - cap * L.kcal),
    D = { fuel: (fuel - spare) / L.kcal - A.fuel, store: spare / L.rich - (all > 0 ? (owed * E[0]) / all / L.rich : 0), meat: grown - eaten },
    dross = got.dross * (1 - part) + eaten * L.dregs,
    air = (J * LUNG) / latent(SKIN),
    water = A.water + got.water - air - dross * BRINE,
    over = Math.max(0, Math.min((POURS * size(kg) * sec) / 60, water - L.wet * (A.meat + D.meat)));
  D.water = water - over - A.water;
  return { D, waste: { dross, water: dross * BRINE + over }, air };
};
// 몸이 가장 힘껏 들이쉬는 숨이 성한 때의 몇 몫인가 0 ~ 1. 살이 줄면 가슴을 넓힐 힘이 모자라고, 물이 줄면 숨을 나를 피가 모자란다
export const draws = (meat, lost, L) => (Math.max(0, meat - L.chest) / (1 - L.chest)) * Math.max(0, 1 - lost / L.blood);
