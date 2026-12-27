// 물건의 자취를 사람이 읽는 말로. 엔진이 물건마다 남긴 것(world.js 의 mark)만 읽고, 지어내지 않는다
import { PEOPLE, STUFF as X, HOMES, SPOTS } from './land.js';
import { plain, place, J, didIt, word } from './voice.js';
const num = (r) => +String(r).slice(1),
  who = (q) => J(plain(q), '이', '가'),
  at = (r) => (r?.[0] === 'p' ? `${plain(num(r))}의 손` : place(r)),
  KG = (v) => (v >= 10 ? Math.round(v) : v >= 1 ? v.toFixed(1).replace(/\.0$/, '') : v.toFixed(2).replace(/0$/, '')) + 'kg';
// 처음 어떻게 생겼나
const BIRTH = {
  처음: (h) => `처음부터 ${at(h[2])}에 있었다`,
  났음: (h) => `${place(h[2])}에서 났다`,
  만듦: (h) => `${who(h[3])} ${place(h[2])}에서 ${didIt(h[4])}`,
  망침: (h) => `${who(h[3])} ${place(h[2])}에서 ${didIt(h[4])}. 잘 안 됐다`,
  내림: (h) => `${who(h[3])} 빌자 ${place(h[2])}에 생겼다`,
  떠내려옴: (h) => `물에 떠내려와 ${place(h[2])}에 걸렸다`,
  가져옴: (h) => `${who(h[3])} 살던 땅에서 가지고 왔다`,
  남김: (h) => `${place(h[2])}에 남았다`,
  '타고 남음': (h) => `${J(h[4], '이', '가')} 타고 ${place(h[2])}에 남았다`,
  삭음: (h) => `${place(h[2])}에서 삭았다`,
};
const TURN = {
  깨짐: (h) => `${place(h[2])}에서 떨어져 깨졌다`,
  떨어짐: (h) => `${place(h[2])}에서 떨어졌다`,
  날림: (h) => `${place(h[2])}에서 바람에 날렸다`,
  상함: (h) => `${J(h[4], '이', '가')} 상해서 이것이 됐다`,
  탐: (h) => `${J(h[4], '이', '가')} 불 위에서 탔다`,
  무뎌짐: (h) => `${who(h[3])} 쓰다가 무뎌졌다`,
  '입고 벗음': (h) => `${who(h[3])} 입다가 벗었다`,
};
const step = (h, b) => {
  if (TURN[h[1]]) return TURN[h[1]](h);
  if (h[1] !== '쥠' && h[1] !== '놓음') return (BIRTH[h[1]] ?? BIRTH.남김)(h);
  const a = b?.[2],
    P = (r) => r?.[0] === 'p';
  return P(a) && P(h[2])
    ? `${who(num(a))} ${plain(num(h[2]))}에게 건넸다`
    : P(h[2])
      ? `${who(num(h[2]))} ${a ? place(a) + '에서 ' : ''}집었다`
      : P(a)
        ? `${who(num(a))} ${place(h[2])}에 놓았다`
        : `${place(h[2])}에 옮겨졌다`;
};
export const trail = (l) => (l.h ?? []).map((h, i, H) => ({ t: h[0], text: step(h, H[i - 1]) }));
const FATE = {
  떠내려감: () => '물에 떠내려갔다',
  가라앉음: () => '물에 가라앉았다',
  먹음: (f) => `${who(f[2])} 먹었다`,
  마심: (f) => `${who(f[2])} 마셨다`,
  상함: () => '상했다',
  탐: () => '불에 탔다',
};
export const ending = (f, x) =>
  f ? { t: f[0], text: f[1] === '씀' ? `${who(f[2])} 써서 ${didIt(f[3])}` : (FATE[f[1]]?.(f, x) ?? '없어졌다') } : null;
export const madeOf = (l) =>
  (l.of ?? [])
    .filter((u) => X[u[0]])
    .map((u) => ({
      x: u[0],
      t: u[4],
      text:
        u[1] === '만듦'
          ? `${who(u[3])} ${place(u[2])}에서 만든 것`
          : u[1] === '났음'
            ? `${place(u[2])}에서 난 것`
            : u[1]
              ? `${at(u[2])}에 있던 것`
              : '',
    }));
export const whereIs = (r) =>
  r[0] === 'p' ? `${plain(num(r))}의 손` : r[0] === 'b' ? `${plain(num(r))} 몸에 걸침` : HOMES[r] ? `${place(r)} 안` : place(r);
export const weigh = (x, n) => (X[x]?.w ? KG(X[x].w * n) : '');
export const count = (n) => Math.max(1, Math.round(n));
export { word };
void PEOPLE;
void SPOTS;
// 이 물건이 지금 어디 있나. 다 옮겨졌으면 번호가 따라간다
export function find(W, k) {
  for (const p of W.p)
    if (p) {
      for (const x in p.hand) for (const l of p.hand[x]) if (l.k === k) return { ref: 'p' + p.id, x, l };
      if (p.cladLot?.k === k) return { ref: 'b' + p.id, x: p.clad, l: p.cladLot };
    }
  for (const r in W.store) for (const x in W.store[r]) for (const l of W.store[r][x]) if (l.k === k) return { ref: r, x, l };
  return null;
}
// 함께 생긴 것들이 지금 어디 있나
export function kindred(W, id) {
  const O = {};
  const add = (r, x, l) => {
    if (l.id === id) {
      const q = (O[r + ' ' + x] ??= { ref: r, x, n: 0, k: l.k });
      q.n += l.n;
    }
  };
  for (const p of W.p) if (p) for (const x in p.hand) for (const l of p.hand[x]) add('p' + p.id, x, l);
  for (const r in W.store) for (const x in W.store[r]) for (const l of W.store[r][x]) add(r, x, l);
  return Object.values(O);
}
