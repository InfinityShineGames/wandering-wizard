// 귀, 그리고 눈앞에서 난 일. 말은 끝난 초에 온다. 참인지 거짓인지는 없다
// 소리는 멀수록, 무겁고 두꺼운 것을 지날수록, 멀리 돌수록 여려진다. 흐르는 물도 말소리와 같은 자로 듣는다. 여리면 누구의 소리인지는 알아도 무슨 말인지는 모른다
// 여리다는 것은 그때 함께 들리는 것에 대어서다. 딴 말소리든 물소리든 비든 세기를 더한 만큼 묻힌다
import { fade, CLEAR } from '../../0-kernel/say.js';
import { GASP } from '../../0-kernel/body.js';
import { place } from '../../0-kernel/gist.js';
import { breathy, drown, farther, force, least, patter, swell } from '../../0-kernel/sound.js';
import { r2, dist } from './marks.js';
// 들리는 역치 · 이보다 멀리서 난 일은 보였는지 묻지도 않는다(m). 잠정
const AWAKE = 0.02,
  SEEN = 30,
  /* 귀가 자리를 짚는 눈금은 눈의 것보다 이만큼 거칠다. 어느 쪽인지는 5 ~ 10도, 얼마나 먼지는 셋에 하나쯤 어긋난다. 잠정 */ VAGUE = 4;
export const loudAt = (n, d) => fade(n.loud, d);
// 이 일이 이 거리의 사람에게 닿을 수 있나. 들리지도 보이지도 않을 만큼 멀면 아니다. 자는 이가 깨는지는 near 가 가른다
export const reaches = (n, d, asleep) => loudAt(n, d) > AWAKE || (n.kind !== 'say' && !asleep && d < (n.far ?? SEEN));
export const needs = { read: ['things.at', 'bodies.of', 'bodies.all', 'news.due', 'news.hums', 'from.see', 'from.muffles', 'from.rushes', 'from.feels', 'sky.rain'] };
export const make = ({ things, bodies, news, sky, from }, truth, known, X) => ({
  near: ({ k, t, w, e, to, sl, L }) => {
    const heard = [],
      happened = [],
      sounds = [],
      { see } = from,
      hums = news.hums();
    for (const n of [...news.due(t), ...hums]) {
      if (n.by === k) continue;
      const d = dist(n.p, w.p);
      if (loudAt(n, d) > AWAKE) sounds.push({ n, p: n.p, still: hums.includes(n), loud: fade(n.loud, farther(d, from.muffles(e, n.p, least(n.loud, d, AWAKE)))) });
      const by = n.by !== undefined ? bodies.of(n.by) : null;
      /* 난 일도 물건이나 사람과 같이 그 크기만큼만 보인다: 떨어진 것, 튄 물, 허우적거리는 몸 */ if (n.kind === 'event' && !sl && to(n.p) && see.at(e, [n.p[0], n.p[1] + 0.1, n.p[2]], Math.max(n.what?.wide ?? 0, n.what?.like ? X.wide(n.what.like, n.what.n ?? 1) : 0, by && !n.what?.like ? by.tall : 0), t, k)) {
        const q = by && things.at(n.by, t).p;
        happened.push({ p: place(n.p, dist(e, n.p)), ...n.what, ...(n.what?.n === undefined || !n.what.like ? {} : { n: X.hand(n.what.like, n.what.n, { L }, dist(e, n.p), see.lit(n.p, t)) }), ...(by && see.falls(to, n.by, t) && see.sees(e, n.by, t, k) ? { who: X.face(by, dist(e, q), see.lit(q, t, n.by)) } : {}) });
      }
    }
    /* 드나드는 숨도 소리를 낸다. 가만히 쉬는 숨은 여려서 묻히고, 헐떡이는 숨은 곁에서 들린다 */ for (const q of bodies.all()) {
      if (q.k === k) continue;
      const p = things.at(q.k, t).p,
        d = dist(p, w.p),
        n = { noise: 'breath', by: q.k, loud: 0 };
      /* 있는 힘껏 쉬어도 안 들릴 만큼 멀다 */ if (fade(breathy(GASP), d) <= AWAKE) continue;
      const a = X.airs(q, t);
      n.loud = breathy(a.now / a.still);
      if (loudAt(n, d) > AWAKE) sounds.push({ n, p, still: true, loud: fade(n.loud, farther(d, from.muffles(e, p, least(n.loud, d, AWAKE)))) });
    }
    /* 물은 여기저기서 한꺼번에 소리를 내고, 저마다 제 길로 온다. 가장 크게 들리는 쪽에서 오는 줄로 듣는다 */ const water = from.rushes.hears(e, AWAKE);
    if (water) sounds.push({ n: { noise: 'water' }, still: true, ...water });
    /* 여린 것부터 더한다. 온 차례가 끝자리에 새지 않게 */ sounds.sort((a, b) => a.loud - b.loud);
    const rain = force(patter(sky.rain())),
      F = sounds.map((o) => force(o.loud)),
      sum = (f) => F.reduce((s, v, i) => (f(sounds[i], i) ? s + v : s), 0);
    /* 자는 이는 이 초에 새로 난 소리를 다 더한 만큼에 깬다. 깊이 잘수록 커야 깨고(from.feels), 줄곧 나던 소리는 깨우지 않고 묻기만 한다 */ if (sl && !from.feels.up(k, { loud: swell(sum((o) => !o.still)) / drown(rain + sum((o) => o.still)) })) return { heard, happened };
    sounds.forEach(({ n, p, loud }, i) => {
      const over = drown(rain + sum((_, j) => j !== i));
      if (loud <= AWAKE * over) return;
      const /* 소리만으로는 어느 쪽 얼마쯤인지만 안다. 낸 이가 보이면 보고 안다 */ seen = n.by !== undefined && !sl && see.falls(to, n.by, t) && see.sees(e, n.by, t, k),
        at = place(p, dist(p, w.p) * (seen ? 1 : VAGUE)),
        /* 말하는 이가 누구를 보고 하는 말인지는 보여야 안다 */ q = typeof n.to === 'number' && n.to !== k ? bodies.of(n.to) : null,
        face = q && seen && see.falls(to, n.to, t) && see.sees(e, n.to, t, k) ? X.face(q, dist(e, things.at(n.to, t).p), see.lit(things.at(n.to, t).p, t, n.to)) : null;
      heard.push({
        from: [r2(at[0] - w.p[0]), r2(at[2] - w.p[2])],
        loud: r2(loud),
        ...(n.voice !== undefined ? { voice: n.voice, to: n.to === k ? 'me' : n.to === 'sky' ? 'sky' : n.to === 'all' ? 'all' : 'other', ...(face?.face !== undefined ? { whom: face.face } : {}), ...(loud > CLEAR * over ? { c: n.c } : {}) } : { noise: n.noise ?? 1 }),
      });
    });
    const by = (a, b) => b.loud - a.loud || (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1);
    return { heard: heard.sort(by), happened: happened.sort((a, b) => dist(a.p, w.p) - dist(b.p, w.p) || (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1)) };
  },
});
