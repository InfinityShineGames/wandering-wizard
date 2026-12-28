// 제 몸이 느끼는 것
import { r2, r3 } from './marks.js';
import { pains, throbs } from '../../0-kernel/harm.js';
import { clock, felt } from '../../0-kernel/sleep.js';
export const needs = { read: ['things.pose', 'things.of', 'things.held', 'things.worn', 'things.back', 'things.load', 'things.kg', 'bodies.of', 'from.feels'] };
export const make = ({ things, bodies, from }, truth, known, X) => ({
  near: ({ k, t, w, b, e, bow, sl }) => {
    const me = { e, t, bow, k };
    /* 졸음은 쌓인 만큼이 아니라 지금 얼마나 졸린지로 느낀다 */ const g = { ...from.feels.of(k), sleepy: felt(b.g.sleepy, clock(b.key, (t % 86400) / 3600, b.sun)) };
    const pose = things.pose(k);
    for (const n in g) g[n] = Math.max(0, Math.round(g[n] * 10) / 10);
    return {
      self: {
        /* 제가 선 데는 몸이 안다. 어림하면 칸의 끝에 붙어 선 사람이 딴 칸에 있는 줄로 안다 */ p: [...w.p],
        q: w.q.map(r3),
        pose,
        asleep: sl ? 1 : 0,
        /* 남의 등이나 팔에 들려 있다. 딛고 선 데가 없다 */ ...(things.of(k).at.back !== undefined || things.of(k).at.hand ? { borne: 1 } : {}),
        g,
        /* 배가 찬 만큼 0 ~ 1 */ belly: r2(from.feels.belly(k)),
        sick: Math.round(b.sick),
        /* 상한 데가 욱신거리는 만큼 · 지금 아픈 만큼 0 ~ 100. 뒤의 것에는 닿아 있는 동안만 아픈 것이 든다 */ aches: Math.round(10 * throbs(b)) / 10,
        pain: Math.round(10 * pains(b)) / 10,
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
