// 원소 반응 — 대상의 상태(불탐 · 느림)와 맞힌 마법 종류로 반응(과부하 · 증기 · 초전도)을 찾는다.
/** 맞은 대상 e에 마법 종류 kind가 닿을 때 일어나는 반응(없으면 null) */
export function findReaction(C, kind, e) {
  const st = e.st || {};
  for (const X of C.REACTIONS) { if (X.by !== kind) continue; if (X.on === 'burn' ? st.burn > 0 : X.on === 'chill' ? e.slow > 0 : false) return X; }
  return null;
}
/** 반응을 대상의 상태에 적용한다(취약을 붙이고, 재료 상태를 지운다). 피해 곱(mult)을 돌려준다 */
export function applyReaction(X, e) {
  const st = e.st || (e.st = {}); let mul = 1;
  if (X.kind === 'mult') mul = X.k; else if (X.kind === 'vuln') { st.vuln = X.t; st.vulnK = X.k; }
  if (X.consume) { if (X.on === 'burn') st.burn = 0; else if (X.on === 'chill') e.slow = 0; }
  return mul;
}
