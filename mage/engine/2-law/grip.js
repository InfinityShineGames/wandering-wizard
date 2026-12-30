// 쥐기. 손이 저 점의 저렇게 생긴 것에 닿으면 그것이 손에 있다. 없으면 빈손으로 닫힌다
// 혼자 못 드는 것은 손을 댄 이들의 드는 힘이 더해져 무게를 넘는 초에 들린다. 차례에 till 이 있으면 들릴 때까지 붙들고 기다린다
import { spin } from '../0-kernel/shape.js';
import { PINCH } from '../0-kernel/arm.js';
import { toils } from '../0-kernel/toil.js';
export const needs = { read: ['things.of', 'things.dry', 'things.at', 'things.held', 'things.load', 'things.span', 'things.unit', 'things.form', 'bodies.of', 'bodies.all', 'time.now', 'from.find', 'from.grasp', 'from.tied', 'from.palm', 'from.turns'], submit: ['things.grip', 'bodies.feel', 'bodies.need'] };
// 손 하나가 감싸는 부피(m³) · 두 손의 힘 가운데 한 손이 드는 몫 · 두 손이 필요한 크기(키의 몫. 팔 하나의 길이쯤). 잠정
const FIST = 0.009,
  ONE = 0.22,
  BIG = 0.324;
export const make = (read, submit, truth) => {
  const { things, bodies, time, from } = read;
  // 조각이 손끝보다 잘고 그 조각들로 덜어 내는 것인가. 잔 것 하나는 덜어 낼 것이 없으니 통째로 쥔다
  const loose = (k) => things.span(k) < PINCH && things.unit(k) < 1;
  const hands = (who, k, n) => {
    const f = things.form(k),
      o = things.of(k);
    return f.wide > BIG * bodies.of(who).tall || (things.load(k) / o.n) * n > ONE * from.grasp(who) ? 2 : 1;
  };
  // 이 사람이 딛거나 앉아 있는 것들
  const under = (who) => {
    const L = [];
    for (let i = things.of(who).at.on; i !== undefined; i = things.of(i).at.on) L.push(i);
    return L;
  };
  // 이 손들이 이것을 몇이나 더 쥘 수 있나
  const room = (who, k) => {
    /* 줄기에 붙은 낟알과 물속의 물고기는 집어서는 안 온다. 베거나 그물로 훑어야 떨어진다 */ if (from.turns.clings(k)) return 0;
    /* 저를 받치는 것을 당기면 저도 함께 눌린다. 제 몸을 제가 들 수는 없다 */ if (under(who).includes(k)) return 0;
    const H = things.held(who).filter((o) => o.k !== k),
      free = 2 - H.reduce((s, o) => s + hands(who, o.k, o.n), 0),
      f = things.form(k),
      /* 위에 얹힌 것과 담긴 것까지 함께 들린다 */ each = things.load(k) / things.of(k).n,
      most = from.grasp(who);
    /* 어디에 이어져 있는 것은 풀거나 뜯기 전에는 손에 들리지 않는다 */ if (from.tied(k)) return 0;
    if (free < 1) return 0;
    /* 벌써 쥔 같은 것까지 쳐서 두 손에 드는 만큼이다 */ const has = things.held(who).reduce((s, o) => (o.k !== k && o.kind === things.of(k).kind && !o.shape ? s + o.n : s), 0);
    if (loose(k)) return Math.max(0, Math.min(0.4, most) - has); /* 잔 것은 한 움큼 */
    const size = f.parts.reduce((s, _, i) => s + 8 * f.boxes[i].h[0] * f.boxes[i].h[1] * f.boxes[i].h[2], 0),
      /* 같은 것을 쥔 손에는 더 쥘 수 있다 */ n = has ? Math.floor((FIST * (free + 1)) / size) - has : Math.max(1, Math.floor((FIST * free) / size));
    /* 남이 들고 있는 것은 거드는 만큼 가벼워진다 */ const left = each - (things.of(k).at.hand ?? []).reduce((s, h) => s + from.grasp(h), 0);
    return hands(who, k, 1) > free || Math.max(0, left) > most ? 0 : Math.max(0, Math.min(n, Math.max(1, Math.floor((free > 1 ? most : ONE * most) / each))));
  };
  // 혼자서는 무겁지만 두 손이 비어 있고 매여 있지도 않은가. 함께 들 수 있는 것이다
  const heavy = (who, k) => {
    const o = things.of(k);
    return !loose(k) && !from.tied(k) && !o.at.hand && o.n === 1 && !under(who).includes(k) && things.load(k) > from.grasp(who) && !things.held(who).length;
  };
  const helpers = (who, k) => bodies.all().filter((b) => b.k !== who && b.alive && b.hands?.on === k && b.hands.act.do === 'join' && b.hands.act.how === 'grip' && heavy(b.k, k));
  // 쥔 데: 그것의 제 자리에서 잰 점. 댈 데를 적었으면 크든 작든 거기다. 적지 않았으면 손이 저절로 가는 데이고, 혼자 품에 안는 것은 쥔 데를 따지지 않는다
  const point = (who, k, g, many) => {
    /* 쥔 데가 적힌 것에 더하는 손도 적는다. 안 적으면 앞의 손이 쥔 데까지 잊힌다 */ if (!g.what.at && !things.of(k).at.g && (things.form(k).wide <= BIG || !many)) return undefined;
    const f = from.find(who, g.what, g.eyes),
      w = things.at(k, time.now()),
      p = g.what.at ? f?.p : from.palm(who, k);
    if (!p) return undefined;
    return spin([-w.q[0], -w.q[1], -w.q[2], w.q[3]], p.map((v, i) => v - w.p[i])).map((v) => Math.round(v * 1000) / 1000);
  };
  const points = (H, k, g, many) => {
    const G = H.map((h) => [h, point(h, k, g(h), many)]);
    return G.every(([, p]) => p) ? [Object.fromEntries(G)] : [];
  };
  // 함께 들려는 힘을 다 더해 무게를 넘으면 그 초에 모두의 손에 들린다
  const hoist = (g, who, got) => {
    const w = got.find((x) => x.f);
    if (!w || w.f[1] < things.load(w.on) * 9.8 - 1e-6) return false;
    submit([['things.grip', w.on, 1, [who], ...points([who], w.on, () => g, 1)]], who);
    return true;
  };
  return {
    begin: () => {},
    due: (g, who) => {
      const f = from.find(who, g.what, g.eyes);
      if (!f || !g.till || !heavy(who, f.k)) return 1;
      return helpers(who, f.k).reduce((s, b) => s + from.grasp(b.k), from.grasp(who)) >= things.load(f.k) ? 1 : null;
    },
    sofar: (g, who, got) => (hoist(g, who, got) ? { ...g, over: 1 } : g),
    wants: (g, who) => {
      const f = from.find(who, g.what, g.eyes);
      if (!f) return [];
      if (heavy(who, f.k)) return [{ on: f.k, kind: 'force', f: [0, from.grasp(who) * 9.8, 0] }];
      const o = things.of(f.k),
        n = Math.min(g.n ?? 1, room(who, f.k));
      if (n <= 0 || o.at.hand?.includes(who)) return [];
      return [{ on: f.k, kind: loose(f.k) ? 'flow' : 'whole', n: Math.min(n, o.n), d: f.d, rate: 0.4 }];
    },
    done: (g, who, got) => {
      if (hoist(g, who, got)) return;
      if (!got.some((w) => w.n > 0 || w.both)) {
        /* 손에 닿았는데 들리지 않는다 */ const f = from.find(who, g.what, g.eyes);
        if (f && !things.of(f.k).at.hand?.includes(who) && room(who, f.k) <= 0) submit([['bodies.feel', who, { what: from.tied(f.k) ? 'stuck' : 'heavy' }]], who);
        return false;
      }
      for (const w of got) {
        /* 든 만큼 힘이 든다: 무게 × 손까지 올린 높이 */ if (w.n > 0) {
          const o = things.of(w.on),
            up = o.at.hand ? 0 : Math.max(0, things.at(who, time.now()).p[1] + 0.55 * things.form(who).hi[1] - things.at(w.on, time.now()).p[1]);
          submit([['things.grip', w.on, w.n, [who], ...points([who], w.on, () => g)], ['bodies.need', who, toils(((things.load(w.on) * w.n) / o.n) * 9.8 * up, bodies.of(who), things.dry(who))]], who);
        }
        /* 남은 하나를 여럿이 함께 쥐었다. 그 가운데 하나가 모두의 손을 적는다 */ if (w.both && w.both[0] === who) submit([['things.grip', w.on, w.bothN, w.both, ...points(w.both, w.on, (h) => bodies.of(h).hands?.act ?? g, 1)]], who);
      }
    },
  };
};
