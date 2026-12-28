// 섞는 셈. 섞이면 저마다 지닌 것이 kg과 J로 더해진다: 성분, 물, 탄 것, 썩은 것, 열. 몫으로 적힌 것은 모두 그 몫이 잰 양으로 되돌려 더하고, 섞인 뒤의 그릇으로 도로 나눈다
// 무엇끼리 섞는지는 모른다. 붓든 이기든 이 셈 하나다
import { fineness, holds, pores, spentOn } from './mash.js';
import { bane, foulOf, germs } from './stuff.js';
// 몫마다 그 몫이 잰 성분의 수: 익은 몫은 익어야 삭는 힘의(굳기만 하는 것은 그 무게의), 누런 몫은 누렇게 될 것의, 붙은 몫은 붙일 것의, 몸이 빼 먹은 몫은 먹을 힘의 몫이다. 안 적힌 것은 안 탄 무게의 몫이다
const BASE = { set: (q) => (q.sets === undefined ? 0 : q.kcal ? q.kcal * (1 - (q.raw ?? 1)) : 1), brown: (q) => (q.browns ? 1 : 0), knit: (q) => q.glue ?? 0, spent: (q) => q.kcal ?? 0 },
  /* 온도인 것. 안 적힌 것은 둘레의 온도이거나 벗어나지 않은 것이다 */ TEMP = ['heat', 'core'],
  OFF = ['skin', 'spot'],
  sum = (L) => L.reduce((s, v) => s + v, 0);
// P [{ kg 싱싱할 때의 무게, of 성분의 몫, s 상태, sip 1kg이 머금는 물(kg), C 1도 데우는 열(J), grain 부서지기 앞의 알갱이(m), bond 부수는 일 }], air 온도가 안 적힌 것의 온도
// wring 이면 겉에 묻은 물과 품은 물을 가르지 않고 다 속의 물로 친다: 이겨진 것
// → { kg, of, s }. 둘의 차례를 바꿔도 같다
export const stir = (P, stuff, air, wring) => {
  const N = [...new Set(P.flatMap((p) => Object.keys(p.of ?? {})))].sort(),
    U = P.map((p) => p.kg * (1 - (p.s.burnt ?? 0))),
    has = (i, n) => U[i] * (P[i].of?.[n] ?? 0),
    rot = (i) => P[i].s.rot ?? 0,
    each = (f) => sum(P.map((_, i) => f(i))),
    /* 물이거나, 썩히는 것이 먹는 것이거나, 그대로 남는 것이다 */ wet = N.filter((n) => stuff[n].boils !== undefined),
    food = N.filter((n) => stuff[n].boils === undefined && stuff[n].feeds > 0),
    water = each((i) => sum(wet.map((n) => has(i, n)))),
    gone = each((i) => sum(wet.map((n) => has(i, n))) * (P[i].s.sere ?? 0)),
    film = each((i) => U[i] * P[i].sip * (P[i].s.wet ?? 0)),
    left = food.map((n) => each((i) => has(i, n) * (1 - rot(i)))),
    ate = each((i) => sum(food.map((n) => has(i, n))) * rot(i)),
    rest = sum(left),
    all = sum(U),
    u = wring ? all - gone + film : all,
    ash = each((i) => P[i].kg - U[i]),
    kg = u + ash,
    r = ate > 0 ? ate / (ate + rest) : 0,
    /* 먹힌 것도 남은 것과 같은 몫으로 섞여 있던 것으로 친다. 남은 성분은 저마다 그대로다 */ of = Object.fromEntries(
      N.map((n) => {
        const j = food.indexOf(n),
          m = j < 0 ? (wring && water > 0 && stuff[n].boils !== undefined ? each((i) => has(i, n)) * ((water - gone + film) / water) : each((i) => has(i, n))) : rest > 1e-12 ? (left[j] * (ate + rest)) / rest : each((i) => has(i, n));
        return [n, m / (u || 1)];
      }),
    ),
    s = {},
    put = (k, v) => (Math.abs(v) > 1e-12 ? (s[k] = v) : 0),
    mean = (W, f) => {
      const w = sum(W);
      return w > 0 ? sum(W.map((v, i) => v * f(i))) / w : null;
    };
  if (wring && !(water > 0) && film > 0) {
    const n = Object.keys(stuff).find((x) => stuff[x].boils !== undefined);
    of[n] = film / u;
  }
  put('burnt', ash / (kg || 1));
  put('rot', r);
  if (!wring && water > 0) put('sere', gone / water);
  /* 잘아진 것은 틈이 붙드는 물이 더해지는 크기로 친다. 알갱이가 없는 것(물)은 크기를 안 바꾼다 */ const S = P.flatMap((p, i) => (p.grain ? [i] : [])),
    g = S[0];
  if (S.every((i) => (P[i].s.fine ?? 0) === (P[g].s.fine ?? 0) && P[i].grain === P[g].grain)) put('fine', P[g]?.s.fine ?? 0);
  else put('fine', spentOn(P[g].grain, pores(mean(S.map((i) => U[i]), (j) => holds(fineness(P[S[j]].grain, P[S[j]].s.fine ?? 0, P[S[j]].bond))) ?? holds(P[g].grain)), P[g].bond));
  if (!wring && film > 0) put('wet', Math.min(1, film / each((i) => U[i] * P[i].sip)));
  /* 썩으며 풀려난 질소도 같다 */ const rich = (f) => sum(food.map((n) => f(n) * (stuff[n].nitrogen ?? 0)));
  put('freed', each((i) => rich((n) => has(i, n)) * rot(i) + U[i] * (P[i].s.freed ?? 0)) / (u || 1) - rich((n) => of[n]) * r);
  /* 녹으며 머금은 열은 J로 더해진다 */ put('thaw', each((i) => U[i] * (P[i].s.thaw ?? 0)) / (u || 1));
  /* 곰팡이와 세균도 더해진다 */ if (P.some((p) => p.s.clean)) put('clean', 1 - Math.min(1, each((i) => U[i] * germs(P[i].s)) / (u || 1) / germs({ rot: r })));
  const done = new Set(['clean', 'burnt', 'rot', 'sere', 'fine', 'wet', 'foul', 'freed', 'thaw']);
  /* 몸이 빼 먹은 몫부터 센다. 익은 몫도 붙은 몫도 그러고 남은 것의 몫이다 */ const keys = new Set(P.flatMap((p) => Object.keys(p.s)));
  for (const k of [...keys].sort((x, y) => (y === 'spent') - (x === 'spent'))) {
    if (done.has(k)) continue;
    if (k === 'work') {
      s.work = {};
      for (const j of [...new Set(P.flatMap((p) => Object.keys(p.s.work ?? {})))].sort()) s.work[j] = each((i) => P[i].s.work?.[j] ?? 0);
    } else if (TEMP.includes(k)) s[k] = mean(P.map((p) => p.C), (i) => P[i].s[k] ?? P[i].s.heat ?? air) ?? air;
    else if (OFF.includes(k)) put(k, mean(P.map((p) => p.C), (i) => P[i].s[k] ?? 0) ?? 0);
    else {
      /* 몫이 잰 것이 하나도 없으면 무게로 */ const f = BASE[k],
        W = f && P.map((_, i) => sum(N.map((n) => has(i, n) * f(stuff[n]) * (stuff[n].feeds ? 1 - rot(i) : 1))) * (k === 'spent' ? 1 : 1 - (P[i].s.spent ?? 0)));
      put(k, mean(f && sum(W) > 0 ? W : U, (i) => P[i].s[k] ?? 0) ?? 0);
    }
  }
  /* 독은 섞어도 묽게 해도 그만큼이다 */ const ill = (f) => sum(N.map((n) => f(n) * (stuff[n].harms ?? 0))),
    b = u * (1 - (s.spent ?? 0));
  if (b > 0) put('foul', foulOf(each((i) => U[i] * (1 - (P[i].s.spent ?? 0)) * bane(ill((n) => P[i].of?.[n] ?? 0), P[i].s)) / b, ill((n) => of[n]), r));
  return { kg, of, s };
};
