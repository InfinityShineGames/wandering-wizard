// 시험 · 장면용: 의뢰 흐름을 민다(로비 → 의뢰 받기 → 계획 칸을 넘겨 싸움까지).
/** 지금 있는 곳의 의뢰 id(없으면 첫 번째로 들어온 의뢰)를 받는다 */
export function accept(g, id) { const L = g.state.meta.prog; g.command({ cmd: 'accept', id: id ?? L.req.incoming[0].id }); return g.state.run; }
/** 계획에서 칸을 넘겨 싸움(또는 끝)까지. 돌려준 값: 지금 단계 */
export function toFight(g, max = 40) {
  for (let i = 0; i < max; i++) { const r = g.state.run; if (!r || r.phase !== 'plan') return r ? r.phase : null; g.command({ cmd: 'next_slot' }); }
  return g.state.run && g.state.run.phase;
}
/** 의뢰를 끝까지: 싸움은 night_end로 넘긴다 */
export function finish(g, max = 60) {
  for (let i = 0; i < max; i++) {
    const r = g.state.run; if (!r || r.phase === 'win' || r.phase === 'lose') return r && r.phase;
    if (r.phase === 'fight') { if (r.mode === 'offense') g.command({ cmd: 'debug', op: 'kill_enemies' }); else g.command({ cmd: 'debug', op: 'night_end' }); }
    else if (r.phase === 'choice') g.command({ cmd: 'choose', back: true });
    else if (r.phase === 'shop') g.command({ cmd: 'shop_next' });
    else g.command({ cmd: 'next_slot' });
  }
  return g.state.run && g.state.run.phase;
}
