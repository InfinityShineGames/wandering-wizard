// 힘과 변하는 법이 만나는 데. 쥔 것이 어떤 꼴로 닿고, 그 힘이 닿은 것을 딴것으로 바꾸는 데 얼마나 먹히나
// 힘은 무엇이 되는지 모르고 갈래와 먹힌 몫만 안다. 변하는 법(turns)은 무엇으로 쳤는지 모르고 바라는 꼴과 남은 일만 안다
import { effort, gives, tipOf, wayOf, press, GIVE } from '../../0-kernel/force.js';
import { longOf, spotOn } from '../../0-kernel/cleave.js';
import { brittle, coarse, KNEAD, pasty, STIR } from '../../0-kernel/mash.js';
import { bounds, boxOf, spin, volumeOf } from '../../0-kernel/shape.js';
import { rubs, twine } from '../../0-kernel/yarn.js';
// 낱알을 부수려면 날이 아니라 그보다 굵은 것으로 눌러야 한다(알갱이의 몇 배) · 한 번에 이만큼은 눌려야 금이 간다(알갱이의 몫). 옛 자료의 낟알(3mm에 8mm, 0.5mm)에서
const WIDE = 2.5,
  CRACK = 1 / 6,
  /* 무른 것은 넓은 것으로 눌러 밀어야 섞이고 이겨진다. 옛 자료의 반죽. 잠정 */ PUSH = { deep: 0.03, th: [0.015], pan: 0.01, lean: [0.2, 0.9] },
  /* 두 겉 사이에 낀 알갱이의 켜 */ LAYER = 3,
  /* 다발을 굴려 비트는 것: 무르고 손바닥만 한 겉이 옆으로 간다. 단단한 것은 올을 굴리지 못하고 긁는다. 옛 자료의 끈 꼬기 */ ROLL = { wd: [0.04, 0.3], lean: [0, 0.5], firm: [0, 1e6] };
export const make = ({ things, time, turns, bath, soak, hard, truth, known }) => {
  const mat = (k) => truth.mats[known.kinds[things.of(k).kind].mat];
  // 닿는 것의 모양 { k 연장, w th wd pan tip hard }. w 가 없으면 맨손이다
  const contact = (who, w) => {
    const o = w ? things.held(who)[w.hand] : null;
    if (w && !o) return null;
    if (!o) return { ...truth.bare, hard: hard(who), tip: 0 };
    const K = known.kinds[o.kind],
      f = things.form(o.k),
      e = (o.marks?.chip && truth.kinds[o.kind]?.dull?.blade) || (o.shape ? null : K.edge);
    return { k: o.k, ...tipOf(e && { ...e, tip: K.edge.tip }, f, things.kg(o.k) / (f.flows ? 1 : o.n), hard(o.k)) };
  };
  // k 가 세계의 점 p 에서 dir 쪽으로 부딪힐 때 살에 닿는 넓이(m²). 떨어졌든 던졌든 휘둘렀든 같다. 날은 날 선 쪽으로 닿았을 때만 날이다
  const foot = (k, p, dir) => {
    const o = things.of(k),
      f = things.form(k),
      w = things.at(k, time.now()),
      u = [-w.q[0], -w.q[1], -w.q[2], w.q[3]],
      d = spin(u, dir),
      { i } = spotOn(f.parts, spin(u, p.map((v, n) => v - w.p[n]))),
      b = f.boxes[i],
      X = [b.u, b.v, b.w].map((v, n) => ({ h: b.h[n], c: Math.abs(v[0] * d[0] + v[1] * d[1] + v[2] * d[2]) })),
      e = !o.shape && !o.marks?.chip && known.kinds[o.kind].edge;
    if (e?.th) {
      /* 날은 가장 단단한 조각의, 자루에서 먼 쪽에 섰다. 넓적한 면으로 맞으면 날이 아니다 */ const Y = f.parts.map((x) => truth.mats[x.mat ?? known.kinds[o.kind].mat].hard),
        thin = X.reduce((a, x) => (x.h < a.h ? x : a)),
        rest = f.boxes.filter((_, n) => Y[n] < Y[i]),
        away = rest.length ? [0, 1, 2].reduce((s, n) => s + d[n] * (b.c[n] - rest.reduce((a, x) => a + x.c[n], 0) / rest.length), 0) : 0;
      if (Y[i] === Math.max(...Y) && thin.c < 0.5 && away > -0.01) return press(tipOf(e, f, 1, 1));
    }
    /* 살은 눌려서 비스듬히 닿은 것도 이만한 깊이(GIVE)까지 감싼다 */ const L = X.map((x) => Math.min(2 * x.h, GIVE / Math.max(1e-6, x.c))),
      n = X.reduce((a, x, j) => (x.c > X[a].c ? j : a), 0);
    return L.reduce((a, l, j) => (j === n ? a : a * l), f.parts[i].rod ? 0.785 : 1);
  };
  // 이 힘이 이것을 딴것으로 바꾸나 { way 갈래, v 먹히는 몫, J 남은 일, all, as, ks }. grain 결과 나란한 만큼, by 받치는 것. 아무것도 안 되면 null
  const turned = (c, act, k, grain, by, on = {}) => {
    const way = wayOf(c, act.dir, grain),
      l = turns.left(k, way);
    if (!l) return null;
    const o = things.of(k),
      m = l.mat ? truth.mats[l.mat] : mat(k);
    return { ...l, way, v: gives(l.takes ?? m.takes, c, act, { ...on, mat: m, wet: o.s.wet ?? 0, hot: o.s.heat ?? 20 }, by) };
  };
  // 알갱이나 이겨지는 덩이에 남은 일 { crush 부술 일(J), knead 섞고 이길 일(J), size 알갱이(m), hard 이길 때 버티는 단단함, dry 부서지는 만큼, sea 곁의 물 }. 그런 것이 아니면 null
  const loose = (k) => {
    const o = things.of(k),
      K = known.kinds[o.kind],
      m = mat(k);
    if (!K.flows || m.boils !== undefined || o.at.twig !== undefined) return null;
    const M = things.mix(o),
      f = things.form(k),
      kg = o.n * f.kg,
      w = things.damp(k),
      dry = brittle(w / (1 - M.sap + w)),
      size = things.grain(k),
      sea = things.of(bath(k)?.sea ?? -1),
      /* 더 먹을 수 있는 물 */ room = sea ? Math.min(sea.n, o.shape ? Infinity : soak.takes(k, Infinity).film) : 0,
      paste = M.glue > 0 ? pasty(things.soaked(k, sea?.n ?? 0)) : 0;
    return {
      size,
      dry,
      sea: room > 1e-4 ? sea : null,
      room,
      paste,
      hard: hard(k),
      crush: f.flows && m.bond && size && dry > 0 ? coarse(size, 0, m.bond) * kg : 0,
      knead: M.glue > 0 ? (room > 1e-4 ? STIR * room : 0) + (paste > 0 ? (1 - (o.s.knit ?? 0)) * KNEAD * kg : 0) : 0,
    };
  };
  // 이 힘이 그것을 얼마나 부수고 이기나 { crush, knead 먹히는 몫, left 남은 일 }. 날은 알갱이 사이로 빠진다
  const mashes = (c, act, k, by, on = {}) => {
    const l = !c.run && /cut|split/.test(wayOf(c, act.dir)) ? null : loose(k);
    if (!l) return null;
    const o = things.of(k),
      m = mat(k);
    return {
      ...l,
      vc: l.crush > 1e-3 ? l.dry * gives({ deep: CRACK * l.size, th: [WIDE * l.size] }, c, act, { ...on, mat: m, wet: o.s.wet ?? 0, hot: o.s.heat ?? 20 }, by) : 0,
      vk: l.knead > 1e-3 && !c.run ? gives(PUSH, c, act, { ...on, mat: { hard: l.hard }, wet: 0 }, by) : 0,
    };
  };
  // 올의 다발 하나를 다 꼬는 데 { r, long, J, V 올의 살, key 쌓이는 이름 }. how { F 비비는 힘 } 나 { r 벌써 꼬던 굵기 }. 꼰 것과 짠 것은 벌써 물려 있어 놓으면 도로 돌아간다
  const braid = (k, how) => {
    const o = things.of(k),
      f = things.form(k),
      m = mat(k);
    if (!m.yarn || m.ply || f.flows || o.at.twig !== undefined || f.parts.some((p) => p.cord)) return null;
    const V = f.kg / (m.pile?.solid ?? m.dens),
      t = twine({ V, L: 2 * Math.max(...f.boxes.flatMap((b) => b.h)), d: things.grain(k), shear: m.yarn.shear }, how);
    return t && { ...t, V, key: `twist:${Math.round(t.r * 1e4)}` };
  };
  // 이 힘이 다발을 꼬나 { key, left 하나를 다 꼬기까지 남은 일, v 먹히는 몫 }. 꼬던 것은 그 굵기로 이어 간다
  const twists = (c, act, k, by, on = {}) => {
    if (c.run || wayOf(c, act.dir) !== 'rub') return null;
    const o = things.of(k),
      was = Object.keys(o.s.work ?? {}).find((n) => n.startsWith('twist:')),
      t = braid(k, was ? { r: +was.slice(6) / 1e4 } : { F: rubs(effort(act)) });
    return t && { key: was ?? t.key, left: Math.max(0, t.J - (o.s.work?.[was] ?? 0)), v: gives(ROLL, c, act, { ...on, mat: { hard: c.hard } }) };
  };
  // 이 힘 가운데 그것을 바꾸는 데 먹히는 몫 0 ~ 1. 나머지가 그것을 민다
  const spends = (c, act, k, grain) => {
    const q = turned(c, act, k, grain) ?? mashes(c, act, k) ?? twists(c, act, k),
      m = mat(k);
    /* 결 사이를 벌리는 날은 쐐기라 힘이 옆으로 간다 */ return q ? (q.v ?? Math.max(q.vc, q.vk)) : m.across?.splits && wayOf(c, act.dir, grain) === 'split' ? gives(m.takes, c, act, { mat: m }) : 0;
  };
  // 제 축으로 도는 짝이 있는 것을 옆으로 밀면 짝이 돌며 그 밑에 낀 것을 간다 { c 닿는 것, k 갈릴 것 }. 무게와 넓이는 그 짝의 모양에서 센다. 갈 것이 여럿이면 많은 것부터
  const mill = (k, act) => {
    const K = known.kinds[things.of(k).kind],
      P = K.parts?.find((p) => p.spin),
      [x, y, z] = act.dir;
    if (!P || y * y > 0.5 * (x * x + y * y + z * z)) return null;
    const name = (o) => JSON.stringify([o.at.p, o.kind, o.s]),
      L = things
        .kept(k)
        .filter((o) => (o.at.on === k || o.at.in === k) && loose(o.k)?.crush > 1e-3)
        .sort((a, b) => things.kg(b.k) - things.kg(a.k) || (name(a) < name(b) ? -1 : 1));
    if (!L.length) return null;
    const m = truth.mats[P.mat ?? K.mat],
      { hi, lo } = bounds([boxOf(P)]);
    return { c: { w: volumeOf(P) * (P.fill ?? 1) * m.dens, th: LAYER * things.grain(L[0].k), wd: Math.min(hi[0] - lo[0], hi[2] - lo[2]) / 2, hard: m.hard, run: 1, tip: 0 }, k: L[0].k };
  };
  // 쥔 것(w)이 무엇에 닿나 { c 닿는 것, k 정말 닿는 것, run 돌짝인가, grain 힘이 결과 나란한 만큼 }. 맨손으로 돌짝을 돌리면 그 위의 것이 갈린다
  const meets = (who, act, w, k, p) => {
    const c = contact(who, w);
    if (!c || c.k === k) return null;
    const run = w ? null : mill(k, act);
    if (run) return { ...run, run: 1, grain: 0 };
    const f = things.form(k),
      l = Math.sqrt(act.dir[0] * act.dir[0] + act.dir[1] * act.dir[1] + act.dir[2] * act.dir[2]) || 1;
    /* 가지에 달린 것은 그 줄기가 선 쪽이 결이고, 흐르는 것에는 결이 없다 */ if (things.of(k).at.twig !== undefined) return { c, k, grain: Math.abs(act.dir[1]) / l };
    if (f.flows) return { c, k, grain: 0 };
    const a = things.at(k, time.now()),
      u = [-a.q[0], -a.q[1], -a.q[2], a.q[3]],
      { x } = longOf(f.parts[spotOn(f.parts, spin(u, p.map((v, i) => v - a.p[i]))).i]),
      d = spin(u, act.dir);
    return { c, k, grain: Math.abs(d[0] * x[0] + d[1] * x[1] + d[2] * x[2]) / l };
  };
  return { contact, foot, turned, meets, mashes, loose, twists, braid, spends };
};
