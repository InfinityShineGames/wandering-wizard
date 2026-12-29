// 반사. 살에 닿아 생긴 느낌이 1초 새 한 칸 넘게 오르면, 그 살은 닿은 것에서 떨어지는 쪽으로 힘을 낸다. 판단을 안 거치므로 자는 몸도 한다. 무엇에 닿았는지는 모른다
// 깨어서 하는 몸짓이 버틸 양(bear, 그 몸짓이 내다본 오름 0 ~ 100)을 싣고 있으면 그 안에서는 힘을 안 낸다. 움직이는지는 있는 힘과 붙듦이 정한다
import { armOf } from '../0-kernel/arm.js';
import { STEP } from '../0-kernel/gist.js';
import { fit, limb } from '../0-kernel/might.js';
import { FULL } from '../1-world/2-from/pushes.js';
import { holderOf } from '../1-world/1-own/things.js';
export const needs = {
  read: ['things.of', 'things.at', 'things.boxes', 'things.load', 'things.seat', 'bodies.of', 'time.now', 'from.glide', 'from.tied'],
  submit: ['things.let', 'things.move'],
  on: ['bodies.sear'],
};
// 이 몸이 지금 누르고 있는 반사의 크기. 누르는 것은 깬 몸이 하는 일이라 자는 몸은 못 한다
export const bears = (b) => (b.asleep ? 0 : (b.hands?.act.bear ?? 0));
export const make = (read, submit) => {
  const { things, bodies, time, from } = read;
  // 몸 k 가 j 에서 가장 조금 움직여 떨어지는 옆쪽 [x, z]. 그것의 옆면마다 거기까지 밀려 나가는 데 드는 만큼을 잰다
  const off = (k, j, t) => {
    const [A, C] = [things.boxes(k, t), things.boxes(j, t)],
      wide = (b, [x, z]) => [b.u, b.v, b.w].reduce((s, a, i) => s + Math.abs(a[0] * x + a[2] * z) * b.h[i], 0),
      far = (n) => Math.max(...A.flatMap((a) => C.map((c) => wide(a, n) + wide(c, n) - (a.c[0] - c.c[0]) * n[0] - (a.c[2] - c.c[2]) * n[1])));
    return C.flatMap((c) => [c.u, c.v, c.w])
      .flatMap((v) => ((l) => (l < 0.5 ? [] : [1, -1].map((s) => [(s * v[0]) / l, (s * v[2]) / l])))(Math.sqrt(v[0] * v[0] + v[2] * v[2])))
      .map((n) => [n, far(n)])
      .reduce((a, x) => (a && a[1] <= x[1] ? a : x), null)?.[0];
  };
  const one = (k) => {
    const b = bodies.of(k),
      t = time.now(),
      F = [0, 0],
      /* 몸에 얹혀 있다가 몸이 빠지면 제 자리에 남을 것들 */ left = [],
      /* 닿은 것마다 가장 크게 오른 데 */ by = {},
      hold = bears(b),
      /* 잠든 몸의 등골도 온 힘을 낸다. 숨진 살은 힘이 없다 */ full = FULL * fit({ ...b, asleep: 0 });
    for (const [key, x] of Object.entries(b.sear)) {
      const j = key.split(':')[0],
        n = 100 * (x.j ?? 0);
      if (n > STEP && n > hold && !(by[j]?.n >= n)) by[j] = { n, w: x.w };
    }
    for (const [j, x] of Object.entries(by)) {
      /* 둘레의 열은 닿은 것이 아니다 */ const o = things.of(+j),
        N = (full * limb(b, x.w) * x.n) / 100;
      if (!o || !(N > 0)) continue;
      /* 쥔 살이 떨어지는 쪽은 손이 펴지는 쪽이다 */ if (o.at.hand?.includes(k)) ((w) => submit([['things.let', o.k, k, { p: w.p, q: w.q }]], k))(things.at(o.k, t));
      /* 입은 것과 진 것과 삼킨 것은 몸이 가도 함께 간다 */ else if (o.at.on === k || !holderOf(o.at).includes(k)) {
        const n = off(k, o.k, t);
        if (!n) continue;
        n.forEach((v, i) => (F[i] += v * N));
        if (o.at.on === k) left.push(o);
      }
    }
    const o = things.of(k),
      N = Math.sqrt(F[0] * F[0] + F[1] * F[1]);
    /* 가는 몸과 들린 몸은 디딘 데가 없다 */ if (!(N > 0) || !o.at.p || from.tied(k)) return;
    const w = things.at(k, t),
      /* 팔다리가 다 펴질 때까지, 디딘 데가 버티는 만큼 민다. 위에 얹힌 것까지가 제 무게다 */ v = Math.sqrt((2 * N * from.glide.bears(k, [F[0], 0, F[1]]) * armOf(b.tall)) / things.load(k)),
      g = from.glide.to(k, F.map((f) => (f / N) * v));
    if (Math.abs(g.p[0] - w.p[0]) + Math.abs(g.p[2] - w.p[2]) > 0.02)
      submit([...left.map((x) => ((at) => ['things.move', x.k, x.n, x.at, { p: at.p, q: at.q }])(things.at(x.k, t))), ['things.move', k, 1, o.at, g.base === null ? { p: g.p, q: w.q } : things.seat(g.base, g.p, w.q, t)]], k);
  };
  return { run: (moves, names) => names.get('bodies.sear')?.forEach(one) };
};
