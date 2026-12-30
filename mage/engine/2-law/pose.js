// 자세. 앉고 눕고 선다. 몸도 자리를 차지하므로 남과 겹치면 물러난 데에 하고, 물러난 데에 받칠 것이 없으면 그 자세가 되지 않는다
import { boxOf, moved } from '../0-kernel/shape.js';
import { TAKES } from '../0-kernel/body.js';
import { HIP } from '../0-kernel/harm.js';
export const needs = { read: ['things.of', 'things.at', 'things.seat', 'things.kg', 'things.load', 'bodies.of', 'time.now', 'from.floors', 'from.clear', 'from.under', 'from.rise'], submit: ['things.move', 'things.shape', 'bodies.feel', 'blows.put'] };
export const make = (read, submit) => {
  const { things, bodies, time, from } = read,
    /* 미는 힘이 달라졌다. 민 만큼 저와 제 밑의 것도 눌린다 */ push = (L, who) => L.flatMap(({ k, p }) => [[k, 1], [who, -1]].map(([on, y]) => ['blows.put', { on, p, dir: [0, y, 0], J: 0, P: 0, hard: 0, push: 1 }]));
  return {
    /* 몸이 들어설 데에 있는 것을 밀기 시작한다. 받침의 법칙이 그것을 다시 세게 한다 */ begin: (g, who) => {
      const L = push(from.rise.pressed(who, g), who);
      if (L.length) submit(L, who);
    },
    due: (g) => TAKES(g.pose),
    wants: (g, who) => {
      const m = from.rise.plan(g, who);
      return m ? [{ on: 'room', kind: 'room', from: m.from, p: m.p, boxes: m.shape.map((o) => moved(boxOf(o), m.p, m.q)) }] : [];
    },
    done: (g, who, got) => {
      const m = from.rise.plan(g, who),
        o = things.of(who),
        t = time.now();
      if (!m || !got.length) return false;
      /* 밀어도 안 비킨 것이 있거나 진 것이 버거우면 그대로 깔려 있다 */ const over = from.rise.pressed(who, { ...g, at: got[0].p }).filter((x) => x.bars);
      const { v, N } = from.rise.lifts(g, who, m),
        heavy = v > 0 && !(N > 0) ? things.load(who) - things.kg(who) : 0;
      if (heavy || (over.length && !from.rise.slides(g, who, over, { N }))) {
        /* 놓으면 들려 있던 것은 도로 내려온다 */ submit([['bodies.feel', who, { what: 'press', n: Math.round(over.reduce((n, x) => n + things.load(x.k), heavy)) }], ...push(over, who)], who);
        return false;
      }
      const p = got[0].p,
        here = m.from,
        s = from.floors(p[0], p[2], who).find((y) => y.y <= p[1] + 0.2 && y.y <= here[1] + 0.8 && !y.slight && !bodies.of(y.k) && /* 제 위에 얹힌 것은 저를 못 받친다 */ things.of(y.k)?.at.on !== who),
        /* 앉거나 누우면 몸의 밑이 다 얹혀야 한다. 단단한 것 속으로는 못 들어간다: 이미 끼여 있던 만큼까지는 된다 */ rests = g.pose === 'lie' || g.pose === 'sit',
        low = s && from.under.at(who, m.shape[0], [p[0], rests ? Math.min(p[1], here[1] + 0.6) : s.y, p[2]], m.q, !rests),
        was = low?.laps > 1 ? (from.under.of(who)?.laps ?? 0) : 0;
      if (low && ((rests && !low.holds) || low.laps > Math.max(1, was + 0.1))) return false;
      /* 가슴 높이로 곧게 트여 있어야 한다: 벽 너머에 앉을 수 없다 */ if (!s) return false;
      const up = !!low && low.y > s.y + 0.01,
        at = [p[0], up ? low.y : s.y, p[2]],
        eye = Math.max(here[1], at[1]) + 0.9;
      /* 서는 몸은 다리가 닿는 데까지 발을 내린다. 물에 떠 있던 몸도 바닥이 거기까지면 선다 */ if (at[1] < p[1] - (rests ? 0.3 : HIP * bodies.of(who).tall) || !from.clear([here[0], eye, here[2]], [p[0], eye, p[2]])) return false;
      /* 한 발이 아직 위를 디디고 있는 동안은 제 힘으로 내려선다: 다리 길이까지다. 그보다 낮은 데에는 거기서부터 떨어진다. 다치는 만큼은 떨어짐의 법칙이 진 것까지 쳐서 정한다 */ const free = here[1] - at[1] - HIP * bodies.of(who).tall;
      submit([['things.move', who, 1, o.at, free > 0.03 ? { p: [at[0], at[1] + free, at[2]], q: m.q } : things.seat(up ? low.by : s.k, at, m.q, t)], ['things.shape', who, m.shape]], who);
    },
  };
};
