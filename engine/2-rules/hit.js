// 피해 한 번 — 마법 피해는 반응 → 취약 → 유물 → 마력(판 밖 강화) 차례로 계산하고, 상태(불탐 · 느림)를 붙인다.
// 사건: dmg(맞음 · 떠오르는 숫자) · reaction · relic · blast · die
import { emit } from '../0-base/events.js';
import { alive, dist } from '../1-world/actors.js';
import { isEnemy, foe, hostile, isPerson, liveTownsfolk } from './units.js';
import { blamePerson } from './blame.js';
import { findReaction, applyReaction } from './reactions.js';
import { applyRelics } from './relics.js';
import { countKill } from './score.js';

/** e가 src에게 d만큼 맞는다. (kx,kz) 밀림. info가 있으면 마법 피해: {kind, tick, status, add, noReact} */
export function hurt(G, e, d, src, kx, kz, info) {
  const H = G.C.RULES.hit;
  if (!alive(e) || e.grow < H.min_grow) return;
  let mul = 1, blast = null;
  if (src && src.team === 'player' && foe(G, e) && G.inRun) {
    if (info) { const r = calcHit(G, e, d, info); mul = r.d / Math.max(1e-6, d); d = r.d; blast = r.blast; } // 틀: 1e-6은 0으로 나누지 않게
    d *= G.wiz.power;
  }
  e.hp -= d; const kb = e.fixed ? 0 : e.boss ? H.boss_knock : 1; e.kvx += (kx || 0) * kb; e.kvz += (kz || 0) * kb;
  emit(G.E, 'dmg', { id: e.id, x: e.x, z: e.z, v: d, mul, who: e === G.player ? 'wiz' : foe(G, e) ? 'enemy' : 'ally', ...(info && info.tick && d < H.quiet_below ? { quiet: 1 } : {}) });
  if (info && alive(e)) {
    const S = G.C.SPELL_STATUS[info.status || info.kind], add = info.add || {};
    if ((S && S.burn) || add.burn) { const B = (S && S.burn) || G.C.BURN, st = e.st || (e.st = {}); st.burn = B.t; st.dps = B.dps; }
    if (add.chill && foe(G, e)) e.slow = Math.max(e.slow, G.C.RULES.status.chill_t);
  }
  if (blast) doBlast(G, blast);
  if (e === G.player) G.wiz.lastHurt = 0;
  if (e.ai === 'villager' && src && hostile(G, e, src)) { e.think = 0; e.tgt = src; }
  if (!isPerson(e) && e !== G.player && src && hostile(G, e, src) && dist(src, e) < H.retarget_d && G.rand.next() < H.retarget_p) e.tgt = src;
  if (e.hp <= 0) { if (src === G.player && isPerson(e)) blamePerson(G, e); die(G, e); }
}
export function die(G, e) {
  e.dead = true; e.deadT = 0; e.label = ''; e.hp = 0;
  if (isEnemy(e) && G.inRun) countKill(G.score, e.gold);
  emit(G.E, 'die', { id: e.id, x: e.x, z: e.z, kind: e.kind });
  if (e === G.player) G.wizDown = G.C.RULES.wizard.down_t;
}
/** 마법 피해 계산: 반응 → 취약 → 유물. 폭발 반응이면 blast를 돌려준다 */
export function calcHit(G, e, d, info) {
  const C = G.C, st = e.st || (e.st = {});
  const reaction = !info.tick && !info.noReact ? findReaction(C, info.kind, e) : null;
  const ctx = { kind: info.kind, tick: !!info.tick, burning: st.burn > 0, chilled: e.slow > 0, boss: !!e.boss, fullHp: e.hp >= e.maxhp - 0.01, // 틀: 0.01은 소수 오차 여유
    reaction: reaction && reaction.id,
    villagers: liveTownsfolk(G), waveKills: G.score.waveKills, mason: G.score.mason, purse: G.score.purse };
  let v = d;
  if (reaction) { emit(G.E, 'reaction', { id: reaction.id, x: e.x, z: e.z }); v *= applyReaction(reaction, e); }
  if (st.vuln > 0) v *= st.vulnK; // 취약은 반응이 시간(vuln)과 배율(vulnK)을 함께 붙인다
  v = applyRelics(C, G.relics, G.E, v, ctx);
  const blast = reaction && reaction.kind === 'blast' ? { x: e.x, z: e.z, r: reaction.r, dmg: v * reaction.k, id: reaction.id, from: e } : null;
  return { d: v, blast };
}
/** 폭발 반응: 둘레의 다른 적에게 반응 없는 마법 피해 */
export function doBlast(G, b) {
  emit(G.E, 'blast', { x: b.x, z: b.z, r: b.r, id: b.id });
  for (const w of G.A.list) if (!w.dead && foe(G, w) && w !== b.from && Math.hypot(w.x - b.x, w.z - b.z) < b.r + w.r) {
    const K = G.C.RULES.hit.blast_knock, d = Math.max(0.01, Math.hypot(w.x - b.x, w.z - b.z)); // 틀: 0.01은 0으로 나누지 않게
    hurt(G, w, b.dmg, G.player, (w.x - b.x) / d * K, (w.z - b.z) / d * K, { kind: b.id, noReact: true });
  }
}
