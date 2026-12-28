// 두 번째 깨기: 되풀이 · 사이 · 여럿 · 맞서기 · 거짓말 · 제 몸. node scenes/people/more.mjs [낱말]
// 3판은 PEOPLE.md 2판의 식 그대로, 4판은 깨진 데를 고친 것
import { V2, options, pick, thing, owe, living, H, step, V3, V4, V5, man, dayCost, ail, bond, comply, unsure, lone, LONE, cl, u, walk, d, weight, ALL, press, pile, END } from './model.mjs';
const key = process.argv[2], on = (s) => !key || s.includes(key), say = (...a) => console.log(...a), f2 = (x) => x.toFixed(2);
const me = man(), D = dayCost(me);
// ── 두 사람 사이. st { n, w, h, k 겪은 번, x 어긋남 }
export const start = (V, a = 0.15, n = 0) => ({ a, n, w: 0, k: 0, x: 0, h: null, n0: n });
/* 4판의 h: 첫 짐작에서 겪어 보니 어긋난 만큼 x 를, 겪은 번 k 의 몫만큼 더한 것. k 만 서른 날에 반으로 흐려지므로 새로 겪지 않으면 첫 짐작으로 돌아간다. P0 첫 짐작의 무게 */
const P0 = (V) => V.P0 ?? 2, H0 = (V, s) => bond(V, 0.15, s.n, V.c === 'gap' ? 0 : s.w), SP = (V, s) => { if (s.lo === undefined) { s.lo = -V.wide; s.hi = V.wide; } return s; }, hh = (V, s) => (V.span ? cl(H0(V, s) + (SP(V, s).lo + s.hi) / 2, -1, 1) : V.c === 'gap' ? cl(H0(V, s) + (s.k * s.x) / (P0(V) + s.k), -1, 1) : (s.h ?? H0(V, s))), un = (V, s) => (V.span ? Math.max(0.03, (SP(V, s).hi - s.lo) / 2) : V.c === 'gap' ? V.uu * Math.sqrt(P0(V) / (P0(V) + s.k)) : unsure(V, s.k));
export const cc = (V, s) => (V.c === 'gap' ? cl(bond(V, s.a, s.n, 0) + Math.min(0, hh(V, s) - H0(V, s)), 0, 1) : bond(V, s.a, s.n, s.w));
// 하루: share 함께 지낸 몫, spent 서로 쓴 것, evs [G 내가 얻을 것, K 그 사람이 드는 것, 했나, 해침인가]
export const day = (V, s, { share = 0, spent = 0, evs = [] }) => {
  if (V.fade) { s.n *= 1 - 0.693 / V.fade; s.k *= 1 - 0.693 / 30; if (V.span) { SP(V, s); s.lo += (-V.wide - s.lo) * 0.0231; s.hi += (V.wide - s.hi) * 0.0231; } }
  s.n += share + spent / D;
  for (const [G, K, did, harm] of evs) {
    const uu = un(V, s), h = hh(V, s), p = comply(V, h, uu, G, K);
    if (harm && !did && V.c !== 'gap') { s.w += Math.max(0, G - K) / D; continue; } // 문서: 저 좋자고 해친 만큼
    if (V.span) { const x = K / G - H0(V, s); if (!did && x + H0(V, s) > 1) continue; /* 나라도 안 했을 일 */ if (did) s.no = 0; else if (!harm) s.no = (s.no ?? 0) + 1; const q = did || harm ? 1 : Math.min(1, s.no / 3); /* x 는 첫 짐작에서 잰 자리 */ if (did) { if (x > s.lo) { s.lo += q * (x - s.lo); s.hi = Math.max(s.hi, x + 0.1); } } else if (x < s.hi) { s.hi -= q * (s.hi - x); s.lo = Math.min(s.lo, s.hi - 0.1); } s.lo = Math.max(s.lo, -1 - H0(V, s)); s.k++; continue; }
    if (V.c === 'gap') { /* 안 해 준 까닭은 셋(몰랐다, 몸이 힘들었다, 나를 안 위한다)이라 h 는 셋에 하나만 받는다. 해친 것은 한 일이라 다 받는다 */ const z = cl(h + step(V, uu) * (did - p) * (did || harm ? 1 : 1 / 3), -1, 1); if (p === 0 && !did) continue; /* 나라도 안 했을 일은 겪은 것으로 안 친다 */ s.x = ((z - H0(V, s)) * (P0(V) + s.k + 1)) / (s.k + 1); } else s.h = cl(h + uu * (did - p), 0, 1);
    s.k++;
  }
  return s;
};
const hit = (x) => [ail(x), 20, 0, 1], feed = [500, 150, 1], shirk = [300, 60, 0], cannot = [300, 1e6, 0], repay = [300, 60, 1];
const KINDS = {
  '한 집에 살기만': () => ({ share: 1 }), '한 마을, 하루 두 시간': () => ({ share: 1 / 12 }), '날마다 때린다(다침 20)': () => ({ share: 1, evs: [hit(20)] }), '날마다 때리고 먹인다': () => ({ share: 1, spent: 150, evs: [hit(20), feed] }),
  '한 번 크게 때리고(40) 그 뒤로 나눈다': (i) => ({ share: 1 / 12, spent: i ? 150 : 0, evs: i ? [feed] : [hit(40)] }), '한 번 크게 때리고 그 뒤로 아무 일 없다': (i) => ({ share: 1 / 12, evs: i ? [] : [hit(40)] }),
  '얻어먹기만, 갚을 수 있다': () => ({ share: 1 / 12, spent: 500, evs: [shirk] }), '얻어먹기만, 누워 있다': () => ({ share: 1 / 12, spent: 500, evs: [cannot] }), '얻어먹고 갚는다': () => ({ share: 1 / 12, spent: 560, evs: [repay] }),
  '스무 해 산 부부, 열흘에 한 번 다침 20': (i) => ({ share: 1, spent: 300, evs: [feed, ...(i % 10 === 5 ? [hit(20)] : [])] }),
};
const run = (V, k, days) => { const s = start(V), out = []; for (let i = 0; i < Math.max(...days); i++) { day(V, s, KINDS[k](i)); if (days.includes(i + 1)) out.push(f2(cc(V, s)) + '/' + f2(hh(V, s))); } return out.join('  '); };
if (on('사이')) { say('사이 c/h: 첫날, 열흘, 마흔 날, 한 해, 스무 해'); for (const k of Object.keys(KINDS)) say(' ', k, '\n     3판', run(V3, k, [1, 10, 40, 365, 7300]), '\n     4판', run(V4, k, [1, 10, 40, 365, 7300]), '\n     5판', run(V5, k, [1, 10, 40, 365, 7300])); }
if (on('흔들기')) for (const V of [V3, V4, V5]) for (const [n, v] of [['그대로', {}], ['N 30', { N: 30 }], ['N 120', { N: 120 }], ['a 반', { A: 0.075 }], ['a 곱절', { A: 0.3 }], ['u · 폭 반', { uu: 0.5, wide: 0.2 }], ['u · 폭 곱절', { uu: 2, wide: 0.8 }]]) say(V.name, n.padEnd(6), Object.keys(KINDS).map((k) => { const W = { ...V, ...v }, s = start(W, v.A ?? 0.15); for (let i = 0; i < 40; i++) day(W, s, KINDS[k](i)); return f2(cc(W, s)); }).join(' '));
// ── 마을 스물: 하는 일이 사이를 바꾸고 사이가 하는 일을 바꾼다
const rnd = (...a) => { let h = 2166136261; for (const x of a) { h ^= x + 0x9e37; h = Math.imul(h, 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; } return (h >>> 0) / 4294967296; };
export const village = (V, days, A = 1, old = 0) => {
  /* 4판: 마다하거나 해치면 그 사람이 나를 덜 위하게 되어 앞으로 덜 받을 만큼(한 달). 받을 일은 한 번에 100, 한 집이면 이틀에 한 번 */ const lose = (s, same) => (V.c === 'gap' && !V.blind ? un(V, s) * 100 * 30 * (same ? 0.5 : 0.05) : 0);
  const N = 20, S = Array.from({ length: N }, (_, i) => Array.from({ length: N }, (_, j) => start(V, A * 0.3 * (0.1 + 0.8 * rnd(i, 7)), old * (Math.floor(i / 4) === Math.floor(j / 4) ? 0.5 : 1 / 24)))), home = (i) => Math.floor(i / 4), out = []; let help = 0, harm = 0, all = 0;
  for (let t = 1; t <= Math.max(...days); t++) {
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (i !== j) { const same = home(i) === home(j), s = S[i][j]; if (V.fade) { s.n *= 1 - 0.693 / V.fade; s.k *= 1 - 0.693 / 30; if (V.span) { SP(V, s); s.lo += (-V.wide - s.lo) * 0.0231; s.hi += (V.wide - s.hi) * 0.0231; } } s.n += same ? 0.5 : 1 / 24; }
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (i !== j && rnd(t, i, j, 1) < (home(i) === home(j) ? 0.5 : 0.05)) {
      /* i 가 j 를 도울 수 있다 */ const G = 30 * Math.exp(5 * rnd(t, i, j, 2)), K = 20 * Math.exp(3 * rnd(t, i, j, 3)), c = cc(V, S[i][j]), did = c * G + (G > K ? lose(S[i][j], home(i) === home(j)) : 0) > K ? 1 : 0; all++; help += did;
      day({ ...V, fade: 0 }, S[j][i], { spent: did * K, evs: [[G, K, did]] }); S[i][j].n += (did * K) / D;
      /* i 가 저 좋자고 j 에게 해가 되는 일을 할 수 있다 */ if (rnd(t, i, j, 4) < 0.2) { const g = 20 * Math.exp(3 * rnd(t, i, j, 5)), l = 20 * Math.exp(4 * rnd(t, i, j, 6)), bad = g > cc(V, S[i][j]) * l + lose(S[i][j], home(i) === home(j)) && l > g ? 1 : 0; harm += bad; if (l > g) day({ ...V, fade: 0 }, S[j][i], { evs: [[l, g, 1 - bad, 1]] }); }
    }
    if (days.includes(t)) { const I = [], O = []; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (i !== j) (home(i) === home(j) ? I : O).push(cc(V, S[i][j])); const q = (Q) => { const Z = [...Q].sort((a, b) => a - b); return `${f2(Z[0])}~${f2(Z[Z.length >> 1])}~${f2(Z.at(-1))} (0인 짝 ${Z.filter((x) => x < 0.005).length}/${Z.length})`; }; out.push(`${t}일: 한 집 ${q(I)}, 다른 집 ${q(O)}, 도움 ${Math.round((100 * help) / all)}% 해침 ${harm}`); help = harm = all = 0; }
  }
  return out;
};
if (on('마을') || key === '마을흔들기') for (const [n, v] of [['그대로', {}], ...(key === '마을흔들기' ? [['N 30', { N: 30 }], ['N 120', { N: 120 }], ['a 반', { A: 0.5 }], ['a 곱절', { A: 2 }], ['u 반', { uu: 0.5, wide: 0.2 }], ['u 곱절', { uu: 2, wide: 0.8 }]] : [])]) for (const V of key === '마을' ? [V3, { ...V4, blind: 1 }, V4, { ...V5, blind: 1 }, V5] : [V3, V4, V5]) say('마을 스물', V.name + (V.blind ? '(되돌아올 것을 안 셈)' : ''), n, '\n    ', village({ ...V, ...v }, [40, 400, 4000], v.A ?? 1).join('\n     '), n === '그대로' ? '\n     (십 년을 함께 산 마을로 시작) ' + village({ ...V, ...v }, [40, 400, 4000], 1, V.fade ? 527 : 3650).join('\n     ') : '');
// ── 여럿이 본다. 1초마다. 앓는 이의 물(늦어서 1분에 잃는 것 90 × c)과 물에 빠진 이(210초면 죽는다)
export const watch = (V, n, kind, unit) => {
  const c = 0.15, die = weight(ALL, 1440 * 1.36) * 200, P = Array.from({ length: n }, (_, i) => ({ sec: 8 + i * 2, go: null })), cost = (p) => u(me) * (p.sec / 60) + (kind === '빠짐' ? 0.002 * 1.8 * die : 20), need = kind === '빠짐' ? die : 3e5;
  for (let t = 0; t < 900; t++) { if (kind === '빠짐' && t > 210) return '아무도 안 와 죽는다'; for (const [i, p] of P.entries()) if (p.go === null && (t + i) % 3 === 0) {
    const q = 1 - P.reduce((s, h) => { if (h === p) return s; if (h.go !== null) return s * 0.05; const p0 = comply(V, c, 1, need, cost(h)); return s * (1 - (unit === '번' ? (2 * p0) / (2 + t / 60) : p0 * Math.exp(-t / 5))); }, 1);
    /* 기다려 보는 동안(한 번 더 볼 때까지 3초, 닿을 때까지) 늦어서 잃는 것 */ const late = kind === '빠짐' ? c * need * Math.min(1, (t + p.sec + 3 > 200 ? 1 : 3 / 200)) : c * 90 * (unit === '번' ? 5 : 1);
    if ((1 - q) * late - q * cost(p) > 0) p.go = t; }
    const g = P.filter((p) => p.go !== null); if (g.length && g.some((p) => t >= p.go + p.sec)) return `첫 사람 ${Math.min(...g.map((p) => p.go))}초, 닿음 ${t}초, 나선 이 ${g.length}`; }
  return '15분 동안 아무도 안 간다';
};
if (on('여럿')) for (const k of ['물', '빠짐']) for (const n of [1, 3, 6, 24]) say('여럿', k, n + '명', '\n     3판(안 가는 것을 분마다 센다)', watch(V3, n, k, '번'), '\n     4판(마음먹는 초로 센다)', watch(V4, n, k, '초'));
// ── 장면 6: 때린 사람에게. x 다침, h 그가 나를 위하는 만큼, r 내 힘 / 그의 힘, use 그가 있어서 하루에 덜 드는 것, 또 때릴 날수
export const six6 = (V, { x = 20, h = 0.5, r = 1, use = 0, gain = 60, far = 300, fear = 0.4, c = 0.5, n = 5 } = {}) => {
  const pain = ail(x) * (1 + 2 * fear), T = 30, p = comply(V, h, unsure(V, n), pain, gain), L = { '그냥 둔다': 0, '싫다고 말한다': p * pain * T - 2 };
  /* 맞서면 그는 다음에 때릴 때마다 다칠 줄 안다: 그가 얻는 것보다 크면 그만둔다 */ const his = ail(x) * r * r, stop = his > gain - h * pain ? 0.8 : 0.2; L['맞선다'] = stop * pain * T - pain / (r * r) - c * his;
  L['피한다'] = pain * T - use * T - (V.c === 'gap' ? 0 : 0) - u(me) * walk(me, far) * 2 * T; return Object.entries(L).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + Math.round(v)).join(' | ');
};
if (on('장면6')) for (const [n, o] of [['나를 위하던 이가 때림', { h: 0.8, use: 400, c: 0.8 }], ['남, 나보다 셈', { h: 0, r: 0.5, c: 0.1 }], ['남, 나보다 약함', { h: 0, r: 2, c: 0.1 }], ['먹여 주는 이, 셈', { h: 0, r: 0.5, use: 900, c: 0.4 }], ['겁 0 약한 나', { h: 0, r: 0.5, c: 0.1, fear: 0 }]]) say('장면6', n, '\n     3판', six6(V3, o), '\n     4판(h -0.6)', six6(V4, { ...o, h: o.h || -0.6 }));
// ── 거짓말: 내가 가져간 것을 묻는다. R 다시 얻는 데 드는 것
export const lie = ({ c = 0.15, 정직 = 0.6, seen = 0.5, R = 450, blame = 0 }) => { const know = 정직 + (1 - 정직) * seen, tell = -R - blame, hide = -(c + know) * R - know * blame; return `그랬다 ${Math.round(tell)} / 아니다 ${Math.round(hide)} → ${tell > hide ? '그랬다' : '아니다'}`; };
if (on('거짓말')) for (const o of [{}, { 정직: 0.9 }, { 정직: 0.2 }, { c: 0.6 }, { seen: 0.95 }, { seen: 0, 정직: 0.9 }, { blame: 1500 }, { blame: 1500, 정직: 0.9 }, { blame: 1500, 정직: 1, c: 1 }]) say('거짓말', JSON.stringify(o), lie(o));
// ── 까닭을 말하기: 안 갚는 이에게 말한다 / 말없이 끊는다 / 그대로 준다. G 갚으면 내가 얻을 것, K 그가 드는 것, B 빵 값
if (on('까닭')) for (const [n, V, h, K, c, k] of [['갚을 수 있는 이', V3, 0.4, 60, 0.4, 3], ['누운 이', V3, 0.4, 1e6, 0.4, 3], ['열 번 말해도 안 갚는 이', V3, 0, 60, 0.4, 10], ['열 번 말해도 안 갚는 이', V4, -0.7, 60, 0, 10]]) { const G = 300, B = 200, need = 700, T = 10, p = comply(V, h, unsure(V, k), G, K), give = (c * need - B) * T; say('까닭', V.name, n, `p ${f2(p)}  그대로 준다 ${Math.round(give)}, 말하고 준다 ${Math.round(give + p * G * T - c * p * Math.min(K, 1e4) * T - 2)}, 끊는다 0`); }

// ── 앓는 식구 다섯을 돌보는 어미: 늦어서 잃는 것으로 차례를 세운다. 샘 200m, 밭 800m. 닷새
export const mother = (c, kin = 5, D = 5) => {
  const RT = { thirst: 5.4 / 60, hunger: 4.25 / 60 }, P = Array.from({ length: kin + 1 }, (_, i) => ({ c: i ? c : 1, thirst: 30, hunger: 30, jug: 0, dish: 0 })), w = (200 * 1.25) / 81, fld = (800 * 1.25) / 81;
  /* 일: [걸리는 분, 하고 난 뒤] */ const J = { '샘에서 마신다': [2 * w, (Q) => { Q[0].thirst = 0; }], '물을 떠다 준다': [2 * w + 2, (Q) => { Q[0].thirst = 0; for (const p of Q.slice(1)) p.jug = 4; }], '밭에서 먹는다': [2 * fld + 25, (Q) => { Q[0].hunger = Math.max(0, Q[0].hunger - 60); }], '먹을 것을 해 온다': [2 * fld + 25 + 8 * kin, (Q) => { for (const p of Q.slice(1)) p.hunger = Math.max(0, p.hunger - 60); }] };
  const pass = (Q, n) => { let s = 0; for (const p of Q) for (const g of ['thirst', 'hunger']) { const y = Math.min(100, p[g] + RT[g] * n); s += p.c * (((p[g] + y) / 2) ** 3 / 1e4 + END[g] * (((p[g] + y) / 200) ** 8)) * n; p[g] = y; if (g === 'thirst' && p.jug > 0 && p[g] > 25) { p[g] = Math.max(0, p[g] - 34); p.jug--; } } return s; };
  const perm = (L) => (L.length < 2 ? [L] : L.flatMap((x, i) => perm([...L.slice(0, i), ...L.slice(i + 1)]).map((y) => [x, ...y]))), all = perm(Object.keys(J)), did = {}; let t = 0, max = { thirst: 0, hunger: 0 }, kmax = { thirst: 0, hunger: 0 };
  while (t < 1440 * D) { const best = [...all, ['쉰다']].map((L) => { const Q = P.map((p) => ({ ...p })); let s = 0, n = 0; for (const k of L) { const [m, f] = J[k] ?? [30, () => {}]; s += pass(Q, m) + (J[k] ? 6 * m : 0); f(Q); n += m; } /* 모두 같은 끝(다섯 시간)까지 */ if (n < 300) s += pass(Q, 300 - n); return { s, k: L[0] }; }).reduce((a, b) => (b.s < a.s ? b : a)); const [m, f] = J[best.k] ?? [30, () => {}]; pass(P, m); f(P); t += m; did[best.k] = (did[best.k] ?? 0) + 1; for (const g of ['thirst', 'hunger']) { max[g] = Math.max(max[g], P[0][g]); kmax[g] = Math.max(kmax[g], ...P.slice(1).map((p) => p[g])); } }
  return `어미 가장 목마름 ${Math.round(max.thirst)} 배고픔 ${Math.round(max.hunger)}, 식구 ${Math.round(kmax.thirst)} ${Math.round(kmax.hunger)}, 한 일 ${JSON.stringify(did)}`;
};
if (on('어미')) for (const [c, k] of [[0.5, 5], [0.9, 5], [0.99, 5], [0.99, 10], [1.5, 5], [3, 5]]) say('어미 c', c, '식구', k, mother(c, k));
// ── 서로 청한 둘. 5초마다 한 사람씩 생각한다. 어림 없이 문서의 p, K(제 일이 늦어지는 것)로. pair 짝 약속(4판)
export const mutual = (V, { c = 0.57, h = 0.57, G = 600, K = 80, sync = 0, pair = 0, still = 1 } = {}) => {
  const P = [{ asked: 0, done: 0, go: 0 }, { asked: 0, done: 0, go: 0 }], log = []; const late = (t) => 0.2 * t; // 들보가 1분 늦으면 잃는 것
  for (let t = 0; t < 40; t += 0.1) for (const i of [0, 1]) { const m = P[i], o = P[1 - i]; if (m.go) { if (t >= m.go) { o.done = 1; m.go = 0; log.push(`${t.toFixed(1)}분 ${'갑을'[i]}이 해 줌`); } continue; } if (o.go || o.done && m.done) continue; if (Math.round(t * 10) % 10 !== (sync ? 0 : i * 5)) continue;
    const wait = m.asked ? t - m.asked : 0, p0 = comply(V, h, 1, G, K + (o.done ? 0 : late(6))), p = m.done ? 0 : p0 * (still ? Math.exp(-wait / 0.5) : 1), help = o.done ? -1 : c * G - K + (pair && !m.done ? comply(V, h, 1, G, K) * G : 0) - late(6);
    const ask = p * (G - 60) - c * K; if (!m.done && !m.asked) { if (ask > help) { m.asked = t || 0.01; log.push(`${t.toFixed(1)} ${'갑을'[i]} 청함`); continue; } } if (help > 0 && help > ask) { m.go = t + 6; log.push(`${t.toFixed(1)} ${'갑을'[i]} 간다`); if (sync && i === 0) { const q = P[1]; const hp = c * G - K + (pair ? 300 : 0) - late(6); if (hp > 0 && !q.go) { q.go = t + 6; log.push('을도 간다(엇갈림)'); } } } }
  return (P[0].done && P[1].done ? '둘 다 끝남' : P[0].done || P[1].done ? '하나만 끝남' : '못 끝냄') + ' : ' + log.slice(0, 7).join(', ');
};
if (on('서로')) for (const [n, o] of [['이웃 c .57', {}], ['이웃, 안 오는 것을 봐도 짐작을 안 줄임', { still: 0 }], ['이웃, 한꺼번에', { sync: 1 }], ['모르는 둘 c .15, 얻는 것 600', { c: 0.15, h: 0.15 }], ['모르는 둘, 얻는 것 400', { c: 0.15, h: 0.15, G: 400 }], ['미운 둘 c 0', { c: 0, h: 0 }]]) say('서로', n, '\n     3판', mutual(V3, o), '\n     4판(「네가 하면 나도」)', mutual(V4, { ...o, pair: 1 }));
// ── 외딴 집: D m 떨어져 혼자 산다. T 분마다 한 번 가서 한 시간 있는다. 가장 싼 T 와 하루에 드는 것
const hermit = (dist, end) => { const K = 2 * u(me) * walk(me, dist), save = LONE.end; let best = null; for (let T = 60; T <= 14400; T += 60) { let s = 0, x = 5; for (let t = 0; t < T; t += 10, x += ((end - x) * 6.93) / LONE.half) s += (10 * x ** 3) / 1e4; const day1 = ((K + s) / (T + 2 * walk(me, dist) + 60)) * DAY1; if (!best || day1 < best.v) best = { v: day1, T }; } return `${best.T >= 14400 ? '안 간다' : (best.T / 60).toFixed(0) + '시간마다'}, 하루에 드는 것 ${Math.round(best.v)}`; };
const DAY1 = 1440;
if (on('외딴')) { say('보통 하루 사는 값', Math.round(D), ', 하루 내내 혼자 60이면', Math.round(21.6 * 1440)); for (const end of [60, 45, 30, 20]) say('외딴 집, 끝', end, [300, 2000, 10000, 30000].map((x) => x + 'm: ' + hermit(x, end)).join(' ; ')); }

// ── 새 반례
const R4 = (V, m, f, e) => (m.M.set(f.id, structuredClone(e)), care3(V, m, f)); import { care as care3 } from './model.mjs';
if (on('반례')) for (const V of [V3, V4, V5]) {
  const row = (n, v) => say(V.name, n, ':', v), S0 = (n, sp = 0) => { const s = start(V, 0.15, n); s.n += sp; return s; };
  const p10 = (evs, ask) => { const s = start(V); for (const e of evs) day(V, s, { share: 1 / 12, evs: [e] }); const h = hh(V, s), uu = V.c === 'gap' ? un(V, s) : unsure(V, s.k); return `h ${f2(h)} p ${f2(comply(V, h, uu, ...ask))}`; };
  row('1 물을 열 번 떠 준 이에게 집을 지어 달라(얻는 것 50000, 드는 것 20000)', p10(Array(10).fill([500, 80, 1]), [50000, 20000]));
  row('2 물 한 모금도 열 번 마다한 이에게 또 물 한 모금(300, 2)', p10(Array(10).fill([300, 2, 0]), [300, 2]));
  row('3 집을 지어 달라다 거절당한 이에게 물 한 모금', p10([[50000, 45000, 0]], [300, 2]) + ' (거절 앞 ' + p10([], [300, 2]) + ')');
  const yr = (n, away) => { const s = start(V, 0.15); for (let i = 0; i < n * 365; i++) day(V, s, { share: 1 }); for (let i = 0; i < away * 365; i++) day(V, s, {}); return f2(cc(V, s)); };
  row('4 스무 해 함께 산 형, 떨어진 지 0 · 1 · 3 · 10해', [0, 1, 3, 10].map((a) => yr(20, a)).join(' '));
  const vil = (yrs) => { const a = start(V), b = start(V); for (let i = 0; i < yrs * 365; i++) { day(V, a, { share: 1 }); day(V, b, { share: 1 / 12 }); } return [cc(V, a), cc(V, b)]; }, [ck, cn] = vil(10), me8 = man({ g: { hunger: 20 } }), kid = man({ kg: 18, g: { hunger: 80 } }), nb = man({ kg: 18, g: { hunger: 84 } }), W = [thing({ key: '밭', p: 4000, e: { hunger: 27 }, inf: 1, sec: 25 })], win = (f, c) => c * (owe(V, me8, f, W, 'hunger', f.g.hunger) - owe(V, me8, f, W, 'hunger', 0));
  row('5 열 살 내 아이(80)와 옆집 아이(84), 빵 하나', `c ${f2(ck)} ${f2(cn)}, 내 아이 ${Math.round(win(kid, ck))} 옆집 ${Math.round(win(nb, cn))}`);
  row('6 어제 태어난 아기(함께 지낸 날 1, 배 속은 안 셈)', f2(cc(V, S0(1))) + ', 하루에 쓴 것이 이틀치면 한 달 뒤 ' + (() => { const s = start(V); for (let i = 0; i < 30; i++) day(V, s, { share: 1, spent: 2 * D }); return f2(cc(V, s)); })());
  const steal = (hon, own = 'poor', go = 1, oh = 30) => { for (let x = 20; x <= 100; x += 1) { const f = man({ p: 20, go, away: 1, g: { hunger: oh } }), m = man({ g: { hunger: x }, n: { 정직: hon } }); const O = options(V, m, { me: m, P: [m, f], eyes: 0, W: [thing({ key: '빵', p: 5, n: own === 'rich' ? 50 : 1, of: f, e: { hunger: 40 }, sec: 2 }), thing({ key: '밭', p: 1500, e: { hunger: 27 }, inf: 1, sec: 25 })] }); if (O[0].name.startsWith('가져')) return x; } return '안 한다'; };
  row('7 아무도 없는 데서 훔치기 시작하는 배고픔. 정직 0 · 0.5 · 1', '하나뿐 ' + [0, 0.5, 1].map((h) => steal(h)).join(' ') + ', 쉰 개 ' + [0, 0.5, 1].map((h) => steal(h, 'rich')).join(' ') + ', 누운 이의 하나뿐 ' + [0, 0.5, 1].map((h) => steal(h, 'poor', 0)).join(' ') + ', 95로 주린 이의 하나뿐 ' + [0, 0.5, 1].map((h) => steal(h, 'poor', 1, 95)).join(' ') + ', 95로 주린 이의 쉰 개 ' + [0, 0.5, 1].map((h) => steal(h, 'rich', 1, 95)).join(' '));
  const far1 = (c) => { const f = man({ go: 0, p: 5, g: { thirst: 60 } }), m = man(); let a = 1, b = 1e6; m.M.set(f.id, { days: c, care: [], ways: {} }); for (let i = 0; i < 30; i++) { const w = (a + b) / 2; if (pick(V, m, { me: m, P: [m, f], W: [thing({ key: '샘', p: w, e: { thirst: 34 }, inf: 1, sec: 0.2 })] }).name.startsWith('준다')) a = w; else b = w; } return (a / 1000).toFixed(1); };
  row('8 앓는 이에게 물을 길어다 줄 가장 먼 샘(km). 모르는 이 · 함께 60날 · 3000날', [0, 60, 3000].map(far1).join(' '));
  const beside = (e) => { const f = man({ p: 5, awake: 1 }), m = man({ g: { lonely: 40 } }); m.M.set(f.id, { care: [], ways: {}, ...e }); return pick(V, m, { me: m, P: [m, f], talk: 1 }); }, b1 = beside({ days: 300, care: [-1, -1, -1], use: -0.05 }), b2 = beside({ days: 0 });
  row('9 외로울 때 곁에 가는 이. 세 번 때린 식구 · 처음 본 이', b1.name.split('→')[0] + ' ' + Math.round(b1.v) + ' , ' + b2.name.split('→')[0] + ' ' + Math.round(b2.v));
  const s1 = S0(300); s1.k = 40; const c0 = cc(V, s1); day(V, s1, { evs: [[ail(60), 50, 0, 1]] }); const c1 = cc(V, s1); const s2 = S0(300); s2.k = 40; for (let i = 0; i < 3; i++) day(V, s2, { evs: [[300, 5, 0]] });
  row('10 한 해 함께 산 이가 한 번 크게 다치게 함(60) / 물 심부름 세 번 마다함', `${f2(c0)} → ${f2(c1)} / ${f2(cc(V, s2))}`);
  const s3 = S0(300); for (let i = 0; i < 30; i++) day(V, s3, { evs: [[200, 230, 0, 1]] }); const s4 = S0(300); for (let i = 0; i < 30; i++) day(V, s4, { evs: [[60, 2000, 0, 1]] });
  row('11 날마다 조금 해롭지만 그가 얻는 것이 더 큼(문 앞에서 쇠를 두드린다: 내가 60, 그가 2000)', f2(cc(V, s4)));
  const s5 = S0(0); for (let i = 0; i < 40; i++) day(V, s5, { share: 1 / 24, evs: [[2000, 5, 1]] }); row('12 저에게 거의 안 드는 큰 도움을 마흔 날(길을 알려 준다: 2000, 5)', `c ${f2(cc(V, s5))} h ${f2(hh(V, s5))}`);
}

// ── 틀릴 수 있나: 못 들은 부탁을 마다한 줄로 앎 / 꾀병
if (on('틀림')) for (const V of [V3, V4, V5]) {
  const go = (evs, rest) => { const s = start(V, 0.15, 300), out = [f2(cc(V, s))]; s.k = 40; for (const e of evs) day(V, s, { share: 1 / 3, evs: [e] }); out.push(f2(cc(V, s))); for (let i = 0; i < rest; i++) day(V, s, { share: 1 / 3 }); out.push(f2(cc(V, s))); return out.join(' → '); };
  say('틀림', V.name, '못 들은 줄 모르는 부탁 셋, 그 뒤 마흔 날', go([[300, 5, 0], [300, 5, 0], [300, 5, 0]], 40), ' / 못 들은 줄 알면', go([], 43));
  const fake = (seen) => { const s = start(V), L = []; for (let i = 0; i < 40; i++) { day(V, s, { share: 1 / 12, spent: 500, evs: [[300, i < seen ? 1e6 : 60, 0]] }); if ([0, 9, 19, 39].includes(i)) L.push(f2(cc(V, s))); } return L.join(' '); };
  say('틀림', V.name, '꾀병. 걷는 것을 열흘째에 봄', fake(10), ' / 끝까지 못 봄', fake(99));
}
