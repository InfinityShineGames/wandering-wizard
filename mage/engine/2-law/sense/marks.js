import { steamy } from '../../0-kernel/steam.js';
import { free, HAZE, mists, tint } from '../../0-kernel/stuff.js';
import { catches } from '../../0-kernel/sight.js';
import { cbrt } from '../../0-kernel/shape.js';
import { wafts } from '../../0-kernel/nose.js';
// 겉모습. 생김새와 지금의 모습, 얼굴. 겉에서 안 보이는 것은 담지 않는다. 눈은 눈길이 닿은 것만, 코는 가까이서 나는 것만 안다
export const r2 = (v) => Math.round(v * 100) / 100,
  r1 = (v) => Math.round(v * 10) / 10,
  r3 = (v) => Math.round(v * 1000) / 1000,
  pt = (p) => p.map(r2),
  dist = (a, b) => Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]) + (a[2] - b[2]) * (a[2] - b[2]));
// 얼굴을 알아보는 거리(m, 한낮). 잠정
const FACE = 12,
  /* 이만큼 젖어야 겉이 다 젖은 것이다(heat 와 같은 값) */ SOAKED = 0.2;
export const needs = { read: ['things.form', 'things.in', 'things.open', 'things.at', 'things.vol', 'things.formOf', 'things.damp', 'things.mix', 'fire.of', 'sky.air', 'sky.dew', 'from.rain', 'from.burn', 'from.built', 'from.see'] };
export const make = ({ things, fire, sky, from }, truth, known) => {
  const { see } = from,
    T = (o) => truth.kinds?.[o.kind] ?? {},
    M = (o) => truth.mats[known.kinds[o.kind].mat] ?? {};
  // 본디의 빛깔과 달라졌으면 지금의 빛깔 [빨강, 초록, 파랑]. 눈이 가르는 만큼(0.1)으로. 무엇이 어디까지 되었는지는 모른다
  const hue = (o) => {
    const c = T(o).hue ?? M(o).hue;
    if (!c) return null;
    const v = tint(c, o.s).map((x) => Math.round(x * 10) / 10);
    /* 0.6 - 0.5 는 셈에서 0.1 에 조금 못 미친다 */ return v.some((x, i) => Math.abs(x - c[i]) > 0.0999) ? v : null;
  };
  // 김이 나나: 겉이 젖었거나 속의 물이 새어 나와, 둘레의 공기가 머금지 못할 만큼일 때. 마른 것은 아무리 뜨거워도 김이 없다
  const steams = (o, t, size) => {
    const ta = sky.air(t);
    if (!(o.s.heat > ta)) return false;
    const m = things.mix(o.kind),
      whole = o.shape ? 0 : 1 - (o.s.dead ?? 0),
      /* 겉에 나와 있는 물의 자유로움. 젖은 겉은 물낯과 같고, 품은 물은 껍질이 새는 만큼만(마르는 법칙과 같은 값) */ a = Math.max(Math.min(1, (o.s.wet ?? 0) / SOAKED), m.sap ? (1 - (1 - (T(o).leak ?? 1)) * whole) * free(m, things.damp(o.k)) : 0);
    return a > 0 && mists(a * steamy(o.s.heat), Math.min(100, o.s.heat), ta, steamy(Math.min(ta, sky.dew(t))), size) > HAZE;
  };
  // 겪어서 달라진 겉. 물건에도 그릇 속의 것에도 똑같이 보인다. size 눈에 띄는 너비(m)
  const worn = (o, t, size) => {
    const l = {},
      h = hue(o);
    if (o.s.wet > 0.1) l.wet = r2(o.s.wet);
    if (o.s.burnt > 0.05) l.burnt = r2(o.s.burnt);
    if (h) l.hue = h;
    /* 물이 빠져 쪼그라든 만큼 */ if (o.s.sere > 0.2) l.thin = r1(o.s.sere);
    if (steams(o, t, size)) l.steam = 1;
    return l;
  };
  // 코에 닿는 냄새 { 냄새: 진한 만큼 }. 본디의 냄새는 타거나 썩으면 묻힌다. 누렇게 된 겉은 뜨거울수록, 썩은 것은 썩은 만큼 진하다. d 코까지의 거리(m)
  const smells = (o, d, l = {}) => {
    const add = (n, v) => {
        if (v > 0 && d < wafts(v)) l[n] = Math.max(l[n] ?? 0, r1(Math.min(1, v)));
      },
      f = o.s.rot ?? 0;
    for (const [n, v] of Object.entries(T(o).smell ?? M(o).smell ?? {})) add(n, v * (1 - (o.s.burnt ?? 0)) * (1 - f));
    add('toast', (o.s.brown ?? 0) * (o.s.heat > 45 ? 1 : 0.3));
    if (f > 0.15) add('foul', 2 * f);
    return l;
  };
  const nose = (l) => (Object.keys(l).length ? { smell: l } : {});
  // 생김새: 무엇인가
  const like = (o) => ({ like: o.kind, ...(o.shape ? { shape: o.shape } : {}), ...(o.marks ? { marks: o.marks } : {}) });
  // 지금의 모습: 어떤가. 보통인 칸은 적지 않는다. v 보는 이 { e 눈, t, bow 굽힐 수 있는 만큼 }, p 그것이 있는 데
  const look = (o, v, p = things.at(o.k, v.t).p) => {
    const f = things.form(o.k),
      d = dist(p, v.e),
      l = { ...(o.n !== 1 ? { n: r2(o.n) } : {}), ...worn(o, v.t, f.wide) },
      /* 이것과 그 속에서 나는 냄새. 어느 것이 내는지는 보고 안다 */ smell = smells(o, d);
    /* 불꽃의 크기 1 숯불 · 2 모닥불 · 3 큰불 · 4 집 한 채. 재에 묻힌 불씨는 안 보인다. 새는 지붕에서는 물이 떨어진다 */ const b = fire.of(o.k);
    if (b && from.burn.shows(o.k)) l.lit = b.ember ? 1 : b.W < 12000 ? 2 : b.W < 200000 ? 3 : 4;
    if (from.rain.drips(o.k)) l.drips = 1;
    if (things.open(o.k)) {
      /* 속은 눈길이 입을 지나 닿아야 보인다. 못 봤으면 못 봤다고만 온다. 냄새는 안 보여도 난다 */ const s = see.into(v.e, o.k, v.t, v.bow, v.k),
        L = [],
        near = dist(see.mouth(o.k, v.t), v.e);
      for (const i of things.in(o.k)) {
        /* 낯보다 넓게 보이지는 않는다 */ const size = s && Math.min(s.size, Math.max(things.form(i.k).wide, 2 * cbrt((i.n * bulk(i)) / 2)));
        if (s && catches(s.d, size, s.b)) L.push({ like: i.kind, n: r2(i.n), ...(i.marks ? { marks: i.marks } : {}), ...worn(i, v.t, size), ...nose(smells(i, near)) });
        else smells(i, near, smell);
      }
      if (!s || !catches(s.d, s.size, s.b)) l.deep = 1;
      /* 속의 차례는 보이는 모습의 차례다. 번호가 새지 않게 */ if (L.length) l.in = L.sort((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1));
    }
    /* 감긴 끈, 벤 자국, 휜 것, 바람에 흔들리는 것 */ return Object.assign(l, nose(smell), from.built(o.k));
  };
  // 하나(흐르는 것은 1kg)가 차지하는 부피(m³)
  const bulk = (o) => (known.kinds[o.kind].flows ? things.vol(o.kind, 1) : things.form(o.k).bulk / 1000);
  return {
    like,
    look,
    // 이런 것 n 만큼이 눈에 띄는 크기(m)
    wide: (kind, n) => (!known.kinds[kind] ? 0 : known.kinds[kind].flows ? 2 * cbrt((n * things.vol(kind, 1)) / 2) : things.formOf(kind).wide),
    whole: (o, v, p) => ({ ...like(o), ...look(o, v, p) }),
    // 가깝고 밝으면 얼굴, 아니면 키와 몸집
    face: (q, d, b) => (d < FACE * Math.min(1, 0.15 + b) ? { face: q.face } : { build: [Math.round(q.tall * 10), q.sex === 'f' ? 1 : 0] }),
  };
};
