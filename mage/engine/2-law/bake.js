// 뜨거움과 볕이 하는 일. 뜨거운 데 있던 만큼 익고, 지나치면 타고, 물은 졸아든다. 볕과 바람을 받은 만큼 마른 것이 된다
export const needs = {
  read: ['things.all', 'things.of', 'things.at', 'things.kg', 'things.still', 'time.now', 'sky.light', 'sky.rain', 'sky.wind', 'from.turns', 'from.covers'],
  submit: ['things.lose', 'things.gain', 'things.turn', 'news.put'],
};
// 이만큼 뜨거우면 겉이 탄다(도). 빵 껍질이 갈색이 되는 데서 스무남은 도 위. 물이 끓는 데(도). 잠정
const SEAR = 160,
  BOIL = 95,
  /* 다 탄 것에서 남는 재의 몫 */ ASH = 0.06,
  /* 볕을 세는 간격(초) */ AIR = 600;
// 볕과 바람이 드는 만큼 0 ~ 1.3. 덮인 데와 밤에는 조금만. 옛 matter 의 값(맑은 낮의 한데가 1)
export const airy = (light, lid, rain, wind) => (rain > 0 && lid < 1 ? 0 : Math.min(1.3, (0.15 + 0.85 * light * (1 - lid)) * (wind > 6 ? 1.3 : 1)));
export const make = (read, submit, truth) => {
  const { things, time, sky, from } = read,
    { turns } = from,
    dries = new Set(turns.kinds('air'));
  const event = (L, to, t, how) => ['news.put', { t, kind: 'event', p: things.at(L[0].k, t).p, what: { like: to, was: [...new Set(L.map((o) => o.kind))], how }, loud: 0.02 }];
  return {
    run: (T) => {
      const t = time.now(),
        gone = new Set();
      /* 먼저 있던 것이 다 탄 뒤에 익은 것이 바뀐다. 바뀌며 한 무더기가 되므로, 섞어 하면 번호의 차례가 탄 만큼을 가른다 */ const hot = things.all().filter((o) => (o.s.heat ?? 0) >= 60).map((o) => [o.k, !!turns.match(o.k, 'heat')]);
      for (const [k] of [...hot.filter((x) => !x[1]), ...hot.filter((x) => x[1])]) {
        /* 앞의 것이 없어지며 이것이 옮겨졌거나 합쳐졌을 수 있다. 지금 것을 본다 */ const o = things.of(k),
          m = o && !gone.has(k) && turns.match(k, 'heat');
        if (!o || gone.has(k)) continue;
        const h = o.s.heat,
          C = truth.kinds[o.kind]?.chars;
        if (m) {
          for (const x of m.L) gone.add(x.k);
          /* 새로 넣은 것은 처음부터 익는다: 섞인 것 모두의 평균이 다 차야 된다 */ const d = T / m.r.sec,
            done = m.L.reduce((s, x) => s + (x.s.done ?? 0) * things.kg(x.k), 0) / m.kg + d;
          if (done < 1 - 1e-9) submit(m.L.map((x) => ['things.turn', x.k, { done: d }]), o.k);
          else submit([...turns.into(m), event(m.L, Object.keys(m.r.to)[0], t, 'fire')], o.k);
          continue;
        }
        if (!C) continue;
        gone.add(o.k);
        if (C.to === null) {
          /* 물은 김이 되어 졸아든다. 옛 자료: 한 되(1kg)가 아흔 분 */ if (h >= BOIL) submit([['things.lose', o.k, Math.min(o.n, T / C.sec), o.at, truth.why.steam]], o.k);
          continue;
        }
        if (h < SEAR) continue;
        const d = T / C.sec,
          was = o.s.burnt ?? 0;
        if (was + d < 1 - 1e-9) submit([['things.turn', o.k, { burnt: d }]], o.k);
        else {
          const kg = things.kg(o.k);
          submit([['things.lose', o.k, o.n * (1 - ASH), o.at, truth.why.burnt], ['things.lose', o.k, o.n * ASH, o.at], ['things.gain', { kind: C.to, n: kg * ASH, s: {} }, o.at], event([o], C.to, t, 'fire')], o.k);
        }
      }
      if (t % AIR || !dries.size) return;
      for (const { k } of things.all()) {
        const o = things.of(k);
        if (!o || !dries.has(o.kind) || !things.still(o.k) || o.at.twig !== undefined) continue;
        const m = turns.match(o.k, 'air');
        if (!m) continue;
        const p = things.at(o.k, t).p,
          d = (AIR / m.r.air) * airy(sky.light(t), from.covers([p[0], p[1] + 0.2, p[2]]), sky.rain(), sky.wind());
        /* 그늘에 두면 마르기보다 먼저 상한다 */ if (d <= 0) continue;
        if ((o.s.aired ?? 0) + d < 1 - 1e-9) submit([['things.turn', o.k, { aired: d }]], o.k);
        else submit([...turns.into(m), event([o], Object.keys(m.r.to)[0], t, 'sun')], o.k);
      }
    },
  };
};
