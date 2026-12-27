// 대역. 힘(묶음 3)의 법칙이 오기 전까지 시험과 도구가 쓴다. 진짜가 와 있으면 아무것도 하지 않는다
import { ACTS } from '../3-run/laws.js';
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
if (!ACTS.force) ACTS.force = force;
