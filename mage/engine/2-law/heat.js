// 열이 옮겨 간다. 뜨거운 것에서 그 곁의 것으로, 그릇에서 속의 것으로. 놓였든 입었든 쥐었든 졌든 담겼든 같다
// 젖은 것은 마르고, 생것은 품은 물이 빠지고, 끓는 것은 졸고, 붙을 만큼 뜨거워지면 불이 옮고, 불을 떠나면 식는다
export const needs = {
  read: ['things.of', 'things.hot', 'things.near', 'things.dry', 'things.kg', 'things.form', 'things.boxes', 'things.in', 'things.kept', 'things.at', 'bodies.of', 'fire.of', 'time.now', 'sky.air', 'ground.level', 'ground.y', 'ground.cellOf', 'ground.midOf', 'from.burn', 'from.cloak'],
  submit: ['things.turn', 'things.lose', 'fire.light', 'ground.bake'],
};
import { level, loses, STEAM } from '../0-kernel/heat.js';
// 불길 속의 가장 뜨거운 온도 · 둘레와 이만큼 안이면 식은 것이다(도) · 젖은 겉은 이보다, 품은 물이 남은 겉은 100도보다 뜨거워지지 않는다 · 이보다 젖으면 불이 안 붙는다. 잠정
const TOP = 900,
  SAME = 2,
  DAMP = 70,
  WET = 0.1,
  /* 이 열이 닿는 데까지 데운다(W/㎡) · 가장 멀리(m) · 이보다 센 불만 땅을 말린다(W). 옛 엔진의 값 */ REACH = 100,
  FAR = 14,
  BAKE = 2500,
  /* 둘레가 데우는 겉은 한쪽이다 */ SIDE = 0.5;
export const make = (read, submit, truth, known) => {
  const { things, bodies, fire, time, sky, ground, from } = read,
    { kinds } = known,
    LIT = new Map();
  const mat = (o) => truth.mats[kinds[o.kind].mat],
    /* 물기가 많아 끓는 것: 물, 국 */ boils = (o) => kinds[o.kind].flows && (mat(o).boils ?? ((truth.kinds[o.kind]?.eat?.L ?? 0) > 0 ? 100 : 0)),
    /* 붙는 온도: 그 재질이 버티는 열을 줄곧 받으면 이르는 데 */ catches = (m) => LIT.get(m) ?? LIT.set(m, level(m.crit, 20)).get(m);
  // 속에 든 것까지 [물건, …]
  const all = (o) => [o, ...things.in(o.k).flatMap(all)];
  // 물 kg 이 이것에서 마른다. 겉의 물이 먼저고, 품은 물이 그다음이다. 남은 kg 을 돌려준다
  const dries = (ops, x, kg) => {
    const m = mat(x),
      full = things.dry(x.k) * (m.sip ?? 0),
      a = Math.min(kg, (x.s.wet ?? 0) * full),
      raw = m.sap ? things.dry(x.k) / (1 - m.sap * (x.s.sere ?? 0)) : 0,
      b = raw ? Math.min(kg - a, raw * m.sap * (1 - (x.s.sere ?? 0))) : 0,
      d = { ...(a > 1e-9 ? { wet: -a / full } : {}), ...(b > 1e-9 ? { sere: b / (raw * m.sap) } : {}) };
    if (a + b > 1e-9) ops.push(['things.turn', x.k, d, truth.why.air]);
    return kg - a - b;
  };
  // 품은 물이 껍질만큼은 빠졌나
  const sere = (x, skin) => !mat(x).sap || (x.s.sere ?? 0) * things.dry(x.k) >= Math.min(things.dry(x.k), skin) * 0.98;
  const one = (O, o, T, air) => {
    const t = time.now(),
      f = things.form(o.k),
      h = o.at.worn ?? o.at.back ?? o.k,
      p = things.at(h, t).p,
      { q, by } = from.burn.warmth(p, things.form(h).reach, h, things.boxes(h, t)),
      L = all(o),
      was = o.s.heat ?? air,
      env = Math.min(TOP, level(q, air));
    /* 둘레만큼 식었고 데울 것도 없다 */ if (env - air < SAME && Math.abs(was - air) < SAME) return void O.push(...L.filter((x) => x.s.heat !== undefined).map((x) => ['things.turn', x.k, { heat: -x.s.heat }]));
    const { A, C: C0, kg: skin } = from.burn.rind(o.k),
      C = L.slice(1).reduce((s, x) => s + things.dry(x.k) * (mat(x).c ?? 1000) + (things.kg(x.k) - things.dry(x.k)) * 4190, C0),
      /* 두 온도 사이에서 1도에 드나드는 열 */ k = (T * A * (Math.abs(env - was) < 1 ? 15 : (loses(env, air) - loses(was, air)) / (env - was))) / Math.max(1, C),
      ops = [],
      soup = L.filter((x) => boils(x)),
      damp = L.filter((x) => x.s.wet > 1e-6 || !sere(x, skin));
    let now = (was + k * env) / (1 + k);
    /* 물기가 남은 동안 넘치는 열은 김이 된다 */ if (soup.length) {
      const top = Math.min(...soup.map(boils));
      if (now > top) {
        let kg = Math.max(0, T * A * (q - loses(top, air)) - C * Math.max(0, top - was)) / STEAM;
        now = top;
        for (const x of soup) {
          const n = Math.min(x.n, kg);
          if (n > 1e-9) ops.push(['things.lose', x.k, n, x.at, truth.why.air]);
          kg -= n;
        }
      }
    } else if (damp.length && (q > 0 || was > 100)) {
      let kg = (q * A * SIDE * T + C0 * Math.max(0, was - 100)) / STEAM;
      for (const x of damp) kg = dries(ops, x, kg);
      if (o.s.wet > WET) now = Math.min(now, Math.max(Math.min(was, 100), DAMP));
      else if (!sere(o, skin)) now = Math.min(now, 100);
    }
    const gone = new Set(ops.filter((x) => x[0] === 'things.lose' && x[2] >= things.of(x[1]).n - 1e-9).map((x) => x[1]));
    for (const x of L) {
      if (gone.has(x.k)) continue;
      const d = (now - air < SAME ? 0 : now) - (x.s.heat ?? 0),
        m = mat(x);
      if (Math.abs(d) > 0.05) ops.push(['things.turn', x.k, { heat: d }]);
      /* 붙을 만큼 뜨거워졌나 */ if (!m.crit || !by || (x.s.wet ?? 0) > WET || now < catches(m) || !sere(x, skin)) continue;
      const y = ground.level(p[0], p[2]);
      if (y === null || y <= things.boxes(x.k, t)[0].c[1]) ops.push(['fire.light', { k: x.k, t, from: by }]);
    }
    O.push(...ops);
  };
  // 불을 쬔 몸이 마른다
  const body = (O, o, T) => {
    const p = things.at(o.k, time.now()).p,
      { q } = from.burn.warmth([p[0], p[1] + things.form(o.k).hi[1] / 2, p[2]], 0.2, o.k);
    if (q > 0 && o.s.wet > 1e-6) dries(O, o, (q * from.burn.rind(o.k).A * SIDE * T) / STEAM);
  };
  return {
    run: (T) => {
      const F = [...from.burn.fires(), ...from.burn.hots()],
        t = time.now(),
        air = sky.air(t),
        O = [],
        S = new Set(things.hot()),
        /* 몸에 딸린 것도, 타는 그릇에 담긴 것도 저마다 데워진다 */ add = (o) => {
          S.add(o.k);
          if (bodies.of(o.k)) for (const x of things.kept(o.k)) x.at.gut === undefined && x.at.on === undefined && add(x);
          else if (fire.of(o.k)) for (const x of things.in(o.k)) S.add(x.k);
        };
      for (const f of F) for (const o of things.near(f.p, Math.min(FAR, Math.max(0.8, Math.sqrt((0.3 * f.W + (f.P ?? 0)) / (12.57 * REACH)))), t)) add(o);
      for (const k of [...S].sort((a, b) => a - b)) {
        let o = things.of(k);
        /* 속의 것은 그릇과 함께 센다. 타는 그릇의 것은 저마다다 */ while (o && o.at.in !== undefined && !fire.of(o.at.in)) o = things.of(o.at.in);
        /* 가지에 달린 것은 그 나무가 세계의 물건이 아닐 수 있어 자리가 없다 */ if (!o || (o.k !== k && S.has(o.k)) || o.at.gut !== undefined || o.at.twig !== undefined || fire.of(o.k)) continue;
        if (bodies.of(o.k)) body(O, o, T);
        else one(O, o, T, air);
      }
      if (O.length) submit(O, 0);
      // 센 불은 그 둘레의 땅과 고인 물을 말린다
      for (const f of F) {
        if (f.W < BAKE) continue;
        const c0 = ground.cellOf(f.p[0], f.p[2]);
        if (c0 < 0 || f.p[1] - (ground.y(f.p[0], f.p[2]) ?? -1e9) > 1.5) continue;
        const N = known.ground.N,
          A = known.ground.C * known.ground.C,
          ops = [];
        for (let i = -2; i <= 2; i++)
          for (let j = -2; j <= 2; j++) {
            const c = c0 + i + j * N;
            if (c < 0 || c >= N * N) continue;
            const [x, z] = ground.midOf(c),
              kg = (from.burn.gives(f, [x, ground.y(x, z) ?? 0, z], 0, 0) * SIDE * A * T) / STEAM;
            if (kg > 1e-4) ops.push(['ground.bake', c, kg]);
          }
        if (ops.length) submit(ops, f.k);
      }
    },
  };
};
