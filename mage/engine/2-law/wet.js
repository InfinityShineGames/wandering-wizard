// 젖는다. 고인 물과 담긴 물이 적시고(떨어지는 물은 flow 와 puddle), 겉의 물이 속으로 든다. 마르는 것은 온도와 함께 푸니 heat 하나가 센다
import { flow } from '../0-kernel/share.js';
export const needs = {
  read: ['things.of', 'things.kg', 'things.visc', 'things.all', 'things.sips', 'things.own', 'things.lost', 'things.form', 'ground.depth', 'from.burn', 'from.soak', 'from.sunk', 'from.sea'],
  submit: ['things.turn', 'things.lose', 'ground.pour', 'ground.bake'],
};
export const make = (read, submit, truth, known) => {
  const { things, ground, from } = read,
    { kinds } = known,
    C = known.ground.C,
    sum = (L) => L.sort((a, b) => a - b).reduce((s, v) => s + v, 0);
  const mat = (o) => truth.mats[kinds[o.kind].mat];
  // 잠긴 조각의 겉 가운데 물에 닿은 넓이(㎡). 밑을 보는 낯은 얇은 물에도 다 닿고, 옆은 잠긴 만큼, 위는 다 잠겨야 닿는다
  const touch = (x) => {
    const S = [[x.u, x.h[1] * x.h[2]], [x.v, x.h[0] * x.h[2]], [x.w, x.h[0] * x.h[1]]],
      up = (a) => a[1] * a[1];
    return ((x.A / x.part) * sum(S.map(([a, s]) => s * (up(a) * (x.part < 1 ? 1 : 2) + (1 - up(a)) * 2 * x.part)))) / (2 * sum(S.map((q) => q[1])));
  };
  // 닿은 물 [{ sea 담긴 물 · c 고인 물의 칸, part 겉 가운데 거기 닿은 몫 }]. 넓은 조각은 걸친 칸마다의 물을, 한 그릇에 든 물 여럿은 든 만큼씩 만난다. 아무 데도 안 닿았으면 제 겉의 물(own)이 속으로 든다
  const meets = (o) => {
    const f = things.form(o.k),
      skin = Math.max(1e-9, f.skin * o.n),
      L = from.sunk(o.k).flatMap((x) => {
        const part = Math.min(1, touch(x) / skin);
        if (x.of) return ((W) => ((kg) => W.map((q) => ({ sea: q.k, part: (part * q.n) / kg })))(sum(W.map((q) => q.n))))(x.of.map(things.of));
        const e = [0, 2].map((i) => Math.abs(x.u[i]) * x.h[0] + Math.abs(x.v[i]) * x.h[1] + Math.abs(x.w[i]) * x.h[2]),
          M = new Map();
        for (let i = Math.floor((x.c[0] - e[0]) / C); i * C < x.c[0] + e[0]; i++)
          for (let j = Math.floor((x.c[2] - e[1]) / C); j * C < x.c[2] + e[1]; j++) {
            const P = from.sea((i + 0.5) * C, (j + 0.5) * C);
            if (P) M.set(P.c, (Math.min(x.c[0] + e[0], (i + 1) * C) - Math.max(x.c[0] - e[0], i * C)) * (Math.min(x.c[2] + e[1], (j + 1) * C) - Math.max(x.c[2] - e[1], j * C)));
          }
        const all = sum([...M.values()]);
        return all > 0 ? [...M].map(([c, a]) => ({ c, part: (part * a) / all })) : [{ c: x.c0, part }];
      });
    return L.length || !(o.s.wet > 0) || !(things.lost(o.k) > 0) ? L : [{ own: 1, part: 1 }];
  };
  // 받는다. 닿은 물은 그 물에 닿은 것들이 저마다 받을 수 있는 만큼에 비례해 나눠 받는다. 물이 모자라면 모두 그만큼씩 덜 받는다. 받은 것마다 따로 낸다
  const take = (L, T) => {
    const S = new Map();
    for (const [o, Q] of L) {
      if (!Q.length) continue;
      const all = sum(Q.map((q) => q.part)),
        w = from.soak.takes(o.k, T, all);
      for (const B of Q) {
        const film = B.own ? 0 : (w.film * B.part) / all,
          flesh = (w.flesh * B.part) / all,
          steam = B.own ? 0 : (w.steam * B.part) / all,
          n = film + flesh + steam,
          key = B.sea !== undefined ? 's' + B.sea : B.c !== undefined ? 'c' + B.c : 'o' + o.k;
        if (n > 1e-9) (S.get(key) ?? S.set(key, []).get(key)).push({ o, B, film, flesh, steam, n });
      }
    }
    for (const Q of S.values()) {
      const { B, o } = Q[0],
        sea = B.sea !== undefined ? things.of(B.sea) : null,
        /* 마른 만큼 가벼운 물도 있다 */ each = sea ? things.kg(sea.k) / sea.n : 1,
        have = sea ? sea.n * each : B.c !== undefined ? ground.depth(B.c) * C * C * 1000 : things.sips(o.k) * o.s.wet,
        F = flow(have, Q.sort((a, b) => a.n - b.n || a.film - b.film).map((q, i) => ({ by: i, n: q.n, rate: q.n })));
      Q.forEach(({ o, film, flesh, steam, n }, i) => {
        /* 마지막 한 방울은 셈의 끝자리에 걸리지 않게 남긴다 */ const f = (F.get(i) / n) * (1 - 1e-9),
          full = things.sips(o.k),
          air = steam * f,
          d = { ...(air > 0 ? { heat: -from.burn.quench(o.k, air)[1] } : {}), ...(film > 0 ? { wet: (film * f) / full } : B.own ? { wet: (-flesh * f) / full } : {}), ...(flesh > 0 ? { sere: ((-flesh * f) / things.lost(o.k)) * things.of(o.k).s.sere } : {}) };
        if (!(n * f > 1e-9)) return;
        if (sea) submit([['things.turn', o.k, d], ['things.lose', sea.k, (n * f - air) / each, sea.at], ...(air > 0 ? [['things.lose', sea.k, air / each, sea.at, truth.why.air]] : [])], o.k);
        else if (B.c !== undefined) submit([['things.turn', o.k, d], ['ground.pour', B.c, air - n * f], ...(air > 0 ? [['ground.bake', B.c, air]] : [])], o.k);
        else submit([['things.turn', o.k, d]], o.k);
      });
    }
  };
  return {
    run: (T) => {
      const L = things.all().filter((o) => o.at.gut === undefined && o.at.twig === undefined);
      take(L.filter((o) => things.visc(o.k) === undefined).map((o) => [o, meets(o)]), T);
    },
  };
};
