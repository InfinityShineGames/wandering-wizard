// 발생기에 끼울 수 있는 조합을 전부 돌려, 문이 열리는 것이 몇 개인지 센다.
import { Sim } from '../sim.js'; import { RUINS, lineOf } from '../ruins.js'; import { ACTS, CORES, WHENS, TRAITS } from '../laws.js';
export function* combos(R, full = false) {
  const N = R.slots.length; const seen = new Set();
  function* fill(i, w, a, lines) {
    if (i === N) { const L = lines.filter(Boolean), k = JSON.stringify(L.map((l) => [l.when, l.n, ...l.acts]).sort()); if (seen.has(k)) return; seen.add(k); yield L; return; }
    if (!full) yield* fill(i + 1, w, a, [...lines, null]);
    for (let x = 0; x < w.length; x++) { const w2 = w.filter((_, q) => q !== x); function* acts(n, rest, got) { if (got.length && (!full || n === 0)) yield* fill(i + 1, w2, rest, [...lines, lineOf(R, w[x], got)]); if (n) for (let y = 0; y < rest.length; y++) if (!CORES[rest[y]]) yield* acts(n - 1, rest.filter((_, q) => q !== y), [...got, rest[y]]); } yield* acts(R.slots[i], a, []); }
  }
  if (!R.forge) { yield* fill(0, R.when.map((_, i) => i), R.acts, []); return; }
  const cores = new Map(); const pick = (n, rest, got) => { if (got.length && (!full || !n)) { const k = [...got].sort().join(); if (!cores.has(k)) cores.set(k, [got, rest]); } if (n) rest.forEach((q, y) => pick(n - 1, rest.filter((_, i) => i !== y), [...got, q])); }; pick(R.forge, R.acts, []);
  for (const [got, rest] of cores.values()) { seen.clear(); for (const L of fill(0, R.when.map((_, i) => i), rest, [])) { L.traits = got; yield L; } }
}
export const melt = (T) => T.flatMap((t) => CORES[t]?.traits ?? [t]); // 통째 조각을 특성으로 푼다
export const opens = (id, lines, sec = 5) => { const s = new Sim(structuredClone(RUINS[id])); s.launch(lines, lines.traits && melt(lines.traits)); for (let i = 0; i < sec * 60 && !s.opened; i++) s.step(1 / 60); return s; };
export const text = (L) => (L.traits ? `[${L.traits.map((t) => (TRAITS[t] ?? CORES[t]).name).join('+')}] ` : '') + L.map((l) => `${l.n ? l.n + 'm ' : ''}${WHENS[l.when].name}→${l.acts.map((a) => (ACTS[a] ?? TRAITS[a]).short).join('+')}`).join(' / ');
if (process.argv[1].endsWith('all.mjs')) for (const id of Object.keys(RUINS)) { let n = 0; const ok = []; for (const L of combos(RUINS[id])) { n++; const s = opens(id, L); if (s.opened) ok.push(`${text(L)} (${s.time.toFixed(1)}초)`); } console.log(id, '조합', n, '열림', ok.length); ok.slice(0, 14).forEach((t) => console.log('   ', t)); }
