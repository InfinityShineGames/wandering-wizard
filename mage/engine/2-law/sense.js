// 지각. 무엇이 누구의 눈과 귀와 살에 닿나. 여기서 만드는 것은 값뿐이고, 세계의 번호는 하나도 넣지 않는다
// 갈래마다 파일 하나다. 저마다 near(닿은 것)와 round(둘러본 것)의 칸 몇을 채우고, 여기서 한데 모은다
import { bowOf, eyeOf } from '../0-kernel/arm.js';
import { bellyOf } from '../0-kernel/body.js';
import { gaze } from '../0-kernel/sight.js';
import * as marks from './sense/marks.js';
import { dist, r3 } from './sense/marks.js';
import * as self from './sense/self.js';
import * as ears from './sense/ears.js';
import * as eyes from './sense/eyes.js';
import * as nose from './sense/nose.js';
// 묶음마다 제 자리에 불러오는 줄을 더한다
// 말과 사이:
import * as deeds from './sense/deeds.js';
// 힘과 이어짐:
// 물과 불:
import * as land from './sense/land.js';
// 만들기와 자람:
import * as plants from './sense/plants.js';
// 병과 짐승:
const PARTS = [
    self,
    ears,
    eyes,
    nose,
    // 묶음마다 제 자리에 한 줄씩 더한다
    // 말과 사이:
    deeds,
    // 힘과 이어짐:
    // 물과 불:
    land,
    // 만들기와 자람:
    plants,
    // 병과 짐승:
  ],
  EMPTY = { floor: [], things: [], people: [], beasts: [], plants: [], land: [], gate: null };
// 갈래마다 제 파일의 needs 에 읽는 함수를 적는다. 여기서 모은다
export const needs = { read: [...new Set(['things.of', 'things.at', 'things.pose', 'things.dry', 'bodies.of', 'time.now', 'from.see', ...[marks, ...PARTS].flatMap((p) => p.needs.read)])], submit: [] };
export const make = (read, submit, truth, known) => {
  const { things, bodies, time, from } = read,
    X = marks.make(read, truth, known),
    L = PARTS.map((p) => p.make(read, truth, known, X));
  // 둘레를 다 보는 것은 고개와 몸을 돌려 보는 것이다. 그 밖에는 몸이 향한 쪽에서 눈에 드는 데만 본다(to)
  const of = (k, only, turns) => {
    const t = time.now(),
      b = bodies.of(k),
      w = things.at(k, t),
      pose = things.pose(k),
      e = eyeOf(w.p, pose, b.tall);
    const to = turns ? () => true : gaze(e, w.q.map(r3), pose),
      now = { e, to, t };
    // 앞 초의 눈에서 지금의 눈까지 오는 동안 그것 i 가 가장 잘 들었던 때 { e 눈, to 그때 드는 데, t 때 }. 눈이 안 옮겨 갔거나 어느 때도 안 들었으면 지금이다
    // 사이가 가장 가까웠던 때부터 보고, 그때 안 들었으면 지금과 앞 초를 본다. 그것도 움직였으면 둘 사이가 고르게 바뀐 것으로 본다
    let was = null;
    const best = (i) => {
      if (turns) return now;
      was ??= things.at(k, t - 1).p;
      if (dist(was, w.p) < 1e-6) return now;
      const a = things.at(i, t - 1).p,
        c = things.at(i, t).p,
        r = a.map((v, j) => v - was[j]),
        d = c.map((v, j) => v - w.p[j] - r[j]),
        n = d[0] * d[0] + d[1] * d[1] + d[2] * d[2],
        s = n > 0 ? Math.max(0, Math.min(1, -(r[0] * d[0] + r[1] * d[1] + r[2] * d[2]) / n)) : 1;
      for (const x of new Set([s, 1, 0])) {
        const u = x === 1 ? now : ((q) => ((eye) => ({ e: eye, to: gaze(eye, q.q.map(r3), pose), t: t - 1 + x }))(eyeOf(q.p, pose, b.tall)))(things.at(k, t - 1 + x));
        if (from.see.falls(u.to, i, u.t)) return u;
      }
      return now;
    };
    return { k, t, b, w, only, e, to, best, /* 눈길이 간 칸 가운데 눈에 드는 바닥 */ tiles: only && new Set([...only].filter((c) => to(from.see.tile(c)))), bow: bowOf(pose, b.tall), sl: !!b.asleep, /* 배에 드는 만큼(L). 양은 저마다 이것에 대어 안다 */ L: bellyOf(things.dry(k)) };
  };
  const all = (f, k, only) => {
    const x = of(k, only, f === 'round' && !only);
    const o = { t: x.t, ...(f === 'round' ? EMPTY : {}), /* 고개를 안 돌리고 본 것이다 */ ...(only ? { ahead: 1 } : {}) };
    for (const p of L)
      for (const [n, v] of Object.entries(p[f]?.(x) ?? {})) {
        /* 여러 갈래가 같은 목록을 채우면 잇는다. 하나뿐인 값을 둘이 내면 잘못이다 */ if (Array.isArray(v) && Array.isArray(o[n])) o[n] = [...o[n], ...v];
        else if (o[n] !== undefined && o[n] !== null) throw new Error('지각의 두 갈래가 같은 칸을 낸다: ' + n);
        else o[n] = v;
      }
    return o;
  };
  // round 의 only 는 눈길이 간 바닥 칸들. 없으면 둘레를 다 본다 · nearer 걸어서 달라져 보이게 된 칸들
  return { near: (k) => all('near', k), round: (k, only) => all('round', k, only), nearer: (k) => L.flatMap((p) => (p.nearer ? [...p.nearer(of(k))] : [])) };
};
