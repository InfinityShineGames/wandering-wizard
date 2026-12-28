// 넘친다. 담는 것이 기울거나 세게 떨어지면 속의 것이 그만큼 나온다. 얼마나 담기나는 지금 기운 채의 모양이 정한다
import { spin } from '../0-kernel/shape.js';
export const needs = { read: ['things.of', 'things.at', 'things.in', 'things.form', 'things.still', 'things.cave', 'things.thin', 'things.bulk', 'bodies.of', 'time.now'], submit: ['things.move'], on: ['things.place'] };
// 떨어져 멎을 때 흐르는 것은 떨어진 높이의 이만큼까지 도로 솟는다. 나머지는 휘돌며 스러진다. 잠정
const SURGE = 0.5;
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
    const h = things.cave(k),
      all = I.reduce((s, o) => s + things.bulk(o.k, o.n), 0),
      ops = [];
    /* 기운 만큼 덜 담긴다 */ let over = all - (h?.L ?? 0);
    /* 솟은 물이 입을 넘은 만큼 */ if (h && fell > 0) {
      const rise = SURGE * fell,
        free = (h.top - h.low) * Math.max(0, 1 - all / h.L);
      over = Math.max(over, rise > free ? (all * (rise - free)) / rise : 0);
    }
    for (const o of I.filter((x) => things.form(x.k).flows)) {
      const one = things.bulk(o.k, 1),
        n = Math.min(o.n, over / one);
      if (n <= 1e-6) continue;
      over -= n * one;
      ops.push([o, n, h]);
    }
    /* 온전한 것은 제 크기보다 좁은 틈으로는 안 나온다 */ for (const o of I.filter((x) => !things.form(x.k).flows)) {
      const c = things.cave(k, things.thin(o.k));
      if (things.bulk(o.k, o.n) > (c?.L ?? 0) + 1e-6) ops.push([o, o.n, c]);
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
