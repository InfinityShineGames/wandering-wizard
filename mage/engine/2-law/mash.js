// 받은 일만큼 마른 알갱이는 잘아지고, 붙는 성분이 든 것은 곁의 물을 먹고 이겨진다. 젖은 잔 알갱이가 서로 붙은 힘이 제 무게를 이기면 서고, 지면 진 만큼 퍼진다
// 무엇을 만들려 했는지는 묻지 않는다. 물이 모자라면 부스러지고 넘치면 묽을 뿐이다. 먹은 물은 제 열을 가지고 온다(0-kernel/stir)
import { KNEAD, pasty, slump, STIR } from '../0-kernel/mash.js';
import { heap } from '../0-kernel/shape.js';
export const needs = {
  read: ['things.of', 'things.form', 'things.mix', 'things.mixed', 'things.sips', 'things.soaked', 'things.stands', 'things.cave', 'from.bath', 'from.soak'],
  submit: ['things.turn', 'things.lose', 'things.gain', 'things.shape'],
  on: ['things.state'],
};
// 모양이 이만큼은 달라져야 새로 빚어진 것이다(몫) · 이보다 적은 물은 안 옮긴다(kg)
const EVEN = 0.03,
  DROP = 1e-4;
export const make = (read, submit, truth, known) => {
  const { things, from } = read;
  const one = (o) => {
    const { crush = 0, knead = 0, ...other } = o.s.work,
      K = known.kinds[o.kind],
      m = things.mix(o),
      kg = o.n * things.form(o.k).kg,
      done = { work: { ...(crush ? { crush: -crush } : {}), ...(knead ? { knead: -knead } : {}) } };
    if (crush) done.fine = crush / kg;
    const film = (o.s.wet ?? 0) * things.sips(o.k),
      cap = things.sips(o.k, done.fine),
      /* 잘아져 틈이 달라져도 머금은 물은 그대로다 */ damp = (kg) => ({ wet: Math.min(1, kg / Math.max(1e-9, cap)) - (o.s.wet ?? 0) });
    if (!knead || !K.flows) return [['things.turn', o.k, { ...done, ...(film ? damp(film) : {}) }]];
    /* 거기 든 물 모두. 물이 여럿이면 저마다의 몫만큼 먹는다 */ const seas = (from.bath(o.k)?.seas ?? []).map(things.of),
      water = seas.reduce((s, q) => s + q.n, 0),
      room = o.shape ? Infinity : from.soak.takes(o.k, Infinity).film,
      add = Math.min(water, room, knead / STIR),
      took = add > DROP ? (water - add < 10 * DROP ? Math.min(water, room) : add) : 0,
      part = (q) => (q.n * took) / water,
      /* 아직 안 먹은 물이 곁에 고여 있으면 그만큼 묽다 */ p = pasty(things.soaked(o.k, water)),
      was = o.s.knit ?? 0,
      J = Math.max(0, knead - took * STIR) / (KNEAD * kg),
      /* 물이 안 맞으면 붙었던 것도 풀린다 */ knit = !(m.glue > 0) ? 0 : p > 0 ? Math.min(1, was + J * p) : Math.max(0, was - J),
      dens = truth.mats[K.mat].dens,
      /* 먹은 물까지 섞인 것 */ q = things.mixed([{ ...o, s: { ...o.s, ...(done.fine ? { fine: (o.s.fine ?? 0) + done.fine } : {}), ...(film ? { wet: (o.s.wet ?? 0) + damp(film).wet } : {}) } }, ...(took ? seas.map((q) => ({ kind: q.kind, n: part(q), s: q.s })) : [])], 1),
      V = q.kg / dens,
      free = slump(V, dens, things.stands(o.k, took, knit)),
      /* 그릇에 든 것은 벽이 옆을 받친다 */ wall = (o.at.in !== undefined && things.cave(o.at.in)?.wide) || Infinity,
      w = Math.min(free.w, wall),
      h = V / (w * w),
      /* 붙은 힘으로 선 높이가 흩어진 채 쌓인 높이만 못하면 붙은 것이 아니다 */ lump = knit > 0 && free.h >= 2 * heap(V).h[1],
      ops = took ? seas.map((q) => ['things.lose', q.k, part(q), q.at]) : [],
      /* 먹은 물의 열 */ warm = took ? Object.fromEntries(['heat', 'core'].filter((x) => q.s[x] !== undefined).map((x) => [x, q.s[x] - (o.s[x] ?? 0)])) : {},
      b = o.shape?.[0],
      /* 겉에 묻은 물뿐이고 모양이 거의 그대로인 덩이는 그대로 둔다. 그보다 많이 받은 물은 속에 든 것이다 */ still = o.shape && lump && took + film <= cap && Math.abs(2 * b.h[1] - h) < EVEN * h;
    if (still || (!o.shape && !lump)) return [...ops, ['things.turn', o.k, { ...done, ...warm, ...(knit !== was ? { knit: knit - was } : {}), ...(took || film ? damp(film + took) : {}) }]];
    /* 덩이가 되거나 풀렸다. 먹은 물은 이제 제 속이다 */ const { work, ...rest } = q.s,
      s = { ...rest, ...(knit > 0 ? { knit } : {}), ...(Object.keys(other).length ? { work: other } : {}) };
    void work;
    if (!(knit > 0)) delete s.knit;
    /* 덩이는 같은 것이 모양과 속만 달라진 것이다. 풀린 것은 거기 있던 것과 도로 섞인다 */ if (lump) ops.push(['things.shape', o.k, [{ block: [0, h / 2, 0], h: [w / 2, h / 2, w / 2], fill: 1 }], null, { n: 1, of: q.of, s }]);
    else ops.push(['things.lose', o.k, o.n, o.at], ['things.gain', { kind: o.kind, n: q.kg, s, of: q.of, ...(o.marks ? { marks: o.marks } : {}) }, o.at]);
    return ops;
  };
  return {
    run: (moves, names) => {
      for (const k of [...new Set(names.get('things.state') ?? [])].sort((a, b) => a - b)) {
        const o = things.of(k);
        if (o?.s.work?.crush > 0 || o?.s.work?.knead > 0) submit(one(o), k);
      }
    },
  };
};
