// 귀, 그리고 눈앞에서 난 일. 말은 끝난 초에 온다. 참인지 거짓인지는 없다
// 소리는 멀수록, 무겁고 두꺼운 것을 지날수록, 멀리 돌수록 여려진다. 흐르는 물도 말소리와 같은 자로 듣는다. 여리면 누구의 소리인지는 알아도 무슨 말인지는 모른다
import { fade, CLEAR } from '../../0-kernel/say.js';
import { farther, least } from '../../0-kernel/sound.js';
import { r2, pt, dist } from './marks.js';
// 깨어 있을 때와 잘 때 들리는 문턱 · 이보다 멀리서 난 일은 보였는지 묻지도 않는다(m). 잠정
const AWAKE = 0.02,
  ASLEEP = 0.12,
  SEEN = 30;
export const loudAt = (n, d) => fade(n.loud, d);
// 이 일이 이 거리의 사람을 깨우나. 들리지도 보이지도 않을 만큼 멀면 아니다
export const reaches = (n, d, asleep) => loudAt(n, d) > (asleep ? ASLEEP : AWAKE) || (n.kind !== 'say' && !asleep && d < (n.far ?? SEEN));
export const needs = { read: ['things.at', 'bodies.of', 'news.due', 'news.hums', 'from.see', 'from.muffles', 'from.rushes'] };
export const make = ({ things, bodies, news, from }, truth, known, X) => ({
  near: ({ k, t, w, e, sl }) => {
    const heard = [],
      happened = [],
      { see } = from,
      floor = sl ? ASLEEP : AWAKE;
    for (const n of [...news.due(t), ...news.hums()]) {
      if (n.by === k) continue;
      const d = dist(n.p, w.p),
        far = loudAt(n, d);
      if (far > floor) {
        const loud = fade(n.loud, farther(d, from.muffles(e, n.p, least(n.loud, d, floor))));
        if (loud > floor) {
          const /* 말하는 이가 누구를 보고 하는 말인지는 보여야 안다 */ q = typeof n.to === 'number' && n.to !== k ? bodies.of(n.to) : null,
            face = q && !sl && see.sees(e, n.by, t, k) && see.sees(e, n.to, t, k) ? X.face(q, dist(e, things.at(n.to, t).p), see.lit(things.at(n.to, t).p, t)) : null;
          heard.push({
            from: [r2(n.p[0] - w.p[0]), r2(n.p[2] - w.p[2])],
            loud: r2(loud),
            ...(n.voice !== undefined ? { voice: n.voice, to: n.to === k ? 'me' : n.to === 'sky' ? 'sky' : n.to === 'all' ? 'all' : 'other', ...(face?.face !== undefined ? { whom: face.face } : {}), ...(loud > (sl ? ASLEEP : CLEAR) ? { c: n.c } : {}) } : { noise: n.noise ?? 1 }),
          });
        }
      }
      const by = n.by !== undefined ? bodies.of(n.by) : null;
      /* 난 일도 물건이나 사람과 같이 그 크기만큼만 보인다: 떨어진 것, 튄 물, 허우적거리는 몸 */ if (n.kind === 'event' && !sl && see.at(e, [n.p[0], n.p[1] + 0.1, n.p[2]], Math.max(n.what?.wide ?? 0, n.what?.like ? X.wide(n.what.like, n.what.n ?? 1) : 0, by && !n.what?.like ? by.tall : 0), t, k)) {
        const q = by && things.at(n.by, t).p;
        happened.push({ p: pt(n.p), ...n.what, ...(by && see.sees(e, n.by, t, k) ? { who: X.face(by, dist(e, q), see.lit(q, t)) } : {}) });
      }
    }
    /* 물은 여기저기서 한꺼번에 소리를 내고, 저마다 제 길로 온다. 가장 크게 들리는 쪽에서 오는 줄로 듣는다 */ const water = from.rushes.hears(e, floor);
    if (water) heard.push({ from: [r2(water.p[0] - w.p[0]), r2(water.p[2] - w.p[2])], loud: r2(water.loud), noise: 'water' });
    const by = (a, b) => b.loud - a.loud || (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1);
    return { heard: heard.sort(by), happened: happened.sort((a, b) => dist(a.p, w.p) - dist(b.p, w.p) || (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1)) };
  },
});
