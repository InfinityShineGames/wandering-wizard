// 힘이 닿으면 얼마나 듣나. 몸이 주는 것은 하나뿐이다: 무엇으로 · 무엇에 · 어느 쪽으로 · 얼마나 세게
// 무엇이 되는지는 재료의 성질(TURNS)이 알고, 여기서는 그 재료가 이번 힘을 받아들이는 몫(0~1)만 센다. 물건도 일도 사람도 이름을 모른다
// r 재료가 바라는 것 { deep th wd pan firm lean under room }, c 닿는 것 { w th wd pan hard }, act { dir [옆, 위, 앞], size 0~1 제 힘의 몇 할, S 그 사람이 드는 힘(kg) }, on 닿은 재료 { mat, wet, hot, thick, area }, by 받치는 것 { hard, area }
const sqrt = Math.sqrt,
  G = 9.8,
  /* 어른(드는 힘 12kg)이 온종일 이어 내는 힘이 48W 쯤 되게 잡았다. 손일을 이어 하는 사람의 기계 일은 50~75W 로 알려져 있다 */ POWER = 4,
  /* 한 번 휘두르는 데 드는 힘(J). 어른이 2kg 도끼를 휘두르면 떨어지는 무게까지 80J 남짓이다. 잠정 */ SWING = 8,
  /* 휘두를 때 함께 움직이는 팔의 무게(kg). 연장이 가벼우면 힘이 거의 팔에 남는다. 잠정 */ ARM = 1.2,
  /* 내려치는 높이(m) */ FALL = 1.2,
  /* 날은 들어갈수록 두꺼워진다. 1cm 들어갔을 때 늘어난 두께(m) */ WEDGE = 0.003;
const band = (v, [lo, hi]) => (v < lo ? v / lo : hi && v > hi ? hi / v : 1);
// 이 재료가 지금 얼마나 단단한가. 젖으면 무르고, 달구면 무르다
export const firmness = (m, wet = 0, hot = 20) => {
  let v = m.hard ?? 1e6;
  if (m.limp !== undefined) v *= 1 - (1 - m.limp) * wet;
  if (m.melt && hot > m.melt[0]) v *= 1 - (1 - m.melt[2]) * Math.min(1, (hot - m.melt[0]) / (m.melt[1] - m.melt[0]));
  return v;
};
// 팔의 힘 가운데 닿는 것에 실리는 몫. 가벼우면 팔에 남고, 들기 버거우면 덜 휘두른다
export const carries = (c, S) => (c.w / (c.w + ARM)) * (c.run ? 1 : Math.min(1, S / (4 * c.w)));
// 1분 동안 닿는 것이 하는 일(J)
export const labor = (c, act) => 60 * POWER * act.S * act.size * carries(c, act.S);
// 한 번 닿을 때의 세기(J). down 은 아래로 향한 몫이다. 사람이 맞을 때도 같은 세기다
export const impact = (c, act, down = 0) => (SWING * act.S * carries(c, act.S) + (c.run ? 0 : c.w * G * FALL * down)) * act.size;
// 그 일 가운데 재료를 바꾸는 데 쓰이는 몫
export function gives(r, c, act, on, by) {
  const [dx, dy, dz] = act.dir,
    l = sqrt(dx * dx + dy * dy + dz * dz) || 1,
    down = Math.max(0, -dy / l),
    E = impact(c, act, down),
    Y = firmness(on.mat, on.wet, on.hot),
    A = c.wd * (c.th + WEDGE);
  // 한 번에 deep 만큼은 들어가거나 눌려야 남는다. 모자라면 튕긴다
  let v = Math.min(1, E / (A * Y * r.deep));
  v *= v;
  // 닿는 것이 재료보다 무르면 제가 뭉개진다
  v *= Math.min(1, c.hard / Y);
  if (r.th) v *= band(c.th, r.th);
  if (r.wd) v *= band(c.wd, r.wd);
  if (r.pan) v *= band(c.pan, [r.pan]);
  if (r.firm) v *= band(c.hard, r.firm);
  // 방향: lean 은 아래로 실려야 하는 몫의 범위다(1 곧게 내려, 0 옆으로)
  if (r.lean) {
    const p = (dy * dy) / (l * l);
    v *= Math.max(0.05, 1 - Math.max(0, r.lean[0] - p, p - r.lean[1]));
  }
  // 받치는 것이 무르면 힘이 그리로 샌다. 얇은 것 밑으로는 힘이 퍼지지 못한다
  if (by) {
    const s = sqrt(A) + 2 * (on.thick ?? 0.05),
      B = Math.min(by.area, on.area ?? 9, s * s);
    v /= 1 + (Y * A) / (by.hard * B);
    if (r.under) v *= Math.min(1, by.hard / r.under);
    if (r.room) v *= Math.min(1, by.area / r.room);
  }
  return v;
}
// 바람을 받는 것이 1분에 하는 일(J). sail 넓이(m2), v 바람(m/s). 바람의 힘은 빠르기의 세제곱이고 거친 천 날개는 다섯에 하나쯤 거둔다. 돌짝이 도는 빠르기에 끝이 있어 120W 에서 그친다. 잠정
export const blows = (sail, v) => 60 * Math.min(120, 0.5 * 1.2 * sail * 0.2 * v * v * v);
export const FAIR = 4.5; // 여느 날의 바람(m/s). 잠정
