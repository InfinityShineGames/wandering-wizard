// 땅의 물이 한 분을 산다. 비가 내려 스미고 고이고 흐르고 마른다. 하늘 밑이나 새는 데 밑에 놓인 그릇은 빗물을 받는다
import { spin } from '../0-kernel/shape.js';
export const needs = { read: ['things.all', 'things.still', 'things.at', 'things.cave', 'things.room', 'time.now', 'sky.rain', 'ground.cellOf', 'ground.y', 'ground.level', 'from.rain', 'from.banks', 'from.face'], submit: ['ground.flow', 'things.gain'] };
// 마르는 만큼을 이만한 칸씩 묶어 센다(2m)
const WIDE = 4;
export const make = (read, submit, truth, known) => {
  const { things, time, sky, ground, from } = read,
    water = known.ground.rain;
  // 새는 데의 너비(m). 그 안에 놓인 그릇이 받는다
  const DROP = 0.3;
  // 그릇마다 이 분에 받은 비 [번호, 칸, kg]
  const catches = (mm, M) => {
    const L = [];
    for (const o of things.all()) {
      const h = things.still(o.k) ? things.cave(o.k) : null;
      if (!h?.mouth) continue;
      const w = things.at(o.k, time.now()),
        d = spin(w.q, h.rim),
        p = w.p.map((v, i) => v + d[i]),
        top = p,
        room = things.room(o.k);
      if (room <= 1e-6) continue;
      const open = from.rain.at(top) === 1;
      let kg = open ? (mm / 60) * h.mouth * o.n : 0,
        c = ground.cellOf(p[0], p[2]);
      if (!open)
        for (const d of M.drops)
          if (d.v && Math.abs(d.p[0] - p[0]) < DROP && Math.abs(d.p[2] - p[2]) < DROP) {
            kg += (mm / 60) * d.under.length * CELL * d.v;
            c = d.c;
          }
      kg = Math.min(kg, room);
      if (kg > 1e-6 && c >= 0) L.push([o.k, c, kg]);
    }
    return L;
  };
  // 한 분에 마르는 두께(m). WIDE 칸씩 묶은 데마다 그 자리의 바람과 볕으로(1-world/2-from/face.js)
  const drying = () => {
    const { N, C } = known.ground,
      L = [];
    for (let j = 0; j < N; j += WIDE)
      for (let i = 0; i < N; i += WIDE) {
        const x = (i + WIDE / 2) * C - (N * C) / 2,
          z = (j + WIDE / 2) * C - (N * C) / 2,
          y = ground.level(x, z) ?? ground.y(x, z);
        L.push(y === null || y === undefined ? 0 : Math.max(0, from.face.dries([x, y, z])) * 0.06);
      }
    return { n: WIDE, L };
  };
  const CELL = known.ground.C * known.ground.C;
  return {
    run: () => {
      const mm = sky.rain(),
        M = mm && water ? from.rain.map() : null,
        { E, S } = from.banks(),
        L = M ? catches(mm, M) : [],
        o = { mm: water ? mm : 0, dry: drying(), E, S };
      if (M) Object.assign(o, { to: M.to, drip: M.drip, part: M.part, caught: L.map(([, c, kg]) => [c, kg]) });
      submit([['ground.flow', o], ...L.map(([k, , kg]) => ['things.gain', { kind: water, n: kg }, { in: k }, truth.why.rain])], 0);
    },
  };
};
