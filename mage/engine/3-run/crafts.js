// 처음부터 아는 하는 법. 해 온 일과 손에 밴 솜씨에서, 걸리는 때와 잘 듣는 연장을 저마다의 어긋남을 섞어 심는다. first.js 가 세계를 세울 때만 부른다
import { chance } from '../0-kernel/rand.js';
import { boxOf, bounds, volumeOf } from '../0-kernel/shape.js';
import { labor, gives, wayOf, contact } from '../0-kernel/toil.js';
// 이보다 서투른 것은 할 줄 모르는 것이다. 옛 make 의 0.12 · 어른이 드는 힘(kg)
const KNOWS = 0.12,
  ADULT = 12;
export const make = ({ known, truth }) => {
  const kg = (k) => {
      const K = known.kinds[k];
      return (K.parts.reduce((s, o) => s + volumeOf(o) * (o.fill === undefined ? (K.fill ?? 1) : 1) * truth.mats[o.mat ?? K.mat].dens, 0) || 0) / (K.per ?? 1);
    },
    unit = (k) => (known.kinds[k].flows ? 1 : kg(k)),
    turns = truth.turns ?? [];
  // 이 법을 이루는 변하는 법: 드는 것이 같고 나오는 것이 같다. 걸음이 말하는 받는 것도 같다
  const turnOf = (w) => {
    const by = w.steps.includes(known.does.fire) && !w.steps.includes(known.does.force) ? 'heat' : w.steps.includes(known.does.sun) ? 'air' : 'work',
      of = w.of.map((o) => o.kind);
    /* 달린 것을 떼는 일은 드는 재료가 없다. 솜씨의 이름으로 안다 */ const off = turns.find((r) => r.off && r.as === (w.skill ?? w.name));
    if (off) return off;
    if (w.on) return null;
    return turns.find((r) => r[by] !== undefined && (r.to ? Object.keys(r.to)[0] : r.clean) === w.to?.[0]?.kind && of.length === Object.keys(r.of).length && of.every((k) => r.of[k]));
  };
  // 어른이 이 땅에 있는 것을 쥐고 이 일을 하면 1초에 몇 J이 먹히나. 연장은 겉모양(날)과 무게로 안다
  const hands = truth.bare ? { ...truth.bare, hard: truth.mats[truth.bare.mat].hard } : null,
    tools = Object.keys(known.kinds).filter((k) => known.kinds[k].edge && !truth.kinds[k]?.eat && known.kinds[k].parts && kg(k) < 6),
    mills = Object.entries(truth.kinds).filter(([, v]) => v.mill);
  const rates = (r) => {
    const way = Object.keys(r.work)[0],
      mat = truth.mats[r.mat ?? known.kinds[Object.keys(r.of)[0]].mat],
      t = r.takes ?? mat.takes ?? { deep: 0.0005 },
      [a, b] = t.lean ?? [1, 1],
      p = (a + b) / 2,
      /* 가장 잘 듣는 쪽 */ dir = way === 'side' ? [0, 0, -1] : b >= 1 ? [0, -1, 0] : a <= 0 ? [0, 0, -1] : [0, -Math.round(Math.sqrt(p) * 100) / 100, Math.round(Math.sqrt(1 - p) * 100) / 100],
      T = {},
      put = (k, c) => {
        if (wayOf(c, dir) !== way) return;
        const v = labor(c, ADULT, 1) * gives(t, c, { dir, size: 1, S: ADULT }, { mat, hot: r.hot });
        if (v > 0.5) T[k] = Math.round(v * 10) / 10;
      };
    if (hands) put('-', hands);
    for (const k of tools) {
      const K = known.kinds[k],
        z = bounds(K.parts.map(boxOf));
      put(k, contact(K.edge, z.hi.map((v, i) => (v - z.lo[i]) / 2), kg(k), truth.mats[K.mat].hard));
    }
    /* 맨손으로 돌리는 돌짝 */ const on = !r.takes && way === 'side' && mills.length ? mills[0][0] : null;
    if (on) T['-'] = Math.max(T['-'] ?? 0, 4 * ADULT * 0.8);
    return { way, dir, tools: T, ...(on ? { on } : {}) };
  };
  return (q) => {
    const L = {},
      off = (what) => 0.85 + 0.3 * chance(q.key, '어림', what);
    (known.ways ?? []).forEach((w, i) => {
      const as = w.skill ?? w.name,
        sk = Math.max(q.skill?.[as] ?? 0, truth.common?.skill?.[as] ?? 0),
        r = turnOf(w);
      /* 지붕 · 천 · 등처럼 무엇에 하는 일은 그 묶음이 심는다 */ if (!(sk > KNOWS) || (!r && (w.on || !w.steps.includes(known.does.sun)))) return;
      const kinds = Object.keys(known.kinds).filter((k) => known.kinds[k].use?.includes(known.uses.fire));
      L[i] = {
        sk,
        n: q.did?.[as] ?? Math.round(sk * 10),
        ok: Math.round((1 - (r?.hard ?? 0) * (1 - sk) * Math.sqrt(1 - sk)) * 100) / 100,
        ...(r?.sec ? { sec: Math.round(r.sec * off(w.name)), fire: kinds.filter((k) => ((T) => T >= r.heat[0] && T <= r.heat[1])(truth.kinds[k].hearth.hot)) } : {}),
        ...(r?.air || !r ? { sec: Math.round((r?.air ?? 13800) * off(w.name)) } : {}),
        ...(r?.work ? { J: Math.round(Object.values(r.work)[0] * (r.off ? unit(w.to[0].kind) : w.of.reduce((s, o) => s + o.n * unit(o.kind), 0)) * off(w.name)), ...rates(r), ...(r.hot ? { fire: kinds.filter((k) => truth.kinds[k].hearth.hot >= r.hot), hot: 1 } : {}) } : {}),
        ...(r?.off ? { off: 1 } : {}),
      };
    });
    const H = known.places.find((o) => o.home !== undefined && o.home === known.faces?.[q.face]?.home);
    if (!H) return { craft: L, house: null };
    const at = (f) => {
        const [a, b] = H.first ?? [0, -1];
        for (let i = a; i <= b; i++) if (known.first[i].at.p && f(known.first[i])) return known.first[i].at.p;
        return null;
      };
    return { craft: L, house: { p: H.p, r: H.r, n: known.faces.filter((f) => f.home === H.home).length, /* 먹을 것을 두던 데 */ larder: at((o) => truth.kinds[o.kind]?.eat?.kcal && !known.kinds[o.kind].flows) ?? H.p, /* 땔감을 두던 데 */ heap: at((o) => known.kinds[o.kind].use?.includes(known.uses.burn)) ?? H.p } };
  };
};
