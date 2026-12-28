// 젖고 마른다. 고인 물과 담긴 물이 적시고(떨어지는 물은 flow 와 puddle), 볕과 바람이 말린다. 놓인 것도 자라는 것도 입은 것도 몸도 같다. 날것이 품은 물은 껍질이 새는 만큼, 속에서 겉으로 나오는 만큼만 나간다. 불에 마르는 것은 heat 가 센다
import { flow } from '../0-kernel/share.js';
export const needs = {
  read: ['things.of', 'things.all', 'things.still', 'things.sips', 'things.own', 'things.lost', 'things.form', 'things.boxes', 'bodies.of', 'time.now', 'ground.depth', 'ground.level', 'ground.cellOf', 'things.in', 'from.burn', 'from.soak', 'from.face'],
  submit: ['things.turn', 'things.lose', 'ground.pour', 'ground.bake'],
};
const cl = (x, a, b) => Math.max(a, Math.min(b, x)),
  /* 물건은 이만큼마다 한 번 센다(초) */ TEN = 600,
  /* 살 겉의 온도(도) */ SKIN = 33;
export const make = (read, submit, truth, known) => {
  const { things, bodies, time, ground, from } = read,
    { kinds } = known,
      C = known.ground.C,
      sum = (L) => L.sort((a, b) => a - b).reduce((s, v) => s + v, 0);
  const mat = (o) => ((m) => (m.dry === undefined ? { ...m, dry: 0.05 } : m))(truth.mats[kinds[o.kind].mat]);
  // 드러난 물이 T 초 동안 나간다(0보다 작으면 든다). 겉이 만나는 바람과 볕은 1-world/2-from/face.js 가 잰다. 제 온도가 있는 것은 온도와 함께 풀어야 하므로 heat 가 한다
  const dry = (o, t, T) => {
    const flesh = bodies.of(o.k)?.alive;
    if (o.s.heat !== undefined && !flesh) return;
    const w = from.face.water(o.k);
    if (!w) return;
    const kg = flesh ? T * from.face.leaves(o.k, T)(SKIN)[2] : from.face.still(o.k, T);
    if (w.what === 'pool') return void (kg > 1e-7 && submit([['things.lose', o.k, Math.min(o.n, kg), o.at, truth.why.air]], o.k));
    if (w.what === 'film') {
      const d = Math.max(-(o.s.wet ?? 0), Math.min(1 - o.s.wet, -kg / things.sips(o.k)));
      return void (Math.abs(d) > 1e-6 && submit([['things.turn', o.k, { wet: d }, truth.why.air]], o.k));
    }
    const s = o.s.sere ?? 0,
      d = cl(kg / (things.own(o.k) + things.lost(o.k)), -s, 1 - s);
    if (Math.abs(d) > 1e-6) submit([['things.turn', o.k, { sere: d }, truth.why.air]], o.k);
  };
  // 고인 물에 닿은 데 [{ c 칸, part 겉 가운데 그 칸의 물에 닿은 몫 }]. 밑이 닿으면 밑의 넓이만큼, 잠길수록 옆까지다. 넓은 것은 여러 칸의 물을 만난다. 몸에 딸린 것은 그 몸이 잠긴 만큼
  const pools = (k, t) => {
    const B = things.boxes(k, t),
      low = Math.min(...B.map((b) => b.c[1] - b.e[1])),
      tall = Math.max(0.001, Math.max(...B.map((b) => b.c[1] + b.e[1])) - low),
      foot = B.filter((b) => b.c[1] - b.e[1] < low + 0.02),
      skin = Math.max(1e-6, things.form(k).skin),
      flat = Math.min(skin / 2, sum(foot.map((b) => 4 * b.e[0] * b.e[2]))),
      M = new Map();
    for (const b of foot)
      for (let x = Math.floor((b.c[0] - b.e[0]) / C); x * C < b.c[0] + b.e[0]; x++)
        for (let z = Math.floor((b.c[2] - b.e[2]) / C); z * C < b.c[2] + b.e[2]; z++) {
          const a = (Math.min(b.c[0] + b.e[0], (x + 1) * C) - Math.max(b.c[0] - b.e[0], x * C)) * (Math.min(b.c[2] + b.e[2], (z + 1) * C) - Math.max(b.c[2] - b.e[2], z * C)),
            c = ground.cellOf((x + 0.5) * C, (z + 0.5) * C),
            y = c < 0 ? null : ground.level((x + 0.5) * C, (z + 0.5) * C);
          if (y !== null && y > low) M.set(c, (M.get(c) ?? 0) + a * Math.min(1, (flat + Math.max(0, skin - (y - low < tall ? 2 : 1) * flat) * Math.min(1, (y - low) / tall)) / skin));
        }
    const all = sum(foot.map((b) => 4 * b.e[0] * b.e[2]));
    return [...M].map(([c, v]) => ({ c, part: v / all }));
  };
  // 무슨 물에 닿아 있나 [{ sea 담긴 물 · c 고인 물의 칸, part 닿은 겉의 몫 }]. 아무 데도 안 닿았으면 제 겉의 물(own)이 속으로 든다
  const meets = (o, t) => {
    const by = o.at.worn ?? o.at.back ?? o.at.hand?.[0] ?? o.k,
      W = o.at.in !== undefined ? things.in(o.at.in).filter((x) => mat(x).boils !== undefined && things.form(x.k).flows) : [],
      kg = sum(W.map((x) => x.n)),
      /* 한 그릇에 든 물은 여럿이어도 든 만큼씩 닿는다 */ L = W.length ? W.map((x) => ({ sea: x.k, part: x.n / kg })) : o.at.in === undefined && (by !== o.k || bodies.of(o.k) || things.still(o.k)) ? pools(by, t) : [];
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
        have = sea ? sea.n : B.c !== undefined ? ground.depth(B.c) * C * C * 1000 : things.sips(o.k) * o.s.wet,
        F = flow(have, Q.sort((a, b) => a.n - b.n || a.film - b.film).map((q, i) => ({ by: i, n: q.n, rate: q.n })));
      Q.forEach(({ o, film, flesh, steam, n }, i) => {
        /* 마지막 한 방울은 셈의 끝자리에 걸리지 않게 남긴다 */ const f = (F.get(i) / n) * (1 - 1e-9),
          full = things.sips(o.k),
          air = steam * f,
          d = { ...(air > 0 ? { heat: -from.burn.quench(o.k, air)[1] } : {}), ...(film > 0 ? { wet: (film * f) / full } : B.own ? { wet: (-flesh * f) / full } : {}), ...(flesh > 0 ? { sere: ((-flesh * f) / things.lost(o.k)) * things.of(o.k).s.sere } : {}) };
        if (!(n * f > 1e-9)) return;
        if (sea) submit([['things.turn', o.k, d], ['things.lose', sea.k, n * f - air, sea.at], ...(air > 0 ? [['things.lose', sea.k, air, sea.at, truth.why.air]] : [])], o.k);
        else if (B.c !== undefined) submit([['things.turn', o.k, d], ['ground.pour', B.c, air - n * f], ...(air > 0 ? [['ground.bake', B.c, air]] : [])], o.k);
        else submit([['things.turn', o.k, d]], o.k);
      });
    }
  };
  return {
    run: (T) => {
      const t = time.now(),
        L = things.all().filter((o) => o.at.gut === undefined && o.at.twig === undefined);
      take(L.filter((o) => mat(o).boils === undefined).map((o) => [o, meets(o, t)]), T);
      /* 마르는 것은 더디므로 열 분에 한 번 센다 */ if (t % TEN) return;
      for (const { k } of L) ((o) => o && dry(o, t, TEN))(things.of(k));
    },
  };
};
