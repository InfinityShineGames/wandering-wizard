// 감싸고 깐다. 무르고 넓은 것이 몸에 걸쳐지나, 깔린 것이 몸을 얼마나 고르게 받치나. 옷과 이불과 침대를 모른다: 넓이와 두께와 재질의 수치만 받는다. 덮은 것이 열을 막는 것은 heat 가 센다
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
// 살 밑의 핏줄이 막히는 누름(Pa). 32mmHg(Landis 1930). 이보다 세게 눌린 데가 배긴다 · 살이 눌려 들어가는 깊이(m) · 무른 것은 두께의 이만큼까지 꺼진다 · 몸의 밑면 가운데 뼈가 나와 정말 닿는 몫. 잠정
const PRESS = 4300,
  FLESH = 0.015,
  SINK = 0.5,
  BONES = 0.5;
// 바닥에 닿은 몸이 얼마나 덜 배기나. 1이면 핏줄이 안 막히고, 그보다 작을수록 눌린다. 넓게 닿을수록, 무르고 두꺼울수록 크다
// kg 싣는 무게, r 몸의 반 굵기, long 누운 길이(앉았으면 0), share 정말 받쳐진 몫 0~1, soft 무른 겉 켜의 두께(m)
export const eases = ({ kg, r, long, share, soft }) => {
  const deep = sqrt(Math.min(r, FLESH + SINK * soft) / FLESH),
    whole = 2 * r * (long || 2 * r),
    /* 둥근 몸이 눌린 깊이만큼 넓게 닿는다 */ bare = BONES * (long ? 2 * sqrt(2 * r * FLESH) * long : whole),
    A = share * Math.min(whole, bare * deep);
  return (PRESS * A) / (kg * 9.8);
};
// 몸이 밑의 면에 눌려 들어가는 만큼. L [[몸 길이로 잰 자리 -1~1, 거기 면의 높이, 무른 켜의 두께], …] 고르게 짚은 점들, n 짚은 점의 수
// 눌린 만큼 버티므로 솟은 데가 먼저 받고, 눌려 들어가면 그 곁도 닿아 나눠 받는다. 무게와 앞뒤로 기우는 힘이 함께 맞는 데에서 멎는다. { F 점마다 받는 몫(고르면 모두 1), line(자리) 눌리기 앞의 밑면 }
export const press = (L, n) => {
  const K = L.map((x) => 1 / (FLESH + SINK * x[2])),
    at = (t) => {
      const S = L.map(([v, y], i) => [y - t * v, K[i]]).sort((a, b) => b[0] - a[0]);
      let sum = 0,
        k = 0,
        h = 0;
      for (let i = 0; i < S.length; i++) {
        sum += S[i][0] * S[i][1];
        k += S[i][1];
        h = (sum - n) / k;
        if (h >= (S[i + 1]?.[0] ?? -Infinity)) break;
      }
      const F = L.map(([v, y], i) => Math.max(0, (y - t * v - h) * K[i]));
      return { F, h, M: F.reduce((s, f, i) => s + f * L[i][0], 0) };
    };
  let t = 0,
    r = at(0);
  if (Math.abs(r.M) > 1e-9) {
    const Y = L.map((x) => x[1]);
    let hi = 4 * (Math.max(...Y) - Math.min(...Y)) + 1,
      lo = -hi;
    for (let i = 0; i < 50; i++) {
      t = (lo + hi) / 2;
      r = at(t);
      if (r.M > 0) lo = t;
      else hi = t;
    }
  }
  return { F: r.F, line: (v) => r.h + t * v + FLESH };
};
