// 손을 편다. 쥐고 있던 것은 그 손 밑으로 떨어지기 시작한다
import { moved } from '../0-kernel/shape.js';
export const needs = { read: ['things.of', 'things.at', 'things.form', 'bodies.of', 'time.now', 'from.find', 'from.clear', 'from.full', 'from.gap', 'from.tied'], submit: ['things.let'] };
// 빈 데를 찾아 손을 옮기는 눈금: 뻗은 손에서 제 몸까지를 이만큼으로 나누고, 그래도 없으면 몸 둘레를 손의 쪽에서 양옆으로 돌아간다 [앞, 오른쪽]
const BACK = 4,
  WAYS = [[0.7071, 0.7071], [0.7071, -0.7071], [0, 1], [0, -1], [-0.7071, 0.7071], [-0.7071, -0.7071], [-1, 0]],
  /* 이만큼도 못 내려가고 닿으면 곁의 것에 걸린 것이다(m) */ CAUGHT = 0.03;
export const make = (read, submit) => {
  const { things, bodies, time, from } = read;
  return {
    begin: () => {},
    due: () => 1,
    wants: () => [],
    done: (g, who) => {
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
