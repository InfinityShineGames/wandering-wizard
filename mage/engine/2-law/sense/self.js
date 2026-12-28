// 제 몸이 느끼는 것
import { r2, r3 } from './marks.js';
import { bellyOf, breath } from '../../0-kernel/body.js';
import { feeding, hungry, size, thirsty } from '../../0-kernel/gut.js';
import { clock, felt } from '../../0-kernel/sleep.js';
export const needs = { read: ['things.pose', 'things.gut', 'things.meal', 'things.fed', 'things.of', 'things.held', 'things.worn', 'things.back', 'things.load', 'things.kg', 'things.dry', 'bodies.of', 'from.blood'] };
export const make = ({ things, bodies, from }, truth, known, X) => ({
  near: ({ k, t, w, b, e, bow, sl }) => {
    const me = { e, t, bow };
    /* 졸음은 쌓인 만큼이 아니라 지금 얼마나 졸린지로 느낀다 */ const { cold, heat } = from.blood.now(k),
      g = { ...b.g, cold, heat, sleepy: felt(b.g.sleepy, clock(b.key, (t % 86400) / 3600, b.sun)) };
    /* 배가 찬 것은 바로 느끼고, 기운과 물은 내려가며 온다(live). 무엇이 들었는지, 앞으로 얼마나 낼지는 모른다 */ const kg = things.dry(k),
      room = bellyOf(kg),
      belly = Math.min(1, things.fed(k) / room),
      In = things.gut(k).filter((o) => !(o.s.spent >= 1)).map((o) => ((e) => ({ L: e.L * o.n, water: Math.min(1, e.L / e.kg), kcal: e.kcal * o.n }))(things.meal(o)));
    g.hunger = hungry(g.hunger, belly, feeding(In, size(kg)));
    g.thirst = thirsty(g.thirst, In.map((x) => x.L).sort((a, b) => a - b).reduce((s, v) => s + v, 0) / room);
    /* 숨이 모자란 만큼. 무엇이 막았는지는 느낌에 없다 */ const pose = things.pose(k);
    g.breath = breath(b.gasp, t).v;
    for (const n in g) g[n] = Math.max(0, Math.round(g[n] * 10) / 10);
    return {
      self: {
        /* 제가 선 데는 몸이 안다. 어림하면 칸의 끝에 붙어 선 사람이 딴 칸에 있는 줄로 안다 */ p: [...w.p],
        q: w.q.map(r3),
        pose,
        asleep: sl ? 1 : 0,
        /* 남의 등이나 팔에 들려 있다. 딛고 선 데가 없다 */ ...(things.of(k).at.back !== undefined || things.of(k).at.hand ? { borne: 1 } : {}),
        g,
        /* 배가 찬 만큼 0 ~ 1 */ belly: r2(belly),
        sick: Math.round(b.sick),
        wounds: b.wounds,
        wet: r2(things.of(k).s.wet ?? 0),
        hands: things.held(k).map((o) => ({ ...X.whole(o, me), ...(o.at.hand.length > 1 ? { with: o.at.hand.length - 1 } : {}) })),
        worn: things.worn(k).map((o) => X.whole(o, me)),
        back: things.back(k).map((o) => X.whole(o, me)),
        load: r2(things.load(k) - things.kg(k)),
        act: b.hands ? { i: b.hands.i, do: b.hands.act.do } : null,
        ...(b.mouth ? { says: 1 } : {}),
      },
      felt: b.felt,
      did: b.did,
    };
  },
});
