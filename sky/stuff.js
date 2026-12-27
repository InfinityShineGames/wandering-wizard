// 물건의 성질을 묻는 곳. 이름은 자료에만 있고, 여기서는 「무엇으로 된, 이만한 것」으로만 답한다
import { STUFF as X, BODY, JOIN, FUEL } from './land.js';
import { MADE, BARE } from './lands/made_of.js';
import { gives } from './force.js';
const C = new Map();
export const MAT = (x, or) => {
  const k = x ?? or;
  let m = C.get(k);
  if (!m) {
    const o = X[x];
    C.set(k, (m = { start: 0, ...(o?.mat ?? MADE[or] ?? MADE.날것) }));
    if (o?.h || o?.raw || o?.d) m.heat = 0;
  }
  return m;
};
export const soft = (x) => !!X[x]?.mat?.soft;
// 머금은 물까지 친 무게
export const heavy = (x, l) => X[x].w * (l?.wet ? 1 + (l.wet - MAT(x).start) * MAT(x).sip : 1);
// 이것이 닿는 자리의 모양: w 무게(kg), th 얇은 쪽, wd 넓은 쪽(m), pan 떠 옮기는 넓이(m2), hard 단단함(Pa). null 은 맨손이다
// 따로 잰 적 없는 물건은 제 몸의 크기에서 어림한다. 둥글거나 모난 덩이는 한 귀퉁이로 닿는다
const SH = new Map();
export const shape = (x) => {
  let o = SH.get(x);
  if (o) return o;
  if (x === null || !X[x]) o = { ...BARE, hard: BARE.mat.hard };
  else {
    const e = X[x].edge ?? {},
      m = MAT(x);
    if (e.th) o = { w: X[x].w, th: e.th, wd: e.wd, pan: e.pan ?? e.th * e.wd, hard: m.hard };
    else {
      const z = [...(BODY[x]?.size ?? [0.05])].sort((a, b) => a - b),
        th = z[0] * 0.6,
        wd = (z[1] ?? z[0]) * 0.6;
      o = { w: X[x].w, th, wd, pan: th * wd, hard: m.hard };
    }
  }
  SH.set(x, o);
  return o;
};
// 몸에 닿을 때의 날과 끝(0~1). 같은 치수에서 나온다: 0.2mm 면 다 선 날이고 3mm 가 넘으면 날이 아니다
export const edge = (x) => {
  const e = X[x]?.edge ?? {};
  return { edge: e.th && e.wd > 0.05 ? Math.max(0, Math.min(1, (0.0032 - e.th) / 0.003)) : 0, tip: e.tip ?? 0 };
}; // 때는 것: 타면서 오래가고 불이 붙는 것. 억새는 금세 타 버리고 돌은 타지 않는다
const FU = Object.keys(X).filter((x) => {
  const m = MAT(x);
  return X[x].fuel || (m.heat && m.last >= 40 && !m.start && X[x].w <= 4 && (X[x].see ?? []).includes('마름'));
});
export const FUELS = FU,
  isFuel = (x) => FU.includes(x.split('~')[0]);
// 한 짐이 화덕에서 타는 동안과 세기
export const fuelJ = (x) => X[x].w * (MAT(x).heat ?? 0);
// 팔 때 얼마나 듣나(0~1). 어른이 이것으로 여느 땅을 내려찍을 때를 힘의 법칙에 그대로 넣은 값이다. 거의 안 들으면 0
const DG = new Map();
export const digs = (x) => {
  let v = DG.get(x);
  if (v === undefined) {
    v = gives(MADE.흙.takes, shape(x), { dir: [0, -1, 0], size: 1, S: 12 }, { mat: MADE.흙, wet: 0.4 });
    DG.set(x, (v = v < 0.08 ? 0 : v));
  }
  return v;
};
// 이을 때 쓰는 것: 곧고 긴 것(rod)과, 물이 겉으로 흐르는 넓은 것(sheet)
const LONG = 0.6,
  RS = () => {
    const L = {};
    if (JOIN) {
      L[JOIN.rod.x] = { ...JOIN.rod };
      L[JOIN.big.x] = { ...JOIN.big, heavy: 1 };
    }
    for (const x in X)
      if (!L[x] && BODY[x]?.form === 'log' && X[x].firm && BODY[x].size[0] >= LONG)
        L[x] = { x, half: BODY[x].size[0], r: BODY[x].size[1], hold: 34e6, stiff: 9e9, ...(X[x].w > 12 ? { heavy: 1 } : {}), ...X[x].rod };
    return L;
  };
// 마른 줄기를 엮어 편 것은 다 물을 흘린다
const SS = () => {
  const L = {};
  if (JOIN) L[JOIN.mat.x] = { ...JOIN.mat };
  for (const x in X) {
    const S = X[x].see ?? [];
    if (JOIN && !L[x] && (X[x].sheet || (X[x].mat.grass && S.includes('줄기') && S.includes('마름') && !S.includes('꼬임'))))
      L[x] = { ...JOIN.mat, x, ...X[x].sheet };
  }
  return L;
};
let rs = null,
  ss = null;
// 딛고 올라설 것: 단단하고 위가 평평하고, 무릎에서 허리 높이이고, 들어 옮길 수 있다
let sp = null;
export const STEPS = () =>
  (sp ??= Object.keys(X)
    .filter((x) => {
      const b = BODY[x];
      return (
        X[x].firm &&
        b &&
        !b.pour &&
        ['slab', 'stone', 'box'].includes(b.form) &&
        b.size[1] * 2 >= 0.18 &&
        b.size[1] * 2 <= 0.8 &&
        Math.min(b.size[0], b.size[2] ?? b.size[0]) >= 0.12 &&
        X[x].w <= 16
      );
    })
    .sort((a, b) => BODY[b].size[1] - BODY[a].size[1]));
export const RODS = () => (rs ??= RS()),
  SHEETS = () => (ss ??= SS()),
  isSheet = (x) => !!SHEETS()[x],
  KIND = (x) => SHEETS()[x] ?? RODS()[x] ?? JOIN?.rod;

// 도막: 부러지거나 잘린 것은 같은 것의 짧은 것이다. 길이만큼 가볍고, 길이만큼만 닿는다. 이름 뒤에 반 길이(cm)를 적는다
export const base = (x) => x.split('~')[0];
export function bit(x, half) {
  const b = base(x),
    h = Math.max(8, Math.round(half * 100)),
    k = b + '~' + h;
  if (X[k]) return k;
  const B = BODY[b],
    r = h / 100 / B.size[0],
    K = RODS()[b];
  X[k] = { ...X[b], w: Math.round(X[b].w * r * 1000) / 1000, val: (X[b].val ?? 0.2) * r * 0.6, bit: b };
  BODY[k] = { ...B, size: [h / 100, B.size[1], B.size[2] ?? B.size[1]] };
  if (K) RODS()[k] = { ...K, x: k, half: h / 100, heavy: X[k].w > 12 ? 1 : undefined };
  return k;
}
// 이어 하는 세계에 있는 도막을 다시 익힌다
export function recut(W) {
  const S = new Set();
  for (const r in W.store) for (const x in W.store[r]) S.add(x);
  for (const q of W.p) for (const x in q?.hand ?? {}) S.add(x);
  for (const f of W.frames ?? []) for (const q of f.parts) S.add(q.x);
  for (const o of W.run?.afloat ?? []) S.add(o.k);
  for (const q of W.p) for (const r in q?.mem.stock ?? {}) for (const x in q.mem.stock[r]) S.add(x);
  for (const x of S) if (x?.includes('~')) bit(x, +x.split('~')[1] / 100);
}

// 이것 대신 쓸 수 있는 것들. 때는 데에는 타는 것이, 덮고 꼬는 데에는 물이 겉으로 흐르는 풀이 다 된다. 몫은 같은 일을 하는 데 드는 만큼
const AL = new Map();
export const alike = (x) => {
  let L = AL.get(x);
  if (L) return L;
  const K = SHEETS()[x];
  L =
    x === FUEL
      ? FUELS.map((y) => [y, fuelJ(y) / fuelJ(FUEL)])
      : isCord(x)
        ? CORDS().map((y) => [y, 1])
        : X[x]?.dress
          ? Object.keys(X)
              .filter((y) => X[y].dress)
              .map((y) => [y, 1])
          : K
            ? Object.values(SHEETS()).map((q) => [q.x, (q.a * q.b) / (K.a * K.b)])
            : [[x, 1]];
  if (!L.some((o) => o[0] === x)) L.unshift([x, 1]);
  AL.set(x, L);
  return L;
};
export const count = (C, x) => {
  let n = 0;
  for (const [y, k] of alike(x)) if (C[y]) n += C[y] * k;
  return n;
};
export const holdsOf = (x) => X[x]?.holds ?? 0;

// 눈으로 견준 닮은 정도(0~1): 닿는 모양과 무게와 재질이 비슷할수록 1에 가깝다. 써 본 적 없는 것을 써 본 것에 비춰 짐작할 때 쓴다. 가운데 수들은 잠정
const LK = new Map(),
  LN2 = 0.6931;
// 몇 배나 다른가를 ln 으로. 어느 기기에서나 같게 곱셈과 나눗셈으로만 구한다
const far = (a, b) => {
  let r = a > b ? a / b : b / a,
    n = 0;
  while (r > 2) {
    r /= 2;
    n++;
  }
  const y = (r - 1) / (r + 1),
    q = y * y;
  return n * LN2 + 2 * y * (1 + q / 3 + (q * q) / 5 + (q * q * q) / 7);
};
export const akin = (x, y) => {
  if (x === y) return 1;
  const k = x + '|' + y;
  let v = LK.get(k);
  if (v === undefined) {
    const a = shape(x),
      b = shape(y),
      d = far(a.th, b.th) + far(a.wd, b.wd) + 0.5 * far(a.w, b.w) + 0.4 * far(a.pan, b.pan) + 0.25 * far(a.hard, b.hard);
    LK.set(k, (v = 1 / (1 + 0.5 * d * d)));
  }
  return v;
};
// 묶을 것: 꼬아 놓은 줄기나 실
let cs = null;
export const CORDS = () => (cs ??= Object.keys(X).filter((x) => x === JOIN?.cord.x || ((X[x].see ?? []).includes('꼬임') && !X[x].h))),
  isCord = (x) => CORDS().includes(x);
