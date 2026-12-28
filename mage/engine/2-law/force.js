// 힘. 무엇으로 무엇을 어느 쪽으로 얼마나 세게 했나뿐이고, 무엇을 하려는지는 모른다. 베기 · 두드리기 · 문지르기 · 파기 · 박기 · 때리기 · 던지기 · 잡아당기기는 연장의 모양과 재질, 받는 것의 재질과 받침에서 저절로 갈린다
// 이어서 미는 힘은 받침의 법칙(strain)이 하는 동안 내내 읽는다(from.pushes). 여기서는 휘두른 일이 어디로 갔는지를 센다
// 셋보다 많은 함수를 제출하는 까닭: 같은 힘이 물건에는 받은 일로, 땅에는 옮겨진 흙으로, 몸에는 부딪힘으로 남는다
import { toils } from '../0-kernel/toil.js';
import { gives, labor, effort, impact, severs, firmness, thrown, shove, bite, wayOf, behind, BEAT } from '../0-kernel/force.js';
import { longOf, spotOn, notchOf } from '../0-kernel/cleave.js';
import { rooted } from '../0-kernel/strain.js';
import { chance } from '../0-kernel/rand.js';
import { spin } from '../0-kernel/shape.js';
import { strength } from '../1-world/2-from/pushes.js';
import * as wrest from './tug.js';
import { knocks } from '../0-kernel/tremble.js';
export const needs = {
  read: ['from.can', 'things.of', 'things.dry', 'things.at', 'things.kg', 'things.form', 'things.boxes', 'things.held', 'things.still', 'things.formOf', 'things.in', 'things.near', 'things.room', 'things.open', 'things.seat', 'bodies.of', 'bodies.all', 'time.now', 'time.seed', 'joins.of', 'ground.y', 'ground.cellOf', 'ground.midOf', 'ground.soil', 'ground.dug', 'ground.dens', 'ground.C', 'from.find', 'from.earth', 'from.palm', 'from.touches', 'from.hard', 'from.round', 'from.yields', 'from.clear', 'from.floors', 'from.pushes', 'from.lift', 'from.works', 'from.bed'],
  submit: ['things.turn', 'things.move', 'things.let', 'things.gain', 'things.shape', 'ground.dig', 'blows.put', 'bodies.need', 'bodies.feel', 'bodies.learn', 'bodies.swing', 'news.put'],
};
// 이보다 덜 먹히면 튕긴다. 잠정
const NIL = 0.01,
  /* 버티고 선 사람의 발이 땅을 미는 정도. 옛 hands.js, 잠정 */ SOLE = 0.5,
  /* 두 손으로 꺾을 때 손과 손 사이의 반(m) */ APART = 0.3,
  /* 한 번 뒤집힌 흙은 이만큼 쉽게 떠진다. 옛 doing.js LOOSE */ LOOSE = 4,
  /* 파낸 흙이 떨어지는 거리(m). 옛 엔진은 한 걸음 옆 칸 */ TOSS = 1;
export const make = (read, submit, truth, known) => {
  const { things, bodies, time, joins, ground, from } = read,
    /* 함께 쥔 것을 저마다 당기는 겨루기 */ rival = wrest.make(read, submit),
    earthy = truth.ground.mat,
    /* 떠낸 흙이 무엇이 되나 */ SOIL = Object.keys(known.kinds).find((k) => known.kinds[k].flows && known.kinds[k].mat === earthy) ?? null;
  const skillOf = (who, what) => Math.min(1, bodies.of(who).skill[truth.skills[what]] ?? 0),
    /* 솜씨가 있으면 덜 헛친다. as 솜씨의 이름. 옛 world.js toils */ deft = (who, as) => 1 / (1.5 - 0.6 * Math.min(1, (as && bodies.of(who).skill[as]) ?? 0));
  const actOf = (g, who) => {
    const [x, y, z] = g.dir ?? [0, -1, 0],
      n = Math.sqrt(x * x + y * y + z * z) || 1;
    return { dir: [x / n, y / n, z / n], size: Math.max(0, Math.min(1, g.size ?? 0.5)), S: strength(bodies.of(who)) };
  };
  const { contact } = from.works;
  // 무엇에 닿나 { k, p } 물건이나 몸 | { earth } 땅
  const target = (g, who) => {
    if (!g.on) return null;
    const f = from.find(who, g.on, g.eyes);
    if (f) {
      const p = g.on.at || g.on.hand !== undefined ? f.p : from.palm(who, f.k);
      /* 얼굴로 찾은 사람은 손이 닿는지 아직 안 물었다 */ return g.on.face !== undefined && !from.can(who, p, { k: f.k }) ? null : { k: f.k, p };
    }
    const e = from.earth(who, g.on);
    return e && { earth: e };
  };
  // 이 물건의 맞는 데: 재질 · 두께 · 받치는 것
  const facing = (who, k, p, dir, c) => {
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
      /* 이어지거나 박히거나, 그릇 · 손 · 가지 · 걸린 데가 붙들고 있으면 물러나지 않는다. 맨손은 둘이다: 들 만한 것은 한 손이 맞잡고 한 손이 비빈다 */ held = joins.of(k).length > 0 || near.some((t) => !t.k && t.d > 0.08) || !o.at.p || o.at.twig !== undefined || (c.k === undefined && things.kg(k) <= from.lift(who)),
      on = { mat: m, wet: o.s.wet ?? 0, hot: o.s.heat ?? 20, thick, area: 9 };
    let by = null,
      free = 1;
    if (B.length) by = B.map((t) => ({ hard: from.hard(t.k, 0, p), area: t.k ? Math.max(0.002, spread(t)) : 9 })).reduce((a, t) => (t.hard * t.area > a.hard * a.area ? t : a));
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
  // 이 힘이 1초에 그것에 무엇을 얼마나 하나 { k, key 어떤 일인가, J 1초에 쌓이는 일, left 다 되기까지 남은 일, v 먹힌 몫, ks 함께 달라질 것들, as 솜씨 }. key 가 없으면 남는 것이 없는 힘이다
  const does = (g, who, k0, p) => {
    const act = actOf(g, who),
      M = from.works.meets(who, act, g.with, k0, p);
    if (!M) return null;
    const { c, k, grain } = M,
      F = M.run ? null : facing(who, k, p, act.dir, c),
      /* 이 일로 딴것이 될 수 있으면 그것이 바라는 꼴로 먹힌다. 여러 개가 포개진 것과 섞인 것도 통째로 받는다 */ T = from.works.turned(c, act, k, grain, F?.by, F?.on);
    if (T) return { k, key: T.way, J: labor(c, act) * T.v * (F?.free ?? 1) * deft(who, T.as), left: T.J, v: T.v * (F?.free ?? 1), c, act, F, ks: T.ks, as: T.as };
    /* 알갱이는 부서지고 젖은 가루는 이겨진다 */ const G = from.works.mashes(c, act, k, F?.by, F?.on);
    if (G) {
      const J = labor(c, act) * (F?.free ?? 1),
        a = J * G.vc * deft(who, truth.skills.crush),
        b = J * G.vk * deft(who, truth.skills.knead),
        v = Math.max(G.vc, G.vk) * (F?.free ?? 1);
      return a + b > 0 ? { k, key: a > b ? 'crush' : 'knead', J: a > b ? a : b, more: a > b ? { knead: b } : { crush: a }, left: a > b ? G.crush : G.knead, v, c, act, F, ks: G.sea ? [k, G.sea.k] : [k], hand: a > b ? 'crush' : 'knead' } : { k, J: 0, v: 0, c, act, F };
    }
    const v = gives(F.m.takes ?? { deep: 0.01 }, c, act, F.on, F.by) * F.free;
    /* 달린 것과 흐르는 것은 자리를 나눠 벨 수 없다 */ if (wayOf(c, act.dir, grain) !== 'cut' || F.f.flows || F.o.at.twig !== undefined) return { k, J: 0, v, c, act, F };
    const e = longOf(F.f.parts[F.x.i]),
      s = Math.max(-e.l * 0.97, Math.min(e.l * 0.97, F.x.s)),
      need = severs(c, act, F.on, e.deep, e.area),
      base = notchOf(e, firmness(F.m, F.on.wet, F.on.hot)),
      key = `cut:${F.x.i}:${Math.round(s * 20) / 20}`;
    /* 결을 가로지르는 날은 한 자리를 벤다. 받은 일은 가른 자리마다 따로 쌓인다. 날이 두꺼우면 더 파내야 한다. 자리마다 쌓는 것은 어느 날로든 같은 잣대(V로 파낸 만큼)로 적는다 */ return { k, key, J: (labor(c, act) * v * deft(who, truth.skills.cut) * base) / need, left: Math.max(0, base - (F.o.s.work?.[key] ?? 0)), v, c, act, F };
  };
  // 이 힘으로 함께 달라질 것들. 섞인 것과 돌짝 위의 것은 저마다 다른 데에 손을 대도 한 가지 일이다
  const kin = (g, who, k, p) => {
    const act = actOf(g, who),
      M = from.works.meets(who, act, g.with, k, p),
      T = M && from.works.turned(M.c, act, M.k, M.grain);
    return T ? T.ks.filter((i) => i !== k) : M && M.k !== k ? [M.k] : [];
  };
  const others = (who, ks) => bodies.all().filter((b) => b.k !== who && b.alive && ks.has(b.hands?.on) && b.hands.act.do === 'force' && !b.hands.act.let);
  // 땅을 파는 일 { v 1초에 떠내는 흙(m³), k 먹힌 몫 }
  const digs = (g, who, e) => {
    const c = contact(who, g.with),
      act = actOf(g, who),
      S = truth.ground.soils?.[ground.soil(e.p[0], e.p[2])],
      m = truth.mats[earthy];
    if (!c) return null;
    const v = gives(m.takes, c, act, { mat: { ...m, hard: from.bed(e.p).hard, limp: undefined } }) * (ground.dug(e.c) > 0 ? LOOSE : 1);
    return { v: (labor(c, act) * v) / truth.ground.digs / (1.4 - 0.5 * skillOf(who, 'dig')), k: v, S, c, act };
  };
  // 팔이 낸 일만큼 지치고 배고프다. 튕기든 먹히든 같다
  const tire = (who, act, sec) => ['bodies.need', who, toils(effort(act) * sec, bodies.of(who), things.dry(who))];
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
    if (things.form(k).flows) {
      /* 흩어지는 것은 바로 앞에 떨어진다 */ const far = Math.min(3, (v * v) / 9.8),
        q = [p[0] + d[0] * far, p[1], p[2] + d[2] * far];
      return void submit([['things.let', k, who, { p: from.clear(p, q) ? q : p }, g.n]], who);
    }
    submit([['things.let', k, who, { way: [p], from: t, v: 0, end: t + 1, q: w.q, falls: 1, go: { v: d.map((x) => Math.round(x * v * 1e6) / 1e6), w: [0, 0, 0] } }, g.n], tire(who, act, 1)], who);
  };
  // 남과 함께 쥔 것을 맨손으로 당기나
  const shared = (g, who) => {
    if (g.with || g.let || g.on?.hand === undefined) return false;
    const f = from.find(who, g.on);
    return !!f && things.of(f.k).at.hand?.length > 1;
  };
  // 혼자 쥔 가늘고 긴 것을 꺾는다
  const snap = (g, who, k, sec) => {
    const o = things.of(k),
      act = actOf(g, who),
      f = things.form(k),
      e = f.parts.length === 1 && o.n === 1 ? longOf(f.parts[0]) : null,
      hold = truth.mats[known.kinds[o.kind].mat].hold;
    if (!e || !hold) return false;
    const r = e.deep / 2,
      M = shove(act) * Math.min(APART, e.l),
      Z = (e.area * r) / 4;
    if (M < hold * Z) return void submit(firm(who, 0), who);
    /* 꺾는 것은 가운데를 다 벤 것과 같다. 갈라지는 것은 갈라짐의 법칙이 한다 */ submit([['things.turn', k, { work: { 'cut:0:0': notchOf(e, firmness(truth.mats[known.kinds[o.kind].mat], o.s.wet ?? 0)) } }], tire(who, act, sec)], who);
  };
  // 한 번 휘둘러 닿는다. 받는 것이 몸이든 물건이든 같다: 쥔 것과 팔의 무게가 그 빠르기로 부딪힌다. 다치는지 깨지는지 넘어지는지는 받는 쪽의 법칙이 정한다
  // 재질이 삼켜 저를 바꾸는 데 쓴 몫(베이고 눌린 만큼)은 빼고 남은 것이 부딪힌다. 땅에 박히는 것은 박히는 데 쓴다
  const swing = (g, who, t) => {
    const k = t.k,
      act = actOf(g, who),
      c = contact(who, g.with),
      flesh = bodies.of(k),
      blunt = c && Math.max(0.005, Math.sqrt(c.th * c.wd) / 2);
    if (!c || c.k === k) return void submit([['bodies.swing', who, time.now()]], who);
    const ops = beats(who, k, t.p, c, act, from.hard(k), blunt);
    let rest = 1;
    if (!flesh) {
      const w = does(g, who, k, t.p);
      /* 가지에 달린 것은 줄기가 휘어 받는다 */ if (!w?.F || w.F.o.at.twig !== undefined || drive(w, k, t.p, 1)) return;
      rest = 1 - Math.min(1, w.v);
    }
    const J = impact(c, act) * rest,
      /* 날과 끝은 살을 더 깊이 연다. 옛 hands.js heft3, 잠정 */ edge = 1 + 6 * Math.max(0, Math.min(1, (0.0032 - c.th) / 0.003)) * (c.k && c.wd > 0.05 ? 1 : 0) + 5 * c.tip;
    /* 맞은 것이 물러나는 만큼은 둘 다 덜 상한다. 휘두른 것도 저가 준 만큼 받는다 */ const M = from.yields(k, act.dir),
      E = M === Infinity ? J : (J * M) / (M + behind(c)),
      P = Math.sqrt(2 * J * behind(c));
    ops.push(['blows.put', { on: k, p: t.p, dir: act.dir, J, P, E, round: blunt, hard: c.hard, ...(flesh ? { edge } : {}), by: who }]);
    if (c.k) ops.push(['blows.put', { on: c.k, p: t.p, dir: act.dir.map((v) => -v), J: E, P: 0, E, round: from.round(k), hard: from.hard(k), back: 1 }]);
    if (flesh) ops.push(...reel(who, k, act));
    submit(ops, who);
  };
  // 한 번 휘두를 때마다 닿은 데가 떤다. 되풀이하는 동안은 이어서 나는 소리다. 처음 한 번만 그 초에 난 일로 알린다. on 맞은 것(0은 땅)
  const beats = (who, on, p, c, act, hard, round) => {
    const J = impact(c, act),
      f = c.k ? things.form(c.k) : null,
      knock = { on, p, J, ...knocks({ J, m: behind(c), dens: f ? (1000 * f.kg) / Math.max(1e-6, f.bulk) : 1000, hard: Math.min(c.hard, hard), round }), every: BEAT };
    return [['bodies.swing', who, time.now(), knock], ...(struck(who) ? [] : [['news.put', { t: time.now(), kind: 'noise', by: who, p, on, J, loud: knock.loud, hz: knock.hz, noise: 1 }]])];
  };
  // 맞은 몸은 밀려 발을 떼고 물러선다. 디딜 데가 없으면 그 자리다. 곁의 눈에도 보인다
  const reel = (who, k, act) => {
    const t = time.now(),
      ops = [['news.put', { t, kind: 'deed', hit: Math.round(10 * act.size) / 10, by: who, p: things.at(who, t).p, b: { hand: [k], who: [k] }, loud: 0, far: 15 }]],
      kg = things.kg(k),
      N = shove(act),
      far = (0.5 * N) / (kg * 9.8),
      o = things.of(k);
    if (N > 0.35 * SOLE * kg * 9.8 && o.at.p && !joins.of(k).length) {
      const w = things.at(k, t),
        q = [w.p[0] + act.dir[0] * far, w.p[1], w.p[2] + act.dir[2] * far],
        s = from.floors(q[0], q[2], k).find((x) => !x.slight && x.y <= w.p[1] + 0.2);
      if (s && s.y > w.p[1] - 0.5 && from.clear([w.p[0], w.p[1] + 0.9, w.p[2]], [q[0], w.p[1] + 0.9, q[2]]) && !things.near(q, 0.1, t).some((x) => x.k !== k && x.k !== who && bodies.of(x.k))) ops.push(['things.move', k, 1, o.at, things.seat(s.k, [q[0], s.y, q[2]], w.q, t)]);
      if (bodies.of(k).alive) ops.push(['bodies.feel', k, { what: 'push', dir: act.dir.map((v) => Math.round(v * 100) / 100), n: Math.round(N) }]);
    }
    return ops;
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
      pot = gift && things.near(to, 0.3, time.now()).find((o) => things.open(o.k) && things.room(o.k) > 0.01 && o.at.p);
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
      took = !!w.key && w.v > NIL;
    /* 딴것이 될 때의 솜씨는 다 된 초에 손에 밴다(turn) */ if (took) ops.push(['things.turn', w.k, { work: { [w.key]: w.J * sec, ...Object.fromEntries(Object.entries(w.more ?? {}).filter(([, v]) => v > 0).map(([n, v]) => [n, v * sec])) } }], ...(w.as ? [] : ((h) => (truth.skills[h] ? [['bodies.learn', who, truth.skills[h], (1 - skillOf(who, h)) * 0.00001 * sec]] : []))(w.hand ?? 'cut')));
    /* 머리를 내리친 말뚝은 박힌다. 그 밖에 재질이 삼키지 못한 만큼은 휘두를 때마다 부딪힌다(swing) */ if (w.F && g.on.hand === undefined) ops.push(...(drive(w, k, p, sec) ?? []));
    submit(ops, who);
    /* 먹히는 동안만 하려던 것인데 먹히지 않는다 */ return took || g.till?.give !== 0;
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
      R = rooted({ deep, around, foot, grip: truth.ground.grip, hard: from.bed(things.at(k, time.now()).p).hard }),
      /* 선 것만 박힌다 */ tall = Math.abs(b.v[1]) > 0.8 && b.h[1] > 2 * Math.max(b.h[0], b.h[2]);
    /* 친 데가 먼저 뭉개지거나 날이 먹혀 들어가면 그 힘까지만 밑으로 간다 */ if (!tall || R.down > Math.max(bite(c), c.pan) * Math.min(firmness(F.m, F.on.wet, F.on.hot), c.hard)) return null;
    /* 들어가며 옆이 닿는 만큼 더 뻑뻑해진다: a·x + b·x²/2 = 일 */ const J = labor(c, act) * sec * (1 - Math.min(1, w.v)) * carriesInto(c, F),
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
  // 이 몸짓에서 한 번은 휘둘러 닿았나
  const struck = (who) => bodies.of(who).swung >= (bodies.of(who).hands?.from ?? Infinity);
  const reach = (g, who) => {
    const t = target(g, who);
    return t?.earth ? { ...t, on: t.earth.on } : t && { ...t, on: t.k };
  };
  const go = (g, who, got, end) => {
    const t = reach(g, who),
      now = time.now(),
      sec = now - (bodies.of(who).hands?.since ?? now - 1);
    /* 맞고 물러나 이제 손이 안 닿는 것은 헛친 것이 아니다 */ if (!t) return struck(who) ? g : false;
    if (sec <= 0) return g;
    void got;
    let r;
    if (t.earth) r = dig(g, who, t.earth, sec);
    else if (t.k === who) return false;
    else if (things.of(t.k).at.hand?.includes(who)) {
      if (g.let) {
        if (!end) return g;
        r = toss(g, who, t.k);
      } else if (g.on.hand !== undefined && !g.with) r = snap(g, who, t.k, sec);
      else r = work(g, who, t.k, t.p, sec);
    } else if (bodies.of(t.k)) r = void submit([tire(who, actOf(g, who), sec)], who);
    else r = work(g, who, t.k, t.p, sec);
    return r === false ? false : g;
  };
  return {
    // 밀기 시작한 것을 받침의 법칙이 다시 세게 한다
    begin: (g, who) => {
      if (shared(g, who)) return rival.begin(g, who);
      const t = reach(g, who);
      if (t?.k && !bodies.of(t.k) && !things.of(t.k).at.hand) submit([['blows.put', { on: t.k, p: t.p, dir: actOf(g, who).dir, J: 0, P: 0, hard: 0, push: 1 }]], who);
    },
    // 휘두를 때가 되었으면 휘두르고, 다음에 휘두를 초를 돌려준다. 몸짓을 몇으로 나눠 냈든 팔이 되돌아오는 때만 센다
    beat: (g, who) => {
      if (g.let || shared(g, who)) return null;
      const next = bodies.of(who).swung + BEAT;
      if (time.now() < next) return next;
      const t = reach(g, who);
      if (t?.earth) {
        const act = actOf(g, who),
          c = contact(who, g.with);
        if (!c) return null;
        submit(beats(who, 0, t.earth.p, c, act, from.bed(t.earth.p).hard, Math.max(0.005, Math.sqrt(c.th * c.wd) / 2)), who);
        return time.now() + BEAT;
      }
      if (!t?.k || t.k === who || things.of(t.k).at.hand?.includes(who)) return null;
      swing(g, who, t);
      return time.now() + BEAT;
    },
    due: (g, who) => {
      if (shared(g, who)) return rival.due(g, who);
      const t = reach(g, who);
      if (!t) return 1;
      if (t.earth) return null;
      const o = things.of(t.k);
      if (g.let || bodies.of(t.k) || o.at.hand) return g.till || (g.for && !g.let) ? null : /* 팔이 아직 되돌아오는 중이면 그때까지 기다렸다 한 번 휘두른다 */ g.let || o.at.hand?.includes(who) || struck(who) ? 1 : 1 + Math.max(0, bodies.of(who).swung + BEAT - time.now());
      const w = does(g, who, t.k, t.p);
      /* 먹히는 동안만 하려던 것이면, 안 먹히는 줄은 한 번 해 보면 안다 */ if (!w?.key || w.v <= NIL) return g.till?.give === 0 ? 1 : null;
      /* 같은 일을 함께 하는 이들까지 */ const J = others(who, new Set([t.k, w.k, ...(w.ks ?? [])])).reduce((s, b) => {
        const x = target(b.hands.act, b.k),
          y = x?.k ? does(b.hands.act, b.k, x.k, x.p) : null;
        return s + (y?.key === w.key && (y.k === w.k || w.ks?.includes(y.k)) ? y.J : 0);
      }, w.J);
      return w.left / J;
    },
    wants: (g, who, sec) => {
      if (shared(g, who)) return rival.wants(g, who);
      const t = reach(g, who);
      if (!t) return [];
      const a = actOf(g, who),
        N = shove(a);
      void sec;
      return [{ on: t.on, kind: 'force', f: a.dir.map((v) => v * N) }, ...(t.k && !bodies.of(t.k) ? kin(g, who, t.k, t.p).map((on) => ({ on, kind: 'force', f: [0, 0, 0] })) : [])];
    },
    done: (g, who, got) => (shared(g, who) ? rival.done(g, who, got) : go(g, who, got, 1)),
    sofar: (g, who, got) => (shared(g, who) ? g : go(g, who, got, 0) || g),
  };
};
