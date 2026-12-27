// 타는 것은 난 열만큼 준다. 불꽃이 다하면 숯이 남아 오래 타고, 다 타면 재가 된다. 비와 물이 열을 앗아 가면 꺼진다
// 셋보다 많은 함수를 제출하는 까닭: 다 탄 것이 재로 바뀌고 이어짐이 풀리고 불이 꺼지는 것은 한 일이라 하나만 되고 하나는 안 될 수 없다
import { heap } from '../0-kernel/shape.js';
export const needs = {
  read: ['things.of', 'things.at', 'things.dry', 'things.form', 'things.near', 'things.still', 'things.kept', 'fire.all', 'fire.of', 'time.now', 'sky.rain', 'ground.level', 'joins.of', 'from.burn', 'from.rain'],
  submit: ['things.turn', 'things.lose', 'things.gain', 'things.shape', 'joins.untie', 'fire.turn', 'fire.out', 'fire.damp'],
  on: ['fire.damp', 'fire.light'],
};
// 다 타고 재로 남는 몫(옛 화로: 장작 하나에 재 0.15kg) · 숯의 열(J/kg, 재질표의 숯) · 드러난 숯 1벌이 타는 동안(초, 재질표의 숯 110분) · 재에 묻히면 이만큼 오래 · 화덕의 돌이 열을 가두어 늘려 주는 만큼. 묻힌 집 화로의 불씨가 열 시간쯤 가게 맞췄다(옛 엔진)
const ASH = 0.1,
  COAL = 29e6,
  LAST = 6600,
  COVER = 4,
  KEEP = 0.55,
  /* 덮은 것으로 치는 재나 흙의 양(kg)과 거리(m). 잠정 */ BURY = 0.2,
  NEAR = 0.22,
  /* 물 1kg이 김이 되며 앗아 가는 열(J) · 불이 스스로 메우는 몫 · 이만큼 못 메우면 꺼진다(초). 비가 떨어지는 넓이(㎡). 옛 엔진의 값 */ STEAM = 2.3e6,
  HOLD = 0.3,
  OUT = 180,
  WIDE = 0.3,
  /* 불꽃과 숯불의 온도(도) */ FLAME = 800,
  EMBER = 600;
export const make = (read, submit, truth, known) => {
  const { things, fire, time, sky, ground, joins, from } = read,
    { kinds } = known;
  const mat = (o) => truth.mats[kinds[o.kind].mat],
    earth = (o) => kinds[o.kind].flows && mat(o).earth;
  // 재나 흙이 그 위를 덮고 있나
  const buried = (o, p) => things.near(p, NEAR, time.now()).some((q) => q.k !== o.k && earth(q) && q.n >= BURY && things.still(q.k) && Math.abs(things.at(q.k, 0).p[1] - p[1]) < NEAR);
  const drowned = (p) => {
    const y = ground.level(p[0], p[2]);
    return y !== null && y > p[1];
  };
  // 불이 꺼진다. wet 물에 꺼졌다: 식는다
  const out = (f, wet) => submit([['fire.out', f.k], ...(wet && things.of(f.k)?.s.heat > 90 ? [['things.turn', f.k, { heat: 90 - things.of(f.k).s.heat }]] : [])], f.k);
  // 다 탔다: 남은 것은 재다
  const ends = (f, o, p) => {
    const kg = things.dry(o.k),
      ops = joins.of(o.k).map((j) => ['joins.untie', j.i]);
    ops.push(['fire.out', o.k], ['things.lose', o.k, o.n, o.at, truth.why.burn]);
    if (truth.ash && kg > 0.01) ops.push(['things.gain', { kind: truth.ash, n: kg }, things.still(o.k) ? o.at : { p }, truth.why.burn]);
    submit(ops, o.k);
  };
  // 숯만 남으면 무너져 낮은 무더기가 된다. 이어져 선 것과 손에 든 것은 그 모양 그대로다
  const slump = (o) => {
    if (joins.of(o.k).length || !things.still(o.k) || things.kept(o.k).length) return [];
    const m = mat(o),
      f = things.form(o.k),
      h = heap((f.kg * o.n * m.char) / 300 / o.n);
    return [['things.shape', o.k, [{ ...h, fill: f.kg / (8 * h.h[0] * h.h[1] * h.h[2] * m.dens) }]]];
  };
  const minute = (T) => {
    const L = from.burn.fires(),
      /* 화덕마다 넣은 것이 모두 함께 타려면 드는 바람. 돌이 막아 그만큼은 못 탄다 */ want = new Map(),
      free = new Map();
    for (const f of fire.all()) if (!things.of(f.k)) submit([['fire.out', f.k]], f.k);
    for (const f of L) {
      const o = things.of(f.k),
        m = mat(o),
        kg0 = things.dry(f.k) / (1 - (o.s.burnt ?? 0)),
        coal = Math.max(0, (((m.char ?? 0) - ASH) * COAL) / m.heat);
      if ((o.s.burnt ?? 0) < 1 - (m.char ?? 0) - 1e-9) {
        /* 큰 것일수록 오래 탄다 */ const W = (kg0 * m.heat * (1 - Math.min(0.9, coal))) / (m.last * (0.6 + 0.4 * Math.min(4, kg0)) * 60);
        free.set(f.k, W);
        if (f.home) want.set(f.home.k, (want.get(f.home.k) ?? 0) + W);
      }
    }
    for (const f of L) {
      const o = things.of(f.k),
        m = mat(o),
        was = o.s.burnt ?? 0,
        kg0 = things.dry(f.k) / (1 - was),
        char = m.char ?? 0,
        p = f.p;
      if (drowned(p)) {
        out(f, 1);
        continue;
      }
      /* 비가 앗아 가는 열 */ const rain = sky.rain() ? from.rain.at([p[0], p[1] + 0.3, p[2]]) : 0,
        /* 메운 만큼 도로 준다 */ J = (((sky.rain() * rain * WIDE) / 3600) * STEAM - HOLD * f.W) * T;
      if (J > 0 || f.damp > 0) submit([['fire.damp', f.k, J]], f.k);
      if (!fire.of(f.k) || fire.of(f.k).damp > Math.max(1, f.W) * OUT) continue;
      let W, d;
      if (free.has(f.k)) {
        W = free.get(f.k) * (f.home ? Math.min(1, f.home.W / want.get(f.home.k)) : 1);
        const coal = Math.min(0.9, Math.max(0, ((char - ASH) * COAL) / m.heat));
        d = Math.min((W * T * (1 - char)) / (kg0 * m.heat * (1 - coal)), 1 - char - was);
      } else {
        const deep = buried(o, p) ? 1 : 0,
          sec = LAST * (deep ? COVER : 1) * (f.home ? 1 + KEEP * (1 - f.home.guard) : 1);
        W = (kg0 * Math.max(0, char - ASH) * COAL) / sec;
        d = (T / sec) * Math.max(0, char - ASH);
        if (deep !== (f.buried ?? 0)) submit([['fire.turn', f.k, { buried: deep }]], f.k);
      }
      if (was + d >= 1 - ASH - 1e-6 || d <= 0) {
        ends(f, o, p);
        continue;
      }
      const ember = was + d >= 1 - char - 1e-9 ? 1 : 0,
        hot = (ember ? EMBER : FLAME) - (o.s.heat ?? 0),
        ops = [['things.turn', f.k, { burnt: d, ...(Math.abs(hot) > 1 ? { heat: hot } : {}) }, truth.why.burn]];
      if (Math.abs(W - f.W) > 1 || ember !== (f.ember ?? 0)) ops.push(['fire.turn', f.k, { W: Math.round(W), ember }]);
      if (ember && !f.ember) ops.push(...slump(o));
      submit(ops, f.k);
    }
  };
  return {
    // 분마다는 때(초)를, 불에 물이 닿은 초에는 바뀐 것을 받는다
    run: (T, names) => {
      if (typeof T === 'number') return minute(T);
      for (const k of names.get('fire.damp') ?? []) {
        const f = fire.of(k);
        if (f && f.damp > Math.max(1, f.W) * OUT) out(f, 1);
      }
      /* 갓 붙은 불의 세기는 그 초부터 있다 */ for (const k of names.get('fire.light') ?? []) {
        const f = fire.of(k),
          o = f && things.of(k);
        if (!o || f.W) continue;
        const m = mat(o),
          b = o.s.burnt ?? 0,
          kg0 = things.dry(k) / (1 - b),
          ember = b >= 1 - (m.char ?? 0) - 1e-9 ? 1 : 0;
        submit([['fire.turn', k, { ember, W: Math.round(ember ? (kg0 * Math.max(0, (m.char ?? 0) - ASH) * COAL) / LAST : (kg0 * m.heat) / (m.last * (0.6 + 0.4 * Math.min(4, kg0)) * 60)) }]], k);
      }
    },
  };
};
