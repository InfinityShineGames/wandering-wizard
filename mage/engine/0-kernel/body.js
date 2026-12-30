// 몸의 모양. 자세마다 몸이 차지하는 막대. 키(m)와 무게(kg)만 안다. 자세가 달라져도 무게는 같다
import { boxOf, volumeOf } from './shape.js';
// 앉은키: 몸통과 머리가 키에서 차지하는 몫. 나머지가 다리다. 잠정
const TRUNK = 0.52;
// 밑면은 늘 0이다: 몸의 자리는 발밑이나 엉덩이 밑이고, 떨어지면 거기까지 닿는다. 키 1에 대한 몫. 잠정
// 굵기는 키와 무게가 정하는 부피에서 나온다: 막대의 부피는 길이 × 굵기²이므로 여느 어른(63kg · 1.7m)의 √(무게 ÷ 키)배다. 닮은 꼴로 크면 키에 비례한다. 무게를 모르고 키만 보이면 닮은 꼴로 친다
const stout = (tall, kg = 63 * (tall / 1.7) * (tall / 1.7) * (tall / 1.7)) => Math.sqrt((kg / 63) / (tall / 1.7));
// h 키, w 굵기의 배
const FORM = {
  stand: (h, w) => ({ rod: [[0, 0, 0], [0, h, 0]], r: 0.17 * w }),
  sit: (h, w) => ({ rod: [[0, 0, 0], [0, TRUNK * h, 0]], r: 0.2 * w }),
  kneel: (h, w) => ({ rod: [[0, 0, 0], [0, 0.7 * h, 0]], r: 0.2 * w }),
  crawl: (h, w) => ({ rod: [[0, 0.2 * w, -0.35 * h], [0, 0.2 * w, 0.35 * h]], r: 0.2 * w }),
  lie: (h, w) => ({ rod: [[0, 0.14 * w, -0.5 * h], [0, 0.14 * w, 0.5 * h]], r: 0.14 * w }),
};
// 몸통 밑에 곧추세운 다리의 길이(m). s 몸의 모양. 앉거나 누운 몸은 몸통이 바닥에 닿아 0이고, 굽혀 선 몸은 그만큼 짧다
export const legs = (s, tall) => Math.max(0, Math.abs(s.rod[1][1] - s.rod[0][1]) - TRUNK * tall);
// 한 걸음에 오르내리는 높이는 다리 길이의 이 몫이다. 손을 안 짚고 오를 수 있는 끝이 다리의 0.88(Warren 1984의 층계, 기억으로 적음)이고 여느 걸음은 그 반쯤이다. 키 1.7m가 0.37m. 잠정
const RISER = 0.45;
export const stepOf = (tall) => RISER * (1 - TRUNK) * tall;
// 두 다리가 온몸의 무게에서 차지하는 몫(Dempster 1955의 한 다리 0.161, 기억으로 적음)
const THIGHS = 0.322;
// p 에 선 몸 s 의 다리가 어떤 것의 상자들 All 을 비켜 딛나. 다리가 벌어지는 둘레 안에 있는 조각만 본다. 몸통에 안 닿게 낮은 것이면 둘 가운데 하나로 된다
// 두 다리 사이에 둔다: 다리는 제 길이만큼까지 벌리고, 벌린 다리 사이는 위로 갈수록 좁다. 물건은 가장 좁은 쪽으로 든다
// 곁에 둔다: 몸의 가운데 밑에 다리 하나 디딜 데가 남는다. 다리가 없으면(앉거나 누움) 어느 쪽도 안 된다
const ROUND = Array.from({ length: 8 }, (_, i) => ((a) => [(1 - a * a) / (1 + a * a), (2 * a) / (1 + a * a)])(i / 4 - 0.75));
export const astride = (s, tall, All, p) => {
  const leg = legs(s, tall),
    B = leg > 0 ? All.filter((b) => [0, 2].every((i) => Math.abs(b.c[i] - p[i]) - b.e[i] < leg / 2)) : [];
  if (!B.length) return false;
  const high = Math.max(...B.map((b) => b.c[1] + b.e[1])) - p[1],
    /* 다리 하나의 반 굵기: 두 다리의 부피를 그 길이로 나눈 것 */ thick = Math.sqrt((THIGHS * volumeOf(s)) / 2 / ((1 - TRUNK) * tall) / 3.14159265),
    /* 벌린 다리가 만나는 높이 */ top = leg * Math.sqrt(0.75),
    /* 그 쪽으로 [몸의 가운데에서 잰 처음, 끝] */ S = B.map((b) => ROUND.map(([x, z]) => ((c, r) => [c - r, c + r])(x * (b.c[0] - p[0]) + z * (b.c[2] - p[2]), b.h[0] * Math.abs(x * b.u[0] + z * b.u[2]) + b.h[1] * Math.abs(x * b.v[0] + z * b.v[2]) + b.h[2] * Math.abs(x * b.w[0] + z * b.w[2])))),
    wide = Math.min(...ROUND.map((_, i) => Math.max(...S.map((q) => q[i][1])) - Math.min(...S.map((q) => q[i][0])))),
    /* 가운데에서 가장 가까운 조각까지 */ off = Math.min(...S.map((L) => Math.max(...L.map(([a, b]) => Math.max(a, -b)))));
  return high <= leg && (off >= thick || leg * (1 - high / top) - 2 * thick >= wide);
};
// 일어서거나 앉거나 누우며 옮겨 갈 수 있는 거리(m). 침대 하나를 넘어 내려서는 만큼. 잠정
export const SHIFT = 1.25;
// 자세를 바꾸는 데 드는 초. 잠정
export const TAKES = (pose) => (pose === 'lie' ? 3 : 2);
// 자세마다 입의 높이. 키에 대한 몫. 이보다 깊이 잠기면 숨을 못 쉰다. 잠정
export const MOUTH = { stand: 0.9, sit: 0.42, kneel: 0.58, crawl: 0.22, lie: 0.1 };
// 떠 있는 몸이 숨을 쉬려고 물 밖에 내놓는 몫: 머리와 목. 온몸의 8%(Dempster 1955의 잰 값) · 물을 누르는 손과 발의 한쪽 면이 온몸의 겉에서 차지하는 몫: 두 손 5%, 두 발 7%의 절반(Lund · Browder 1944). 둘 다 기억으로 적음. 잠정
export const HEAD = 0.08,
  PADDLE = 0.06;
// 허파에 든 숨이 온몸의 부피에서 차지하는 몫. 가만히 숨 쉬는 어른의 허파에 남는 3L 를 70L 로 나눈 것(생리학 교과서의 값을 기억으로 적음. 잠정). 살의 빽빽함은 이 숨까지 넣은 값이고, 물속에서 숨이 다하면 그만큼 물이 찬다
export const CHEST = 0.04;
// 떠서 버티다 이만큼 지치면 허우적거리는 것이 겉으로 보인다. 잠정
export const FLAIL = 85;
/* 속이 이만큼을 넘으면 겉에 보이는 것 { 겉모습: [느낌, 넘는 값] }. 보는 쪽도 제 몸이 그럴 때 이랬으니 저이도 그만큼은 그러리라 여긴다. 떨림의 55 는 2-law/sense/eyes.js 에도 적혀 있다. 잠정 */
export const SIGNS = { thin: ['hunger', 80], shivers: ['cold', 55], ill: ['sick', 45] };
// 숨. 몸이 지닌 산소는 몸무게를 따르고, 태우는 만큼 준다. 못 들이는 동안 그만큼 모자라고, 트이면 풀린다
// 1kg이 숨을 안 쉬고 태울 수 있는 힘(kcal). 산소로 18mL쯤이다: 허파와 피와 살에 지닌 1.5L(70kg) 가운데 쓸 수 있는 만큼(생리학 교과서의 값을 기억으로 적음. 잠정). 가만히 깨어 있는 63kg이 네 분을 버틴다
const AIR = 0.087;
// 여느 어른이 있는 힘껏 들이쉬면 가만히 있을 때의 열 곱절을 들인다(최대 산소 섭취 10 MET 안팎)
export const GASP = 10;
// 여느 공기에 든 산소의 몫 · 이보다 적으면 가만히 있는 데 쓸 만큼도 못 들인다. 10% 밑에서 정신을 잃고 4 ~ 6%면 40초 안에 쓰러진다(미국 화학안전위원회 2003의 질소 질식 자료)
export const O2 = 0.21;
const FAINTS = 0.1;
// 한 시간에 kcal 를 태우는 kg 의 몸이 1초에 { lack 막혔을 때 모자라 가는 만큼, fill 산소가 o2 만큼 든 공기에 트였을 때 달라지는 만큼. 0보다 작으면 풀린다 }. 0 ~ 100 은 제 몸이 지닌 산소의 몫이다. 가벼운 몸은 제 무게에 견주어 많이 태워 빨리 모자란다
// draws 성한 몸이 가장 힘껏 들이쉬는 숨의 몇 몫까지 들이쉬나(0-kernel/flesh.js)
export const breathes = (kg, kcal, o2 = O2, draws = 1) => ((v) => ({ lack: v, fill: (1 - draws * (1 + ((GASP - 1) * (o2 - FAINTS)) / (O2 - FAINTS))) * v }))((100 * kcal) / 3600 / (AIR * kg));
// gasp { v 모자란 만큼, t 그때, r 1초에 느는 만큼, then 앞으로 바뀔 때마다 [때, 그때부터의 r] }. 바뀌는 때를 적으므로 언제 물어도 같다
// → { v 그때 모자란 만큼, r 그때의 빠르기, hurt 그사이 막혀서 상한 만큼 0 ~ 1 }. 상하는 것은 모자란 만큼의 제곱으로 끝에서 빨라지고, 트인다고 되돌아오지 않는다
export const breath = (gasp, t) => {
  let { v, r, t: a } = gasp,
    hurt = 0;
  for (const [b, q] of [...(gasp.then ?? []).filter((x) => x[0] < t), [t, null]]) {
    const w = Math.max(0, Math.min(100, v + r * (b - a)));
    if (w > v) hurt += (w * w - v * v) / 1e4;
    v = w;
    a = b;
    if (q !== null) r = q;
  }
  return { v, r, hurt };
};
// 가만히 있는 어른은 한 분에 열넷쯤 숨 쉰다 · 산소 1L로 5kcal를 태우고, 그 1L를 얻으려고 공기 25L를 들이쉰다(생리학 교과서의 값을 기억으로 적음. 잠정)
const PACE = 14,
  DRAWN = 25 / 5;
/* 숨과 숨 사이(초) */ export const BETWEEN = 60 / PACE;
// 한 시간에 kcal 를 태우는 몸의 앞가슴과 배에서 한 숨에 달라지는 겉의 크기(m). 들인 공기만큼 몸통(키의 0.3)이 부풀어 옆에서 본 넓이가 달라지고, 그 넓이의 한 변이다. 63kg · 1.7m가 가만히 있으면 3cm쯤
export const heaves = (kcal, tall) => Math.sqrt((kcal * DRAWN) / 60 / PACE / 1000 / (0.3 * tall));
// 배에 들어가는 양(L). 60kg 어른이 2L, 몸무게를 따른다. 잠정
export const bellyOf = (kg) => kg / 30;
// 몸이 지닌 기운과 물. 0 ~ 100 은 저마다 제 몸이 지닌 것의 몫이고, 지닌 것은 몸무게를 따른다
// 기운: 간과 살에 쌓인 당(글리코겐). 여느 어른(70kg)의 온몸에 600g이고 몸무게와 먹은 것을 따라 다르다(Murray · Rosenbloom 2018). 잘 먹은 몸 1kg에 10g, 1g에 4kcal로 둔다. 물: 몸무게의 5%를 잃으면 끝이다.
const FUEL = 40,
  WATER = 0.05;
/* 방광이 참을 수 있는 끝까지 늘어난 만큼(L, 몸무게 1kg마다): 60kg 어른이 0.5L까지 참는다(교과서의 값을 기억으로 적음). 느낌은 여기까지 늘어난 몫이고, 못 견디는 만큼은 press.js 의 곡선이라 조금 찼을 때는 거의 0이다. 여느 어른은 하루 1.65L를 일곱 번에 누니(284명의 가운데, PubMed 15311017) 한 번이 0.24L쯤이다. 잠정 */ export const BLADDER = 0.0085;
/* 곧은창자가 참을 수 있는 끝(L, 몸무게 1kg마다). 성한 어른이 66mL에서 줄곧 마렵고 144mL까지 참는다(PMC6657934 표 3). 60kg으로 나눔. 느낌은 0에서 끝까지 이어진다. 잠정 */ export const BOWEL = { most: 0.0024 };
/* 여느 몸의 큰창자에 벌써 들어 있는 것(kg, 몸무게 1kg마다): 하루 0.13kg(Rose 2015)이 큰창자를 지나는 동안(gut.js COLON)만큼 */ export const LADEN = 0.002;
// 이 몸에서 1kcal · 물 1L 가 몇 점인가
export const points = (kg) => ({ kcal: 100 / (FUEL * kg), L: 100 / (WATER * kg) });
// 배가 이만큼 차면 더 먹고 마시지 않는다. 잠정
export const STUFFED = 0.9;
// 걷는 몸의 반 굵기(m): 어깨와 흔드는 팔까지. 63kg · 1.7m가 0.2이고, 같은 키에 두 배 무거우면 1.4배다. 잠정
export const girth = (tall, kg) => 0.2 * stout(tall, kg);
// 누운 몸은 한 걸음에 넘어간다. 걷는 몸을 막지 않는다
export const over = (pose) => pose === 'lie';
// 이 키의 몸이 눈길을 가리는 기둥 [반 너비, 꼭대기]
export const bulk = (pose, tall) => {
  const w = stout(tall),
    o = FORM[pose](tall, w);
  return [0.25 * w, boxOf(o).e[1] + (o.rod[0][1] + o.rod[1][1]) / 2];
};
// 머리 위가 낮으면 등과 무릎을 굽힌다. 제 높이의 이만큼까지다: 무릎 꿇은 키 0.7. 그보다 낮은 데서는 그 자세가 안 된다
export const BEND = 0.7;
// room 머리 위까지 트인 높이(m). 누운 몸은 굽히지 않는다
export const bodyShape = (pose, tall, kg, rho, room = Infinity) => {
  const o = FORM[pose](tall, stout(tall, kg)),
    [a, b] = o.rod;
  if (b[1] > a[1]) o.rod = [a, [b[0], Math.max(BEND * b[1], Math.min(b[1], room)), b[2]]];
  return [{ pose, ...o, fill: kg / (volumeOf(o) * rho) }];
};

// 코와 혀가 타고나기를 끌리거나(+) 꺼리는(-) 만큼. 겪어 본 적 없는 것 앞에서만 쓰인다. 단내와 익은 냄새에 끌리고 썩은 냄새를 꺼린다(Steiner 1979의 갓난아이, Stevenson 2010의 냄새). 수는 잠정
export const LURE = { 단내: 20, toast: 20, foul: -80 };
