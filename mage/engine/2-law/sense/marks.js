import { tint } from '../../0-kernel/stuff.js';
// 겉모습. 생김새와 지금의 모습, 얼굴. 겉에서 안 보이는 것은 담지 않는다
export const r2 = (v) => Math.round(v * 100) / 100,
  r1 = (v) => Math.round(v * 10) / 10,
  r3 = (v) => Math.round(v * 1000) / 1000,
  pt = (p) => p.map(r2),
  dist = (a, b) => Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]) + (a[2] - b[2]) * (a[2] - b[2]));
// 얼굴을 알아보는 거리(m, 한낮). 잠정
const FACE = 12,
  /* 갓 구운 것의 냄새가 닿는 데(m). 잠정 */ SMELL = 5;
export const needs = { read: ['things.form', 'things.in', 'things.open', 'fire.of', 'from.rain', 'from.burn', 'from.built'] };
export const make = ({ things, fire, from }, truth, known) => {
  // 본디의 빛깔과 달라졌으면 지금의 빛깔 [빨강, 초록, 파랑]. 눈이 가르는 만큼(0.1)으로. 무엇이 어디까지 되었는지는 모른다
  const hue = (o) => {
    const c = truth.kinds?.[o.kind]?.hue ?? truth.mats[known.kinds[o.kind].mat]?.hue;
    if (!c) return null;
    const v = tint(c, o.s).map((x) => Math.round(x * 10) / 10);
    /* 0.6 - 0.5 는 셈에서 0.1 에 조금 못 미친다 */ return v.some((x, i) => Math.abs(x - c[i]) > 0.0999) ? v : null;
  };
  // 겪어서 달라진 겉. 물건에도 그릇 속의 것에도 똑같이 보인다. d 코까지의 거리(m)
  const worn = (o, d) => {
    const l = {},
      h = hue(o);
    if (o.s.wet > 0.1) l.wet = r2(o.s.wet);
    if (o.s.burnt > 0.05) l.burnt = r2(o.s.burnt);
    if (h) l.hue = h;
    /* 물이 빠져 쪼그라든 만큼 */ if (o.s.sere > 0.2) l.thin = r1(o.s.sere);
    /* 구수한 냄새: 누렇게 된 겉이 뜨거울수록 멀리 간다 · 고약한 냄새: 썩은 만큼 */ const t = (o.s.brown ?? 0) * (o.s.heat > 45 ? 1 : 0.3),
      f = o.s.rot ?? 0;
    if (t > 0.1 && d < SMELL * t) l.toast = r1(Math.min(1, t));
    if (f > 0.15 && d < 2 * SMELL * f) l.foul = r1(f);
    return l;
  };
  // 생김새: 무엇인가
  const like = (o) => ({ like: o.kind, ...(o.shape ? { shape: o.shape } : {}), ...(o.marks ? { marks: o.marks } : {}) });
  // 지금의 모습: 어떤가. 보통인 칸은 적지 않는다
  const look = (o, d = 0) => {
    const f = things.form(o.k),
      l = { ...(o.n !== 1 ? { n: r2(o.n) } : {}), ...worn(o, d) };
    /* 불꽃의 크기 1 숯불 · 2 모닥불 · 3 큰불 · 4 집 한 채. 재에 묻힌 불씨는 안 보인다. 새는 지붕에서는 물이 떨어진다 */ const b = fire.of(o.k);
    if (b && from.burn.shows(o.k)) l.lit = b.ember ? 1 : b.W < 12000 ? 2 : b.W < 200000 ? 3 : 4;
    else if (o.s.heat > 45) l.steam = 1;
    if (from.rain.drips(o.k)) l.drips = 1;
    if (things.open(o.k)) {
      const L = things.in(o.k).map((i) => ({ like: i.kind, n: r2(i.n), ...(i.marks ? { marks: i.marks } : {}), ...worn(i, d) }));
      /* 속의 차례는 보이는 모습의 차례다. 번호가 새지 않게 */ if (L.length) l.in = L.sort((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1));
    }
    /* 감긴 끈, 벤 자국, 휜 것, 바람에 흔들리는 것 */ return Object.assign(l, from.built(o.k));
  };
  return {
    like,
    look,
    whole: (o, d) => ({ ...like(o), ...look(o, d) }),
    // 가깝고 밝으면 얼굴, 아니면 키와 몸집
    face: (q, d, b) => (d < FACE * Math.min(1, 0.15 + b) ? { face: q.face } : { build: [Math.round(q.tall * 10), q.sex === 'f' ? 1 : 0] }),
  };
};
