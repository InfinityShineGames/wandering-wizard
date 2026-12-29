// 타는 것은 공기가 드는 만큼 타고, 난 열만큼 준다. 공기가 모자라면 불꽃이 죽고 속으로 타 들어가고, 불꽃이 다하면 숯이 남아 오래 타고, 다 타면 재가 된다
// 불은 그것이 뜨거운 동안만 산다: 덮은 돌과 흙이 뺏는 열, 비와 물이 김이 되며 앗아 가는 열이 타며 되돌아오는 열을 넘으면 식어 꺼진다. 끄는 법은 따로 없다
// 셋보다 많은 함수를 제출하는 까닭: 다 탄 것이 재로 바뀌고 이어짐이 풀리고 불이 꺼지는 것은 한 일이라 하나만 되고 하나는 안 될 수 없다
import { heap } from '../0-kernel/shape.js';
import { sum } from '../0-kernel/heat.js';
import { boil } from '../0-kernel/steam.js';
import { PACK } from '../0-kernel/mash.js';
import { ALIVE, BREATH, COAL, HOT, MOST, TOP } from '../1-world/2-from/burn.js';
export const needs = {
  read: ['things.of', 'things.mix', 'things.leaves', 'things.dry', 'things.sips', 'things.form', 'things.still', 'things.kept', 'fire.all', 'time.now', 'sky.air', 'joins.of', 'from.burn', 'from.mantle', 'from.room', 'from.bath'],
  submit: ['things.turn', 'things.lose', 'things.gain', 'things.shape', 'joins.untie', 'fire.turn', 'fire.out'],
  on: ['fire.light'],
};
// 타는 것에 되돌아오는 몫: 나무 1kg 을 김으로 바꾸는 데 2.2MJ, 그 김이 타며 13MJ
const BACK = 0.17,
  /* 불길이 낸 열 가운데 아직 안 붙은 제 겉이 받는 몫. 세운 나무를 타고 오르는 불길은 붙은 데의 한두 곱절 높이까지 25kW/㎡ 로 데우고, 붙은 데는 170kW/㎡ 를 낸다. 옆으로 번질 때는 이보다 적다. 잠정 */ SELF = 0.3,
  /* 이만큼 잠기면 물이 다 식힌다 */ UNDER = 0.8;
export const make = (read, submit, truth, known) => {
  const { things, fire, time, sky, ground, joins, from } = read,
    mat = (o) => truth.mats[known.kinds[o.kind].mat];
  // 다 탔다: 남은 것은 못 타는 성분 그대로의 재다. 1g도 안 되는 것은 날아간다. 같은 때에 밑의 것이 먼저 없어졌으면 벌써 딴 데 있으므로 지금 있는 데를 다시 본다
  const ends = ({ k }, p) => {
    const o = things.of(k);
    if (!o) return;
    const kg = things.dry(o.k),
      ops = joins.of(o.k).map((j) => ['joins.untie', j.i]);
    ops.push(['fire.out', o.k], ['things.lose', o.k, o.n, o.at, truth.why.burn]);
    if (truth.ash && kg > 1e-3) ops.push(['things.gain', { kind: truth.ash, n: kg, s: { heat: o.s.heat }, ...((of) => (of ? { of } : {}))(things.leaves(o.k)) }, things.still(o.k) ? o.at : { p }, truth.why.burn]);
    submit(ops, o.k);
  };
  // 숯만 남으면 무너져 낮은 무더기가 된다. 이어져 선 것과 손에 든 것은 그 모양 그대로다. 200 은 쌓인 숯의 무게(kg/㎥) 위에 얹힌 것은 무너지는 것을 막지 않고 함께 내려앉는다
  // 막힌 데의 공기에는 양이 있다. 거기 든 불이 모두 함께 쓰고(1㎥ 에 3.6MJ: 공기 1kg 이 3MJ), 틈으로 새것이 든다. 쓴 몫을 돌려준다
  const stales = (f, L, T) => {
    const a = from.room.air(f);
    if (!a) return 0;
    const W = sum(L.filter((x) => a.has(x.p)).map((x) => x.W));
    return Math.min(1, ((f.stale ?? 0) + (T * W) / (a.V * BREATH)) / (1 + (T * a.Q) / a.V));
  };
  const slump = (o) => {
    if (joins.of(o.k).length || !things.still(o.k) || things.kept(o.k).some((x) => x.at.smear === undefined && x.at.on === undefined)) return [];
    const m = mat(o),
      M = things.mix(o),
      f = things.form(o.k),
      h = heap((f.kg * (M.char + M.ash)) / 200);
    return [['things.shape', o.k, [{ ...h, /* 한 단이 여러 개로 갈리는 것은 모양이 단의 것이다 */ fill: (f.kg * (known.kinds[o.kind].per ?? 1)) / (8 * h.h[0] * h.h[1] * h.h[2] * m.dens) }]]];
  };
  // 모두 이 분의 처음을 보고 센 뒤에 함께 낸다: 먼저 센 것이 식은 것을 다음 것이 보면 번호가 샌다
  const minute = (T) => {
    const t = time.now(),
      air = sky.air(t),
      todo = [];
    for (const f of fire.all()) if (!things.of(f.k)) submit([['fire.out', f.k]], f.k);
    const all = from.burn.fires();
    for (const f of all) {
      const o = things.of(f.k),
        m = mat(o),
        { kg, was, char, ash, sap, heat, coal } = from.burn.fuel(o),
        { A, C, film } = from.burn.rind(o.k),
        spreads = f.hot !== undefined,
        /* 번지는 동안 데워지는 것은 겉의 켜다 */ warm = spreads ? film : C,
        { s, l, W, W0, ember, own: gives, on, T: T0 } = from.burn.strength(f),
        u = from.bath(o.k)?.part ?? 0;
      /* 다 탄 것은 마지막 분의 열을 낸 뒤에 재가 된다. 못 타는 것끼리 닿아 있으면 무너지지 않고 제 모양으로 남아 식는다 */ if ((ash < PACK && was >= 1 - ash - 1e-6) || !(kg > 0)) {
        todo.push([null, o, f.p]);
        continue;
      }
      /* 숯만 남은 채로 붙은 것은 먼저 무너져 앉는다 */ if (ember === 2 && f.ember !== 2) {
        todo.push([[['fire.turn', o.k, { W: Math.round(W), ember }], ...slump(o)], o.k]);
        continue;
      }
      if (u > UNDER) {
        todo.push([[['fire.out', o.k], ['things.turn', o.k, { heat: spreads ? 0 : Math.min(0, 100 - T0) }]], o.k]);
        continue;
      }
      /* 물이 앗아 가는 열(W): 겉의 물, 타면서 풀려나는 생것의 물. 떨어지는 비도 겉의 물이 된 것이다(flow) */ const full = things.sips(o.k),
        /* 뜨거운 겉에는 물이 못 머문다: 되돌아오는 열과 겉에 담긴 열이 닿는 만큼 다 김이 된다 */ own = Math.min((o.s.wet ?? 0) * full * on, (BACK * W * T + warm * on * Math.max(0, T0 - 100)) / boil(air)),
        Q = (own / T + (heat ? (W / heat) * sap : 0)) * boil(air),
        /* 되돌아오는 열과 잃는 열의 저울이 이 온도에서 멎는다 */ top0 = ember ? TOP[1] : TOP[0],
        r = Math.max(0, Math.min(MOST, (s * gives - Q / Math.max(1, BACK * W0 * on)) / l)),
        k = (T * HOT * A * l) / Math.max(1, warm),
        now = (T0 + k * (air + (top0 - air) * r)) / (1 + k),
        ops = own > 1e-9 ? [['things.turn', o.k, { wet: -own / full }, truth.why.air]] : [];
      if (now < ALIVE) {
        todo.push([[...ops, ['fire.out', o.k], ...(spreads ? [] : [['things.turn', o.k, { heat: now - T0 }]])], o.k]);
        continue;
      }
      /* 불꽃은 숯이 될 것을 남기고 타고, 숯불은 숯을 태운다 */ const d = Math.min(1 - ash - was, ember === 2 ? (W * T) / (kg * COAL) : heat > 0 ? Math.min((W * T * (ember ? 1 : 1 - char)) / (kg * heat * (ember ? 1 : 1 - coal)), 1 - char - was) : 0);
      /* 번지는 것: 제 불길이 제 겉에 주는 것과 딴 불에서 오는 열이 안 붙은 데의 겉물을 말리고 겉의 켜를 붙는 온도까지 데운다. 그만큼 붙은 데가 넓어지고, 통째는 여태 든 열만큼만 데워진다 */ const lights = things.mix(o).lights || ALIVE,
        X = spreads && things.still(o.k) ? from.mantle.lit(o.k).W : 0,
        layer = film * Math.max(1, lights - o.s.heat),
        more = spreads ? Math.min(1 - on, ((SELF * W * (ember ? 0 : 1) + X) * (1 - on) * T) / (layer + (o.s.wet ?? 0) * full * boil(air))) : 0,
        /* 붙은 겉에서 속으로 드는 열. 되돌아온 것보다 많이 들지는 않는다 */ sinks = spreads ? Math.min(HOT * A * on * l * Math.max(0, now - o.s.heat), BACK * W + X * on) * T : 0,
        hot = spreads ? (sinks + more * layer) / C : now - T0,
        face = (now * on + lights * more) / (on + more),
        /* 온 겉이 붙고 통째가 겉만큼 뜨거워졌으면 이제 여느 불이다 */ whole = on + more > 0.99 && o.s.heat + hot > face - 20,
        red = was + d >= 1 - char - 1e-9 ? 2 : ember;
      ops.push(['things.turn', o.k, { burnt: d, ...(spreads || Math.abs(hot) > 1 ? { heat: hot } : {}) }, truth.why.burn]);
      const used = stales(f, all, T),
        /* 조금씩 쓴 것도 쌓인다 */ stale = Math.round(used * 1e6) / 1e6;
      if (Math.abs(W - f.W) > 1 || red !== (f.ember ?? 0) || stale !== (f.stale ?? 0) || spreads) ops.push(['fire.turn', o.k, { W: Math.round(W), ember: red, ...(whole ? { on: undefined, hot: undefined, at: undefined } : spreads ? { on: on + more, hot: face, at: o.s.heat + hot } : {}), ...(stale || f.stale ? { stale } : {}) }]);
      if (red === 2 && f.ember !== 2) ops.push(...slump(o));
      todo.push([ops, o.k]);
    }
    for (const [ops, o, p] of todo) ops ? submit(ops, o) : ends(o, p);
  };
  return {
    // 분마다는 때(초)를 받는다. 붙은 것이 있으면 그 초부터 세기가 있다
    run: (T) => {
      if (typeof T === 'number') return minute(T);
      for (const f of from.burn.fires()) {
        if (f.W || f.t !== time.now()) continue;
        const { W, ember } = from.burn.strength(f);
        /* 숯이 무너져 앉는 것은 다음 분이다 */ submit([['fire.turn', f.k, { W: Math.round(W), ember: Math.min(1, ember) }]], f.k);
      }
    },
  };
};
