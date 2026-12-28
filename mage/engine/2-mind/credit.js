// 덕을 돌린다. 몸이 달라지면 그때 하던 것과 곁에 있던 것의 덕(탓)으로 여긴다. 무엇의 덕인지는 틀릴 수 있다
// 먼저 제가 아는 대로 내다본다. 내다본 것과 다른 만큼만 놀랍고, 놀라운 만큼 그때 있던 것들을 두드러진 차례로 고쳐 안다
// 그래서 함께만 겪은 것은 갈라 알 수 없다. 따로 겪으면 옮겨 가고, 늘 함께면 굳는다(민간요법). 바른 답을 넣어 주는 데는 없다
// cues [{ key 무엇, x 얼마나(먹은 만큼 · 있은 시간), s 두드러진 만큼, b 지금 믿는 것 { 느낌: 하나마다 달라지는 만큼 } }]
// was 그 앞의 느낌, now 지금의 느낌. 돌려주는 것: [[key, 느낌, 새 믿음], …]
const /* 이만큼도 안 다르면 다른 줄 모른다(0 ~ 100). 잠정 */ FEEL = 1;
export const credit = (cues, was, now, quick) => {
  const L = cues.filter((c) => c.x > 0),
    all = L.reduce((s, c) => s + c.s * c.x * c.x, 0),
    out = [];
  if (!(all > 0)) return out;
  for (const g in now) {
    if (was[g] === undefined) continue;
    /* 다 풀린 뒤나 끝까지 간 뒤로는 얼마나 더인지 느낄 수 없다 */ const think = Math.max(0, Math.min(100, was[g] + L.reduce((s, c) => s + (c.b?.[g] ?? 0) * c.x, 0))),
      off = now[g] - think;
    if (Math.abs(off) < FEEL) continue;
    for (const c of L) out.push([c.key, g, (c.b?.[g] ?? 0) + (quick * off * c.s * c.x) / all]);
  }
  return out;
};
