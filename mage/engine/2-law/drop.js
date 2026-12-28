// 놓는다. 몸이 붙들고 있던 것과의 사이를 푼다. 쥔 것은 그 손 밑으로 떨어지기 시작하고, 뱃속의 것은 몸 밑의 그릇이나 땅으로 가고, 제 몸이면 남의 등과 손에서 빠져 고른 쪽(dir)으로 내려선다: 등에서는 미끄러져 내리면 되고, 붙든 손에서는 버티는 손들보다 세야 한다
import { overlap, boxOf, moved } from '../0-kernel/shape.js';
import { haul } from '../0-kernel/arm.js';
import { clasp, MORE } from '../1-world/2-from/pushes.js';
export const needs = { read: ['things.of', 'things.at', 'things.form', 'things.near', 'things.boxes', 'things.still', 'things.gut', 'things.open', 'things.bulk', 'things.room', 'things.seat', 'bodies.of', 'time.now', 'from.find', 'from.clear', 'from.floors', 'from.up', 'from.full', 'from.gap', 'from.tied'], submit: ['things.move', 'things.let', 'things.shape', 'bodies.feel', 'things.turn'] };
// 내려서는 데까지(m). 잠정
const STEP = 0.55,
  /* 빈 데를 찾아 손을 옮기는 눈금: 뻗은 손에서 제 몸까지를 이만큼으로 나누고, 그래도 없으면 몸 둘레를 손의 쪽에서 양옆으로 돌아간다 [앞, 오른쪽] */ BACK = 4,
  WAYS = [[0.7071, 0.7071], [0.7071, -0.7071], [0, 1], [0, -1], [-0.7071, 0.7071], [-0.7071, -0.7071], [-1, 0]],
  /* 이만큼도 못 내려가고 닿으면 곁의 것에 걸린 것이다(m) */ CAUGHT = 0.03,
  /* 오줌과 똥이 나오는 동안(초). 큰 짐승은 거의 같다: 21초(Yang 2014), 12초(Yang 2017) · 앉은 데서 옆으로 이만큼 안의 그릇에 떨어진다(m) */ PEES = 21,
  POOS = 12,
  UNDER = 0.45;
export const make = (read, submit, truth) => {
  const { things, bodies, time, from } = read;
  // 그쪽에 내려설 자리가 있나 { p, k }. 바닥이 한 걸음 안에 있고 아무것과도 안 겹쳐야 한다. 어느 쪽이 좋은지는 따지지 않는다
  const spot = (who, by, L, [x, z]) => {
    const t = time.now(),
      c = things.at(by, t).p;
    const f = from.floors(c[0] + x * STEP, c[2] + z * STEP, who).find((s) => Math.abs(s.y - c[1]) < 0.5 && !s.slight && !bodies.of(s.k));
    if (!f) return null;
    const p = [c[0] + x * STEP, f.y, c[2] + z * STEP];
    if (!from.clear([c[0], c[1] + 0.9, c[2]], [p[0], p[1] + 0.9, p[2]])) return null;
    if (things.near(p, 1.2, t).some((o) => o.k !== who && things.boxes(o.k, t).some((b) => b.c[1] + b.e[1] > p[1] + 0.1 && L.some((r) => overlap(moved(boxOf(r), p, [0, 0, 0, 1]), b) > 0.03)))) return null;
    return { p, k: f.k };
  };
  const slip = (g, who) => {
    const o = things.of(who),
      H = o.at.back !== undefined ? [o.at.back] : (o.at.hand ?? []);
    if (!H.length) return false;
    /* 온 힘으로 뿌리쳐 붙든 손들보다 세야 한다 */ if (o.at.hand && clasp(bodies.of(who), 1) < MORE * H.reduce((s, h) => s + clasp(bodies.of(h)), 0)) return false;
    const L = from.up(who, 'stand'),
      s = g.dir && spot(who, H[0], L, g.dir);
    if (!s) return false;
    const at = things.seat(s.k, s.p, things.at(H[0], time.now()).q, time.now());
    submit([...(o.at.back !== undefined ? [['things.move', who, 1, o.at, at]] : H.map((h) => ['things.let', who, h, at])), ['things.shape', who, L], ...H.map((h) => ['bodies.feel', h, { what: 'touch' }])], who);
  };
  // 뱃속에 쌓인 것을 몸 밖으로 놓는다
  const void0 = (who) => {
    const b = bodies.of(who),
      t = time.now(),
      p = things.at(who, t).p,
      /* 다 내려간 것이면 무엇이든 */ L = things.gut(who).filter((o) => o.s.spent >= 1);
    /* 든 만큼 비운다. 조금 들었으면 조금 나온다 */ if (!L.length) return false;
    /* 바로 밑에 입을 벌린 것이 있으면 거기로 */ const d = (o) => ((q) => (q[0] - p[0]) * (q[0] - p[0]) + (q[2] - p[2]) * (q[2] - p[2]))(things.at(o.k, t).p),
      pot = things
        .near(p, UNDER, t)
        .filter((o) => things.still(o.k) && !bodies.of(o.k) && things.open(o.k) && d(o) < UNDER * UNDER && things.at(o.k, t).p[1] < p[1] + 0.1 && L.every((x) => things.bulk(x.k, x.n) <= things.room(o.k)))
        .sort((a, c) => d(a) - d(c) || a.k - c.k)[0];
    /* 몸을 나오면 지나온 자국은 없다. 누가 다시 삼키면 배를 채운다 */ submit(L.flatMap((x) => [['things.turn', x.k, { spent: -x.s.spent }], ['things.move', x.k, x.n, x.at, pot ? { in: pot.k } : { p: [...p] }]]), who);
  };
  return {
    begin: () => {},
    /* 손을 펴는 데는 시계의 한 칸이 안 걸린다. 내려서는 데는 내려가는 만큼 걸린다 */ due: (g, who) => {
      if (g.what?.gut) return PEES + POOS;
      const o = things.of(who).at,
        h = o.back ?? o.hand?.[0];
      return g.what?.self && h !== undefined ? haul(things.at(who, time.now()).p[1] - things.at(h, time.now()).p[1] + STEP) : 0;
    },
    wants: () => [],
    done: (g, who) => {
      if (g.what?.gut) return void0(who);
      if (g.what?.self) return slip(g, who);
      const f = from.find(who, g.what);
      /* 제 손에 있는 것만 놓는다 */ if (!f || !things.of(f.k).at.hand?.includes(who)) return false;
      const t = time.now(),
        w = things.at(f.k, t),
        me = things.at(who, t).p,
        x = w.p[0] - me[0],
        z = w.p[2] - me[2],
        own = [me[0], w.p[1], me[2]],
        L = [...Array.from({ length: BACK + 1 }, (_, i) => [w.p[0] - (x * i) / BACK, w.p[1], w.p[2] - (z * i) / BACK]), ...WAYS.map(([a, b]) => [me[0] + x * a - z * b, w.p[1], me[2] + z * a + x * b]).filter((p) => from.clear(own, p))],
        shape = (p) => things.form(f.k).boxes.map((b) => moved(b, p, w.q)),
        /* 단단한 것 속에서는 손을 펼 수 없고, 옆의 것에 걸치면 떨어지지 않는다. 빈 데까지 손을 거둔다 */ free = L.filter((p) => !from.full(f.k, shape(p), p, t, (o) => bodies.of(o.k))),
        /* 어디에 이어진 것은 손을 펴도 이은 데가 붙들어 있던 데에 있다. 손과 몸 사이에 벽이 있으면 팔을 거둔 채다 */ p = from.tied(f.k) ? w.p : !from.clear(own, w.p) ? own : (free.find((p) => ((h) => h === null || h > CAUGHT)(from.gap(f.k, shape(p)))) ?? free[0] ?? own);
      submit([['things.let', f.k, who, { p, q: w.q }, g.n]], who);
    },
  };
};
