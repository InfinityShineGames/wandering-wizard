// 가리킨 것을 손이 찾는다: 저 점에 있는 저렇게 생긴 것. 세계의 번호를 묻지 않는다
import { between } from '../../0-kernel/sight.js';
// 어깨에서 뻗는 팔(m)은 키의 0.44배와 굽힌 만큼. 손이 더듬는 너비. 모두 잠정
export const HAND = 0.16;
// 자세마다 어깨의 높이. 키에 대한 몫. 잠정
const SHOULDER = { stand: 0.8, sit: 0.45, kneel: 0.6, crawl: 0.3, lie: 0.12 };
const alike = (o, w) => (w.like === undefined || o.kind === w.like) && (w.marks === undefined || JSON.stringify(o.marks ?? null) === JSON.stringify(w.marks));
export const make = ({ things, bodies, blocks, time }) => {
  const arm = (k) => 0.6 * bodies.of(k).tall,
    shoulder = (k) => {
      const w = things.at(k, time.now()),
        b = bodies.of(k);
      return [w.p[0], w.p[1] + SHOULDER[things.pose(k) ?? 'stand'] * b.tall, w.p[2]];
    };
  // 손이 그 점에 닿나. 서서 허리를 굽히면 발밑까지 닿는다
  const can = (k, p, own) => {
    const s = shoulder(k),
      w = things.at(k, time.now()).p,
      x = p[0] - s[0],
      z = p[2] - s[2],
      a = arm(k),
      flat = Math.sqrt(x * x + z * z);
    if (flat > a || p[1] > s[1] + a || p[1] < w[1] - 0.6) return false;
    const b = between(blocks(), s, p, own);
    return !b || b.k === own?.k || Math.abs(b.c[1] + b.e[1] - p[1]) < 0.08; /* 놓인 판의 윗면은 손을 막지 않는다 */
  };
  // 그 점에서 집는 것 { k, p, d 손 너비 안에서 얼마나 어긋났나 }. 없으면 null. eyes 는 눈으로 좇던 것: 아직 보이면 그것이 간 데를 잡는다. sight 면 손이 닿는지는 묻지 않는다
  const find = (who, w, eyes, sight) => {
    if (w.hand !== undefined) {
      const o = things.held(who)[w.hand];
      return o && alike(o, w) ? { k: o.k, p: things.at(o.k, time.now()).p, d: 0 } : null;
    }
    if (w.self) return { k: who, p: things.at(who, time.now()).p, d: 0 };
    if (!w.p) return null;
    const t = time.now(),
      e = eyes && things.of(eyes) && between(blocks(), shoulder(who), things.at(eyes, t).p, null)?.k,
      follow = eyes && things.of(eyes) && (!e || e === eyes) ? things.at(eyes, t).p : null,
      p = follow ?? w.p,
      L = [],
      far = (q) => Math.sqrt((q[0] - p[0]) * (q[0] - p[0]) + (q[1] - p[1]) * (q[1] - p[1]) + (q[2] - p[2]) * (q[2] - p[2]));
    // 그것과, 그 손에 든 것 · 그 위에 놓인 것 · 그 속에 든 것까지. 몸속의 것은 손이 못 닿는다
    const look = (o, of) => {
      if (o.k === who) return;
      const q = things.at(o.k, t).p,
        d = far(q);
      if (d <= HAND && alike(o, w) && (o.at.in === undefined || w.like !== undefined)) L.push({ k: o.k, p: q, d, of });
      for (const i of things.kept(o.k)) if (i.at.gut === undefined && !things.still(i.k)) look(i, o.at.in === undefined ? o.k : of);
    };
    for (const o of things.near(p, 0.8, t)) look(o, o.k);
    L.sort((a, b) => a.d - b.d || a.k - b.k);
    return L.find((o) => (sight ? !eyes || o.k === eyes : can(who, o.p, { k: o.of }))) ?? null;
  };
  return { find, can, shoulder };
};
