// 열과 물은 닿은 것끼리 건너간다. 화덕도 지붕도 억새도 사람도 여기서는 「어디에 있는, 이만큼 넓고, 이만큼 젖은 것」일 뿐이다
// 타는 것은 모두 불이고, 불은 거리와 바람만큼 열을 건넨다. 받은 것은 마르고, 더 받으면 붙고, 살이면 덴다
import { STUFF as X, HOMES, SPOTS, WATER, HEARTH, BURNS, FUEL } from './land.js';
import { MAT, FUELS, isFuel } from './stuff.js';
import { hearth, fires0 } from './matter.js';
import { POS } from './nav.js';
import { sq } from './solid.js';
import { bodyOf, ROOTED } from './tops.js';
import { cellAt } from './wet.js';
const sqrt = Math.sqrt,
  abs = Math.abs,
  PI4 = 12.566,
  cl = (v, a, b) => (v < a ? a : v > b ? b : v),
  r3 = (v) => Math.round(v * 1000) / 1000;
// 세제곱근. 어느 기기에서나 같은 값이 나오게 더하기와 나누기로만 구한다
export const cbrt = (v) => {
  if (v <= 0) return 0;
  let x = v > 1 ? v / 3 + 1 : 1;
  for (let i = 0; i < 40; i++) {
    const y = (2 * x + v / (x * x)) / 3;
    if (abs(y - x) < 1e-9 * x) return y;
    x = y;
  }
  return x;
};
// 불 하나가 저기 있는 것에 건네는 열(W/m2). P 불의 세기(W), 옆으로는 퍼져 나가고 위로는 불길이 데운다. wind 불어 가는 쪽으로는 가까워진다
export function flux(P, from, to, r, wind) {
  let dx = to[0] - from[0],
    dz = to[2] - from[2];
  const dy = to[1] - from[1],
    K = P / 1000,
    c = cbrt(K),
    high = 0.23 * c * sqrt(sqrt(c));
  /* 불길의 높이는 세기의 0.4 제곱쯤 */ if (wind) {
    const l = sqrt(dx * dx + dz * dz) || 1,
      k = (dx * wind[0] + dz * wind[1]) / l;
    if (k > 0) {
      const n = Math.max(0, l - k * high * 0.12) / l;
      dx *= n;
      dz *= n;
    }
  }
  const h = Math.max(0, sqrt(dx * dx + dz * dz) - r),
    d2 = h * h + dy * dy * (dy > 0 ? 1 : 1.5),
    side = (0.3 * P) / (PI4 * Math.max(0.0025, d2));
  let up = 0;
  if (dy > -0.1 && h < 0.18 + 0.16 * dy) {
    if (dy < high) up = 45000;
    else {
      const z = Math.max(0.2, dy),
        z13 = cbrt(z);
      up = (25 * 25 * cbrt(0.49 * K * K)) / (z * z13 * z13);
    }
  }
  return Math.min(60000, side + up);
}
// 지붕이 타는 방 안에 내리쬐는 열(W/m2). 사람이든 물건이든 같이 받는다
const OVERHEAD = 10500,
  LID = 4200; /* 덮은 것 한 군데가 탈 때와, 다 탈 때. 잠정 */
const TREE = MAT('', '나무');
export const DRYAIR = { 맑음: 1, 바람: 1.5, 안개: 0.15, 비: 0 };
// 젖어서 된 것은 다 마르면 도로 마른 것이 된다
const DRYTO = {};
for (const x in X) if (X[x].soak) DRYTO[X[x].soak] = x;
// 재에 묻힌 불씨가 살아 있는 동안(분). 둘러싼 것이 열을 가둘수록 오래간다. 집 화로면 열 시간쯤. 잠정
export const coal = (ref) => {
  const H = fires0(ref);
  return H ? Math.round(900 * (1 - H.guard)) : 0;
};
export const EMBER = 600, // 불씨와 불꽃의 뜨거움(도). 장작 숯불이 600 ~ 800도다
  CARRY = 60; // 들고 다니는 불이 꺼지지 않는 동안(분). 잠정
const SPARK = 4000; // 마른 나무 둘을 비벼 불씨를 얻기까지 비빈 자리에 모여야 하는 열(J). 활비비로 어른이 몇 분 걸린다. 잠정
export const Heat = {
  // 처음부터 살아 있던 불씨: 어젯밤에 묻어 둔 것이라 아침까지 간다
  banked0() {
    this.ember = {};
    for (const h in HOMES) if (HEARTH[h] ?? HEARTH.h) this.ember[h] = this.t + 240;
    for (const s in SPOTS) if (HEARTH[s]) this.ember[s] = this.t + 240;
  },
  // 여기 댈 수 있는 뜨거운 것이 있나(도). 타는 불, 재 속의 불씨, 켜 둔 초, 손에 든 불. 없으면 0
  flame(me, ref, h) {
    const t = this.t,
      lit = (S) => Object.values(S ?? {}).some((L) => L.some((l) => l.lit > t));
    if (lit(me?.hand)) return EMBER;
    if (h) for (const L of Object.values(this.store[ref] ?? {})) for (const l of L) if (l.lit > t && l.at === h.at) return EMBER;
    if ((h && h.rub >= SPARK) || (this.ember?.[ref] ?? -1) > t || this.heaps.some((q) => q.ref === ref && q.fire > 0)) return EMBER;
    return BURNS.some(([s, x]) => s === ref && this.has(s, x) >= 1) ? EMBER : 0;
  },
  // 불이 다 타면 재 속에 불씨가 남는다. 비나 물에 꺼진 불은 남기지 않는다
  dies(h, wet) {
    h.fire = 0;
    (this.ember ??= {})[h.ref] = wet ? 0 : this.t + coal(h.ref);
  },
  // 한데의 불씨는 비를 맞으면 죽는다
  drowns() {
    if (this.sky === '비' && this.t % 10 === 0)
      for (const r in this.ember ?? {}) if (this.ember[r] > this.t && POS[r] && this.over(...POS[r]) < 1 && !HOMES[r]) this.ember[r] = 0;
  },
  // 마른 것 둘을 비비면 힘이 열이 된다. J 이번 1분에 한 일. 식는 것보다 빨리 쌓여야 불씨가 난다
  rubs(h, x, J, dir, wet) {
    const [dx, dy, dz] = dir,
      slide = 1 - (dy * dy) / (dx * dx + dy * dy + dz * dz || 1),
      dry = x && isFuel(x) ? Math.max(0, 1 - 4 * wet) : 0;
    h.rub = (h.rub ?? 0) * 0.92 + J * 0.4 * slide * dry;
    return h.rub / SPARK;
  },
  // 그 묶음이 놓인 데
  spotAt(ref, l) {
    const p = l.P?.find((q) => q) ?? l.at;
    return p ? [p[0], p[1], p[2]] : POS[ref] ? [POS[ref][0], 0.1, POS[ref][1]] : null;
  },
  // 아직 땅과 나무에 달린 것은 살아 있어서 젖지도 타지도 않는다
  living(ref, x, l) {
    return (!l.at && !l.fall && !l.P && !!ROOTED[ref]?.includes(x)) || (!l.at && !l.P && !l.k);
  },
  // 하늘이 트였나: 0 지붕이나 덮은 것 밑, 1 한데
  bare(ref, p) {
    return this.over(p[0], p[2]) === 1 ? 0 : 1;
  },
  airing() {
    return DRYAIR[this.sky] ?? 0.6;
  },
  turned2(o, w) {
    const to = w >= 1 ? X[o.x].soak : null;
    if (to) {
      if (o.l.n) this.turnInto(o.ref, o.x, o.l, to, '젖음');
    } else if (w <= 0 && DRYTO[o.x]) this.turnInto(o.ref, o.x, o.l, DRYTO[o.x], '마름');
  },
  turnInto(ref, x, l, to, how) {
    const S = this.store[ref];
    S[x] = S[x].filter((q) => q !== l);
    if (!S[x].length) delete S[x];
    (l.h ??= []).push([this.t, how, ref, 0, x]);
    if (l.P && bodyOf(x).per !== bodyOf(to).per) delete l.P;
    (S[to] ??= []).push(l);
  },
  // 지금 타고 있는 것들: 화덕에 지핀 불과, 불이 옮은 것
  fires() {
    const L = [];
    for (const h of this.heaps)
      if (h.fire > 0) {
        const H = hearth(h.ref);
        L.push({ at: h.at, P: h.hot0 ?? 3500, guard: H.guard ?? 1, h, who: h.lit });
      }
    for (const b of this.blaze ?? []) L.push({ at: b.at, P: b.P, guard: 1, b, who: b.who });
    return L;
  },
  // 이 자리가 받는 열. 사람이 불가를 찾을 때도, 말릴 때도, 델 때도 같은 값이다
  warmth(x, y, z, r = 0.15) {
    let q = 0;
    for (const f of this.fires()) {
      const d = sq(f.at[0] - x) + sq(f.at[2] - z);
      if (d < 36 && !this.split(f.at[0], f.at[2], x, z, f.at[1] + 0.5, y)) q += flux(f.P, f.at, [x, y, z], r) * f.guard;
    }
    return q;
  },
  // 불이 옮는다. T 분치를 한 번에 센다
  ignites(T) {
    const F = this.fires();
    if (!F.length) return;
    const under = (g) => (g.q ? null : (g.nk ??= this.nook({ x: g.p[0], z: g.p[2] }) ?? 0)),
      wind = this.sky === '바람' || F.some((f) => f.b) ? this.windway().map((v) => v * (this.sky === '바람' ? 9 : 2)) : null,
      G = this.targets(F);
    this.sears(F, T);
    for (const g of G) {
      let q = 0,
        by = null,
        bq = 0;
      for (const f of F) {
        if (f.b && f.b.k === g.k) continue;
        if (f.b?.home && under(g) === f.b.home) {
          q = Math.min(OVERHEAD, q + LID);
          if (LID > bq) {
            bq = LID;
            by = f;
          }
          continue;
        }
        const d = sq(f.at[0] - g.p[0]) + sq(f.at[2] - g.p[2]);
        if (d > 64 || this.split(f.at[0], f.at[2], g.p[0], g.p[2], f.at[1] + 0.5, g.p[1])) continue;
        const v = flux(f.P, f.at, g.p, g.r, wind && this.drafty(f.at[0], f.at[2]) > 0.5 ? wind : null) * f.guard;
        q += v;
        if (v > bq) {
          bq = v;
          by = f;
        }
      }
      if (q < 1500) {
        if (g.hot.v) g.hot.v = Math.max(0, g.hot.v - 0.4 * T);
        continue;
      }
      const m = g.m;
      let w = g.wet;
      if (w > 0.02) {
        const dry = (q * 60 * T * g.area) / (2.3e6 * Math.max(0.05, g.kg * m.sip));
        w = Math.max(0, w - dry);
        g.soak(w);
      }
      if (w > 0.25 || q < m.crit) {
        g.hot.v = Math.max(0, (g.hot.v ?? 0) - 0.2 * T);
        continue;
      }
      g.hot.v = (g.hot.v ?? 0) + ((q - m.crit * 0.6) / m.crit) * T * (m.last > 40 ? 0.12 : 1);
      if (g.hot.v >= 0.5) {
        g.hot.v = 0;
        this.kindle(g, by);
      }
    }
  },
  // 불에 닿을 만한 데 있는 탈 것들. 무엇이 어디에 매였는지는 묻지 않는다
  targets(F) {
    const G = [],
      lit = new Set((this.blaze ?? []).map((b) => b.k));
    this.each((o) => {
      if (!o.m.heat || lit.has(o.k) || o.q?.burn || o.q?.clad || (o.l?.at && !o.held && this.heaps.some((h) => h.at === o.l.at && h.fire > 0)))
        return;
      let p = null,
        d0 = 1e9;
      for (const f of F) {
        const q = o.spot(f.at);
        if (!q) return;
        const d = sq(f.at[0] - q[0]) + sq(f.at[2] - q[2]);
        if (d < d0) {
          d0 = d;
          p = q;
        }
      }
      if (d0 > 49) return;
      o.p = p;
      G.push(o);
    });
    return G;
  },
  // 불이 붙었다. 누가 지핀 불에서 왔는지는 불이 안다
  kindle(g, by) {
    const m = g.m,
      B = (this.blaze ??= []),
      who = by?.who ?? 0,
      h = g.shell;
    let kg = g.kg;
    if (g.held) {
      /* 든 것에 불이 붙으면 놓아 버린다 */ const me = g.held,
        H = me.hand[g.x] ?? [],
        i = H.indexOf(g.l),
        n0 = g.l.n;
      if (i < 0) return;
      H.splice(i, 1);
      if (!H.length) delete me.hand[g.x];
      /* 불이 붙은 바로 그 묶음을 놓친다. 떨어져 구른 것은 새 묶음이 되고, 불은 그 가운데 한 묶음에 있다. 곁에 떨어진 것은 그 불에서 옮는다 */ const o = this.dropAt(g.x, g.l, [me.x, this.footY(me) + 0.7, me.z], '놓침', me.id);
      this.stop(me);
      if (!o?.l.k) return;
      kg = (g.kg * o.l.n) / n0;
      g.ref = o.ref;
      g.l = o.l;
      g.k = 'l' + o.l.k;
      g.held = null;
    }
    if (g.q) g.q.burn = 1;
    const last = m.last * (0.6 + 0.4 * Math.min(4, kg));
    B.push({
      k: g.k,
      x: g.x,
      ref: g.ref ?? g.f?.ref ?? this.nearRef(g.p[0], g.p[2]),
      f: g.f?.k,
      part: g.q ? 1 : undefined,
      home: g.q?.patch ? h : undefined,
      lot: g.l?.k,
      at: [r3(g.p[0]), r3(g.p[1]), r3(g.p[2])],
      P: (kg * m.heat) / (last * 60),
      J: kg * m.heat,
      J0: kg * m.heat,
      who,
      src: by?.h?.ref ?? by?.b?.src,
      t: this.t,
    });
    if (g.q) B.at(-1).q = g.q;
    const to = h ?? g.ref ?? g.f?.ref ?? this.nearRef(g.p[0], g.p[2]),
      own = HOMES[to] ? to : (SPOTS[to]?.own ?? null);
    /* 불 피우는 자리에 때려고 둔 것이 그 불에 타는 것은 불이 자란 것이지 불이 난 것이 아니다 */ if (
      to === B.at(-1).src &&
      FUELS.includes(g.x) &&
      kg < 8
    )
      return;
    this.tell(
      {
        w: 0,
        a: '번짐',
        s: '옮음',
        x: g.x,
        to,
        n: g.l?.n ?? 1,
        by: who,
        own,
        src: by?.h?.ref ?? by?.b?.src,
        d: [[h ?? own ?? to, '재산', -Math.min(100, kg * 1.5)]],
      },
      g.p,
      260,
    );
  },
  // 비가 앗아 가는 열이 불이 견디는 만큼을 넘으면 꺼져 간다. 화덕의 불이든 옮은 불이든 같다. o 에 앗긴 만큼을 적는다
  douse(o, ref, at, P) {
    if (this.sky !== '비' || !this.bare(ref, [at[0], at[1] + 0.3, at[2]])) {
      o.damp = 0;
      return false;
    }
    const net = ((this.pour ?? 6) * 0.005 * 2.3e6) / 60 - 0.3 * P;
    o.damp = Math.max(0, (o.damp ?? 0) + net);
    return o.damp > P * 3;
  },
  // 타는 것은 줄어든다. 비가 끄고, 물을 부으면 꺼진다
  burning() {
    if (!this.blaze?.length) return;
    for (const b of this.blaze.slice()) {
      const l = b.lot && this.store[b.ref]?.[b.x]?.find((q) => q.k === b.lot),
        f = b.f && this.frame(b.f),
        gone = (b.lot && !l) || (b.part && !f?.parts.includes(b.q));
      const out = () => {
        this.blaze = this.blaze.filter((q) => q !== b);
        if (b.q) delete b.q.burn;
      };
      if (gone) {
        out();
        continue;
      }
      const wet = this.douse(b, b.ref, b.at, b.P),
        deep = Math.max(this.sea ? this.sea.depth(cellAt(b.at[0], b.at[2])) : 0, this.deepAt?.(b.at[0], b.at[2]) ?? 0) > b.at[1];
      if (deep || wet) {
        out();
        continue;
      }
      b.J -= b.P * 60;
      if (b.J > 0) {
        if (l && b.J < b.J0 * 0.5 && !b.half) {
          b.half = 1;
        }
        continue;
      }
      out();
      if (l) {
        const n = l.n;
        this.store[b.ref][b.x] = this.store[b.ref][b.x].filter((q) => q !== l);
        if (!this.store[b.ref][b.x].length) delete this.store[b.ref][b.x];
        this.ended(l, '탐', b.who, b.x);
        this.cinder(b.ref, n * X[b.x].w, b.at);
      } else if (b.part) {
        const i = f.parts.indexOf(b.q);
        b.q.ash = 1;
        this.gives(f, { q: b.q, i, how: '탐', by: 'fire', k: 'break', F: 0 }, [], 0);
        this.cinder(b.ref, b.q.kg ?? X[b.x].w, [b.at[0], 0.05, b.at[2]]);
      }
    }
  },
  cinder(ref, kg, at) {
    const a = Object.keys(X).find((x) => Object.values(X).some((q) => q.left === x));
    const n = Math.floor((kg * 0.05) / (a ? X[a].w : 1));
    if (a && n > 0) this.put(ref, a, [{ n, made: [], day: this.t, at: [r3(at[0]), 0.03, r3(at[2])] }], { how: '타고 남음' });
  },
  // 살은 데고, 젖은 옷은 마르고, 언 몸은 녹는다
  bask(me) {
    const F = this.lit;
    if (!F?.length) return 0;
    const sp = this.nook(me),
      y = (this.footY?.(me) ?? 0) + (me.sleep || me.down ? 0.2 : 0.8);
    let q = 0,
      b = null,
      bq = 0;
    for (const f of F) {
      if (f.b?.home && f.b.home === sp) {
        q = Math.min(OVERHEAD, q + LID);
        if (LID > bq) {
          bq = LID;
          b = f;
        }
        continue;
      }
      if (sq(f.at[0] - me.x) + sq(f.at[2] - me.z) > 30 || this.split(f.at[0], f.at[2], me.x, me.z)) continue;
      const v = flux(f.P, f.at, [me.x, y, me.z], me.sleep || me.down ? 0.35 : 0.2) * f.guard;
      q += v;
      if (v > bq) {
        bq = v;
        b = f;
      }
    }
    if (q > 2600) this.scorch(me, q, b);
    return q;
  },
};
void WATER;
void FUEL;
