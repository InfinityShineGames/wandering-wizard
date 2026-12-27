// 제 몸을 돌보는 일: 먹고 마시고 눕고 앉고, 오래 안 가 본 데를 둘러본다
import { cl, press, drowse, BOTHER } from '../tools.js';
import { STUFFED } from '../../0-kernel/body.js';
import { catches } from '../../0-kernel/sight.js';
// 날것을 꺼리는 만큼 · 맨바닥이 배기는 만큼. 필요와 같은 자로 잰 값이다. 잠정
const RAW = 8,
  HARD = 14;
export const make = (C, M, W, X) => {
  const { cost, sour, free, go, gap, eff } = X;
  // 있는 것을 손에 넣어 먹거나, 그 자리에서 마신다
  const gulps = (m, s) => {
    const e = eff(m, s.like),
      g = m.self.g,
      P = W.reach(m, s.p, s);
    if (!P) return null;
    const what = { p: s.p, like: s.like };
    if (C.kinds[s.like]?.flows) return [...go(m, P), { act: { do: 'gulp', what, n: Math.min(s.n, cl((g.thirst + 4) / Math.max(1, e.d), 0.1, 1.2)) } }];
    /* 허락받은 것은 허락받은 만큼만 */ const n = cl(Math.round((g.hunger - 6) / Math.max(1, e.h)), 1, Math.max(1, Math.min(3, Math.floor(s.n), X.who.most(m, s))));
    return [...free(m), ...go(m, P), { act: { do: 'join', how: 'grip', what, n } }, { act: { do: 'pose', pose: 'sit' } }, { act: { do: 'gulp', what: { hand: 0, like: s.like }, n } }];
  };
  // 손 앞에 두고도 안 보일 만큼 어두우면 더듬어야 하고, 그러면 셋에 하나쯤만 찾는다. 놓인 데를 아는 그릇 속의 것은 어두워도 집는다. 잠정
  const grope = (m, s) => (s.in || catches(0.7, C.form(s).wide, m.light) ? 1 : 0.3);
  // 본 지 오래면 누가 먹었으리라 여긴다. 반나절이면 있을지 반반이다. 잠정
  const left = (m, s) => (s.t === undefined ? 1 : 1 / (1 + (m.t - s.t) / 43200));
  const cand = (m, x) => {
    const { g, t, dark, far, add, L } = x,
      had = L.length,
      /* 이 갈래가 이미 낸 후보 가운데 이 까닭의 것이 있나 */ has = (n) => L.slice(had).some((c) => c.what === n);
    // 먹기 · 마시기
    /* 배가 차 있으면 더 들어갈 데가 없다 */ const room = m.self.belly < STUFFED;
    /* 이만큼도 못 되게 배고프고 목마르면 벌일 일이 아니다 */ if (room && Math.max(press(g.hunger), press(g.thirst)) > BOTHER)
      for (const s of x.stock()) {
        const e = eff(m, s.like);
        /* 못 삼켜 본 것은 먹을 것으로 안 친다 */ if (!e || e.no) continue;
        /* 배고픔보다 목마름을 더 푸는 흐르는 것이 마실 것이다 */ const wet = C.kinds[s.like]?.flows && e.d > e.h;
        if (sour(m, wet ? 'gulp' : 'grip', s.p, s.like)) continue;
        /* 남의 것을 허락 없이 집기는 꺼려지고, 앓는 줄 아는 것과 낯선 것은 입에 넣기 겁난다. 묻는 길은 give 가 따로 낸다 */ const shy = X.who.shy(m, s) + X.dare(m, e);
        if (wet) {
          const n = Math.min(s.n, cl((g.thirst + 4) / e.d, 0.1, 1.2));
          add('목마름', press(g.thirst) - press(g.thirst - n * e.d) + (press(g.hunger) - press(Math.max(0, g.hunger - e.h * n))) * 0.6 - BOTHER - shy - cost(m, far(s.p), dark), () => gulps(m, s), s, s.p);
        } else if (e.h > 0) {
          const n = cl(Math.round((g.hunger - 6) / e.h), 1, Math.max(1, Math.min(3, Math.floor(s.n))));
          add('허기', (press(g.hunger) - press(g.hunger - e.h * Math.min(n, s.n))) * grope(m, s) * left(m, s) - (e.raw ? RAW : 0) - BOTHER - shy - cost(m, far(s.p), dark), () => gulps(m, s), s, s.p);
        }
      }
    // 손에 든 것
    m.self.hands.forEach((o, i) => {
      const e = eff(m, o.like);
      if (room && e && !e.no) add('허기', press(g.hunger) - press(g.hunger - e.h * Math.min(1, o.n ?? 1)) - (e.raw ? RAW : 0) - X.dare(m, e), () => [{ act: { do: 'gulp', what: { hand: i, like: o.like }, n: o.n ?? 1 } }], { hand: i });
    });
    // 먹을 것이나 마실 것이 어디 있는지 모르면 오래 안 본 데를 찾아본다
    const E = X.edge(m).filter((q) => !sour(m, 'way', q.p));
    const seek = (what, v) => {
      for (const [k, q] of (m.places ?? []).entries()) {
        const old = (t - (m.been[k] ?? -1e6)) / 3600;
        if (old > 1) add(what, v * 0.45 * Math.min(1, old / 12) - cost(m, far(q.p), dark), () => ((P) => P && [...go(m, P), { act: { do: 'rest' }, for: 5 }])(W.near(m, q.p, 1.2)), { place: k }, q.p);
      }
      /* 아는 데가 없으면 안 본 데로 나아간다 */ if (E.length) add(what, v * 0.45 - cost(m, far(E[0].p), dark), () => X.roam(m, E, 5), { edge: 1 });
    };
    if (!has('목마름')) seek('목마름', press(g.thirst) - BOTHER);
    if (!has('허기')) seek('허기', press(g.hunger) - BOTHER);
    // 눕기. 낮에는 할 일이 있어 덜 끌린다
    const v = drowse(m, dark),
      /* 누우면 이만큼 잔다고 안다: 밤에는 여덟 시간, 낮에는 세 시간(이 엔진의 낮잠을 잰 값). 잠정 */ nap = 10800 + 18000 * dark;
    if (v > 0) {
      for (const o of C.first) {
        if (!o.p || m.on[o.i] !== 1 || !C.can(o.kind, 'lie')) continue;
        const mine = o.i === m.bed;
        /* 거기 누운 것을 보았고, 없더라고 고쳐 적지 않았다 */ const taken = M.bodies(m).some((q) => q.pose === 'lie' && gap(q.p, o.p) < 0.7);
        if (taken || sour(m, 'pose', o.p)) continue;
        /* 제 자리는 편하고, 남의 자리는 허락 없이 눕기 꺼려진다 */ add('졸림', v + (mine ? 6 : 0) - X.who.abed(m, o) - cost(m, far(o.p), dark) * 0.6, () => lie(m, o), { i: o.i }, o.p, undefined, nap);
      }
      add('졸림', v - HARD, () => here(m), { here: 1 });
    }
    // 앉아 쉬기
    if (g.tired > 0)
      for (const o of C.first) {
        if (!o.p || m.on[o.i] !== 1 || !C.can(o.kind, 'sit') || C.can(o.kind, 'relieve') || sour(m, 'pose', o.p)) continue;
        add('피로', press(g.tired) * 0.2 - cost(m, far(o.p), dark), () => sit(m, o), { i: o.i }, o.p);
      }
    // 오래 안 가 본 데일수록 끌린다. 크기는 호기심이 정한다. 잠정: 하루면 다 새롭다
    if (dark < 1) {
      if (E.length) add('새로움', 7 * (1 - dark) * m.curious - cost(m, far(E[0].p), dark), () => X.roam(m, E, 30), { edge: 1 });
      for (const [k, q] of (m.places ?? []).entries()) {
        const old = Math.min(1, (t - (m.been[k] ?? -1e6)) / 86400);
        add('새로움', 7 * (1 - dark) * old * m.curious - cost(m, far(q.p), dark), () => ((P) => P && [...go(m, P), { act: { do: 'pose', pose: 'sit' } }, { act: { do: 'rest' }, for: 300 + Math.round(600 * m.curious) }])(W.near(m, q.p, Math.max(0.8, q.r * 0.6))), { place: k }, q.p);
      }
    }
    /* 할 일이 없으면 쉰다. 캄캄하면 제 잠자리에 눕고, 아니면 가까운 데 앉는다. 둘 다 안 되면 그 자리에 앉는다 */ const bed = m.bed !== null && m.on[m.bed] === 1 ? C.first[m.bed] : null;
    if (bed && !sour(m, 'pose', bed.p)) add('쉼', 3 * dark - cost(m, far(bed.p), 0), () => lie(m, bed), { i: bed.i }, bed.p);
    /* 물이 고인 데서는 안 쉰다 */ const wet = (x, z) => C.land.deep(m, x, z) > 0,
      down = [{ act: { do: 'pose', pose: 'sit' } }, { act: { do: 'rest' }, for: 600 }];
    if (wet(m.self.p[0], m.self.p[2])) add('쉼', 0.3, () => ((P) => P && [...go(m, P), ...down])(W.off(m, 14, (x, y, z) => !wet(x, z))), {});
    else if (m.self.pose !== 'stand') add('쉼', 0.3, () => [{ act: { do: 'rest' }, for: 600 }], {});
    else add('쉼', 0.2, () => down, {});
  };
  // 잠자리가 없으면 몸 하나 누울 빈 바닥에. 사람이 지나는 길목이 아니게, 네 쪽이 다 트인 데. 지금 선 데부터 가까운 차례로
  const here = (m) => {
    const lies = [{ act: { do: 'pose', pose: 'lie' } }, { act: { do: 'rest' }, for: 28800 }],
      ok = (x, y, z) =>
        !sour(m, 'pose', [x, y, z]) &&
        !(C.land.deep(m, x, z) > 0) &&
        [
          [0.8, 0],
          [-0.8, 0],
          [0, 0.8],
          [0, -0.8],
        ].every(([a, b]) => W.flat(m, x + a, y, z + b));
    if (ok(...m.self.p)) return lies;
    const P = W.off(m, 6, ok);
    return P && [...go(m, P), ...lies];
  };
  const lie = (m, o) => {
    if (m.self.pose === 'lie' && gap(m.self.p, [o.p[0], m.self.p[1], o.p[2]]) < 0.4) return [{ act: { do: 'rest' }, for: 28800 }];
    const top = o.p[1] + C.form(o).top,
      P = W.beside(m, [o.p[0], top, o.p[2]]);
    if (!P) return null;
    /* 침대의 긴 쪽으로 눕는다 */ const b = o.boxes.reduce((a, c) => (c.h[0] * c.h[2] > a.h[0] * a.h[2] ? c : a)),
      ax = [
        [b.u, b.h[0]],
        [b.v, b.h[1]],
        [b.w, b.h[2]],
      ]
        .filter((a) => Math.abs(a[0][1]) < 0.5)
        .sort((a, c) => c[1] - a[1])[0]?.[0] ?? [0, 0, 1];
    return [...free(m), ...go(m, P), { act: { do: 'pose', pose: 'lie', at: [o.p[0], top, o.p[2]], dir: [ax[0], ax[2]] } }, { act: { do: 'rest' }, for: 28800 }];
  };
  const sit = (m, o) => {
    /* 벌써 앉아 있으면 그대로 */ if (m.self.pose === 'sit' && gap(m.self.p, [o.p[0], m.self.p[1], o.p[2]]) < 0.3) return [{ act: { do: 'rest' }, for: 1500 }];
    const P = W.beside(m, [o.p[0], o.p[1] + C.form(o).top, o.p[2]]);
    return P && [...go(m, P), { act: { do: 'pose', pose: 'sit', at: [o.p[0], o.p[1] + C.form(o).top, o.p[2]] } }, { act: { do: 'rest' }, for: 1500 }];
  };
  return {
    cand,
    // 눈으로 둘러본 데는 가 본 데다. 고르기만 하고 못 간 데는 아니다
    round: (m, v) => {
      for (const [k, q] of m.places.entries()) if ((q.p[0] - m.self.p[0]) * (q.p[0] - m.self.p[0]) + (q.p[2] - m.self.p[2]) * (q.p[2] - m.self.p[2]) < Math.max(1.5, q.r * 0.8) * Math.max(1.5, q.r * 0.8)) m.been[k] = v.t;
      /* 곁까지 와서 둘러보았는데도 안 보이는 데는 볼 것이 없는 데다. 다시 찾아 나서지 않는다 */ for (const q of X.edge(m)) if (gap(m.self.p, [q.p[0], m.self.p[1], q.p[2]]) < 2.2) m.when[q.cell] = v.t;
      return 0;
    },
  };
};
