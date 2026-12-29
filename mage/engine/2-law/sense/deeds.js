// 눈앞에서 남의 손이 한 일. 누가 무엇을 어디서 어디로 옮겼나, 누가 누구의 몸에 손을 댔나. 까닭은 없다
import { place } from '../../0-kernel/gist.js';
import { dist } from './marks.js';
import { armOf, HAND } from '../../0-kernel/arm.js';
export const needs = { read: ['things.at', 'things.form', 'bodies.of', 'news.due', 'from.see'] };
export const make = ({ things, bodies, news, from }, truth, known, X) => ({
  near: ({ k, t, w, e, to, sl, L: v0 }) => {
    const L = [],
      { see } = from,
      at = (p) => place(p, dist(p, e));
    // 그 몸을 나인지, 아는 얼굴인지로. 내 몸이나 손에 닿은 이는 어느 쪽에서 닿든 안다
    const name = (i, mine) => {
      if (i === k) return 'me';
      const q = bodies.of(i),
        p = things.at(i, t).p;
      return (mine || see.falls(to, i, t)) && see.sees(e, i, t, k) ? X.face(q, dist(e, p), see.lit(p, t, i)) : {};
    };
    const side = (s, mine) => {
      if (!s.who) return { ...(s.p ? { p: at(s.p) } : {}), ...(s.in ? { in: s.in } : {}) };
      const N = s.who.map((i) => name(i, mine));
      return { [s.hand ? 'hand' : s.gut ? 'mouth' : s.worn ? 'worn' : 'back']: N.length > 1 ? N : N[0] };
    };
    for (const n of news.due(t)) {
      /* 제 손이 한 일은 결과로 안다. 다만 제가 쥐는 초에 남의 손이 놓았으면, 그 손은 눈에 보인다 */ if (n.kind !== 'deed' || (n.by === k && !n.a?.who?.some((h) => h !== k && !n.b?.who?.includes(h)))) continue;
      const mine = n.a?.who?.includes(k) || n.b?.who?.includes(k),
        d = dist(n.p, w.p),
        hand = [n.p[0], n.p[1] + 1, n.p[2]];
      /* 내 몸이나 손에 닿은 것은 눈을 감아도 안다. 자는 사람은 손에서 빠져나간 것도 모른다 */ if (sl || (!mine && (!to(hand) || !see.sees(e, n.by, t, k) || !see.at(e, hand, Math.max(/* 휘두른 것은 팔만 하고, 옮긴 것은 손만 하다 */ n.hit ? armOf(bodies.of(n.by)?.tall ?? 0) : HAND, n.wide ?? 0), t, k)))) continue;
      const plain = mine || see.at(e, hand, Math.max(n.wide ?? 0, n.like ? X.wide(n.like, n.n ?? 1) : 0), t, k);
      L.push([d, { p: at(n.p), who: name(n.by, mine), ...(n.like && plain ? { like: n.like, ...(n.n === undefined ? {} : { n: mine ? X.hand(n.like, n.n, { L: v0 }) : X.hand(n.like, n.n, { L: v0 }, dist(e, hand), see.lit(hand, t, n.by)) }) } : {}), /* 업히거나 들린 사람 */ ...(n.body !== undefined ? { whom: name(n.body, mine) } : {}), ...(n.a ? { from: side(n.a, mine) } : {}), ...(n.b ? { to: side(n.b, mine) } : {}), ...(n.offer ? { offer: 1 } : {}), ...(n.touch ? { touch: 1 } : {}), ...(n.hit ? { hit: n.hit } : {}) }]);
    }
    return { happened: L.sort((a, b) => a[0] - b[0] || (JSON.stringify(a[1]) < JSON.stringify(b[1]) ? -1 : 1)).map((x) => x[1]) };
  },
});
