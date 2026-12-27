// 세계의 법칙 — 데이터. 물체(마법 · 늑대 · 상자 · 물)는 모두 T(온도 °C) · Q(전하) · W(젖음 0~1)를 가지며 같은 법칙으로 변한다.
export const AMBIENT = 12;
export const MAT = {
  flesh: { g: 0.2, gWet: 0.75, cap: 1.2, rest: 38, fuel: 0.3, ignite: 128, burnFuel: 0.075, burnDmg: 11 },
  wood:  { g: 0.02, gWet: 0.35, cap: 1.0, rest: AMBIENT, fuel: 1, ignite: 105, burnFuel: 0.03 },
  stone: { g: 0.01, gWet: 0.15, cap: 2.5, rest: AMBIENT },
  metal: { g: 1, gWet: 0, cap: 1.6, rest: AMBIENT, C: 1.6 },
  water: { g: 0.95, gWet: 0, cap: 1, rest: AMBIENT, C: 4 },
  spark: { g: 1, gWet: 0, cap: 0.7, rest: AMBIENT, C: 1 },
};
export const LAW = {
  freeze: -8, melt: 0, boil: 100, condense: 92,
  iceG: 0.05, steamG: 0.4,
  flameT: 260, flameK: 1.5, flameH: 1.7,       // 불꽃 자리에 든 물체는 이만큼 빨리 데워진다
  drift: 0.05,                                // 온도가 제자리로 돌아가는 빠르기
  dry: 0.03, shockDmg: 2.7, shockDrain: 2.3, leak: 0.55, conduct: 8, stunQ: 12,
  poolR: 1.95, chunkR: 0.5, steamR: 2.3,
  emitT: 130, emitQ: 100, emitR: 0.75,
  gravity: 14,
  senseR: 3.6, seekR: 6, turn: 12, wetCool: 16, // 젖은 몸은 겉이 이만큼 차다
};
// 무게: dense는 「밀도」 하나가 더하는 무게의 비, jolt는 부딪힌 세기가 받침에 주는 순간의 무게
export const HEFT = { g: 11, dense: 0.4, wet: 0.1, leak: 0.02, jolt: 0.12, cap: 6 };
// 돌: str은 이음매 1 m²가 버티는 무게, w는 1 m³의 무게. bite는 부딪힌 세기가 파내는 깊이. tip은 50톤 탑을 통째로 넘기는 세기(약 86kJ — 세기 1이 0.31kJ). 달군 돌이 갑자기 식으면 frail만큼만 버틴다.
export const STONE = { str: 25, w: 2.4, dense: 0.25, bite: 0.06, tip: 278, kick: 62, deep: 1.05, min: 0.1, hot: 170, frail: 0.18, burst: 46, spin: 1.15, crush: 5.5 };
// 재료: 무엇으로 되어 있는지가 나머지를 정한다. 물건 이름은 어디에도 없다
// w 무게(톤/m³) · str 이음매 1m²가 버티는 무게(톤) · ten 이음매 1m²를 당겨 떼는 힘(톤) · glue 이음매 1m²를 끊는 세기 · ignite 불붙는 온도 · burn 두께 10cm가 타는 초 · cap 데우기 힘든 정도
export const STUFF = {
  stone: { name: '돌', w: 2.4, str: 25, ten: 1, glue: 10, cap: 2.5 }, mud: { name: '흙벽', w: 1.5, str: 14, ten: 0.5, glue: 6, cap: 2 },
  wood: { name: '나무', w: 0.65, str: 1200, ten: 500, glue: 34, bend: 1, cap: 1, ignite: 105, burn: 38, flame: 260 }, thatch: { name: '짚', w: 0.18, str: 14, ten: 2, glue: 9, cap: 0.6, ignite: 85, burn: 11, flame: 290 },
  leaf: { name: '잎', w: 0.033, str: 60, ten: 120, glue: 10, cap: 0.5, ignite: 110, burn: 1.6, flame: 250 }, metal: { name: '쇠', w: 7.8, str: 6000, ten: 3000, glue: 300, bend: 1, cap: 1.6 }, pitch: { name: '기름 먹인 천', w: 0.4, str: 60, ten: 40, glue: 20, cap: 0.6, ignite: 80, burn: 240, flame: 280 }, crop: { name: '열매', w: 1, str: 10, ten: 5, glue: 3, cap: 3 },
  glass: { name: '유리', w: 0.47, str: 60, ten: 20, glue: 3, cap: 1.2 },
};
export const GRASS = { ignite: 120, burn: 3.4, dry: 0.21, heat: 190, wet: 0.45 }, FIRE = { tick: 0.2, k: 0.3, reach: 0.45, up: 1.5 }; // 불은 조각에서 조각으로, 위로 더 잘 옮는다
export const stuff = (p) => STUFF[p.sort ?? 'stone'];
// 손의 힘: 때리는 힘(J), 미는 힘(N·s), 던지는 힘(J), 드는 무게(kg). 사람마다 다르다
export const ARM = { hit: 130, push: 150, throw: 260, lift: 45 }, joules = 310, bruise = (E) => Math.min(95, 0.5 * Math.sqrt(E)); // 세기 1은 약 310J
// 때리는 세기 = 무게 × 빠르기². 가속 하나가 빠르기를 speed배로 만들어 세기는 그 제곱으로 커진다
export const BLOW = { speed: 1.34, dense: 5, max: 7 };
export const blow = (base, k, D, A) => (base + (k >= 0 ? D * BLOW.dense : 0)) * BLOW.speed ** (2 * Math.min(BLOW.max, A));
// 특성 — 던지는 것을 이루는 조각. 날아간 뒤에 바꿀 때도 같은 조각을 쓴다.
export const TRAITS = { hot: { name: '고온', short: '고온' }, cold: { name: '저온', short: '저온' }, bind: { name: '구속', short: '구속' }, spread: { name: '확산', short: '확산' }, wet: { name: '수분', short: '수분' }, volt: { name: '전기', short: '전기' }, dense: { name: '밀도', short: '밀도' }, swift: { name: '가속', short: '가속' } };
export const STEP = { water: { hot: 130, cold: -52 }, spark: { hot: 288, cold: -288 } }; // 온도 특성 하나가 바꾸는 만큼. 물은 잘 뜨거워지지 않는다
// 구속하면 작게 뭉치고, 확산하면 부풀며 느려지고 품은 것을 모두 데우거나 식힌다
export const CLOUD = { r: 2.1, grow: 3.4, shrink: 11, drag: 1.7, stop: 2.2, life: 2.6, heat: 1.5, cool: 0.3 };
export const sizeOf = (mat, k) => (k > 0 ? (mat === 'water' ? 0.3 : 0.2) : k < 0 ? CLOUD.r : 0.6);
// 특성 → 던지는 것. 얼음구든 이름 없는 덩이든 모두 여기서 나온다.
export function forge(traits) {
  const n = (t) => traits.filter((q) => q === t).length, water = n('wet') > 0, mat = water ? 'water' : 'spark', S = STEP[mat], k = Math.sign(n('bind') - n('spread')), D = n('dense'), A = n('swift'), Q = n('volt') * 100, ice = water && n('cold') > n('hot');
  return { mat, k, D, A, T: AMBIENT + n('hot') * S.hot + n('cold') * S.cold, Q, r: k < 0 ? 0.6 : sizeOf(mat, k), speed: (water ? 9.5 : Q ? 24 : 13) * (D ? 0.85 : 1) * BLOW.speed ** A, arc: water && k >= 0 ? 1 / (1 + A) : 0, blunt: k < 0 ? 0 : ice ? 12 : 2 };
}
// 통째로 배우는 것 — 특성 묶음에 붙은 이름
export const TRAIT_COST = { hot: 8, cold: 6, bind: 6, spread: 6, wet: 6, volt: 8, dense: 10, swift: 14 };
export const costOf = (traits) => traits.reduce((n, t) => n + TRAIT_COST[t], 0);
const core = (name, traits) => ({ name, traits, cost: costOf(traits), ...forge(traits) });
export const CORES = { ice: core('얼음구', ['wet', 'cold', 'bind']), spark: core('전하', ['volt', 'bind']), ember: core('열구', ['hot', 'bind']) };
// 속을 바꾼 마법: 특성이 이름 붙은 묶음과 같아지면 다시 그 이름이다
export const traitsOf = (s) => s.traits ?? CORES[s.core].traits;
const same = (a, b) => [...a].sort().join() === [...b].sort().join();
export const coreOf = (traits) => Object.keys(CORES).find((k) => same(CORES[k].traits, traits)) ?? null;
export const baseName = (s) => { const t = traitsOf(s), k = coreOf(t); return k ? CORES[k].name : t.map((q) => TRAITS[q].short).join('·'); };
export const describe = (t) => { const f = forge(t); return [f.k > 0 ? '작게 뭉친' : f.k < 0 ? '넓게 퍼지는' : '흐트러진', f.D ? '무거운' : '', f.A ? '빠른' : '', f.Q ? '전기 띤' : '', f.mat === 'water' ? (f.T < 0 ? (f.k < 0 ? '서리 안개' : '얼음') : f.T > 95 ? '끓는 물' : f.k < 0 ? '안개' : '물') : f.T > 90 ? (f.k < 0 ? '불길' : '불덩이') : f.T < -40 ? '냉기' : '기운'].filter(Boolean).join(' '); };
// 하는 일(배워야 적을 수 있다)
export const ACTS = {
  heat:  { name: '열을 낸다', short: '열', cost: 7 },
  cold:  { name: '냉기를 낸다', short: '냉기', cost: 7 },
  volt:  { name: '전기를 낸다', short: '전기', cost: 7 },
  swift: { name: '빨라진다', short: '가속', cost: 14, inner: true },
  dense: { name: '무거워진다', short: '밀도', cost: 7, inner: true },
  bind:  { name: '뭉친다', short: '구속', cost: 7, inner: true },
  spread: { name: '퍼진다', short: '확산', cost: 7, inner: true },
  wet:   { name: '물기를 머금는다', short: '수분', cost: 7, inner: true },
  burst: { name: '터진다', short: '폭발', cost: 7 },
  split: { name: '셋으로 나뉜다', short: '분열', cost: 7 },
  seek:  { name: '그쪽으로 향한다', short: '추적', cost: 7, needs: 'sense' },
  avoid: { name: '비켜 간다', short: '회피', cost: 7, needs: 'sense' },
};
// 때 — 마법이 제 몸으로 겪는 일이라 배우지 않아도 안다
export const WHENS = {
  cast:   { name: '쏘자마자' },
  dist:   { name: '날아가면', unit: 'm', min: 1, max: 9, step: 1, init: 3 },
  time:   { name: '지나면', unit: '초', min: 0.5, max: 4, step: 0.5, init: 1 },
  hit:    { name: '부딪히면' },
  melt:   { name: '녹으면' },
  freeze: { name: '얼면' },
  charge: { name: '전기를 띠면' },
  boil:   { name: '끓으면' },
  // 바깥의 일은 감지를 배워야 안다. 감지는 양을 잴 뿐, 늑대인지 사람인지는 모른다.
  sWet:  { name: '젖은 것이 가까우면', sense: 'wet' },
  sHot:  { name: '따뜻한 것이 가까우면', sense: 'heat' },
  sCold: { name: '찬 것이 가까우면', sense: 'heat' },
  sVolt: { name: '전기 띤 것이 가까우면', sense: 'volt' },
};
export const SENSES = {
  wet:  { name: '습도 감지', text: '젖은 것이 가까이 있는지 안다', whens: ['sWet'] },
  heat: { name: '열 감지', text: '따뜻한 것과 찬 것이 가까이 있는지 안다', whens: ['sHot', 'sCold'] },
  volt: { name: '전하 감지', text: '전기를 띤 것이 가까이 있는지 안다', whens: ['sVolt'] },
};
export const FEEL = { sWet: (b) => b.W > 0.5 || (b.mat === 'water' && b.state !== 'ice'), sHot: (b) => b.T > 30, sCold: (b) => b.T < 4, sVolt: (b) => b.Q > 8 };
export const spellCost = (s) => costOf(traitsOf(s)) + s.lines.reduce((n, l) => n + l.acts.reduce((m, a) => m + ACTS[a].cost, 0), 0);

// 부딪힐 때의 세기를 책에서 미리 본다: 부딪히기 전에 일어날 만한 줄만 더한다
export const force = (s) => { const f = forge(traitsOf(s)); let D = f.D, A = f.A; for (const l of s.lines) if (['cast', 'dist', 'time'].includes(l.when)) for (const a of l.acts) { if (a === 'dense') D++; if (a === 'swift') A++; } return Math.round(blow(f.blunt, f.k, D, A)); };
