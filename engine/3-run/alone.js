// 마을 혼자 싸움 — 마법사가 없을 때 공격이 오면(PROGRESSION.md §5 · §9.2). 부품 하나: 입력(마을 상태 · 위협) → 출력(피해 · 결과).
// 지금은 계산(data/progress.json alone의 식). 확장 때 같은 입출력으로 실제 싸움을 돌린다.
/** v: {wall, folk, watch}(키운 것 − 피해), power · day: 위협. → {attack, defense, lost(쓰러진 마을 사람), broken(무너진 목책)} */
export function aloneFight(C, v, power, day) {
  const A = C.PROG.ALONE, env = { power, day, wall: v.wall || 0, folk: v.folk || 0, watch: v.watch || 0 };
  const attack = A.attack(env), defense = A.defense(env), d = { attack, defense };
  return { attack, defense, lost: A.lost(d), broken: A.broken(d) };
}
