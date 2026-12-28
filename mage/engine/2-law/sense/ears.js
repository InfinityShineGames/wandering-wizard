// 귀, 그리고 눈앞에서 난 일. 말은 끝난 초에 온다. 참인지 거짓인지는 없다
// 소리는 멀수록, 무겁고 두꺼운 것을 지날수록, 멀리 돌수록 여려진다. 흐르는 물도 말소리와 같은 자로 듣는다. 여리면 누구의 소리인지는 알아도 무슨 말인지는 모른다
import { fade, CLEAR } from '../../0-kernel/say.js';
import { farther, hums } from '../../0-kernel/sound.js';
import { r2, pt, dist } from './marks.js';
// 깨어 있을 때와 잘 때 들리는 문턱 · 밝은 데서 일이 보이는 거리. 잠정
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
        const loud = fade(n.loud, farther(d, from.muffles(e, n.p)));
        if (loud > floor) {
          const /* 말하는 이가 누구를 보고 하는 말인지는 보여야 안다 */ q = typeof n.to === 'number' && n.to !== k ? bodies.of(n.to) : null,
            face = q && !sl && see.sees(e, n.by, t) && see.sees(e, n.to, t) ? X.face(q, dist(e, things.at(n.to, t).p), see.lit(things.at(n.to, t).p, t)) : null;
          heard.push({
            from: [r2(n.p[0] - w.p[0]), r2(n.p[2] - w.p[2])],
            loud: r2(loud),
            ...(n.voice !== undefined ? { voice: n.voice, to: n.to === k ? 'me' : n.to === 'sky' ? 'sky' : n.to === 'all' ? 'all' : 'other', ...(face?.face !== undefined ? { whom: face.face } : {}), ...(loud > (sl ? ASLEEP : CLEAR) ? { c: n.c } : {}) } : { noise: n.noise ?? 1 }),
          });
        }
      }
      if (n.kind === 'event' && !sl && see.open(e, [n.p[0], n.p[1] + 0.1, n.p[2]]) && d < SEEN * see.lit(n.p, t)) {
        const by = n.by !== undefined ? bodies.of(n.by) : null,
          q = by && things.at(n.by, t).p;
        happened.push({ p: pt(n.p), ...n.what, ...(by && see.sees(e, n.by, t) ? { who: X.face(by, dist(e, q), see.lit(q, t)) } : {}) });
      }
    }
    /* 물은 여기저기서 한꺼번에 소리를 낸다. 가장 큰 쪽에서 오는 줄로 듣는다 */ let all = 0,
      most = 0,
      at = null;
    for (const o of from.rushes()) {
      const v = fade(hums(o.W), dist(o.p, w.p));
      all += v;
      if (v > most) [most, at] = [v, o.p];
    }
    if (all > floor) {
      const f = from.muffles(e, at),
        loud = from.rushes().reduce((s, o) => s + fade(hums(o.W), farther(dist(o.p, w.p), f)), 0);
      if (loud > floor) heard.push({ from: [r2(at[0] - w.p[0]), r2(at[2] - w.p[2])], loud: r2(loud), noise: 'water' });
    }
    const by = (a, b) => b.loud - a.loud || (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1);
    return { heard: heard.sort(by), happened: happened.sort((a, b) => dist(a.p, w.p) - dist(b.p, w.p) || (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1)) };
  },
});
