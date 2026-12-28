// 제 몸이 느끼는 것
import { r2, r3 } from './marks.js';
import { bellyOf } from '../../0-kernel/body.js';
import { clock, felt } from '../../0-kernel/sleep.js';
export const needs = { read: ['things.pose', 'things.gut', 'things.meal', 'things.mix', 'things.fed', 'things.of', 'things.held', 'things.worn', 'things.back', 'things.load', 'things.kg', 'things.dry', 'bodies.of'] };
export const make = ({ things, bodies }, truth, known, X) => ({
  near: ({ k, t, w, b, sl }) => {
    /* 졸음은 쌓인 만큼이 아니라 지금 얼마나 졸린지로 느낀다 */ const g = { ...b.g, sleepy: felt(b.g.sleepy, clock(b.key, (t % 86400) / 3600, b.sun)) };
    /* 몸속에 든 것이 아직 삭지 않았어도 배는 차 있다 */ for (const o of things.gut(k)) {
      if (!things.mix(o.kind).rows.length) continue;
      const e = things.meal(o);
      g.hunger -= (e.kcal / truth.unit.kcal) * o.n;
      g.thirst -= e.L * truth.unit.sip * o.n;
    }
    for (const n in g) g[n] = Math.max(0, Math.round(g[n] * 10) / 10);
    return {
      self: {
        /* 제가 선 데는 몸이 안다. 어림하면 칸의 끝에 붙어 선 사람이 딴 칸에 있는 줄로 안다 */ p: [...w.p],
        q: w.q.map(r3),
        pose: things.pose(k),
        asleep: sl ? 1 : 0,
        /* 남의 등이나 팔에 들려 있다. 딛고 선 데가 없다 */ ...(things.of(k).at.back !== undefined || things.of(k).at.hand ? { borne: 1 } : {}),
        g,
        /* 배가 찬 만큼 0 ~ 1 */ belly: r2(Math.min(1, things.fed(k) / bellyOf(things.dry(k)))),
        sick: Math.round(b.sick),
        wounds: b.wounds,
        wet: r2(things.of(k).s.wet ?? 0),
        hands: things.held(k).map((o) => ({ ...X.whole(o), ...(o.at.hand.length > 1 ? { with: o.at.hand.length - 1 } : {}) })),
        worn: things.worn(k).map((o) => X.whole(o)),
        back: things.back(k).map((o) => X.whole(o)),
        load: r2(things.load(k) - things.kg(k)),
        act: b.hands ? { i: b.hands.i, do: b.hands.act.do } : null,
        ...(b.mouth ? { says: 1 } : {}),
      },
      felt: b.felt,
      did: b.did,
    };
  },
});
