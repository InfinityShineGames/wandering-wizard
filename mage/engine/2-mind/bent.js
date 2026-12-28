// 성격. 값을 매기는 식의 손잡이마다 하나씩이고, 하나는 수 하나만 옮긴다(docs/NATURE.md). 무엇을 할지는 여기에 없다
// 타고난 것(m.inborn)은 그대로 있고, 지금의 성격(m.nature)은 겪은 것이 그것을 옮긴 것이다. 물려주는 것은 몸에 있는 타고난 것뿐이다
// 옮기는 법은 하나다: 손잡이가 매긴 값과 정말 온 것이 다르면, 정말 온 쪽으로 간다. 무엇을 겪으면 어디로 간다는 목록이 없다
const /* 하루 내내 25만큼 못 견디는 넓이. 여느 하루를 사는 값(docs/PEOPLE.md 의 2,238)과 같다. 겪은 것의 크기를 이것으로 잰다 */ DAY = 2250,
  /* 저마다의 가운데. 자료에 안 적힌 칸은 이것이다 */ EVEN = { 부지런: 0.5, 의지: 0.5, 성미: 0.5, 겁: 0.5, 창의력: 0.5, 응용력: 0.5, 고집: 0.5, 끌림: 0.5, 인정: 0.5, 정직: 0.5, 말수: 0.5, 소속: 0.5, /* 옛 갈래만 읽는다 */ 믿음: 0.5 },
  /* 타고난 데서 벗어나는 끝(veiled-realms 의 ±25) */ FAR = 0.25,
  /* 하루 사는 값을 이만큼 걸고 겪어야 끝의 반까지 간다(날). 하루에 옮겨지는 끝이 0.02(±2)가 되게 골랐다 */ HALF = 12;
export const even = (nature) => ({ ...EVEN, ...nature });
export const born = (m) => {
  m.inborn = { ...m.nature };
  /* 여태 겪은 것 { 손잡이: [위로, 아래로] } · 오늘 겪은 것 · 아직 값을 안 매긴 것 */ m.bent = {};
  m.today = {};
  m.marks = [];
};
// real 정말 온 것, priced 그 손잡이가 매긴 값. 둘 다 못 견디는 넓이다. side 손잡이를 올리면 매기는 값이 느는 쪽이면 1, 주는 쪽이면 -1
export const tell = (m, what, real, priced, side = 1) => {
  const v = ((real - priced) * side) / DAY;
  if (!(v > 1e-4 || v < -1e-4)) return;
  const [up, down] = m.today[what] ?? [0, 0];
  m.today = { ...m.today, [what]: v > 0 ? [up + v, down] : [up, down - v] };
};
// 하룻밤 자고 나면 그날 겪은 것이 배어든다. 하루는 아무리 커도 하루치다. 고집이 셀수록 덜 옮겨진다
export const sleep = (m) => {
  const L = Object.entries(m.today);
  if (!L.length) return 0;
  const stiff = HALF / (1.3 - 0.6 * m.nature.고집),
    fine = (x) => Math.round(x * 1e4) / 1e4;
  m.bent = { ...m.bent };
  m.nature = { ...m.nature };
  for (const [what, [up, down]] of L) {
    const [a, b] = m.bent[what] ?? [0, 0],
      s = 1 + up + down,
      y = fine(a + up / s),
      n = fine(b + down / s);
    m.bent[what] = [y, n];
    m.nature[what] = fine(Math.max(0, Math.min(1, m.inborn[what] + (FAR * (y - n)) / (y + n + stiff))));
  }
  m.today = {};
  return 1;
};
