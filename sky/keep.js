// 물건이 놓인 자리. 세계는 이 자리에 손이 닿아야 물건을 옮기고, 화면은 이 자리에 있는 만큼 그린다
import { HOMES, LAMPS, ARM, GROUND } from './land.js';
import { local, HW, SHELF, POT, WORK, TABLE, R12, sq, MEMO } from './solid.js';
import { free, parted } from './nav.js';
const { PLACE = {}, NOOK = {} } = GROUND,
  C = new Map();
export const REACH = 0.88; // 팔 하나에 몸을 조금 숙인 만큼. 앉아서는 앞의 탁자밖에 닿지 않는다
// 어떤 자리들에 손이 닿게 설 수 있는 곳
const stands = (P, R = [0.45, 0.55, 0.65, 0.75, 0.85]) => {
  const S = [];
  for (const [a, , b] of P)
    for (const r of R)
      for (const d of R12) {
        const p = [a + d[0] * r, b + d[1] * r];
        if (free(...p) && !parted(...p, a, b) && !S.some((q) => sq(q[0] - p[0]) + sq(q[1] - p[1]) < 0.04)) S.push(p);
      }
  return S;
};
const D = new Map();
MEMO.push(D, C);
export function around(p) {
  const key = `${p[0]} ${p[2]}`;
  let S = D.get(key);
  if (!S) {
    if (D.size > 4000) D.clear();
    S = stands([p]);
    if (!S.length) {
      S = stands([p], [1.0, 1.15, 1.3]);
      S.far = 1;
    }
    D.set(key, S);
  }
  return S;
} // 구석에 굴러 들어간 것은 엎드려 팔을 끝까지 뻗는다
export const LONG = 1.34;
// 일하는 자리: 집은 솥, 등은 등 앞, 밭은 그 뙈기(world.js 가 준다). 따로 없는 곳에서는 제 앞에 놓고 한다
export function work(ref, tab) {
  if (ref[0] === 'r') {
    const h = HOMES['h' + ref.slice(1)],
      [a, b] = local(h, HW + 0.62, 0.5);
    return [[a, 0.1, b]];
  }
  if (ref[0] === 'h') {
    const [a, b] = local(HOMES[ref], ...(tab ? TABLE : POT));
    return [[a, 0.7, b]];
  }
  if (ref[0] === 'l') {
    const i = +ref.slice(1),
      [x, z] = LAMPS[i];
    return [[x + ARM[i][0], 1.9, z + ARM[i][1]]];
  }
  return WORK[ref] ?? null;
}
export function keep(ref, x) {
  const key = ref + ' ' + (ref[0] === 'h' || PLACE[ref]?.[x] ? x : '');
  if (C.has(key)) return C.get(key);
  let P = PLACE[ref]?.[x] ?? PLACE[ref]?.[''] ?? null;
  if (ref[0] === 'h') {
    const h = HOMES[ref],
      at = (u, y, v) => {
        const [a, b] = local(h, u, v);
        return [a, y, b];
      };
    P = NOOK[x]
      ? [at(NOOK[x][0], NOOK[x][2] ?? (NOOK[x][0] === SHELF[0] ? SHELF[2] : 0.6), NOOK[x][1])]
      : [-0.05, 0.35, 0.75].map((v) => at(SHELF[0], SHELF[2], v));
  }
  if (!P && ref[0] === 'n') {
    const [a, b] = ref.slice(2).split(',').map(Number);
    P = [
      [a - 0.5, 0.05, b + 2.7],
      [a + 0.6, 0.05, b + 2.7],
    ];
  }
  const K = P && { pts: P, stand: stands(P) };
  C.set(key, K);
  return K;
}
