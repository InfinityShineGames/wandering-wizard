// 손과 몸. 잇기 · 끊기 · 삼키기 · 자세 · 쉬기, 그리고 맨손으로 사람이나 줄에 힘을 주는 것
// 무엇을 하든 묻는 것은 같다: 손이 닿나, 무거워서 들리나, 이어지면 무엇이 따라오나. 누구 것인지는 묻지 않는다. 그것은 본 사람과 임자의 기억이 따로 따진다(feel.js judge)
import { STUFF as X, HOMES, SPOTS, DUNG, SPOIL } from './land.js';
import * as M from './mind.js';
import { HOW, DEPTH, BEDDING, AILING, DEEP, isBody, isMouth, isSkin, who } from './limbs.js';
import { local, seated, lying, still as stands, clear, POTTY, OUTER, sq } from './solid.js';
import { around, keep, REACH, LONG } from './keep.js';
import { slots, free } from './nav.js';
import { makes, isTool } from './matter.js';
import { bodyOf } from './tops.js';
import { MAT, heavy, edge, shape, isCord, holdsOf } from './stuff.js';
import { impact } from './force.js';
import { tall } from './hurt.js';
import { CLOTH } from './rest.js';
import { inBed } from './stream.js';
import { liveAt } from './known.js';
import { GROUND } from './land.js';
const sqrt = Math.sqrt,
  P_ = (q) => 'p' + q,
  d2 = (a, b) => sq(a.x - b.x) + sq(a.z - b.z),
  r3 = (v) => Math.round(v * 1000) / 1000,
  cl = (v, a, b) => (v < a ? a : v > b ? b : v),
  RING = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(
    (i) =>
      [
        [1, 0],
        [0.866, 0.5],
        [0.5, 0.866],
        [0, 1],
        [-0.5, 0.866],
        [-0.866, 0.5],
        [-1, 0],
        [-0.866, -0.5],
        [-0.5, -0.866],
        [0, -1],
        [0.5, -0.866],
        [0.866, -0.5],
      ][i],
  );
const G = 9.8,
  PULL = 450 /* 어른이 두 손으로 힘껏 당기는 힘(N). 잠정 */,
  SOLE = 0.5; /* 버티고 선 사람의 발이 땅을 미는 정도. 잠정 */
const LOADS = Object.keys(CLOTH).length > 0;
// 손에 넣지 않고 붙들고만 있는 것: 제 발로 선 사람, 어디에 매인 줄
export const Hands = {
  mass(q) {
    return 22 * tall(q) * tall(q);
  },
  roped(k) {
    return (this.ropes ?? []).find((r) => r.k === k) ?? null;
  },
  // 등에 진 무게
  backs(me) {
    let w = me.bear ? this.mass(this.p[me.bear]) : 0;
    for (const x in me.hand) for (const l of me.hand[x]) if (l.back) w += l.n * X[x].w;
    return w;
  },
  // 이 방식으로 이만한 것을 몇이나 더 견디나
  carries(me, how, w) {
    const H = HOW[how];
    return w > 0 ? Math.max(0, Math.floor((M.strong(me) * H.bears - (H.back ? this.backs(me) : M.kg(me.hand))) / w + 0.01)) : 99;
  },
  // ---- 잇기. 사람도 줄도 물건도 이 하나다. 무엇인지에 따라 다른 것은 어디 있고(near) 얼마나 무겁고(w) 몇이 있고(n) 이어지면 무엇이 따라오는지(take)뿐이다
  do_join(me, s) {
    if (s.b || s.hot) return this.coils(me, s); /* 놓인 일감에 두르거나 뜨거운 것을 댄다 */
    const T0 = this.ties(me, s); /* 조각과 여럿이 드는 것 */
    if (T0 !== null) return T0;
    const H = HOW[s.how],
      T = H && this.aim3(me, s, H);
    if (!T) return false;
    const o = T.out ? T.out() : 0; /* 아직 꺼내는 중이면 undefined 다 */
    if (o !== 0) return o;
    const g = T.near();
    if (g !== true) return g;
    const n = Math.min(s.n ?? 1, T.n, this.carries(me, s.how, T.w));
    if (n < 1) return T.none?.() ?? false;
    const e = { w: me.id, a: '잇기', how: s.how, x: s.x, n, ...(T.from ? { from: T.from } : {}), ...(s.on ? { on: s.on } : {}) };
    if (!T.take(n, e)) return false;
    this.emit(e);
    T.then?.(e);
    return true;
  },
  aim3(me, s, H) {
    if (isBody(s.x)) return this.body4(me, s, H);
    const r = this.roped(s.x);
    if (r)
      return {
        w: 0,
        n: 1,
        from: r.ref,
        near: () => stands(r.end[0], r.end[2]) && this.toward(me, [r.end], around(r.end, r.ref), '줄', s),
        take: () => !!(me.clasp = r.k),
      };
    return X[s.x] ? this.thing4(me, s, H) : null;
  },
  // 사람. 등에 지는 것만 무게가 실리고, 두르거나 붙드는 것은 그 사람이 제 몸을 버틴다
  body4(me, s, H) {
    const q = this.p[who(s.x)];
    if (!q || q === me || q.away || q.buried || q.carried) return null;
    return {
      w: H.back ? this.mass(q) : 0,
      n: 1,
      from: q.at ?? null,
      out: () => (H.back ? this.frees(me, s, q) : 0),
      near: () => this.nigh(me, q, s),
      take: () => {
        if (!H.back) return !!(me.clasp = s.x);
        q.carried = me.id;
        me.bear = q.id;
        q.inbed = false;
        q.crawl = null;
        q.path = null;
        return true;
      },
      then: () => this.felt(me, q, H),
    };
  },
  // 업기 전에: 빠지거나 깔린 사람은 먼저 꺼낸다. 0 이면 이제 업을 수 있다
  frees(me, s, q) {
    if (q.stuck && !q.down) return this.haul(me, s, q);
    if (!q.down || d2(q, me) > 6) return false;
    if (q.dead && !me.mem.gone?.[q.id]) {
      this.look(me);
      return false;
    } /* 산 사람인 줄 알고 업으려다 숨이 멎은 것을 안다 */
    if (this.footY(me) - this.footY(q) > 1.1) {
      const h = this.haul(me, s, q);
      if (h !== true) return h;
    }
    if (q.pin) {
      const r = this.unpin(me, s, q);
      if (r !== true) return r === false ? false : undefined;
    }
    return 0;
  },
  // 붙들린 사람에게 남는 것. 감싸 안으면 둘 다 덜 외롭고, 쫓던 아이에게 붙들리면 잡힌 것이다
  felt(me, q, H) {
    if (H.wrap) {
      q.g.외로움 = Math.max(0, q.g.외로움 - 30);
      me.g.외로움 = Math.max(0, me.g.외로움 - 15);
      const r = me.mem.seen[q.id];
      if (r) r.visited = this.t;
    }
    if (me.key === '놀이') this.tagged(me, q);
  },
  // 잡힌 아이가 놀 마음이면 이번에는 그 아이가 쫓는다
  tagged(me, q) {
    M.rel(me, q.id).like = Math.min(100, M.rel(me, q.id).like + 0.8);
    if (q.sleep || q.doing || q.eating || !M.playful(q, this.view(q, [])) || M.rel(q, me.id).like < 0 || this.over(q.x, q.z)) return;
    this.set(q, { why: '심심', key: '놀이', whom: me.id, s: M.chaseBack(me.id) });
    me.plan.push({ a: '이동', to: me.home, away: P_(q.id), flee: 1, run: 1 });
    me.key = '놀이';
  },
  // 물건. 자리에 놓인 것, 남의 손에 든 것, 이미 제 손에 든 것
  thing4(me, s, H) {
    const x = s.x,
      own = P_(me.id),
      from = s.from ?? own;
    if (H.knot) return from === own && isCord(x) && s.on ? this.knot4(me, s) : null;
    if (from === own) {
      if (H.wrap ? !(X[x].wear || X[x].dress) : !H.back) return null;
      return {
        w: X[x].w,
        n: Math.floor(this.has(own, x) + 1e-6),
        from,
        near: () => true,
        take: (n) => {
          const L = this.take(own, x, n);
          if (!L.length) return false;
          if (H.wrap) this.wears(me, x, L[0]);
          else {
            for (const l of L) l.back = 1;
            this.put(own, x, L);
          }
          return true;
        },
      };
    }
    if (isBody(from)) return this.fromHand4(me, s, H, this.p[who(from)]);
    if (me.at !== from) return null;
    const have = Math.floor((s.sly ? this.has(from, x) : this.avail(me, from, x, s.off)) + 1e-6);
    return {
      w: X[x].w,
      /* 담을 것 없이 뜨는 것은 두 손에 담기는 만큼이다 */ n: Math.min(have, X[x].big && !this.has(own, X[x].big) ? 2 : 99),
      from,
      none: () => {
        M.note(me, from, x, have, this.t);
        return me.plan.length > 1 && M.n0(me.hand[x]) > 0;
      },
      near: () => {
        if (have < 1) return true;
        const g = s.off ? this.toward(me, [s.off], around(s.off, from), '손', s) : this.grasp(me, from, x, s);
        if (g === false && s.off) this.givesUp(me, from, x, s.off);
        return g;
      },
      take: (n, e) => {
        const was = (this.bag(from)[x] ?? []).filter((l) => !s.off || l.at === s.off);
        if (was.length && was.every((l) => l.hand && liveAt(me, l.hand) === me.home)) e.back = 1; /* 우리가 놓았던 것을 도로 집는다 */
        this.skipUp = s.low ? 1 : 0;
        const L = this.take(from, x, n, me, s.off, s.sly);
        this.skipUp = 0;
        if (!L.length) {
          M.note(me, from, x, 0, this.t);
          return false;
        }
        e.n = M.n0(L);
        if (s.off && L.some((l) => ['떨어짐', '날림', '깨짐'].includes(l.h?.at(-1)?.[1]))) e.fell = 1;
        if (H.back) for (const l of L) l.back = 1;
        this.put(own, x, L);
        return true;
      },
      then: (e) => {
        if (from === me.home || me.mem.place[from]?.own === me.home) M.used(me, x, e.n, this.t);
        if (LOADS) (me.mem.heft ??= {})[x] = 1;
        if (isTool(x)) (me.mem.from ??= {})[x] = from; /* 쓰던 연장을 어디서 집었는지 */
        this.stir(from, '집음', me);
        this.show(me.id, x, e.n, '집음', from, s.touch);
        if (s.sly) M.sneaked(me, e);
        if (HOMES[from] && from !== me.home) (this.grabs ??= []).push({ w: me.id, x, own: from, t: this.t });
        else if (me.mem.place[from]?.own && me.mem.place[from].own !== me.home)
          (this.grabs ??= []).push({ w: me.id, x, own: me.mem.place[from].own, t: this.t });
        if (s.off && this.avail(me, from, x, s.off) < 1) me.mem.hot = me.mem.hot.filter((o) => o.at !== s.off);
        if (from === me.home) this.share(me.home);
        else M.note(me, from, x, this.has(from, x), this.t);
      },
    };
  },
  // 손이 안 닿는 데 굴러 들어간 것은 하루쯤 내버려 둔다
  givesUp(me, ref, x, at) {
    const l = this.bag(ref)[x]?.find((l) => l.at === at);
    if (!l?.fall) return;
    (me.mem.nope ??= {})[l.k] = this.t;
    if (me.mem.fell?.[ref]) me.mem.fell[ref] = me.mem.fell[ref].filter((o) => o.at !== at);
  },
  // 남의 손에 든 것. 그 사람이 놓아 주면 받아 드는 것이고, 안 놓으면 힘이 센 쪽으로 간다
  fromHand4(me, s, H, q) {
    if (!q || q === me || q.away || !this.open(q, me)) return null;
    const x = s.x,
      lets = !q.sleep && M.lets(q, me.id);
    if (!lets && !q.sleep && !q.down && M.strong(me) < 1.5 * M.strong(q)) return null;
    return {
      w: X[x].w,
      n: Math.floor(this.has(s.from, x) + 1e-6),
      from: s.from,
      near: () => this.nigh(me, q, s, 1.7),
      take: (n, e) => {
        const L = this.take(s.from, x, n);
        if (!L.length) return false;
        e.n = M.n0(L);
        if (lets) {
          e.let = 1;
          e.d = [[s.from, '몸', Math.round(4 + e.n * X[x].w)]];
        }
        if (H.back) for (const l of L) l.back = 1;
        this.put(P_(me.id), x, L);
        return true;
      },
      then: () => {
        if (q.plan[0]?.a === '이동' || q.plan[0]?.x === x) this.stop(q);
      },
    };
  },
  // 걸친다. 겉에 걸치는 것은 그대로 몸에 남고, 속옷은 입던 것이 벗겨져 나온다
  wears(me, x, lot) {
    if (X[x].wear) {
      me.clad = x;
      me.cladLot = lot;
      return;
    }
    me.worn = 0;
    const damp = Math.min(1, me.wet / 100);
    if (me.wet > 20) {
      M.eased(me, '추움', 'w:' + x, Math.min(40, 10 + (me.wet - Math.min(me.wet * 0.12, 100)) * 0.25));
      me.wet *= 0.12;
      me.g.추움 = Math.max(0, me.g.추움 - 8);
    }
    const old = this.pick(100, 91, me.id) < 4,
      y = old ? SPOIL : X[x].used,
      ref = me.at ?? this.nearRef(me.x, me.z);
    this.put(ref, y, [{ n: old ? 2 : 1, made: [], id: lot?.id, h: lot?.h?.slice(), ...(damp > 0.2 ? { wet: r3(damp) } : {}) }], {
      how: '입고 벗음',
      w: me.id,
      x,
    });
    this.show(me.id, y, 1, '남김', ref, [me.x, 0.4, me.z]);
    if (ref === me.home) this.share(me.home);
  },
  // ---- 끊기. 손에서 놓는다. 어디에서 놓느냐가 놓기 · 건네기 · 먹이기 · 떨어뜨리기를 가른다
  do_part(me, s) {
    const T0 = this.frees2(me, s); /* 조각 · 땅 · 함께 쥔 것 */
    if (T0 !== null) return T0;
    if (isBody(s.x)) return this.unhand(me, s);
    if (this.roped(s.x)) return this.unrope(me, s);
    const x = s.x,
      own = P_(me.id),
      worn = me.clad === x && this.has(own, x) < 1,
      n = worn ? 1 : Math.min(s.n ?? 1, Math.floor(this.has(own, x) + 1e-6));
    if (n < 1) return false;
    if (isBody(s.to)) return this.hands2(me, s, n);
    if (isMouth(s.to)) return this.feeds(me, s, n);
    if (isSkin(s.to)) return this.bathes(me, s, n);
    if (!s.to) return this.drops(me, x, n);
    if (me.at !== s.to) return false;
    if (s.pan) return this.catches(me, s);
    if (s.b) return this.benches(me, s, n);
    const g = this.grasp(me, s.to, x, s, true);
    if (g !== true) return g;
    const L = worn ? [me.cladLot ?? { n: 1, made: [] }] : this.take(own, x, n);
    if (worn) {
      me.clad = null;
      me.cladLot = undefined;
    }
    for (const l of L) {
      l.back = undefined;
      if (s.high) l.up = 1;
    }
    this.put(s.to, x, L);
    if (me.mem.from) delete me.mem.from[x];
    const e = { w: me.id, a: '끊기', x, n: M.n0(L), to: s.to, ...(s.high ? { high: 1 } : {}), ...(worn ? { worn: 1 } : {}) },
      P = me.mem.place[s.to],
      h2 = HOMES[s.to] ? s.to : P?.own,
      due = h2 && h2 !== me.home && me.mem.owe.find((d) => d.x === x && liveAt(me, d.to) === h2 && d.n <= e.n);
    if (due) e.debt = this.t - due.t;
    this.stir(s.to, '놓음', me);
    this.show(me.id, x, e.n, '놓음', s.to, s.touch);
    this.emit(e);
    if (due) {
      /* 임자의 자리에 도로 갖다 놓은 것도 갚은 것이다. 그 집 사람은 봐야 안다 */ me.mem.owe = me.mem.owe.filter((d) => d !== due);
      const F = this.p.filter((q) => q && q.home === h2);
      if (F.some((q) => e.seen?.includes(q.id))) for (const q of F) q.mem.lent = q.mem.lent.filter((d) => d.to !== me.id);
    }
    if (P?.alms) {
      me.mem.gave = this.t;
      me.g.신심 = Math.max(0, me.g.신심 - 22);
    }
    if (P?.use?.그리움) me.grief = Math.max(0, me.grief - 55);
    if (s.to === me.home) this.share(me.home);
    return true;
  },
  // 사람을 놓는다. 업고 온 사람은 눕힐 데에 눕히고, 붙들고 있던 사람은 손을 푼다
  unhand(me, s) {
    const q = this.p[who(s.x)];
    if (!q) return false;
    const e = { w: me.id, a: '끊기', x: s.x, n: 1, to: s.to ?? me.at ?? null };
    if (me.bear !== q.id) {
      if (me.clasp === s.x) {
        me.clasp = null;
        this.emit(e);
      }
      return true;
    }
    if (s.to && me.at !== s.to) return false;
    let b = null;
    if (s.xz) {
      if (sq(s.xz[0] - me.x) + sq(s.xz[1] - me.z) > 4) return false;
    } else {
      if (HOMES[me.at] && !HOMES[q.home]) this.lodge(q, me.at);
      if (HOMES[q.home] && q.home === me.at) {
        b = this.bed(q);
        const p = [b[0], 0.4, b[1]],
          g = s.low3 ? true : this.toward(me, [p], around(p, me.at), '눕힐 데', s);
        if (g === undefined) return g;
        if (g === false) s.low3 = 1;
      }
    }
    const [x, z] = b ?? s.xz ?? [me.x + 0.6, me.z];
    /* 자리에 눕히면 함께 업었던 사람의 손도 빈다. 그냥 손을 떼는 것이면 남은 사람이 들 수 있는 한 업고 있다 */ if (!b && !s.xz && !this.unhands(me)) return true;
    for (const o of this.p) if (o?.bear === q.id) o.bear = 0;
    q.carried = 0;
    q.x = x;
    q.z = z;
    q.at = me.at;
    q.inbed = !!HOMES[me.at];
    this.emit(e);
    for (const v of this.p) if (v?.mem.seen[q.id] && q.inbed && this.nook(v) === me.at) v.mem.seen[q.id].bed = true;
    return true;
  },
  // 손에서 손으로. 받는 사람이 깨어 있고, 손이 남고, 받을 마음이 있어야 넘어간다
  hands2(me, s, n) {
    let q = this.p[who(s.to)];
    if (!q || q === me) return false;
    if (s.any && s.re === undefined && (q.sleep || !this.open(q, me) || d2(q, me) > 100))
      q = this.p.find((o) => o && o !== me && liveAt(me, o.id) === liveAt(me, q.id) && !o.sleep && this.open(o, me) && d2(o, me) < 100) ?? q;
    if (q.sleep || d2(q, me) > (s.re !== undefined || s.any ? 100 : 9) || !this.open(q, me)) return false;
    const g = this.nigh(me, q, s, 1.7);
    if (g !== true) return g;
    const e = this.give(me, q, s.x, n, s.re === undefined ? {} : { re: s.re, ...(s.swap ? { give: 1 } : {}) }, s.swap);
    if (s.re !== undefined) this.answered(me, q, s, e);
    return !!e;
  },
  give(me, q, x, n0, o, swap) {
    const n = Math.min(n0, M.takes(q, me.id, x, n0, swap));
    if (n < 1) return null;
    const due =
      o.re === undefined &&
      !o.give &&
      me.mem.owe.find((d) => liveAt(me, d.to) === liveAt(me, q.id) && this.t - d.t > 60 && X[x].val * n >= X[d.x].val * d.n * 0.75);
    if (due) o = { ...o, debt: this.t - due.t };
    const L = this.take(P_(me.id), x, n),
      k = M.n0(L);
    if (k < 1) return null;
    for (const l of L) l.back = undefined;
    this.put(P_(q.id), x, L);
    if (q.doing && !q.doing.put && M.kg(q.hand) > 0.3) q.doing.put = this.beside2(q, q.doing.spot);
    const pot = X[x].in;
    if (pot && this.has(P_(me.id), pot)) {
      this.put(P_(q.id), pot, this.take(P_(me.id), pot, 1));
      this.show(me.id, pot, 1, '건넴', P_(q.id));
    }
    this.show(me.id, x, k, '건넴', P_(q.id));
    const e = this.emit({ w: me.id, a: '끊기', x, n: k, to: P_(q.id), ...o }),
      r = M.rel(q, me.id);
    r.kind = Math.min(4, (r.kind ?? 0) + 0.5);
    M.gave(me, q.id, { 허기: X[x].h, 목마름: X[x].d, 추움: X[x].dress }, this.t);
    if (due) {
      me.mem.owe = me.mem.owe.filter((d) => d !== due);
      for (const p of this.p) if (p && p.home === q.home) p.mem.lent = p.mem.lent.filter((d) => d.to !== me.id);
      this.stow(q, x, k);
    }
    const eat = M.given(q, x, k);
    /* 받은 것을 지금 먹을지는 하던 일과 견줘 그 사람이 정한다 */ if (eat && !q.wait) q.think = 1;
    return e;
  },
  // 남의 입에 넣어 준다. 받은 사람이 삼킨다
  feeds(me, s, n) {
    const q = this.p[who(s.to)],
      x = s.x,
      sip = !X[x].h && !X[x].raw;
    if (!q || q === me || q.dead || q.away || d2(q, me) > 9 || !this.open(q, me)) return false;
    const g = this.nigh(me, q, s, 1.7);
    if (g !== true) return g;
    const ail = s.ail ?? (sip ? '목마름' : '허기');
    if (!X[x].cure && !X[x].warm && (sip ? q.g.목마름 < 25 : q.g.허기 < 20)) {
      /* 와 보니 이미 먹고 마셨다. 되었다고 한다 */ M.gave(me, q.id, { [ail]: 1 }, this.t);
      return false;
    }
    const g0 = this.gut3(me),
      L = this.take(P_(me.id), x, n),
      k = M.n0(L);
    this.gulp(q, x, L, me);
    this.emit({ w: me.id, a: '끊기', x, n: k, to: s.to, g: g0 });
    this.emit({ w: q.id, a: '삼키기', x, n: k, by: me.id, d: [] });
    /* 곁에서 본 사람도 이제 되었다고 안다 */ for (const v of this.p)
      if (v && v !== q && !v.sleep && !v.away && (v === me || (d2(v, me) < 60 && this.open(v, me)))) M.gave(v, q.id, { [ail]: 1 }, this.t);
    me.food = { x, n: k };
    me.eating = sip ? 2 : 9;
    return undefined;
  },
  gut3(me) {
    return [Math.round(me.g.허기), Math.round(me.g.목마름), Math.round(me.g.피로)];
  },
  // 몸에 끼얹어 씻는다. 가까이에 물 받을 것이 서 있으면 그 앞에서, 없으면 선 자리에서
  bathes(me, s, n) {
    const q = this.p[who(s.to)];
    if (!q || !X[s.x].wash) return false;
    if (q !== me) {
      const g = this.nigh(me, q, s);
      if (g !== true) return g;
    } else {
      const o = OUTER.filter((o) => o.wash && !o.gone && sq(o.x - me.x) + sq(o.z - me.z) < 30 && !this.split(me.x, me.z, o.x, o.z)).sort(
          (a, b) => sq(a.x - me.x) + sq(a.z - me.z) - sq(b.x - me.x) - sq(b.z - me.z),
        )[0],
        p = o && [o.x, 0.5, o.z],
        g = !p || this.toward(me, [p], around(p, me.at), '몸', s);
      if (g !== true) return g;
    }
    for (const l of this.take(P_(me.id), s.x, n)) this.ended(l, '씀', me.id, s.x);
    q.grime = 0;
    this.emit({ w: me.id, a: '끊기', x: s.x, n, to: s.to });
    return true;
  },
  // 그냥 손을 편다. 받칠 것이 없으면 떨어진다
  drops(me, x, n) {
    const L = this.take(P_(me.id), x, n);
    this.emit({ w: me.id, a: '끊기', x, n: M.n0(L), to: null });
    for (const l of L) {
      l.back = undefined;
      this.dropAt(x, l, [me.x + (me.fx ?? 0) * 0.35, this.footY(me) + 0.8, me.z + (me.fz ?? 1) * 0.35], '놓침', me.id);
    }
    return true;
  },
  // 새는 데 밑에 받친다
  catches(me, s) {
    const x = s.x,
      [a, b] = this.dripAt(s.to),
      g = this.toward(me, [[a, 0.1, b]], around([a, 0.1, b], s.to), '받침', s);
    if (g !== true) return g;
    const L = this.take(P_(me.id), x, 1),
      B = bodyOf(x);
    for (const l of L) {
      l.at = undefined;
      l.fill = 0;
      l.P = [[r3(a), r3(0.02 + B.size[1]), r3(b), 1, 0]];
    }
    this.put(s.to, x, L);
    this.show(me.id, x, 1, '내려놓음', s.to, [a, 0.1, b]);
    this.emit({ w: me.id, a: '끊기', x, n: 1, to: s.to, pan: 1, ...(s.to !== me.home ? { d: [[s.to, '쓸모', 10]] } : {}) });
    this.notes3(me);
    return true;
  },
  // 일하는 자리에 놓는다. 누구 손이 놓았는지가 물건에 남는다
  benches(me, s, n) {
    const h = this.heap(me, s.b);
    if (!h) return false;
    h.last = this.t;
    const g = this.toward(me, [h.at], around(h.at, s.to), '일', s);
    if (g !== true) return g;
    const L = this.take(P_(me.id), s.x, n),
      k = M.n0(L);
    this.put(
      s.to,
      s.x,
      L.map((l) => ({ ...l, back: undefined, at: h.at, hand: me.id, day: this.t })),
    );
    this.show(me.id, s.x, k, '내려놓음', s.to, h.at);
    this.stir(s.to, '놓음', me);
    this.emit({ w: me.id, a: '끊기', x: s.x, n: k, to: s.to, b: 1 });
    return true;
  },
  // ---- 삼키기. 손에 있는 것만 입에 들어간다
  do_swallow(me, s) {
    const x = s.x,
      n = Math.min(s.n ?? 1, Math.floor(this.has(P_(me.id), x) + 1e-6));
    if (n < 1) return false;
    const sip = !X[x].h && !X[x].raw,
      g0 = this.gut3(me),
      L = this.take(P_(me.id), x, n),
      k = M.n0(L);
    this.gulp(me, x, L, me);
    if (X[x].h && L.length) {
      const by = L.at(-1).made.at(-1);
      me.ate = { t: this.t, x, by: by && by !== me.id ? by : null, p: makes(x)?.name };
    }
    this.emit({ w: me.id, a: '삼키기', x, n: k, g: g0 });
    me.food = { x, n: k };
    me.eating = sip ? 2 : 9;
    return undefined;
  },
  // 넘어간 것이 몸에서 하는 일. 나은 만큼을 몸이 안다
  gulp(q, x, L, by) {
    const k = M.n0(L),
      S = X[x],
      sip = !S.h && !S.raw,
      o = { h: S.h ?? 0, d: S.d ?? 0, raw: S.raw ?? 0 };
    if (S.warm && q.g.추움 > 8) {
      const was = q.g.추움;
      q.g.추움 = Math.max(0, was - S.warm * k);
      o.warm = Math.round(was - q.g.추움);
    }
    if (S.cure && q.sick > 4) {
      const was = q.sick;
      q.sick = Math.max(0, was - S.cure * k);
      o.cure = Math.round(was - q.sick);
    }
    const k0 = q.mem.tried[x];
    if (!k0 || (!k0.n && !k0.ill)) this.knew(q, '먹어 봄', x, { of: k0?.src });
    M.taste(q, x, o);
    if (o.cure > 3 || o.warm > 3)
      for (const w of this.p) if (w && w !== q && !w.sleep && !w.dead && (w === by || (this.open(w, q) && d2(w, q) < 30))) M.saw(w, x, o);
    if (!sip) {
      (q.mem.bit ??= []).push({ x, t: this.t });
      if (q.mem.bit.length > 6) q.mem.bit.shift();
    }
    if (S.ill) (q.brew ??= []).push({ t: this.t + 35 + this.pick(30, 93, q.id), n: S.ill * Math.min(1.25, 0.6 + 0.25 * k) });
    q.g.허기 = Math.max(0, q.g.허기 - (S.h ?? S.raw ?? 0) * k);
    q.g.목마름 = Math.max(0, q.g.목마름 - (S.d ?? 0) * k);
    for (const l of L) this.ended(l, sip ? '마심' : '먹음', q.id, x);
  },
  // ---- 자세. 관절을 바꾸고, 그 자세를 받칠 데로 몇 걸음 옮긴다
  do_pose(me, s) {
    if (s.at && me.at !== s.at) return false;
    if (s.x) return holdsOf(s.x) ? this.leans(me, s) : this.tilts(me, s); /* 담는 것이면 뜨거나 쏟고, 아니면 쥔 것이 흘러내린다 */
    const r = this.berth(me, s);
    if (r !== true) return r;
    const lie = s.pose === '눕기',
      nest = lie && s.nest ? this.bunk(me, s.at) : null,
      b = lie ? (nest ?? (HOMES[me.home] && me.at === me.home ? this.bed(me) : null)) : null;
    me.pose = s.pose === '서기' ? null : s.pose;
    me.nest = nest ? s.at : null;
    me.inbed = !!b && (!!nest || lying(b[0], b[1]));
    if (b) {
      me.x = b[0];
      me.z = b[1];
      if (nest) {
        me.fx = nest[2] ?? 0;
        me.fz = nest[3] ?? -1;
      }
    }
    this.emit({ w: me.id, a: '자세', pose: s.pose, ...(b ? { bed: true } : {}) });
    return true;
  },
  // 쥔 것을 기울인다. 부어지는 것이면 기울인 데로 흘러내린다. xz 는 팔이 닿는 데
  tilts(me, s) {
    const x = s.x,
      n = Math.min(s.n ?? 99, this.has(P_(me.id), x)),
      [a, b] = s.xz ?? [me.x + (me.fx ?? 0) * 0.5, me.z + (me.fz ?? 1) * 0.5];
    if (!(n > 0) || !bodyOf(x).pour || sq(a - me.x) + sq(b - me.z) > LONG * LONG) return false;
    const L = this.take(P_(me.id), x, n);
    this.emit({ w: me.id, a: '자세', pose: s.pose, x, n: M.n0(L) });
    if (X[x].d && this.sea) {
      this.pourOut(x, M.n0(L), a, b);
      for (const l of L) this.ended(l, '쏟음', me.id, x);
    } else for (const l of L) this.dropAt(x, l, [a, this.soilY(a, b) + 0.1, b], '놓침', me.id);
    return true;
  },
  // 그 자세를 받칠 데. 눕는 데는 잠자리, 앉는 데는 걸터앉을 것이나 불가, 쪼그리는 데는 뒷간이나 남의 눈이 없는 데
  berth(me, s) {
    const near = (q) => sq(q[0] - me.x) + sq(q[1] - me.z) < 0.02,
      go = (p) => {
        s.on = 1;
        me.pose = null;
        me.inbed = false;
        return p && this.shift(me, [...p]) ? undefined : true;
      };
    if (s.pose === '눕기') {
      if (s.on) return true;
      if (s.nest) {
        const b = this.bunk(me, s.at);
        return b ? go([b[0] - (b[2] ?? 0), b[1] - (b[3] ?? -1)]) : false;
      }
      return me.at === me.home && HOMES[me.home] ? go(this.bed(me)) : true;
    }
    if (s.pose === '앉기') {
      if (s.on || !me.at) return true;
      const f = s.warm ? this.fireside(me) : null;
      if (f) return go(f);
      const A = slots(me.at).A;
      return !A.length || A.some(near) ? true : go(A.find((q) => !this.taken(me, ...q)));
    }
    if (s.pose !== '쪼그리기') return true;
    if (s.on && s.off) return true;
    const A = s.off ? [] : me.at === me.home && HOMES[me.home] ? [local(HOMES[me.home], ...POTTY)] : me.at ? slots(me.at).A : [];
    if (!A.length) {
      /* 앉을 데가 없으면 남의 눈을 피해 한데서 */ s.off = 1;
      return go(this.hidden3(me));
    }
    if (A.some(near)) return true;
    const q = !s.on && A.find((q) => !this.taken(me, ...q));
    if (q) return go(q);
    s.on = 0;
    if ((s.줄 = (s.줄 ?? 0) + 1) <= 4 + 20 * (1 - me.t.성미) /* 성미가 급하면 오래 못 기다린다. 잠정 */) return undefined;
    if (me.gut < 70) return false;
    s.off = 1;
    return go(this.hidden3(me));
  },
  // 불에서 데지 않고 쬘 만한 데
  fireside(me) {
    const f = (this.lit ?? [])
      .filter((q) => q.h?.ref === me.at)
      .sort((a, b) => sq(a.at[0] - me.x) + sq(a.at[2] - me.z) - sq(b.at[0] - me.x) - sq(b.at[2] - me.z))[0];
    if (!f) return null;
    let b = null,
      bs = 1e9;
    for (const r of [0.75, 0.95, 1.2, 1.5])
      for (const o of RING) {
        const x = f.at[0] + o[0] * r,
          z = f.at[2] + o[1] * r;
        if (!free(x, z) || this.taken(me, x, z) || this.split(x, z, f.at[0], f.at[2])) continue;
        const v = r * 3 + sqrt(sq(x - me.x) + sq(z - me.z)) * 0.2;
        if (v < bs) {
          bs = v;
          b = [x, z];
        }
      }
    return b;
  },
  // 남의 눈에서 가장 먼 데
  hidden3(me) {
    const L = this.p.filter((q) => q && q !== me && !q.sleep && !q.away && d2(q, me) < 200 && this.open(q, me));
    let b = null,
      bs = -1;
    for (const o of RING)
      for (const R of [2, 4]) {
        const x = me.x + o[0] * R,
          z = me.z + o[1] * R;
        if (!clear(x, z, 0.2)) continue;
        const v = Math.min(99, ...L.map((q) => sq(q.x - x) + sq(q.z - z))) - R;
        if (v > bs) {
          bs = v;
          b = [x, z];
        }
      }
    return b && this.stand(me, b);
  },
  // 지금 몸이 얼마나 깊이 쉬나(0~1). 자세와 받침에서 나온다. 화면도 이 자세를 그린다
  deep(me) {
    if (me.down) return AILING;
    if (me.sleep || me.pose === '눕기') return DEPTH.눕기 + (me.inbed ? BEDDING : 0);
    return this.sits(me) ? DEPTH.앉기 : (DEPTH[me.pose] ?? 0);
  },
  // ---- 쉬기. 지금 자세로 쉰다. til 은 기다리는 것(답, 불 위의 것)
  do_ease(me, s) {
    if (s.til) return this.awaits(me, s);
    if (s.at && me.at !== s.at) return false;
    if (s.left === undefined) {
      s.left = s.n ?? 20;
      this.emit({ w: me.id, a: '쉬기', pose: me.pose ?? '서기', ...(me.inbed ? { bed: true } : {}), ...(s.n ? { n: s.n } : {}) });
      if (this.deep(me) >= DEEP || me.down) {
        /* 이만큼 깊이 쉬면 잠이다 */ if (!me.down) {
          me.sleep = 1;
          me.slept = this.t;
        }
        me.eating = 0;
        me.food = null;
        me.plan = [];
        me.crawl = 0;
        return undefined;
      }
      if (SPOTS[me.at]?.see?.view && this.sits(me)) M.practise(me, me.at, this.h);
    }
    if (me.pose === '쪼그리기' && s.left === 1 && me.gut > 0) this.voids(me);
    me.g.심심 = Math.max(0, me.g.심심 - (SPOTS[me.at]?.see?.view && this.h > 16.5 && this.h < 19.5 ? 1.6 : 0.25));
    if (--s.left > 0) return undefined;
    /* 그리운 이의 무덤 곁에 앉아 있었다 */ for (const w in me.mem.tomb ?? {})
      if (this.sits(me) && sq(me.mem.tomb[w][0] - me.x) + sq(me.mem.tomb[w][1] - me.z) < 4 && !(me.mem.wept?.[w] > this.t - 1440)) {
        (me.mem.wept ??= {})[w] = this.t;
        me.grief = Math.max(0, me.grief - 25);
      }
    return true;
  },
  // 답이나 불 위의 것을 기다린다. 더 기다릴 것이 없어지면 거짓
  awaits(me, s) {
    if (s.til === '답') {
      const w = me.wait;
      if (!w) return false;
      if (w.done === undefined && this.t - w.t <= 14) return undefined;
      me.wait = null;
      return !!w.done;
    }
    const o = s.til,
      h = this.heaps.find((q) => q.at === o.at),
      C = h ? this.on(h) : {},
      drop = () => {
        me.mem.hot = me.mem.hot.filter((q) => q !== o);
        return false;
      };
    if (!h) return drop();
    if ((C[o.x] ?? 0) >= 1) {
      h.last = this.t - 9;
      return h.fire > 0 && this.turning(h) ? undefined : true;
    }
    if (!this.turning(h)) return drop();
    if (this.toward(me, [h.at], around(h.at, h.ref), '곁', s) === false) s.곁 = 0;
    return undefined;
  },
  // 몸이 비운다. 남에게 알릴 일이 아니라 기록에만 남긴다
  voids(me) {
    me.gut = 0;
    const here = me.at ?? this.nearRef(me.x, me.z),
      P = me.mem.place[me.at],
      hole = me.at && slots(me.at).A.some((q) => sq(q[0] - me.x) + sq(q[1] - me.z) < 0.02);
    if (P) {
      P.use.볼일 = 1;
      (P.did ??= {}).볼일 = (P.did.볼일 ?? 0) + 1;
    }
    this.log.push({ w: me.id, a: '몸', s: '비움', at: me.at ?? '길', t: this.t, i: this.base + this.log.length, g: this.gut3(me) });
    if (!DUNG) return;
    this.put(here, DUNG, [{ n: 1, made: [], ...(hole || HOMES[me.at] ? {} : { P: [[me.x, 0.05, me.z, 1, 0]] }) }]);
    this.show(me.id, DUNG, 1, '남김', here, [me.x, 0.2, me.z]);
    if (me.at === me.home) this.share(me.home);
  },
  // ---- 힘. 손에 쥔 것이나 맨손으로 사람을, 또는 쥔 줄을
  do_push(me, s) {
    if (isBody(s.on)) return this.jostle(me, s);
    if (s.on?.xz || s.on?.wet || s.on?.q) return this.thrusts(me, s); /* 땅 · 고인 물 · 세운 조각 */
    return this.roped(s.on) ? this.pulls(me, s) : this.do_force(me, s);
  },
  // 사람에게. 다치는 정도는 준 세기와 닿은 것의 무게와 날에서만 나온다
  jostle(me, s) {
    const q = this.p[who(s.on)],
      x = s.with ?? null;
    if (!q || q === me || q.away || q.buried || (x && this.has(P_(me.id), x) < 1)) return false;
    const g = this.nigh(me, q, s);
    if (g !== true) return g;
    const size = cl(s.size ?? 0.5, 0, 1),
      d = sqrt(d2(q, me)) || 1,
      dir = s.dir ?? [r3((q.x - me.x) / d), 0, r3((q.z - me.z) / d)];
    this.turn(me, q);
    this.emit({ w: me.id, a: '힘', with: x, on: s.on, dir, size: r3(size) });
    const E = 2 * size * this.heft3(me, x),
      far = (0.5 * size * PULL * M.strong(me)) / 12 / this.mass(q) / G,
      to = [q.x + dir[0] * far, q.z + dir[2] * far];
    this.harm(q, { 몸: E }, '맞음', x, me.id);
    if (!q.dead && !q.carried && !q.inbed && free(...to) && !this.split(q.x, q.z, ...to)) {
      q.x = r3(to[0]);
      q.z = r3(to[1]);
    }
    q.g.피로 = Math.min(100, q.g.피로 + 10 * size);
    M.regrets(me, { a: '힘', w: me.id, on: s.on, size: r3(size), t: this.t }, this.t, (n) => this.pick(n, 51, me.id));
    return true;
  },
  // 보통으로 밀 때 닿는 세기(J). 맨손이면 몸무게를 실은 만큼, 무엇을 쥐었으면 그 무게와 날만큼
  heft3(me, x) {
    const q = x ? edge(x) : {};
    return impact(shape(x), { S: M.strong(me), size: 1 }) * (1 + 6 * (q.edge ?? 0) + 5 * (q.tip ?? 0)); /* 땅과 나무를 칠 때와 같은 셈이다. 날과 끝은 살을 더 깊이 연다. 잠정 */
  },
  // 쥔 줄을 당긴다. 힘은 줄을 타고 끝에 매인 것에 간다. 버티는 힘을 넘으면 그것이 끌려오거나 흔들리고, 흔들린 만큼 제 재질대로 소리가 난다
  pulls(me, s) {
    const r = this.roped(s.on);
    if (!r || me.clasp !== r.k) return false;
    const size = cl(s.size ?? 0.5, 0, 1),
      F = (PULL * size * M.strong(me)) / 12,
      T = this.end4(r);
    this.emit({ w: me.id, a: '힘', with: null, on: r.k, dir: s.dir ?? [0, -1, 0], size: r3(size) });
    if (me.at) M.practise(me, me.at, this.h);
    me.g.피로 = Math.min(100, me.g.피로 + 0.4 * size);
    if (!T || F <= T.hold) return true;
    const over = F / T.hold - 1;
    let shake = Math.min(1, over / 1.5);
    if (!T.hung) {
      const dx = me.x - T.p[0],
        dz = me.z - T.p[2],
        d = sqrt(dx * dx + dz * dz) || 1,
        far = Math.max(0, Math.min(d - 0.6, 0.9 * size, over * 0.6));
      shake = Math.min(1, far / 0.4);
      if (far > 0.01) T.move(T.p[0] + (dx / d) * far, T.p[2] + (dz / d) * far);
    }
    if (T.ring * shake > 0.02) this.sounds(T.p, T.ring * shake, r, me);
    return true;
  },
  // 줄 끝에 매인 것: 어디 있고, 얼마나 버티고(N), 얼마나 울리나
  end4(r) {
    const o = r.to;
    if (o.who) {
      const q = this.p[o.who];
      return {
        p: [q.x, 0.9, q.z],
        hold: SOLE * this.mass(q) * G,
        ring: 0,
        move: (x, z) => {
          if (!free(x, z) || this.split(q.x, q.z, x, z)) return;
          q.x = r3(x);
          q.z = r3(z);
        },
      };
    }
    if (o.lot) {
      for (const ref in this.store)
        for (const x in this.store[ref])
          for (const l of this.store[ref][x])
            if (l.k === o.lot && l.P?.[0]) {
              const p = l.P[0],
                h = p[1] - this.soilY(p[0], p[2]);
              return {
                p,
                hold: (bodyOf(x).mu ?? 0.5) * heavy(x, l) * G,
                ring: MAT(x).ring ?? 0,
                move: (a, b) => {
                  l.P[0] = [r3(a), r3(this.soilY(a, b) + h), r3(b), ...p.slice(3)];
                  if (l.at) l.at = l.P[0].slice(0, 3);
                  this.rebag(ref);
                },
              };
            }
      return null;
    }
    const m = o.post !== undefined ? OUTER[o.post] : o,
      q = m.made ?? m;
    if (m.gone) return null;
    return {
      p: o.p ?? [m.x, q.high / 2, m.z],
      hung: o.hung,
      hold: (o.hung ? 0.05 : 0.6 + 6 * (q.deep ?? 0)) * q.kg * G /* 매달린 것은 조금만 당겨도 흔들리고, 박힌 것은 꿈쩍하지 않는다. 잠정 */,
      ring: q.ring ?? 0,
      move: () => {},
    };
  },
  // 손에 든 줄을 무엇에 맨다. 매인 끝은 그것을 따라가고, 다른 끝은 손에 남는다
  knot4(me, s) {
    const x = s.x,
      o = s.on,
      q = isBody(o) ? this.p[who(o)] : null,
      m = !q && typeof o === 'string' && o.startsWith('o:') ? OUTER[+o.slice(2)] : null,
      lot = !q && !m ? this.store[o.ref]?.[o.x]?.find((l) => l.P?.[0]) : null,
      p = m ? [m.x, 0.8, m.z] : lot?.P[0];
    if (!(q ? !q.away : p && !m?.gone)) return null;
    return {
      w: X[x].w,
      n: this.has(P_(me.id), x) >= 1 ? 1 : 0,
      from: P_(me.id),
      near: () =>
        q
          ? this.nigh(me, q, s)
          : m
            ? sq(p[0] - me.x) + sq(p[2] - me.z) < sq(REACH + (m.r ?? Math.max(m.w, m.d))) || this.toward(me, [p], around(p, me.at), '매듭', s)
            : this.toward(me, [p], around(p, me.at), '매듭', s),
      take: () => {
        const [l] = this.take(P_(me.id), x, 1);
        if (!l) return false;
        const r = {
          k: '~' + ++this.uid,
          x,
          l,
          ref: me.at ?? this.nearRef(me.x, me.z),
          end: [r3(me.x), r3(this.footY(me) + 0.9), r3(me.z)],
          to: q ? { who: q.id } : m ? { post: +o.slice(2) } : { lot: (lot.k ??= ++this.uid) },
        };
        (this.ropes ??= []).push(r);
        me.clasp = r.k;
        return true;
      },
    };
  },
  // 줄을 놓는다. how 가 매듭이면 풀어서 손에 거둔다
  unrope(me, s) {
    const r = this.roped(s.x);
    if (me.clasp === r.k) me.clasp = null;
    if (HOW[s.how]?.knot) {
      if (!r.l) return false;
      this.ropes = this.ropes.filter((q) => q !== r);
      this.put(P_(me.id), r.x, [r.l]);
    }
    this.emit({ w: me.id, a: '끊기', x: s.x, n: 1, ...(s.how ? { how: s.how } : {}), to: me.at ?? null });
    return true;
  },
  // ---- 손이 닿는 데까지. 닿으면 참, 다가가거나 차례를 기다리는 중이면 undefined, 오래 기다려도 안 되면 거짓
  nigh(me, q, s, r = 1.1) {
    if (d2(q, me) <= r) return true;
    if (d2(q, me) > 100 || !this.open(q, me)) return false;
    if ((s.곁 = (s.곁 ?? 0) + 1) > 7) return d2(q, me) <= r + 0.4;
    me.pose = null;
    me.inbed = false;
    return this.shift(me, this.beside(me, q)) ? undefined : d2(q, me) <= r + 0.4;
  },
  grasp(me, ref, x, s, put) {
    const K = keep(ref, x),
      P = [],
      S = [];
    for (const l of put ? [] : (this.bag(ref)[x] ?? []))
      if (l.at && (s.sly || this.mine(me, l))) {
        const A = around(l.at, ref);
        P.push(l.at);
        S.push(...A);
        if (A.far) S.far = 1;
      }
    const Y = put
      ? null
      : this.handy(ref, x, me)
          ?.map((p) => [p, around(p, ref)])
          .filter((o) => o[1].length);
    if (Y?.length)
      for (const [p, A] of Y) {
        P.push(p);
        S.push(...A);
        if (A.far) S.far = 1;
      }
    else if (K && (put || !P.length || this.bag(ref)[x].some((l) => !l.at))) {
      P.push(...K.pts);
      S.push(...K.stand);
    }
    if (!P.length) return true;
    return this.toward(me, P, S, '손' + ref + x, s);
  },
  // 자리들 가운데 하나에 손이 닿게 다가간다
  toward(me, P, S, k, s) {
    if (this.sky === '비' && this.over(me.x, me.z) < 1) {
      const D = S.filter((p) => this.over(...p) === 1);
      if (D.length) {
        D.far = S.far;
        S = D;
        if (!s.dry) {
          s.dry = 1;
          const q = D.filter((p) => !this.taken(me, ...p)).sort((a, c) => sq(a[0] - me.x) + sq(a[1] - me.z) - sq(c[0] - me.x) - sq(c[1] - me.z))[0];
          if (q) {
            me.pose = null;
            this.shift(me, [...q]);
            return undefined;
          }
        }
      }
    } // 비가 오면 덮은 밑에 선다
    let b = P[0],
      bd = 1e9;
    for (const p of P) {
      const d = sq(p[0] - me.x) + sq(p[2] - me.z);
      if (d < bd) {
        bd = d;
        b = p;
      }
    }
    if (bd <= (S.far ? LONG * LONG : REACH * REACH) && (s.b?.tab || !seated(me.x, me.z) || !S.length)) {
      s.touch = b;
      this.turn(me, { x: b[0], z: b[2] });
      return true;
    }
    s[k] = (s[k] ?? 0) + 1;
    if (s[k] > 16) return false;
    let q = null,
      qd = 1e9;
    for (const p of S) {
      const d = sq(p[0] - me.x) + sq(p[1] - me.z);
      if (d < qd && !this.taken(me, ...p) && !(GROUND.STREAM && (d < 0.06 || inBed(...p)))) {
        qd = d;
        q = p;
      }
    }
    if (q) {
      me.pose = null;
      me.inbed = false;
      this.shift(me, [...q], 0.0004); /* 한 뼘이 모자라도 내딛는다 */
    }
    return undefined;
  },
};
void holdsOf;
