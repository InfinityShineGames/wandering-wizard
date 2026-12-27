// 눈앞에서 남의 손이 한 일. 누가 무엇을 어디서 어디로 옮겼나, 누가 누구의 몸에 손을 댔나. 까닭은 없다
import { catches } from '../../0-kernel/sight.js';
import { pt, dist } from './marks.js';
export const needs = { read: ['things.at', 'things.form', 'bodies.of', 'news.due', 'from.see'] };
export const make = ({ things, bodies, news, from }, truth, known, X) => ({
  near: ({ k, t, w, e, sl }) => {
    const L = [],
      { see } = from;
    // 그 몸을 나인지, 아는 얼굴인지로
    const name = (i) => {
      if (i === k) return 'me';
      const q = bodies.of(i),
        p = things.at(i, t).p;
      return see.sees(e, i, t) ? X.face(q, dist(e, p), see.lit(p, t)) : {};
    };
    const side = (s) => {
      if (!s.who) return { ...(s.p ? { p: pt(s.p) } : {}), ...(s.in ? { in: s.in } : {}) };
      const N = s.who.map(name);
      return { [s.hand ? 'hand' : s.gut ? 'mouth' : s.worn ? 'worn' : 'back']: N.length > 1 ? N : N[0] };
    };
    for (const n of news.due(t)) {
      /* 제 손이 한 일은 결과로 안다. 다만 제가 쥐는 초에 남의 손이 놓았으면, 그 손은 눈에 보인다 */ if (n.kind !== 'deed' || (n.by === k && !n.a?.who?.some((h) => h !== k && !n.b?.who?.includes(h)))) continue;
      const mine = n.a?.who?.includes(k) || n.b?.who?.includes(k),
        d = dist(n.p, w.p);
      /* 내 몸이나 손에 닿은 것은 눈을 감아도 안다. 자는 사람은 손에서 빠져나간 것도 모른다 */ if (sl || (!mine && (d > n.far || !see.sees(e, n.by, t)))) continue;
      const lit = see.lit(n.p, t),
        plain = mine || catches(Math.max(0.2, dist(e, [n.p[0], n.p[1] + 1, n.p[2]])), n.wide ?? 1, lit);
      L.push([d, { p: pt(n.p), who: name(n.by), ...(n.like && plain ? { like: n.like, n: n.n } : {}), /* 업히거나 들린 사람 */ ...(n.body !== undefined ? { whom: name(n.body) } : {}), ...(n.a ? { from: side(n.a) } : {}), ...(n.b ? { to: side(n.b) } : {}), ...(n.offer ? { offer: 1 } : {}), ...(n.touch ? { touch: 1 } : {}), ...(n.hit ? { hit: n.hit } : {}) }]);
    }
    return { happened: L.sort((a, b) => a[0] - b[0] || (JSON.stringify(a[1]) < JSON.stringify(b[1]) ? -1 : 1)).map((x) => x[1]) };
  },
});
