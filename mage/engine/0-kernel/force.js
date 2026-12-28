// 힘이 닿으면 얼마나 듣나. 몸이 주는 것은 무엇으로 · 어느 쪽으로 · 얼마나 세게뿐이다. 무엇이 되는지는 닿은 것의 재질이 정하고, 여기서는 그 재질이 이번 힘을 받아들이는 몫만 센다
// c 닿는 것 { w kg, th 얇은 쪽 wd 넓은 쪽(m), hard 단단함(Pa), run 도는 것인가 }, act { dir [x, y, z], size 0 ~ 1, S 그 사람이 드는 힘(kg) }
// on 닿은 재질 { mat, wet, hot, thick, area }, by 받치는 것 { hard, area }
const sqrt = Math.sqrt,
  G = 9.8,
  /* 어른(드는 힘 12kg)이 온종일 이어 내는 힘이 48W쯤 되게 잡았다. 손일을 이어 하는 사람의 기계 일은 50~75W로 알려져 있다. 옛 force.js */ POWER = 4,
  /* 한 번 휘두르는 데 드는 힘(J). 어른이 2kg 도끼를 휘두르면 떨어지는 무게까지 80J 남짓이다. 옛 force.js, 잠정 */ SWING = 8,
  /* 휘두를 때 함께 움직이는 팔의 무게(kg). 연장이 가벼우면 힘이 거의 팔에 남는다. 잠정 */ ARM = 1.2,
  /* 내려치는 높이(m) */ FALL = 1.2,
  /* 날은 들어갈수록 두꺼워진다. 1cm 들어갔을 때 늘어난 두께(m) */ WEDGE = 0.003,
  /* 어른이 두 손으로 힘껏 미는 힘(N). 옛 hands.js, 잠정 */ PULL = 450 / 12;
/* 다 타거나 썩어도 남는 몫. 숯이 버티는 힘 1MPa쯤에서 잠정 */ const COAL = 0.1;
const band = (v, [lo, hi]) => (v < lo ? v / lo : hi && v > hi ? hi / v : 1);
// 날로 보는 두께(m). 이보다 두꺼우면 날이 아니다. 옛 stuff.js edge, 잠정 · 이보다 나란하면 결을 따라가는 힘이다
const BLADE = 0.004,
  GRAIN = 0.7;
// 물건이 닿는 데의 모양. 날이 있으면 날로, 없으면 한 귀퉁이로 닿는다. edge 날 { th, wd, pan?, tip? } · lo hi 제 몸의 크기 · kg · hard. 법칙과, 연장을 보고 어림하는 사람이 같은 식을 쓴다
export const tipOf = (edge, { lo, hi }, kg, hard) => {
  if (edge?.th) return { w: kg, th: edge.th, wd: edge.wd, pan: edge.pan ?? edge.th * edge.wd, tip: edge.tip ?? 0, hard };
  const z = [0, 1, 2].map((i) => (hi[i] - lo[i]) / 2).sort((a, b) => a - b),
    th = z[0] * 0.6,
    wd = z[1] * 0.6;
  return { w: kg, th, wd, pan: th * wd, tip: 0, hard };
};
// 살이 눌려 감싸는 깊이(m). 잠정
export const GIVE = 0.02;
// 살에 닿는 넓이(m²). 날은 제 두께만큼 가르고, 무딘 것은 살이 둘레까지 감싸고, 뾰족한 몫(tip)은 끝으로 닿는다. 긴 날도 몸의 너비(15cm)만큼만 닿는다
export const press = (c) => {
  const w = c.th + WEDGE,
    wide = Math.min(0.15, c.wd);
  return (1 - c.tip) * (c.th < BLADE ? wide * w : (c.th + 2 * GIVE) * (wide + 2 * GIVE)) + c.tip * 0.012 * w;
};
// 어떤 갈래의 일인가. 날은 결을 따르면 쪼개고(split) 가로지르면 가른다(cut). 날이 아니면 아래로 실린 것은 누르고 치는 것(press), 옆으로 간 것은 비비고 미는 것(rub)이다. grain 힘의 쪽이 결과 나란한 만큼 0 ~ 1
export const wayOf = (c, [x, y, z], grain = 0) => (c.th < BLADE ? (grain > GRAIN ? 'split' : 'cut') : y * y > 0.5 * (x * x + y * y + z * z) ? 'press' : 'rub');
// 재질의 지금 세기 { hard 단단함, hold 끊기는 세기, stiff 뻣뻣함(Pa), left 성하게 남은 몫 }. 적힌 값에 젖은 만큼 · 뜨거운 만큼 · 타고 썩어 줄어든 만큼 · 벤 만큼 · 결의 쪽을 곱한다. 무엇이 묻든 이 하나다
// s 그 물건의 처지(wet heat burnt rot), grain 힘이 결을 따르는 몫(1 나란, 0 가로지름), cut 벤 데에 남은 몫
export const nowOf = (m, s = {}, { grain = 1, cut = 1 } = {}) => {
  const wet = m.limp === undefined ? 1 : 1 - (1 - m.limp) * Math.min(1, s.wet ?? 0),
    hot = m.melt && s.heat > m.melt[0] ? 1 - (1 - m.melt[2]) * Math.min(1, (s.heat - m.melt[0]) / (m.melt[1] - m.melt[0])) : 1,
    left = Math.max(COAL, (1 - (s.burnt ?? 0) / (1 - (m.char ?? 0))) * (1 - (s.rot ?? 0))),
    k = wet * hot * left,
    along = (v, across) => (across === undefined ? v : across + (v - across) * grain);
  return { hard: (m.hard ?? 1e6) * k, hold: m.hold && along(m.hold, m.across?.hold) * k * cut, stiff: m.stiff && along(m.stiff, m.across?.stiff) * k, left };
};
// 단단함만(Pa)
export const firmness = (m, wet, heat) => nowOf(m, { wet, heat }).hard;
// 팔의 힘 가운데 닿는 것에 실리는 몫. 가벼우면 팔에 남고, 들기 버거우면 덜 휘두른다
export const carries = (c, S) => (c.w / (c.w + ARM)) * (c.run ? 1 : Math.min(1, S / (4 * c.w)));
// 1초 동안 닿는 것이 하는 일(J) · 무엇을 쥐었든 몸이 낼 수 있는 일(J)
export const labor = (c, act) => POWER * act.S * act.size * carries(c, act.S);
export const effort = (act) => POWER * act.S * act.size;
// 한 번 닿을 때의 세기(J). 아래로 향한 만큼 떨어지는 무게가 보탠다. 사람이 맞을 때도 같은 세기다
export const impact = (c, act) => {
  const [x, y, z] = act.dir,
    down = Math.max(0, -y / (sqrt(x * x + y * y + z * z) || 1));
  return (SWING * act.S * carries(c, act.S) + (c.run ? 0 : c.w * G * FALL * down)) * act.size;
};
// 한 번 휘두르고 되돌리는 데 드는 초: 휘두르는 데 드는 일을 이어 낼 수 있는 힘으로 나눈 것. 세게 치든 살살 치든 같다
export const BEAT = SWING / POWER;
// 휘두른 것이 닿을 때 함께 가는 무게(kg): 쥔 것과 팔
export const behind = (c) => c.w + ARM;
// 이어서 미는 힘(N)
export const shove = (act) => PULL * act.S * act.size;
// 던진 것이 손을 떠나는 빠르기(m/s)
export const thrown = (kg, act) => sqrt((2 * SWING * act.S * act.size * Math.min(1, act.S / (4 * kg))) / (kg + ARM));
// 닿는 것이 파고드는 넓이(m²)
export const bite = (c) => c.wd * (c.th + WEDGE);
// 그 일 가운데 재질을 바꾸는 데 쓰이는 몫. r 바라는 꼴 { deep th wd pan firm lean under room }. 적히지 않은 것은 묻지 않는다
export const gives = (r, c, act, on, by) => {
  const [dx, dy, dz] = act.dir,
    l2 = dx * dx + dy * dy + dz * dz || 1,
    Y = firmness(on.mat, on.wet, on.hot),
    A = bite(c);
  /* 한 번에 deep 만큼은 들어가거나 눌려야 남는다. 모자라면 튕긴다 */ let v = r.deep ? Math.min(1, impact(c, act) / (A * Y * r.deep)) : 1;
  v *= v;
  /* 닿는 것이 재질보다 무르면 제가 뭉개진다 */ v *= Math.min(1, c.hard / Y);
  if (r.th) v *= band(c.th, r.th);
  if (r.wd) v *= band(c.wd, r.wd);
  if (r.pan) v *= band(c.pan ?? c.th * c.wd, [r.pan]);
  if (r.firm) v *= band(c.hard, r.firm);
  /* lean 은 아래로 실려야 하는 몫의 범위다(1 곧게 내려, 0 옆으로) */ if (r.lean) {
    const p = (dy * dy) / l2;
    v *= Math.max(0.05, 1 - Math.max(0, r.lean[0] - p, p - r.lean[1]));
  }
  /* 받치는 것이 무르면 힘이 그리로 샌다. 얇은 것 밑으로는 힘이 퍼지지 못한다 */ if (by) {
    const s = sqrt(A) + 2 * (on.thick ?? 0.05),
      B = Math.min(by.area, on.area ?? 9, s * s);
    v /= 1 + (Y * A) / (by.hard * B);
    if (r.under) v *= Math.min(1, by.hard / r.under);
    if (r.room) v *= Math.min(1, by.area / r.room);
  }
  return v;
};
// 날로 굵기 deep(m), 넓이 area(m²)를 다 가르는 데 드는 일(J). 한 번에 다 들어가면 날의 두께만큼만 밀어내고, 아니면 튀어나갈 자리를 내느라 굵기의 절반쯤을 파낸다. 잠정
export const severs = (c, act, on, deep, area) => {
  const Y = firmness(on.mat, on.wet, on.hot),
    one = impact(c, act) / (bite(c) * Y);
  return area * Y * (c.th + WEDGE + 0.5 * Math.max(0, deep - one));
};
// 바람을 받는 것이 1초에 하는 일(J). sail 넓이(m²), v 바람(m/s). 바람의 힘은 빠르기의 세제곱이고 거친 천 날개는 다섯에 하나쯤 거둔다. 돌짝이 도는 빠르기에 끝이 있어 120W에서 그친다. 옛 force.js, 잠정
export const blows = (sail, v) => Math.min(120, 0.5 * 1.2 * sail * 0.2 * v * v * v);
