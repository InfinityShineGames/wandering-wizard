// 땅 하나로 세계를 세운다. 번호를 매기고, 놓인 것마다 무엇 위에 놓였는지를 정하고, 사람의 몸을 놓는다
import { number } from '../0-kernel/rand.js';
import { bodyShape, BLADDER, BOWEL, LADEN } from '../0-kernel/body.js';
import { born as bodied } from '../0-kernel/flesh.js';
import { STOOL } from '../0-kernel/stuff.js';
import { warmed } from '../0-kernel/blood.js';
import { facing } from '../0-kernel/shape.js';
import { layer } from '../1-world/2-from/smears.js';
import { wire } from './wire.js';
import { make as clockOf } from './clock.js';
import { make as mindOf } from '../2-mind/mind.js';
import { make as firstOf } from './first.js';
import { make as grownOf } from './grown.js';
import { make as blood } from './blood.js';
import { DUNG, ROOT } from '../0-kernel/soil.js';
/* 몸에 처음 든 똥이 균에게 삭은 몫. 잠정 */ const RIPE = 0.5;
/* 온 땅은 이만큼(초)까지만 그냥 살린다. 그보다 오래는 한 시간마다 저장하고 탈이 나면 서는 tools/village.mjs 로만 돌린다(사용자 지시 2026-12-27) */ const LONG = 26 * 3600;
export const build = (land, { seed = 1, strict = false, people, minds: brains, saved, salt = 0, slots = 0 } = {}) => {
  const { known, truth } = land,
    W = wire(land, { seed, strict }),
    { own, sub, from } = W,
    T = own.things,
    minds = new Map();
  const mind = brains ?? mindOf(known);
  // 마음 하나를 쥔 것. 마음의 값은 여기 있고, 마음의 함수는 값만 받는다
  const hold = (k, m) => {
    let now = m;
    minds.set(k, { receive: (v) => mind.receive(now, v), judge: () => mind.judge(now), save: () => now, load: (x) => (now = x) });
  };
  if (saved) {
    for (const k in own) if (saved.own[k] !== undefined) own[k].load(saved.own[k]);
    for (const [k, m] of saved.minds) hold(k, structuredClone(m));
  } else {
    const start = truth.start ?? 0,
      /* salt 는 시험이 번호를 모두 새로 매겨 볼 때만 쓴다 */ no = known.first.map((_, i) => number(salt, '처음', i)),
      grown = (known.plants ?? []).map((_, i) => number(0, '포기', i)),
      spot = (a) => (a.in !== undefined ? { in: no[a.in] } : a.hung !== undefined ? { ...a, hung: no[a.hung] } : a.twig !== undefined ? { ...a, twig: grown[a.twig] } : a);
    own.time.do.step(start);
    known.first.forEach((o, i) => T.do.gain({ kind: o.kind, n: o.n ?? 1, s: truth.first?.[i]?.s ?? {}, of: truth.first?.[i]?.of, shape: o.shape, marks: o.marks }, spot(o.at), no[i]));
    (known.joins ?? []).forEach((j, i) => own.joins.do.tie({ ...j, a: no[j.a], b: j.b === null ? 0 : no[j.b], .../* 감은 끈은 끝을 무는 힘(N), 끼우고 붙인 것은 얼마나 단단한가(0 ~ 1) */ (j.by.k !== undefined ? { by: { ...j.by, k: no[j.by.k], ...(truth.joins?.[i] === undefined ? {} : { pull: truth.joins[i] }) } } : { firm: truth.joins?.[i] ?? 1 }) }, number(0, '이음', i)));
    const G = grownOf(land, no);
    G.plants.forEach((o, i) => own.growth.do.sow(o, grown[i]));
    /* 처음부터 여윈 밭 */ for (const [p, v] of G.tired) own.ground.do.feed(p[0], p[2], ROOT, -v * DUNG);
    G.spots.forEach((o, i) => own.growth.do.sow(o, number(0, '나는 데', i)));
    /* 이어진 것은 땅에서 잰다. 그냥 얹힌 것은 받치는 것에서 잰다 */ const seats = [];
    for (const k of no) {
      const o = T.read.of(k);
      if (!o?.at.p || o.at.hung !== undefined || o.at.twig !== undefined || own.joins.read.of(k).length) continue;
      const w = T.read.at(k, start),
        b = from.base(k, w.p, w.q);
      if (b) seats.push([k, b]);
    }
    for (const [k, b] of seats) {
      const w = T.read.at(k, start);
      T.do.move(k, T.read.of(k).n, null, T.read.seat(b, w.p, w.q, start), 0);
    }
    /* 처음부터 살아 있던 불씨는 벌써 붉다(600도쯤). 첫 분에 제 저울의 온도로 간다 */ for (const e of truth.embers ?? [])
      if (e.of !== undefined) {
        const k = no[e.of];
        T.do.turn(k, { heat: 600 - T.read.of(k).s.heat });
        own.fire.do.light({ k, t: start, ember: 1, W: 0 });
      }
    const LAND = truth.people ?? [],
      /* 누구인지는 열쇠로 안다. 차례를 바꾸거나 몇만 골라 세워도 제 얼굴과 제 부모다 */ FACE = new Map(LAND.map((q, i) => [q.key, q.face ?? i])),
      Q = (people ?? LAND).map((q, i) => ({ ...q, face: q.face ?? FACE.get(q.key) ?? i })),
      B = blood(Q, known.faces, LAND),
      /* 타고난 것은 몸에 있고, 그 몸에서 드러난 것이 태어날 때 마음에 한 번 건네진다 */ L = Q.map((q, i) => ({ ...q, ...B[i] }));
    L.forEach((q, i) => {
      const k = number(salt, '몸', q.key),
        bed = q.at.bed === undefined ? null : no[q.at.bed],
        pose = q.at.pose ?? (bed ? 'lie' : 'stand'),
        sex = q.sex ?? known.faces?.[q.face ?? i]?.sex,
        age = q.age ?? known.faces?.[q.face ?? i]?.age ?? 30,
        flesh = bodied(truth.mats[known.kinds[known.body].mat].of, from.flesh.lives(), { kg: q.kg, tall: q.tall, age, sex, hunger: q.body.hunger, thirst: q.body.thirst });
      own.bodies.do.add({
        k,
        key: q.key,
        face: q.face ?? i,
        voice: q.face ?? i,
        sex,
        age,
        tall: q.tall,
        strong: q.strong / 12,
        /* 성한 때의 살(kg). 힘은 여기에 견준다 */ meat: q.kg * flesh[from.flesh.lives().meat],
        g: { tired: q.body.tired, sleepy: q.body.sleepy, sore: q.body.sore ?? 0 },
        sick: q.body.sick ?? 0,
        skill: q.skill ?? {},
        genes: q.genes,
        asleep: q.at.asleep ? start - (q.at.slept ?? 0) || 1 : 0,
        wokeAt: q.at.asleep ? 0 : start,
        sawAt: start - 240,
      });
      const rho = truth.mats[known.kinds[known.body].mat].dens;
      let at;
      if (bed) {
        const w = T.read.at(bed, start),
          f = from.floors(w.p[0], w.p[2])[0],
          y = from.floors(w.p[0], w.p[2]).find((s) => s.k === bed)?.y ?? f.y;
        at = T.read.seat(bed, [w.p[0], y, w.p[2]], w.q, start);
      } else {
        /* 두 수로 적으면 [x, z]이고 그 데의 면에 선다 */ const [x, h, z] = q.at.p.length === 2 ? [q.at.p[0], undefined, q.at.p[1]] : q.at.p;
        at = { p: [x, h ?? from.floors(x, z)[0].y, z], q: facing(...(q.at.dir ?? [0, 1])) };
      }
      const [heat, core] = warmed(-(q.body.cold ?? 0) + (q.body.heat ?? 0));
      T.do.gain({ kind: known.body, n: 1, shape: bodyShape(pose, q.tall, q.kg, rho), of: flesh, s: { heat, core } }, at, k);
      if (q.body.dirt > 0) T.do.gain({ kind: Object.keys(known.kinds).find((n) => known.kinds[n].flows && known.kinds[n].mat === truth.ground.mat), n: layer(q.body.dirt) * T.read.form(k).skin, s: { heat } }, { smear: k }, number(k, '때', 0));
      /* 여느 몸의 큰창자는 비어 있지 않다. 균은 거기 든 것에 산다. 거의 다 삭은 것으로 친다 */ const m = T.read.mix(truth.dung),
        solid = 1 - m.sap - RIPE * m.wanes,
        dung = (kg, low, i) => T.do.gain({ kind: truth.dung, n: kg / (STOOL * solid), s: { rot: RIPE, sere: 1 - ((STOOL - 1) * solid) / m.sap, heat: core } }, { gut: k, low }, number(k, '볼일', i));
      dung(LADEN * q.kg, 2, 2);
      /* 벌써 찬 볼일: 방광도 창자도 그만큼씩 */ if (q.body.gut > 0) {
        const part = Math.sqrt(q.body.gut / 100) * q.kg;
        dung(part * BOWEL.most * (truth.mats[known.kinds[truth.dung].mat].dens / 1000), 1, 0);
        T.do.gain({ kind: truth.urine, n: part * BLADDER, s: { heat: core } }, { gut: k, low: 1 }, number(k, '볼일', 1));
      }
      /* 입고 온 것 */ (q.clad ?? []).forEach((o, j) => T.do.gain({ kind: o.kind, n: o.n ?? 1, s: o.s ?? {} }, { worn: k, i: j }, number(k, '입고 온 것', j)));
      /* 들고 온 것 */ (q.hand ?? []).forEach((o, j) => T.do.gain({ kind: o.kind, n: o.n ?? 1, s: o.s ?? {} }, { hand: [k], i: j }, number(k, '들고 온 것', j)));
    });
    sub.moves();
    const born = firstOf({ known, truth, own, from, mind });
    L.forEach((q, i) => hold(number(salt, '몸', q.key), brains ? brains.born(q, i) : born(q, i)));
  }
  const C = clockOf(W, minds, { strict });
  C.again();
  /* 처음에 놓은 것도 놓은 것이다. 허공에 놓였으면 떨어진다 */ if (!saved) {
    sub.placed(T.read.all().filter((o) => o.at.p).map((o) => o.k));
    C.react();
  }
  let lived = 0;
  return {
    ...C,
    run: (sec) => {
      lived += sec;
      if (known.name && !slots && lived > LONG) throw new Error('온 땅을 하루 넘게 살리는 길은 tools/village.mjs 하나다. 한 시간마다 저장하고 탈이 나면 선다');
      return C.run(sec);
    },
    // 저장. 외운 값과 기록은 넣지 않는다
    save: () => ({ own: Object.fromEntries(Object.entries(own).map(([k, o]) => [k, o.save()])), minds: [...minds].map(([k, m]) => [k, m.save()]) }),
    // 시험과 도구만 쓴다. 상태를 손으로 놓는 하나뿐인 길
    bench: { own, sub, from, minds, sense: W.sense },
  };
};
