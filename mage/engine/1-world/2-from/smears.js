// 묻은 것. 겉에 묻은 것도 여느 것과 같은 물질이고, 저를 지닌 것에 딸려 있을 뿐이다(at.smear). 그래서 냄새도 마름도 썩음도 무게도 저절로 따라간다
import { manure } from '../../0-kernel/stuff.js';
import { PACK, sticks } from '../../0-kernel/mash.js';
import { exp, ln } from '../../0-kernel/num.js';
const sum = (L) => L.sort((a, b) => a - b).reduce((s, v) => s + v, 0),
  /* 알갱이가 안 적힌 것(똥 같은 이긴 것)의 켜(m) · 살 1㎡ 에 이만큼(kg) 묻으면 거의 셋에 둘이 더럽다고 느낀다 · 물 1kg이 1㎡ 를 지나며 씻는 몫의 자(옛 값: 3kg 을 끼얹으면 75가 준다). 잠정 */ PASTE = 1e-4,
  FELT = 0.01,
  WASH = 3;
export const make = ({ things, truth, known }) => {
  const of = (k) => things.kept(k).filter((o) => o.at.smear === k),
    /* 입은 것은 몸을 두른 만큼 펴져 있다 */ area = (k) => ((h) => things.form(h).skin * things.of(h).n)(things.of(k).at.worn ?? k),
    on = (k) => sum(of(k).map((o) => things.kg(o.k))),
    /* 셋에 하나까지는 물을 속에 두고 그 위의 물이 겉에 나와 붙인다(hold 의 face 와 같다) */ out = (w) => Math.max(0, (3 * w - 1) / 2);
  return {
    PASTE,
    of,
    area,
    // 물질 kind 가 w(머금을 만큼에 견준 물기) 만큼 젖었거나, 젖은 겉(other)에 닿으면 겉 1㎡ 에 남는 한 켜(kg). fluid 그 가운데 흐르는 몫: 묽을수록 켜에 든 알갱이가 성기고, 맹물에는 없다
    film: (kind, d = PASTE, w, other = 0, fluid = 0) => truth.mats[known.kinds[kind].mat].dens * d * Math.min(PACK, 1 - fluid) * sticks(Math.max(out(w), other), d),
    on,
    // 몸이 느끼는 때 0 ~ 100. 살에 묻은 양에서만 나온다 · 그만큼 느끼는 양(kg/㎡)
    felt: (k) => 100 * (1 - exp(-on(k) / area(k) / FELT)),
    // 물 kg 이 그 겉을 지나며 씻어 가는 몫
    washed: (k, kg) => 1 - exp((-WASH * kg) / area(k)),
    // 묻은 o 의 n 을 씻어 낸 줄. pot 물이 든 그릇, 없으면 p 의 흙이 된다(땅심도 함께)
    off: (o, n, p, pot) =>
      /* 거의 마른 물은 셈의 끝자리보다 적게 씻는다. 그만큼은 없앨 것이 없다 */ n <= 1e-9 ? [] : pot !== undefined && things.bulk(o.k, n) <= things.room(pot) ? [['things.move', o.k, n, o.at, { in: pot }]] : [['ground.feed', p[0], p[2], 0, manure(things.mix(o), o.s) * n], ['things.lose', o.k, n, o.at, truth.why.soil]],
  };
};
// 이만큼 느끼는 때는 1㎡ 에 몇 kg인가. felt 를 거꾸로 푼 것
export const layer = (v) => -FELT * ln(1 - Math.min(0.99, v / 100));
