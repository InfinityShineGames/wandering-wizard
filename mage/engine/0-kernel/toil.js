// 힘이 재료에 얼마나 듣나. 옛 force.js 의 식 그대로다. 몸이 주는 것은 무엇으로 · 어느 쪽으로 · 얼마나 세게뿐이다
// 법칙이 일을 셀 때와, 마음이 「이 연장이면 얼마나 걸릴까」를 어림할 때 같은 식을 쓴다. 마음은 겉으로 아는 단단함만 넣는다
const G = 9.8,
  /* 어른(드는 힘 12kg)이 온종일 이어 내는 힘이 48W쯤이다(손일을 이어 하는 사람은 50 ~ 75W) */ POWER = 4,
  /* 한 번 휘두르는 힘(J). 어른이 2kg 도끼를 휘두르면 80J 남짓 */ SWING = 8,
  /* 함께 움직이는 팔의 무게(kg) · 내려치는 높이(m) · 날이 1cm 들어갈 때 두꺼워지는 만큼(m). 잠정 */ ARM = 1.2,
  FALL = 1.2,
  WEDGE = 0.003;
const band = (v, [lo, hi]) => (v < lo ? v / lo : hi && v > hi ? hi / v : 1);
export const firmness = (m, wet = 0, hot = 20) => {
  let v = m.hard ?? 1e6;
  if (m.limp !== undefined) v *= 1 - (1 - m.limp) * wet;
  if (m.melt && hot > m.melt[0]) v *= 1 - (1 - m.melt[2]) * Math.min(1, (hot - m.melt[0]) / (m.melt[1] - m.melt[0]));
  return v;
};
// c 닿는 것 { w 무게, th 얇은 쪽, wd 넓은 쪽, pan 넓이, hard 단단함 } · S 드는 힘(kg) · size 0 ~ 1
const carries = (c, S) => (c.w / (c.w + ARM)) * Math.min(1, S / (4 * c.w));
// 1초 동안 닿는 것이 하는 일(J)
export const labor = (c, S, size) => POWER * S * size * carries(c, S);
// 그 가운데 재료를 바꾸는 데 쓰이는 몫 0 ~ 1. r 재료가 바라는 것 { deep th wd pan firm lean }
export const gives = (r, c, { dir: [dx, dy, dz], size, S }, on) => {
  const l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1,
    down = Math.max(0, -dy / l),
    E = (SWING * S * carries(c, S) + c.w * G * FALL * down) * size,
    Y = firmness(on.mat, on.wet, on.hot);
  let v = 1;
  if (r.deep) {
    v = Math.min(1, E / (c.wd * (c.th + WEDGE) * Y * r.deep));
    v *= v;
  }
  v *= Math.min(1, c.hard / Y);
  if (r.th) v *= band(c.th, r.th);
  if (r.wd) v *= band(c.wd, r.wd);
  if (r.pan) v *= band(c.pan, [r.pan]);
  if (r.firm) v *= band(c.hard, r.firm);
  if (r.lean) {
    const p = (dy * dy) / (l * l);
    v *= Math.max(0.05, 1 - Math.max(0, r.lean[0] - p, p - r.lean[1]));
  }
  return v;
};
// 어떤 갈래의 일인가: 날이 서면 가르고, 아래로 실리면 누르고 치고, 아니면 비비고 민다. 날로 보는 두께(m)는 잠정
export const wayOf = (c, [dx, dy, dz]) => (c.th < 0.003 ? 'cut' : dy * dy >= 0.5 * (dx * dx + dy * dy + dz * dz) ? 'down' : 'side');
// 물건이 닿는 데의 모양. 날이 적혀 있지 않으면 제 몸의 크기에서 어림한다. edge 자료의 날 · e 반 크기 셋 · kg · hard
export const contact = (edge, e, kg, hard) => {
  const z = [...e].sort((a, b) => a - b),
    th = edge?.th ?? z[0] * 0.6,
    wd = edge?.wd ?? z[1] * 0.6;
  return { w: kg, th, wd, pan: edge?.pan ?? th * wd, hard };
};
