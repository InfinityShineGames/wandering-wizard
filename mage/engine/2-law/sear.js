// 살이 덴다. 산 몸도 숨진 몸도 같다. 멀리서 쬐는 열은 입은 것이 두께만큼 가리고, 닿은 뜨거운 것은 살과 만나는 데의 온도만큼 데게 한다. 옷에 붙은 불은 몸을 빼서 피할 수 없다
import { FATAL, illOf, vital } from '../0-kernel/harm.js';
import { depth, meet, touching, sum } from '../0-kernel/heat.js';
export const needs = {
  read: ['things.of', 'things.at', 'things.dry', 'things.form', 'things.held', 'things.worn', 'things.back', 'things.gut', 'things.hot', 'bodies.all', 'fire.of', 'time.now', 'sky.air', 'from.burn', 'from.cloak', 'from.bonds'],
  submit: ['bodies.hurt', 'bodies.ail', 'bodies.feel', 'bodies.wake', 'bodies.die'],
};
// 살이 데기 시작하는 열(W/㎡) · 데는 만큼을 세는 바탕. 맨살의 아픔 문턱이 2kW 안팎이다. 옛 엔진의 값
const BURN = 2600,
  PAIN = 2000,
  /* 1kW 넘는 분마다 데는 몫(%) · 깨어 움직일 수 있으면 몇 초 만에 몸을 뺀다. 옛 엔진의 값 */ DEEP = 2.2,
  FREE = 0.25,
  /* 1분 닿아 데는 온도(Moritz · Henriques 1947) · 1도 넘을 때마다 한 분에 데는 몫(%, 잠정) · 살 겉의 온도(도) */ SCALD = 52,
  EACH = 0.5,
  SKIN = 33,
  /* 손 하나의 너비(m) · 타는 것의 열 가운데 안쪽 살로 가는 몫 */ PALM = 0.1,
  IN = 0.5;
export const make = (read, submit) => {
  const { things, bodies, fire, time, sky, from } = read;
  // 닿은 것이 살 겉을 데우는 온도
  const FLESH = { lead: 0.4, dens: 1000, c: 3500 },
    meets = (o, T) => meet(from.cloak.of(o), T, FLESH, SKIN);
  const one = (O, b, T, t) => {
    const m = T / 60,
      p = things.at(b.k, t).p,
      f = things.form(b.k),
      air = sky.air(t),
      A = from.burn.rind(b.k).A,
      { q } = from.burn.warmth([p[0], p[1] + (f.hi[1] - f.lo[1]) / 2, p[2]], 0.2, b.k),
      free = b.alive && !b.asleep && b.sick < 66 ? FREE : 1,
      on = [...things.worn(b.k), ...things.back(b.k)],
      got = { body: [], arm: [], head: [] },
      sear = (where, v, k) => {
        if (v > BURN) got[where].push(DEEP * ((v - PAIN) / 1000) * k * m);
      },
      scald = (where, C, k) => {
        if (C > SCALD) got[where].push(Math.min(20, EACH * (C - SCALD)) * k * m);
      };
    /* 옷은 몸통을 가리고 팔과 손은 드러나 있다 */ sear('body', q * touching(sum(things.worn(b.k).map((o) => ((c) => things.dry(o.k) / (c.dens * A) / c.lead)(from.cloak.of(o))))), free);
    sear('arm', q, free);
    for (const o of on) {
      const x = fire.of(o.k);
      if (x) for (const w of ['body', 'arm']) sear(w, (IN * x.W) / (A / 2), 1);
      else scald('body', meets(o, o.s.heat ?? air), 1);
    }
    for (const o of things.held(b.k)) {
      const x = fire.of(o.k),
        c = from.cloak.of(o),
        half = things.form(o.k).wide / 2;
      /* 긴 것은 식은 쪽을 쥔다. 열이 손까지 온 만큼 뜨겁다 */ if (x) sear('arm', (0.3 * x.W) / (12.57 * Math.max(0.0025, half * half)), free);
      const R = depth(c.lead, c.dens, c.c);
      scald('arm', meets(o, air + ((o.s.heat ?? air) - air) * (R / (R + Math.max(0, half - PALM)))), free);
    }
    /* 뜨거운 것에 닿아 앉거나 누웠다. 닿은 넓이만큼만 덴다. 삼킨 것은 입과 목을 지난다 */ for (const x of from.bonds.of(b.k)) scald('body', meets(things.of(x.k), things.of(x.k).s.heat ?? air), free * Math.min(1, (4 * x.S) / A));
    if (b.alive) for (const o of things.gut(b.k)) scald('head', meets(o, o.s.heat ?? air), 1);
    const hurt = { body: sum(got.body), arm: sum(got.arm), head: sum(got.head) };
    if (!(hurt.body + hurt.arm + hurt.head > 0)) return;
    /* 덴 것도 맞은 것과 같은 상처다: 넓게 데면 앓고, 온몸이 데면 숨진다 */ const W = Object.fromEntries(Object.entries(b.wounds).map(([n, v]) => [n, v / 100]));
    for (const w in hurt)
      if (hurt[w] > 0) {
        O.push(['bodies.hurt', b.k, w, hurt[w]]);
        W[w] = Math.min(1, (W[w] ?? 0) + hurt[w] / 100);
      }
    if (!b.alive) return;
    if (vital(W) > FATAL) return void O.push(['bodies.die', b.k, t, 'body']);
    if (illOf(W) > b.sick) O.push(['bodies.ail', b.k, illOf(W) - b.sick]);
    /* 덴 것은 아프다. 데는 동안 때마다 느낀다 */ O.push(['bodies.feel', b.k, { what: 'sear', n: Math.round((hurt.body + hurt.arm + hurt.head) * 10) / 10 }]);
    if (b.asleep) O.push(['bodies.wake', b.k, t]);
  };
  return {
    run: (T) => {
      /* 뜨거운 것이 없으면 셀 것이 없다 */ if (!from.burn.fires().length && !things.hot().length) return;
      const O = [],
        t = time.now();
      for (const b of bodies.all()) one(O, b, T, t);
      if (O.length) submit(O, 0);
    },
  };
};
