// 젖고 마른다. 고인 물과 담긴 물이 적시고(떨어지는 물은 flow 와 puddle), 볕과 바람이 말린다. 놓인 것도 자라는 것도 입은 것도 몸도 같다. 날것이 품은 물은 껍질이 새는 만큼, 속에서 겉으로 나오는 만큼만 나간다. 불에 마르는 것은 heat 가 센다
import { flow } from '../0-kernel/share.js';
export const needs = {
  read: ['things.of', 'things.all', 'things.at', 'things.still', 'things.sips', 'things.own', 'things.lost', 'things.form', 'bodies.of', 'bodies.all', 'time.now', 'ground.depth', 'ground.level', 'ground.cellOf', 'from.bath', 'from.soak', 'from.face'],
  submit: ['things.turn', 'things.lose', 'ground.pour'],
};
const cl = (x, a, b) => Math.max(a, Math.min(b, x)),
  /* 물건은 이만큼마다 한 번 센다(초) */ TEN = 600,
  /* 살 겉의 온도(도) */ SKIN = 33;
export const make = (read, submit, truth, known) => {
  const { things, bodies, time, ground, from } = read,
    { kinds } = known;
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
  // 무슨 물에 닿아 있나. { sea 담긴 물 } { c 고인 물의 칸 } { own 제 겉의 물 }, 어디까지 잠겼나 up. 몸에 딸린 것은 그 몸이 있는 데에 있다
  const meets = (o, t) => {
    if (o.at.in !== undefined) {
      const B = from.bath(o.k);
      if (B) return { sea: B.sea, up: 1 };
    } else {
      const by = o.at.worn ?? o.at.back ?? o.at.hand?.[0] ?? o.k,
        w = things.at(by, t).p,
        f = things.form(by),
        low = w[1] + f.lo[1],
        y = ground.level(w[0], w[2]);
      /* 밑이 젖으면 잠긴 데보다 위로도 번진다 */ if (y !== null && y > low + 0.004 && (by !== o.k || bodies.of(o.k) || things.still(o.k))) return { c: ground.cellOf(w[0], w[2]), up: Math.min(1, 0.4 + (y - low) / Math.max(0.01, f.hi[1] - f.lo[1])) };
    }
    return o.s.wet > 0 && things.lost(o.k) > 0 ? { own: 1, up: 1 } : null;
  };
  // 받는다. 닿은 물은 그 물에 닿은 것들이 저마다 받을 수 있는 만큼에 비례해 나눠 받는다. 물이 모자라면 모두 그만큼씩 덜 받는다. 받은 것마다 따로 낸다
  const take = (L, T) => {
    const S = new Map();
    for (const [o, B] of L) {
      if (!B) continue;
      const w = from.soak.takes(o.k, T, B.up),
        film = B.own ? 0 : w.film,
        n = film + w.flesh;
      if (!(n > 1e-7)) continue;
      const key = B.sea !== undefined ? 's' + B.sea : B.c !== undefined ? 'c' + B.c : 'o' + o.k;
      (S.get(key) ?? S.set(key, []).get(key)).push({ o, B, film, flesh: w.flesh, n });
    }
    for (const Q of S.values()) {
      const { B, o } = Q[0],
        sea = B.sea !== undefined ? things.of(B.sea) : null,
        have = sea ? sea.n : B.c !== undefined ? ground.depth(B.c) * known.ground.C * known.ground.C * 1000 : things.sips(o.k) * o.s.wet,
        F = flow(have, Q.sort((a, b) => a.n - b.n || a.film - b.film).map((q, i) => ({ by: i, n: q.n, rate: q.n })));
      Q.forEach(({ o, film, flesh, n }, i) => {
        /* 마지막 한 방울은 셈의 끝자리에 걸리지 않게 남긴다 */ const f = (F.get(i) / n) * (1 - 1e-9),
          full = things.sips(o.k),
          d = { ...(film > 0 ? { wet: (film * f) / full } : B.own ? { wet: (-flesh * f) / full } : {}), ...(flesh > 0 ? { sere: ((-flesh * f) / things.lost(o.k)) * o.s.sere } : {}) };
        if (!(n * f > 1e-7)) return;
        if (sea) submit([['things.turn', o.k, d], ['things.lose', sea.k, n * f, sea.at]], o.k);
        else if (B.c !== undefined) submit([['things.turn', o.k, d], ['ground.pour', B.c, -n * f]], o.k);
        else submit([['things.turn', o.k, d]], o.k);
      });
    }
  };
  // 물에 잠긴 동안은 안 마른다
  const pass = (all, t, T) => {
    const L = all.filter((o) => o.at.gut === undefined && o.at.twig === undefined).map((o) => [o, mat(o).boils === undefined ? meets(o, t) : null]);
    take(L, T);
    for (const [{ k }, B] of L) {
      const o = B && !B.own ? null : things.of(k);
      if (o) dry(o, t, T);
    }
  };
  return {
    run: (T) => {
      const t = time.now();
      if (t % TEN === 0) pass(things.all().filter((o) => !bodies.of(o.k)?.alive), t, TEN);
      pass(bodies.all().filter((b) => b.alive).map((b) => things.of(b.k)), t, T);
    },
  };
};
