// 제 몸이 느끼는 것
import { r2, r3, pt } from './marks.js';
// 허기 1점이 몇 kcal인가 · 물 1L가 목마름 몇 점인가(땅 자료 NOTES)
const KCAL = 25,
  SIP = 34;
export const make = ({ things, bodies }, truth, known, X) => ({
  near: ({ k, w, b, sl }) => {
    const g = { ...b.g };
    /* 몸속에 든 것이 아직 삭지 않았어도 배는 차 있다 */ for (const o of things.gut(k)) {
      const K = truth.kinds[o.kind]?.eat ?? {};
      g.hunger -= ((K.kcal ?? 0) / KCAL) * o.n;
      g.thirst -= (K.L ?? 0) * SIP * o.n;
    }
    for (const n in g) g[n] = Math.max(0, Math.round(g[n] * 10) / 10);
    return {
      self: {
        p: pt(w.p),
        q: w.q.map(r3),
        pose: things.pose(k),
        asleep: sl ? 1 : 0,
        g,
        sick: Math.round(b.sick),
        wounds: b.wounds,
        wet: r2(things.of(k).s.wet ?? 0),
        hands: things.held(k).map((o) => ({ ...X.whole(o), ...(o.at.hand.length > 1 ? { with: o.at.hand.length - 1 } : {}) })),
        worn: things.worn(k).map(X.whole),
        back: things.back(k).map(X.whole),
        load: r2(things.load(k) - things.kg(k)),
        act: b.hands ? { i: b.hands.i, do: b.hands.act.do } : null,
        ...(b.mouth ? { says: 1 } : {}),
      },
      felt: b.felt,
      did: b.did,
    };
  },
});
