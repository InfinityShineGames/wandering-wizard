// 귀, 그리고 눈앞에서 난 일. 말은 끝난 초에 온다. 참인지 거짓인지는 없다
import { r2, pt, dist } from './marks.js';
// 거리(m)에 따라 여려지는 만큼: 두 배 멀어지면 네 배. 8m쯤에서 반이다. 1은 바로 곁의 외침 · 깨어 있을 때와 잘 때 들리는 문턱 · 밝은 데서 일이 보이는 거리. 잠정
const FADE = 60,
  AWAKE = 0.02,
  ASLEEP = 0.12,
  SEEN = 30;
export const loudAt = (n, d) => n.loud / (1 + (d * d) / FADE);
// 이 일이 이 거리의 사람을 깨우나. 들리지도 보이지도 않을 만큼 멀면 아니다
export const reaches = (n, d, asleep) => loudAt(n, d) > (asleep ? ASLEEP : AWAKE) || (n.kind === 'event' && !asleep && d < SEEN);
export const needs = { read: ['things.at', 'bodies.of', 'news.due', 'news.hums', 'from.see'] };
export const make = ({ things, bodies, news, from }, truth, known, X) => ({
  near: ({ k, t, w, e, sl }) => {
    const heard = [],
      happened = [],
      { see } = from;
    for (const n of [...news.due(t), ...news.hums()]) {
      if (n.by === k) continue;
      const d = dist(n.p, w.p),
        loud = loudAt(n, d);
      if (loud > (sl ? ASLEEP : AWAKE)) heard.push({ from: [r2(n.p[0] - w.p[0]), r2(n.p[2] - w.p[2])], loud: r2(loud), ...(n.voice !== undefined ? { voice: n.voice, to: n.to === k ? 'me' : n.to === 'sky' ? 'sky' : n.to === 'all' ? 'all' : 'other', c: n.c } : { noise: n.noise ?? 1 }) });
      if (n.kind === 'event' && !sl && see.open(e, [n.p[0], n.p[1] + 0.1, n.p[2]]) && d < SEEN * see.lit(n.p, t)) {
        const by = n.by !== undefined ? bodies.of(n.by) : null,
          q = by && things.at(n.by, t).p;
        happened.push({ p: pt(n.p), ...n.what, ...(by && see.sees(e, n.by, t) ? { who: X.face(by, dist(e, q), see.lit(q, t)) } : {}) });
      }
    }
    const by = (a, b) => b.loud - a.loud || (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1);
    return { heard: heard.sort(by), happened: happened.sort((a, b) => dist(a.p, w.p) - dist(b.p, w.p) || (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1)) };
  },
});
