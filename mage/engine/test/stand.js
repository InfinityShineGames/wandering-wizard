// 대역. 힘(묶음 B)과 불(묶음 D)의 법칙이 오기 전까지 시험과 도구가 쓴다. 진짜가 와 있으면 아무것도 하지 않는다
import { ACTS, SLOW, REACT } from '../3-run/laws.js';
import { labor, gives, wayOf, contact } from '../0-kernel/toil.js';
const force = {
  needs: { read: ['things.of', 'things.at', 'things.form', 'things.kg', 'bodies.of', 'bodies.all', 'from.find', 'from.turns'], submit: ['things.turn'] },
  make: (read, submit, truth, known) => {
    const { things, bodies, from } = read;
    // 닿는 것: 쥔 연장, 맨손. 맨손으로 미는 것이 돌아가는 돌짝 위에 있으면 그 돌이 닿는다
    const tip = (g, who, k) => {
      const f = g.with && from.find(who, g.with);
      if (g.with && !f) return null;
      if (f) {
        const o = things.of(f.k),
          K = known.kinds[o.kind],
          b = things.form(f.k);
        return contact((o.marks?.chip && truth.kinds[o.kind].dull?.blade) || K.edge, b.hi.map((v, i) => (v - b.lo[i]) / 2), things.kg(f.k), truth.mats[K.mat].hard);
      }
      const on = things.of(k).at.on,
        mill = on !== undefined && truth.kinds[things.of(on).kind]?.mill;
      return mill ? { ...mill, hard: 1e9, run: 1 } : { ...truth.bare, hard: truth.mats[truth.bare?.mat]?.hard ?? 3e5 };
    };
    const rate = (g, who) => {
      const f = from.find(who, g.on);
      if (!f) return null;
      const c = tip(g, who, f.k);
      if (!c) return null;
      const way = wayOf(c, g.dir),
        l = from.turns.left(f.k, way);
      if (!l) return null;
      const o = things.of(f.k),
        mat = truth.mats[l.mat ?? known.kinds[o.kind].mat],
        S = 12 * bodies.of(who).strong,
        size = g.size ?? 1,
        e = c.run ? 0.8 : gives({ ...(l.takes ?? mat.takes ?? { deep: 0.0005 }) }, c, { dir: g.dir, size, S }, { mat, wet: o.s.wet, hot: o.s.heat });
      return { k: f.k, way, J: Math.max(0.05, e) * (c.run ? 4 * S * size : labor(c, S, size)), left: l.J };
    };
    const mates = (k) => bodies.all().filter((b) => b.hands?.on === k && b.hands.act.do === 'force');
    const put = (g, who, got) => {
      const w = got[0],
        r = w && rate(g, who);
      if (r && w.lead && w.f[0] > 0) submit([['things.turn', r.k, { work: { [r.way]: w.f[0] } }]], who);
      return g;
    };
    return {
      begin: () => {},
      due: (g, who) => {
        const r = rate(g, who);
        if (!r) return 1;
        const all = mates(r.k).filter((b) => b.k !== who).reduce((s, b) => s + (rate(b.hands.act, b.k)?.J ?? 0), r.J);
        return r.left / all;
      },
      wants: (g, who, sec) => ((r) => (r ? [{ on: r.k, kind: 'force', f: [r.J * sec, 0, 0] }] : []))(rate(g, who)),
      done: (g, who, got) => (got.length ? void put(g, who, got) : false),
      sofar: put,
    };
  },
};
// 화덕의 불: 그 속이나 바로 위의 땔감이 불씨나 불에 닿으면 타고, 타는 동안 둘레의 것을 그 화덕의 뜨거움까지 데운다. 물이 있으면 끓는 데서 멈춘다
const hearth = {
  needs: { read: ['things.all', 'things.of', 'things.at', 'things.in', 'things.near', 'things.kg', 'things.still', 'things.formOf', 'time.now'], submit: ['things.turn', 'things.lose', 'things.gain'] },
  make: (read, submit, truth, known) => {
    const { things, time } = read;
    return {
      run: (T) => {
        const t = time.now();
        for (const h of things.all()) {
          const H = truth.kinds[h.kind]?.hearth;
          if (!H) continue;
          const p = things.at(h.k, t).p,
            r = 0.55,
            near = things.near([p[0], p[1] + 0.4, p[2]], r, t).filter((o) => o.k !== h.k && things.still(o.k) && o.at.p && Math.abs(things.at(o.k, t).p[0] - p[0]) < r && Math.abs(things.at(o.k, t).p[2] - p[2]) < r && things.at(o.k, t).p[1] < p[1] + 1.1);
          let fire = h.s.fire ?? 0,
            ember = h.s.ember ?? 0;
          if (fire > 0 || ember > 0)
            for (const o of near) {
              if (!known.kinds[o.kind].use?.includes(known.uses.burn) || o.s.wet > 0.25 || fire > 3600) continue;
              const kg = things.kg(o.k) / o.n,
                ash = truth.kinds[o.kind].ash;
              submit([['things.lose', o.k, 1, o.at, truth.why.burnt], ...(ash ? [['things.gain', { kind: ash, n: kg * 0.03 }, o.at, truth.why.burnt]] : [])], o.k);
              fire += (H.sec * kg) / 1.5;
              break;
            }
          const was = [h.s.fire ?? 0, h.s.ember ?? 0];
          if (fire > 0) {
            fire = Math.max(0, fire - T);
            ember = 36000 * (1 - H.guard);
          } else ember = Math.max(0, ember - T);
          if (fire !== was[0] || ember !== was[1]) submit([['things.turn', h.k, { fire: fire - was[0], ember: ember - was[1] }]], h.k);
          const heat = (L, wet) => {
            for (const o of L) {
              const to = fire > 0 ? (wet ? 100 : H.hot) : 0,
                d = (to - (o.s.heat ?? 0)) * (fire > 0 ? 0.2 : 0.1);
              if (Math.abs(d) > 0.5) submit([['things.turn', o.k, { heat: d }]], o.k);
            }
          };
          for (const o of near) {
            if (known.kinds[o.kind].opens) heat(things.in(o.k), things.in(o.k).some((x) => truth.kinds[x.kind]?.eat?.L >= 0.2));
            else if (truth.kinds[o.kind]?.chars) heat([o], 0);
          }
        }
        /* 불에서 내려놓은 것은 식는다 */ for (const o of things.all()) if (o.s.heat > 0 && !o.at.in && o.at.hand) submit([['things.turn', o.k, { heat: -Math.min(o.s.heat, 20 + o.s.heat * 0.1) }]], o.k);
      },
    };
  },
};
export const stand = () => {
  if (!ACTS.force) ACTS.force = force;
  const names = (L) => L.map(([n]) => n);
  if (!names(SLOW).some((n) => ['fire', 'burn', 'heat', 'hearth'].includes(n)) && !names(REACT).includes('fire')) SLOW.splice(names(SLOW).indexOf('bake'), 0, ['hearth', hearth]);
};
stand();
// 처음부터 살아 있던 불씨를 화덕에 넣는다. 진짜 불의 소유자가 있으면 그것이 한다
export const embers = (w, land) => {
  if (w.bench.own.fire) return;
  const T = w.bench.own.things;
  for (const o of T.read.all()) if (land.truth.kinds[o.kind]?.hearth) T.do.turn(o.k, { ember: 14400 });
};
