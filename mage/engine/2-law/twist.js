// 꼬임. 비튼 일이 다 차면 올들이 서로 물려 한 가닥이 된다. 굵기는 비비던 힘이 정했고(works.twists), 여기서는 다 찬 하나를 가닥으로 바꾼다. 끈을 만들려 했는지는 모른다
import { coil } from '../0-kernel/yarn.js';
export const needs = { read: ['things.of', 'things.at', 'time.now', 'from.works'], submit: ['things.lose', 'things.gain', 'things.turn', 'news.put'], on: ['things.state'] };
export const make = (read, submit, truth, known) => {
  const { things, time, from } = read;
  // k 의 하나가 다 꼬였으면 바꾼다
  const one = (k) => {
    const o = things.of(k),
      key = Object.keys(o?.s.work ?? {}).find((n) => n.startsWith('twist:'));
    if (!key) return false;
    const K = known.kinds[o.kind],
      t = from.works.braid(k, { r: +key.slice(6) / 1e4 }),
      W = o.s.work[key];
    if (!t || W < t.J - 1e-6) return false;
    const { work, ...s } = o.s,
      { [key]: done, ...rest } = work,
      n = Math.min(1, o.n);
    void done;
    /* 포갠 것은 하나씩 꼬인다. 남은 일은 남은 것에 있다 */ submit([
      ['things.lose', k, n, o.at],
      ['things.gain', { kind: o.kind, n, s: { ...s, ...(o.n <= 1 && Object.keys(rest).length ? { work: rest } : {}) }, ...(o.of ? { of: o.of } : {}), shape: coil(t.V * (K.per ?? 1), t.r, truth.mats[K.mat]), ...(o.marks ? { marks: o.marks } : {}) }, o.at],
      ...(o.n > 1 ? [['things.turn', k, { work: { [key]: W / o.n - t.J } }]] : []),
      ['news.put', { t: time.now(), kind: 'event', p: things.at(k, time.now()).p, what: { like: o.kind, n: 1, how: 'force' }, loud: 0.05 }],
    ], k);
    return o.n > 1;
  };
  return {
    run: (moves, names) => {
      for (const k of [...new Set(names.get('things.state') ?? [])].sort((a, b) => a - b)) while (one(k));
    },
  };
};
