// 판 안 셈 — 쓰러뜨린 수 · 얻은 금화(판 밖으로 가져감) · 이번 판 금화(상점에서 씀) · 이번 웨이브 쓰러뜨린 수 · 쌓은 돌 수.
// 유물 식이 읽는 값(waveKills · purse · mason)이 여기 있다. 이 모듈의 함수로만 바꾼다.
export function createScore() { return { kills: 0, gold: 0, purse: 0, waveKills: 0, mason: 0 }; }
export function countKill(S, gold) { S.kills++; S.gold += gold; S.purse += gold; S.waveKills++; }
export function addPurse(S, n) { S.purse += n; }
/** 이번 판 금화를 n만큼 쓴다. 모자라면 거짓 */
export function spendPurse(S, n) { if (S.purse < n) return false; S.purse -= n; return true; }
export function setPurse(S, n) { S.purse = n; }
export function startWaveCount(S) { S.waveKills = 0; }
export function addStone(S) { S.mason++; }
export function resetStones(S) { S.mason = 0; }
/** 저장: 판 안 셈 */
export const saveScore = (S) => ({ ...S });
export const loadScore = (s) => ({ ...s });
