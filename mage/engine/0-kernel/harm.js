// 부딪히면 무엇이 얼마나 상하나. 떨어진 들보도 던진 돌도 휘두른 막대도 넘어진 몸도 여기를 지난다. 아는 것은 받은 세기(J)와 두 겉의 단단함뿐이다
import { fit, limb } from './might.js';
import { ln } from './num.js';
const sqrt = Math.sqrt;
// 어른(63kg)의 그 부위가 반쯤 상하는 세기(J). 닮은꼴이면 같은 살과 뼈 1kg이 버티는 세기는 같으므로 몸무게를 따른다(다친 값을 몸집에 맞춰 옮길 때 쓰는 길이의 세제곱). 머리는 이마 쪽 머리뼈에 금이 가는 22 ~ 24J(Verschueren 등, PubMed 17970621). 나머지는 옛 harm.js, 잠정
const TOUGH = { head: 23, body: 90, arm: 40, leg: 70 },
  /* 몸무게 가운데 그 부위의 몫(Dempster 1955) */ SHARE = { head: 0.08, body: 0.5, arm: 0.1, leg: 0.32 };
// 숨이 멎는 만큼 · 일어서지 못하는 앓음. 옛 harm.js hurt.js, 잠정
export const FATAL = 0.9,
  DOWN = 66,
  /* 살이 눌렸다 되돌아오며 삼키는 세기: 그 부위가 반쯤 상하는 세기의 이만큼. 이보다 약한 매는 거의 다 삼키고 센 매는 거의 못 삼킨다. 사이에 끊기는 데가 없어, 약한 매도 거듭 맞으면 쌓인다. 옛 엔진이 0.15 밑의 상처를 버리던 자리(0.15 ÷ 0.85), 잠정 */ SPRINGY = 0.18,
  /* 이보다 얕은 상처의 앓음은 상처만큼 옅다 */ SLIGHT = 0.15;
export const dent = (part, J, kg) => ((T) => ((J / (T + J)) * J * J) / (J * J + SPRINGY * SPRINGY * T * T))((TOUGH[part] * kg) / 63),
  pile = (w = 0, v = 0) => 1 - (1 - w) * (1 - v);
export const vital = (W) => Math.max(W.head ?? 0, W.body ?? 0),
  limbs = (W) => Math.max(W.arm ?? 0, W.leg ?? 0);
// 상처가 몸 전체를 얼마나 앓게 하나(0 ~ 96). W 는 0 ~ 1
export const illOf = (W) => {
  const v = vital(W);
  return Math.max(v ? Math.min(96, 12 * Math.min(1, v / SLIGHT) + 92 * v * v + 34 * v) : 0, 40 * limbs(W));
};
// 부위마다 상한 몫 0 ~ 1
export const partsOf = (b) => Object.fromEntries(Object.entries(b.wounds).map(([n, v]) => [n, v / 100]));
// 상한 데의 앓음 가운데 아직 안 가신 만큼 0 ~ 100
export const throbs = (b) => Math.min(b.sick, illOf(partsOf(b)));
// 지금 살이 상하고 있는 부위마다 가장 아픈 만큼 [0 ~ 100, …]
export const sites = (b) => Object.values(Object.values(b.sear ?? {}).reduce((o, x) => ({ ...o, [x.w]: Math.max(o[x.w] ?? 0, 100 * x.p) }), {}));
// 지금 아픈 만큼 0 ~ 100. 있는 동안 줄곧이다
export const pains = (b) => Math.max(throbs(b), ...sites(b));
// 부딪힌 둘 가운데 내가 삼키는 몫. 무른 쪽이 눌리며 삼킨다. 맞은 것이 천이면 천이 삼키고 돌이면 내가 삼킨다
export const share = (mine, other) => other / (other + mine);
// 살이 상하는 데 드는 몫. mine 살이 버티는 압력, other 저쪽이 누르는 압력. 무른 쪽이 눌리며 삼키고, 살보다 약하게 누르는 것에는 눌렸다 도로 펴진다(품는 세기는 압력의 제곱을 따른다)
export const soaks = (mine, other) => {
  const k = Math.min(1, other / mine);
  return share(mine, other) * k * k;
};
// 같은 세기라도 좁게 닿으면 깊이 상한다. A 닿은 넓이(m²). 상처는 세기 ÷ 닿은 데의 너비를 따른다(둔탁한 총알과 몽둥이로 잰 Sturdivan 의 Blunt Criterion). 1이 되는 데는 주먹이 닿는 넓이(6 × 12cm), 부위의 너비보다 넓게 닿지는 못한다
export const keen = (A) => sqrt(0.0072 / Math.max(1e-6, Math.min(0.05, A)));
// 이어서 누르는 힘 N(N)이 넓이 A 에 실렸을 때 1초에 살을 누르는 일(J). 살(mine)과 그 사이에 낀 것(under)이 버티는 만큼을 넘은 힘만 일한다. 버티면 눌렸다 도로 펴진다. 1초에 step 만큼씩, 불거진 만큼(deep) 다 들 때까지 든다. done 벌써 한 일. 1초에 그만큼은 잠정
export const sinks = ({ N, A, mine, under = 0, deep, step, done = 0 }) => ((F) => Math.max(0, Math.min(F * step, F * deep - done)))(Math.max(0, N - A * (mine + under)));
// 몸의 어디인가. h 발에서 잰 높이 ÷ 키, side 가운데에서 옆으로 벗어난 만큼(m) · 몸의 막대는 머리에서 접히지 않은 데까지다. 그 밑끝이 선 키의 어디인가(선 몸 0, 앉은 몸은 엉덩이)
export const HIP = 0.47;
export const lowOf = ([a, b], tall) => Math.max(0, 1 - sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1]) + (b[2] - a[2]) * (b[2] - a[2])) / tall);
export const partAt = (h, side = 0) => (h > 0.87 ? 'head' : h < HIP ? 'leg' : side > 0.17 && h < 0.85 ? 'arm' : 'body');
// 판의 가운데를 누를 때의 뻣뻣함(N/m). 네 귀퉁이가 받친 네모판 7.9Et³/L²(L 은 span 의 두 배). th 두께, span 휘는 데의 반 너비. Timoshenko 의 판
export const plateOf = ({ stiff, th, span }) => (2 * stiff * th * th * th) / (span * span);
// 부딪힘처럼 눈 깜짝할 새의 힘은 천천히 누르는 힘의 이만큼까지 버틴다. 금은 힘이 걸린 동안 조금씩 자라므로, 시험이 30초에 재는 세기보다 1ms 에는 더 세다(3만 배 빠르기의 25제곱근). 잠정
const QUICK = 1.5;
// 끊기기 앞에 우그러지며 삼키는 세기(J). draw 재질이 끊길 때까지 늘어나는 몫. 뾰족한 데(c)에서 가장 많이 늘고, 밖으로 갈수록 덜 늘어 휘는 데의 끝(span)까지 간다(얇은 막을 누른 원뿔). 5mm 쇠판을 지름 2cm 로 뚫는 세기가 이 식으로 550J, 뚫어 본 식(BRL 1.4e9·(DT)^1.5)으로 1400J 이다
export const dents = ({ hold, th, draw = 0, span, round }) => {
  const c = Math.min(round, span);
  return draw && 2 * 3.1416 * hold * th * draw * c * c * (ln(span / c) + 0.5);
};
// 부딪힌 데가 깨지는 힘의 몇 배를 받나. 1을 넘으면 깨진다. 무엇이 무엇에 맞았든, 그릇이든 벽이든 돌이든 이 식 하나다
// kg 때린 것의 무게, dens 맞은 것의 빽빽함(kg/m³). flex 통째로 휘는 뻣뻣함(걸친 널과 박힌 기둥). 많이 휘는 것은 맞은 데가 덜 상한다
// E 둘이 부딪혀 삼켜야 하는 세기(J), hard 둘 가운데 무른 쪽의 단단함(Pa), round 닿는 데의 둥근 반지름(m), hold 재질이 당겨져 끊기는 세기(Pa), stiff 재질의 뻣뻣함(Pa), th 두께, span 휘는 데의 반 너비, shell 둥글게 감싼 껍데기의 반지름(아니면 0), part 껍데기로 버티는 몫(나머지는 판), stand 모서리에 선 벽의 { hold, stiff }, bedded 맞은 데의 바로 밑이 받쳐졌나
// 부딪힌 데가 눌려 휘고 자국 나며 1N² 에 삼키는 세기(J/N²): 힘은 √(세기 ÷ 이것)이다. 껍데기는 2.3Et²/R 로 버틴다(Reissner 의 얕은 공껍데기). 무른 쪽은 눌려 자국이 나며 삼킨다: 힘은 자국의 넓이 × 단단함이고, 둥근 것의 자국은 2πR × 깊이다
const limps = ({ hard, round, stiff, th, span: whole, shell, part = 1, stand, hold, flex = Infinity, kg = Infinity, dens = 1 }) => {
  const a = shell ? part : 0,
    up = stand || { hold, stiff },
    span = Math.min(whole, sqrt(kg / (dens * th))),
    x = a > 0 ? 1 / (shell / (2.3 * up.stiff * th * th) + 1 / flex) : 0,
    y = a < 1 ? Math.min(plateOf({ stiff, th, span }), flex) : 0,
    k = !stiff ? flex : a * x + (1 - a) * y;
  return 1 / (2 * k) + 1 / (4 * 3.1416 * round * hard);
};
// 가만히 얹힌 무게 N(N)은 가장 셀 때의 힘이 그 QUICK 배인 부딪힘만큼 깬다: 오래 걸린 힘에는 덜 버틴다. 그 부딪힘의 세기(J)
export const leans = (N, hit) => QUICK * QUICK * N * N * limps(hit);
export const cracks = ({ E, hard, round, hold, stiff, th, span: whole, shell, part = 1, stand, bedded, flex = Infinity, kg = Infinity, dens = 1 }) => {
  if (!(hold > 0) || !(E > 0)) return 0;
  const a = shell ? part : 0,
    /* 모서리에서는 힘이 거기 선 벽으로 곧장 간다. 그 벽은 제 면을 따라 눌리므로 결 방향의 세기로 버틴다 */ up = stand || { hold, stiff },
    mix = (x, y) => (a >= 1 ? x() : a <= 0 ? y() : a * x() + (1 - a) * y()),
    /* 넓고 무거운 판은 눈 깜짝할 새에 다 휘지 못한다. 때린 것(kg)의 네 배쯤 되는 둘레까지만 함께 간다. 잠정 */ span = Math.min(whole, sqrt(kg / (dens * th))),
    F = sqrt(E / limps({ hard, round, stiff, th, span: whole, shell, part, stand, hold, flex, kg, dens })),
    /* 한 점을 눌러 깨는 힘. 껍데기는 달걀 · 조개를 눌러 깬 값에 맞춘 4, 판은 넓을수록 여리다(Timoshenko 의 가운데를 눌린 판) */ flat = /* 밑이 받쳐진 것은 휠 데가 없어 쪼개져야 깨진다. 쪼개지는 면이 다 버틴다(원통을 눌러 쪼개는 시험의 F = π/2 × 세기 × 두께 × 길이) */ bedded ? (3.1416 * whole) / th : 1.25 / (1 + 0.6 * Math.max(0, sqrt(span / th) - 0.7)),
    most = QUICK * th * th * mix(() => 4 * up.hold, () => flat * hold),
    /* 무른 것은 넓게 눌러 힘이 한 점에 안 모인다. 눌린 데가 넓을수록 더 버티는 만큼(껍데기는 Roark 의 표, 판은 귀에 걸리는 비트는 힘에서). 눌리는 쪽도 순간에는 그만큼 더 단단하므로 QUICK 은 지워진다 */ eases = mix(() => (0.57 * up.hold * th) / (shell * hard), () => (hold * th * th * flat) / (0.44 * span * span * hard));
  return (F * Math.max(0, 1 - eases)) / most;
};
// 몇 조각으로 부서지나. 깨지고도 남은 세기(J) 가운데 새 겉을 여는 데 가는 몫만큼 금이 더 간다. 넓이 S 인 판을 네모 n 개로 나누는 금의 길이는 2√S(√n − 1)이다. 나머지는 조각을 날리고 데운다. 한 번 부딪힐 때의 몫 2%는 잠정
const RENDS = 0.02;
export const shards = ({ E, splits, th, vol }) => {
  const x = 1 + (splits ? (RENDS * Math.max(0, E)) / (2 * sqrt(vol / th) * th * splits) : 0);
  return Math.max(2, x * x);
};
// 두 다리가 굽히며 삼키는 일(J). 어른이 다치지 않고 뛰어내리는 높이가 1.2m쯤이라 제 무게 63kg으로 740J이다. 잠정. 다리의 힘과 길이를 따르고 다친 만큼 준다. up 다리의 쪽으로 밀리는 몫, low 벌써 접힌 만큼
export const legs = (b, up, low) => 740 * fit(b) * (b.tall / 1.7) * limb(b, 'leg') * Math.max(0, up) * Math.max(0, 1 - low / HIP);
// 높이 h 에서 떨어진 몸의 부위마다 받는 세기. low 곧은 몸의 밑끝(lowOf), 누웠으면 없다: 온몸이 저마다 닿는다. 곧은 몸은 먼저 닿는 데가 그 위의 무게를 다 받는다. load 진 것까지의 무게, bent 다리가 삼키는 일
// 그 가운데 몸통까지 온 것을 떨어진 높이로 친 것(m): 굽힌 다리가 삼키고, 다리뼈와 등이 눌리며 덜어 준 나머지다. 몸통도 거기 매달린 짐도 이 높이에서 떨어진 만큼 받는다
export const reaches = (h, land = 0, legs) => (legs ? 0.3 * Math.max(0, h - 2 * land) : 0.5 * h);
export const plunge = (kg, h, { low, load = kg, bent = 0 } = {}) => {
  const E = (part, m, W = kg) => W * SHARE[part] * 9.8 * Math.max(0, m),
    /* 다리가 다 삼키는 높이. 무거운 짐을 지면 그만큼 낮다 */ land = bent / (load * 9.8);
  if (low === undefined) return { body: E('body', reaches(h)), head: E('head', h), leg: E('leg', h * 0.3), arm: E('arm', h) };
  if (partAt(low) === 'leg') return { leg: E('leg', h - land, load), body: E('body', reaches(h, land, 1), load), head: E('head', (h - 3 * land) * 0.3) };
  return { body: (load - kg * SHARE.leg) * 9.8 * reaches(h), leg: E('leg', h * 0.3), head: E('head', h * 0.3) };
};
// 두 데에 걸친 막대나 판을 그 사이에서 누를 때의 뻣뻣함(N/m). a b 는 누른 데에서 두 받침까지. 받친 데 가까이는 거의 안 휜다(3EIL/a²b²)
export const spanOf = ({ stiff, r, wide, th, a, b }) => (3 * stiff * (r ? (3.14159 * r * r * r * r) / 4 : (4 / 3) * wide * th * th * th) * (a + b)) / Math.max(1e-12, a * a * b * b);
// 막대가 휘는 뻣뻣함(N/m). 두 끝을 받치면 48EI/L³, 한 끝만 박혔으면 3EI/L³
export const springOf = ({ stiff, r, l, post }) => ((post ? 3 : 48) * stiff * 3.14159 * r * r * r * r) / 4 / (8 * l * l * l);
