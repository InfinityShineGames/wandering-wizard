// 갈라지면 무엇이 어느 쪽에 남나. 베였든 부러졌든 깨졌든 같다. 붙들린 쪽이 번호를 잇고, 떨어져 나간 쪽이 새것이 된다. 제출할 줄들을 만들어 줄 뿐 바꾸지는 않는다
import { cleave, longOf, ripOf, settle, shifted, notchOf, crumbs, apiece } from '../../0-kernel/cleave.js';
import { boxOf, volumeOf } from '../../0-kernel/shape.js';
// 쐐기로 벌릴 때 새 겉을 여는 데 드는 일의 이만큼이 든다: 나머지는 쐐기 옆이 문질려 잃는다. 잠정
const WEDGE = 40;
// 받은 일이 자리마다 쌓인 이름: 가로지른 것(cut)과 결을 따른 것(split)
const mine = (n) => n.startsWith('cut:') || n.startsWith('split:');
export const make = ({ things, joins, truth, kinds, time, touches, skin }) => {
  // 이 자리를 다 벤 만큼(J). 벤 자국의 깊이를 적는 자라서 성한 재질로 센다: 베어 둔 것이 젖거나 썩어도 자국이 깊어지지 않는다
  const need = (k, i) => {
    const p = things.form(k).parts[i];
    return p ? notchOf(longOf(p), skin(k, i).hard ?? 1e6) : Infinity;
  };
  // 이 자리를 긴 쪽을 따라 쪼개는 데 드는 일(J). 결 사이가 벌어지며 새 겉이 열리는 만큼이다. 결이 없는 것은 따라갈 데가 없다
  const rips = (k, i) => {
    const o = things.of(k),
      p = things.form(k).parts[i],
      r = p && ripOf(p),
      G = p && truth.mats[p.mat ?? kinds[o.kind].mat].across?.splits;
    return r && G ? { ...r, J: r.area * G * WEDGE } : null;
  };
  // 이 점이 이 무리의 겉에서 얼마나 먼가
  const far = (parts, p) =>
    Math.min(
      ...parts.map((o) => {
        const b = boxOf(o);
        return [b.u, b.v, b.w].reduce((s, x, n) => {
          const v = Math.max(0, Math.abs((p[0] - b.c[0]) * x[0] + (p[1] - b.c[1]) * x[1] + (p[2] - b.c[2]) * x[2]) - b.h[n]);
          return s + v * v;
        }, 0);
      }),
    );
  // k 의 i 째 조각을 긴 쪽의 s 에서 가르면(along 이면 긴 쪽을 따라 쪼개면) 낼 줄들. 갈라지지 않으면 null. many 몇 조각으로 부서지나: 맞은 데에서 가까운 것부터 떨어져 나오고, 남으면 그 하나하나가 더 잘게 부서진다
  const cut = (k, i, s, mark, { along, many = 2 } = {}) => {
    const o = things.of(k),
      f = things.form(k),
      w = things.at(k, time.now()),
      g = longOf(f.parts[i]),
      wide = along ? ripOf(f.parts[i]).w : g.l,
      where = Math.max(-0.97 * wide, Math.min(0.97 * wide, s)),
      whole = cleave(f.parts, i, where, 0, along),
      /* 깨진 조각은 이웃이 붙들어도 빠져나온다. 벤 것은 이웃이 붙들고 있으면 그대로다 */ two = whole.length < 2 && mark?.broken && f.parts.length > 1 ? cleave(f.parts, i, where, 1) : whole,
      hit = g.c.map((v, a) => v + g.x[a] * where),
      R = many >= 3 && f.parts.length > 1 ? apiece(f.parts, f.parts.map((_, n) => n).sort((a, b) => far([f.parts[a]], hit) - far([f.parts[b]], hit) || a - b).slice(0, Math.floor(many) - 1)) : two,
      all = f.parts.reduce((n, x) => n + volumeOf(x), 0),
      /* 한 조각이 다시 몇으로 부서지나 */ fine = (q) => (many >= 3 && q.length === 1 ? crumbs(q[0], (many * volumeOf(q[0])) / all) : { n: 1, part: q[0] });
    if (R.length < 2) return null;
    const { work, ...st } = o.s,
      rest = Object.fromEntries(Object.entries(work ?? {}).filter(([n]) => !mine(n))),
      marks = { ...o.marks, ...mark },
      /* 먹던 하나는 그만큼만 있다: 조각도 저마다 그만큼이다 */ one = Math.min(1, o.n),
      /* 손과 등과 속에 있던 것의 떨어진 도막은 거기서 떨어진다 */ spot = (off) => (o.at.way ? { ...o.at, way: o.at.way.map((v) => shifted(v, w.q, off)) } : { p: shifted(w.p, w.q, off), q: w.q }),
      make = (parts) => {
        const e = fine(parts),
          C = settle(e.n > 1 ? [e.part] : parts);
        return { C, th: { kind: o.kind, n: e.n * one, ...(o.of ? { of: o.of } : {}), shape: C.parts, s: Object.keys(rest).length ? { ...st, work: rest } : st, marks } };
      };
    /* 포갠 것 가운데 하나 */ if (o.n > 1) return [['things.lose', k, 1, o.at], ...R.map((p) => (({ C, th }) => ['things.gain', th, spot(C.off)])(make(p)))];
    const J = joins.of(k);
    /* 이어지지도 박히지도 않은 것이 잘게 부서지면 남는 덩이가 없다 */ if (!J.length && R.every((q) => fine(q).n > 1)) return [['things.lose', k, one, o.at], ...R.map((p) => (({ C, th }) => ['things.gain', th, spot(C.off)])(make(p)))];
    const
      side = (p) => R.reduce((m, q, n) => (far(q, p) < far(R[m], p) - 1e-9 ? n : m), 0),
      N = R.map(() => 0),
      B = touches(k).filter((x) => !x.k && x.d > 0.08);
    for (const j of J) N[side(j.a === k ? j.pa : j.pb)] += 1;
    /* 땅에 박힌 쪽이 남는다 */ const low = B.length ? R.map((q) => Math.min(...q.map((x) => (b => b.c[1] - b.e[1])(boxOf(x))))) : null;
    if (low) N[low.indexOf(Math.min(...low))] += 100;
    const vol = R.map((q) => q.reduce((n, x) => n + (b => b.h[0] * b.h[1] * b.h[2])(boxOf(x)), 0)),
      keep = R.map((_, n) => n).sort((a, b) => N[b] - N[a] || vol[b] - vol[a] || a - b)[0],
      ops = [['things.shape', k, R[keep], marks]],
      at = new Map();
    R.forEach((q, n) => {
      if (n === keep) return;
      const { C, th } = make(q);
      at.set(n, [ops.length, C.off]);
      ops.push(['things.gain', th, spot(C.off)]);
    });
    if (work) ops.push(['things.turn', k, { work: Object.fromEntries(Object.entries(work).filter(([n]) => mine(n)).map(([n, v]) => [n, -v])) }]);
    for (const j of J) {
      const end = j.a === k ? 'a' : 'b',
        p = end === 'a' ? j.pa : j.pb,
        n = side(p);
      if (n === keep) continue;
      const [line, off] = at.get(n),
        { i: name, ...x } = j;
      ops.push(['joins.untie', name], ['joins.tie', { ...x, [end]: { of: line }, ['p' + end]: p.map((v, a) => v - off[a]) }]);
    }
    return ops;
  };
  return { cut, need, rips };
};
