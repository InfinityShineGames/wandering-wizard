// 겉모습. 생김새와 지금의 모습, 얼굴. 겉에서 안 보이는 것은 담지 않는다
export const r2 = (v) => Math.round(v * 100) / 100,
  r3 = (v) => Math.round(v * 1000) / 1000,
  pt = (p) => p.map(r2),
  dist = (a, b) => Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]) + (a[2] - b[2]) * (a[2] - b[2]));
// 얼굴을 알아보는 거리(m, 한낮). 잠정
const FACE = 12;
export const needs = { read: ['things.form', 'things.in', 'fire.of', 'from.rain', 'from.burn', 'from.built', 'from.turns'] };
export const make = ({ things, fire, from }, known) => {
  // 되어 가는 만큼 0 ~ 0.9. 0.1씩. 다 되면 다른 것이 되므로 1은 없다
  const turned = (o) => {
    let v = Math.max(o.s.done ?? 0, o.s.aired ?? 0);
    for (const w in o.s.work ?? {}) {
      const l = from.turns.left(o.k, w);
      if (l) v = Math.max(v, 1 - l.J / l.all);
    }
    return Math.min(0.9, Math.floor(v * 10) / 10);
  };
  // 생김새: 무엇인가
  const like = (o) => ({ like: o.kind, ...(o.shape ? { shape: o.shape } : {}), ...(o.marks ? { marks: o.marks } : {}) });
  // 지금의 모습: 어떤가. 보통인 칸은 적지 않는다
  const look = (o) => {
    const f = things.form(o.k),
      l = {};
    if (o.n !== 1) l.n = r2(o.n);
    if (o.s.wet > 0.1) l.wet = r2(o.s.wet);
    /* 불꽃의 크기 1 숯불 · 2 모닥불 · 3 큰불 · 4 집 한 채. 재에 묻힌 불씨는 안 보인다. 새는 지붕에서는 물이 떨어진다 */ const b = fire.of(o.k);
    if (b && from.burn.shows(o.k)) l.lit = b.ember ? 1 : b.W < 12000 ? 2 : b.W < 200000 ? 3 : 4;
    else if (o.s.heat > 45) l.steam = 1;
    if (from.rain.drips(o.k)) l.drips = 1;
    if (o.s.rot > 0.4) l.rot = r2(o.s.rot);
    if (o.s.burnt > 0.05) l.burnt = r2(o.s.burnt);
    /* 겉이 익은 만큼, 마른 만큼, 빻이고 치대진 만큼. 손가락 하나의 눈금으로 */ const far = turned(o);
    if (far) l.turned = far;
    if (f.holds && known.kinds[o.kind].opens) {
      const L = things.in(o.k).map((i) => ((x) => ({ like: i.kind, n: r2(i.n), ...(i.s.wet > 0.1 ? { wet: r2(i.s.wet) } : {}), ...(i.marks ? { marks: i.marks } : {}), ...(i.s.burnt > 0.05 ? { burnt: r2(i.s.burnt) } : {}), ...(x ? { turned: x } : {}) }))(turned(i)));
      /* 속의 차례는 보이는 모습의 차례다. 번호가 새지 않게 */ if (L.length) l.in = L.sort((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1));
    }
    /* 감긴 끈, 벤 자국, 휜 것, 바람에 흔들리는 것 */ return Object.assign(l, from.built(o.k));
  };
  return {
    like,
    look,
    whole: (o) => ({ ...like(o), ...look(o) }),
    // 가깝고 밝으면 얼굴, 아니면 키와 몸집
    face: (q, d, b) => (d < FACE * Math.min(1, 0.15 + b) ? { face: q.face } : { build: [Math.round(q.tall * 10), q.sex === 'f' ? 1 : 0] }),
  };
};
