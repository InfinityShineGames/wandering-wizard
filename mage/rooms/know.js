// 그 사람이 지금 아는 것을 쉬운 말로. 마음이 고를 때 쓰는 셈(2-mind)에 물어 나온 값만 적는다. 지어 적는 것은 없다
import { make as common } from '../engine/2-mind/common.js';
import { make as memory } from '../engine/2-mind/memory.js';
import { make as ways } from '../engine/2-mind/way.js';
import { make as tools } from '../engine/2-mind/tools.js';
import { make as nature } from '../engine/2-mind/nature.js';
import { make as recall } from '../engine/2-mind/recall.js';
const NAME = { hunger: '배고픔', thirst: '목마름', tired: '지침', sleepy: '졸림', sore: '배김', cold: '추위', heat: '더위', breath: '숨참', sick: '앓음', hurt: '아픔', full: '볼일' },
  /* 이만큼은 달라져야 적는다 */ FEW = 3,
  asks = new WeakMap(),
  of = (w) => {
    if (!asks.has(w)) {
      const C = common(w.land.known),
        M = memory(C),
        W = ways(C, M),
        X = { ...tools(C, M, W), T: nature(C, M, W) };
      asks.set(w, { C, R: recall(C, M, X) });
    }
    return asks.get(w);
  },
  /* 가장 크게 달라지는 둘 */ most = (e) => Object.entries(e ?? {}).filter(([g, v]) => NAME[g] && Math.abs(v) >= FEW).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 2).map(([g, v]) => `${NAME[g]} ${v > 0 ? '+' : '−'}${Math.round(Math.abs(v))}`).join(', ');
// [[무엇, 아는 것], …] 지금 있는 줄로 아는 것 가운데 가까운 것부터
export const known = (w, key) => {
  const m = w.mind(key),
    { C, R } = of(w),
    at = m.self?.p ?? w.at(key),
    far = (p) => (p ? Math.hypot(p[0] - at[0], p[2] - at[2]) : 99),
    L = [...C.first.flatMap((o) => (m.on[o.i] === 1 && o.p ? [{ like: o.kind, n: o.n, ...(m.look[o.i] ?? {}), d: far(o.p) }] : [])), ...m.more.filter((o) => o.n > 0).map((o) => ({ ...o.look, like: o.like, n: o.n, d: far(o.p) }))].sort((a, b) => a.d - b.d),
    out = [],
    had = new Set();
  for (const { d, ...q } of L) {
    if (had.has(q.like) || out.length > 3) continue;
    had.add(q.like);
    const i = R.kin(q),
      sure = R.akin(m, i),
      say = [
        ['먹으면', C.kinds[q.like].flows || R.eats(m, i) ? most(R.eats(m, i)) : ''],
        ['부딪히면', most(R.struck(m, i, 4))],
        ['닿아 있으면', most(R.beside(m, i, 0))],
        ['곁에 있으면', most(R.beside(m, i, 0.4))],
        ['깔고 누우면', most(R.laidOn(m, i, 'under'))],
      ].filter(([, v]) => v).slice(0, 3).map(([a, v]) => `${a} ${v}`);
    out.push([q.like, `${sure < 0.5 ? '잘 모른다' : sure < 0.99 ? '닮은 것을 겪어 보았다' : '겪어 보았다'}${say.length ? `. ${say.join(' · ')}` : ''}`]);
  }
  return out;
};
