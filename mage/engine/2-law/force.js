// 힘. 무엇으로 무엇을 어느 쪽으로 얼마나 세게 했나뿐이고, 무엇을 하려는지는 모른다. 베기 · 두드리기 · 문지르기 · 파기 · 박기 · 때리기 · 던지기 · 잡아당기기는 연장의 모양과 재질, 받는 것의 재질과 받침에서 저절로 갈린다
// 이어서 미는 힘은 받침의 법칙(strain)이 하는 동안 내내 읽는다(from.pushes). 여기서는 휘두른 일이 어디로 갔는지를 센다
// 셋보다 많은 함수를 제출하는 까닭: 같은 힘이 물건에는 받은 일로, 땅에는 옮겨진 흙으로, 몸에는 부딪힘으로 남는다
import { gives, labor, impact, severs, firmness, thrown, shove, bite } from '../0-kernel/force.js';
import { longOf, spotOn, notchOf } from '../0-kernel/cleave.js';
import { rooted } from '../0-kernel/strain.js';
import { chance } from '../0-kernel/rand.js';
import { spin } from '../0-kernel/shape.js';
export const needs = {
  read: ['things.of', 'things.at', 'things.kg', 'things.form', 'things.boxes', 'things.held', 'things.still', 'things.formOf', 'things.in', 'things.near', 'things.room', 'things.seat', 'bodies.of', 'bodies.all', 'time.now', 'time.seed', 'joins.of', 'ground.y', 'ground.cellOf', 'ground.midOf', 'ground.soil', 'ground.dug', 'ground.dens', 'ground.C', 'from.find', 'from.earth', 'from.palm', 'from.touches', 'from.hard', 'from.clear', 'from.floors', 'from.pushes'],
  submit: ['things.turn', 'things.move', 'things.let', 'things.gain', 'things.shape', 'ground.dig', 'blows.put', 'bodies.need', 'bodies.feel', 'bodies.learn'],
};
// 3mm가 넘으면 날이 아니다(옛 stuff.js edge) · 이보다 덜 먹히면 튕긴다. 잠정
const BLADE = 0.004,
  NIL = 0.01,
  /* 한 번 휘두르는 데 드는 초. 48W로 80J쯤을 내는 사이. 잠정 */ SWING = 2,
  /* 버티고 선 사람의 발이 땅을 미는 정도. 옛 hands.js, 잠정 */ SOLE = 0.5,
  /* 쥔 손은 제가 당기는 힘의 이만큼까지 버틴다. 옛 엔진은 힘이 한 배 반이어야 뺏었다 */ GRASP = 1.5,
  /* 두 손으로 꺾을 때 손과 손 사이의 반(m) */ APART = 0.3,
  /* 한 번 뒤집힌 흙은 이만큼 쉽게 떠진다. 옛 doing.js LOOSE */ LOOSE = 4,
  /* 파낸 흙이 떨어지는 거리(m). 옛 엔진은 한 걸음 옆 칸 */ TOSS = 1;
export const make = (read, submit, truth, known) => {
  const { things, bodies, time, joins, ground, from } = read,
    earthy = truth.ground.mat,
    /* 떠낸 흙이 무엇이 되나 */ SOIL = Object.keys(known.kinds).find((k) => known.kinds[k].flows && known.kinds[k].mat === earthy && (known.kinds[k].use ?? []).includes(known.uses.soil)) ?? null;
  const skillOf = (who, what) => Math.min(1, bodies.of(who).skill[truth.skills[what]] ?? 0),
    /* 솜씨가 있으면 덜 헛친다. 옛 world.js toils */ deft = (who, what) => 1 / (1.5 - 0.6 * skillOf(who, what));
  const strong = (who) => {
    const b = bodies.of(who);
    return 12 * b.strong * (1 - 0.7 * Math.min(1, (b.wounds.arm ?? 0) / 100));
  };
  const actOf = (g, who) => {
    const [x, y, z] = g.dir ?? [0, -1, 0],
      n = Math.sqrt(x * x + y * y + z * z) || 1;
    return { dir: [x / n, y / n, z / n], size: Math.max(0, Math.min(1, g.size ?? 0.5)), S: strong(who) };
  };
  // 닿는 것의 모양. 날이 있으면 날로, 없으면 한 귀퉁이로 닿는다. null 은 맨손이다
  const contact = (who, w) => {
    const o = w ? things.held(who)[w.hand] : null;
    if (w && !o) return null;
    if (!o) return { ...truth.bare, hard: truth.mats[truth.bare.mat].hard, tip: 0 };
    const K = known.kinds[o.kind],
      f = things.form(o.k),
      m = truth.mats[K.mat],
      e = (o.marks?.chip && truth.kinds[o.kind]?.dull?.blade) || (o.shape ? null : K.edge),
      each = things.kg(o.k) / (f.flows ? 1 : o.n);
    if (e?.th) return { k: o.k, w: each, th: e.th, wd: e.wd, pan: e.pan ?? e.th * e.wd, tip: K.edge.tip ?? 0, hard: m.hard };
    const z = [0, 1, 2].map((i) => (f.hi[i] - f.lo[i]) / 2).sort((a, b) => a - b),
      th = z[0] * 0.6,
      wd = z[1] * 0.6;
    return { k: o.k, w: each, th, wd, pan: th * wd, tip: 0, hard: m.hard ?? 1e5 };
  };
  // 무엇에 닿나 { k, p } 물건이나 몸 | { earth } 땅
  const target = (g, who) => {
    if (!g.on) return null;
    const f = from.find(who, g.on, g.eyes);
    if (f) return { k: f.k, p: g.on.at || g.on.hand !== undefined ? f.p : from.palm(who, f.k) };
    const e = from.earth(who, g.on);
    return e && { earth: e };
  };
  // 이 물건의 맞는 데: 재질 · 두께 · 받치는 것
  const facing = (k, p, dir, c) => {
    const o = things.of(k),
      w = things.at(k, time.now()),
      f = things.form(k),
      l = spin([-w.q[0], -w.q[1], -w.q[2], w.q[3]], p.map((v, i) => v - w.p[i])),
      x = f.flows ? { i: 0, s: 0 } : spotOn(f.parts, l),
      b = things.boxes(k, time.now())[x.i],
      m = truth.mats[f.parts[x.i].mat ?? known.kinds[o.kind].mat],
      H = [b.u, b.v, b.w].map((v) => Math.abs(v[0] * dir[0] + v[1] * dir[1] + v[2] * dir[2])),
      thick = 2 * Math.min(...H.map((v, i) => b.h[i] / Math.max(0.05, v))),
      near = things.still(k) ? from.touches(k) : [],
      /* 밀리는 쪽에 무엇이 받치나 */ B = near.filter((t) => -(t.n[0] * dir[0] + t.n[1] * dir[1] + t.n[2] * dir[2]) > 0.5),
      held = joins.of(k).length > 0 || near.some((t) => !t.k && t.d > 0.08),
      on = { mat: m, wet: o.s.wet ?? 0, hot: o.s.heat ?? 20, thick, area: 9 };
    let by = null,
      free = 1;
    if (B.length) by = B.map((t) => ({ hard: from.hard(t.k), area: t.k ? Math.max(0.002, spread(t)) : 9 })).reduce((a, t) => (t.hard * t.area > a.hard * a.area ? t : a));
    else if (!held) {
      /* 뒤에 아무것도 없으면 맞은 것이 물러난다. 무거울수록 덜 */ const M = things.kg(k) / (f.flows ? 1 : o.n);
      free = M / (M + 2 * c.w);
    }
    return { o, f, l, x, m, on, by, free, held };
  };
  // 닿은 점들이 차지하는 넓이(m²)
  const spread = (t) => {
    const lo = [1e9, 1e9, 1e9],
      hi = [-1e9, -1e9, -1e9];
    for (const p of t.P)
      for (let i = 0; i < 3; i++) {
        lo[i] = Math.min(lo[i], p[i]);
        hi[i] = Math.max(hi[i], p[i]);
      }
    const d = hi.map((v, i) => v - lo[i]).sort((a, b) => b - a);
    return Math.max(0.03, d[0]) * Math.max(0.03, d[1]);
  };
  // 이 힘이 1초에 그것에 무엇을 얼마나 하나 { key, J 1초에 쌓이는 일, need 다 가르는 데 드는 일, v 먹힌 몫 }
  const does = (g, who, k, p) => {
    const act = actOf(g, who);
    let c = contact(who, g.with);
    if (!c || c.k === k) return null;
    /* 맨손으로 밀면 그것에 딸린 것이 함께 움직여 닿는다: 도는 돌짝이 속에 든 것을 간다 */ const run = truth.kinds[things.of(k).kind]?.mill,
      grist = run && !g.with ? things.in(k)[0] : null;
    if (grist) {
      c = { ...run, hard: truth.mats[known.kinds[things.of(k).kind].mat].hard, run: 1, tip: 0 };
      const m = truth.mats[known.kinds[grist.kind].mat],
        v = gives(m.takes ?? { deep: 0.01 }, c, act, { mat: m, wet: grist.s.wet, hot: grist.s.heat, thick: 0.01 }, { hard: c.hard, area: 0.5 });
      return { k: grist.k, key: 'rub', J: labor(c, act) * v * deft(who, 'cut'), v, c, act };
    }
    const F = facing(k, p, act.dir, c),
      take = F.m.takes ?? { deep: 0.01 },
      v = gives(take, c, act, F.on, F.by) * F.free,
      J = labor(c, act) * v * deft(who, 'cut');
    if (c.th < BLADE && !F.f.flows) {
      const e = longOf(F.f.parts[F.x.i]),
        w = things.at(k, time.now()),
        d = spin([-w.q[0], -w.q[1], -w.q[2], w.q[3]], act.dir),
        along = Math.abs(d[0] * e.x[0] + d[1] * e.x[1] + d[2] * e.x[2]);
      /* 결을 따라 내리치면 쪼개는 것이고, 가로지르면 베는 것이다. 받은 일은 가른 자리마다 따로 쌓인다 */ if (along > 0.7) return { k, key: 'split', J, v, c, act, F };
      const s = Math.max(-e.l * 0.97, Math.min(e.l * 0.97, F.x.s)),
        need = severs(c, act, F.on, e.deep, e.area),
        base = notchOf(e, firmness(F.m, F.on.wet, F.on.hot));
      /* 날이 두꺼우면 더 파내야 한다. 자리마다 쌓는 것은 어느 날로든 같은 잣대(V로 파낸 만큼)로 적는다 */ return { k, key: `cut:${F.x.i}:${Math.round(s * 20) / 20}`, J: (J * base) / need, need: base, v, c, act, F };
    }
    const down = act.dir[1] * act.dir[1];
    return { k, key: down > 0.5 ? 'press' : 'rub', J, v, c, act, F };
  };
  const others = (who, k) => bodies.all().filter((b) => b.k !== who && b.alive && b.hands?.on === k && b.hands.act.do === 'force' && !b.hands.act.let);
  // 땅을 파는 일 { v 1초에 떠내는 흙(m³), k 먹힌 몫 }
  const digs = (g, who, e) => {
    const c = contact(who, g.with),
      act = actOf(g, who),
      S = truth.ground.soils?.[ground.soil(e.p[0], e.p[2])],
      m = truth.mats[earthy];
    if (!c) return null;
    const v = gives(m.takes, c, act, { mat: m, wet: truth.ground.damp ?? 0.4 }) * (ground.dug(e.c) > 0 ? LOOSE : 1);
    return { v: (labor(c, act) * v) / truth.ground.digs / (1.4 - 0.5 * skillOf(who, 'dig')), k: v, S, c, act };
  };
  const tire = (who, act, sec) => ['bodies.need', who, { tired: (0.1 * act.size * sec) / 60 }];
  const firm = (who, v) => {
    /* 손에 느낀 버팀. 앞에 느낀 것과 두 배 넘게 다를 때만 */ const n = Math.round(Math.min(1, v) * 100) / 100,
      was = bodies.of(who).felt.find((f) => f.what === 'gives')?.n;
    return was === n ? [] : [['bodies.feel', who, { what: 'gives', n }]];
  };
  // 던진다. 손을 떠나는 빠르기는 팔이 낼 수 있는 일과 무게에서 나온다
  const toss = (g, who, k) => {
    const t = time.now(),
      o = things.of(k),
      act = actOf(g, who),
      w = things.at(k, t),
      kg = things.kg(k),
      v = thrown(kg, act),
      b = bodies.of(who),
      /* 손의 떨림. 잠정 */ shake = (what) => (chance(time.seed(), t, b.key, what) - 0.5) * 0.08,
      d = act.dir.map((x, i) => x + shake('손끝' + i)),
      me = things.at(who, t).p,
      /* 손과 몸 사이에 벽이 있으면 팔을 거둔 채다 */ p = from.clear([me[0], w.p[1], me[2]], w.p) ? w.p : [me[0], w.p[1], me[2]];
    if (known.kinds[o.kind].flows) {
      /* 흩어지는 것은 바로 앞에 떨어진다 */ const far = Math.min(3, (v * v) / 9.8),
        q = [p[0] + d[0] * far, p[1], p[2] + d[2] * far];
      return void submit([['things.let', k, who, { p: from.clear(p, q) ? q : p }, g.n]], who);
    }
    submit([['things.let', k, who, { way: [p], from: t, v: 0, end: t + 1, q: w.q, falls: 1, go: { v: d.map((x) => Math.round(x * v * 1e6) / 1e6), w: [0, 0, 0] } }, g.n], tire(who, act, 1)], who);
  };
  // 쥔 것을 당기거나 꺾는다
  const tug = (g, who, k, sec) => {
    const o = things.of(k),
      act = actOf(g, who),
      H = o.at.hand.filter((h) => h !== who);
    if (H.length) {
      /* 여럿이 쥐었다: 저마다 당기는 힘을 다 더해, 손아귀가 못 버티는 손이 풀린다 */ const pull = (h) => {
          const a = bodies.of(h).hands?.act,
            mine = a?.do === 'force' && a.on?.hand !== undefined && things.held(h)[a.on.hand]?.k === k;
          if (!mine) return [0, 0, 0];
          const x = actOf(a, h);
          return x.dir.map((v) => v * shove(x));
        },
        P = o.at.hand.map((h) => [h, pull(h)]);
      for (const h of H) {
        const b = bodies.of(h),
          F = P.filter(([i]) => i !== h).reduce((s, [, f]) => s.map((v, i) => v + f[i]), [0, 0, 0]),
          N = Math.sqrt(F[0] * F[0] + F[1] * F[1] + F[2] * F[2]),
          grasp = b.alive && !b.asleep ? GRASP * shove({ S: strong(h), size: 1 }) : 0.1 * GRASP * shove({ S: strong(h), size: 1 });
        if (N > grasp && who === P.filter(([i]) => i !== h).sort((x, y) => len(y[1]) - len(x[1]) || (bodies.of(x[0]).key < bodies.of(y[0]).key ? -1 : 1))[0][0]) submit([['things.let', k, h, { p: things.at(k, time.now()).p }], ['bodies.feel', h, { what: 'pull', dir: F.map((v) => Math.round((v / N) * 100) / 100), n: Math.round(N) }]], who);
        else if (N > 1) submit([['bodies.feel', h, { what: 'pull', dir: F.map((v) => Math.round((v / N) * 100) / 100), n: Math.round(N) }]], who);
      }
      return submit([tire(who, act, sec)], who);
    }
    /* 혼자 쥔 가늘고 긴 것은 꺾인다 */ const f = things.form(k),
      e = f.parts.length === 1 && o.n === 1 ? longOf(f.parts[0]) : null,
      hold = truth.kinds[o.kind]?.hold ?? truth.mats[known.kinds[o.kind].mat].hold;
    if (!e || !hold) return false;
    const r = e.deep / 2,
      M = shove(act) * Math.min(APART, e.l),
      Z = (e.area * r) / 4;
    if (M < hold * Z) return void submit(firm(who, 0), who);
    /* 꺾는 것은 가운데를 다 벤 것과 같다. 갈라지는 것은 갈라짐의 법칙이 한다 */ submit([['things.turn', k, { work: { 'cut:0:0': notchOf(e, firmness(truth.mats[known.kinds[o.kind].mat], o.s.wet ?? 0)) } }], tire(who, act, sec)], who);
  };
  const len = (v) => Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
  // 사람이나 짐승의 몸에. 다치는 정도는 준 세기와 닿은 것의 무게와 날에서만 나온다
  const strike = (g, who, k, p, sec) => {
    const act = actOf(g, who),
      c = contact(who, g.with);
    if (!c) return false;
    const t = time.now(),
      b = bodies.of(k),
      E = impact(c, act),
      /* 날과 끝은 살을 더 깊이 연다. 옛 hands.js heft3, 잠정 */ edge = 1 + 6 * Math.max(0, Math.min(1, (0.0032 - c.th) / 0.003)) * (c.k && c.wd > 0.05 ? 1 : 0) + 5 * c.tip,
      ops = [tire(who, act, sec)];
    for (let i = 0; i < Math.min(5, Math.max(1, Math.round(sec / SWING))); i++) ops.push(['blows.put', { on: k, p, dir: act.dir, J: E, P: 0, hard: c.hard, edge, by: who }]);
    const kg = things.kg(k),
      N = shove(act),
      far = (0.5 * N) / (kg * 9.8),
      o = things.of(k);
    /* 밀리면 발을 떼어 물러선다. 디딜 데가 없으면 그 자리다 */ if (N > 0.35 * SOLE * kg * 9.8 && o.at.p && !joins.of(k).length) {
      const w = things.at(k, t),
        q = [w.p[0] + act.dir[0] * far, w.p[1], w.p[2] + act.dir[2] * far],
        s = from.floors(q[0], q[2], k).find((x) => !x.slight && x.y <= w.p[1] + 0.2);
      if (s && s.y > w.p[1] - 0.5 && from.clear([w.p[0], w.p[1] + 0.9, w.p[2]], [q[0], w.p[1] + 0.9, q[2]]) && !things.near(q, 0.1, t).some((x) => x.k !== k && x.k !== who && bodies.of(x.k))) ops.push(['things.move', k, 1, o.at, things.seat(s.k, [q[0], s.y, q[2]], w.q, t)]);
      if (b.alive) ops.push(['bodies.feel', k, { what: 'push', dir: act.dir.map((v) => Math.round(v * 100) / 100), n: Math.round(N) }]);
    }
    submit(ops, who);
  };
  // 땅을 판다. 떠낸 흙은 힘이 향한 쪽에 놓인다: 거기 그릇이 있으면 그 속에, 아니면 땅에. 흙은 늘거나 사라지지 않는다
  const dig = (g, who, e, sec) => {
    const D = digs(g, who, e);
    if (!D) return false;
    if (D.k < NIL) return void submit([...firm(who, D.k), tire(who, D.act, sec)], who);
    const A = ground.C * ground.C,
      me = things.at(who, time.now()).p;
    let x = D.act.dir[0],
      z = D.act.dir[2],
      n = Math.sqrt(x * x + z * z);
    /* 곧게 내려찍으면 앞으로 튄다 */ if (n < 0.2) {
      x = e.p[0] - me[0];
      z = e.p[2] - me[2];
      n = Math.sqrt(x * x + z * z) || 1;
    }
    const to = [e.p[0] + (x / n) * TOSS, 0, e.p[2] + (z / n) * TOSS];
    to[1] = ground.y(to[0], to[2]) ?? e.p[1];
    const ops = [...firm(who, D.k), tire(who, D.act, sec), ['bodies.learn', who, truth.skills.dig, (1 - skillOf(who, 'dig')) * 0.00002 * sec]];
    let V = D.v * sec;
    /* 자갈밭과 무너진 비탈은 거기 있는 것이 나온다 */ const gift = D.S?.gives?.kind ?? SOIL,
      pot = gift && things.near(to, 0.3, time.now()).find((o) => known.kinds[o.kind].opens && things.form(o.k).holds && things.room(o.k) > 0.01 && o.at.p);
    if (D.S?.gives && !known.kinds[gift].flows) {
      const one = things.formOf(gift).kg,
        m = Math.floor((V * ground.dens) / one);
      if (m < 1) return void submit(ops, who);
      V = (m * one) / ground.dens;
      ops.push(['ground.dig', e.c, -V / A], ['things.gain', { kind: gift, n: m }, { p: to }]);
    } else if (pot && gift) {
      const vol = known.kinds[gift].vol,
        kg = Math.min(V * ground.dens, (things.room(pot.k) / 1000) * truth.mats[known.kinds[gift].mat].dens, things.room(pot.k) / 1000 / vol);
      if (kg <= 1e-6) return void submit(ops, who);
      ops.push(['ground.dig', e.c, -kg / ground.dens / A], ['things.gain', { kind: gift, n: kg }, { in: pot.k }]);
    } else {
      const c = ground.cellOf(to[0], to[2]);
      if (c < 0 || c === e.c || ground.y(...[ground.midOf(c)[0], ground.midOf(c)[1]]) === null) return void submit(ops, who);
      ops.push(['ground.dig', e.c, -V / A], ['ground.dig', c, V / A]);
    }
    submit(ops, who);
  };
  // 놓인 것에
  const work = (g, who, k, p, sec) => {
    const w = does(g, who, k, p);
    if (!w) return false;
    const ops = [tire(who, w.act, sec), ...firm(who, w.v)],
      o = things.of(w.k),
      E = impact(w.c, w.act),
      m = w.c.w + 1.2;
    if (w.v > NIL && (w.key.startsWith('cut') || (w.F?.m ?? truth.mats[known.kinds[o.kind].mat]).takes)) ops.push(['things.turn', w.k, { work: { [w.key]: w.J * sec } }], ['bodies.learn', who, truth.skills.cut, (1 - skillOf(who, 'cut')) * 0.00001 * sec]);
    const rest = 1 - Math.min(1, w.v);
    /* 재질이 삼키지 못한 만큼은 그것을 밀어낸다: 박히거나, 넘어지거나, 깨진다 */ if (w.F && rest > 0.2 && g.on.hand === undefined) {
      const drove = drive(w, k, p, sec);
      if (drove) ops.push(...drove);
      else if (g.with || w.act.size > 0.6) ops.push(['blows.put', { on: k, p, dir: w.act.dir, J: E * rest, P: Math.sqrt(2 * E * rest * m), hard: w.c.hard, by: who }]);
    }
    submit(ops, who);
  };
  // 땅에 선 것의 머리를 내리친다. 재질이 견디는 힘이 흙이 버티는 힘보다 세면 들어간다
  const drive = (w, k, p, sec) => {
    const { F, act, c } = w;
    if (act.dir[1] > -0.8 || joins.of(k).length || F.o.at.on !== undefined || F.f.parts.length > 1) return null;
    const t = from.touches(k),
      G = t.find((x) => !x.k);
    if (!G || t.some((x) => x.k && x.n[1] > 0.5)) return null;
    const b = G.b,
      foot = b.round ? 3.1416 * b.h[0] * b.h[0] : 4 * b.e[0] * b.e[2],
      around = (b.round ? 1.57 : 2) * 2 * (b.e[0] + b.e[2]),
      m = truth.mats[earthy],
      deep = Math.max(0, G.d),
      R = rooted({ deep, around, foot, grip: truth.ground.grip, hard: firmness(m, truth.ground.damp ?? 0.4) }),
      /* 선 것만 박힌다 */ tall = Math.abs(b.v[1]) > 0.8 && b.h[1] > 2 * Math.max(b.h[0], b.h[2]);
    if (!tall || R.down > bite(c) * firmness(F.m, F.on.wet) * 40) return null;
    /* 들어가며 옆이 닿는 만큼 더 뻑뻑해진다: a·x + b·x²/2 = 일 */ const J = labor(c, act) * sec * carriesInto(c, F),
      B = truth.ground.grip * 1.6 * around,
      x = (Math.sqrt(R.down * R.down + 2 * B * J) - R.down) / B;
    if (x < 1e-5) return [];
    const at = things.at(k, time.now());
    return [['things.move', k, F.o.n, F.o.at, { p: [at.p[0], at.p[1] - x, at.p[2]], q: at.q }]];
  };
  // 친 것의 일 가운데 맞은 것으로 넘어가는 몫. 가벼운 망치로 무거운 것을 치면 튄다
  const carriesInto = (c, F) => {
    const M = things.kg(F.o.k);
    return (4 * c.w * M) / ((c.w + M) * (c.w + M));
  };
  const reach = (g, who) => {
    const t = target(g, who);
    return t?.earth ? { ...t, on: t.earth.on } : t && { ...t, on: t.k };
  };
  const go = (g, who, got, end) => {
    const t = reach(g, who),
      now = time.now(),
      sec = now - (bodies.of(who).hands?.since ?? now - 1);
    if (!t) return false;
    if (sec <= 0) return g;
    void got;
    let r;
    if (t.earth) r = dig(g, who, t.earth, sec);
    else if (t.k === who) return false;
    else if (things.of(t.k).at.hand?.includes(who)) {
      if (g.let) {
        if (!end) return g;
        r = toss(g, who, t.k);
      } else if (g.on.hand !== undefined && !g.with) r = tug(g, who, t.k, sec);
      else r = work(g, who, t.k, t.p, sec);
    } else if (bodies.of(t.k)) r = strike(g, who, t.k, t.p, sec);
    else r = work(g, who, t.k, t.p, sec);
    return r === false ? false : g;
  };
  return {
    // 밀기 시작한 것을 받침의 법칙이 다시 세게 한다
    begin: (g, who) => {
      const t = reach(g, who);
      if (t?.k && !bodies.of(t.k) && !things.of(t.k).at.hand) submit([['blows.put', { on: t.k, p: t.p, dir: actOf(g, who).dir, J: 0, P: 0, hard: 0, push: 1 }]], who);
    },
    due: (g, who) => {
      const t = reach(g, who);
      if (!t) return 1;
      if (t.earth) return null;
      const o = things.of(t.k);
      if (g.let || bodies.of(t.k) || o.at.hand) return g.till ? null : 1;
      const w = does(g, who, t.k, t.p);
      if (!w?.need || w.v <= NIL) return null;
      /* 같은 자리를 함께 베는 이들까지 */ const J = others(who, t.k).reduce((s, b) => {
        const x = target(b.hands.act, b.k),
          y = x?.k === t.k ? does(b.hands.act, b.k, t.k, x.p) : null;
        return s + (y?.key === w.key ? y.J : 0);
      }, w.J);
      return Math.max(0, w.need - (o.s.work?.[w.key] ?? 0)) / J;
    },
    wants: (g, who, sec) => {
      const t = reach(g, who);
      if (!t) return [];
      const a = actOf(g, who),
        N = shove(a);
      void sec;
      return [{ on: t.on, kind: 'force', f: a.dir.map((v) => v * N) }];
    },
    done: (g, who, got) => go(g, who, got, 1),
    sofar: (g, who, got) => go(g, who, got, 0) || g,
  };
};
