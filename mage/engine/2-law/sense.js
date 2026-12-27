// 지각. 무엇이 누구의 눈과 귀와 살에 닿나. 여기서 만드는 것은 값뿐이고, 세계의 번호는 하나도 넣지 않는다
// 갈래마다 파일 하나다. 저마다 near(닿은 것)와 round(둘러본 것)의 칸 몇을 채우고, 여기서 한데 모은다
import { eyeOf } from '../0-kernel/arm.js';
import { make as marks } from './sense/marks.js';
import { make as self } from './sense/self.js';
import { make as ears } from './sense/ears.js';
import { make as eyes } from './sense/eyes.js';
export const needs = {
  read: ['things.of', 'things.at', 'things.pose', 'things.gut', 'things.still', 'things.all', 'things.in', 'things.held', 'things.worn', 'things.back', 'things.load', 'things.kg', 'things.form', 'bodies.of', 'bodies.all', 'news.due', 'news.hums', 'time.now', 'from.see', 'from.first'],
  submit: [],
};
const PARTS = [self, ears, eyes],
  EMPTY = { floor: [], things: [], people: [], beasts: [], plants: [], land: [], gate: null };
export const make = (read, submit, truth, known) => {
  const { things, bodies, time } = read,
    X = marks(read, known),
    L = PARTS.map((f) => f(read, truth, known, X));
  const of = (k) => {
    const t = time.now(),
      b = bodies.of(k),
      w = things.at(k, t);
    return { k, t, b, w, e: eyeOf(w.p, things.pose(k), b.tall), sl: b.asleep > 0 };
  };
  const all = (f, k) => {
    const x = of(k);
    const o = { t: x.t, ...(f === 'round' ? EMPTY : {}) };
    for (const p of L)
      for (const [n, v] of Object.entries(p[f]?.(x) ?? {})) {
        /* 여러 갈래가 같은 목록을 채우면 잇는다. 하나뿐인 값을 둘이 내면 잘못이다 */ if (Array.isArray(v) && Array.isArray(o[n])) o[n] = [...o[n], ...v];
        else if (o[n] !== undefined && o[n] !== null) throw new Error('지각의 두 갈래가 같은 칸을 낸다: ' + n);
        else o[n] = v;
      }
    return o;
  };
  return { near: (k) => all('near', k), round: (k) => all('round', k) };
};
