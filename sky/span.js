// 막힌 길과 막힌 하늘. 하려던 일이 무엇에 막혔는지를 기억하고, 거기 무엇이 있어야 하는지를 제 머릿속에 그리고, 그림대로 하나씩 놓는다
// 그림은 사람의 기억에만 있다. 세계에는 실제로 놓인 조각만 있고, 남의 그림은 말로 들어야 안다. 다리도 비가림도 둑도 모른다
import { bid, feels } from './said.js';
import { grab, loose, ease, isBody } from './limbs.js';
import { JOIN, STUFF as X, GROUND, SPOTS, HOMES, FUEL } from './land.js';
import { foot, cover, rim, nook } from './hold.js';
import { STREAM as D, LV, inBed } from './stream.js';
import { axis3 } from './body3.js';
import { cellAt, midAt, GRID } from './wet.js';
import { POS, part, route, free, roadAt } from './nav.js';
import { clear, sq, WORK } from './solid.js';
import { around } from './keep.js';
import { bodyOf, tops } from './tops.js';
import { isSite, siteOf } from './shell.js';
import { irk, style, lesson } from './want.js';
import { lay, flatOf, region } from './raise.js';
import * as M from './mind.js';
import { darkAt } from './light.js';
import { floats } from './body3.js';
import { ripe } from './needs.js';
import { planOf, ownOf, isStood, stoodOf, siteAt, lumps } from './stood.js';
import { CORDS, STEPS, MAT, RODS, SHEETS, isSheet, digs, bit } from './stuff.js';
const sqrt = Math.sqrt,
  abs = Math.abs,
  r3 = (v) => Math.round(v * 1000) / 1000,
  r1 = (v) => Math.round(v * 10) / 10,
  G = 9.8,
  U = 100000,
  P_ = (q) => 'p' + q,
  MARG = 0.22,
  OUTB = 0.75;
void U;
void lay;
const KITS = () => [...Object.keys(RODS()), ...Object.keys(SHEETS()), ...LUMPS],
  LUMPS = [...new Set(Object.values(GROUND.WALL ?? {}).map((w) => w.x))].filter((x) => X[x]),
  { TREES = [] } = GROUND;
// 땅을 팔 때 쥘 것: 가진 것 가운데 가장 뾰족하고 넓적한 것
export const digger = (me, base) => {
  let b = JOIN.tool.dig,
    v = -1;
  for (const x of new Set([...Object.keys(me.hand), ...Object.keys(me.mem.stock[base] ?? {})])) {
    const d = digs(x);
    if (d <= 0 || (M.n0(me.hand[x]) < 1 && !(base && M.held2(me, base, x) >= 1))) continue;
    const w = d + (M.n0(me.hand[x]) >= 1 ? 0.05 : 0);
    if (w > v) {
      v = w;
      b = x;
    }
  }
  return b;
};
export const sideOf = (x, z) => (D ? (x < D.mid(z) ? 'w' : 'e') : 'w');
// 자리의 이름이 곧 자리다. c:어느 쪽 기슭:z 는 물을 건너는 데, l:x:z 는 한데서 눕는 데
export const spotOf = (k) => {
  if (POS[k]) return POS[k];
  const [t, a, b] = k.split(':');
  if (t === 'c') {
    const z = +b,
      s = a === 'w' ? -1 : 1;
    return (POS[k] = [r3(D.mid(z) + s * (D.half(z) + MARG + OUTB)), z]);
  }
  if (t === 'l') return (POS[k] = [+a, +b]);
  return POS[k];
};
// 그린 것을 조각의 하는 일로 간추린다: 무엇을 몇 개, 어디에
const gist = (p) => {
  const o = p.fill ? [['fill', p.fill?.x ?? null, 0]] : [];
  for (const q of p.parts ?? []) {
    const j = q.post
      ? 'post'
      : q.run
        ? q.lash !== undefined
          ? 'lash'
          : 'run'
        : q.bed
          ? 'bed'
          : q.leaf
            ? null
            : q.side
              ? 'side'
              : q.sheet
                ? 'top'
                : q.roll
                  ? 'edge'
                  : null;
    if (!j) continue;
    const e = o.find((v) => v[0] === j && v[1] === q.x);
    if (e) e[2]++;
    else o.push([j, q.x, 1, ...(q.deep ? [Math.round(q.deep * 100)] : [])]);
  }
  return o;
};
export const isSpan = (k) => k?.[1] === ':' && (k[0] === 'c' || k[0] === 'l' || k[0] === 'u');
export const ends = (z) => {
  const m = D.mid(z),
    w = D.half(z) + MARG;
  return { w: [r3(m - w), z], e: [r3(m + w), z] };
};
// 물 가운데 서 있거나 건너는 동안에는 떠나온 기슭이 이쪽이다
export const mine = (me) => (inBed(me.x, me.z) ? (me.bank ?? sideOf(me.x, me.z)) : sideOf(me.x, me.z));
const banks = (me) => {
  if (!inBed(me.x, me.z)) {
    me.bank = sideOf(me.x, me.z);
    return;
  }
  if (!me.via && !me.swim) {
    const E = ends(me.z),
      a = part(me.x, me.z),
      w = part(E.w[0] - 0.4, me.z),
      e = part(E.e[0] + 0.4, me.z);
    if (a && (a === w) !== (a === e)) me.bank = a === w ? 'w' : 'e';
  }
  me.bank ??= sideOf(me.x, me.z);
};
const twin = (k) => (k[0] === 'c' ? (k[2] === 'w' ? 'c:e:' : 'c:w:') + k.split(':')[2] : null);
const midOf = (q) => q.p ?? [(q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2, (q.a[2] + q.b[2]) / 2],
  near3 = (a, b, e) => abs(a[0] - b[0]) < e && abs(a[1] - b[1]) < e && abs(a[2] - b[2]) < e,
  flat3 = (a, b) => abs(a[0] - b[0]) < 0.3 && abs(a[2] - b[2]) < 0.3,
  laid = (q) => !q.grow && !(q.rests ?? []).some((i) => i >= 0),
  same = (p, q) =>
    p.x === q.x &&
    (laid(p) && laid(q)
      ? /* 땅에 놓인 것의 높이는 땅이 정한다. 놓인 데와 제 크기만 본다 */ abs(abs(p.b[1] - p.a[1]) - abs(q.b[1] - q.a[1])) < 0.3 &&
        ((flat3(p.a, q.a) && flat3(p.b, q.b)) || (flat3(p.a, q.b) && flat3(p.b, q.a)))
      : q.grow || p.grow
        ? !!p.wall === !!q.wall && near3(p.a, q.a, 0.05)
        : (near3(p.a, q.a, 0.3) && near3(p.b, q.b, 0.3)) || (near3(p.a, q.b, 0.3) && near3(p.b, q.a, 0.3)));
const kindOf = (q) =>
    q.wall
      ? 14
      : q.tough
        ? 15
        : q.post
          ? 0
          : q.bar
            ? q.big
              ? 6
              : 1
            : q.slope
              ? 2
              : q.sheet
                ? 3
                : q.run
                  ? 10
                  : q.roll
                    ? 4
                    : q.leaf
                      ? 8
                      : q.side
                        ? 7
                        : q.bed
                          ? 9
                          : 1,
  refOf = (k) => (isStood(k) ? siteAt(k) : k.split('|')[0]),
  still = (k) => k[0] !== 'c'; // 물을 건너는 데가 아니면 가만히 서 있는 것이다
// 놓은 조각과 그림의 조각을 짝짓는다. up 은 높이만 이만큼 달라도 같은 조각으로 본다(높은 쪽을 올려 맨 것)
const pairs = (P, L, up) => {
  const took = new Set(),
    hit = P.map((q) => {
      let b = -1,
        bd = 1e9;
      L.forEach((o, i) => {
        if (
          took.has(i) ||
          !(up
            ? o.x === q.x &&
              kindOf(o) === kindOf(q) &&
              abs(midOf(q)[0] - midOf(o)[0]) < 0.35 &&
              abs(midOf(q)[2] - midOf(o)[2]) < 0.35 &&
              abs(midOf(q)[1] - midOf(o)[1]) < up
            : same(q, o))
        )
          return;
        const d = abs(midOf(q)[2] - midOf(o)[2]) + abs(midOf(q)[0] - midOf(o)[0]) + abs(midOf(q)[1] - midOf(o)[1]);
        if (d < bd) {
          bd = d;
          b = i;
        }
      });
      if (b >= 0) took.add(b);
      return b;
    });
  return { hit, took };
};
// ---- 마음: 제 기억에 있는 것만 받는다
export const barred = (me, ref) => !!D && !!me.mem.deep && !me.mem.way && across(me, ref);
// 그리로 가려면 물을 건너야 하나
const across = (me, ref) => {
  const o = ref && /^p\d/.test(ref) ? me.mem.seen[ref.slice(1)] : null,
    p = o?.x !== undefined ? [o.x, o.z] : !ref || ref[0] === 'p' ? null : POS[ref];
  return !!p && sideOf(...p) !== mine(me);
};
// 건널 수 있는 줄 아는 여울도 버틸 만한 한계에 가까울수록 꺼린다. 얼마나 가까운지는 마지막으로 본 물에서 안다. 다리 위로 가면 0이다
export const fording = (me, c, s) => {
  const W = D && me.mem.way;
  if (!W?.hard || !s.some((k) => k.a === '이동' && !/^c:/.test(k.to ?? '') && across(me, k.to ?? ''))) return 0;
  return wading(me, c).v * W.hard * W.hard;
};
// 버티지 못할 물인 줄 알면서도 들어서는 걸음. 얼마나 꺼려지는지는 겁과 어둠과 비와 지금 몸에서 나온다
export const wading = (me, c) => {
  const k = `c:${mine(me)}:${me.mem.deep.z}`;
  spotOf(k);
  return {
    v: 30 + 30 * me.t.겁 + (c.dark > 0.5 || c.rain ? 30 : 0) + me.sick * 0.3 + (me.age < 14 || me.age > 65 ? 40 : 0),
    s: (to) => [...(me.at === k ? [] : [{ a: '이동', to: k }]), { a: '이동', to, ford: 1 }],
  };
};
const go = (to) => ({ a: '이동', to }),
  mv = (x, n, from, to, o) => (isBody(to) ? grab(x, n, from, o) : loose(x, n, to, o));
// 끝이 멀어 보이는 일은 손이 덜 간다. 남은 일이 며칠 치인지와 얼마나 부지런한지에서 나온다. 잠정
const longing = (me, mins) => 1 / (1 + mins / 480 / (2 + 4 * me.t.부지런));
export function building(me, c, add, calm, H) {
  /* 집은 저쪽이고 몸은 다 되었다: 버티지 못할 물인 줄 알면서도 들어선다 */ if (!homeOK(me) && me.mem.deep && c.t - (me.mem.stuck ?? c.t) > 1440) {
    const v =
      ((c.t - me.mem.stuck) / 1440) * 2.2 +
      Math.max(0, me.g.허기 - 55) * 0.5 +
      (me.sick > 40 ? 6 : 0) -
      14 * me.t.겁 -
      (c.dark > 0.5 || c.rain ? 30 : 0);
    {
      const k = `c:${mine(me)}:${me.mem.deep.z}`;
      spotOf(k);
      add('불편', v, [...(me.at === k ? [] : [go(k)]), { a: '이동', to: me.home, ford: 1 }], {});
    }
  }
  const able = ripe(me, 14);
  if (able <= 0 || me.g.피로 > 74) return;
  const id = P_(me.id),
    D0 = (r) => (me.at === r ? 0 : c.dist(r)),
    homey = !barred(me, me.home),
    base = homey ? me.home : null,
    cx = CORDS()
      .map((x) => [x, H.held(me, x) * 3 + (base ? H.bel(me, base, x) : 0)])
      .sort((a, b) => b[1] - a[1])[0][0],
    tool = digger(me, homey ? me.home : null);
  for (const k in me.mem.pic ?? {}) {
    const I = me.mem.irk?.[k],
      p = me.mem.pic[k],
      N = p.next,
      ref = refOf(k),
      inn = HOMES[ref];
    if (inn && ref !== me.home && !isStood(k)) continue;
    if (!I || p.none || !N || (p.begun || k[0] === 'l' ? 0.5 : p.parts?.length === 1 ? 0.8 : 1.5) > I.n) continue;
    /* 조각 하나면 되는 일은 한 번 겪고도 하고, 여럿이 드는 일은 거듭 겪어야 나선다 */ if (c.late && k[0] !== 'l') continue;
    if (c.rain && k[0] !== 'l' && !inn) continue;
    const put = k[0] === 'c' ? add : k[0] === 'l' ? add : calm,
      eager =
        Math.min(6, I.n) * 3.4 * able * (0.55 + 0.75 * me.t.부지런) +
        (me.sk[JOIN.key] ?? 0) * 4 +
        (p.begun ? 8 : 0) +
        (k[0] === 'l' ? (c.rain ? 22 : 12) : 0),
      work = (o) => ({ a: '손쓰기', b: { ref }, span: k, ...o });
    if (barred(me, ref)) continue;
    /* 물을 겪고 고른 자리는 바닥부터 돋운다. 판 데로 간 물이 남의 집에 들었다고 들었으면 돌려 준다 */ if (isSite(k)) {
      const o = me.mem.ct?.[k + '^'],
        Y = me.mem.sorry?.[k + '^'],
        turn = Y && o && !o.avoid?.includes(Y.to);
      if (H.dig && (!o?.whole || turn)) {
        put(
          '불편',
          eager + (turn ? 9 * me.t.인정 : 6) - H.cost(me, D0(ref) + 30, c),
          [
            ...(H.held(me, tool) < 1 && base && H.bel(me, base, tool) >= 1 ? [...(me.at === base ? [] : [go(base)]), mv(tool, 1, base, id)] : []),
            go(ref),
            ...Array.from({ length: turn ? 1 : 3 }, () => ({
              a: '손쓰기',
              by: JOIN.dig,
              p: H.dig,
              b: { ref },
              ditch: k + '^',
              ...(turn ? { around: Y.to } : {}),
            })),
          ],
          { key: JOIN.key },
        );
        continue;
      }
    }
    if (N.mend) {
      const need = N.cords - H.held(me, cx),
        s = [];
      if (need > 0) {
        if (!base || H.bel(me, base, cx) < need) {
          const q = H.craft(me, cx, c, eager);
          if (q) put('불편', q.v, q.s, { key: q.key, x: cx });
          continue;
        }
        s.push(...(me.at === base ? [] : [go(base)]), mv(cx, need, base, id));
      }
      put(
        '불편',
        eager + 3 - H.cost(me, D0(ref) + 35, c),
        [...s, ...(me.at === ref && !s.length ? [] : [go(ref)]), work({ by: JOIN.by, p: JOIN.as[5], mend: 1 })],
        { key: JOIN.key },
      );
      continue;
    }
    if (N.undo) {
      put('불편', eager + 2 - H.cost(me, D0(ref) + 12, c), [...(me.at === ref ? [] : [go(ref)]), work({ by: JOIN.by, p: JOIN.as[12], undo: 1 })], {
        key: JOIN.key,
      });
      continue;
    }
    if (N.dredge) {
      add(
        '불편',
        eager + 12 - H.cost(me, D0(k) + 14, c),
        [
          ...(H.kg(me.hand) > 3 && base ? [go(base), ...Object.keys(me.hand).map((x) => mv(x, 99, id, base))] : []),
          ...(me.at === k ? [] : [go(k)]),
          work({ by: JOIN.dig, p: JOIN.as[13], dredge: 1 }),
        ],
        { key: JOIN.key },
      );
      continue;
    }
    if (N.pour) {
      const src = N.src,
        n = Math.max(1, Math.floor((H.strong(me) - H.kg(me.hand)) / X[N.pour].w));
      if (H.held(me, N.pour) < 1 && (H.strong(me) - H.kg(me.hand) < X[N.pour].w || !src)) {
        if (H.kg(me.hand) > 1 && base) for (const x in me.hand) put('불편', 6, [go(base), mv(x, 99, id, base)], { x });
        continue;
      }
      put(
        '불편',
        (eager + 4) * longing(me, (N.left / n) * (src ? 2 * c.span(src, k) + 6 : 6)) - H.cost(me, D0(src) + c.span(src, k) + 4, c) * 0.6,
        [
          ...(H.held(me, N.pour) >= 1 ? [] : [...(me.at === src ? [] : [go(src)]), mv(N.pour, n, src, id)]),
          go(k),
          work({ by: JOIN.dig, p: JOIN.as[11], pour: N.pour }),
          ...(src
            ? Array.from({ length: Math.max(0, Math.min(8, Math.ceil(N.left / n)) - 1) }, () => [
                go(src),
                mv(N.pour, n, src, id),
                go(k),
                work({ by: JOIN.dig, p: JOIN.as[11], pour: N.pour }),
              ]).flat()
            : []),
        ],
        { key: JOIN.key, x: N.pour },
      );
      continue;
    } /* 나선 김에 여러 짐을 잇달아 나른다 */
    const x = N.x,
      need = Math.max(0, N.cords - H.held(me, cx)),
      s = [];
    let at = me.at,
      m = 0;
    const step = (r) => {
      if (at !== r) {
        s.push(go(r));
        m += at === me.at ? c.dist(r) : c.span(at, r);
        at = r;
      }
    };
    if (N.hi && !(p.stool > 0)) {
      let q = STEPS().find((x) => H.held(me, x) >= 1),
        src = null;
      if (!q)
        for (const y of STEPS())
          for (const r of Object.keys(me.mem.stock))
            if (r !== ref && (r[0] !== 'h' || r === base) && !barred(me, r) && H.bel(me, r, y) >= 1 && (!src || c.span(r, ref) < c.span(src, ref))) {
              q = y;
              src = r;
            }
      /* 전에 딛고 일하던 데에 두고 온 것도 가져온다 */ if (!q) continue;
      if (src) {
        step(src);
        s.push(mv(q, 1, src, id));
      }
      step(ref);
      s.push(mv(q, 1, id, ref));
      put('불편', eager + 3 - H.cost(me, m + 4, c), s, { key: JOIN.key, x: q });
      continue;
    }
    if (need > 0) {
      const src =
        base && H.bel(me, base, cx) >= need
          ? base
          : Object.keys(me.mem.stock).find((r) => r !== me.home && r[0] !== 'h' && !barred(me, r) && H.bel(me, r, cx) >= need);
      if (!src) {
        const q = H.craft(me, cx, c, eager);
        if (q) put('불편', q.v, q.s, { key: q.key, x: cx });
        continue;
      }
      step(src);
      s.push(mv(cx, need, src, id));
    }
    if (N.post && base && H.held(me, tool) < 1 && H.bel(me, base, tool) >= 1) {
      step(base);
      s.push(mv(tool, 1, base, id));
    }
    const here = p.loose?.[x] ?? 0,
      far = () => {
        let b = null;
        for (const r in me.mem.stock) {
          if (r === ref || (r[0] === 'h' && r !== me.home) || barred(me, r)) continue;
          if (H.bel(me, r, x) >= 1 && (!b || c.span(r, ref) < c.span(b, ref))) b = r;
        }
        return b;
      };
    if (N.big) {
      if (here >= 1) {
        step(ref);
        s.push(work({ by: JOIN.by, p: JOIN.as[N.kind], x }));
        put('불편', eager + 4 - H.cost(me, m + 25, c), s, { key: JOIN.key, x });
        continue;
      }
      const src = far(),
        q = H.mate(me);
      if (!src || !q) continue;
      if (!(me.at === src && need <= 0 && c.near.some((o) => o.id === q)))
        s.push(go('p' + q), { a: '말', to: q, c: bid(me.id, { a: '이동', w: q, to: src, with: me.id, x }) }, ease(4));
      s.push(go(src), grab(x, 1, src, { to: ref, pair: q }), work({ by: JOIN.by, p: JOIN.as[N.kind], x }));
      put('불편', eager + 4 - H.cost(me, D0(src) + 40, c), s, { key: JOIN.key, x, whom: q });
      continue;
    }
    if (N.many && H.held(me, x) < 1 && H.strong(me) - H.kg(me.hand) < X[x].w) {
      if (base && H.kg(me.hand) > 0.3)
        put('불편', eager, [...(me.at === base ? [] : [go(base)]), ...Object.keys(me.hand).map((y) => mv(y, 99, id, base))], { key: JOIN.key });
      continue;
    } /* 손이 차 있으면 먼저 내려놓는다 */
    const cap = Math.max(1, Math.min(N.many ?? N.n, Math.floor((H.strong(me) - 0.6 - (N.post ? 1.4 : 0)) / X[x].w), N.many ? 20 : 3)),
      miss = cap - H.held(me, x);
    if (miss > 0) {
      if (here >= 1) {
        step(ref);
        const F = p.lie?.[x] ?? [],
          n = Math.min(miss, here);
        for (const o of F.slice(0, n)) s.push(mv(x, 1, ref, id, { off: o }));
        if (n > F.length) s.push(mv(x, n - F.length, ref, id)); /* 흩어진 것은 떨어진 데로 가서 줍는다 */
      } else {
        const src = far();
        if (!src) continue;
        step(src);
        s.push(mv(x, miss, src, id));
      }
    }
    step(ref);
    for (let i = 0; i < (N.many ? 1 : Math.max(1, Math.min(cap, here || cap))); i++)
      s.push(work({ by: N.post ? JOIN.dig : JOIN.by, p: JOIN.as[N.kind], x }));
    if (N.many) {
      /* 나선 김에 여러 짐을 잇달아 나른다 */ const src = here >= 1 ? ref : far(),
        n = Math.max(1, Math.min(20, Math.floor((H.strong(me) - 0.6) / X[x].w)));
      for (let i = 0; src && i < Math.min(7, Math.ceil(N.many / n) - 1); i++)
        s.push(go(src), mv(x, n, src, id), go(ref), work({ by: JOIN.by, p: JOIN.as[N.kind], x }));
    }
    put(
      '불편',
      eager * (N.many ? longing(me, (N.many / Math.max(1, cap)) * (2 * m + 6)) : 1) - H.cost(me, m + (N.post ? 30 : 12) * (N.many ? 2 : cap), c),
      s,
      { key: JOIN.key, x },
    );
  }
}
// ---- 세계 쪽
// 헐린 것이 쌓인 모양: 서 있던 줄을 따라 밑이 넓고 위로 갈수록 좁은 더미. 흙덩이가 담처럼 곧게 쌓이지는 않는다
const SPIN = [
  [1, 0],
  [0.866, 0.5],
  [0.5, 0.866],
  [0, 1],
  [-0.5, 0.866],
  [-0.866, 0.5],
];
const heapAt = (n, row, w, sz, mp, h, soil) => {
  const P = [];
  let C0 = 3,
    all = 0;
  while (all < n) {
    C0++;
    all = 0;
    for (let y = 0; y < C0 && y < row; y++) all += (row - y) * (C0 - y);
  }
  for (let y = 0; P.length < n; y++) {
    const R = row - y,
      C = C0 - y;
    for (let k = 0; k < R * C && P.length < n; k++) {
      const j = P.length,
        a = (k % R) - (R - 1) / 2 + (((j * 7) % 5) - 2) * 0.07,
        b = Math.floor(k / R) - (C - 1) / 2 + (((j * 11) % 7) - 3) * 0.05,
        x = mp[0] + w[2] * a * sz + w[0] * b * sz,
        z = mp[2] - w[0] * a * sz + w[2] * b * sz;
      P.push([r3(x), r3(soil(x, z) + h * (1 + 1.8 * y)), r3(z), ...SPIN[(j * 5) % 6]]);
    }
  }
  return P;
};
export const Span = {
  // 분마다 저마다 어느 기슭 사람인지 적어 둔다. 묻는 쪽은 읽기만 한다
  banked() {
    if (D) for (const p of this.p) if (p) banks(p);
  },
  spanAt(k) {
    if (isStood(k)) return this.frame(k);
    return this.frames?.find((f) => f.k === k || (f.z !== undefined && k[0] === 'c' && +k.split(':')[2] === f.z));
  },
  // 다 이어졌나: 첫 끝에서 마지막 끝까지 발 디딜 조각이 끊이지 않는다
  linked(f) {
    return !!this.runOf(f);
  },
  // 그 사람이 본 적 있는, 이어진 것
  knownWay(me) {
    return (this.frames ?? []).filter((f) => me.mem.fr?.[f.k] && this.linked(f));
  },
  // 끊이지 않는 조각의 두 끝. 이쪽 땅과 저쪽 땅에서 걸어서 닿아야 한다. 메운 둑 위에 얹힌 짧은 것도 이어지면 길이다
  runOf(f) {
    if (!f || f.z === undefined || !f.parts.length) return null;
    if (f.rv === this.fv && f.rt === this.t && f.rq !== undefined) return f.rq;
    /* 물이 불고 줄면 디딜 데도 바뀐다 */ const E = ends(f.z),
      L = f.parts
        .filter((q) => q.run)
        .map((q) => (q.a[0] < q.b[0] ? [q.a[0], q.b[0]] : [q.b[0], q.a[0]]))
        .sort((a, b) => a[0] - b[0]);
    let r = null;
    if (L.length) {
      const a0 = L[0][0];
      let x = L[0][1];
      for (const [a, b] of L) if (a <= x + 0.02) x = Math.max(x, b);
      const a = Math.max(a0, E.w[0]),
        b = Math.min(x, E.e[0]),
        okW = a <= E.w[0] + 0.02 || (this.stands(a - 0.1, f.z) && part(a + 0.1, f.z) === part(E.w[0] - 0.6, f.z)),
        okE = b >= E.e[0] - 0.02 || (this.stands(b + 0.1, f.z) && part(b - 0.1, f.z) === part(E.e[0] + 0.6, f.z));
      if (okW && okE && b > a) r = [r3(a), r3(b)];
    }
    f.rv = this.fv;
    f.rt = this.t;
    f.rq = r;
    return r;
  },
  // 그리로 건널 수 있나
  // 이 여울에서 가장 버거운 데가 버틸 수 있는 한계의 얼마나 되나 (0~1). 그 둘레에서 가장 나은 길로 센다
  strain(z) {
    if (this.linked(this.spanAt('c:w:' + z)) || !LV.H) return 0;
    let best = 1;
    for (let dz = -2; dz <= 2; dz += 0.5) {
      const E = ends(z + dz);
      let m = 0;
      for (let x = E.w[0]; x <= E.e[0]; x += 0.25) {
        const d = this.deepAt(x, z + dz);
        m = Math.max(m, d / D.lim[0], (d * this.fastAt(x, z + dz, d)) / D.lim[2]);
      }
      best = Math.min(best, m);
    }
    return best;
  },
  passes(z) {
    const E = ends(z);
    if (this.linked(this.spanAt('c:w:' + z))) return true;
    return LV.H && part(E.w[0] - 0.6, z) === part(E.e[0] + 0.6, z);
  },
  // 건너기 좋은 데를 고른다: 좁고, 온 길에서 멀지 않은 데
  narrows(x, z) {
    let b = null,
      bs = 1e9;
    for (let i = -24; i <= 24; i++) {
      const v = i * 0.5;
      if (abs(v - z) > 15) continue;
      const E = ends(v);
      if (!free(E.w[0] - 0.7, v) || !free(E.e[0] + 0.7, v)) continue;
      const s = D.half(v) * 8 + 0.1 * abs(v - z);
      if (s < bs) {
        bs = s;
        b = v;
      }
    }
    void x;
    return b;
  },
  // 눈에 드는 먼 것: 물 건너 나무에 달린 것도 보인다. 건널 데가 생기거나 없어진 것도 본다
  farther(me) {
    if (this.nook(me) || darkAt(this.h) > 0.6) return;
    const t = this.t;
    for (const s in GROUND.ROOTED)
      if (s !== me.at && me.mem.place[s]) {
        const p = POS[s],
          d = sq(p[0] - me.x) + sq(p[1] - me.z);
        if (d < 210)
          for (const x of GROUND.ROOTED[s]) {
            const n = this.has(s, x);
            M.note(me, s, x, n < 1 ? 0 : Math.max(1, Math.round(n / 5) * 5), t);
          }
      }
    if (!D) return;
    for (const f of this.frames ?? []) if (f.z !== undefined) this.saw(me, f);
    const W = me.mem.way;
    if (W && sq(spotOf(W.k)[0] - me.x) + sq(W.z - me.z) < 150 && !this.passes(W.z)) this.lostWay(me, W);
    else if (W && sq(spotOf(W.k)[0] - me.x) + sq(W.z - me.z) < 150 && !(W.t > this.t - 30 && W.hard !== undefined)) {
      W.t = this.t;
      W.hard = Math.round(this.strain(W.z) * 100) / 100;
    }
    if (!me.mem.way)
      for (const f of this.knownWay(me))
        if (abs(f.z - me.z) < 14 && abs(D.mid(f.z) - me.x) < 12 && f.k !== me.mem.way?.k) {
          const k = `c:${mine(me)}:${f.z}`;
          spotOf(k);
          me.mem.way = { k, z: f.z, t };
          if (f.lone ?? !f.by) this.knew(me, '건널 데를 봄', k, { at2: k });
          break;
        }
    if (!me.mem.way && me.mem.deep && abs(me.mem.deep.z - me.z) < 9 && abs(D.mid(me.z) - me.x) < 9 && this.passes(me.mem.deep.z)) {
      me.mem.way = { k: me.mem.deep.k, z: me.mem.deep.z, t };
      this.knew(me, '건널 데를 봄', me.mem.deep.k, { at2: me.mem.deep.k });
    }
  },
  lostWay(me, W) {
    delete me.mem.way;
    me.mem.deep ??= { k: W.k, z: W.z, t: this.t };
    const s = mine(me),
      k = `c:${s}:${W.z}`;
    spotOf(k);
    me.mem.deep = { ...me.mem.deep, k, z: W.z };
    irk(me, k, 3, this.t, 0);
    this.knew(me, '길이 끊긴 것을 봄', k, { at2: k });
    if (me.mem.pic) delete me.mem.pic[k];
  },
  // 놓인 것이 눈에 들어온다. 무엇이 놓였는지는 보이지만 무엇을 더 놓을지는 보이지 않는다
  saw(me, f) {
    const c = f.z !== undefined ? [D.mid(f.z), f.z] : f.edge ? [me.x, me.z] : [f.g.cx, f.g.cz];
    if (sq(c[0] - me.x) + sq(c[1] - me.z) > 150) return;
    (me.mem.fr ??= {})[f.k] = { whole: !!f.done, tilt: f.tilt ?? 0, n: f.parts.length, drip: !!f.drip, t: this.t, free: 1 };
    if (f.by !== me.id && f.proof && f.done && me.age > 10) {
      /* 비와 바람에 버틴 것을 보면 그 모양을 배운다 */ const S = style(me),
        P = f.proof,
        c = {};
      if (P.wind) {
        const deep = Math.min(0.62, P.deep),
          turns = Math.min(4, P.turns);
        if (deep > S.deep + 0.03) c.deep = deep;
        if (turns > S.turns) c.turns = turns;
      }
      if (P.rain && Math.min(0.46, f.tilt) > S.tilt + 0.03) c.tilt = f.tilt;
      if (Object.keys(c).length) {
        Object.assign((me.mem.craft ??= {}), c);
        this.knew(me, '보고 배움', JOIN.key, { of: f.by, use: Object.keys(c)[0], at2: f.ref });
      }
    }
  },
  eyes(me) {
    for (const f of this.frames ?? []) if (this.views(me, f)) this.saw(me, f);
  },
  // 저 이어진 것이 보이나: 사이에 다른 벽이 없다
  views(me, f) {
    const c = f.z !== undefined ? [D.mid(f.z), f.z] : [f.g?.cx ?? f.parts[0]?.a[0] ?? me.x, f.g?.cz ?? f.parts[0]?.a[2] ?? me.z];
    for (const o of this.between(me.x, me.z, ...c)) if (o.g.f !== f) return false;
    return true;
  },
  // 식구가 저마다 다른 데를 마음에 두었으면 더 벌여 놓은 쪽으로 모은다. 비슷하면 짓는 일을 더 아는 쪽을 따른다
  agree(q, k, me) {
    const I = (q.mem.irk ??= {}),
      own = Object.keys(I).find((o) => isSite(o) && o !== k);
    if (!own) return true;
    if (q.home !== me.home) return false;
    const far = (o) => {
        const c = this.cut2(o + '^');
        return (c ? c.cells.filter((n) => n.up).length / c.cells.length : 0) * 2 + (this.spanAt(o)?.parts.length ?? 0) / 10;
      },
      a = far(own),
      b = far(k);
    if (a > b + 0.2 || (a >= b - 0.2 && (me.sk[JOIN.key] ?? 0) <= (q.sk[JOIN.key] ?? 0))) {
      if (!q.mem.say.some((o) => o.to === me.id && o.c?.irk === own))
        q.mem.say.push({ to: me.id, c: { s: '새 자리', at: own, irk: own }, t: this.t });
      return false;
    }
    delete I[own];
    if (q.mem.pic) delete q.mem.pic[own];
    return true;
  },
  // 나중에 와서 무너진 자리를 본 사람도 어디가 버티지 못했는지 안다
  ruins(me) {
    for (const o of this.wrecks ?? [])
      if (!(me.mem.fell2?.[o.k] >= o.t) && sq(me.x - o.at[0]) + sq(me.z - o.at[1]) < 60) {
        (me.mem.fell2 ??= {})[o.k] = o.t;
        lesson(me, o.how, o);
        if (o.hands.includes(me.id) || me.mem.irk?.[o.k]) this.knew(me, '무너진 것을 봄', o.x, { at2: o.ref, use: o.how });
      }
  },
  // 이쪽에 먹을 것이 줄고 저쪽에 있는 것을 알면, 막힌 물이 자꾸 마음에 걸린다. 집이 저쪽이면 더하다
  yearn(me) {
    const W = me.mem.deep;
    if (!W || me.mem.way || me.age < 14) return;
    const s = mine(me),
      t = this.t,
      home = POS[me.home] && sideOf(...POS[me.home]) !== s;
    let v = home ? 2.4 : 0;
    if (!home) {
      const near =
          Object.keys(me.mem.stock).reduce(
            (n, r) =>
              n +
              (r[0] !== 'h' && !barred(me, r)
                ? Object.keys(me.mem.stock[r]).reduce(
                    (a, x) =>
                      a +
                      (me.mem.tried[x]?.h
                        ? Math.min(40, M.held2(me, r, x)) * me.mem.tried[x].h
                        : me.mem.tried[x]?.raw
                          ? Math.min(40, M.held2(me, r, x)) * 16
                          : 0),
                    0,
                  )
                : 0),
            0,
          ) *
            0.35 +
          M.foodAt(me, me.home),
        over = Object.keys(me.mem.stock).reduce(
          (n, r) =>
            n +
            (r[0] !== 'h' && barred(me, r)
              ? Object.keys(me.mem.stock[r]).reduce((a, x) => {
                  const e = X[x] ? M.eff(me, x) : null;
                  return a + (e && !e.ill ? M.held2(me, r, x) * e.h : 0);
                }, 0)
              : 0),
          0,
        ),
        lack = Math.max(0, Math.min(1, 1.15 - near / (this.mates(me.home).length * 190)));
      if (over > 60) v = 0.12 + 1.5 * lack;
    }
    const k = `c:${s}:${W.z}`;
    spotOf(k);
    if (v > 0) irk(me, k, v, t, 420);
  },
  // 하려던 길이 물에 막혔다. 처음이면 발을 담가 보고, 어디까지 버틸 수 있는지 안다
  brink(me, s, to) {
    if (!s.br) {
      const W = me.mem.way ?? me.mem.deep,
        z = W ? W.z : this.narrows(me.x, me.z);
      if (z === null) return false;
      const a = mine(me),
        E = ends(z);
      s.br = { z, a };
      this.moved(me, { to: 'c:' + a + ':' + z });
      const p = E[a],
        d = a === 'w' ? -1 : 1;
      this.head(me, null, this.stand(me, [p[0] + d * 0.45, z]));
      return;
    }
    const { z, a } = s.br,
      k = `c:${a}:${z}`;
    spotOf(k);
    if (!s.wd) {
      if (me.mem.way && !this.passes(z)) {
        this.look(me);
        if (me.mem.way) this.lostWay(me, me.mem.way);
        this.emit({ w: me.id, a: '몸', s: '길이 끊김', to: k });
        return false;
      }
      if (this.passes(z)) {
        me.mem.way = { k, z, t: this.t };
        s.br = null;
        return;
      }
      if (me.mem.deep) return false;
      const E = ends(z),
        p = E[a],
        q = E[a === 'w' ? 'e' : 'w'],
        L = abs(q[0] - p[0]),
        d = q[0] > p[0] ? 1 : -1;
      let e = 0,
        deep = 0,
        fast = 0;
      for (let u = 0; u < L; u += 0.1) {
        const x = p[0] + d * u;
        if (!this.stands(x, z)) {
          deep = this.deepAt(x, z);
          fast = this.fastAt(x, z);
          break;
        }
        e = u;
      }
      s.wd = { d: r1(deep), v: r1(fast) };
      me.path = [
        [p[0] + d * e, z],
        [p[0] - d * 0.5, z],
      ];
      me.spot = [p[0] - d * 0.5, z];
      me.dest = null;
      me.wade = 1;
      return;
    }
    me.wade = 0;
    me.wet = Math.min(100, me.wet + 35 + 20 * s.wd.d);
    me.g.피로 = Math.min(100, me.g.피로 + 5);
    me.mem.deep = { k, z, t: this.t, d: s.wd.d, v: s.wd.v };
    irk(me, k, 1.3, this.t, 0);
    this.emit({ w: me.id, a: '몸', s: '물에 막힘', dp: s.wd.d, v: s.wd.v, to: k, goal: to });
    me.mem.say.push(
      ...this.p
        .filter((q) => q && q !== me && q.age > 13)
        .map((q) => ({ to: q.id, c: { s: '물에 막힘', at: k, irk: k, dp: s.wd.d }, t: this.t })),
    );
    return false;
  },
  heardDeep(q, k) {
    if (k[0] !== 'c' || q.mem.deep) return;
    const z = +k.split(':')[2];
    q.mem.deep = { k: `c:${sideOf(q.x, q.z)}:${z}`, z, t: this.t };
    spotOf(q.mem.deep.k);
  },
  // 길: 이어진 땅이 아니면 놓아 둔 것을 밟고 간다
  legs(me, a, to) {
    if (!D || part(...a) === part(...to)) return this.goes(me, a, to);
    const f = this.knownWay(me).sort((p, q) => abs(p.z - a[1]) - abs(q.z - a[1]))[0];
    if (!f) return route(a, a);
    const s = sideOf(...a),
      [x0, x1] = this.runOf(f),
      A = [s === 'w' ? x0 : x1, f.z],
      B = [s === 'w' ? x1 : x0, f.z],
      d = s === 'w' ? -1 : 1,
      runs = f.parts.filter((q) => q.run),
      at = (x) => {
        const L = runs.filter((q) => Math.min(q.a[0], q.b[0]) <= x + 0.02 && Math.max(q.a[0], q.b[0]) >= x - 0.02);
        return L.length ? L.reduce((n, q) => n + (q.a[2] + q.b[2]) / 2, 0) / L.length : f.z;
      },
      P = [];
    for (let i = 0; i <= 6; i++) {
      const x = A[0] + ((B[0] - A[0]) * i) / 6;
      P.push([r3(x), r3(at(x))]);
    }
    me.via = f.k;
    return [...route(a, [A[0] + d * 0.45, f.z]), ...P, ...route([B[0] - d * 0.45, f.z], to)];
  },
  // 놓은 것의 윗면 높이. 화면과 물이 쓴다
  deckAt(x, z) {
    for (const f of this.frames ?? [])
      if (f.z !== undefined && abs(z - f.z) < 1.2) {
        let y = null;
        for (const q of f.parts)
          if (q.run) {
            const u = (x - q.a[0]) / (q.b[0] - q.a[0]);
            if (u >= -0.02 && u <= 1.02 && abs(q.a[2] + (q.b[2] - q.a[2]) * u - z) < 0.35)
              y = Math.max(y ?? -9, q.a[1] + (q.b[1] - q.a[1]) * u + q.r);
          }
        if (y !== null) return y;
      }
    return null;
  },
  // 밟고 지나는 동안: 무게가 실리고, 좁으면 발이 미끄러진다
  tread(me, tr) {
    if (!me.via && !me.wade && !me.plan?.some((o) => o.span) && tr.some((p) => inBed(...p) && this.deepAt(...p) > 0.3)) {
      me.wet = Math.min(100, me.wet + 14);
      if (this.t - (me.mem.soaked ?? -1e9) > 120) {
        me.mem.soaked = this.t;
        if ((me.mem.wets = (me.mem.wets ?? 0) + 1) === 5) {
          (me.mem.craft ??= {}).dry = 1;
          irk(me, `c:${mine(me)}:${Math.round(me.z * 2) / 2 === me.mem.deep?.z ? me.mem.deep.z : (me.mem.deep?.z ?? 2)}`, 2.5, this.t, 0);
          this.knew(me, '발이 시림', me.mem.deep?.k, { at2: me.mem.deep?.k });
        }
      }
    }
    const gone = me.via && !this.linked(this.spanAt(me.via));
    if (gone && !inBed(me.x, me.z)) {
      this.stop(me);
      me.via = null;
      this.look(me);
      return;
    } /* 건너려던 것이 눈앞에서 없어졌다 */
    if (
      !me.wade &&
      inBed(me.x, me.z) &&
      !this.stands(me.x, me.z, 1.15) &&
      !this.stands(me.x + 0.3, me.z) &&
      !this.stands(me.x - 0.3, me.z) &&
      this.deckAt(me.x, me.z) === null
    ) {
      this.plunge(me, me.via ?? `c:${mine(me)}:${me.mem.deep?.z ?? 2}`, me.via ? '떠내려감' : '물이 불어남');
      return;
    }
    if (!me.via) return;
    const f = this.spanAt(me.via);
    if (!f) return;
    const xs = tr.map((p) => p[0]).filter((x, i) => inBed(x, tr[i][1]));
    if (tr.length > 1 && xs.length) {
      const a = Math.min(...tr.map((p) => p[0])),
        b = Math.max(...tr.map((p) => p[0])),
        W = this.heft(me) * G;
      f.used = this.t;
      const x0 = me.x,
        v = this.gustNow();
      for (let x = a; x <= b; x += 0.12)
        if (inBed(x, f.z)) {
          me.x = x;
          if (this.bearFree(f, v, { id: me.id, x, W })) return;
        }
      me.x = x0;
      const runs = f.parts.filter((q) => q.run),
        wide = Math.max(0.12, (runs.length / Math.max(1, new Set(runs.map((q) => Math.round(midOf(q)[0]))).size)) * 2 * (runs[0]?.r ?? 0.05)),
        p =
          4 *
          sq(0.15 / wide) *
          (1 + M.kg(me.hand) / 10) *
          (this.sky === '비' ? 2 : 1) *
          (0.7 + 0.5 * (me.g.피로 / 100)) *
          (this.t - (me.mem.dunk ?? -1e9) < 4320 ? 0.5 : 1);
      if (this.dice(190 + me.id) % 1000 < p) {
        const c = (me.mem.craft ??= {});
        c.wide = Math.max(c.wide ?? 0, wide + 0.12);
        this.plunge(me, f.k, '미끄러짐');
        this.repic(f.k);
        return;
      }
    }
    if (!me.path || !me.path.some((p) => inBed(...p))) if (!inBed(me.x, me.z)) me.via = null;
  },
  // 물에 빠진다. 들고 있던 것은 떠내려가고, 물살에 밀려 가까운 기슭으로 기어 나온다
  plunge(me, k, how) {
    if (me.sleep) this.wake(me);
    const v = this.fastAt(me.x, me.z),
      d = this.deepAt(me.x, me.z),
      bad = this.drown(me, d, v);
    for (const x of Object.keys(me.hand)) for (const l of this.take(P_(me.id), x, 99)) this.adrift(x, l, me.x, me.z);
    this.stop(me);
    if (bad >= 96) {
      me.z += Math.min(5, v * 2.4);
      const E0 = ends(Math.max(-20, Math.min(20, me.z)))[me.x < D.mid(me.z) ? 'w' : 'e'];
      me.x = E0[0];
      me.z = E0[1];
      me.via = null;
      me.wet = 100;
      this.hap(me, '빠짐', { how, to: k, d: r1(d) });
      return this.die(me, null, '숨');
    }
    me.via = null;
    me.wet = 100;
    me.at = null;
    me.g.피로 = Math.min(100, me.g.피로 + 12);
    me.mem.dunk = this.t;
    const z = Math.max(-20, Math.min(20, me.z + Math.min(5, v * 2.4))),
      a = me.x < D.mid(me.z) ? 'w' : 'e',
      E = ends(z)[a];
    let p = [E[0] + (a === 'w' ? -0.5 : 0.5), z];
    for (let i = 0; i < 12 && !free(...p); i++) p = [p[0] + (a === 'w' ? -0.3 : 0.3), p[1]];
    me.x = D.mid(z) + (me.x - D.mid(me.z));
    me.z = z;
    me.swim = { t: this.t + 2, to: p };
    me.pose = null;
    me.y = undefined;
    this.hap(me, '빠짐', { how, to: k, deep2: r1(d) });
  },
  // 물에 뜨는 것은 떠내려가고, 가라앉는 것은 잃는다
  adrift(x, l, a, z, pushed) {
    if (floats(x, l) || pushed) {
      l.at = undefined;
      delete l.P;
      delete l.fall;
      (this.run.afloat ??= []).push({ k: x, l, x: a, z, s: a < D.mid(z) ? -1 : 1, low: floats(x, l) ? 0 : 1 });
      return;
    }
    const ref = this.nearRef(a, z);
    l.at = undefined;
    l.P = [[r3(a), r3(this.bedAt(a, z) + (bodyOf(x).size[1] ?? 0.05)), r3(z), 1, 0]];
    this.put(ref, x, [l], { how: '가라앉음' });
  },
  strand(x, l, a, z) {
    const s = sideOf(a, z),
      ref = Object.keys(SPOTS)
        .filter((q) => sideOf(SPOTS[q].x, SPOTS[q].z) === s)
        .sort((p, q) => sq(SPOTS[p].x - a) + sq(SPOTS[p].z - z) - sq(SPOTS[q].x - a) - sq(SPOTS[q].z - z))[0];
    l.P = [[r3(a + (s === 'w' ? -0.5 : 0.5)), (bodyOf(x).size[1] ?? 0.05) + 0.02, r3(z), 0.17, 0.98]];
    l.at = undefined;
    l.wet = 1;
    this.put(ref, x, [l], { how: '물에 밀려옴' });
  },
  // 물을 사이에 두고 떨어져 있나
  apart2(me, q) {
    return part(me.x, me.z) !== part(q.x, q.z) && mine(me) !== sideOf(q.x, q.z) && !(this.frames ?? []).some((f) => this.linked(f));
  },
  // 떠밀려서라도 건넌다: 물에 들어서면 발이 뜨고, 어느 쪽 기슭에 닿을지는 물이 정한다
  fords(me) {
    const z = me.mem.deep.z,
      a = mine(me),
      E = ends(z),
      v = this.fastAt(D.mid(z), z),
      far = this.dice(230 + me.id) % 100 < 74 - 14 * v;
    me.x = D.mid(z) + (far ? (a === 'w' ? 0.4 : -0.4) : a === 'w' ? -0.4 : 0.4);
    me.z = z;
    void E;
    this.plunge(me, `c:${a}:${z}`, '들어섬');
    return true;
  },
  // 가려는 데가 물 건너이고, 이어진 길이 없나
  halted(me, s) {
    if (s.br) return true;
    const r = s.to;
    if (r === 'x:문' || r[0] === 'p' || me.at === r) return false;
    const p = POS[r];
    if (!p) return false;
    const a = [me.x, me.z];
    return part(...a) !== part(...p) && sideOf(...a) !== sideOf(...p) && !this.knownWay(me).length;
  },
  // 건너편 사람에게 말하려면 물가까지 간다
  bankCall(me, s, q) {
    const a = mine(me),
      z = Math.max(-18, Math.min(18, q.z)),
      E = ends(z)[a];
    if (s.bk) return sq(q.x - me.x) + sq(q.z - me.z) < 260 && this.open(q, me);
    s.bk = 1;
    this.moved(me, s);
    this.head(me, null, this.stand(me, [E[0] + (a === 'w' ? -0.5 : 0.5), z]));
    return undefined;
  },
  // ---- 머릿속 그림
  known(me, k) {
    const W = {},
      add = (x, n) => (W[x] = (W[x] ?? 0) + n);
    for (const r in me.mem.stock)
      if ((r[0] !== 'h' || r === me.home) && !barred(me, r)) for (const x of KITS()) if (me.mem.stock[r][x]) add(x, Math.floor(M.held2(me, r, x)));
    for (const x of KITS()) add(x, Math.floor(this.has(P_(me.id), x)));
    const f = this.spanAt(k);
    for (const q of f?.parts ?? []) add(q.x, 1);
    if (isSite(k))
      for (const L of [
        Object.values(RODS())
          .filter((o) => !o.heavy)
          .map((o) => o.x),
        Object.keys(SHEETS()),
      ])
        W[L.sort((a, b) => (W[b] ?? 0) - (W[a] ?? 0))[0]] = 99;
    /* 오래 머물 것은 자라는 대로 가져다 잇는다 */ return W;
  },
  imagine(me, k) {
    const S = style(me),
      c = me.mem.craft ?? {},
      W = this.known(me, k),
      J = JOIN,
      how = {
        grip: J.cord.tie,
        deep: S.deep,
        turns: S.turns,
        tilt: S.tilt,
        lash: !c.nolash,
        wide: c.wide ?? (me.t.겁 > 0.5 ? 0.3 : 0.14),
        have: this.spanAt(k)?.parts,
      },
      loose = still(k)
        ? []
        : Object.keys(X)
            .filter(
              (x) =>
                X[x].vol &&
                !(
                  c.wash?.[x] &&
                  !(c.vent && X[x].firm) &&
                  this.t - c.wash[x] < 4320
                ) /* 씻겨 나간 것은 한동안 믿지 않는다. 틈이 좁아 빨라진 탓인 줄 알면 무거운 것은 다시 쓴다 */,
            )
            .map((x) => {
              const r = Object.keys(me.mem.stock)
                .filter((q) => q[0] !== 'h' && !barred(me, q) && M.held2(me, q, x) >= 5)
                .sort(
                  (a, b) => sq(POS[a][0] - spotOf(k)[0]) + sq(POS[a][1] - spotOf(k)[1]) - sq(POS[b][0] - spotOf(k)[0]) - sq(POS[b][1] - spotOf(k)[1]),
                )[0];
              return r
                ? { x, n: M.held2(me, r, x), vol: X[x].vol, src: r, far: sqrt(sq(POS[r][0] - spotOf(k)[0]) + sq(POS[r][1] - spotOf(k)[1])) }
                : null;
            })
            .filter(Boolean),
      cloths = Object.values(SHEETS()).sort((a, b) => Math.min(40, W[b.x] ?? 0) * (1 - b.sheds) - Math.min(40, W[a.x] ?? 0) * (1 - a.sheds)),
      kit = {
        rods: Object.values(RODS())
          .filter((o) => W[o.x] > 0 || o.x === J.rod.x)
          .map((o) => ({ x: o.x, half: o.half, r: o.r, w: X[o.x].w, n: W[o.x] ?? 0, ...(o.heavy ? { heavy: 1 } : {}) })),
        sheet: { x: cloths[0].x, a: cloths[0].a, b: cloths[0].b, th: cloths[0].th, n: W[cloths[0].x] ?? 0 },
        loose,
      };
    const own = this.spanAt(k),
      G2 = {
        y: (x, z) => (D ? this.bedAt(x, z) : 0),
        stand: (x, z) =>
          !D ||
          !inBed(x, z) ||
          (this.stands(x, z) &&
            this.deepAt(x, z) < 0.75 &&
            (part(x, z) === part(me.x, me.z) || part(x, z) === part(ends(z)[mine(me)][0] + (mine(me) === 'w' ? -0.5 : 0.5), z))),
        prop: (x, z, y) => y < 2.6 && TREES.some((o) => sq(o[0] - x) + sq(o[1] - z) < 0.2),
        clear: (x, z) => inBed(x, z) || clear(x, z, 0.09) || !!own?.parts.some((q) => q.post && sq(q.b[0] - x) + sq(q.b[2] - z) < 0.06),
      };
    let L = [],
      extra = {};
    if (k[0] === 'c') {
      const [, a, z] = k.split(':'),
        E = ends(+z);
      const d = a === 'w' ? 1 : -1,
        g3 = { ...G2, y: (x, q) => (inBed(x, q) ? this.bedAt(x, q) : 0) },
        v = this.ventAt(+z),
        crest = Math.min(this.bedAt(v - 1.3, +z), this.bedAt(v + 1.3, +z)),
        dam = c.vent && this.volume() > 0.8 && crest > this.levelAt(+z) - 0.03;
      /* 메워 둔 둑이 있고 가운데를 틔울 생각이면 틈만 건너면 된다 */ if (dam)
        L = foot(
          { A: [v - d * 0.95, +z], B: [v + d * 0.95, +z], y: r3(Math.max(this.bedAt(v - 1.3, +z), this.bedAt(v + 1.3, +z))) },
          { ...g3, y: (x, q) => this.bedAt(x, q), stand: () => false },
          kit,
          how,
        );
      if (dam && !L.length)
        L = foot(
          { A: E[a], B: E[a === 'w' ? 'e' : 'w'], y: 0, fill: (o) => this.fills(me, +z, { ...o, low: 1 }) },
          g3,
          kit,
          how,
        ); /* 틈에 걸 것이 없으면 물에 잠길 만큼만 낮게 메운다 */
      else if (!dam) L = foot({ A: E[a], B: E[a === 'w' ? 'e' : 'w'], y: 0, fill: (o) => this.fills(me, +z, o) }, g3, kit, how);
    } else if (k[0] === 'l') {
      const [x, z] = spotOf(k);
      L = cover({ x0: x - 0.5, x1: x + 0.5, z0: z - 0.95, z1: z + 0.95, low: 1, head: 0.95 }, G2, kit, how);
    } else if (isStood(k))
      L = [
        {
          how: '덮음',
          parts: stoodOf(k).parts.map((q) => ({ ...q, a: q.a.slice(), b: q.b.slice(), ...(q.p ? { p: q.p.slice() } : {}) })),
          tilt: own?.tilt,
          dir: own?.dir,
          g: own?.g,
        },
      ]; /* 늘 보던 것이 본디 어떻게 생겼는지는 안다 */
    else if (isSite(k)) {
      const [cx, cz] = siteOf(k),
        C = me.mem.ct?.[k + '^'] && this.cut2(k + '^');
      L = nook({ n: this.mates(me.home).length, cx, cz, fix: C?.foot, ups: this.slopes(cx, cz) }, { ...G2, y: () => 0, stand: () => true }, kit, how);
    } else if (k.includes('|')) {
      const [ref, ti, side] = k.split('|'),
        T = tops(ref)[+ti];
      if (T && T.p[1] !== null) {
        const at = (v, r) => {
            const u = +side * (T.a - 0.005 + r);
            return [T.p[0] + u * T.c + v * T.s, T.p[1] + r * 0.7, T.p[2] - u * T.s + v * T.c];
          },
          m = at(0, 0.3);
        L = rim({ half: T.b, at, from: [m[0], m[2]] }, kit);
      }
    } else {
      const R = region(k);
      if (R) L = cover({ ...R, keep: R.P.map((p) => [p[0], p[2]]) }, { ...G2, y: () => 0 }, kit, how);
      extra = {};
    }
    const b = L[0],
      g2 = k[0] === 'c' && this.volume() > 0.8 && c.vent ? 1 : 0;
    return b
      ? {
          ...(g2 ? { g2 } : {}),
          ...(b.rest ? { rest: b.rest } : {}),
          how: b.how ?? (b.parts[0]?.roll ? '댐' : '덮음'),
          parts: b.parts,
          fill: b.fill,
          tilt: b.tilt,
          top: b.top,
          dir: b.dir,
          g: b.g,
          ...extra,
          t: this.t,
        }
      : { none: 1, t: this.t };
  },
  // 땅이 어느 쪽으로 높은가: 물은 그쪽에서 온다. 많이 높은 쪽부터
  slopes(cx, cz) {
    const S = this.sea,
      h = (x, z) => {
        const c = cellAt(x, z);
        return c < 0 ? 0 : S.z(c) - S.cut[c];
      };
    return [
      [0, -1],
      [1, 0],
      [-1, 0],
      [0, 1],
    ]
      .map((u) => [u, h(cx + u[0] * 2.4, cz + u[1] * 2.4) - h(cx - u[0] * 2.4, cz - u[1] * 2.4)])
      .filter((o) => o[1] >= 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map((o) => o[0]);
  },
  // 메운다면 얼마나: 지금 물에서 서서 건널 만큼, 발을 적시기 싫은 사람은 물 위까지
  fills(me, z, o) {
    const low = !!o?.low,
      E = ends(z),
      y = (me.mem.craft?.dry || me.mem.craft?.vent) && !low ? this.levelAt(z) + 0.12 : this.levelAt(z) - 0.38,
      cells = [];
    let vol = 0;
    for (let dz = -1.25; dz <= 1.26; dz += 0.5)
      for (let x = E.w[0]; x < E.e[0]; x += 0.5) {
        const c = cellAt(x, z + dz),
          [a, b] = midAt(c);
        if (!inBed(a, b)) continue;
        if (me.mem.craft?.vent && !low && abs(a - this.ventAt(z)) < 0.72) continue;
        /* 물이 지나갈 데는 비워 둔다 */ const row = Math.max(0, abs(b - z) - 0.5),
          t = y - row * 0.9,
          v = t - this.bedAt(a, b);
        cells.push([c, r3(row * 0.9)]);
        if (v > 0) vol += v * GRID.C * GRID.C;
      }
    return vol > 0.05 ? { vol, cells, y: r3(y), low } : null;
  },
  ventAt(z) {
    return r3(D.mid(z) + 0.6);
  },
  // 비워 둘 데에 쌓인 것: 많이 쌓였으면 걷어 낸다
  clogs(z) {
    let n = 0;
    for (let dz = -2.25; dz <= 2.26; dz += 0.5)
      for (let x = this.ventAt(z) - 0.5; x <= this.ventAt(z) + 0.55; x += 0.5) {
        const c = cellAt(x, z + dz),
          F = this.run?.fill?.[c];
        if (F) n += F.reduce((m, o) => m + o[1], 0) * GRID.C * GRID.C;
      }
    return n;
  },
  // 그림이 없거나, 아는 것이 바뀌었거나, 하루가 지났으면 다시 그린다
  ponder(me) {
    if (barredHome(me)) me.mem.stuck ??= this.t;
    else delete me.mem.stuck;
    /* 건너는 데 하나에 마음도 하나다: 건너오면 걸리던 것도 따라온다 */ if (me.mem.irk)
      for (const k in me.mem.irk)
        if (k[0] === 'c' && k[1] === ':' && k[2] !== mine(me)) {
          const o = twin(k),
            I = me.mem.irk[k],
            J2 = me.mem.irk[o];
          spotOf(o);
          if (!J2 || J2.n < I.n) me.mem.irk[o] = I;
          delete me.mem.irk[k];
          if (me.mem.pic?.[k]) {
            if (!me.mem.pic[o]) me.mem.pic[o] = me.mem.pic[k];
            delete me.mem.pic[k];
          }
          if (me.mem.deep?.k === k) me.mem.deep.k = o;
        }
    if (me.age < 11) return;
    this.yearn(me);
    if (barredHome(me) && (this.sky === '비' || this.h > 16.5)) this.camps(me);
    const c = me.mem.craft ?? {},
      sig = JSON.stringify([
        c.nolash,
        c.wide,
        Object.keys(c.wash ?? {}).filter((x) => this.t - c.wash[x] < 4320),
        c.vent,
        c.dry,
        Math.round((c.deep ?? 0) * 20),
        c.turns,
        Math.round((c.tilt ?? 0) * 20),
      ]);
    for (const k in me.mem.irk ?? {}) {
      if (k[0] === '~') continue;
      if (isStood(k)) {
        const f = this.frame(k);
        if (f?.done && !f.parts[0]?.grow) {
          delete me.mem.irk[k];
          continue;
        }
      }
      if (isSpan(k)) spotOf(k);
      else if (isSite(k)) siteOf(k);
      else if (isStood(k));
      else if (k.includes('|') ? refOf(k) !== me.home && HOMES[refOf(k)] : !SPOTS[k]) continue;
      if (me.mem.irk[k].n < 0.5 || barred(me, refOf(k))) continue;
      const f = this.spanAt(k),
        P = (me.mem.pic ??= {});
      let p = P[k];
      if (f?.done && p && !p.none && p.sig === sig && (f.z === undefined || this.passes(f.z)) && !f.drip) {
        this.nextOf(me, k, p, f);
        continue;
      }
      if (this.sky === '비' && p && k[0] === 'c' && p.sig === sig) {
        this.nextOf(me, k, p, f);
        continue;
      }
      /* 물이 불어 있는 동안에는 다시 그리지 않는다 */ const lack = p && !p.none && !p.fill && this.short3(me, k, p, f);
      if (!p || p.sig !== sig || lack || this.t - p.t > (p.none ? 360 : 1440) || (p.fill && this.t - p.t > 60)) {
        const old = p,
          o2 = P[twin(k)],
          fresh = o2 && o2 !== p && !o2.none && o2.sig === sig && this.t - o2.t < 1440 && (o2.fill || !this.short3(me, k, o2, f));
        /* 어느 기슭에서 보든 건너는 데는 하나다 */ p = P[k] = fresh ? { ...o2 } : this.imagine(me, k);
        p.sig = sig;
        const kk = k[0] === 'c' ? k.slice(4) : k,
          th = me.mem.thot?.[kk];
        if (!p.none && th?.how !== p.how) {
          if (!th || this.t - th.t > 720)
            this.knew(me, '떠올림', k, { use: p.how, at2: k, pic: gist(p), ...(me.mem.fall ? { fall: me.mem.fall } : {}) });
          (me.mem.thot ??= {})[kk] = { how: p.how, t: this.t };
        }
      }
      if (p.none) continue;
      if (f && !f.done && f.by !== me.id) p = this.agrees(me, k, p, f);
      this.nextOf(me, k, p, f);
    }
    for (const k in me.mem.pic ?? {}) if (!me.mem.irk?.[k]) delete me.mem.pic[k];
  },
  // 남이 벌여 놓은 일이면 그 사람 그림을 듣고 따른다. 그 그림이 무너질 줄 아는 사람은 말해 준다
  agrees(me, k, p, f) {
    const o = this.p[f.by],
      q = o?.mem.pic?.[f.k] ?? o?.mem.pic?.[k];
    if (!q || q.none || q.t === p.t2) return p;
    const wise = me.mem.craft?.nolash,
      fool = !o.mem.craft?.nolash && q.how === '묶음';
    if (wise && fool) {
      this.warns(me, f.by, k);
      return p;
    }
    if (o.sleep || this.t - (me.mem.seen[f.by]?.t ?? -1e9) > 1440 || (f.k !== k && f.k !== twin(k))) return p;
    const c = structuredClone(q);
    return (me.mem.pic[k] = { ...c, sig: p.sig, t: this.t, t2: q.t, from: f.by, how: c.how });
  },
  warns(me, q, k) {
    if (me.mem.say.some((s) => s.to === q && s.c?.s === '받쳐야 함') || (me.mem.told?.['w' + q] ?? -1e9) > this.t - 1440) return;
    (me.mem.told ??= {})['w' + q] = this.t;
    me.mem.say.push({ to: q, c: { s: '받쳐야 함', at: k, irk: k }, t: this.t });
  },
  // 무너지는 것을 본 사람의 말을 들었다
  takes(q, c) {
    const C = (q.mem.craft ??= {});
    if (C.nolash) return;
    C.nolash = 1;
    for (const k in q.mem.pic ?? {}) q.mem.pic[k].t = -1e9;
    this.knew(q, '들어서 앎', c.at, { use: '받침', at2: c.at });
  },
  short3(me, k, p, f) {
    const W = this.known(me, k),
      N = {};
    void f;
    for (const q of p.parts) N[q.x] = (N[q.x] ?? 0) + 1;
    for (const x in N) if (N[x] > (W[x] ?? 0)) return true;
    return false;
  },
  // 그림과 놓인 것을 맞대어 다음에 할 것을 안다
  nextOf(me, k, p, f) {
    if (p.none || !p.parts) {
      p.next = null;
      return;
    }
    /* 건널 것이 서 있어도, 메운 데가 물을 막는 줄 알면 가운데부터 튼다 */
    if (k[0] === 'c' && me.mem.craft?.vent && !p.fill?.low && this.clogs(+k.split(':')[2]) > 0.12) {
      p.next = { dredge: 1 };
      return;
    }
    const L = f?.parts ?? [],
      ref = refOf(k),
      { hit: hit0 } = pairs(p.parts, L),
      left = L.map((_, i) => i).filter((i) => !hit0.includes(i)),
      hit = hit0.map((h) => (h >= 0 && L[h].grow ? -2 : h)) /* 쌓다 만 것은 아직 놓인 것이 아니다 */,
      leaks = f?.done && f.drip && style(me).tilt > f.tilt + 0.05;
    p.begun = L.length;
    p.loose = {};
    for (const x of KITS())
      if (this.store[ref]?.[x]) {
        const n = this.spare(ref, x);
        if (n >= 1) p.loose[x] = n;
      }
    p.lie = {};
    for (const x in p.loose) for (const l of this.store[ref]?.[x] ?? []) if (l.fall && l.at && l.n >= 1) (p.lie[x] ??= []).push(l.at);
    p.stool = STEPS().reduce((n, x) => n + this.has(ref, x), 0);
    /* 새는 까닭을 안다: 조각이 다 있으면 높은 쪽을 올려 매기만 하면 된다 */ if (
      leaks &&
      p.parts.length === L.length &&
      !pairs(p.parts, L, 0.75).hit.includes(-1)
    ) {
      p.next = { mend: 1, cords: 3 };
      return;
    }
    const more = f?.done && f.z !== undefined && !left.length && hit.some((h, i) => h < 0 && p.parts[i].run);
    /* 다 놓였어도 좁다고 여기면 곁에 더 놓는다 */ if (f?.done && !more && !leaks && (f.z === undefined || this.passes(f.z))) {
      p.next = null;
      return;
    }
    if (f?.done && left.length && f.z !== undefined && this.passes(f.z)) {
      p.next = null;
      return;
    }
    if (left.length && !p.fill) {
      p.next = { undo: 1 };
      return;
    } /* 메울 때는 서 있는 것을 풀 까닭이 없다. 사이로 붓는다 */
    if (p.fill) {
      const v = this.fills(me, +k.split(':')[2], p.fill),
        src = Object.keys(me.mem.stock)
          .filter((q) => q[0] !== 'h' && !barred(me, q) && M.held2(me, q, p.fill.x) >= 1)
          .sort((a, b) => sq(POS[a][0] - me.x) - sq(POS[b][0] - me.x))[0];
      p.next = v && src ? { pour: p.fill.x, src, left: Math.ceil(v.vol / X[p.fill.x].vol) } : null;
      return;
    }
    const i = p.parts.findIndex(
      (q, j) => hit[j] < 0 && q.rests.every((r) => r < 0 || hit[r] >= 0) && (q.lash === undefined || q.lash > j || hit[q.lash] >= 0),
    );
    if (i < 0) {
      p.next = null;
      return;
    }
    const q = p.parts[i];
    let n = 0;
    p.parts.forEach((o, j) => {
      if (hit[j] < 0 && o.x === q.x && kindOf(o) === kindOf(q) && o.rests.every((r) => r < 0 || hit[r] >= 0)) n++;
    });
    p.next = {
      i,
      x: q.x,
      n,
      ...(lumps(q) > 1 ? { many: lumps(q) - (hit0[i] >= 0 ? L[hit0[i]].grow : 0) } : {}),
      kind: kindOf(q),
      post: lumps(q) > 1 ? 0 : q.post,
      big: lumps(q) > 1 ? 0 : q.big,
      bar: q.bar,
      slope: q.slope,
      sheet: q.sheet,
      run: q.run,
      cords: lumps(q) > 1 ? 0 : q.big ? (q.ties ?? 0) : (q.ties ?? 0) * Math.min(n, 2),
      hi: midOf(q)[1] > JOIN.step.reach && !q.post && !q.wall ? 1 : 0,
    };
  },
  // 한데서 밤을 나야 할 때: 가까운 마른 데에 누울 자리를 본다
  camps(me) {
    if (me.mem.camp && sq(spotOf(me.mem.camp)[0] - me.x) + sq(spotOf(me.mem.camp)[1] - me.z) < 400) {
      irk(me, me.mem.camp, 2.5, this.t, 240);
      return;
    }
    let b = null,
      bs = 1e9;
    const s = mine(me);
    for (let j = -14; j <= 14; j++)
      for (let i = -14; i <= 14; i++) {
        const x = Math.round(me.x + i * 0.7),
          z = Math.round(me.z + j * 0.7);
        if (sideOf(x, z) !== s || abs(x - D.mid(z)) < D.half(z) + 2 || !GROUND.land(x, z, 2)) continue;
        let ok = true;
        for (let u = -1; u <= 1 && ok; u++) for (let v = -1.5; v <= 1.5 && ok; v += 0.75) if (!clear(x + u, z + v, 0.25)) ok = false;
        if (!ok) continue;
        const w = sq(x - me.x) + sq(z - me.z);
        if (w < bs) {
          bs = w;
          b = [x, z];
        }
      }
    if (!b) return;
    const k = `l:${b[0]}:${b[1]}`;
    spotOf(k);
    me.mem.camp = k;
    irk(me, k, 3, this.t, 0);
    this.knew(me, '누울 데', k, { at2: k });
  },
  // ---- 손: 그림의 다음 조각을 놓는다
  do_span(me, s) {
    const k = s.span,
      ref = refOf(k),
      id = P_(me.id);
    if (me.at !== ref) return false;
    if (this.sky === '비' && k[0] !== 'l' && !HOMES[ref] && this.t % 10 === 0) return (this.stop(me), false);
    let f = this.spanAt(k);
    const p = me.mem.pic?.[k];
    if (!p || p.none) return false;
    this.nextOf(me, k, p, f);
    const N = p.next;
    if (!N) return false;
    const sk = me.sk[JOIN.key] ?? 0,
      begin = (at, all, name) => {
        if (me.doing?.s !== s) {
          me.doing = { s, by: s.by, p: name, at: ref, spot: (s.b.at ??= at), xyz: at, all, left: all, raise: k, part: 0 };
          me.pose = null;
          this.emit({ w: me.id, a: '손쓰기', by: s.by, p: name });
        }
      },
      hands = this.p.filter((o) => o?.doing?.with === me.id),
      v = ((1 + 0.6 * hands.length) * (N.post ? this.digging(me) : 1)) / (1.5 - 0.6 * sk),
      free1 = () => {
        const by = hands.map((o) => o.id);
        for (const o of hands) {
          o.doing = null;
          o.plan.shift();
        }
        me.doing = null;
        return by;
      };
    if (s.mend) {
      if (!N.mend) return true;
      const cd = this.cordOf(id),
        n = Math.min(3, this.has(id, cd));
      if (n < 1) return false;
      const H1 = p.parts.find((q) => q.bar),
        w = this.reachTo(me, H1.from, s);
      if (w !== true) return w;
      begin([me.x, 0.6, me.z], 34, JOIN.as[5]);
      s.k = (s.k ?? 0) + v;
      me.g.피로 = Math.min(100, me.g.피로 + 0.05);
      me.doing.left = Math.max(0, (34 - s.k) / v);
      if (s.k < 34) return;
      for (const c of this.take(id, cd, n)) this.ended(c, '묶음', me.id, cd);
      const { hit } = pairs(p.parts, f.parts, 0.75);
      p.parts.forEach((q, i) => {
        const o = f.parts[hit[i]];
        if (!o) return;
        o.a = q.a.slice();
        o.b = q.b.slice();
        if (q.p) o.p = q.p.slice();
        if (q.bar) o.ties = Math.max(o.ties, style(me).turns);
      });
      Object.assign(f, { tilt: p.tilt, top: p.top, dir: p.dir, g: p.g, drip: 0 });
      if (f.proof) f.proof.rain = 0;
      this.fv = (this.fv ?? 0) + 1;
      free1();
      this.nextOf(me, k, p, f);
      this.emit({ w: me.id, a: '지음', s: '고침', to: ref, k, way: '위' });
      for (const o of this.p) if (o && !o.sleep) this.eyes(o);
      return true;
    }
    if (s.undo) {
      if (!N.undo) return true;
      const L = f.parts,
        j = L.findLastIndex((q, i) => !p.parts.some((o) => same(o, q)) && !L.some((o) => o.rests.includes(i)));
      if (j < 0) return false;
      const q = L[j],
        w = this.reachTo(me, q.from ?? [midOf(q)[0], midOf(q)[2]], s);
      if (w !== true) return w;
      begin([me.x, 0.4, me.z], q.big ? 24 : 10, JOIN.as[12]);
      s.k = (s.k ?? 0) + v;
      if (q.big && X[q.x].w > 2.2 * this.might(me)) return this.wantHands(me, s, k);
      me.doing.left = Math.max(0, me.doing.all - s.k) / v;
      if (s.k < me.doing.all) return;
      if (f.done && f.drip) f.fix = 1;
      this.loosen(f, j, me);
      free1();
      this.emit({ w: me.id, a: '바꿈', p: JOIN.as[12], out: q.x, n: 1, ok: true, raise: k });
      this.repic(k);
      return true;
    }
    if (s.pour) {
      const x = s.pour;
      if (this.has(id, x) < 1 || N.pour !== x) return false;
      const z = +k.split(':')[2],
        F = this.fills(me, z, me.mem.pic[k]?.fill);
      if (!F) return true;
      const a = k.split(':')[1],
        E = ends(z),
        A = E[a],
        d = a === 'w' ? 1 : -1;
      let q = [A[0], z];
      for (let u = 0; u < 6; u += 0.2) {
        const xx = A[0] + d * u;
        if (!this.stands(xx, z, 0.94)) break;
        q = [xx, z];
      }
      const w = this.reachTo(me, q, s);
      if (w !== true) return w;
      begin([me.x + d * 0.7, 0, z], 3, JOIN.as[11]);
      s.k = (s.k ?? 0) + 1;
      me.g.피로 = Math.min(100, me.g.피로 + 0.12);
      if (s.k < 3) return;
      const L = F.cells
          .filter(([c, r]) => {
            const [m, b] = midAt(c);
            return abs(m - me.x) < 1.7 && this.bedAt(m, b) < F.y - r;
          })
          .sort((o, i) => this.bedAt(...midAt(o[0])) + o[1] - this.bedAt(...midAt(i[0])) - i[1])
          .slice(0, 7) /* 깊은 데부터 */,
        n = Math.floor(this.has(id, x));
      for (const l of this.take(id, x, n)) this.ended(l, '쏟음', me.id, x);
      this.heapIn(
        (L.length ? L : F.cells).map((o) => o[0]),
        x,
        n,
        Object.fromEntries(F.cells),
      );
      free1();
      this.emit({ w: me.id, a: '바꿈', p: JOIN.as[11], out: x, n, ok: true, raise: k });
      me.sk[JOIN.key] = sk + (1 - sk) * 0.003;
      if (!this.run.fillBy?.includes(me.id)) (this.run.fillBy ??= []).push(me.id);
      if (this.passes(z) && !this.run.forded) {
        this.run.forded = this.t;
        this.emit({ w: me.id, a: '지음', s: '섬', to: k, k, way: '메움', by: this.run.fillBy.filter((o) => o !== me.id) });
        this.levels();
      }
      return true;
    }
    if (s.dredge) {
      if (!N.dredge) return true;
      const z = +k.split(':')[2],
        v = this.ventAt(z),
        d = me.x < v ? -1 : 1;
      let q = [ends(z)[k.split(':')[1]][0], z];
      for (let u = 6; u > 0.8; u -= 0.2) if (this.stands(v + d * u, z) && this.bedAt(v + d * u, z) > -1.2) q = [v + d * u, z];
      const w = this.reachTo(me, q, s);
      if (w !== true) return w;
      begin([me.x - d * 0.7, 0, z], 8, JOIN.as[13]);
      s.k = (s.k ?? 0) + v0(me, sk);
      me.g.피로 = Math.min(100, me.g.피로 + 0.12);
      me.wet = Math.min(70, me.wet + 1);
      if (s.k < 8) return;
      const got = this.scoop(z, 3);
      free1();
      for (const x in got) {
        /* 걷은 것은 기슭에 무더기로 올려놓는다 */ const c = k.split(':')[1],
          o = c === 'w' ? -1 : 1,
          e = ends(z)[c][0],
          i = Math.floor(this.has(k, x) / 3),
          P = Array.from({ length: Math.min(3, got[x]) }, (_, j) => {
            const m = i * 3 + j,
              w = m % 35,
              up = Math.floor(m / 35);
            return [r3(e + o * (0.55 + 0.27 * (w % 5) + 0.13 * up)), r3(0.1 + 0.17 * up), r3(z + 1.5 + 0.27 * Math.floor(w / 5) + 0.13 * up), 1, 0];
          });
        this.put(k, x, [{ n: got[x], made: [], day: this.t, P }], { how: '걷어 냄', w: me.id });
      }
      this.emit({ w: me.id, a: '바꿈', p: JOIN.as[13], out: Object.keys(got)[0], n: 3, ok: true, raise: k });
      if (this.clogs(z) < 0.12) {
        this.levels();
        this.repic(k);
        this.emit({ w: me.id, a: '지음', s: '틔움', to: k, k, way: '메움' });
      }
      return true;
    }
    if (N.undo || N.pour || N.dredge || N.x !== s.x) return false;
    const q = p.parts[N.i],
      many = N.many ? lumps(q) : 0,
      big = !!q.big && !many,
      C = many ? 0 : (q.ties ?? 0);
    if (this.has(big ? ref : id, q.x) < 1 || (C && this.has(id, this.cordOf(id)) < 1)) return false;
    if (N.hi && !(p.stool > 0)) return false;
    const w = this.reachTo(me, q.from, s);
    if (w !== true) return w;
    const all = many ? 4 + 2 * Math.min(N.many, this.has(id, q.x)) : big ? 40 : q.post ? 8 + 60 * q.deep : 6 + 5 * C,
      name = JOIN.as[kindOf(q)];
    begin([me.x, 0.5, me.z], all, name);
    if (N.hi) me.doing.step = 1;
    if (big && X[q.x].w > 2.2 * this.might(me)) return this.wantHands(me, s, k);
    s.k = (s.k ?? 0) + v;
    me.g.피로 = Math.min(100, me.g.피로 + (q.post ? 0.1 : 0.05));
    if (q.post && D && this.deepAt(me.x, me.z) > 0.05) me.wet = Math.min(60, me.wet + 1);
    me.doing.left = Math.max(0, (all - s.k) / v);
    if (s.k < all) return;
    if (many) {
      /* 짐을 쌓아 올린다. 쌓은 만큼 높아진다 */ const k1 = Math.min(N.many, Math.floor(this.has(id, q.x))),
        [l0] = this.take(id, q.x, k1);
      if (!l0) return false;
      if (!f) this.stood.push((f = { ...stoodOf(k), parts: [], done: 0, by: me.id, t: this.t }));
      let o = f.parts.find((r) => r.grow && same(q, r));
      if (!o) {
        o = {
          ...structuredClone(q),
          rests: q.rests.map((i) => (i < 0 ? -1 : f.parts.findIndex((r) => same(p.parts[i], r)))),
          ties: q.ties,
          up: this.t,
          w: me.id,
          wet: 0,
          grow: 0,
          lot: { made: l0.made, id: l0.id, h: l0.h },
        };
        delete o.crushed;
        o.on = o.rests.filter((i) => i >= 0);
        f.parts.push(o);
      }
      o.grow += k1;
      const t = Math.min(1, o.grow / many);
      o.b = q.a.map((v, i) => r3(v + (q.b[i] - v) * Math.max(0.15, t)));
      o.kg = Math.round(q.kg * t);
      if (o.grow >= many) {
        delete o.grow;
        o.b = q.b.slice();
        o.kg = q.kg;
        this.whole(f);
      }
      this.fv = (this.fv ?? 0) + 1;
      const by = free1();
      this.emit({ w: me.id, a: '바꿈', p: name, out: q.x, n: k1, ok: true, raise: k, ...(by.length ? { by } : {}) });
      me.sk[JOIN.key] = sk + (1 - sk) * 0.004;
      me.worked = this.t;
      this.show(me.id, q.x, k1, '남김', ref, midOf(q));
      this.nextOf(me, k, p, f);
      if (f.done) this.emit({ w: me.id, a: '지음', s: '고침', to: ref, k, way: '위', by: [] });
      for (const v of this.p) if (v && !v.sleep) this.eyes(v);
      return true;
    }
    const [l] = this.take(big ? ref : id, q.x, 1);
    if (!l) return false;
    const cd = this.cordOf(id),
      n = Math.min(C, this.has(id, cd));
    if (n) for (const c of this.take(id, cd, n)) this.ended(c, '묶음', me.id, cd);
    if (!f && isStood(k)) this.stood.push((f = { ...stoodOf(k), parts: [], done: 0, by: me.id, t: this.t }));
    if (!f) {
      f = {
        k,
        ref,
        by: me.id,
        t: this.t,
        wet: 0,
        parts: [],
        ...(k[0] === 'c'
          ? { z: +k.split(':')[2] }
          : q.roll
            ? { edge: k.split('|').slice(1).map(Number) }
            : { ...(p.rest ? { rest: p.rest } : {}), over: 1, tilt: p.tilt, top: p.top, dir: p.dir, g: p.g }),
      };
      (this.frames ??= []).push(f);
    }
    const L = f.parts,
      idx = (i) => (i < 0 ? -1 : L.findIndex((o) => same(p.parts[i], o)));
    L.push({
      x: q.x,
      r: q.r,
      a: q.a.slice(),
      b: q.b.slice(),
      ...(q.p ? { p: q.p.slice() } : {}),
      rests: q.rests.map(idx),
      from: q.from,
      ...(q.post ? { post: 1, deep: q.deep } : {}),
      ...(q.bar ? { bar: 1 } : {}),
      ...(q.slope ? { slope: 1 } : {}),
      ...(q.sheet ? { sheet: 1 } : {}),
      ...Object.fromEntries(
        [
          'run',
          'big',
          'girt',
          'side',
          'leaf',
          'hung',
          'bed',
          'roll',
          'patch',
          'wide',
          'kg',
          'wall',
          'th',
          'tear',
          'stiff',
          'hold',
          'mat',
          'base',
          'tough',
          'clad',
          'rib',
          'lid',
        ]
          .filter((o) => q[o])
          .map((o) => [o, q[o]]),
      ),
      ...(q.lash !== undefined ? { lap: q.lap } : {}),
      up: this.t,
      w: me.id,
      ties: n,
      q: r3(Math.min(1, 0.5 + 0.45 * sk + (this.dice(131) % 100) / 700)),
      on: [],
      lot: { made: l.made, id: l.id, h: l.h },
    });
    {
      const o = L.at(-1);
      if (o.bed) {
        /* 돋운 바닥 위에 깐다 */ const c = cellAt(o.p[0], o.p[2]),
          y = c < 0 ? 0 : Math.max(0, this.sea.cut[c] / U);
        for (const v of [o.p, o.a, o.b]) v[1] = r3(v[1] + y);
      }
      o.on = o.rests.filter((i) => i >= 0);
      if (q.lash !== undefined && q.lash < N.i) {
        const j = idx(q.lash);
        if (j >= 0) {
          o.lash = j;
          L[j].lash = L.length - 1;
        }
      }
    }
    this.fv = (this.fv ?? 0) + 1;
    const by = free1();
    this.emit({ w: me.id, a: '바꿈', p: name, out: q.x, n: 1, ok: true, raise: k, ...(by.length ? { by } : {}) });
    if (big) for (const o of by) me.mem.say.push({ to: o, c: feels(me.id, 1, { a: '바꿈', w: o, p: name, t: this.t }), t: this.t });
    me.sk[JOIN.key] = sk + (1 - sk) * 0.02;
    me.worked = this.t;
    this.show(me.id, q.x, 1, '남김', ref, midOf(q));
    this.nextOf(me, k, p, f);
    if (!f.done && isStood(k)) {
      this.whole(f);
      if (f.done) this.emit({ w: me.id, a: '지음', s: '고침', to: ref, k, way: '위', by: by.filter((o) => o !== me.id) });
    } else if (!p.next && !f.done) {
      f.done = this.t;
      const all2 = [...new Set(L.map((o) => o.w))];
      f.hands = all2;
      const fixed = f.fix;
      if (f.over) {
        Object.assign(f, { tilt: p.tilt, top: p.top, dir: p.dir, g: p.g, drip: 0 });
        delete f.fix;
      }
      this.emit({
        w: me.id,
        a: '지음',
        s: fixed ? '고침' : '섬',
        to: ref,
        k,
        way: k[0] === 'c' ? '건너' : f.rest ? '안' : f.edge ? '가' : '위',
        how: p.how,
        ...(k[0] === 'c' && p.g2 ? { gap: 1 } : {}),
        by: all2.filter((o) => o !== me.id),
      });
      me.g.심심 = Math.max(0, me.g.심심 - 25);
    }
    if (f.over) this.bearFree(f, this.gustNow());
    for (const o of this.p)
      if (o && !o.sleep) {
        this.eyes(o);
        if (D) this.farther(o);
      }
    return true;
  },
  // 가운데에 쌓인 것을 위에서부터 걷는다. 몇 짐인지 돌려준다
  scoop(z, n) {
    const F = this.run.fill,
      A = GRID.C * GRID.C,
      got = {};
    let left = n;
    for (let g = 0; g < 40 && left > 0; g++) {
      let b = null,
        bs = -9;
      for (let dz = -2.25; dz <= 2.26; dz += 0.5)
        for (let x = this.ventAt(z) - 0.5; x <= this.ventAt(z) + 0.55; x += 0.5) {
          const c = cellAt(x, z + dz);
          if (F[c]?.length) {
            const [a, q] = midAt(c),
              y = this.bedAt(a, q);
            if (y > bs) {
              bs = y;
              b = c;
            }
          }
        }
      if (b === null) break;
      const o = F[b].at(-1),
        h = Math.min(o[1], (left * X[o[0]].vol) / A);
      o[1] -= h;
      left -= (h * A) / X[o[0]].vol;
      got[o[0]] = (got[o[0]] ?? 0) + (h * A) / X[o[0]].vol;
      if (o[1] < 1e-6) {
        F[b].pop();
        if (!F[b].length) delete F[b];
      }
    }
    for (const x in got) got[x] = Math.max(1, Math.round(got[x]));
    this.run.v = (this.run.v ?? 0) + 1;
    return got;
  },
  might(me) {
    return this.p.reduce((n, o) => n + (o?.doing?.with === me.id ? M.strong(o) : 0), M.strong(me));
  },
  // 혼자 못 드는 것은 맞들 사람이 와야 올라간다
  wantHands(me, s, k) {
    if ((s.idle = (s.idle ?? 0) + 1) > 90) return false;
    if (s.idle % 5 !== 2) return undefined;
    /* 둘이 저마다 손이 모자라 기다리고 있으면 한 사람이 다른 사람 것을 맞든다 */ const too = (q) =>
        q.doing?.raise === k && q.plan[0]?.idle && q.plan[0].idle <= s.idle,
      o = this.p
        .filter(
          (q) =>
            q &&
            q !== me &&
            q.age > 14 &&
            !q.sleep &&
            !q.down &&
            !q.dead &&
            (!q.doing || too(q)) &&
            !q.eating &&
            !q.path &&
            sq(q.x - me.x) + sq(q.z - me.z) < 90 &&
            q.g.피로 < 85,
        )
        .sort((a, b) => (b.id === me.mem.mate) - (a.id === me.mem.mate) || sq(a.x - me.x) + sq(a.z - me.z) - sq(b.x - me.x) - sq(b.z - me.z))[0];
    if (o && too(o)) {
      o.doing = null;
      o.plan = [];
    }
    if (o) this.set(o, { why: '정', whom: me.id, s: [{ a: '손쓰기', by: s.by, with: me.id, b: { ref: k, at: me.doing.spot } }] });
    return undefined;
  },
  // 일할 데까지 간다. 물속이면 걸어 들어간다
  reachTo(me, p, s) {
    if (sq(p[0] - me.x) + sq(p[1] - me.z) < 0.36) return true;
    if ((s.rt = (s.rt ?? 0) + 1) > 8) return sq(p[0] - me.x) + sq(p[1] - me.z) < 1.6;
    if (D && s.span?.[0] === 'c' && part(...p) !== part(me.x, me.z)) {
      /* 물 건너에서는 닿지 않는다. 이쪽에서 가장 가까운 데에 서서 손이 닿으면 한다 */ const e = ends(p[1])[mine(me)],
        d = e[0] < p[0] ? 1 : -1;
      let b = null;
      for (let u = 0; u <= abs(p[0] - e[0]); u += 0.1) {
        const x = e[0] + d * u;
        if (part(x, p[1]) !== part(me.x, me.z) || !free(x, p[1])) continue;
        b = [r3(x), p[1]];
      }
      if (!b || abs(b[0] - p[0]) > 1.3) return false;
      if (sq(b[0] - me.x) + sq(b[1] - me.z) < 0.2) return true;
      p = b;
    }
    const q = free(...p) ? p : (this.around(me, p[0], p[1], null) ?? p);
    if (inBed(...p) && this.stands(...p)) {
      me.path = [...route([me.x, me.z], free(...p) ? p : q)];
      me.spot = p.slice();
      me.dest = me.at;
      me.path[me.path.length - 1] = p.slice();
    } else if (!this.shift(me, [...q])) return true;
    me.keepAt = me.at;
    return undefined;
  },
  // 손에 든 묶을 것 가운데 넉넉한 것
  cordOf(id) {
    return CORDS().sort((a, b) => this.has(id, b) - this.has(id, a))[0];
  },
  loosen(f, j, me) {
    const L = f.parts,
      [q] = L.splice(j, 1);
    for (const o of L) {
      o.rests = o.rests.map((i) => (i > j ? i - 1 : i));
      o.on = o.rests.filter((i) => i >= 0);
      if (o.lash !== undefined) o.lash = o.lash === j ? undefined : o.lash > j ? o.lash - 1 : o.lash;
      if (o.lash === undefined) delete o.lash;
    }
    if (q.ties) this.put(f.ref, JOIN.cord.x, [{ n: q.ties, made: [], day: this.t }], { how: '풀어 놓음', w: me?.id ?? 0 });
    const c = spotOf(f.ref),
      a = f.k[0] === 'c' ? (f.k.split(':')[1] === 'w' ? -1 : 1) : 1;
    this.put(
      f.ref,
      q.x,
      [
        {
          n: 1,
          made: q.lot?.made ?? [],
          id: q.lot?.id,
          h: q.lot?.h ?? [],
          day: this.t,
          P: [[r3(c[0] + a * 0.4), (q.r ?? 0.05) + 0.02, r3(c[1] + 1.3 + 0.2 * (this.has(f.ref, q.x) % 6)), 1, 0]],
        },
      ],
      { how: '풀어 놓음', w: me?.id ?? 0 },
    );
    f.done = 0;
    this.fv = (this.fv ?? 0) + 1;
    if (!L.length) this.frames = this.frames.filter((o) => o !== f);
  },
  // 이어진 것 하나가 상했다. 거기서 젖고 춥고 못 하게 된 것을 겪은 사람이 그 까닭을 여기에 둔다
  blames(ref) {
    const k = 'u:' + ref;
    return HOMES[ref] && !this.frame(k)?.done ? k : ref;
  },
  // 겪은 일이 그림을 바꾼다
  repic(k) {
    for (const q of this.p)
      if (q?.mem.pic)
        for (const o in q.mem.pic) if (o === k || (o[0] === 'c' && k[0] === 'c' && o.split(':')[2] === k.split(':')[2])) q.mem.pic[o].t = -1e9;
  },
  // 버티지 못한 데와 거기 얹힌 것이 떨어진다. 물 위의 것은 물에 떨어진다
  gives(f, bad, fallen, v, hits, who) {
    const P = f.parts,
      down = this.downs(f, bad, v, hits, who),
      kin = [...down].map((i) => P[i]),
      piece =
        !isStood(f.k) || f.solid !== undefined ? null : kin.every((q) => q.wall) ? 'wall' : kin.some((q) => q.sheet || q.slope) ? 'lid' : 'post';
    const c = f.z !== undefined ? [D.mid(f.z), f.z] : [f.g.cx, f.g.cz],
      seen = this.p.filter((q) => q && !q.sleep && !q.away && this.views(q, f) && sq(q.x - c[0]) + sq(q.z - c[1]) < 170),
      L = [],
      to = f.ref ?? this.nearRef(c[0], c[1]),
      live = f.solid !== undefined;
    let cord = 0;
    for (const i of [...down].sort((a, b) => b - a)) {
      const q = P[i],
        o = flatOf(q);
      if (q.ash) {
        this.unlink(P, i);
        continue;
      }
      if (bad.k === 'break' && q === bad.q && !isSheet(q.x) && !q.wide && !f.fix) {
        cord += Math.max(0, (q.ties ?? 0) - 1);
        this.snap2(f, q, bad.s, L);
        this.unlink(P, i);
        continue;
      }
      const l = { n: 1, made: q.lot?.made ?? [], id: q.lot?.id, h: q.lot?.h ?? [], day: this.t };
      cord += Math.max(0, (q.ties ?? 0) - 1);
      if (f.z !== undefined && !q.post) {
        this.mark(l, f.ref, q.x, { how: bad.by === 'water' ? '물에 쓸림' : '무너짐' });
        this.adrift(q.x, l, q.run ? midOf(q)[0] : c[0], f.z);
      } else {
        const b2 = bodyOf(q.x),
          nn = Math.max(1, Math.round((q.kg ?? X[q.x].w) / X[q.x].w)),
          Q2 = o.q.map((n) => Math.round(n * 1e4) / 1e4),
          mp = midOf(q),
          most = (X[q.x].firm ? 4 : 1) * (b2.per ?? 1);
        l.n = Math.min(nn, most);
        /* 큰 덩이 넷은 떨어지는 길을 따지고, 나머지는 그 밑에 쌓인다 */ if (nn > most) {
          const rest = nn - most,
            per = b2.per ?? 1,
            w = q.wall ?? [0, 0, 1],
            sz = 2.1 * Math.max(b2.size[0], b2.size[2]),
            row = Math.max(2, Math.floor((2 * (q.wide ?? 0.5)) / sz));
          /* 헐린 것은 서 있던 줄을 따라 쌓인다 */ this.put(
            this.nearRef(mp[0], mp[2]),
            q.x,
            [
              {
                n: rest,
                made: l.made.slice(),
                id: l.id,
                h: l.h.slice(),
                day: this.t,
                P: heapAt(Math.min(48, Math.ceil(rest / per)), row, w, sz, mp, b2.size[1], (x, z) => this.soilY(x, z)),
              },
            ],
            { how: '무너짐' },
          );
        }
        if (this.wetAt(mp[0], mp[2]) > 0.6) {
          /* 깊은 물속에서는 떨어지는 대신 뜨거나 가라앉는다 */ this.mark(l, to, q.x, { how: '무너짐' });
          this.sunk3(q.x, l, mp[0], mp[2]);
          this.unlink(P, i);
          continue;
        }
        this.put(to, q.x, [l], { how: '무너짐' });
        l.P = Array.from({ length: Math.ceil(l.n / (b2.per ?? 1)) }, (_, j) => {
          const t = l.n > 1 ? ((j % 5) - 2) / 5 : 0,
            up = Math.floor(j / 5) * 2.2 * b2.size[1];
          return [...[0, 1, 2].map((u) => r3(mp[u] + (q.b[u] - q.a[u]) * t + (u === 1 ? up : 0))), ...Q2];
        });
        if (q.post) l.P[0][1] = Math.max(l.P[0][1], 0.5);
        L.push([q, l]);
      }
      this.unlink(P, i);
    }
    for (const r of P) r.on = r.rests.filter((j) => j >= 0);
    if (cord && f.z === undefined) this.put(to, JOIN.cord.x, [{ n: cord, made: [], day: this.t }], { how: '무너짐' });
    f.done = 0;
    f.proof = undefined;
    f.fell = { t: this.t, how: bad.how };
    if (f.over) {
      const B = P.filter((q) => q.bar || q.slope).map((q) => q.ties);
      this.wrecks = [
        ...(this.wrecks ?? []).filter((o) => o.k !== f.k),
        {
          k: f.k,
          ref: f.ref,
          t: this.t,
          how: bad.how,
          deep: bad.q.deep,
          turns: bad.how === '풀림' ? bad.q.ties : Math.min(9, ...B),
          tilt: f.tilt,
          at: [f.g.cx, f.g.cz],
          x: bad.q.x,
          hands: [...new Set([...(f.hands ?? []), bad.q.w])],
        },
      ].slice(-6);
    }
    this.fv = (this.fv ?? 0) + 1;
    const e = {
      w: 0,
      a: '지음',
      s: '무너짐',
      how: bad.how,
      to: f.ref ?? to,
      k: f.k,
      way: f.z !== undefined ? '건너' : f.rest ? '안' : '위',
      ...(f.fix ? { fix: f.fix } : live ? { tree: 1 } : {}),
      ...(f.own ? { d: [[f.own, '재산', -Math.min(100, 8 * down.size)]] } : {}),
      n: down.size,
      ...(piece ? { part: piece } : {}),
      F: Math.round(bad.F),
      at: f.ref ?? to,
      seen: seen.map((q) => q.id),
      t: this.t,
      i: this.base + this.log.length,
      push: bad.by,
      ...(bad.by === 'air' ? { wind: 1 } : {}),
      ...(fallen.length ? { on: fallen.map((q) => q.id) } : {}),
    };
    this.log.push(e);
    for (const q of new Set([...seen, ...fallen])) {
      M.remember(q, e, this.t);
      if (live || f.own) continue;
      q.mem.fall = { k: f.k, how: bad.how, push: bad.by };
      const C = (q.mem.craft ??= {});
      if (bad.how === '묶은 데') C.nolash = 1;
      else if (bad.how === '떠내려감') C.turns = Math.max(style(q).turns, (bad.q.ties ?? 1) + 1);
      else lesson(q, bad.how, { deep: bad.q.deep, turns: bad.q.ties, tilt: f.tilt });
      irk(q, f.k[0] === 'c' ? `c:${sideOf(q.x, q.z)}:${f.z}` : f.k, 1.2, this.t, 0);
    }
    for (const q of fallen) this.plunge(q, f.k, bad.how);
    if (L.length) {
      const B = L.flatMap(([q, l]) => l.P.slice(0, 4).map((p, i) => ({ x: q.x, l, i, p, b: bodyOf(q.x), v: [0, 0, 0] }))).sort(
        (a, b) => b.b.w - a.b.w,
      );
      /* 무거운 것 열둘의 길을 따지고, 나머지는 바로 밑에 내려앉는다 */ for (const o of B.splice(12))
        o.l.P[o.i] = [o.p[0], r3(this.soilY(o.p[0], o.p[2]) + (o.b.size[1] ?? 0.05)), o.p[2], 1, 0];
      this.quiet = 1;
      this.tumble(to, B, { how: '무너짐', w: 0, wind: null });
      this.quiet = 0;
    }
    if (!P.length) {
      if (live) {
        this.stood = this.stood.filter((o) => o !== f);
        this.fv++;
        if (f.solid >= 0) this.spills(f.solid);
      } else if (!f.own) this.frames = this.frames.filter((o) => o !== f);
    }
    this.repic(f.k);
    if (bad.how === '묶은 데')
      for (const q of new Set([...seen, ...fallen]))
        for (const o of this.p) if (o && o.age > 13 && !seen.includes(o) && !fallen.includes(o)) this.warns(q, o.id, f.k);
    for (const o of seen) {
      this.eyes(o);
      if (D) this.farther(o);
    }
  },
  unlink(P, i) {
    P.splice(i, 1);
    for (const r of P) {
      r.rests = r.rests.map((j) => (j > i ? j - 1 : j));
      if (r.lash !== undefined) {
        if (r.lash === i) delete r.lash;
        else if (r.lash > i) r.lash--;
      }
    }
  },
  // 부러진 데에서 둘로 갈린다. 무게의 합은 그대로다
  snap2(f, q, s, L) {
    const d = [q.b[0] - q.a[0], q.b[1] - q.a[1], q.b[2] - q.a[2]],
      n = sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]),
      t = Math.max(0.15, Math.min(0.85, (s ?? n / 2) / n)),
      W = X[q.x].w,
      h0 = n / 2,
      x1 = bit(q.x, h0 * t),
      x2 = bit(q.x, h0 * (1 - t));
    void W;
    for (const [x, u] of [
      [x1, t / 2],
      [x2, t + (1 - t) / 2],
    ]) {
      const p = [q.a[0] + d[0] * u, q.a[1] + d[1] * u, q.a[2] + d[2] * u],
        l = { n: 1, made: q.lot?.made ?? [], day: this.t };
      if (f.z !== undefined && !q.post) {
        this.mark(l, f.ref, x, { how: '부러짐' });
        this.adrift(x, l, p[0], f.z);
      } else {
        this.put(f.ref ?? this.nearRef(p[0], p[2]), x, [l], { how: '부러짐' });
        l.P = [[...p.map(r3), ...flatOf(q).q.map((v) => Math.round(v * 1e4) / 1e4)]];
        L.push([{ x }, l]);
      }
    }
  },
  // 저절로 가로누운 것도 건널 것이다. 양쪽 기슭에 걸쳤는지만 본다
  fallen() {
    if (!D || this.t % 5) return;
    for (const ref of Object.keys(this.store)) {
      if (ref[0] === 'h') continue;
      for (const x of Object.keys(this.store[ref])) {
        const K = RODS()[x];
        if (!K || 2 * K.half < 2 * Math.min(...[-10, 0, 10].map((z) => D.half(z)))) continue;
        for (const l of this.store[ref][x].slice()) {
          for (let pi = (l.P?.length ?? 0) - 1; pi >= 0; pi--) {
            const p = l.P[pi];
            if (!p) continue;
            const u = axis3(p),
              a = [0, 1, 2].map((i) => p[i] - u[i] * K.half),
              b = [0, 1, 2].map((i) => p[i] + u[i] * K.half),
              z = Math.round(p[2] * 2) / 2,
              E = ends(z),
              lo = Math.min(a[0], b[0]),
              hi = Math.max(a[0], b[0]);
            if (lo > E.w[0] + 0.02 || hi < E.e[0] - 0.02 || abs(a[2] - b[2]) > 1.6 || abs(a[1]) > 0.5 || abs(b[1]) > 0.5 || this.spanAt('c:w:' + z))
              continue;
            const S = this.store[ref],
              one = l.n > 1 ? { ...l, n: 1 } : l;
            if (l.n > 1) {
              l.n -= 1;
              l.P.splice(pi, 1);
            } else {
              S[x].splice(S[x].indexOf(l), 1);
              if (!S[x].length) delete S[x];
            }
            const k = 'c:w:' + z;
            spotOf(k);
            delete one.P;
            one.at = undefined;
            (this.frames ??= []).push({
              k,
              ref: k,
              by: 0,
              t: this.t,
              z,
              wet: 0,
              done: this.t,
              parts: [
                {
                  x,
                  r: K.r,
                  a: a.map(r3),
                  b: b.map(r3),
                  rests: [-1, -1],
                  on: [],
                  from: [r3(lo), z],
                  run: 1,
                  ...(X[x].w > 12 ? { big: 1 } : {}),
                  ties: 0,
                  q: 1,
                  up: this.t,
                  w: 0,
                  lot: one,
                },
              ],
            });
            this.fv = (this.fv ?? 0) + 1;
            for (const o of this.p) if (o && !o.sleep && !o.away) this.farther(o);
            if (one === l) break;
          }
        }
      }
    }
  },
  sawWash(q, x) {
    const c = (q.mem.craft ??= {});
    (c.wash ??= {})[x] = this.t;
    this.knew(q, '씻기는 것을 봄', x, { use: x });
  },
};
const v0 = (me, sk) => 1 / (1.5 - 0.6 * sk);
const homeOK = (me) => !barredHome(me);
const barredHome = (me) => HOMES[me.home] && barred(me, me.home);
void FUEL;
void around;
void roadAt;
