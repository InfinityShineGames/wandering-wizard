// 귀, 그리고 눈앞에서 난 일. 말은 끝난 초에 온다. 참인지 거짓인지는 없다
// 소리는 멀수록, 무겁고 두꺼운 것을 지날수록, 멀리 돌수록 여려진다. 흐르는 물도 말소리와 같은 자로 듣는다. 여리면 누구의 소리인지는 알아도 무슨 말인지는 모른다
import { fade, CLEAR } from '../../0-kernel/say.js';
import { farther, least } from '../../0-kernel/sound.js';
import { bone, FEEL, rolls } from '../../0-kernel/tremble.js';
import { r2, pt, dist } from './marks.js';
// 깨어 있을 때와 잘 때 들리는 문턱 · 밝은 데서 일이 보이는 거리. 잠정
const AWAKE = 0.02,
  ASLEEP = 0.12,
  SEEN = 30,
  /* 이 안에서 난 것은 한 덩이로 이어진 것을 타고 올 수 있다(m) */ NEAR = 12;
export const loudAt = (n, d) => fade(n.loud, d);
// 이 일이 이 거리의 사람을 깨우나. 들리지도 보이지도 않을 만큼 멀면 아니다
export const reaches = (n, d, asleep) => loudAt(n, d) > (asleep ? ASLEEP : AWAKE) || (n.J && bone(rolls(n.J, d)) > (asleep ? ASLEEP : AWAKE)) || (n.kind !== 'say' && !asleep && d < (n.far ?? SEEN));
export const needs = { read: ['things.at', 'bodies.of', 'news.due', 'news.hums', 'from.see', 'from.muffles', 'from.rushes', 'from.tremors'] };
export const make = ({ things, bodies, news, from }, truth, known, X) => ({
  near: ({ k, t, w, e, sl }) => {
    const heard = [],
      happened = [],
      { see } = from,
      floor = sl ? ASLEEP : AWAKE;
    let shake = 0;
    /* 땅과 단단한 것을 타고 와 머리를 댄 데로 들리는 만큼. 살이 아는 흔들림은 가장 센 것 하나다. 어느 쪽에서 오는지는 모른다 */ const through = (n) => {
        if (!n.J || (dist(n.p, w.p) > NEAR && bone(rolls(n.J, dist(n.p, w.p))) < floor)) return 0;
        const f = from.tremors.felt(n, k, e);
        shake = Math.max(shake, f.skin);
        return bone(f.head);
      },
      /* 공기로 오는 만큼. 바닥에 놓인 데서 난 것은 그 바로 위에서 난 것으로 본다 */ air = (n, d) => (loudAt(n, d) > floor ? fade(n.loud, farther(d, from.muffles(e, n.kind === 'say' ? n.p : [n.p[0], n.p[1] + 0.1, n.p[2]], least(n.loud, d, floor)))) : 0),
      rap = (n, way, tag) => {
        const by = way + through(n);
        if (by > floor) heard.push({ ...(way > floor ? { from: [r2(n.p[0] - w.p[0]), r2(n.p[2] - w.p[2])] } : {}), loud: r2(by), ...tag });
      };
    for (const n of [...news.due(t), ...news.hums()]) {
      if (n.by === k) continue;
      const d = dist(n.p, w.p);
      const loud = air(n, d);
      if (n.kind !== 'say') rap(n, loud, { noise: n.noise ?? 1 });
      else if (loud > floor) {
        const /* 말하는 이가 누구를 보고 하는 말인지는 보여야 안다 */ q = typeof n.to === 'number' && n.to !== k ? bodies.of(n.to) : null,
            face = q && !sl && see.sees(e, n.by, t) && see.sees(e, n.to, t) ? X.face(q, dist(e, things.at(n.to, t).p), see.lit(things.at(n.to, t).p, t)) : null;
          heard.push({
            from: [r2(n.p[0] - w.p[0]), r2(n.p[2] - w.p[2])],
            loud: r2(loud),
            voice: n.voice,
            to: n.to === k ? 'me' : n.to === 'sky' ? 'sky' : n.to === 'all' ? 'all' : 'other',
            ...(face?.face !== undefined ? { whom: face.face } : {}),
            ...(loud > (sl ? ASLEEP : CLEAR) ? { c: n.c } : {}),
          });
      }
      if (n.kind === 'event' && !sl && see.open(e, [n.p[0], n.p[1] + 0.1, n.p[2]]) && d < SEEN * see.lit(n.p, t)) {
        const by = n.by !== undefined ? bodies.of(n.by) : null,
          q = by && things.at(n.by, t).p;
        happened.push({ p: pt(n.p), ...n.what, ...(by && see.sees(e, n.by, t) ? { who: X.face(by, dist(e, q), see.lit(q, t)) } : {}) });
      }
    }
    /* 걷는 발과 휘두르는 손. 잠결에는 처음 난 것에만 깨고, 이어서 나는 것에는 안 깬다 */ if (!sl)
      for (const n of from.tremors.list()) {
        if (n.by === k) continue;
        const d = dist(n.p, w.p);
        rap(n, air(n, d), { noise: 1, every: r2(n.every) });
      }
    /* 물은 여기저기서 한꺼번에 소리를 내고, 저마다 제 길로 온다. 가장 크게 들리는 쪽에서 오는 줄로 듣는다 */ const water = sl ? null : from.rushes.hears(e, floor);
    if (water) heard.push({ from: [r2(water.p[0] - w.p[0]), r2(water.p[2] - w.p[2])], loud: r2(water.loud), noise: 'water' });
    const by = (a, b) => b.loud - a.loud || (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1);
    return { ...(shake > FEEL ? { shake: r2(shake) } : {}), heard: heard.sort(by), happened: happened.sort((a, b) => dist(a.p, w.p) - dist(b.p, w.p) || (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1)) };
  },
});
