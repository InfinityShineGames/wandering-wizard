// 넘친다. 담는 것이 기울거나 세게 떨어지면 속의 것이 그만큼 나온다. 얼마나 담기나는 지금 기운 채의 모양이 정한다
import { spin } from '../0-kernel/shape.js';
export const needs = { read: ['things.of', 'things.at', 'things.in', 'things.form', 'things.still', 'things.cave', 'things.thin', 'things.bulk', 'things.visc', 'things.unit', 'things.apart', 'bodies.of', 'time.now'], submit: ['things.move'], on: ['things.place'] };
// 떨어져 멎을 때 흐르는 것은 떨어진 높이의 이만큼까지 도로 솟는다. 나머지는 휘돌며 스러진다. 잠정
const SURGE = 0.5,
  /* 이만큼 끈끈하면(Pa·s) 솟는 높이가 반이다. 잠정 */ THICK = 1;
export const make = (read, submit) => {
  const { things, bodies, time } = read;
  // 나온 것이 가는 데: 낮은 쪽 입의 밖
  const out = (k, h) => {
    const w = things.at(k, time.now()),
      f = things.form(k),
      up = spin(w.q, [0, 1, 0]),
      n = Math.sqrt(up[0] * up[0] + up[2] * up[2]),
      r = f.reach + 0.05,
      /* 선 채로 넘치면 가장자리를 타고 내린다 */ d = n > 0.05 ? [up[0] / n, up[2] / n] : spin(w.q, [0, 0, 1]).filter((_, i) => i !== 1);
    return [w.p[0] + d[0] * r, w.p[1] + Math.max(0.02, h?.top ?? 0), w.p[2] + d[1] * r];
  };
  const shed = (k, fell) => {
    const I = things.in(k);
    if (!I.length) return;
    const ops = [];
    let all = I.reduce((s, o) => s + things.bulk(o.k, o.n), 0);
    /* 조각이 잔 것부터 나온다. 조각이 못 나오는 틈은 막힌 것으로 센다 */ for (const o of I.map((o) => [things.unit(o.k), o]).sort((a, b) => a[0] - b[0] || a[1].k - b[1].k).map((q) => q[1])) {
      const c = things.cave(k, things.thin(o.k)),
        one = things.bulk(o.k, 1),
        v = things.visc(o.k);
      /* 기운 만큼 덜 담긴다 */ let over = all - (c?.L ?? 0);
      /* 묽은 것은 솟아 입을 넘는다. 끈끈할수록 덜 솟고, 안 흐르는 것은 안 솟는다 */ if (c && fell > 0 && v !== undefined) {
        const rise = (SURGE * fell) / (1 + v / THICK),
          free = (c.top - c.low) * Math.max(0, 1 - all / c.L);
        over = Math.max(over, rise > free ? (all * (rise - free)) / rise : 0);
      }
      const n = Math.min(o.n, over > 1e-6 * one ? things.apart(o.k, over / one, 1) : 0);
      /* 이보다 굵은 것이 넘치나를 볼 때 잔 것은 그 틈에 든 것이라 자리를 안 친다 */ all -= o.n * one;
      if (n > 1e-6) ops.push([o, n, c]);
    }
    for (const [o, n, c] of ops) submit([['things.move', o.k, n, o.at, { p: out(k, c) }]], k);
  };
  return {
    run: (moves) => {
      const S = new Map();
      for (const m of moves) {
        const o = things.of(m.k);
        if (!o || bodies.of(m.k)) continue;
        /* 무엇이 새로 담긴 것도, 그릇이 옮겨진 것도 */ for (const k of [m.k, o.at.in]) if (k !== undefined && things.of(k) && things.still(k)) S.set(k, Math.max(S.get(k) ?? 0, k === m.k && m.from?.falls ? m.from.way[0][1] - m.from.way.at(-1)[1] : 0));
      }
      for (const [k, fell] of [...S].sort((a, b) => a[0] - b[0])) shed(k, fell);
    },
  };
};
