import { nowOf } from './force.js';
import { boxOf, cbrt } from './shape.js';
// 감싸고 깐다. 무르고 넓은 것이 몸에 걸쳐지나, 깔린 것이 몸을 얼마나 고르게 받치나. 옷과 이불과 침대를 모른다: 넓이와 두께와 재질의 수치만 받는다. 덮은 것이 열을 막는 것은 heat 가 센다
const sqrt = Math.sqrt;
// 몸의 겉넓이(m²). 키와 무게에서(Mosteller 1987)
export const skinOf = (tall, kg) => sqrt((tall * 100 * kg) / 3600);
// 펴 놓으면 { A 넓이(m²), th 두께(m) }. 조각마다 가장 짧은 쪽이 두께이고, 접힌 겹(layers)의 수만큼 넓어지고 얇아진다. 천이든 가죽이든 널이든 같다. all 조각에 안 적힌 찬 몫
export const leaf = (parts, all = 1) =>
  parts.reduce(
    (o, p) => {
      const [a, b, c] = boxOf(p).h.slice().sort((x, y) => x - y),
        n = p.layers ?? 1;
      return { A: o.A + 4 * b * c * n, th: Math.max(o.th, (2 * a * (p.fill ?? all)) / n) };
    },
    { A: 0, th: 0 },
  );
// 몸에 걸리려면 어깨 너비보다 넓어야 한다(m). r 몸의 반 굵기
export const shoulder = (r) => 2 * r;
/* 겉넓이의 이만큼을 넘으면 감기지 않고 뭉치로 남는다. 가장 긴 두루마기감이 5 ~ 6m²로 셋쯤이다. 잠정 */ const PILE = 4;
// 선 몸에 걸쳐지나: 한 겹이 제 무게에 몸보다 짧게 늘어지고(droops), 어깨를 넘어 걸릴 만큼 넓고, 뭉치가 아닐 만큼 적다
export const wraps = ({ A: area, th }, m, r, skin) => area > 0 && droops(m, th) < r && sqrt(area) >= shoulder(r) && area <= PILE * skin;
// 뭉친 것(올 · 줄기)은 낱낱이 아니라 뭉친 것이 눌리는 세기로 버틴다
const bulky = (m, s) => nowOf(m.pile ? { ...m, hard: m.pile.hard } : m, s);
// 두께 th(m)인 것이 받침 밖으로 이만큼(m) 나가면 제 무게에 꺾여 늘어진다: (E·th² ÷ 12ρg)의 세제곱근(Peirce 1930의 늘어지는 길이). 뻣뻣함이 안 적힌 무른 것은 눌리는 세기로 친다(잠정). 같은 천도 겹칠수록 길다
export const droops = (m, th, s) => ((n) => cbrt(((n.stiff ?? n.hard) * th * th) / (12 * (m.dens ?? 1000) * 9.8)))(bulky(m, s));
/* 이만큼 무른 뭉치(Pa)가 사람의 누름에 반으로 꺼진다. 깔린 마른풀의 눌리는 세기다. 잠정 */ const YIELDS = 30000;
// 그 두께 가운데 사람 몸이 눌러 꺼뜨릴 수 있는 몫 0 ~ 1. 짚과 천은 다, 꼰 줄은 일곱에 하나, 살은 열에 하나, 흙은 쉰에 하나, 널은 천에 하나
export const cushions = (m, s) => Math.min(1, YIELDS / bulky(m, s).hard);
// 살 밑의 핏줄이 막히는 누름(Pa). 32mmHg(Landis 1930). 이보다 세게 눌린 데가 배긴다 · 여느 어른이 고르게 누울 때의 누름(63kg ÷ 0.28 × 1.7m). 무른 켜가 반으로 꺼지는 누름도 이쯤이다 · 그때 살이 눌려 들어가는 깊이(m) · 몸의 밑면 가운데 뼈가 나와 정말 닿는 몫. 잠정
export const FLESH = 0.015;
const PRESS = 4300,
  EVEN = 1300,
  BONES = 0.5;
// 바닥에 닿은 몸이 얼마나 덜 배기나. 1이면 핏줄이 안 막히고, 그보다 작을수록 눌린다. 넓게 닿을수록, 깊이 묻힐수록 크다
// kg 싣는 무게, r 몸의 반 굵기, long 누운 길이(앉았으면 0), share 무게가 고르게 나뉜 몫 0~1, sink 묻힌 깊이(m)
export const eases = ({ kg, r, long, share, sink }) => {
  const whole = 2 * r * (long || 2 * r),
    /* 둥근 몸이 눌린 깊이만큼 넓게 닿는다 */ bare = BONES * (long ? 2 * sqrt(2 * r * FLESH) * long : whole),
    A = share * Math.min(whole, bare * sqrt(Math.min(r, sink) / FLESH));
  return (PRESS * A) / (kg * 9.8);
};
// 몸이 밑의 면에 눌려 들어가는 만큼. L [[몸 길이로 잰 자리 -1~1, 거기 면의 높이, 그 밑에 겹겹이 깔린 무른 켜의 두께], …] 고르게 짚은 점들, n 짚은 점의 수
// 켜마다 함께 눌린다: 누름이 셀수록 꺼지되 제 두께보다는 못 꺼진다. 솟은 데가 먼저 받고, 눌려 들어가면 그 곁도 닿아 나눠 받는다. 무게와 앞뒤로 기우는 힘이 함께 맞는 데에서 멎는다
// 돌려주는 것 { F 점마다 받는 몫(고르면 모두 1), share 고르게 나뉜 몫, sink 묻힌 깊이(m), line(자리) 눌리기 앞의 밑면 }
export const press = (L, { n, kg, r, long }) => {
  const load = (kg * 9.8) / (2 * r * (long || 2 * r)) / EVEN,
    firm = r / FLESH - 1,
    /* 두께 soft 의 켜와 살이 함께 z 만큼 꺼지는 누름. 켜는 soft·p/(p+1), 살은 r·p/(p+firm) 만큼 꺼진다 */ bears = (z, soft) => {
      if (!(z > 0)) return 0;
      const a = r + soft - z,
        b = z * (firm + 1) - r - soft * firm;
      return a > 1e-9 ? (b + sqrt(b * b + 4 * a * z * firm)) / (2 * a) : 1e9;
    },
    half = (lo, hi, more) => {
      for (let i = 0; i < 40; i++) more((lo + hi) / 2) ? (lo = (lo + hi) / 2) : (hi = (lo + hi) / 2);
      return (lo + hi) / 2;
    },
    at = (t) => {
      const Y = L.map((x) => x[1] - t * x[0]),
        h = half(Math.max(...Y.map((y, i) => y - r - L[i][2])), Math.max(...Y), (h) => Y.reduce((s, y, i) => s + bears(y - h, L[i][2]), 0) > n * load),
        F = Y.map((y, i) => bears(y - h, L[i][2]) / load);
      return { t, h, Y, F, M: F.reduce((s, f, i) => s + f * L[i][0], 0) };
    },
    flat = at(0),
    tall = 4 * (Math.max(...flat.Y) - Math.min(...flat.Y)) + 1,
    { t, h, Y, F } = Math.abs(flat.M) < 1e-9 ? flat : at(half(-tall, tall, (t) => at(t).M > 0)),
    all = F.reduce((s, f) => s + f, 0);
  return { F, /* 한 데로 몰릴수록 작다 */ share: (all * all) / (n * F.reduce((s, f) => s + f * f, 0)), sink: F.reduce((s, f, i) => s + f * (Y[i] - h), 0) / all, line: (v) => h + t * v + (r * load) / (load + firm) };
};
