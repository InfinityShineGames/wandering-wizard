// 맨손으로 사람을 친다. 다치는 만큼은 준 힘에서만 나온다. 힘의 법칙(묶음 3)이 서면 그쪽이 맡는다
export const needs = { read: ['things.at', 'bodies.of', 'time.now', 'from.find', 'from.can'], submit: ['bodies.hurt', 'bodies.feel', 'news.put'] };
// 힘껏 친 맨주먹에 다치는 만큼(0 ~ 100). 옛 엔진(feel.deltas)의 8 + 28 × 세기를 이레쯤에 낫는 상처로 옮겼다. 잠정
const BLOW = 12;
export const make = (read, submit) => {
  const { things, bodies, time, from } = read;
  const near = (g, who) => {
    const f = from.find(who, g.on, g.eyes),
      p = f && bodies.of(f.k) && things.at(f.k, time.now()).p;
    return p && f.k !== who && from.can(who, [p[0], p[1] + 0.8, p[2]], { k: f.k }) ? f.k : null;
  };
  return {
    begin: () => {},
    due: () => 1,
    wants: (g, who) => {
      const q = near(g, who);
      return q ? [{ on: q, kind: 'force', f: [bodies.of(who).strong * (g.size ?? 0.5), 0, 0] }] : [];
    },
    done: (g, who, got) => {
      const q = near(g, who),
        t = time.now(),
        size = Math.max(0, Math.min(1, g.size ?? 0.5));
      if (!q || !got.length) return false;
      submit(
        [
          ['bodies.hurt', q, 'body', BLOW * size * bodies.of(who).strong],
          ['bodies.feel', q, { what: 'hit', hard: Math.round(10 * size) / 10 }],
          ['news.put', { t, kind: 'deed', hit: Math.round(10 * size) / 10, by: who, p: things.at(who, t).p, b: { hand: [q], who: [q] }, loud: 0.1 + 0.2 * size, far: 15 }],
        ],
        who,
      );
    },
  };
};
