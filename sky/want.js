// 겪은 불편에서 짓기로. 제 기억에 있는 것만 받는다. 무엇을 지을지 이름으로 고르지 않는다: 무엇이 어디로 와서 거슬렸나를 기억하고, 그 길을 막을 조각을 댄다
import { JOIN } from './land.js';
// 같은 일로 자꾸 거슬리면 쌓이고, 잊으면 옅어진다
export const irk = (me, k, v, t, gap = 200) => {
  if (!JOIN) return 0;
  const o = ((me.mem.irk ??= {})[k] ??= { n: 0, t: -1e9 });
  if (t - o.t < gap) return 0;
  o.n = Math.min(8, o.n + v);
  o.t = t;
  o.c = (o.c ?? 0) + 1;
  return o.c;
};
// 이 사람이 짓는 버릇: 얼마나 기울이고 얼마나 깊이 박고 몇 번 감나. 솜씨에서 나오고, 무너지거나 새는 것을 겪거나 버틴 것을 보면 바뀐다. 수치는 잠정
export const style = (me) => {
  const s = me.sk[JOIN.key] ?? 0,
    c = me.mem.craft ?? {};
  return {
    tilt: Math.min(0.46, Math.max(0.1 + 0.36 * s, c.tilt ?? 0)),
    deep: Math.min(0.62, Math.max(0.19 + 0.32 * s, c.deep ?? 0)),
    turns: Math.min(4, Math.max(1 + Math.round(s * 1.4), c.turns ?? 0)),
  };
};
// 잘못된 까닭을 겪거나 보고 버릇을 고친다. 솜씨가 있을수록 까닭을 빨리 안다
export const lesson = (me, how, f) => {
  const S = style(me),
    c = (me.mem.craft ??= {});
  if (how === '뽑힘') c.deep = Math.max(S.deep, (f.deep ?? S.deep) + 0.13);
  else if (how === '풀림') c.turns = Math.max(S.turns, (f.turns ?? S.turns) + 1);
  else if (how === '샘') c.tilt = Math.max(S.tilt, f.tilt + 0.15);
};
