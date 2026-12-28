// 그 몸이 지금 느끼는 것 { 느낌: 0 ~ 100 }. 모자란 양 그대로가 아니다: 배가 차면 덜 고프고, 삼킨 물이 있으면 덜 마르다. 마음에 건네는 것과 자는 몸을 깨우는 것이 같은 것을 읽는다
import { bellyOf, breath } from '../../0-kernel/body.js';
import { feeding, hungry, size, thirsty } from '../../0-kernel/gut.js';
export const make = ({ things, bodies, time }) => {
  /* 배가 찬 만큼 0 ~ 1 */ const belly = (k) => Math.min(1, things.fed(k) / bellyOf(things.dry(k)));
  const of = (k) => {
    /* 배가 찬 것은 바로 느끼고, 기운과 물은 내려가며 온다(live). 무엇이 들었는지, 앞으로 얼마나 낼지는 모른다 */ const b = bodies.of(k),
      kg = things.dry(k),
      In = things.gut(k).filter((o) => !(o.s.spent >= 1)).map((o) => ((e) => ({ L: e.L * o.n, water: Math.min(1, e.L / e.kg), kcal: e.kcal * o.n }))(things.meal(o)));
    return {
      ...b.g,
      hunger: hungry(b.g.hunger, belly(k), feeding(In, size(kg))),
      thirst: thirsty(b.g.thirst, In.map((x) => x.L).sort((x, y) => x - y).reduce((s, v) => s + v, 0) / bellyOf(kg)),
      /* 숨이 모자란 만큼. 무엇이 막았는지는 느낌에 없다 */ breath: breath(b.gasp, time.now()).v,
    };
  };
  return { of, belly };
};
