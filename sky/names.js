// 일어난 일을 읽어 이름을 붙이는 잣대. 엔진이 적는 것은 잇고 끊고 삼킨 것뿐이고, 그것을 먹기 · 건네기 · 훔치기 · 업기라고 부르는 것은 읽는 쪽이다
// 화면(labels · ui · voice)과 장면 세기(book · lands/*_book)와 시험만 부른다. 엔진 파일이 부르면 tests/hands.test.js 가 떨어진다
import { HOMES, SPOTS, STUFF as X } from './land.js';
import { named } from './said.js';
export const id = (r) => +String(r).slice(1),
  isP = (r) => /^p\d/.test(r ?? ''),
  isM = (r) => /^m\d/.test(r ?? ''),
  isB = (r) => /^b\d/.test(r ?? '');
const join = (e, how) => e.a === '잇기' && (!how || e.how === how),
  part = (e) => e.a === '끊기';
// 물건
export const picks = (e) => join(e, '쥠') && !isP(e.x), // 자리나 남의 손에서 집는다
  puts = (e) => part(e) && !isP(e.x) && !!e.to && !isP(e.to) && !isM(e.to) && !isB(e.to), // 자리에 놓는다
  hands = (e) => part(e) && isP(e.to), // 건넨다
  feeds = (e) => part(e) && isM(e.to), // 먹여 준다
  gives = (e) => hands(e) || feeds(e),
  eats = (e) => e.a === '삼키기',
  washes = (e) => part(e) && isB(e.to),
  dresses = (e) => join(e, '두름') && !!(X[e.x]?.wear || X[e.x]?.dress) && !e.on; // 끈을 무엇에 두르는 것은 입는 것이 아니다
// 사람
export const hugs = (e) => join(e, '두름') && isP(e.x),
  carries = (e) => join(e, '얹음') && isP(e.x),
  catches = (e) => join(e, '쥠') && isP(e.x),
  hits = (e) => e.a === '힘' && isP(e.on),
  rings = (e) => e.a === '힘' && !isP(e.on);
// 쉼
export const sleeps = (e) => e.a === '쉬기' && e.pose === '눕기',
  sits = (e) => e.a === '쉬기' && e.pose === '앉기',
  squats = (e) => e.a === '자세' && e.pose === '쪼그리기';
// 누구에게 한 일인가
export const toWhom = (e) => (typeof e.to === 'number' ? e.to : isP(e.on) ? id(e.on) : isP(e.x) ? id(e.x) : isP(e.to) || isM(e.to) ? id(e.to) : 0);
// 그 자리를 제 것으로 여기는 집
const whose = (r) => (HOMES[r] ? r : (SPOTS[r]?.own ?? null));
// 남의 자리에서 집었나. 그 집 사람이 이틀 안에 그러라고 했으면 얻은 것이고, 아니면 훔친 것이다. L 기록, i 몇째 줄, V 사람
export const foreign = (e, V) => {
  const h = picks(e) && whose(e.from);
  return h && V[e.w] && 'h' + (V[e.w].home || 1) !== h ? h : null;
};
export const allowed = (L, i, V) => {
  const e = L[i],
    h = foreign(e, V);
  for (let j = i - 1; j >= 0 && e.t - L[j].t <= 2880; j--) {
    const q = L[j];
    if (q.a === '말' && q.to === e.w && V[q.w] && 'h' + (V[q.w].home || 1) === h && named(q).tone === '승낙') return true;
  }
  return false;
};
export const steals = (L, i, V) => !!foreign(L[i], V) && !allowed(L, i, V);
