// 제 몸이 느끼는 것. 몸은 제 상태를 눈금으로 읽지 못한다: 여덟 칸으로 느끼고, 짐은 제 힘에 대고 어림한다
import { r1, r3 } from './marks.js';
import { STUFFED } from '../../0-kernel/body.js';
import { feel, gist, PLAIN } from '../../0-kernel/gist.js';
import { heaves } from '../../0-kernel/body.js';
import { pains, throbs } from '../../0-kernel/harm.js';
import { clock, felt } from '../../0-kernel/sleep.js';
export const needs = { read: ['things.pose', 'things.of', 'things.held', 'things.worn', 'things.back', 'things.load', 'things.kg', 'bodies.of', 'from.feels', 'from.lift'] };
export const make = ({ things, bodies, from }, truth, known, X) => ({
  near: ({ k, t, w, b, e, bow, sl, L }) => {
    const me = { e, t, bow, k, L },
      /* 손에 들어오고 나간 것도 어림이다 */ took = (A) => A.map((o) => ({ ...o, n: X.hand(o.like, o.n, me) }));
    /* 졸음은 쌓인 만큼이 아니라 지금 얼마나 졸린지로 느낀다 */ const g = { ...from.feels.of(k), sleepy: felt(b.g.sleepy, clock(b.key, (t % 86400) / 3600, b.sun)) };
    /* 살에 닿아 있는 것마다 제 살보다 몇 도 뜨겁거나 찬가(2도씩 가른다), 몸이면 그 가슴이 오르내리나. 어두워도 살은 안다 */ const touch = (A) =>
      A.map((o) => ({ warm: Math.round((o.s.heat - things.of(k).s.heat) / 2) * 2, ...((q) => (q ? { breath: heaves(X.airs(q, t).now, q.tall) > 0 ? 1 : 0 } : {}))(bodies.of(o.k)) }));
    const pose = things.pose(k),
      belly = from.feels.belly(k);
    for (const n in g) g[n] = feel(g[n]);
    return {
      self: {
        /* 제가 선 데는 몸이 안다. 어림하면 칸의 끝에 붙어 선 사람이 딴 칸에 있는 줄로 안다 */ p: [...w.p],
        q: w.q.map(r3),
        pose,
        asleep: sl ? 1 : 0,
        /* 남의 등이나 팔에 들려 있다. 딛고 선 데가 없다 */ ...(things.of(k).at.back !== undefined || things.of(k).at.hand ? { borne: 1 } : {}),
        g,
        /* 배가 찬 만큼 0 ~ 1. 더 안 들어갈 만큼 찼으면 그런 줄 안다 */ belly: belly >= STUFFED ? 1 : Math.min(1 - feel(13) / 100, feel(100 * belly) / 100),
        sick: feel(b.sick),
        /* 상한 데가 욱신거리는 만큼 · 지금 아픈 만큼 0 ~ 100. 뒤의 것에는 닿아 있는 동안만 아픈 것이 든다 */ aches: feel(throbs(b)),
        pain: feel(pains(b)),
        wet: feel(100 * (things.of(k).s.wet ?? 0)) / 100,
        hands: things.held(k).map((o) => ({ ...X.whole(o, me), ...(o.at.hand.length > 1 ? { with: o.at.hand.length - 1 } : {}) })),
        worn: things.worn(k).map((o) => X.whole(o, me)),
        back: things.back(k).map((o) => X.whole(o, me)),
        ...(things.held(k).length || things.back(k).length ? { touch: { hands: touch(things.held(k)), back: touch(things.back(k)) } } : {}),
        /* 들 힘도 제 몸으로 느낀 만큼만 안다. 정밀한 힘에 대어 재면 당이 조금 빠진 것까지 새어 나온다 */ load: gist(things.load(k) - things.kg(k), gist(from.lift(k), b.strong, PLAIN), PLAIN),
        act: b.hands ? { i: b.hands.i, do: b.hands.act.do } : null,
        ...(b.mouth ? { says: 1 } : {}),
      },
      felt: b.felt.map((f) => ({ ...f, ...(f.n === undefined ? {} : { n: gist(f.n, 1, PLAIN) }) })),
      did: b.did.map((d) => ({ ...d, moved: r1(d.moved), ...(d.got ? { got: took(d.got), left: took(d.left) } : {}), ...(d.n === undefined || !d.act.what?.like || !known.kinds[d.act.what.like] ? {} : { n: d.n && X.hand(d.act.what.like, d.n, me) }) })),
    };
  },
});
