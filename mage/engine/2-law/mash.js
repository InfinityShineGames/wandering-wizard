// 부서지고 이겨진다. 받은 일만큼 마른 알갱이는 잘아지고, 붙는 성분이 든 것은 곁의 물을 먹고 이겨진다. 붙은 힘이 제 무게를 버티면 한 덩이로 서고, 못 버티면 도로 흩어진다
// 무엇을 만들려 했는지는 묻지 않는다. 물이 모자라면 부스러지고 넘치면 묽을 뿐이다
import { KNEAD, pasty, slump, STIR } from '../0-kernel/mash.js';
export const needs = {
  read: ['things.of', 'things.form', 'things.mix', 'things.made', 'things.own', 'things.damp', 'things.sips', 'things.soaked', 'things.stands', 'from.bath', 'from.soak'],
  submit: ['things.turn', 'things.lose', 'things.gain'],
  on: ['things.state'],
};
// 모양과 물이 이만큼은 달라져야 새로 빚어진 것이다(몫) · 이보다 적은 물은 안 옮긴다(kg)
const EVEN = 0.03,
  DROP = 1e-4;
export const make = (read, submit, truth, known) => {
  const { things, from } = read,
    /* 끓는 성분이 물이다 */ WATER = Object.keys(truth.stuff ?? {}).find((n) => truth.stuff[n].boils !== undefined);
  const one = (o) => {
    const { crush = 0, knead = 0 } = o.s.work,
      K = known.kinds[o.kind],
      m = things.mix(o),
      f = things.form(o.k),
      kg = o.n * f.kg,
      ops = [],
      done = { work: { ...(crush ? { crush: -crush } : {}), ...(knead ? { knead: -knead } : {}) } };
    if (crush) done.fine = crush / kg;
    const wet = (o.s.wet ?? 0) * things.sips(o.k),
      /* 잘아져 틈이 달라져도 머금은 물은 그대로다 */ damp = (kg) => ({ wet: Math.min(1, kg / Math.max(1e-9, things.sips(o.k, done.fine))) - (o.s.wet ?? 0) });
    if (!knead || !K.flows) return [['things.turn', o.k, { ...done, ...(wet ? damp(wet) : {}) }]];
    const sea = things.of(from.bath(o.k)?.sea ?? -1),
      room = o.shape ? Infinity : from.soak.takes(o.k, Infinity).film,
      add = sea ? Math.min(sea.n, room, knead / STIR) : 0,
      took = add > DROP ? (sea.n - add < 10 * DROP ? Math.min(sea.n, room) : add) : 0,
      /* 아직 안 먹은 물이 곁에 고여 있으면 그만큼 묽다 */ s = things.soaked(o.k, sea?.n ?? 0),
      p = pasty(s),
      was = o.s.knit ?? 0,
      J = Math.max(0, knead - took * STIR) / (KNEAD * kg),
      /* 물이 안 맞으면 붙었던 것도 풀린다 */ knit = !(m.glue > 0) ? 0 : p > 0 ? Math.min(1, was + J * p) : Math.max(0, was - J),
      dens = truth.mats[K.mat].dens,
      /* 물까지 섞인 무게와 그 속 */ water = (things.own(o.k) + wet + took) / (1 - (o.s.burnt ?? 0)),
      M = kg * (1 - m.sap) + water,
      up = slump(M / dens, dens, things.stands(o.k, took, knit));
    if (took) ops.push(['things.lose', sea.k, took, sea.at]);
    const lump = up.up >= 1,
      b = o.shape?.[0],
      /* 거의 그대로인 덩이는 그대로 둔다 */ still = o.shape && lump && took + wet < EVEN * kg && Math.abs(2 * b.h[1] - up.h) < EVEN * up.h;
    if (still || (!o.shape && !lump)) return [...ops, ['things.turn', o.k, { ...done, ...(knit !== was ? { knit: knit - was } : {}), ...(took || wet ? damp(wet + took) : {}) }]];
    /* 덩이가 되거나 풀렸다. 먹은 물은 이제 제 속이다 */ const of = Object.fromEntries(Object.entries(things.made(o)).map(([n, x]) => [n, n === WATER ? water / M : (x * kg) / M]));
    if (water > 0 && of[WATER] === undefined) of[WATER] = water / M;
    const { work, wet: _, sere: __, ...rest } = o.s,
      { crush: a, knead: c, ...other } = work;
    void a;
    void c;
    void _;
    void __;
    ops.push(['things.lose', o.k, o.n, o.at], ['things.gain', { kind: o.kind, n: lump ? 1 : M, s: { ...rest, ...(knit > 0 ? { knit } : {}), ...(Object.keys(other).length ? { work: other } : {}) }, of, ...(lump ? { shape: [{ block: [0, up.h / 2, 0], h: [up.w / 2, up.h / 2, up.w / 2], fill: 1 }] } : {}), ...(o.marks ? { marks: o.marks } : {}) }, o.at]);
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
