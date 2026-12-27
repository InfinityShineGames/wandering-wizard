// 가리킨 것을 손이 찾는다: 저 점에 있는 저렇게 생긴 것. 세계의 번호를 묻지 않는다
import { between } from '../../0-kernel/sight.js';
// 어깨에서 뻗는 팔(m)은 키의 0.44배와 굽힌 만큼. 손이 더듬는 너비. 모두 잠정
export const HAND = 0.16;
const alike = (o, w) => (w.like === undefined || o.kind === w.like) && (w.marks === undefined || JSON.stringify(o.marks ?? null) === JSON.stringify(w.marks));
export const make = ({ things, bodies, blocks, time }) => {
  const arm = (k) => 0.6 * bodies.of(k).tall,
    shoulder = (k) => {
      const w = things.at(k, time.now()),
        b = bodies.of(k);
      return [w.p[0], w.p[1] + (b.pose === 'stand' ? 0.8 * b.tall : b.pose === 'lie' ? 0.2 : 0.45 * b.tall), w.p[2]];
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
  // 눈으로 보고 그 점에서 집는 것. { k, p, d 손 너비 안에서 얼마나 어긋났나 }. 없으면 null
  const find = (who, w) => {
    if (w.hand !== undefined) {
      const o = things.held(who)[w.hand];
      return o && alike(o, w) ? { k: o.k, p: things.at(o.k, time.now()).p, d: 0 } : null;
    }
    if (w.self) return { k: who, p: things.at(who, time.now()).p, d: 0 };
    if (!w.p) return null;
    const L = [];
    for (const o of things.near(w.p, HAND, time.now())) {
      if (o.k === who) continue;
      const q = things.at(o.k, time.now()).p,
        off = Math.sqrt((q[0] - w.p[0]) * (q[0] - w.p[0]) + (q[1] - w.p[1]) * (q[1] - w.p[1]) + (q[2] - w.p[2]) * (q[2] - w.p[2]));
      if (off <= HAND) {
        if (alike(o, w)) L.push({ k: o.k, p: q, d: off });
        /* 그릇에 든 것은 그릇의 자리로 가리킨다 */ for (const i of things.in(o.k)) if (w.like !== undefined && alike(i, w)) L.push({ k: i.k, p: q, d: off, of: o.k });
      }
    }
    L.sort((a, b) => a.d - b.d || a.k - b.k);
    return L.find((o) => can(who, o.p, { k: o.of ?? o.k })) ?? null;
  };
  return { find, can, shoulder };
};
