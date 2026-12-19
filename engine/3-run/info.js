// 아는 것 — 공격 시각을 아는가(attack_time), 멀리 있어도 소식이 닿는가(news)(PROGRESSION.md §5).
// 원인은 정해진 목록이 아니다: data/knowledge.json의 원인마다 무엇을 알게 해 주는지 스스로 밝힌다(action · grown · relic).
// 의뢰가 처음부터 알려 주면(tell) 공격 시각은 안다.
/** has: {action(id) — 이번 의뢰에서 그 일을 했나, grown(key) — 그 마을이 키운 것, relic(id) — 가진 유물} */
export function knows(C, grant, has, tell = false) {
  if (grant === 'attack_time' && tell) return true;
  for (const s of C.PROG.KNOWLEDGE) {
    if (!s.grants.includes(grant)) continue;
    if (s.kind === 'action' && has.action(s.key)) return true;
    if (s.kind === 'grown' && has.grown(s.key) > 0) return true;
    if (s.kind === 'relic' && has.relic(s.key)) return true;
  }
  return false;
}
