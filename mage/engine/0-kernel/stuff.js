// 속의 셈. 물건은 성분 몇이 얼마씩 섞인 것이고(몫, 합이 1), 성분은 수만 가진 줄이다. 여기서는 그 수만 읽는다: 성분의 이름도 물건의 이름도 모른다
// 성분의 수 { boils 이 온도에 김이 된다, visc 흐르는 끈끈함(Pa·s), sets 굳기 시작하는 [온도, 거기서 10도 위에서 다 굳는 데 드는 초](pace), needs 굳는 데 드는 물(kg/kg), kcal 삼키면 되는 힘(kcal/kg), raw 날로도 소화되는 몫, binds 붙들고 안 내놓는 물(kg/kg), feeds 썩히는 것이 먹는 빠르기, browns 누렇게 되는 [온도, 초], nitrogen 질소, ash 타고 남는 몫, heat 타면 내는 열(J/kg), char 불꽃이 멎을 때 숯으로 남는 몫, lights 뿜는 김에 불이 붙는 온도, melts 녹는 [온도, 1kg을 녹이는 열(J)], c 1kg을 1도 데우는 열(J) }
import { twice } from './num.js';
/* 이 온도의 모습을 여느 모습으로 친다 */ const MILD = 20;
import { steamy } from './steam.js';
const near0 = (v, x) => (x === undefined ? 0 : v * x);
// 김이 보이나. 겉에서 나온 물기(e, kPa)가 둘레의 공기(ta 도, ea kPa)와 섞이며, 섞인 공기가 머금지 못하는 만큼이 물방울이 된다. 그 짙기를 앞뒤로 size(m)만큼 겹쳐 본 것(광학 두께)
// 물기 1kPa 는 공기 1㎥에 7.4g. 5㎛ 물방울 1g/㎥는 1m에 0.3 을 가린다
export const mists = (e, T, ta, ea, size) => {
  let most = 0;
  for (const f of [0.15, 0.3, 0.5, 0.75]) most = Math.max(most, ea + (e - ea) * f - steamy(ta + (T - ta) * f));
  return 0.3 * 7.4 * most * size;
};
/* 바탕과 이만큼 달라야 눈에 띈다: 맨눈의 대비 역치 5%(기상 가시거리의 정의) */ export const HAZE = 0.05;
// 썩히는 것이 먹은 것 가운데 부식으로 남는 몫. 나머지는 숨이 되어 나간다. 잠정
export const HUMUS = 0.3;
const /* 부식 1kg을 1도 데우는 열(J). 흙의 성분 표 */ MOLD = 1800;
// 몫을 한 번 더해 둔다. of { 성분: 몫 }, stuff { 성분: 수의 줄 }. 속이 안 적힌 것(돌, 쇠)은 익지도 썩지도 않는다
// { sap 품은 물의 몫, sets [[온도, 초, 드는 물, 몫]], bind 붙든 물, food 마른 속(재로 남을 것은 빼고)에서 곰팡이와 세균이 먹을 만큼, browns [[온도, 초, 0, 마른 속에서의 몫]], rich 질소(썩어야 나온다), ripe 질소(벌써 나와 있다), old 벌써 삭은 몫, harm, ash 마른 속에서 재로 남는 몫, heat 마른 속 1kg의 열, rows }
export const mix = (of, stuff) => {
  const R = Object.entries(of ?? {}).map(([n, x]) => {
      if (!stuff?.[n]) throw new Error('모르는 성분 ' + n);
      return [x, stuff[n], n];
    }),
    sum = (f) => R.reduce((s, [x, r]) => s + x * (f(r) ?? 0), 0),
    sap = sum((r) => (r.boils === undefined ? 0 : 1)),
    /* 몫을 다 더한 것. 산 몸은 먹고 태우며 1에서 벗어난다. 끝자리만 다른 1은 1이다. 이 폭이 넓으면 1을 지나는 몸의 무게가 뛴다 */ sums = sum(() => 1),
    all = !R.length || Math.abs(sums - 1) < 1e-9 ? 1 : sums,
    dry = Math.max(1e-9, all - sap);
  return {
    sap,
    all,
    sets: R.filter(([, r]) => r.sets !== undefined).map(([x, r]) => [...r.sets, r.needs ?? 0, x]),
    bind: sum((r) => r.binds),
    /* 돌 같은 껍질은 빼고 센다 */ food: sum((r) => r.feeds) / Math.max(1e-9, dry - sum((r) => r.ash)),
    /* 다 썩으면 없어지는 몫. 얼마나 빨리 먹히나(feeds)와 다 먹히면 얼마가 남나는 다른 일이다: 나무는 더딜 뿐 끝에는 거의 삭는다 */ wanes: sum((r) => (r.feeds > 0 ? 1 : 0)) * (1 - HUMUS),
    browns: R.filter(([, r]) => r.browns).map(([x, r]) => [...r.browns, 0, x / dry]),
    /* 썩힐 것이 없는데 질소가 있으면 벌써 다 삭은 것이다 */ rich: sum((r) => (r.feeds ? r.nitrogen : 0)),
    ripe: sum((r) => (r.feeds ? 0 : r.nitrogen)),
    old: sum((r) => (!r.feeds && r.nitrogen ? 1 : 0)) / dry,
    /* 1도 데우는 열(J/kg): 물, 썩히는 것이 먹을 것, 그대로 남을 것이 저마다. 성분이 안 적힌 것은 재질의 값을 쓴다 */ warms: R.length ? { water: sap > 0 ? sum((r) => (r.boils === undefined ? 0 : r.c)) / sap : 4190, food: sum((r) => (r.boils === undefined && r.feeds > 0 ? r.c : 0)), rest: sum((r) => (r.boils === undefined && !(r.feeds > 0) ? r.c : 0)) } : null,
    ash: sum((r) => r.ash) / dry,
    heat: sum((r) => r.heat) / dry,
    char: sum((r) => r.char) / dry,
    /* 불이 붙는 온도: 낼 열만큼씩 친 가운데. 탈 것이 없으면 없다 */ lights: ((h) => (h > 0 ? sum((r) => (r.heat ?? 0) * (r.lights ?? 0)) / h : undefined))(sum((r) => r.heat)),
    /* 타는 온도에 이르기 앞에 녹는 몫. 녹은 것은 식은 채 흘러 제 겉으로는 못 탄다. 안 녹는 심지가 빨아올린 만큼만 탄다 */ wicks: sum((r) => (r.melts && r.boils === undefined ? 1 : 0)) / dry,
    /* 젖으면 붙는 만큼, 다 불리는 데 드는 물(kg). 마른 것 1kg에서 */ glue: sum((r) => r.glue) / dry,
    drinks: sum((r) => r.drinks) / dry,
    /* 흐르는 성분의 끈끈함(Pa·s) */ visc: R.find(([, r]) => r.visc)?.[1].visc,
    /* 녹고 어는 줄 [온도, 몫, 1kg을 녹이는 열, 물인가]. 낮은 온도부터 */ melts: R.flatMap(([x, r]) => (r.melts ? [[r.melts[0], x, r.melts[1], r.boils !== undefined]] : [])).sort((a, b) => a[0] - b[0]),
    rows: R,
  };
};
// 녹고 어는 줄들. 낮은 온도부터 [{ at 온도, J 다 녹이는 열, in 그 가운데 벌써 든 열, odd 언 물이나 녹은 기름(kg), ice 물인가 }]. m 속, u 싱싱할 때의 무게(kg), water 지금 든 물(kg), thaw 20도의 모습에서 1kg이 녹으며 더 머금은(얼며 내놓은) 열(J).
// 낮은 데서 녹는 것이 다 녹은 뒤에 높은 데서 녹는 것이 녹으므로 수 하나로 어느 것이 얼마나 녹았는지가 정해진다
export const thaws = (m, u, water, thaw = 0) => {
  let more = Math.max(0, thaw * u);
  return m.melts
    .map(([at, x, L, wet]) => {
      const kg = wet ? water : u * x,
        J = kg * L;
      /* 20도에서 녹아 있는 것은 언 만큼 모자라고, 굳어 있는 것은 녹은 만큼 들었다 */ const got = at < MILD ? Math.max(0, J + Math.min(0, thaw * u)) : Math.min(J, more);
      if (at >= MILD) more -= got;
      return { at, J, in: got, /* 여느 모습과 달라진 무게: 언 물, 녹은 기름 */ odd: L ? (at < MILD ? J - got : got) / L : 0, ice: at < MILD };
    });
};
// T 도에 오래 있던 것의 모습: 거기서 녹는 것은 다 녹았고 거기서 어는 것은 다 얼었다. 1kg이 머금은 열(J)로. water 싱싱한 것 1kg에 든 물(kg)
export const rests = (m, T, water) => m.melts.reduce((s, [at, x, L]) => s + (at < MILD ? (T < at ? -water * L : 0) : T > at ? x * L : 0), 0);
// 물을 뺀 속 1kg(싱싱할 때의)을 1도 데우는 열. 썩어 남은 것은 부식의 값이다
export const warmsUp = (m, rot = 0) => m.warms.food * (1 - rot) + rot * m.wanes * (HUMUS / (1 - HUMUS)) * MOLD + m.warms.rest;
// 지금 든 물이 얼마나 자유로운가 0 ~ 1(물활성). water 싱싱한 것 1kg에 지금 든 물(kg). 단것과 마른 가루는 물을 붙들고 안 내놓는다
export const free = (m, water) => (water <= 1e-9 ? 0 : m.bind ? water / (water + m.bind) : 1);
// 앞니가 부수는 단단함(Pa). 앞니의 힘 150N을 이 끝 30㎟에. 잠정
export const TEETH = 5e6;
// 알갱이의 속이 드러난 몫. 이보다 굵으면 속이 겉껍질에 갇힌다(m): 삼켜도 삭지 않고 나오고, 이겨도 붙지 않는다. 잠정
const LOCK = 0.001;
export const opens = (d) => 1 / (1 + d / LOCK);
/* 눈 것의 넷에 셋은 물이다(Rose 2015: 물 75%) */ export const STOOL = 4;
// 안 타고 안 빼 먹힌 1kg에 썩은 데서 난 독. 다 썩은 것이 1이고 썩은 몫의 제곱을 따른다. foul 은 고르지 않게 썩은 것들이 섞여 그보다 더(덜) 든 만큼이다. 얼마나 앓는지는 삼킨 몸이 정한다
export const taint = (s) => Math.max(0, (s.rot ?? 0) * (s.rot ?? 0) + (s.foul ?? 0));
// 삼킨 것 1kg(싱싱할 때의)에서 몸이 얻는 것 { kcal, dose 든 { 성분: kg }, taint 썩은 데서 난 독, meat 삭은 살감(kg), nitrogen 거기 든 질소(kg), rest 안 삭고 남는 { 성분: kg }, left 물까지 남아 나오는 kg }. s 지금의 상태(spent 는 몸이 벌써 빼 먹은 만큼), coarse 알갱이가 굵고 단단한 만큼(0이면 이로 부순다)
export const meal = (m, s, coarse = 0) => {
  const b = (1 - (s.burnt ?? 0)) * (1 - (s.spent ?? 0)),
    r = s.rot ?? 0,
    open = opens(coarse);
  const rest = {},
    dose = {};
  let kcal = 0,
    meat = 0,
    nitrogen = 0,
    left = 0;
  for (const [x, q, n] of m.rows) {
    if (q.boils !== undefined) continue;
    /* 날것은 일부만 삭고, 익으면 거의 다 삭는다 */ const raw = (q.raw ?? 1) * open,
      d = raw + (1 - raw) * (s.set ?? 0);
    kcal += near0(x * b * (1 - r) * d, q.kcal);
    const u = Math.min(1, (q.kcal ?? 0) / 4000) * d;
    dose[n] = x * b;
    left += x * b * (1 - u);
    if (x * b * (1 - u) > 0) rest[n] = x * b * (1 - u);
    if (q.nitrogen && q.kcal) (meat += x * b * (1 - r) * u), (nitrogen += x * b * (1 - r) * u * q.nitrogen);
  }
  /* 속이 안 적힌 것(돌, 쇠)은 통째로 남는다 */ return { kcal, dose, taint: b * taint(s), meat, nitrogen, rest, left: m.rows.length ? STOOL * left : 1 };
};
// 바뀌는 빠르기(1초에 바뀌는 몫). 적힌 온도 at 에서 바뀌기 시작해 10도 위에서 sec 초에 다 바뀌고, 뜨거워질수록 10도에 두 배쯤 빨라진다. at 가까이에서는 0에서 이어져 는다. 익는 것도 누레지는 것도 숯이 되는 것도 이 하나다
export const pace = (at, sec, T) => (T > at ? (twice((T - at) / 10) - 1) / sec : 0);
// 줄들 [[at, sec, 물, 몫 x]]이 sec 초 동안 바뀌는 몫 0 ~ 1
export const turned = (rows, T, sec) => {
  const all = rows.reduce((s, q) => s + q[3], 0);
  return all ? rows.reduce((s, [at, w, , x]) => s + x * Math.min(1, sec * pace(at, w, T)), 0) / all : 0;
};
// 굳을 수 있는 몫 0 ~ 1. 물이 모자라면 그만큼은 굳지 못한다
export const able = (m, water) => {
  const all = m.sets.reduce((s, q) => s + q[3], 0);
  return all ? m.sets.reduce((s, [, , n, x]) => s + x * (n ? Math.min(1, water / (n * x)) : 1), 0) / all : 0;
};
// 불 속에서 마른 것이 겉에서부터 숯과 김이 되어 드는 빠르기(1초에 전체의 몫). 겉 1㎡ 에서 1초에 6g: 나무 기둥이 한 분에 0.65mm씩 숯이 되는 만큼이다(목구조 설계의 값 × 560kg/㎥). h 는 반 두께 셋(m). 가늘고 성길수록 빠르다
export const fronts = (h, dens) => (6e-3 * (1 / h[0] + 1 / h[1] + 1 / h[2])) / dens;
// 산 것이 T 도에서 sec 초 동안 죽는 몫. 48도부터 죽기 시작해 58도에서 다섯 분에 반이 죽는다. 곰팡이와 세균도, 제 껍질로 저를 막던 산 속도 같다
export const dies = (T, sec) => 1 - twice(-sec * pace(48, 300, T));
// 곰팡이와 세균의 양은 먹을 것에 견준 몫이다. 먹은 만큼 늘므로 썩은 몫과 같고, 갓 드러난 것에는 공기와 손에서 옮은 GERMS 만큼이 있다. clean 데워져 죽은 몫
// 20도의 젖은 먹을 것에서 네 시간에 두 배가 된다: 잘라 익힌 채소가 사흘이면 못 먹는다. 잠정
const GERMS = 1e-4,
  DOUBLE = 4 * 3600;
export const germs = (s, open = 0) => Math.max((1 - (s.clean ?? 0)) * Math.max(s.rot ?? 0, GERMS), open ? GERMS : 0);
// 살기 좋은 만큼(fit, 20도의 젖은 먹을 것이 1) sec 초 동안 → { rot 더 썩는 몫, clean 달라지는 만큼 }. 먹을 것이 다하면 멎는다
export const festers = (s, open, fit, sec) => {
  const g = germs(s, open),
    left = 1 - (s.rot ?? 0),
    x = g * (twice((sec * fit) / DOUBLE) - 1),
    rot = x > 0 && left > 0 ? (left * x) / (left + x) : 0;
  return { rot, clean: 1 - Math.min(1, (g + rot) / Math.max((s.rot ?? 0) + rot, GERMS)) - (s.clean ?? 0) };
};
/* 숨이 안 닿는 데(물속, 창자 속)에서는 이만큼으로 더디다. 잠정 */ export const AIRLESS = 0.5;
// 흙을 기름지게 하는 질소(kg). 싱싱한 것 1kg에서. 썩은 만큼만 나온다. freed 섞이며 고르지 않게 풀려나 있던 만큼
export const manure = (m, s) => Math.max(0, m.rich * (s.rot ?? 0) + (s.freed ?? 0) + m.ripe) * (1 - (s.burnt ?? 0));
// 곰팡이와 세균이 온도를 따라 느는 만큼. 20도가 1, 10도에 두 배 반(물고기는 세 배 남짓, FAO). 얼면 멈추고, 38도를 넘으면 더뎌져 죽는 온도 가까이에서 멎는다
export const warm = (T) => (T <= -2 ? 0 : twice((1.322 * (Math.min(T, 38) - 20)) / 10) * (T < 0 ? (T + 2) / 2 : T > 38 ? Math.max(0, (58 - T) / 20) : 1));
// 물이 이만큼 자유로울 때 썩히는 것이 얼마나 사나. 0.62 밑에서는 아무것도 못 살고 0.8까지는 마른 데 사는 곰팡이뿐이다(Manitoba · FAO). 세제곱은 옛 자료의 마른 나물과 빵에 맞췄다. 잠정
export const damp = (a) => (a <= 0.62 ? 0 : ((a - 0.62) / 0.38) * ((a - 0.62) / 0.38) * ((a - 0.62) / 0.38));
// 빛깔 [빨강, 초록, 파랑] 0 ~ 1. 바탕에서 마르면 바래고, 누렇게 되고, 검게 타고, 썩으면 거무튀튀해진다. 섞는 빛깔은 잠정
const to = (c, d, k) => c.map((v, i) => v + (d[i] - v) * Math.max(0, Math.min(1, k)));
export const tint = (c, s) => {
  let v = to(c, [0.72, 0.62, 0.4], 0.6 * (s.sere ?? 0));
  v = to(v, [0.62, 0.4, 0.18], s.brown ?? 0);
  v = to(v, [0.12, 0.09, 0.07], ((s.brown ?? 0) - 1) / 2);
  v = to(v, [0.25, 0.2, 0.14], 0.8 * (s.rot ?? 0));
  return to(v, [0.08, 0.07, 0.07], 3 * (s.burnt ?? 0));
};
