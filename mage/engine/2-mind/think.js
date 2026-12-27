// 무엇을 할까. 믿는 것과 몸이 느끼는 것에서 할 만한 일을 모으고, 값이 가장 큰 것을 고른다. 우연은 없다
import { darkAt } from '../0-kernel/day.js';
import { gap } from './memory.js';
const cl = (x, a, b) => (x < a ? a : x > b ? b : x),
  x15 = (v) => v * Math.sqrt(v);
// 못 견디게 된 만큼 0 ~ 100. 18까지는 아무렇지 않다. 지금 엔진의 식
export const press = (v) => (v <= 18 ? 0 : ((v - 18) / 82) * ((v - 18) / 82) * 100);
export const make = (C, M, W) => {
  // 가는 데 드는 것: 멀수록, 지칠수록, 게으를수록, 어두울수록. 지금 엔진의 식
  const cost = (m, d, dark) => d * (0.052 - 0.028 * m.nature.부지런 + 0.13 * x15(m.self.g.tired / 100)) + (dark > 0.6 ? d * 0.06 + m.nature.겁 * 4 : 0);
  // 있다고 믿는 것들: 그 자리에 놓인 것과 그릇에 든 것
  const stock = (m) => {
    const L = [];
    for (const o of C.first) {
      if (!o.p || m.on[o.i] !== 1) continue;
      const l = m.look[o.i];
      L.push({ like: o.kind, p: o.p, n: l ? (l.n ?? 1) : o.n, i: o.i, dry: 1 });
      for (const c of l ? (l.in ?? []) : (C.holds.get(o.i) ?? [])) if (c.n > 0.05) L.push({ like: c.like, p: o.p, n: c.n, i: o.i, in: 1 });
    }
    for (const o of m.more) {
      if (o.n <= 0) continue;
      L.push({ like: o.like, p: o.p, n: o.n, id: o.id });
      for (const c of o.look?.in ?? []) if (c.n > 0.05) L.push({ like: c.like, p: o.p, n: c.n, id: o.id, in: 1 });
    }
    /* 가까운 물가 셋 */ const S = C.shore.map((o) => [gap(m.self.p, o.p), o]).sort((a, b) => a[0] - b[0] || a[1].p[0] - b[1].p[0] || a[1].p[2] - b[1].p[2]);
    for (const [, o] of S.filter(([d, o], i) => i === 0 || S.slice(0, i).every(([, q]) => gap(q.p, o.p) > 2)).slice(0, 3)) L.push({ ...o, shore: 1 });
    return L;
  };
  // 안 됐던 데는 한동안 안 고른다
  const sour = (m, what, p, like) => {
    for (const f of m.fails) if (f.do === what && (like === undefined || f.like === like) && Math.abs(f.p[0] - p[0]) + Math.abs(f.p[2] - p[2]) < 0.3) return true;
    return false;
  };
  const free = (m) => m.self.hands.map((_, i) => ({ act: { do: 'part', how: 'drop', what: { hand: 0 } } }));
  // 걷기. 누웠거나 앉았으면 먼저 내려선다. 벌써 거기 있으면 걷지 않는다
  const go = (m, P, pace = 0.3) => {
    const s = W.start(m),
      far = P.some((q) => (q[0] - s.p[0]) * (q[0] - s.p[0]) + (q[2] - s.p[2]) * (q[2] - s.p[2]) > 0.02);
    return [...(s.off ? [{ act: { do: 'pose', pose: 'stand', at: s.off } }] : []), ...(far ? [{ act: { do: 'go', path: P, pace } }] : [])];
  };
  // 있는 것을 손에 넣어 먹거나, 그 자리에서 마신다
  const gulps = (m, s) => {
    const e = m.eats[s.like],
      g = m.self.g,
      P = W.reach(m, s.p, s);
    if (!P) return null;
    const what = { p: s.p, like: s.like };
    if (C.kinds[s.like]?.flows) return [...go(m, P), { act: { do: 'gulp', what, n: Math.min(s.n, cl((g.thirst + 4) / Math.max(1, e.d), 0.1, 1.2)) } }];
    const n = cl(Math.round((g.hunger - 6) / Math.max(1, e.h)), 1, Math.max(1, Math.min(3, Math.floor(s.n))));
    return [...free(m), ...go(m, P), { act: { do: 'join', how: 'grip', what, n } }, { act: { do: 'pose', pose: 'sit' } }, { act: { do: 'gulp', what: { hand: 0, like: s.like }, n } }];
  };
  const all = (m) => {
    const L = [],
      g = m.self.g,
      t = m.t,
      h = (t % 86400) / 3600,
      dark = darkAt(h),
      late = dark > 0.7 && g.tired > (h < 5 ? 14 : 34),
      far = (p) => gap(m.self.p, p) * 1.25,
      add = (what, v, plan, key, at) => {
        if (!at || !sour(m, 'way', at)) L.push({ what, v, plan, key, at });
      };
    // 먹기 · 마시기
    if (g.hunger > 41 || g.thirst > 24 || m.woke)
      for (const s of stock(m)) {
        const e = m.eats[s.like];
        if (!e) continue;
        const wet = C.kinds[s.like]?.flows && e.d >= 8;
        if (wet ? g.thirst <= 24 && !m.woke : g.hunger <= 41) continue;
        if (sour(m, wet ? 'gulp' : 'grip', s.p, s.like)) continue;
        if (wet) {
          const n = Math.min(s.n, cl((g.thirst + 4) / e.d, 0.1, 1.2));
          add('목마름', press(g.thirst + (m.woke ? 14 : 0)) - press(g.thirst - n * e.d) + (m.woke ? 6 : 0) + (e.h > 2 ? (press(g.hunger) - press(Math.max(0, g.hunger - e.h * n))) * 0.6 : 0) - cost(m, far(s.p), dark), () => gulps(m, s), s, s.p);
        } else if (e.h >= 2) {
          const n = cl(Math.round((g.hunger - 6) / e.h), 1, Math.max(1, Math.min(3, Math.floor(s.n))));
          if (s.n < 0.2) continue;
          add('허기', (press(g.hunger) - press(g.hunger - e.h * Math.min(n, s.n))) * (e.raw && g.hunger < 78 ? 0.3 : 1) - cost(m, far(s.p), dark), () => gulps(m, s), s, s.p);
        }
      }
    // 손에 든 것
    m.self.hands.forEach((o, i) => {
      const e = m.eats[o.like];
      if (e && e.h >= 2 && g.hunger > 30) add('허기', press(g.hunger) - press(g.hunger - e.h * Math.min(1, o.n ?? 1)) + 3, () => [{ act: { do: 'gulp', what: { hand: i, like: o.like }, n: o.n ?? 1 } }], { hand: i });
    });
    // 먹을 것이나 마실 것이 어디 있는지 모르면 오래 안 본 데를 찾아본다
    const seek = (what, v) => {
      for (const [k, q] of (m.places ?? []).entries()) {
        const old = (t - (m.been[k] ?? -1e6)) / 3600;
        if (old > 1) add(what, v * 0.45 * Math.min(1, old / 12) - cost(m, far(q.p), dark), () => ((P) => P && [...go(m, P), { act: { do: 'rest' }, for: 5 }])(W.near(m, q.p, 1.2)), { place: k }, q.p);
      }
    };
    if (g.thirst > 24 && !L.some((c) => c.what === '목마름')) seek('목마름', press(g.thirst));
    if (g.hunger > 41 && !L.some((c) => c.what === '허기')) seek('허기', press(g.hunger) * 0.8);
    // 눕기
    const nightly = dark > 0.6 ? cl((g.tired - 24) * 0.55, 0, 24) : 0;
    if (late || g.tired > 78 || nightly) {
      const v = press(g.tired) * (late ? 1 : 0.3) + nightly * Math.min(1, g.tired / 30);
      for (const o of C.first) {
        if (!o.p || m.on[o.i] !== 1 || !C.can(o.kind, '눕는다')) continue;
        const mine = o.i === m.bed;
        const taken = Object.values(m.folk ?? {}).some((q) => t - q.t < 28800 && q.pose === 'lie' && gap(q.p, o.p) < 0.7);
        if (taken || sour(m, 'pose', o.p)) continue;
        add('졸림', v + (mine ? 6 : -4) - cost(m, far(o.p), dark) * 0.6, () => lie(m, o), { i: o.i }, o.p);
      }
      add('졸림', v - 14 + (g.tired > 86 ? (g.tired - 86) * 6 : 0), () => [{ act: { do: 'pose', pose: 'lie' } }, { act: { do: 'rest' }, for: 28800 }], { here: 1 });
    }
    // 앉아 쉬기
    if (g.tired > 24 && !late)
      for (const o of C.first) {
        if (!o.p || m.on[o.i] !== 1 || !C.can(o.kind, '앉는다') || C.can(o.kind, '똥오줌') || sour(m, 'pose', o.p)) continue;
        add('피로', press(g.tired) * 0.2 + (h > 11.5 && h < 15 ? 2 : 0) - cost(m, far(o.p), dark), () => sit(m, o), { i: o.i }, o.p);
      }
    // 오래 안 가 본 데일수록 끌린다. 크기는 호기심이 정한다. 잠정: 하루면 다 새롭다
    if (dark < 0.5)
      for (const [k, q] of (m.places ?? []).entries()) {
        const old = Math.min(1, (t - (m.been[k] ?? -1e6)) / 86400);
        add('새로움', 7 * old * m.curious - cost(m, far(q.p), dark), () => ((P) => P && [...go(m, P), { act: { do: 'rest' }, for: 300 + Math.round(600 * m.curious) }])(W.near(m, q.p, Math.max(0.8, q.r * 0.6))), { place: k }, q.p);
      }
    add('쉼', 0.2, () => [{ act: { do: 'rest' }, for: 600 }], {});
    return L;
  };
  const lie = (m, o) => {
    if (m.self.pose === 'lie' && gap(m.self.p, [o.p[0], m.self.p[1], o.p[2]]) < 0.4) return [{ act: { do: 'rest' }, for: 28800 }];
    const top = o.p[1] + C.form(o).top,
      P = W.near(m, o.p, 0.95);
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
    const P = W.near(m, o.p, 0.95);
    return P && [...go(m, P), { act: { do: 'pose', pose: 'sit', at: [o.p[0], o.p[1] + C.form(o).top, o.p[2]] } }, { act: { do: 'rest' }, for: 1500 }];
  };
  // 비켜 갈지. 급하거나 성미가 센 사람은 제 길을 가고, 아이와 짐 진 사람 앞에서는 물러난다
  const yields = (m) => {
    const q = m.movers.filter((o) => o.soon !== undefined).sort((a, b) => a.soon - b.soon)[0],
      left = m.doing?.acts.slice(m.self.act?.i ?? 0) ?? [];
    if (!q || !left.length || left[0].act.do !== 'go') return null;
    const p = m.self.p,
      path = left[0].act.path,
      to = path.find((s) => (s[0] - p[0]) * (s[0] - p[0]) + (s[2] - p[2]) * (s[2] - p[2]) > 0.2) ?? path.at(-1),
      dx = to[0] - p[0],
      dz = to[2] - p[2],
      n = Math.sqrt(dx * dx + dz * dz) || 1,
      u = [dx / n, dz / n],
      /* 그 사람이 내 길의 어느 쪽에 있나. 똑바로 마주 오면 저마다 제 오른쪽 */ side = (q.p[0] - p[0]) * u[1] - (q.p[2] - p[2]) * u[0],
      s = side > 0.05 ? 1 : -1;
    const firm = 0.6 * m.nature.성미 + Math.max(press(m.self.g.hunger), press(m.self.g.thirst)) / 100 + Math.min(0.4, m.self.load / 30);
    if (firm > 0.75) return null;
    const rest = path.slice(path.indexOf(to));
    for (const k of [s, -s]) {
      const a = [p[0] + u[0] * 0.55 - u[1] * 0.5 * k, p[1], p[2] + u[1] * 0.55 + u[0] * 0.5 * k];
      if (W.open(m, a[0], a[2]) && W.open(m, (a[0] + p[0]) / 2, (a[2] + p[2]) / 2)) return [{ act: { ...left[0].act, path: [a, ...rest] } }, ...left.slice(1)];
    }
    /* 비켜설 데가 없으면 멈춰 보낸다 */ return [{ act: { do: 'rest' }, for: 3 }, ...left];
  };
  return {
    judge: (m) => {
      const w = m.why;
      m.why = {};
      if (w.soon && !w.done && m.doing) {
        const acts = yields(m);
        if (!acts) return { keep: 1, why: '제 길을 간다' };
        m.doing = { ...m.doing, acts };
        return { acts, why: '비킨다' };
      }
      const L = all(m).sort((a, b) => b.v - a.v || (JSON.stringify([a.what, a.key]) < JSON.stringify([b.what, b.key]) ? -1 : 1));
      /* 하던 일이 남아 있으면 훨씬 나은 일일 때만 바꾼다 */ if (!w.done && m.doing && (L[0].v < m.doing.v * 1.2 + 4 || L[0].what === m.doing.what)) return { keep: 1, why: m.doing.what };
      let n = 0;
      for (const c of L) {
        /* 길을 못 찾으면 다음 것. 길 찾기는 비싸므로 여섯 번까지 */ if (n++ > 6) break;
        const acts = c.plan();
        if (!acts?.length) {
          /* 가는 길을 못 찾았다. 한동안 다시 찾지 않는다 */ if (c.at) m.fails.push({ do: 'way', p: c.at, t: m.t });
          continue;
        }
        if (c.key.place !== undefined) m.been[c.key.place] = m.t;
        m.doing = { what: c.what, v: c.v, acts, t: m.t };
        return { acts, why: c.what };
      }
      m.doing = { what: '쉼', v: 0, acts: [{ act: { do: 'rest' }, for: 300 }], t: m.t };
      return { acts: m.doing.acts, why: '쉼' };
    },
  };
};
