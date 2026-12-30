// 이름과 표시를 바꿔 돌려도 같은가(사용자 지시 2026-12-30 08:29 「규약과 검사로 확실하게 지켜지게 보장해」)
// 물건의 이름을 모두 뜻 없는 글자로 바꾼 세계와, 물성은 두고 표시만 지운 세계가 본디 세계와 같은 여섯 시간을 사는지 잰다. 법칙도 마음도 이름과 표시를 안 읽으면 한 줄도 안 다르다
import { yard, one, live } from './yard.js';
const H = 6,
  /* 물건의 이름이 값으로 적힌 칸들. 재질 · 성분 · 흙의 이름은 물건의 이름이 아니다 */ SPOT = new Set(['kind', 'like', 'rain', 'cinder', 'body', 'ash', 'dung', 'urine', 'grease', 'eaten', 'wear', 'wet']);
/* 이름마다 뜻 없는 글자. 차례는 그대로다 */ export const blank = (L) => new Map(Object.keys(L.known.kinds).map((k, i) => [k, 'zq' + ((i * 7919 + 13) % 9973).toString(36) + 'x' + i]));
export const rename = (L, M) => {
  const go = (o, at, up) => {
      if (typeof o === 'string') return (SPOT.has(at) || (at === 'kinds' && up === 'common')) && M.has(o) ? M.get(o) : o;
      if (Array.isArray(o)) return o.map((v) => go(v, at, up));
      if (!o || typeof o !== 'object') return o;
      return Object.fromEntries(Object.entries(o).map(([k, v]) => [at === 'kinds' && (up === 'known' || up === 'truth') ? (M.get(k) ?? k) : k, go(v, k, at)]));
    };
  return { known: go(L.known, 'known'), truth: go(L.truth, 'truth') };
};
/* 표시 하나를 물건과 재질에서 모두 지운다 */ export const strip = (L, f) => {
  const cut = (T) => Object.fromEntries(Object.entries(T).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).filter(([q]) => q !== f))]));
  return { known: { ...L.known, kinds: cut(L.known.kinds) }, truth: { ...L.truth, kinds: cut(L.truth.kinds), mats: cut(L.truth.mats) } };
};
/* 사람 하나가 사는 마당: 침대, 양동이, 물, 마, 땔감과 화덕, 옷 */ export const place = () =>
  yard('brook', {
    start: 6 * 3600,
    water: [-3, -2, -1, 0, 1, 2].flatMap((z) => [10, 11, 12].map((x) => [x / 2, z / 2, 55])),
    first: [
      { kind: '침대', at: { p: [-3, 0, 2] } },
      { kind: '양동이', at: { p: [0, 0, 3.5] } },
      { kind: '화로', at: { p: [-0.8, 0, 0] } },
      { kind: '옷', at: { p: [-2, 0, -1] } },
      ...[0, 1, 2, 3].map((i) => ({ kind: '나뭇가지', at: { p: [1 + i * 0.3, 0, -3] } })),
      ...Array.from({ length: 12 }, (_, i) => ({ kind: '마', at: { p: [-2 + i * 0.35, 0, 5] } })),
    ],
    faces: [{ name: '가', home: null }],
    people: [one(1, [0, 0, 1], { at: { bed: 0 }, body: { hunger: 40, thirst: 45, tired: 5, sleepy: 5, gut: 0 } })],
  });
/* 하루의 자취: 고른 일의 차례와 끝의 몸과 물건. back 이 있으면 이름을 되돌려 적는다 */ export const lived = (L, back) => {
  const w = live(L),
    say = (s) => (back ? [...back].reduce((t, [k, v]) => t.replaceAll(v, k), s) : s);
  w.run(H * 3600);
  const b = w.own.bodies.read.all()[0];
  return [...w.log.why.map((r) => say(JSON.stringify(r))), JSON.stringify(b.g), ...w.T.all().map((o) => say(JSON.stringify([o.kind, Math.round(o.n * 1e6), w.T.at(o.k, w.own.time.read.now()).p.map((v) => Math.round(v * 1e4))])))];
};
let BASE;
export const base = () => (BASE ??= lived(place()));
/* 어디서부터 다른가 */ export const apart = (B) => {
  const A = base(),
    i = A.findIndex((s, j) => s !== B[j]);
  return i < 0 && A.length === B.length ? '같다' : `${i < 0 ? A.length : i}째부터 다르다\n  본디 ${A[i]?.slice(0, 300)}\n  바꿈 ${B[i]?.slice(0, 300)}`;
};
