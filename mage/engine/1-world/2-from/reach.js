// 가리킨 것을 손이 찾는다: 저 점에 있는 저렇게 생긴 것. 세계의 번호를 묻지 않는다
import { between } from '../../0-kernel/sight.js';
import { HAND, spans, shoulderOf, under, hollow, rim } from '../../0-kernel/arm.js';
// 가리킨 사람이 그새 움직였어도 그 사람으로 보는 거리(m). 잠정
const STEP = 1.5;
const alike = (o, w) => (w.like === undefined || o.kind === w.like) && (w.marks === undefined || JSON.stringify(o.marks ?? null) === JSON.stringify(w.marks));
export const make = ({ things, bodies, blocks, time, kinds, ground }) => {
  const shoulder = (k) => shoulderOf(things.at(k, time.now()).p, things.pose(k), bodies.of(k).tall);
  const can = (k, p, own) => {
    if (!spans(things.at(k, time.now()).p, things.pose(k), bodies.of(k).tall, p)) return false;
    const b = between(blocks(), shoulder(k), p);
    return !b || b.k === own?.k || under(b, p);
  };
  // 그 물건에 닿나. 속이 트인 그릇과 그 속의 것은 속에서 가장 가까운 데에 손을 넣는다
  const hand = (k, o, p) => {
    if (!kinds[things.of(o).kind].opens || !things.still(o)) return can(k, p, { k: o });
    const [x, , z] = things.at(k, time.now()).p;
    return can(k, rim(p, hollow(things.boxes(o, time.now()), p), x, z), { k: o });
  };
  // 속에 든 것은 그릇의 자리로 본다
  const spot = (k, t) => {
    let i = k;
    while (things.of(i).at.in !== undefined) i = things.of(i).at.in;
    return { p: things.at(i, t).p, of: i };
  };
  // 그 점에서 집는 것 { k, p, d 손 너비 안에서 얼마나 어긋났나 }. 없으면 null. eyes 는 눈으로 좇던 것: 아직 보이면 그것이 간 데를 잡는다. sight 면 손이 닿는지는 묻지 않는다
  const find = (who, w, eyes, sight) => {
    if (w.hand !== undefined) {
      const o = things.held(who)[w.hand];
      /* 손에 든 그릇 속의 것 { hand, in: 생김새 } */ if (w.in !== undefined) {
        const c = o && kinds[o.kind].opens && things.in(o.k).find((x) => x.kind === w.in);
        return c ? { k: c.k, p: things.at(o.k, time.now()).p, d: 0 } : null;
      }
      return o && alike(o, w) ? { k: o.k, p: things.at(o.k, time.now()).p, d: 0 } : null;
    }
    for (const s of ['worn', 'back'])
      if (w[s] !== undefined) {
        /* 제 몸에 걸친 것과 등에 진 것의 몇째 */ const o = things[s](who)[w[s]];
        return o && alike(o, w) ? { k: o.k, p: things.at(o.k, time.now()).p, d: 0, own: 1 } : null;
      }
    if (w.self) return { k: who, p: things.at(who, time.now()).p, d: 0 };
    if (!w.p) return null;
    /* 사람은 얼굴로 알아본다. 한 걸음 움직여도 그 사람이다 */ if (w.face !== undefined) {
      const t = time.now(),
        d = (o) => Math.sqrt((things.at(o.k, t).p[0] - w.p[0]) * (things.at(o.k, t).p[0] - w.p[0]) + (things.at(o.k, t).p[2] - w.p[2]) * (things.at(o.k, t).p[2] - w.p[2])),
        /* 눈으로 좇던 사람이면 간 데까지 안다. 벽에 가려지면 마지막으로 가리킨 데만 안다 */ kept = eyes && bodies.of(eyes)?.face === w.face ? bodies.of(eyes) : null,
        q = kept && things.at(kept.k, t).p,
        wall = q && between(blocks(), shoulder(who), [q[0], q[1] + 1, q[2]]),
        b = kept ?? bodies.all().filter((o) => o.face === w.face && o.k !== who)[0];
      return b && ((kept && (!wall || wall.k === kept.k)) || d(b) < STEP) ? { k: b.k, p: things.at(b.k, t).p, d: d(b), of: b.k } : null;
    }
    const t = time.now(),
      e = eyes && things.of(eyes) ? spot(eyes, t) : null,
      b = e && between(blocks(), shoulder(who), e.p),
      follow = e && (!b || b.k === eyes || b.k === e.of || under(b, e.p)) ? e.p : null,
      p = follow ?? w.p,
      L = [],
      far = (q) => Math.sqrt((q[0] - p[0]) * (q[0] - p[0]) + (q[1] - p[1]) * (q[1] - p[1]) + (q[2] - p[2]) * (q[2] - p[2]));
    // 그것과, 그 손에 든 것 · 그 위에 놓인 것 · 그 속에 든 것까지. 몸속의 것은 손이 못 닿는다
    const look = (o, of, w0) => {
      if (o.k === who) return;
      /* 속에 든 것은 그릇의 자리로 가리킨다 */ const q = o.at.in !== undefined ? w0 : things.at(o.k, t).p,
        d = far(q);
      if (d <= HAND && alike(o, w) && (o.at.in === undefined || w.like !== undefined)) L.push({ k: o.k, p: q, d, of });
      for (const i of things.kept(o.k)) if (i.at.gut === undefined && !things.still(i.k) && (i.at.in === undefined || kinds[o.kind].opens)) look(i, o.at.in === undefined ? o.k : of, q);
    };
    for (const o of things.near(p, 0.8, t)) look(o, o.k, o.k);
    /* 같은 거리면 자리와 모습의 차례로. 번호가 가르지 않는다 */ const by = (o) => JSON.stringify([o.p, things.of(o.k).s, things.of(o.k).n]);
    L.sort((a, b) => (Math.abs(a.d - b.d) > 1e-6 ? a.d - b.d : by(a) < by(b) ? -1 : by(a) > by(b) ? 1 : a.k - b.k));
    return L.find((o) => (sight ? !eyes || o.k === eyes : hand(who, o.of, o.p))) ?? null;
  };
  // 가리킨 데에 고인 물. 손으로 뜬다 { on 칸, kind, kg }
  const pool = (who, w) => {
    if (!w.p) return null;
    const c = ground.cellOf(w.p[0], w.p[2]),
      o = c < 0 ? null : ground.pool(c);
    return o && (w.like === undefined || w.like === o.kind) && can(who, [w.p[0], o.top, w.p[2]]) ? { ...o, on: c } : null;
  };
  return { find, can, shoulder, pool };
};
