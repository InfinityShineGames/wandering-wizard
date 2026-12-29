import { steamy } from '../../0-kernel/steam.js';
import { free, HAZE, mists, tint } from '../../0-kernel/stuff.js';
import { catches, NEED } from '../../0-kernel/sight.js';
import { heap, heaped } from '../../0-kernel/shape.js';
import { blur, count, gist, grain, PLAIN } from '../../0-kernel/gist.js';
import { COARSE } from '../../0-kernel/nose.js';
import { breath, GASP } from '../../0-kernel/body.js';
import { idles, KCAL } from '../../0-kernel/toil.js';
// 겉모습. 생김새와 지금의 모습, 얼굴. 겉에서 안 보이는 것은 담지 않는다. 눈은 눈길이 닿은 것만, 코는 가까이서 나는 것만 안다
export const r2 = (v) => Math.round(v * 100) / 100,
  r1 = (v) => Math.round(v * 10) / 10,
  r3 = (v) => Math.round(v * 1000) / 1000,
  pt = (p) => p.map(r2),
  dist = (a, b) => Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]) + (a[2] - b[2]) * (a[2] - b[2]));
// 얼굴을 알아보는 거리(m, 한낮). 잠정
const FACE = 12,
  /* 이만큼 젖어야 겉이 다 젖은 것이다(heat 와 같은 값) */ SOAKED = 0.2;
export const needs = { read: ['things.dry', 'from.float', 'from.flesh', 'things.form', 'things.in', 'things.open', 'things.at', 'things.vol', 'things.formOf', 'things.damp', 'things.mix', 'fire.of', 'sky.air', 'sky.dew', 'from.rain', 'from.burn', 'from.built', 'from.see', 'from.scents'] };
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
  // 겪어서 달라진 겉. 물건에도 그릇 속의 것에도 똑같이 보인다. size 눈에 띄는 너비(m), g 얼마나 잘게 가르나
  const worn = (o, t, size, g) => {
    const l = {},
      h = hue(o),
      /* 열에 하나도 안 되게 달라진 것은 본디 그런 줄 안다 */ part = (x) => (x > 0.1 ? Math.min(1, gist(x, 1, g)) : 0);
    for (const [n, x] of [['wet', part(o.s.wet)], ['burnt', part(o.s.burnt)], ['thin', part(o.s.sere)]]) if (x) l[n] = r2(x);
    if (h) l.hue = h;
    if (steams(o, t, size)) l.steam = 1;
    return l;
  };
  // 이것에서 나서 코에 닿은 냄새 { 냄새: 그것이 내는 세기 }. 못 맡을 만큼 여리게 닿으면 없다
  const smells = (o, v, l = {}) => {
    for (const [n, x] of Object.entries(from.scents.to(o.k, v.e, v.k))) l[n] = Math.max(l[n] ?? 0, gist(x.v, 1, COARSE));
    return l;
  };
  const nose = (l) => (Object.keys(l).length ? { smell: l } : {});
  // 생김새: 무엇인가
  const like = (o) => ({ like: o.kind, ...(o.shape ? { shape: o.shape } : {}), ...(o.marks ? { marks: o.marks } : {}) });
  // 얼마나 잘게 가르나 1 ~ 5(gist): 눈에 맺힌 크기가 겨우 보일 크기의 몇 배인가에서 나온다. 쥔 것은 코앞의 것이다
  const fine = (size, d, b) => grain(blur((size * b) / (NEED * Math.max(0.2, d))));
  // 이런 것 n 만큼이 눈에 띄는 크기(m)
  const wide = (kind, n) => (!known.kinds[kind] ? 0 : known.kinds[kind].flows ? 2 * heap(n * things.vol(kind, 1)).h[0] : ((f) => heaped(f.wide, f.bulk / 1000, n))(things.formOf(kind)));
  // 이것이 얼마나 있나. 저마다 제 배에 드는 만큼을 한 배로 놓고 어림하고, 하나하나가 눈에 띄면 넷까지는 그대로 안다
  const much = (o, v, g, each) => {
    const vol = bulk(o),
      n = known.kinds[o.kind].flows ? gist(o.n * vol * 1000, v.L, g) / (vol * 1000) : count(o.n, vol * 1000, v.L, g, each);
    return Math.round(n * 1000) / 1000;
  };
  // 지금의 모습: 어떤가. 보통인 칸은 적지 않는다. v 보는 이 { e 눈, t, bow 굽힐 수 있는 만큼, k, L 배에 드는 만큼(L) }
  const look = (o, v) => {
    const f = things.form(o.k),
      p = things.at(o.k, v.t).p,
      d = o.at.hand?.includes(v.k) || o.at.worn === v.k || o.at.back === v.k ? 0 : dist(p, v.e),
      b0 = see.lit(p, v.t, o.k),
      /* 여럿이면 다 모인 만큼 크게 보인다 */ g = fine(see.broad(o.k), d, b0),
      n = much(o, v, g, catches(d, f.wide, b0)),
      l = { ...(n !== 1 ? { n } : {}), ...worn(o, v.t, f.wide, g) },
      /* 이것과 그 속에서 나는 냄새. 어느 것이 내는지는 보고 안다 */ smell = smells(o, v);
    /* 불꽃의 크기 1 숯불 · 2 모닥불 · 3 큰불 · 4 집 한 채. 재에 묻힌 불씨는 안 보인다. 새는 지붕에서는 물이 떨어진다 */ const b = fire.of(o.k);
    if (b && from.burn.shows(o.k)) l.lit = b.ember ? 1 : b.W < 12000 ? 2 : b.W < 200000 ? 3 : 4;
    if (from.rain.drips(o.k)) l.drips = 1;
    if (things.open(o.k)) {
      /* 속은 눈길이 입을 지나 닿아야 보인다. 못 봤으면 못 봤다고만 온다. 냄새는 안 보여도 난다 */ const s = see.into(v.e, o.k, v.t, v.bow, v.k),
        L = [];
      for (const i of things.in(o.k)) {
        /* 흐르는 것은 낯을 다 덮는다. 낟알은 낯보다 넓게 보이지는 않는다 */ const size = s && (known.kinds[i.kind].flows ? s.size : Math.min(s.size, see.broad(i.k)));
        if (s && catches(s.d, size, s.b)) L.push({ like: i.kind, n: much(i, v, fine(size, s.d, s.b), catches(s.d, things.form(i.k).wide, s.b)), ...(i.marks ? { marks: i.marks } : {}), ...worn(i, v.t, size, fine(size, s.d, s.b)), ...nose(smells(i, v)) });
        else smells(i, v, smell);
      }
      if (!s || !catches(s.d, s.size, s.b)) l.deep = 1;
      /* 속의 차례는 보이는 모습의 차례다. 번호가 새지 않게 */ if (L.length) l.in = L.sort((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1));
    }
    /* 어림한 것이 있으면 얼마나 거칠게 본 것인지도 */ if (g !== PLAIN && ['n', 'wet', 'burnt', 'thin', 'in'].some((x) => l[x] !== undefined)) l.r = g;
    /* 감긴 끈, 벤 자국, 휜 것, 바람에 흔들리는 것 */ return Object.assign(l, nose(smell), from.built(o.k));
  };
  // 몸 q 에 지금 드나드는 숨 { still 가만히 있을 때, now 지금 }. 저마다 그만큼을 들이려고 태우는 것(kcal/시간)으로 센다. 모자랐던 숨은 있는 힘껏 들이쉬어 채우고, 입이 막혔거나 숨이 멎은 몸은 0이다
  const airs = (q, t) => {
    const still = idles(things.dry(q.k), q.asleep, q.age);
    return { still, now: !q.alive || from.float.under(q.k, t) ? 0 : breath(q.gasp, t).v > 0 ? still * GASP * from.flesh.now(q.k).draws : Math.max(still, (q.warm * 3600) / KCAL) };
  };
  // 하나(흐르는 것은 1kg)가 차지하는 부피(m³)
  const bulk = (o) => (known.kinds[o.kind].flows ? things.vol(o.kind, 1) : (o.k === null ? things.formOf(o.kind) : things.form(o.k)).bulk / 1000);
  return {
    like,
    look,
    airs,
    /* 손에 드나들거나 삼킨 만큼. 손과 입이 대 보고 안다. d 떨어져 b 만큼 밝은 데서 남의 손에 오간 것은 놓인 것처럼 본 만큼만 안다 */ hand: (kind, n, v, d, b) => (!known.kinds[kind] ? n : d === undefined ? much({ kind, n, k: null }, v, PLAIN, true) : much({ kind, n, k: null }, v, fine(wide(kind, n), d, b), catches(d, things.formOf(kind).wide, b))),
    wide,
    fine,
    whole: (o, v) => ({ ...like(o), ...look(o, v) }),
    // 가깝고 밝으면 얼굴, 아니면 키와 몸집
    face: (q, d, b) => (d < FACE * b ? { face: q.face } : { build: [Math.round(q.tall * 10), q.sex === 'f' ? 1 : 0] }),
  };
};
