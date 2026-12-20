// 상점 — 웨이브 사이 상점(룬 · 젬을 이번 판 금화로 사서 판에 끼움) · 연구(무료 룬 하나) · 준비(판만 고침) · 새로고침 · 합치기 · 가방.
import { ownsRune } from '../../shared/rack.js';
import { emit } from '../0-base/events.js';
import { haveOf, defOf, holdNew, handToBag, holdFromBag, mergeUp, place, rotate, lift, sell } from '../2-rules/board.js';
import { syncBoard } from '../2-rules/spells.js';
import { waveEndGold } from '../2-rules/relics.js';
import { addPurse, spendPurse } from '../2-rules/score.js';
import { setPhase, startWave, startNight } from './night.js';

/** 상점에 나오는 조각 n개(가진 것은 최대 단계가 아니면 합치기로 나옴). onlyRunes면 룬만, 값 0(연구 — 무료). 틀: freeLeft -1은 「무료 수를 세지 않음」 */
export function pieceOffers(G, n, onlyRunes) {
  const C = G.C, B = G.board, R = G.rand, pool = [];
  for (const [t, L] of [['rune', C.RUNES], ['gem', C.GEMS]]) { if (onlyRunes && t === 'gem') continue; for (const k of Object.keys(L)) { if(B.weave && ownsRune(G.data.spells.kit,k,G.meta,B))continue; const h = haveOf(B, t, k); if (!h || h.lv < L[k].max) pool.push({ type: t, key: k }); } }
  for (let k = pool.length - 1; k > 0; k--) { const j = R.next() * (k + 1) | 0; [pool[k], pool[j]] = [pool[j], pool[k]]; }
  return pool.slice(0, n).map((o) => ({ ...o, price: onlyRunes ? 0 : defOf(C, o).price }));
}
/** 웨이브를 막음 → 웨이브 상점 */
export function offerPick(G) {
  const run = G.run, C = G.C; setPhase(G, 'shop');
  let bonus = C.SHOP.waveBonus;
  for (const g of waveEndGold(C, G.relics, { purse: G.score.purse, waveKills: G.score.waveKills, mason: G.score.mason })) { bonus += g; emit(G.E, 'interest', { v: g }); }
  addPurse(G.score, bonus); run.rerollCost = C.SHOP.rerollBase; run.shopKind = 'wave'; run.freeLeft = -1; run.offers = pieceOffers(G, C.SHOP.offers);
  openBoard(G);
}
export function openBoard(G) { G.dirty.screen = true; G.dirty.board = true; emit(G.E, 'open_board'); }
/** 지금 상점의 품목 목록(품목 + 가방에 든 조각) — 뷰의 offer 번호는 이 목록의 번호 */
export function offerList(G) { return [...(G.run.offers || []), ...(G.board.weave?[]:G.board.bag).map((pc) => ({ type: 'bagged', pc }))]; }
export function takeOffer(G, i) {
  const run = G.run, B = G.board, o = offerList(G)[i]; if (!o || o.sold) return;
  if (o.type === 'bagged') { if(B.weave)return; holdFromBag(B, o.pc); G.dirty.board = true; return; }
  if(B.weave && ownsRune(G.data.spells.kit,o.key,G.meta,B))return;
  if (G.score.purse < o.price || (o.price === 0 && run.freeLeft === 0)) return;
  const have = haveOf(B, o.type, o.key);
  if (have) { mergeUp(have); emit(G.E, 'merged', { type: o.type, key: o.key, lv: have.lv }); syncBoard(G); }
  else { if (B.hand) return; holdNew(B, o.type, o.key); if(B.weave) handToBag(B); }
  spendPurse(G.score, o.price); if (o.price === 0 && run.freeLeft > 0) run.freeLeft--; o.sold = true; emit(G.E, 'bought', { type: o.type, key: o.key });
  G.dirty.board = true; G.dirty.screen = true;
}
export function reroll(G) {
  const run = G.run; if (run.shopKind !== 'wave' || G.board.hand || !spendPurse(G.score, run.rerollCost)) return;
  run.rerollCost += G.C.SHOP.rerollStep; run.offers = pieceOffers(G, G.C.SHOP.offers); G.dirty.screen = true;
}
export function boardPlace(G, x, y) {
  const q = place(G.C, G.board, x, y);
  if (q) { syncBoard(G); emit(G.E, 'placed', { uid: q.uid }); } else if (G.board.hand) emit(G.E, 'notice', { id: 'no_fit' });
  G.dirty.board = true;
}
export function boardRotate(G, uid) { const hand = !!G.board.hand, r = rotate(G.C, G.board, uid); if (r === false) emit(G.E, 'notice', { id: 'no_room' }); else if (r && !hand) syncBoard(G); G.dirty.board = true; }
export function boardLift(G, uid) { if (lift(G.board, uid)) { syncBoard(G); G.dirty.board = true; } }
export function boardSell(G, uid) { if (G.run.shopKind === 'prep') return; // 조각은 영구 — 판 고치기에서는 팔지 않는다
 const hand = !!G.board.hand, v = sell(G.C, G.board, uid); if (v < 0) return; addPurse(G.score, v); if (!hand) syncBoard(G); G.dirty.board = true; G.dirty.screen = true; }
/** 상점의 「다음」: 웨이브 상점이면 다음 웨이브, 낮이면 다음 날 밤 */
export function shopNext(G) {
  const run = G.run; if (G.board.hand) return;
  if (run.shopKind === 'prep') { setPhase(G, 'plan'); return; } // 판 고치기 → 의뢰 계획으로
  if (run.shopKind === 'wave') { setPhase(G, 'fight'); startWave(G, run.wave + 1); } else { run.day++; startNight(G); }
}
