// 사람에 대해 아는 것. 나이대와 차림은 보면 알고, 이름과 사는 집과 식구 사이는 함께 살았거나 듣거나 본 사람만 안다
// 같은 땅에서 함께 살아온 사이는 처음부터 안다. 다른 땅에서 온 사람과는 서로 하나도 모른다
// who[q]: f 처음 본 때, nm 이름을 안다, h 사는 집, told 내 이름을 말했다, out 한데서 자는 것을 봤다, inn 어느 집에서 몇 번 봤나, does 하는 것을 본 일
import { hole } from './said.js';
import { PEOPLE, FAMILY } from './land.js';
const far = PEOPLE.map((p) => !!p?.from),
  FOLK = {};
PEOPLE.forEach((p, i) => {
  if (p && !p.from) (FOLK['h' + (p.home || 1)] ??= []).push(i);
});
export const together = (a, b) => far[a] === far[b];
const W = (me, q) => me.mem.who?.[q];
export const face = (me, q) => together(me.id, q) || !!W(me, q)?.f;
export const named = (me, q) => together(me.id, q) || !!W(me, q)?.nm;
export const liveAt = (me, q) => (q === me.id ? me.home : together(me.id, q) ? 'h' + (PEOPLE[q].home || 1) : (W(me, q)?.h ?? null));
// 그 집에 산다고 아는 사람들
export const dwell = (me, h) => {
  const S = far[me.id] ? [] : (FOLK[h] ?? []);
  if (!me.mem.who && !me.mem.gone) return S;
  const L = S.slice();
  for (const q in me.mem.who ?? {}) if (me.mem.who[q].h === h && !L.includes(+q)) L.push(+q);
  return me.mem.gone ? L.filter((q) => !me.mem.gone[q]) : L;
};
// 한솥밥을 먹는 사람들. 나도 든다
export const crew = (me) => {
  const L = dwell(me, me.home);
  return L.includes(me.id) ? L : [...L, me.id];
};
// 두 사람이 식구인 줄 아나
export const bond = (me, a, b, kin) => (together(me.id, a) && together(me.id, b) ? kin(a, b) : !!liveAt(me, a) && liveAt(me, a) === liveAt(me, b));
// 내가 살던 땅에 새로 온 사람인가
export const outsider = (me, q) => far[q] && !far[me.id];
export const about = (me, q) => ((me.mem.who ??= {})[q] ??= {});
// 부르는 소리에 이름이 드나: 아이가 어버이를 부를 때는 이름이 없다
const over = (a, b) => (FAMILY.parent[b] ?? []).includes(a);
export const callsName = (me, q) => named(me, q) && !over(me.id, q) && !Object.keys(FAMILY.parent).some((k) => over(me.id, +k) && over(+k, q));
// 말머리에 상대를 부르는 말
export const hails = (c) => !!c.want?.a || ['at', 'nm'].includes(hole(c.want?.know)) || c.feel <= -1 || c.s === '아침';
