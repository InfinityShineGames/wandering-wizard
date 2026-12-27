// 세계. 사람의 계획을 실제로 해 보고, 일어난 일을 기록하고, 본 사람의 기억에만 남긴다. 장면은 모른다.
import { darkAt } from './light.js';
import {
  WATER,
  JOIN,
  WEATHER,
  GIVES,
  BURNS,
  ROTS,
  STATE,
  KIND,
  FUEL,
  DUNG,
  DRESS,
  HENS,
  NEWS,
  GROUND,
  PARTY,
  HOMES,
  SPOTS,
  LAMPS,
  PLOTS,
  STUFF as X,
  COMMON,
  PEOPLE,
  FAMILY,
  LARDER,
  TIES,
  THATCH,
  WANT,
  SOIL,
  MEALS,
} from './land.js';
import { bodyOf } from './tops.js';
import { tall } from './hurt.js';
import * as M from './mind.js';
import { illOf } from './harm.js';
import { isSite, siteOf } from './shell.js';
import { route, slots, POS, GATE, local, free } from './nav.js';
import { OUTER, ALTAR, BED, seated, lying, still, padOf, BASIN, CHEST, POTTY, ROPE, clear } from './solid.js';
export { BED };
import { keep, around, work, REACH, LONG } from './keep.js';
import { SPOIL } from './land.js';
import {
  thing,
  hearth,
  there,
  goneAt,
  match,
  span,
  part,
  called,
  first,
  makes,
  ways,
  mid,
  works,
  beside,
  airy,
  heats,
  waits,
  within,
  isTool,
  COIL,
} from './matter.js';
import { labor, gives, FAIR } from './force.js';
import { DIG } from './lands/made_of.js';
import { Rest, CLOTH } from './rest.js';
import { Place } from './place.js';
import { Stood, planOf, siteAt, isStood } from './stood.js';
import { Give } from './give.js';
import { Shelter } from './shelter.js';
import { Grown } from './grown.js';
import { Raise } from './raise.js';
import { irk } from './want.js';
import { Flow } from './flow.js';
import { Hurt } from './hurt.js';
import { Stream, STREAM, inBed } from './stream.js';
import { Span, barred, isSpan, spotOf, sideOf } from './span.js';
import { Push } from './push.js';
import { DRYAIR, Heat, EMBER, CARRY, coal } from './heat.js';
import { Body3 } from './body3.js';
import { Sense } from './sense.js';
import { deltas, sway, learnOf, judge, doer, unaccounted, worth } from './feel.js';
import { MAT, FUELS, isFuel, fuelJ, heavy, recut, edge, shape, alike, holdsOf } from './stuff.js';
import { Pool, cellAt, GRID } from './wet.js';
const LOADS = Object.keys(CLOTH).length > 0;
import { hatch, prowl } from './beasts.js';
import { coin, annotate, nameX, placeNm, namesIn, itemsIn } from './coin.js';
import { together, named, liveAt, about, outsider } from './known.js';
import { HERE, DOOR, NEED, PULL, faith, vow } from './rite.js';
const { sq, p15 } = M;
const Field = PARTY.length ? (await import('./field.js')).Field : null; // 문 너머는 그리로 갈 뜻을 품은 사람이 있는 땅에만 있다
const useOf = (k) => Object.keys(SPOTS).find((s) => SPOTS[s].use?.[k]) ?? null,
  BELFRY = useOf('부름'),
  PLEA = useOf('청함'),
  DUMP = ROTS?.at,
  FIRST = GIVES.find((g) => g.first);
export const DAY = 1440;
const ALL = { w: 1e9, run: 1 }; // 팔의 힘이 하나도 새지 않는 것. 얼마나 잘 듣는지를 재는 자다
const homeOf = (q) => 'h' + (PEOPLE[q].home || 1),
  num = (r) => +String(r).slice(1),
  P_ = (q) => 'p' + q,
  d2 = (a, b) => sq(a.x - b.x) + sq(a.z - b.z),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  HK = Object.keys(HOMES);
const mix = (a, b, c, d) => {
  let h =
    Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^
    Math.imul(b + 0x7f4a7c15, 0xc2b2ae35) ^
    Math.imul(c + 0x165667b1, 0x27d4eb2f) ^
    Math.imul(d + 0x2545f491, 0x9e3779b1);
  h ^= h >>> 15;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
};
export { darkAt };
const RING12 = [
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
  ],
  RING = [
    [1, 0],
    [-0.5, 0.87],
    [-0.5, -0.87],
    [0.71, 0.71],
    [-0.97, 0.26],
    [0.26, -0.97],
    [0.26, 0.97],
    [-0.71, -0.71],
    [0.97, -0.26],
    [0, 0.5],
    [0.5, 0],
    [-0.5, 0],
  ];
const r3 = (v) => Math.round(v * 1000) / 1000;
// 가만히 있어도 드는 힘은 몸무게의 4분의 3 제곱쯤이다(Kleiber). 60kg 이 1
const burns = (q) => {
  const m = (22 * tall(q) * tall(q)) / 60;
  return Math.sqrt(m * Math.sqrt(m)) * (q.age > 60 ? 0.9 : 1);
};
export class World {
  constructor(seed = 1) {
    this.seed = seed;
    this.t = 330;
    this.n = 0;
    this.log = [];
    this.base = 0;
    this.facts = {};
    this.sky = '맑음';
    this.dry = 1;
    this.spell = 1;
    this.thefts = [];
    this.rung = -1e9;
    this.heaps = [];
    this.mulch = 0;
    this.uid = 0;
    this.fate = {};
    this.st = {};
    for (const k in STATE) for (const q in STATE[k]) (this.st[k] ??= {})[q] = STATE[k][q].at;
    this.soot = {};
    this.founds();
    this.mice = Object.fromEntries(HK.map((h) => [h, 1]));
    this.beasts = hatch();
    this.store = {};
    for (const h in HOMES) this.fill(h, LARDER[h]);
    for (const s in SPOTS) if (SPOTS[s].has) this.fill(s, SPOTS[s].has);
    this.plots = PLOTS.map((p, i) => ({ i, own: p.own, g: p.g, sown: p.g > 0, dry: 20, thin: (i * 17) % 40 }));
    this.lamps = LAMPS.map(() => false);
    this.banked0();
    this.door = { k: 0, open: false, pull: 0, far: 0 };
    this.p = PEOPLE.map((q, i) => (q ? this.born(q, i) : null));
    for (const me of this.p)
      if (me) {
        for (const h in HOMES)
          for (const x in LARDER[h])
            if (h === me.home) M.note(me, h, x, LARDER[h][x], 330);
            else if (LARDER[h][x] >= 5) M.note(me, h, x, Math.round(LARDER[h][x] / 5) * 5, 330 - 600);
        if (PEOPLE[me.id].from) {
          this.settle(me, PEOPLE[me.id].from);
          continue;
        }
        me.mem.st = structuredClone(this.st);
        for (const s in SPOTS)
          if (!SPOTS[s].fresh) {
            M.meet(me, s, SPOTS[s], 1);
            for (const x in SPOTS[s].has ?? {}) M.note(me, s, x, SPOTS[s].has[x], 330);
          }
        for (const x of this.met2())
          if ((X[x].h || X[x].d || X[x].raw || X[x].cure || X[x].warm) && !X[x].odd)
            me.mem.tried[x] = {
              h: X[x].h ?? 0,
              d: X[x].d ?? 0,
              raw: X[x].raw ?? 0,
              ill: 0,
              n: 9,
              ...(X[x].cure ? { cure: X[x].cure } : {}),
              ...(X[x].warm ? { warm: X[x].warm } : {}),
            };
        for (let q = 1; q < this.p.length; q++) if (q !== me.id && together(me.id, q)) M.rel(me, q);
        const b = this.bed(me);
        me.x = b[0];
        me.z = b[1];
        me.at = me.home;
        me.sleep = 1;
        me.slept = 330 - 420;
        me.pose = '눕기';
        me.inbed = true;
        this.know(me);
        this.lived(me);
      }
    for (const [a, b, v] of TIES) M.rel(this.p[a], b).like = v;
    this.emit({ w: 0, a: '날', s: this.sky, water: this.water });
    this.tidy();
  }
  // 이 사람들이 살면서 겪었을 물건: 집과 다니는 자리에 있던 것, 거기서 나는 것, 그것으로 만드는 것
  met2() {
    if (this.met) return this.met;
    const S = new Set(),
      add = (o) => {
        for (const x in o ?? {}) S.add(x);
      };
    for (const h in LARDER) add(LARDER[h]);
    for (const s in SPOTS) if (!SPOTS[s].fresh) add(SPOTS[s].has);
    for (const g of GIVES) if (!SPOTS[g.at]?.fresh) S.add(g.x);
    for (let i = 0; i < 6; i++) for (const w of ways()) if (Object.keys(w.need ?? {}).every((x) => S.has(x))) add(w.r.to);
    return (this.met = S);
  }
  // 살아온 날의 기억: 끼니때, 불가의 따뜻함, 마른 옷, 해 온 일
  lived(me) {
    for (const h of MEALS) (me.habit.끼니 ??= new Array(24).fill(0))[h] += 4;
    for (const w of ways())
      if ((me.sk[w.key] ?? 0) >= 0.12) {
        (me.tried ??= {})[w.name] = 1;
        if (w.push) M.versed(me, w.push);
      }
    for (const [r] of BURNS) if (me.mem.place[r]) (me.mem.fire ??= {})[r] = { t: this.t - 600, until: this.t + 30 * DAY };
    for (const r in this.ember) if (r === me.home || me.mem.place[r]) (me.mem.fire ??= {})[r] = { t: this.t - 600, until: this.ember[r] - coal(r) };
    for (const s of Object.keys(me.mem.place)) if (hearth(s)) M.eased(me, '추움', '@' + s, 34);
    if (HOMES[me.home]) {
      if (hearth(me.home)) M.eased(me, '추움', '@' + me.home, 34);
      if (DRESS) M.eased(me, '추움', 'w:' + DRESS, 26);
    }
  }
  // 저수조처럼 이 땅에서 마실 것이 나는 자리가 얼마나 찼나(0~1)
  get water() {
    return FIRST ? this.has(FIRST.at, FIRST.x) / FIRST.max : 1;
  }
  born(q, i) {
    const me = {
      id: i,
      age: q.age,
      home: homeOf(i),
      t: q.t,
      sk: { ...(q.age >= 20 ? COMMON : {}), ...q.sk },
      lost: q.lost,
      frail: !!q.frail,
      aim: q.aim,
      kit: q.kit,
      grief: q.lost ? 45 + (i % 3) * 12 : 0,
      g: { 허기: 38, 목마름: 44, 피로: 12 + (i % 5) * 3, 추움: 0, 외로움: 30, 신심: 20 + (i % 7) * 4, 심심: 20 },
      sick: 0,
      wet: 0,
      gut: 20 + (i % 6) * 6,
      grime: 10 + (i % 5) * 8,
      worn: i % 3,
      down: false,
      sleep: 0,
      hand: {},
      habit: {},
      told: {},
      doing: null,
      plan: [],
      voice: [],
      face: 0,
      path: null,
      chat: null,
      spokeAt: -99,
      met: {},
      mem: {
        tried: {},
        place: {},
        st: {},
        stock: {},
        seen: {},
        ev: [],
        rel: {},
        owe: [],
        lent: [],
        say: [],
        did: [],
        hot: [],
        full: {},
        watched: {},
        empty: {},
        liar: {},
        plots: [],
        guilt: 0,
        dry: 1,
        awe: 0,
      },
    };
    for (const [k, h, n] of q.hab ?? []) (me.habit[k] ??= new Array(24).fill(0))[Math.floor(h)] += n * 0.55;
    for (const k in me.sk) me.mem.watched[k] = 9;
    return me;
  }
  fill(ref, o) {
    const S = (this.store[ref] ??= {});
    for (const x in o) {
      S[x] = [{ n: o[x], made: [] }];
      if (!GIVES.some((g) => g.at === ref && g.x === x)) this.mark(S[x][0], ref, x, { how: '처음' });
    }
  }
  pick(n, k = 0, w = 0) {
    return mix(this.seed, this.t, w * 131 + k, this.n++) % n;
  }
  get h() {
    return (this.t / 60) % 24;
  }
  get day() {
    return Math.floor(this.t / DAY);
  }
  has(ref, x) {
    return M.n0(this.bag(ref)[x]);
  }
  bag(ref) {
    return ref[0] === 'p' ? this.p[num(ref)].hand : (this.store[ref] ??= {});
  }
  put(ref, x, lots, why) {
    const b = (this.bag(ref)[x] ??= []);
    if (HOMES[ref] && !this.holds2(ref, x)) {
      const n = lots.reduce((v, l) => v + l.n, 0);
      for (const l of lots) this.ended(l, '쏟음', 0, x);
      const p = keep(ref, x).pts[0];
      if (X[x].d) this.pourOut?.(x, n, p[0], p[2]);
      for (const q of this.p) if (q && q.home === ref && !q.sleep && this.nook(q) === ref) (q.mem.razed ??= {})['*' + x] = this.t;
      if (!b.length) delete this.bag(ref)[x];
      return;
    }
    for (const l of lots)
      if (l.n > 0) {
        this.mark(l, ref, x, why);
        b.push(l);
      }
  }
  // 물건의 자취: id 함께 생긴 것들의 번호, k 이 묶음 하나의 번호, h 거쳐 온 길 [때, 어떻게, 어디(p 는 사람의 손), 누가, 무엇이던 것], of 무엇으로 만들었나. 판단에는 쓰지 않는다
  mark(l, ref, x, why) {
    l.k ??= ++this.uid;
    l.id ??= l.k;
    const H = (l.h ??= []),
      z = H.at(-1);
    if (why || !H.length) H.push([this.t, why?.how ?? '남김', ref, why?.w ?? 0, why?.x]);
    else if (z[2] !== ref) H.push([this.t, '옮김', ref, 0]);
    if (why?.of) l.of = why.of;
    const top = X[x]?.trash ? 2 : 12;
    if (H.length > top) H.splice(1, H.length - top);
  }
  // 손을 대기 전부터 거기 있던 것은 집을 때 자취가 시작된다
  born0(ref, x) {
    return [this.t, GIVES.some((g) => g.at === ref && g.x === x) ? '났음' : '처음', ref, 0];
  }
  // 없어진 물건이 어떻게 됐나. 요즘 것만 남긴다
  ended(l, how, w, x) {
    if (!l.k) return;
    const E = (this.fate ??= {});
    E[l.k] = [this.t, how, w ?? 0, x];
    const K = Object.keys(E);
    if (K.length > 90) delete E[K[0]];
  }
  // 묶음 하나하나: n 몇 개, made 거친 손, at 바깥이나 일터에 놓인 자리, own 임자 집, day 놓인 때
  mine(me, l) {
    return (!l.own || l.own === me.home || this.t - l.day > DAY) && !(l.at && this.held(l));
  }
  near2(me, l) {
    if (!l.at) return true;
    const r = l.fall || around(l.at, me.at).far ? LONG : REACH;
    return sq(l.at[0] - me.x) + sq(l.at[2] - me.z) <= r * r;
  }
  // 지금 무엇이 되어 가는 중이거나 누가 막 손대고 있는 것은 건드리지 않는다
  held(l) {
    const h = this.heaps.find((q) => q.at === l.at);
    return !!h && (this.t - h.last < 5 || this.turning(h));
  }
  // 이것을 하면 몸이 얼마나 나아지나
  eased(q, x, n) {
    const p = this.p[q];
    if (!p) return 0;
    const h = X[x].h ?? X[x].raw ?? 0,
      d = X[x].d ?? 0,
      c = X[x].cure ?? 0;
    return Math.round(
      M.press(Math.min(100, p.g.허기 + h * n)) -
        M.press(p.g.허기) +
        (M.press(Math.min(100, p.g.목마름 + d * n)) - M.press(p.g.목마름)) * 0.6 +
        c * n * 0.6,
    );
  }
  spare(ref, x) {
    let n = 0;
    for (const l of this.bag(ref)[x] ?? []) if (!(l.at && this.held(l))) n += l.n;
    return n;
  }
  avail(me, ref, x, at) {
    let n = 0;
    for (const l of this.bag(ref)[x] ?? []) if (this.mine(me, l) && (!at || l.at === at)) n += l.n;
    return n;
  }
  take(ref, x, n, me, at) {
    if (me && !at && ref[0] !== 'p') this.byHand(ref, x, me);
    const b = this.bag(ref)[x] ?? [],
      out = [];
    for (let i = 0; i < b.length && n > 0;) {
      const l = b[i];
      if ((at && l.at !== at) || (this.skipUp && l.up) || (me && !(this.mine(me, l) && this.near2(me, l)))) {
        i++;
        continue;
      }
      const k = Math.min(n, l.n),
        all = k >= l.n;
      out.push({
        n: k,
        made: l.made,
        k: all && l.k ? l.k : ++this.uid,
        id: l.id,
        h: l.h ? l.h.slice() : [this.born0(ref, x)],
        ...(l.of ? { of: l.of } : {}),
        ...(l.wet !== undefined ? { wet: l.wet } : {}),
        ...(l.lit > this.t ? { lit: l.lit } : {}),
      });
      if (!out.at(-1).id) out.at(-1).id = out.at(-1).k;
      l.n -= k;
      n -= k;
      if (l.n <= 0) {
        if (l.P && ref[0] !== 'p') for (const q of l.P) if (q) (((this.hands ??= {})[ref] ??= {}).took ??= []).push([x, q]);
        b.splice(i, 1);
      } else i++;
    }
    if (!b.length) delete this.bag(ref)[x];
    return out;
  }
  mates(h) {
    return this.p.filter((q) => q && q.home === h);
  }
  bed(me) {
    const i = this.mates(me.home).indexOf(me);
    return local(HOMES[me.home], ...BED[i % 4]);
  }
  // 앉아 있나. 걸터앉는 자리에 와서 딴 일을 하지 않으면 앉은 것이다. 화면도 이것을 따른다
  sits(q) {
    return !q.path && !q.sleep && !q.down && !q.carried && (q.pose === '앉기' || ((!q.doing || !!q.doing.s?.b?.tab) && seated(q.x, q.z)));
  }
  // ---- 기록. 가까이에서 깨어 있던 사람만 본다
  emit(e, h) {
    e.t = this.t;
    e.i = this.base + this.log.length;
    const me = this.p[e.w];
    if (me) {
      e.g ??= [Math.round(me.g.허기), Math.round(me.g.목마름), Math.round(me.g.피로)];
      e.at = h?.ref ?? me.at ?? '길';
      if (e.a !== '이동' && e.a !== '쉼' && e.a !== '깸' && e.to !== '신') {
        const D = deltas(this, e);
        if (D.length) e.d = D;
      }
      if (e.a !== '이동' && e.a !== '쉼' && e.a !== '깸') {
        e.seen = [];
        const o = h ? { x: h.at[0], z: h.at[2] } : me;
        if (h) e.xz = o;
        const R = this.gloom(o.x, o.z) > 0.6 ? 25 : 81;
        for (const q of this.p)
          if (
            q &&
            q !== me &&
            !q.sleep &&
            !q.away &&
            !q.dead &&
            (e.a === '말' ? this.hears(q, o.x, o.z, e.tone === '나무람' ? 0.09 : 0.045) > 0 : d2(q, o) < R && this.open(q, o))
          )
            e.seen.push(q.id);
      }
    }
    if (me) this.trace(me, e);
    this.log.push(e);
    for (const q of e.seen ?? []) this.witness(this.p[q], e);
    return e;
  }
  // 그 자리에서 내가 한 것. 자리의 뜻은 사람마다 여기서 갈린다
  trace(me, e) {
    const P = me.mem.place[me.at];
    if (!P) return;
    const k =
      e.a === '바꿈' && e.ok !== false
        ? e.p
        : e.a === '쉼' && e.pose === '앉기'
          ? SPOTS[me.at].see?.view && this.h > 16.5
            ? '해넘이'
            : '앉기'
          : e.a === '말'
            ? e.to === '신'
              ? '빔'
              : '말'
            : e.a === '옮김' && e.to?.[0] === 'm'
              ? '먹기'
              : e.a === '옮김' && e.from === me.at
                ? '얻기:' + e.x
                : e.a === '옮김' && e.to === me.at
                  ? '두기:' + e.x
                  : null;
    if (k) {
      const T = (P.last ??= {});
      if (this.t - (T[k] ?? -999) >= 40) {
        P.did ??= {};
        P.did[k] = (P.did[k] ?? 0) + 1;
        T[k] = this.t;
      }
    }
  }
  // 몰랐던 것을 알게 됐다. 남에게는 보이지 않는 일이라 기록에만 남긴다
  knew(me, how, x, more) {
    this.log.push({
      w: me.id,
      a: '앎',
      how,
      x,
      ...more,
      ...(more?.of && more.of !== me.id && !named(me, more.of) ? { no: { [more.of]: 1 } } : {}),
      t: this.t,
      i: this.base + this.log.length,
      at: me.at ?? '길',
      g: [Math.round(me.g.허기), Math.round(me.g.목마름), Math.round(me.g.피로)],
    });
  }
  // 남이 하는 것을 보고 그 자리가 무엇을 하는 데인지 안다
  gleans(q, e) {
    const s = SPOTS[e.to] ? e.to : e.at,
      P = q.mem.place[s];
    if (!P) return;
    const k =
      e.a === '말' && e.to === '신'
        ? e.tone === '부탁' && e.c?.x
          ? '청함'
          : '빔'
        : e.a === '옮김' && s === e.to && X[e.x]?.trash
          ? '버림'
          : e.a === '쉼' && e.pose === '볼일'
            ? '볼일'
            : null;
    if (k && !P.use[k]) {
      P.use[k] = 1;
      this.knew(q, '쓰임', s, { of: e.w, use: k });
    }
  }
  witness(q, e) {
    const t = this.t;
    e = this.asSeen(q, e);
    this.gleans(q, e);
    if (e.to === '신') {
      const m = (q.mem.pious ??= {});
      m[e.w] = (m[e.w] ?? 0) + 1;
    }
    if (e.a === '문') {
      const m = (q.mem.out ??= {});
      if (e.s === '들어감') m[e.w] = t;
      else delete m[e.w];
    }
    if (e.a === '말' && e.to !== '신' && e.to !== q.id && !['나무람', '거절'].includes(e.tone)) return;
    if (e.a === '말' && e.to === q.id) return;
    if (e.a === '옮김' && e.sly && darkAt(this.h) > 0.6 && this.pick(10, 5, q.id) < 4) {
      e = { ...e, w: undefined, i: undefined, rid: e.i };
      const s = M.suspect(q, e.x, t);
      if (s) e.w = s.w;
    }
    e = judge(
      q,
      e,
      (e.seen ?? []).filter((i) => i !== q.id),
    );
    learnOf(q, e, t, 1, e.at && e.at !== '길' ? e.at : null);
    this.thanks(q, e);
    if (M.remember(q, e, t) && e.i !== undefined && !e.miss) this.facts[e.i] ??= { a: e.a, w: e.w, s: e.s, t };
    if (e.w || e.by) M.swayBy(q, e, t);
    /* 우리 것을 가져가는 것을 보면 그 자리에서 따지거나, 벼르다가 따진다 */ if (
      e.took &&
      e.own === q.home &&
      e.w &&
      !M.kin(q.id, e.w) &&
      !q.sleep &&
      q.age > 8
    ) {
      const k = { to: e.w, tone: '나무람', c: M.shape(e) };
      if (q.t.성미 + this.pick(10, 3, q.id) * 0.06 - 0.3 * q.t.겁 > 0.3) this.say(q, k, 1);
      else q.mem.say.push({ ...k, t });
    }
    if (e.dead) {
      M.mourn(q, e.w, t);
      const v = this.p[e.w];
      (q.mem.body ??= {})[e.w] = [v.x, v.z, t];
    }
    if (e.bury && e.of) {
      const g = this.graves?.at(-1);
      if (g) (q.mem.tomb ??= {})[g.w] = [g.x, g.z];
    }
    if (e.a === '옮김' && X[e.x]?.common && M.onGreed(q, e, { t, pick: (n) => this.pick(n, 6, q.id) }))
      ((q.scold = t), this.say(q, { to: e.w, tone: '나무람', c: { a: '옮김', w: e.w, x: e.x, n: e.n, from: e.from, much: true } }, 1));
    if (e.a === '힘' && e.v) M.watched(q, e);
    const hurt = e.a === '말' && e.tone === '나무람' ? e.to : e.a === '닿음' && e.how >= 3 ? num(e.to) : 0;
    if (hurt && hurt !== q.id) {
      const s = (q.mem.seen[hurt] ??= { t });
      s.hurt = t;
    }
    if (e.a === '바꿈') {
      q.mem.watched[e.p] = (q.mem.watched[e.p] ?? 0) + 1;
      if (e.ok && !together(q.id, e.w)) {
        const D = (about(q, e.w).does ??= {});
        const k = ways().find((w) => w.name === e.p)?.key;
        if (k && !D[k]) {
          D[k] = 1;
          q.mem.wv = (q.mem.wv ?? 0) + 1;
        }
      }
    }
  }
  // 나에게 좋은 일을 해 준 사람에게는 고맙다고 하고 싶다. 무슨 일이었는지는 가리지 않는다
  // 본 사람의 눈에 비친 만큼만: 불을 누가 지폈는지, 곁에 누가 함께 있었는지
  asSeen(q, e) {
    if (e.hot) (q.mem.lit2 ??= {})[e.at] = { w: e.w, t: this.t };
    if (e.raise && e.w) {
      const H = ((q.mem.hands ??= {})[e.raise] ??= {});
      H[e.w] = this.t;
    }
    const seen = (e.seen ?? []).filter((i) => i === q.id || this.sees3(q, this.p[i].x, this.p[i].z)),
      o = { ...e, seen };
    if (e.a === '번짐' && e.by && e.by !== q.id && q.mem.lit2?.[e.src]?.w !== e.by) delete o.by;
    return o;
  }
  thanks(me, e) {
    const w = doer(e);
    if (!w || w === me.id || e.a === '말' || e.a === '닿음' || e.give) return;
    let v = 0;
    for (const [who, , n] of e.d ?? []) if (who === P_(me.id) || who === me.home) v += n;
    if (v < 4 || (M.kin(me.id, w) && v < 9)) return;
    const c = M.shape(e);
    if (me.mem.say.some((s) => s.to === w && s.tone === '고마움')) return;
    if (e.a === '옮김' && !me.down) this.say(me, { to: w, tone: '고마움', c }, 3);
    else me.mem.say.push({ to: w, tone: '고마움', c, t: this.t });
  }
  // ---- 지각: 제 곳간, 와 있는 자리, 눈앞의 사람
  know(me) {
    const h = me.home;
    for (const q of this.plots)
      if (q.own === h) {
        me.mem.plots = this.plots
          .filter((k) => k.own === h)
          .map((k) => ({
            i: k.i,
            own: h,
            g: k.g,
            sown: k.sown,
            dry: k.dry,
            thin: k.thin,
            busy: this.heaps.some((h) => KIND[h.kind] === 'plot' && h.i === k.i && this.t - h.last < 5),
          }));
        break;
      }
  }
  sight(me) {
    const L = [];
    for (const q of this.p)
      if (q && q !== me && !q.away) {
        const d = d2(q, me);
        if (d < 81 && (d < 20 || this.gloom(q.x, q.z) <= 0.6) && this.open(me, q)) {
          const m = q.plan[0];
          L.push({
            id: q.id,
            d: Math.sqrt(d),
            child: q.age < 14,
            sleep: !!q.sleep,
            sick: q.sick > 45,
            down: q.down,
            hungry: q.g.허기 > 58,
            dry: q.g.목마름 > 62,
            cold: q.g.추움 > 48 || q.wet > 75,
            tired: q.g.피로 > 74,
            asks: this.begs(q),
            clad: q.clad ?? null,
            eating: !!q.eating,
            doing: q.doing?.p,
            left: q.doing?.left ?? 0,
            with: q.doing?.with ?? 0,
            hands: q.doing ? this.p.filter((o) => o?.doing?.with === q.id).map((o) => o.id) : [],
            work:
              q.doing && !q.doing.with
                ? {
                    a: q.doing.s?.a,
                    by: q.doing.by,
                    tool: q.doing.tool,
                    on: q.doing.s?.on,
                    dir: q.doing.s?.dir,
                    size: q.doing.s?.size,
                    how: q.doing.s?.how,
                    x: q.doing.s?.x,
                    ref: q.doing.at,
                    spot: q.doing.spot,
                    i: q.doing.i,
                  }
                : null,
            going: q.path && m?.a === '이동' && m.to && m.to[0] !== 'p' ? m.to : null,
            busy: !!q.doing || !!q.sleep || q.key === '놀이',
            play: q.key === '놀이',
            carry: Object.keys(q.hand).find((x) => M.n0(q.hand[x]) >= 3),
          });
        }
      }
    return L.sort((a, b) => a.d - b.d);
  }
  look(me) {
    const t = this.t,
      L = this.sight(me);
    if (this.graves) this.eye3(me);
    for (const v of L) {
      this.know3(me, v);
      const q = this.p[v.id],
        s = (me.mem.seen[v.id] ??= {});
      s.t = t;
      s.at = q.at ?? null;
      s.x = q.x;
      s.z = q.z;
      s.inn = this.nook(q);
      s.hun = v.hungry ? q.g.허기 : 0;
      s.dry = v.dry ? q.g.목마름 : 0;
      s.cold = v.cold ? Math.max(52, q.g.추움) : 0;
      s.sick = v.sick;
      s.down = v.down;
      s.bad = v.sick || v.down ? Math.round(q.sick) : 0;
      if (s.said && t - s.said.t < 150) s[s.said.f] = Math.max(s[s.said.f] ?? 0, s.said.v);
      /* 말로 들은 형편은 겉으로 안 보여도 안다 */ s.stuck = q.stuck || q.pin ? 1 : 0;
      {
        let w = 0;
        s.load = null;
        for (const x in q.hand) {
          const n = M.n0(q.hand[x]),
            k = n * X[x].w;
          if (k > 6 && k > w) {
            w = k;
            s.load = x;
            s.loadn = Math.floor(n);
          }
        }
        s.lame = Math.max(q.wound?.왼다리 ?? 0, q.wound?.오른다리 ?? 0) > 0.3;
      }
      s.bed = q.inbed;
      s.crowd = L.reduce((n, o) => {
        const w = this.p[o.id];
        return n + (o.id !== v.id && !o.sleep && !o.down && sq(w.x - q.x) + sq(w.z - q.z) < 12 ? 1 : 0);
      }, 0);
      s.sleep = v.sleep;
      if (v.d < 3) s.met = t;
      if (me.at === me.home || (HOMES[me.home] && d2(me, { x: HOMES[me.home].x, z: HOMES[me.home].z }) < 60)) if (!v.child || 1) s.by = t;
      if (!together(me.id, v.id)) this.faces(me, q);
      if (v.carry && !v.sleep) {
        const h = liveAt(me, v.id),
          b = me.mem.stock[h]?.[v.carry];
        if (h && h !== me.home && (!b || t - b.t > 240)) M.note(me, h, v.carry, Math.max(b?.n ?? 0, M.n0(q.hand[v.carry])), t);
      }
    }
    this.notes3(me);
    this.regard(me, L);
    if (JOIN) {
      this.eye(me);
      this.ruins(me);
      this.farther(me);
    }
    if (WATER) {
      this.eye2(me);
      if ((this.t + me.id) % 12 < 4) this.survey(me);
    }
    if (me.at && (this.litter?.[me.at] || me.mem.fell?.[me.at])) this.spill(me);
    if (me.at && this.store[me.at]) {
      const S = this.store[me.at],
        K = (me.mem.stock[me.at] ??= {});
      if (me.at === me.home || SPOTS[me.at]?.own === me.home)
        for (const x in K) {
          const y = X[x].dull ?? X[x].to,
            turned = y ? Math.max(0, this.spare(me.at, y) - (K[y]?.n ?? 0)) : 0 /* 다른 것이 되어 거기 있는 것은 없어진 것이 아니다 */,
            n = this.spare(me.at, x) + turned,
            was = K[x].n,
            gap = unaccounted(me, x, was, n, t, K[x].t);
          if (gap >= Math.max(1, was * 0.34)) this.missing(me, x, Math.round(gap));
        }
      for (const x of new Set([...Object.keys(S), ...Object.keys(K)])) M.note(me, me.at, x, this.avail(me, me.at, x), t);
      this.belie(me, me.at);
      if (me.at === me.home) this.share(me.home);
    }
    for (const x in WANT[me.at] ?? {})
      if (
        this.has(me.at, x) < WANT[me.at][x] * 0.3 &&
        this.t - (me.mem.told?.[me.at + x] ?? -1e9) > DAY * 2 &&
        !this.p.some((q) => q?.at === me.at && this.has(P_(q.id), x) >= 1) /* 누가 쥐고 쓰는 중이면 없는 것이 아니다 */
      )
        this.short(me, me.at, x);
    if (KIND[thing(me.at ?? '')] === 'plot') this.know(me);
    if (this.st[me.at]) me.mem.st[me.at] = { ...this.st[me.at] };
    for (const k in STATE)
      for (const q in STATE[k]) if (STATE[k][q].from?.some(([s]) => s === me.at) && me.mem.st[k]) me.mem.st[k][q] = this.st[k][q];
    if (me.at === me.home && HOMES[me.home]) {
      const k = 'r' + me.home.slice(1);
      if (THATCH.includes(k)) me.mem.st[k] = { leak: this.leakOf(me.home) };
    }
    return L;
  }
  // 새는 데, 타는 불, 다 익은 것. 눈앞에 있으면 누구나 안다
  notes3(me) {
    const t = this.t;
    for (const f of this.lit ?? []) {
      const r = f.h?.ref ?? null;
      if (r && sq(f.at[0] - me.x) + sq(f.at[2] - me.z) < 64 && !this.split(me.x, me.z, f.at[0], f.at[2]))
        (me.mem.fire ??= {})[r] = { t, until: t + (f.h.fire ?? 0) };
    }
    /* 켜 둔 초가 있는 데서는 언제든 불을 얻는다 */ for (const [r, x] of BURNS)
      if (me.at === r && this.has(r, x) >= 1) (me.mem.fire ??= {})[r] = { t, until: t + 30 * DAY }; /* 늘 켜 두는 데인 줄 안다 */
    const in1 = this.nook(me),
      at = HOMES[in1] ? in1 : null;
    if (at && this.sky === '비') {
      const v = this.drips(at);
      if (v || me.mem.drip?.[at]) (me.mem.drip ??= {})[at] = { t, v, pan: !!this.pan(at) || !v };
    }
    if (!at && darkAt(this.h) < 0.6)
      for (const r of THATCH) {
        const k = 'h' + r.slice(1),
          h = HOMES[k];
        if (h && k !== me.home && sq(h.x - me.x) + sq(h.z - me.z) < 60) {
          const v = this.leakOf(k);
          me.mem.st[r] = { leak: v > 45 ? v : Math.min(20, v) };
        }
      }
    // 불 위에 다 된 것이 있다. 올린 사람이 아니어도 무엇이 될지는 안다
    if (me.at)
      for (const h of this.heaps)
        if (h.ref === me.at && h.fire > 0 && !me.mem.hot.some((o) => o.at === h.at)) {
          const C = this.on(h);
          for (const x in C)
            if (X[x].burn && me.mem.tried[x]?.h && !this.turning(h)) {
              const o = this.store[h.ref][x]?.find((l) => l.at === h.at);
              if (!o || (o.own && o.own !== me.home && !Object.keys(h.hands).some((q) => M.kin(me.id, +q)) && M.rel(me, h.lit).like < 30)) continue;
              me.mem.hot.push({ ref: h.ref, at: h.at, x, n: C[x], key: null, t, due: t });
              break;
            }
        }
  }
  // 이 집의 새는 구멍들. 덮은 것이 낡으면 그 한가운데가, 걷혔으면 걷힌 자리가 통째로 샌다
  gaps(h) {
    const f = this.houseAt(h);
    if (!f) return [];
    const L = [],
      P = planOf(h).filter((q) => q.patch);
    for (const q of P) {
      const o = f.parts.find((r) => r.patch && r.patch[0] === q.patch[0] && r.patch[1] === q.patch[1]);
      if (!o || (o.old ?? 0) > 0.6) L.push({ at: [q.p[0], q.p[2]], v: o ? o.old : 1, gone: !o });
    }
    return L.sort((a, b) => b.v - a.v);
  }
  drips(h) {
    const L = this.sky === '비' ? this.gaps(h) : [];
    return L.length ? Math.round(L[0].v * 100) : 0;
  }
  dripAt(h) {
    return this.gaps(h)[0]?.at ?? local(HOMES[h], 0.35, 0.25);
  }
  pan(h) {
    return this.catcher(h, ...this.dripAt(h));
  }
  catcher(h, a, b) {
    for (const x in this.store[h])
      if (holdsOf(x))
        for (const l of this.store[h][x])
          for (const p of l.P ?? []) if (p && sq(p[0] - a) + sq(p[2] - b) < 0.09 && (l.fill ?? 0) < holdsOf(x) * (bodyOf(x).per ?? 1)) return l;
    return null;
  }
  drop3() {
    if (this.sky !== '비') return;
    const mm = (this.pour ?? 6) / 60;
    for (const h in HOMES)
      for (const o of this.gaps(h)) {
        if (o.gone) continue;
        /* 걷힌 데로는 비가 그대로 든다 */ const n = mm * 3.5 * 0.3 * o.v,
          [a, b] = o.at,
          l = this.catcher(h, a, b);
        if (l) {
          l.fill = (l.fill ?? 0) + n;
          continue;
        }
        this.sea?.add(cellAt(a, b), n);
        for (const q of this.p) if (q && !q.away && sq(q.x - a) + sq(q.z - b) < 0.4) q.wet = Math.min(100, q.wet + 6 * n);
      }
    // 하늘이 트인 데에 놓인 그릇에는 빗물이 고인다
    if (this.t % 10 === 0)
      for (const ref in this.store)
        for (const x in this.store[ref]) {
          const H = holdsOf(x);
          if (!H) continue;
          const b = bodyOf(x),
            A = 3.14 * b.size[0] * b.size[0];
          for (const l of this.store[ref][x]) {
            const p = l.P?.find((q) => q);
            if (p && this.over(p[0], p[2]) < 1) l.fill = Math.min(H * l.n, (l.fill ?? 0) + mm * 10 * A * Math.min(l.n, b.per ?? 1));
          }
        }
  }
  // 둘러본다: 눈에 드는 자리가 기억에 들고, 그 자리에서 남이 하는 것을 보고 거기가 무엇을 하는 데인지 안다
  regard(me, L) {
    const t = this.t;
    for (const s in SPOTS) {
      const S = SPOTS[s],
        d = sq(S.x - me.x) + sq(S.z - me.z);
      if (!me.mem.place[s] && d < sq(13 + S.r) && !this.split(me.x, me.z, S.x, S.z)) M.meet(me, s, S);
    }
    const P = me.mem.place[me.at];
    this.razes(me);
    if (P) {
      P.been = 1;
      if (SPOTS[me.at].has)
        for (const x in SPOTS[me.at].has)
          if (!(P.wild?.[x] > 0)) {
            const n = this.has(me.at, x);
            if (n >= 1) P.wild = { ...P.wild, [x]: Math.round(n) };
          }
    }
    if (P || HOMES[me.at]) {
      const S = this.store[me.at] ?? {};
      for (const x in S)
        if (!me.mem.tried[x] && X[x].see?.length && !(me.mem.odd ??= {})[x]) {
          me.mem.odd[x] = t;
          me.mem.tv = (me.mem.tv ?? 0) + 1;
        }
    }
    for (const s in me.mem.place)
      if (me.mem.place[s].folk > 0 || s === me.at) {
        const Q = me.mem.place[s];
        if (s === me.at || L.some((v) => this.p[v.id].at === s))
          Q.folk += (L.filter((v) => this.p[v.id].at === s && !v.sleep).length - Q.folk) * 0.012;
      }
    for (const v of L) {
      const q = this.p[v.id],
        Q = me.mem.place[q.at];
      if (q.food && !me.mem.tried[q.food.x]) {
        M.heed(me, q.food.x, v.id, !!X[q.food.x].d && !X[q.food.x].h);
        if (me.mem.tried[q.food.x]) this.knew(me, '봄', q.food.x, { of: v.id });
      }
      if (q.food) (me.mem.sawEat ??= {})[v.id] = { x: q.food.x, t };
      if (Q && q.asks) Q.use.청함 ??= 1;
      const o = me.mem.sawEat?.[v.id];
      if (o && (v.sick || v.down) && t - o.t < 240 && !me.mem.tried[o.x]?.ill && (me.mem.tried[o.x]?.n ?? 0) < 3) {
        me.mem.tried[o.x] ??= { h: 0, d: 0, raw: 0, ill: 0, n: 0 };
        me.mem.tried[o.x].ill = 40;
        (me.mem.sour ??= {})[o.x] = t;
        me.mem.tv = (me.mem.tv ?? 0) + 1;
        if (me.mem.odd) delete me.mem.odd[o.x];
        this.knew(me, '앓는 것을 봄', o.x, { of: v.id });
        this.spit(me, o.x);
      }
    }
    if (P && t % 6 === 0) {
      const w = (P.who ??= {});
      for (const v of L) if (this.p[v.id].at === me.at && !v.child) w[v.id] = (w[v.id] ?? 0) + 1;
      const mine = P.see.seat ? me.id : 0;
      if (mine && this.sits(me)) w[mine] = (w[mine] ?? 0) + 1;
    }
  }
  // 거기서 하던 일을 하던 물건이 이제 없다는 것은 가 보거나 눈앞에 있어야 안다
  razes(me) {
    const f0 = me.at === me.home && this.houseAt?.(me.home);
    if (f0 && !f0.done) this.bother?.(me, f0.k, 0.6 + 4 * (1 - f0.parts.length / planOf(me.home).length), 360);
    /* 제 집이 헐린 채로 있는 것이 볼 때마다 눈에 걸린다 */ if (!me.mem.razed && !this.fallenOf().size) return;
    for (const s of [me.at, me.home, ...Object.keys(me.mem.place)]) {
      const p = POS[s];
      if (!p || (s !== me.at && (sq(p[0] - me.x) + sq(p[1] - me.z) > 80 || this.split(me.x, me.z, ...p)))) continue;
      if (!there(s)) {
        if (!me.mem.razed?.[s]) {
          (me.mem.razed ??= {})[s] = this.t;
          /* 늘 쓰던 만큼, 그리고 그것이 다 해졌을 때 걱정할 만큼 아쉽다 */ let gave = 0;
          for (const q in me.mem.st[s] ?? {}) if (STATE[s]?.[q]) gave = Math.max(gave, M.worry(me, q, STATE[s][q].max, { sky: this.sky }));
          const u =
            s === me.home
              ? 3
              : gave / 3 + Math.min(3, Object.values(me.mem.place[s]?.did ?? {}).reduce((a, b) => a + b, 0) * 0.4 + (me.done ? 0.6 : 0));
          for (const i of goneAt(s)) this.bother?.(me, 'o:' + i, u, 0);
        }
      } else if (me.mem.razed?.[s]) delete me.mem.razed[s];
    }
    for (const i of this.fallenOf())
      if (OUTER[i].made && !OUTER[i].made.alive && siteAt('o:' + i) === me.at) {
        const P = me.mem.place[me.at],
          u = me.at === me.home ? 1 : Math.min(1.2, 0.3 + 0.15 * Object.values(P?.did ?? {}).reduce((a, b) => a + b, 0) + 0.4 * me.t.인정);
        /* 있던 것이 없는 자리가 눈에 걸린다. 제 것이거나 자주 쓰던 것일수록 */ this.bother?.(me, 'o:' + i, u, 480);
      }
    if (me.at === me.home) for (const k in me.mem.razed ?? {}) if (k[0] === '*' && this.holds2(me.home, k.slice(1))) delete me.mem.razed[k];
  }
  // 들은 것과 본 것이 어긋나면 그 사람의 말을 덜 믿는다
  belie(me, ref) {
    const B = me.mem.claim?.[ref];
    if (!B) return;
    for (const x in B) {
      const o = B[x];
      if (this.t - o.t < 720 && this.has(ref, x) < 1 && !SPOTS[ref]?.has?.[x]) {
        me.mem.liar[o.w] = (me.mem.liar[o.w] ?? 0) + 0.3;
      }
    }
    delete me.mem.claim[ref];
  }
  // 같은 방에 깨어 있는 식구는 함께 본다. 나가 있는 식구는 돌아와 보거나 들어야 안다
  share(h) {
    for (const me of this.mates(h)) {
      if (me.sleep || this.nook(me) !== h) continue;
      for (const x of new Set([...Object.keys(this.store[h] ?? {}), ...Object.keys(me.mem.stock[h] ?? {})]))
        if (this.t - (me.mem.stock[h]?.[x]?.t ?? -1e9) < 3 || me.at !== h) M.note(me, h, x, this.spare(h, x), this.t);
    }
  }
  accuse(me, x, n) {
    const s = M.suspect(me, x, this.t),
      e = {
        a: '옮김',
        x,
        n,
        from: me.home,
        own: me.home,
        sly: true,
        miss: true,
        rid: 'm' + me.home + x + '_' + Math.floor(this.t / 1440),
        t: this.t,
        w: s?.w,
        sure: s?.sure,
        d: [[me.home, '재산', -Math.max(3, worth(x, n))]],
      };
    M.remember(me, e, this.t);
    if (s && (s.sure || me.t.성미 + this.pick(10, 3, me.id) * 0.06 > 0.5)) {
      me.mem.say.push({ to: s.w, tone: '나무람', c: M.shape(e), t: this.t });
      M.swayBy(me, { ...e, took: 1 }, this.t, s.sure ? 1 : 0.6);
    }
  }
  missing(me, x, n) {
    if (!(X[x].val > 0) || X[x].trash) return;
    const t = this.t,
      A = (me.mem.asked2 ??= {});
    if (A[x] > t - 1440) return;
    A[x] = t;
    const F = this.p.filter((q) => q && q !== me && !q.dead && !me.mem.gone?.[q.id] && liveAt(me, q.id) === me.home && q.age > 6);
    if (!F.length) return this.accuse(me, x, n);
    me.mem.lack2 = { x, n, t, left: F.map((q) => q.id) };
    me.mem.say.push({ to: F.sort((a, b) => M.rel(me, b.id).like - M.rel(me, a.id).like)[0].id, tone: '물음', c: { x, n, miss2: 1 }, t });
  }
  view(me, near) {
    const t = this.t,
      h = this.h,
      sp = me.t && (me.age > 65 ? 1.5 : me.age < 10 ? 1.9 : 2.2);
    return {
      t,
      h,
      near: near ?? this.sight(me),
      dark: darkAt(h),
      late: darkAt(h) > 0.7 && me.g.피로 > (h < 5 ? 14 : 34) - (this.t - (me.wokeAt ?? -1e9) > 900 ? 10 : 0),
      hush: h >= 21 || h < 4.8,
      sky: this.sky,
      wet: this.sky === '비' && this.over(me.x, me.z) < 1,
      rain: this.sky === '비' /* 지붕 밑에서도 빗소리는 들린다 */,
      still: this.sky !== '바람',
      fresh: t - this.turned < 120,
      busy: !!me.doing,
      left: me.doing?.left ?? 0,
      woke: me.wokeAt > t - 12,
      pick: (n) => this.pick(n, 7, me.id),
      dist: (ref) => {
        if (STREAM && barred(me, ref)) return 999;
        const wide =
            STREAM && !me.mem.way && !me.mem.deep && ref[0] !== 'p' && POS[ref] && sideOf(...POS[ref]) !== sideOf(me.x, me.z)
              ? 110 + 200 * me.t.겁
              : 0 /* 건너 본 적 없는 깊은 물은 멀게 느껴진다 */,
          p = ref[0] === 'p' ? this.guess(me, num(ref)) : (POS[ref] ?? [me.x, me.z]);
        return (Math.sqrt(sq(p[0] - me.x) + sq(p[1] - me.z)) * 1.2) / sp + 1 + wide;
      },
      span: (a, b) => {
        if (STREAM && (barred(me, a) || barred(me, b))) return 999;
        const p = POS[a] ?? [me.x, me.z],
          q = POS[b] ?? [0, 0];
        return (Math.sqrt(sq(p[0] - q[0]) + sq(p[1] - q[1])) * 1.2) / sp + 1;
      },
      lamp: this.lampFor(me),
      spare: HOMES[me.home]?.beds ? this.beds(me.home) : 0,
      nameless: (x) => X[x]?.see && !nameX(me, x) && !X[x].odd,
      door:
        !me.away && (this.door.k > 0.02 || this.door.open) && sq(me.x - DOOR[0]) + sq(me.z - DOOR[1]) < 120
          ? { open: this.door.open, k: this.door.k }
          : null,
    };
  }
  guess(me, q) {
    const s = me.mem.seen[q];
    return POS[s?.at && this.t - s.t < 200 ? s.at : liveAt(me, q)] ?? POS[liveAt(me, q)] ?? POS[s?.at] ?? [me.x, me.z];
  }
  lampFor(me) {
    if (darkAt(this.h) < 0.2 || this.h < 12) return null;
    let b = null,
      bd = me.habit[ways().find((w) => KIND[w.r.on] === 'lamp')?.key] ? 2500 : 240;
    LAMPS.forEach(([x, z], i) => {
      if (this.lamps[i] || OUTER[NH + i].gone) return;
      const d = sq(x - me.x) + sq(z - me.z);
      if (d < bd) {
        bd = d;
        b = { ref: 'l' + i };
      }
    });
    return b;
  }
  // ---- 한 걸음 = 세계의 1분
  step() {
    this.trail = {};
    this.shown = [];
    const t = ++this.t,
      h = this.h;
    if (STREAM) this.courses();
    if (JOIN) {
      this.staked();
      if (t % 10 === 5) this.weathers();
    }
    if (WATER) this.waters();
    if (STREAM) this.banked();
    this.holes();
    this.fallen?.();
    this.strains?.();
    if (t % 10 === 3) this.dampen();
    this.sweeps();
    this.roots();
    this.washedOff();
    this.aloft();
    this.drop3();
    if (this.blaze?.length) {
      this.ignites(1);
      this.burning();
    } else if (t % 5 === 0) this.ignites(5);
    this.lit = this.fires();
    if (t % 5 === 0 && this.lit.length) this.parches(5);
    if (t % 30 === 0) this.weather();
    if (t % 60 === 45 && this.sky === '바람') this.gale();
    if (t % DAY === 0) this.dawnless();
    for (const g of GIVES) {
      const n = this.sky === '비' ? g.rain : this.sky === '안개' ? (g.fog ?? 0) * this.yield1(g) : 0;
      if (n) this.grow(g, n);
    }
    if (h === 6) this.lamps.fill(false);
    this.gate();
    for (const me of this.p) if (me && !me.dead) this.body(me);
    for (const me of this.p)
      if (me && !me.away && !me.dead) {
        if (me.pin && this.pinned(me)) {
          this.speak(me);
          continue;
        }
        if (!me.sleep && !me.down && ((t + me.id) % 4 === 0 || (me.aim && this.door.open && me.asks))) this.sense(me);
        this.act(me);
        if (me.bear) this.bearing(me);
        if (me.away) continue;
        this.apart(me);
        this.speak(me);
      }
    this.matter();
    this.rest();
    this.tidy();
    this.talks();
    prowl(this);
  }
  weather() {
    const old = this.sky,
      h = this.h;
    if (t0(this.t, 8 * DAY)) this.spell = [0.15, 0.5, 1, 1, 1.5, 0.3][this.pick(6, 11)];
    const r = this.pick(1000, 12) / 1000;
    if (old === '비') {
      if (r < (WEATHER.stop ?? 0.16)) this.sky = r < 0.05 ? '안개' : '맑음';
    } else if (old === '안개') {
      if (h > 7.5 && r < 0.45) this.sky = '맑음';
    } else if (r < 0.0105 * this.spell * (WEATHER.start ?? 1) * (WEATHER.wet?.find(([a, b]) => this.t >= a * DAY && this.t < b * DAY)?.[2] ?? 1))
      this.sky = '비';
    else if (h >= 2.5 && h < 6 && r < 0.17 * Math.min(1.1, this.spell + 0.25)) this.sky = '안개';
    else if (old === '바람') {
      if (r < 0.1) this.sky = '맑음';
    } else if (r > (WEATHER.wind ?? 0.955)) this.sky = '바람';
    if (this.sky !== old) {
      this.turned = this.t;
      if (WATER && old === '비') this.cleared();
      if (this.sky === '바람') {
        const g = this.pick(1000, 18);
        this.blowy = g < 900 ? 1 : g < 975 ? 1.3 : g < 997 ? 1.7 : 2.4;
        /* 큰바람은 한 해에 몇 번, 지붕을 걷는 바람은 드물다. 잠정 */ this.gale();
      } else for (const ref in CLOTH) if (this.st[ref]) this.st[ref].fly = 0;
      const e = this.emit({ w: 0, a: '날', s: this.sky, water: +this.water.toFixed(3) });
      for (const me of this.p)
        if (me && !me.sleep) {
          if (this.sky === '비') {
            me.mem.rain = this.t;
            me.mem.dry = 0;
            if ((me.mem.askedRain ?? -1e9) > this.t - 14400) me.mem.awe = Math.min(1.5, me.mem.awe + 0.7);
            if (this.dry > 3) M.remember(me, e, this.t);
          }
          if (this.sky === '비' && !me.down && this.over(me.x, me.z) < 1) me.think = 1;
        }
      if (this.sky === '비') this.dry = 0;
    }
  }
  dawnless() {
    // 하루에 한 번: 자라고, 닳고, 상하고, 잊는다
    this.creeps();
    this.dry++;
    const wet = this.dry <= 1;
    for (const q of this.plots)
      if (!q.sown && !this.heaps.some((h) => h.i === q.i)) {
        if ((q.bare = (q.bare ?? 0) + 1) > 3) {
          q.sown = true;
          q.g = 1;
          q.bare = 0;
        }
      } else if (q.sown && q.g < 100) {
        q.dry = wet ? 0 : Math.min(100, q.dry + 9);
        q.g = Math.min(100, q.g + 6.6 * (1.08 - 0.4 * Math.min(1, q.thin / 100)) * (q.dry > 75 ? 0.25 : q.dry > 50 ? 0.7 : 1));
      }
    const S = this.store;
    for (const g of GIVES) {
      if (g.per) {
        const n = this.beasts.filter((b) => b.kind === g.per[0] && !b.dead).length,
          fed = g.eat ? M.n0(this.take(g.at, ...g.eat)) >= 1 : true;
        this.put(g.at, g.x, [{ n: Math.round(n * g.per[fed ? 2 : 1]), made: [] }]);
      } else if (g.max === 99) this.put(g.at, g.x, [{ n: wet ? g.wet : g.day, made: [] }]);
      else this.grow(g, (wet ? g.wet : g.day) * this.yield1(g), 1);
    }
    for (const k in STATE)
      for (const q in STATE[k]) {
        const D = STATE[k][q];
        let n = D.day;
        if (D.from)
          n +=
            Math.min(
              D.top,
              D.from.reduce((v, [s, x, w]) => v + this.has(s, x) * w, 0),
            ) * (this.sky === '비' || wet ? D.wet : D.dry);
        this.st[k][q] = Math.min(D.max, this.st[k][q] + n);
      }
    this.nature(wet);
    for (const q of this.p) if (q && !q.dead) M.hopes(q, this.t);
    for (const r in S)
      for (const x of Object.keys(S[r]))
        if (X[x].rot && r !== DUMP && !(X[x].open && (r[0] === 'h' || r[0] === 'r'))) {
          const into = X[x].to === undefined ? SPOIL : X[x].to,
            wild = SPOTS[r]?.has?.[x] && !SPOTS[r].alms,
            bad = [];
          for (const l of S[r][x]) {
            let k = 0;
            for (let i = 0; i < l.n; i++) if (this.pick(100, 13, i) < X[x].rot * 0.5) k++;
            l.n -= k;
            if (k && into && !wild)
              bad.push({
                n: k,
                made: [],
                at: l.at,
                day: this.t,
                id: l.id,
                h: l.h ? l.h.slice() : [[this.t, '처음', r, 0]],
                ...(l.n <= 0 && l.P ? { P: l.P.slice(0, k), fall: l.fall } : {}),
                was: x,
              });
            if (l.n <= 0 && l.k) this.ended(l, '상함', 0, into);
          }
          S[r][x] = S[r][x].filter((l) => l.n > 0);
          if (!S[r][x].length) delete S[r][x];
          for (const l of bad) {
            const q = l.was;
            delete l.was;
            l.h.push([this.t, '상함', r, 0, q]);
          }
          if (bad.length) this.put(r, into, bad);
        } // 상한 것은 그 자리에 남는다 for (const h of HK) this.share(h);
    for (const me of this.p)
      if (me) {
        this.know(me);
        me.mem.dry = this.dry;
        for (const k in me.mem.st)
          for (const q in me.mem.st[k]) if (STATE[k]?.[q]) me.mem.st[k][q] = Math.min(STATE[k][q].max, me.mem.st[k][q] + STATE[k][q].day);
        me.mem.guilt *= 0.93;
        me.mem.awe *= 0.7;
        me.grief = me.lost ? Math.min(100, me.grief + 7) : 0;
        for (const k in me.mem.irk ?? {}) if ((me.mem.irk[k].n *= 0.93) < 0.3) delete me.mem.irk[k];
        for (const k in me.wound ?? {}) if ((me.wound[k] *= 0.8) < 0.06) delete me.wound[k];
        for (const k in me.habit) me.habit[k] = me.habit[k].map((v) => v * 0.965);
        for (const q in me.mem.rel) {
          const r = me.mem.rel[q],
            b = M.kin(me.id, +q) ? 75 : 20;
          r.sore *= 0.8;
          r.like += (b - r.like) * 0.012;
        }
        for (const k in me.mem.liar) me.mem.liar[k] *= 0.96;
        me.mem.say = me.mem.say.filter((s) => this.t - s.t < 2 * DAY);
        me.mem.hot = me.mem.hot.filter((o) => this.t - o.t < 600);
        me.mem.did = me.mem.did.filter((d) => this.t - d.t < 12 * DAY);
        me.mem.owe = me.mem.owe.filter((o) => this.t - o.t < 25 * DAY);
      }
    if (this.pick(100, 14) < 9) {
      const q = this.p[1 + this.pick(this.p.length - 1, 15)];
      q.sick = Math.max(q.sick, 30 + this.pick(25, 16) + (q.frail ? 20 : 0));
    }
    this.thefts = this.thefts.filter((d) => this.t - d.t < 12 * DAY);
    for (const k in this.facts) if (this.t - this.facts[k].t > 45 * DAY) delete this.facts[k];
  }
  // 저절로 나는 것이 자리의 상태에 따라 얼마나 덜 나나
  yield1(g) {
    let k = 1;
    for (const [s, q, low, top] of g.less ?? []) {
      const v = Math.min(1, this.st[s][q] / 100);
      k *= top ? top - ((top - low) * v) / 1.125 : 1 - v * (1 - low);
    }
    if (g.steps) k *= g.steps.slice(1).find(([n]) => this.st[g.at][g.steps[0]] < n)?.[1] ?? 1;
    if (g.thirst && this.dry > g.thirst[0]) k *= g.thirst[1];
    return k;
  }
  grow(g, n, whole) {
    const k = this.alive1(g.at, g.x),
      B = this.bag(g.at),
      lie = (B[g.x] ?? []).filter((l) => l.at || l.fall || l.P),
      v = Math.min(Math.max(g.max * k, this.standing(g.at, g.x)), this.standing(g.at, g.x) + n * k);
    if (v <= 0 && !lie.length) {
      delete B[g.x];
      return;
    }
    B[g.x] = [...(v > 0 ? [{ n: whole && !g.first ? Math.round(v) : v, made: [] }] : []), ...lie];
  }
  // 하루에 한 번: 버린 것이 삭고, 켜 둔 것이 타고, 지붕이 삭는다. 물가에는 떠내려온 것이 걸린다
  nature(wet) {
    if (ROTS) {
      const at = ROTS.at;
      for (const x of ROTS.of) {
        const n = Math.ceil(this.has(at, x) * ROTS.part);
        if (!n) continue;
        this.take(at, x, n);
        this.mulch += n * X[x].w * ROTS.keep;
      }
      this.take(at, ROTS.to, Math.floor(this.has(at, ROTS.to) * ROTS.wash));
      const m = Math.floor(this.mulch);
      if (m) {
        this.mulch -= m;
        this.put(at, ROTS.to, [{ n: m, made: [] }], { how: '삭음' });
      }
    } // 비에 씻겨 땅으로 스민다
    for (const [r, x, n] of BURNS) this.take(r, x, n);
    for (const r of THATCH) this.ages('h' + r.slice(1), wet ? 0.07 : 0.016);
    this.moulder?.(wet);
    for (const [d, r, x, n] of NEWS.drift ?? []) if (this.day === d) this.put(r, x, [{ n, made: [] }], { how: '떠내려옴' });
  }
  // 다른 땅에서 온 사람: 그 땅에서 겪은 것만 안다. 여기 자리는 하나도 모른다
  settle(me, F) {
    for (const x in F.tried) if (X[x]) me.mem.tried[x] = { ...F.tried[x] };
    me.mem.like = F.like;
    me.mem.place = {};
    me.mem.stock = {};
    Object.assign(me.g, F.g);
    for (const x in F.hand) this.put(P_(me.id), x, [{ n: F.hand[x], made: [] }], { how: '가져옴', w: me.id });
    const D = Object.keys(SPOTS).find((s) => SPOTS[s].door),
      [dx, dz] = SPOTS[D].door;
    me.at = D;
    me.x = dx;
    me.z = dz + 3.1;
    me.pose = '서기';
    me.sleep = 0;
    me.home = D;
    /* 잘 집이 없다. 짐을 내려놓은 데가 돌아갈 자리다 */ me.mem.who = {};
    M.meet(me, D, SPOTS[D]).nm = SPOTS[D].name;
  }
  // 같이 살아온 적 없는 사람의 얼굴을 익힌다. 어느 집에 사는지는 거기서 자거나 자꾸 드나드는 것을 보고 안다
  faces(me, q) {
    const w = about(me, q.id);
    if (!w.f) {
      w.f = this.t;
      me.mem.wv = (me.mem.wv ?? 0) + 1;
    }
    if (q.sleep && !q.nest && this.over(q.x, q.z) < 1) w.out = this.t;
    if (w.h && w.h === q.home) return;
    const at = this.nook(q);
    if (!HOMES[at]) return;
    if (this.t % 20 === 0) {
      const I = (w.inn ??= {});
      I[at] = (I[at] ?? 0) + 1;
    }
    if ((q.inbed && at === q.home) || (w.inn?.[at] ?? 0) >= 4) {
      w.h = at;
      me.mem.wv = (me.mem.wv ?? 0) + 1;
      this.knew(me, '사는 집', at, { of: q.id });
    }
  }
  // 먹으려던 것이 앓게 하는 것인 줄 알았다. 손을 멈춘다
  spit(me, x) {
    if (!me.eating && me.plan.some((s) => s.a === '옮김' && s.x === x && s.to === 'm' + me.id)) this.stop(me);
  }
  // 재워 주기로 했다. 그 집 사람들도 안다
  lodge(me, h) {
    if (HOMES[me.home] || this.beds(h) < 1) return;
    const M0 = this.mates(h),
      D = me.home;
    me.home = h;
    for (const q of M0) {
      const a = about(q, me.id),
        b = about(me, q.id);
      a.h = b.h = h;
      a.f ??= this.t;
      b.f ??= this.t;
      a.told ??= 0;
      q.mem.wv = (q.mem.wv ?? 0) + 1;
    }
    me.mem.wv = (me.mem.wv ?? 0) + 1;
    void D;
    this.emit({ w: me.id, a: '묵음', to: h, by: M0[0]?.id });
  }
  beds(h) {
    return (HOMES[h]?.beds ?? 0) - (HOMES[h]?.beds ? this.mates(h).length : 0);
  }
  body(me) {
    if (me.brew) {
      for (const q of me.brew)
        if (this.t >= q.t) {
          q.done = 1;
          me.sick = Math.max(me.sick, Math.min(96, q.n));
          this.stop(me);
          const x = M.blame(me, me.mem.bit ?? [], q.n, this.t);
          if (x) (me.mem.sour ??= {})[x] = this.t;
          this.hap(me, '앓음', { how: '먹음', x });
          if (x) this.knew(me, '앓음', x);
        }
      me.brew = me.brew.filter((q) => !q.done);
      if (!me.brew.length) me.brew = undefined;
    }
    const g = me.g,
      sl = me.sleep,
      k = burns(me),
      sit = this.sits(me);
    g.허기 = clamp(g.허기 + (sl ? 0.044 : 0.068 + (me.doing ? 0.014 : 0)) * k, 0, 100);
    g.목마름 = clamp(g.목마름 + (sl ? 0.036 : 0.088) * (0.45 + 0.55 * k), 0, 100);
    g.피로 = clamp(
      g.피로 + (sl ? (me.inbed ? -0.172 : -0.12) : me.down ? -0.1 : sit ? -0.07 : 0.071 + (me.age > 60 ? 0.01 : 0)),
      sl ? 0 : Math.min(g.피로, (this.t - (me.wokeAt ??= this.t)) * 0.045),
      100,
    ); /* 앉으면 다리는 쉬어도, 깨어 있던 만큼 쌓인 졸음은 자야 준다 */
    me.gut = Math.min(100, me.gut + (sl ? 0.03 : 0.085));
    if (!sl) {
      me.grime = Math.min(100, me.grime + (me.doing ? 0.09 : 0.03));
      if (t0(this.t, DAY / 2)) me.worn += 0.5;
    }
    if (!sl) {
      g.외로움 = clamp(g.외로움 + (me.t.말수 * 0.04 + 0.03), 0, 100);
      g.신심 = clamp(g.신심 + 0.012 + me.t.믿음 * 0.034, 0, 100);
      g.심심 = clamp(g.심심 + (me.age < 14 ? 0.11 : 0.045) - (me.doing ? 0.03 : 0), 0, 100);
      if (me.key === '놀이' && me.path) {
        g.심심 = Math.max(0, g.심심 - 2.2);
        g.외로움 = Math.max(0, g.외로움 - 1.4);
        g.피로 = Math.min(100, g.피로 + 0.16);
      }
    }
    if (this.sky === '비') me.wet = Math.min(100, me.wet + 1 - this.over(me.x, me.z));
    this.chill(me);
    if (g.허기 > 93 && !me.down) me.sick = Math.max(me.sick, Math.min(62, me.sick + 0.03));
    if (g.목마름 > 93 && !me.down) me.sick = Math.max(me.sick, Math.min(92, me.sick + 0.05));
    if (g.피로 > 98) me.sick += 0.08;
    if (me.sick > 0)
      me.sick = clamp(
        me.sick -
          (sl || me.down ? 0.04 : 0.014) *
            (me.frail ? 0.7 : 1) *
            Math.max(0.25, 1.15 - 0.6 * (M.press(g.목마름) / 100) - 0.45 * (M.press(g.허기) / 100) - 0.3 * (M.press(g.추움) / 100)) *
            (me.inbed ? 1.1 : 1),
        0,
        100,
      ); /* 먹고 마시고 따뜻하게 누워 있으면 낫는다 */
    if (me.wound) {
      this.worsen(me);
      if (me.dead) return;
    }
    if (me.sick > 66 && !me.down) {
      this.stop(me);
      me.down = true;
      me.pose = '눕기';
      me.sleep = 0;
      this.hap(me, '쓰러짐', { down: 1 });
      me.hurt = this.t;
    } else if (me.down && me.sick < 34) {
      me.down = false;
      me.crawl = 0;
      me.plan = [];
      me.path = null;
      me.pose = null;
      me.inbed = false;
      g.피로 = Math.min(g.피로, 40);
      this.emit({ w: me.id, a: '몸', s: '나음', d: [['p' + me.id, '몸', 45]] });
      (this.bodies ??= {})[me.id] = { sick: me.sick, wet: me.wet };
    }
    if (this.t % 7 === 0) this.cries(me);
    if (me.down && !me.carried && !me.pin && me.sick < 97 && (this.t + me.id) % 20 === 0 && !me.plan.length && (g.목마름 > 84 || g.허기 > 90)) {
      /* 집이든 한데든, 아는 데 가운데 기어서 닿을 만한 데로 간다 */ const L = g.목마름 > 84 ? M.drinks(me) : M.foods(me);
      let b = null,
        bd = 9;
      for (const ref in me.mem.stock) {
        if (
          ref[0] === 'p' ||
          ref[0] === 'm' ||
          (HOMES[ref] ? ref !== me.home || me.at !== ref : !POS[ref] || this.split(me.x, me.z, POS[ref][0], POS[ref][1]))
        )
          continue;
        const d = HOMES[ref] ? 0 : sqrt3(sq(POS[ref][0] - me.x) + sq(POS[ref][1] - me.z)),
          x = d < bd && L.find((k) => M.held2(me, ref, k) >= 1 && this.spare(ref, k) >= 1);
        if (x) {
          bd = d;
          b = [ref, x];
        }
      }
      if (b) {
        const [ref, x] = b,
          n = Math.max(1, Math.min(8, Math.floor(this.spare(ref, x)), Math.ceil(36 / Math.max(1, (g.목마름 > 84 ? X[x].d : X[x].h) ?? 1))));
        me.crawl = 1;
        me.why = g.목마름 > 84 ? '목마름' : '허기';
        me.plan = [
          ...(me.at === ref ? [] : [{ a: '이동', to: ref }]),
          { a: '옮김', x, n, from: ref, to: P_(me.id) },
          { a: '옮김', x, n, from: P_(me.id), to: 'm' + me.id },
          { a: '쉼', pose: '눕기', at: ref },
        ];
      }
    } // 기어서라도 마신다
    if (sl) {
      const n = this.t - me.slept,
        h = this.h,
        up = me.age < 14 ? 6.9 : 6.1;
      if (
        n > 60 &&
        ((g.피로 < 3 && ((h > 4.4 && h < 20) || n > 520)) ||
          (g.피로 < 26 && h >= up && h < 12) ||
          (g.피로 < 34 && this.early(me)) ||
          (g.허기 > 58 && n > 90 && this.pick(26, 23, me.id) < 1) ||
          (g.목마름 > 66 && this.pick(20, 24, me.id) < 1))
      )
        this.wake(me);
    }
  }
  // 식고 데워진다. 젖은 몸은 빨리 식고, 불과 지붕과 마른 옷이 데운다. 오래 떨면 앓는다
  chill(me) {
    this.drench(me);
    const g = me.g,
      q = this.bask(me),
      lid = this.over(me.x, me.z),
      air = Math.max(this.drafty(me.x, me.z), 0.35 * (1 - lid)) /* 벽이 막은 만큼 바람이 덜 들고, 위가 트이면 그래도 식는다 */,
      dark = darkAt(this.h),
      sun = this.sky === '맑음' ? (1 - dark) * (1 - lid) : 0;
    me.warmed = q;
    me.singe = q > 2600 ? me.singe : Math.max(0, (me.singe ?? 0) - 1);
    me.wet = Math.max(0, me.wet - (lid === 1 ? 0.22 - 0.1 * air : this.sky === '비' ? 0 : 0.12 + 0.3 * sun) - q * 0.0026);
    const cold =
      (0.03 + 0.05 * dark + (this.sky === '바람' ? 0.05 : 0)) * (air < 0.3 ? 0 : air) +
      (me.wet / 100) * (0.18 + 0.1 * air) -
      ((me.sleep || me.down) && me.inbed ? 0.12 : 0) -
      (me.path || me.doing ? 0.14 : 0); /* 움직이면 몸이 데워진다 */
    if (air > 0.3 && cold > 0.03 && HOMES[me.at] && this.t % 60 === 0 && !me.path) this.grates(me, 0.4);
    const was = g.추움;
    g.추움 = clamp(g.추움 + cold - 0.1 - 0.05 * sun - q * 0.006, 0, 100);
    if (q > 25 && was > 12 && me.at && this.t % 10 === 0) M.eased(me, '추움', '@' + me.at, Math.min(40, (was - g.추움) * 60));
    if (g.추움 > 45 && this.pick(1000, 21, me.id) < 1 + (g.추움 - 45) * 0.06 + g.피로 * 0.02)
      me.sick = Math.max(me.sick, 18 + (g.추움 - 45) * 0.8 + this.pick(16, 22, me.id)); /* 떤 만큼 앓는다 */
  }
  // 늘 머무는 한데에서 비를 맞으면 그 자리가 마음에 걸린다
  // 젖거나 떤 까닭을 거기서 찾는다. 성한 집에서 그런 것이면 고칠 것이 없다
  grates(me, v) {
    const k = this.blames?.(me.at) ?? me.at;
    if (!HOMES[k]) this.bother?.(me, k, v);
  }
  drench(me) {
    if (!JOIN || this.sky !== '비' || !me.at || me.path || this.over(me.x, me.z) === 1 || this.t % 10) return;
    if (me.sleep) this.wake(me);
    else if (me.pose || HOMES[me.at]) this.grates(me, HOMES[me.at] ? 0.8 : 0.35);
  }
  early(me) {
    const h = Math.floor(this.h);
    if (h < 3 || h > 5) return false;
    for (const k in me.habit) if (me.habit[k][h] > 5 && this.pick(24, 25, me.id) < 1) return true;
    return false;
  }
  wake(me) {
    if (me.dead) return;
    me.nest = null;
    const n = this.t - me.slept,
      bed = me.inbed;
    me.sleep = 0;
    me.pose = null;
    me.inbed = false;
    if (bed) this.shift(me, this.around(me, me.x, me.z));
    /* 일어나면 침대에서 내려온다 */ me.wokeAt = this.t;
    this.emit({ w: me.id, a: '깸', slept: n });
    me.plan = [];
  }
  // ---- 보고 곧바로 반응하기
  sense(me) {
    const near = this.look(me),
      c = this.view(me, near);
    for (const o of me.mem.hot)
      if (!o.cut && me.whom !== 'hot' && this.t > o.due - c.dist(o.ref) - 4) {
        o.cut = 1;
        if (!me.eating) return this.stop(me);
      }
    if (me.key === '놀이') return;
    {
      const V = vow(me, c);
      for (const k of V.say ?? []) this.say(me, k, k.wait ?? 0);
      if (V.set) return this.set(me, V.set);
      if (V.rise) return this.stop(me);
    }
    if (me.asks) return void this.urge(me);
    for (const q of near) {
      if (q.d > 6) break;
      const r = M.onSee(me, q, c);
      if (!r) continue;
      if (r.now) {
        if (q.d > 1.15) this.set(me, { why: '피함', s: [{ a: '이동', to: P_(q.id) }, ...r.now.map((s) => ({ a: '닿음', ...s }))] });
        else for (const s of r.now) this.touch(me, num(s.to), s.how);
      } else if (r.plan && !me.doing) this.set(me, { why: '피함', s: r.plan });
      return;
    }
    if (!me.chat && !me.doing && !me.asks && near.length) {
      const x = M.lostFor(me, c),
        q = near.find((v) => v.d < 4 && !v.sleep && !v.down && !outsider(me, v.id));
      if (x && q && (named(me, q.id) || Math.max(me.g.허기, me.g.목마름) > 46 + 42 * me.t.겁)) {
        /* 낯선 사람에게는 웬만큼 급해야 묻는다 */ (me.mem.asked ??= {})[x] = this.t;
        this.say(me, { to: q.id, tone: '물음', c: { x, at: '?' } });
      }
    }
    {
      const v = near.find((v) => v.d < 5 && !v.sleep && !v.down && !named(me, v.id));
      if (v && me.age > 4 && !me.chat && !me.voice.length && !this.p[v.id].chat && this.t - (me.mem.hailed?.[v.id] ?? -1e9) > 200) {
        (me.mem.hailed ??= {})[v.id] = this.t;
        if (this.pick(100, 83, me.id) < 22 + 50 * me.t.말수 - 34 * me.t.겁) this.chat(me, this.p[v.id]);
      }
    } // 못 보던 얼굴이 곁을 지나면 말을 걸고 싶어진다
    this.urge(me);
  }
  // 급한 필요가 하던 일을 끊는다
  urge(me) {
    if (
      !me.sleep &&
      me.why !== '허기' &&
      me.why !== '목마름' &&
      !me.eating &&
      ((me.g.허기 > 80 && M.knows(me, '허기')) || (me.g.목마름 > 78 && M.knows(me, '목마름')) || me.g.피로 > 93) &&
      !(me.cut > this.t - 45) &&
      !(me.doing && (me.doing.left < 25 || me.doing.left < me.doing.all * 0.6))
    ) {
      me.cut = this.t;
      this.stop(me);
    }
  }
  set(me, k) {
    this.stop(me);
    me.plan = k.s.map((s) => ({ ...s }));
    me.why = k.why;
    me.val = k.v ?? 40;
    me.x3 = k.x;
    me.whom = k.whom;
    me.key = k.key;
    me.hunt = k.hunt;
    me.since = this.t;
    me.vow = k.vow ?? null;
    if (k.joy) me.mem.joy = this.t;
    if (k.gaze) me.mem.looked = this.t;
    if (k.looks) (me.mem.seen[k.looks] ??= { t: 330 }).looked = this.t;
  }
  // 손을 놓는다. 놓아둔 것은 그 자리에 남는다. 거들던 사람도 손을 놓는다
  quit(me) {
    const d = me.doing;
    if (!d) return;
    me.doing = null;
    if (!d.with)
      for (const q of this.p)
        if (q?.doing?.with === me.id) {
          q.doing = null;
          q.plan = [];
        }
  }
  stop(me) {
    if (me.tote) this.untote(me);
    this.quit(me);
    me.plan = [];
    me.path = null;
    me.eating = 0;
    me.food = null;
    me.wait = null;
    me.key = null;
    if (!me.sleep && !me.down) me.pose = null;
  }
  // ---- 계획의 한 걸음
  act(me) {
    if (me.swim) return this.swims(me);
    if (me.towed) {
      if (this.p[me.towed]?.tote?.q === me.id) return;
      me.towed = 0;
    }
    if (me.sleep || (me.down && (!me.crawl || me.carried))) return;
    if (me.hold > this.t && !me.eating && !me.down && !((me.g.목마름 > 66 || me.g.허기 > 70) && !me.hunt && me.plan.length)) return;
    if (me.down && !me.plan.length) me.crawl = 0;
    if (me.path && me.plan[0]?.run && !me.plan[0].flee) me.path = null;
    if (me.path) {
      if (me.think && this.weigh(me)) return;
      return this.walk(me);
    }
    if (me.eating) {
      if (--me.eating <= 0) {
        me.eating = 0;
        me.food = null;
        me.plan.shift();
      }
      return;
    }
    const s = me.plan[0];
    if (me.doing && !me.plan.includes(me.doing.s)) this.quit(me); // 손을 떼고 물건을 나르는 동안은 일하는 것이 아니다
    if (!s) {
      if (me.down) return;
      if (me.chat && !(me.g.허기 > 78 || me.g.목마름 > 76) && !(this.view(me).late && me.g.피로 > 40)) return;
      if (me.voice.length) return;
      if ((this.t + me.id) % 2) return;
      if (JOIN) this.ponder(me);
      const c = this.view(me, this.look(me)),
        L = M.heart(me, c);
      me.last = L.slice(0, 5).map((k) => ({ why: k.why, v: +k.v.toFixed(1), s: k.s, whom: k.whom, key: k.key }));
      if (JOIN && me.mem.balk) {
        this.bother(me, me.mem.balk, 1);
        delete me.mem.balk;
      }
      if (L[0]) this.set(me, L[0]);
      return;
    }
    // 몸이 하는 것은 정해진 몇 가지뿐이다. 나머지는 이것들의 이어 붙임이고, 이름은 labels.js 가 나중에 붙인다
    if (me.think && this.weigh(me)) return;
    const r = this['do_' + { 이동: 'go', 옮김: 'move', 힘: 'force', 잇기: 'join', 손쓰기: 'order', 쉼: 'rest', 닿음: 'touch', 말: 'say' }[s.a]](
      me,
      s,
    );
    if (me.doing?.s === s && !me.doing.put && !me.doing.raise && M.kg(me.hand) - (me.doing.tool ? X[me.doing.tool].w : 0) > 0.3)
      me.doing.put = this.beside2(me, me.doing.spot ?? [me.x, 0, me.z]);
    /* 무슨 일이든 손을 쓰려면 들고 온 것을 내려놓는다 */ if (r === true) {
      M.worked(me, s);
      me.plan.shift();
      if (me.vow && !me.plan.some((o) => o.a !== '쉼')) {
        const v = me.vow;
        me.mem.vow = (me.mem.vow ?? []).filter((o) => !(o.to === v.to && o.t === v.t));
        me.vow = null;
      }
      if (s.run && me.plan[0]?.a === '닿음') return this.act(me);
    } else if (r === false && s.opt) me.plan.shift();
    else if (r === false) {
      M.vain(me, s, this.t);
      if (s.a === '이동' && s.to?.[0] === 'p') (me.mem.nogo ??= {})[num(s.to)] = this.t;
      else if (s.a === '옮김' && s.x[0] === 'p') (me.mem.nogo ??= {})[num(s.x)] = this.t;
      if (s.debt) s.debt.tried = this.t;
      if (s.side !== undefined) {
        me.plan = me.plan.filter((k) => k.side !== s.side);
        const q = this.p[s.asker];
        if (q?.wait) q.wait.done = false;
      } else {
        me.plan = [];
        if (!me.down) me.pose = null;
      }
    }
  }
  // 새로 보고 들은 것이 있으면, 하던 일의 값과 다시 견준다. 나은 것이 있을 때만 바꾼다
  weigh(me) {
    me.think = 0;
    if (me.eating || (me.bear === undefined && me.asks)) return false;
    const c = this.view(me, this.look(me)),
      L = M.heart(me, c),
      k = L[0];
    if (!k || k.v < (me.val ?? 0) * 1.1 + 4 || (k.why === me.why && k.whom === me.whom && k.x === me.x3)) return false;
    this.set(me, k);
    return true;
  }
  // 사람을 찾아간다. 보이면 그 사람에게, 안 보이면 있다고 믿는 데로 간다. 가 보고 없으면 어디 있는지 모르게 된다
  seek(me, s, q) {
    const d = d2(q, me),
      near = !q.away && this.open(q, me);
    if (!q.away && STREAM && this.apart2(me, q)) return this.bankCall(me, s, q);
    if (s.run) return q.away ? false : this.after(me, q, s);
    if (near && d < 2.6) return true;
    if ((s.n = (s.n ?? 0) + 1) > 12) return false;
    const K = me.mem.seen[q.id],
      fresh = K && this.t - K.t < 30,
      see = near && (d < 81 || (fresh && this.t - K.t < 3));
    let to = null,
      goal = null;
    if (see) {
      const b = d < 400 ? this.beside(me, q) : null;
      to = b ?? [q.x, q.z];
    } else {
      const B = K && this.t - K.t < 1440 && K.at ? K.at : fresh && K.x !== undefined && !K.inn ? [K.x, K.z] : liveAt(me, q.id);
      const here = Array.isArray(B) ? sq(B[0] - me.x) + sq(B[1] - me.z) < 6 : me.at === B;
      if (!B || here) {
        this.lostTrack(me, q.id, here);
        return false;
      }
      if (Array.isArray(B)) to = B;
      else goal = B;
    }
    s.goal = goal;
    if (s.n === 1) this.moved(me, s);
    this.head(me, goal, goal ? null : to);
    return undefined;
  }
  // 있을 줄 알았던 데에 없다. 어디 있는지 남에게 묻게 된다
  lostTrack(me, Q, here) {
    const K = me.mem.seen[Q];
    (me.mem.nogo ??= {})[Q] = this.t;
    if (K && here) {
      K.at = null;
      K.x = undefined;
    }
    me.mem.sought = { w: Q, t: this.t, asked: me.mem.sought?.w === Q ? me.mem.sought.asked : [] };
    if (me.mem.led?.w === Q) delete me.mem.led;
  }
  do_go(me, s) {
    if (s.to && !POS[s.to] && isStood(s.to)) s.to = s.to[0] === 'u' ? s.to.slice(2) : siteAt(s.to);
    /* 물건을 보러 가는 것은 그 물건이 있던 데로 가는 것이다 */ if (s.top) return this.climb(me, s);
    if (s.trace) return this.trace2(me, s);
    if (s.ford) return me.at?.[0] === 'c' && me.mem.deep ? this.fords(me) : false;
    if (STREAM && !s.xz && !s.flee && !s.on && this.halted(me, s)) return this.brink(me, s, s.to);
    if (s.xz) {
      if (s.on) return true;
      s.on = 1;
      this.moved(me, s);
      this.head(me, null, this.stand(me, s.xz));
      return;
    }
    if (s.flee) return this.dodge(me, s);
    let ref = s.to;
    if (ref === 'x:문') return this.pass(me, s);
    if (ref[0] === 'p') {
      return this.seek(me, s, this.p[num(ref)]);
    }
    if (me.at === ref) return true;
    if (s.on) return true;
    if (!s.got && me.at === me.home) {
      const k = me.plan.find((k) => k.a === '옮김' && X[k.x]?.big && k.from === ref && k.n > 2);
      if (k && this.vessel(me, { x: k.x, n: 9, from: me.home, to: P_(me.id), pail: 1 }, s)) return;
    }
    s.on = 1;
    this.moved(me, s);
    this.head(me, ref);
  }
  // 달아나는 사람을 뒤쫓는다. 그때그때 있는 데로 방향을 고친다
  after(me, q, s) {
    if (this.over(q.x, q.z) || q.sleep || q.down || (s.n = (s.n ?? 0) + 1) > 20 || !M.playful(me, this.view(me, []))) return false;
    if (s.n === 1) this.moved(me, s);
    const d = Math.sqrt(d2(q, me));
    if (d > 0.62) {
      this.head(me, null, [q.x + ((me.x - q.x) / d) * 0.58, q.z + ((me.z - q.z) / d) * 0.58]);
      this.walk(me);
    }
    return d2(q, me) < 0.5 ? ((me.path = null), true) : undefined;
  }
  // 붙잡히지 않을 곳으로 뛴다. 둘레의 빈 곳 가운데 쫓는 이에게서 먼 곳
  dodge(me, s) {
    const o = this.p[num(s.away)],
      n = (s.n = (s.n ?? 0) + 1);
    if (n === 1) {
      this.emit({ w: me.id, a: '이동', to: me.at ?? me.home, away: s.away, after: s.away });
      s.x = me.x;
      s.z = me.z;
    }
    if (n > 14 || !M.playful(me, this.view(me, []))) return true;
    let b = null,
      bd = -1;
    for (let i = 0; i < 8; i++) {
      const r = RING[(i + this.pick(8, 61, me.id)) % 9],
        x = s.x + r[0] * 5,
        z = s.z + r[1] * 5;
      if (!free(x, z)) continue;
      const d = sq(x - o.x) + sq(z - o.z) + this.pick(12, 62, i);
      if (d > bd) {
        bd = d;
        b = [x, z];
      }
    }
    if (!b) return true;
    this.head(me, null, b);
    this.walk(me);
  }
  moved(me, s) {
    const e = { w: me.id, a: '이동', to: s.to };
    if (s.xz) e.xz = 1;
    for (const k of ['with', 'away', 'after', 'trace']) if (s[k] !== undefined) e[k] = s[k];
    this.emit(e);
  }
  // 떠날 때 설 자리를 맡아 둔다. 남이 맡은 자리는 고르지 않는다
  head(me, ref, xz) {
    const to = xz ?? this.slot(me, ref),
      a = [me.x, me.z];
    me.path = STREAM ? [...this.legs(me, a, to)] : [...this.goes(me, a, to)];
    me.spot = to;
    me.dest = ref ?? null;
    me.leave = me.at;
    me.at = null;
    me.pose = null;
    me.inbed = false;
  }
  taken(me, x, z) {
    return this.p.some((q) => {
      if (!q || q === me || q.carried) return false;
      const p = q.path && q.spot ? q.spot : [q.x, q.z];
      return sq(p[0] - x) + sq(p[1] - z) < 0.32;
    });
  }
  slot(me, ref) {
    const S = slots(ref),
      near = (L) => {
        let b = null,
          bd = 1e9;
        for (const p of L) {
          const d = sq(p[0] - me.x) + sq(p[1] - me.z);
          if (d < bd && !this.taken(me, ...p)) {
            bd = d;
            b = p;
          }
        }
        return b && [...b];
      },
      p = near(S.A) ?? near(S.B) ?? near(S.C);
    if (p) return p;
    const c = GATE[ref] ?? POS[ref];
    return this.around(me, c[0], c[1]) ?? [...c];
  }
  // 어떤 자리의 곁: 내 쪽에서 가까운 빈 곳
  around(me, x, z) {
    let b = null,
      bd = 1e9;
    for (const r of [0.8, 1.15, 1.6, 2.1]) {
      for (const o of RING12) {
        const a = x + o[0] * r,
          c = z + o[1] * r;
        if (!free(a, c) || this.taken(me, a, c) || this.split(x, z, a, c)) continue;
        const d = sq(a - me.x) + sq(c - me.z);
        if (d < bd) {
          bd = d;
          b = [a, c];
        }
      }
      if (b) return b;
    }
    return b;
  }
  beside(me, q) {
    return this.around(me, q.x, q.z);
  }
  // 같은 곳 안에서 몇 걸음. 갈 것이 있으면 참
  shift(me, to, least = 0.04) {
    if (!to || sq(to[0] - me.x) + sq(to[1] - me.z) < least) return false;
    me.path = [...this.goes(me, [me.x, me.z], to)];
    me.spot = to;
    me.dest = me.at;
    return true;
  }
  // 겹쳐 섰으면 나중에 온 쪽이 비켜선다
  apart(me) {
    const now = me.plan[0];
    if (
      (now && (now.near || now.a === '옮김' || (now.a === '쉼' && now.to && !me.pose))) ||
      me.path ||
      me.sleep ||
      me.down ||
      me.doing ||
      (me.key === '놀이' && me.plan.length) ||
      me.bear ||
      me.carried
    )
      return;
    const room = this.nook(me);
    if (room && POS[room] && !me.pose && !free(me.x, me.z) && !slots(room).A.some((q) => sq(q[0] - me.x) + sq(q[1] - me.z) < 0.02)) {
      const s = this.slot(me, room),
        C = slots(room).C,
        on = (p) => C.some((q) => sq(q[0] - p[0]) + sq(q[1] - p[1]) < 0.02);
      if (!(on(s) && on([me.x, me.z]))) {
        this.shift(me, s);
        return;
      }
    } // 안이 차면 문 앞에서 기다린다
    for (const q of this.p)
      if (
        q &&
        q !== me &&
        !q.away &&
        !q.path &&
        !q.carried &&
        q.id !== me.bear &&
        sq(q.x - me.x) + sq(q.z - me.z) < 0.27 &&
        (q.sleep || q.down || q.doing || q.id < me.id)
      ) {
        this.shift(me, this.around(me, me.x, me.z));
        return;
      }
  }
  walk(me) {
    if (this.pitL?.length && this.minds(me) && me.spot && !me.via) me.path = this.goes(me, [me.x, me.z], me.spot);
    const tr = (this.trail[me.id] = [[me.x, me.z]]);
    let v =
      (me.age > 65 ? 1.5 : me.age < 10 ? 1.9 : 2.2) *
      (me.why === '비' ? 1.6 : 1) *
      (me.plan[0]?.run ? (me.plan[0].flee ? 1.6 : 1.9) : 1) *
      (me.bear ? 0.55 : 1) *
      (me.down ? 0.4 : 1) *
      (1 - 0.35 * Math.min(1, Math.max(me.wound?.왼다리 ?? 0, me.wound?.오른다리 ?? 0))) *
      (me.g.피로 > 88 ? 0.75 : 1) *
      (M.kg(me.hand) > 9 ? 0.85 : 1) *
      (me.tote ? 0.5 : 1);
    while (v > 0 && me.path.length) {
      const p = me.path[0],
        dx = p[0] - me.x,
        dz = p[1] - me.z,
        d = Math.sqrt(dx * dx + dz * dz);
      if (d <= v) {
        me.x = p[0];
        me.z = p[1];
        v -= d;
        me.path.shift();
        tr.push([me.x, me.z]);
      } else {
        me.x += (dx / d) * v;
        me.z += (dz / d) * v;
        me.fx = dx / d;
        me.fz = dz / d;
        v = 0;
        tr.push([me.x, me.z]);
      }
    }
    this.feet(me, tr);
    if (me.swim || !me.path || me.dead) return;
    if (STREAM) {
      this.tread(me, tr);
      if (me.swim || !me.path) return;
    }
    if (WATER && !me.via && !(STREAM && this.deepAt(me.x, me.z) > 0.05)) this.slip(me);
    if (me.tote) this.towing(me);
    if (me.bear) {
      const q = this.p[me.bear];
      q.x = me.x;
      q.z = me.z;
      q.at = null;
    }
    if (!me.path.length) {
      me.path = null;
      me.at = me.dest ?? this.where(me);
      if (me.bear) this.p[me.bear].at = me.at;
      this.look(me);
      if (me.plan[0]?.a === '쉼' && me.plan[0].pose === '눕기' && me.plan[0].to) this.act(me); /* 침대에 닿으면 곧바로 눕는다 */
    }
  }
  where(me) {
    const k = this.nook(me) ?? padOf(me.x, me.z);
    if (k) return k;
    for (const s in SPOTS) if (SPOTS[s].open && sq(SPOTS[s].x - me.x) + sq(SPOTS[s].z - me.z) < sq(SPOTS[s].r)) return s;
    return null;
  }
  // 손이 닿아야 옮긴다. 닿으면 참, 다가가거나 차례를 기다리는 중이면 undefined, 오래 기다려도 안 되면 거짓
  grasp(me, ref, x, s, put) {
    const K = keep(ref, x),
      P = [],
      S = [];
    for (const l of put ? [] : (this.bag(ref)[x] ?? []))
      if (l.at && this.mine(me, l)) {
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
  }
  // 자리들 가운데 하나에 손이 닿게 다가간다
  toward(me, P, S, k, s) {
    if (JOIN && this.sky === '비' && this.over(me.x, me.z) < 1) {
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
      if (d < qd && !this.taken(me, ...p) && !(STREAM && (d < 0.06 || inBed(...p)))) {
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
  }
  // 손에서 손으로 주려면 곁에 선다. 한 번은 다가간다
  near(me, q, s) {
    if (d2(q, me) <= 1.7) return true;
    if ((s.곁 = (s.곁 ?? 0) + 1) > 7) return d2(q, me) <= 2;
    me.pose = null;
    return !this.shift(me, this.beside(me, q));
  }
  show(w, x, n, how, o, at) {
    (this.shown ??= []).push({ w, x, n, how, o, at });
  }
  do_move(me, s) {
    if (s.pair) return this.tote(me, s);
    if (s.help) {
      const q = this.p[num(s.from)];
      if (!q || q.sleep || !this.open(q, me)) return false;
      if (!this.near(me, q, s)) return;
      const L = this.take(s.from, s.x, s.n);
      if (!L.length) return false;
      const k = M.n0(L);
      this.put(P_(me.id), s.x, L);
      if (q.plan[0]?.a === '이동' || q.plan[0]?.x === s.x) this.stop(q);
      this.emit({ w: me.id, a: '옮김', x: s.x, n: k, from: s.from, to: P_(me.id), help: q.id, d: [[P_(q.id), '몸', Math.round(4 + k * X[s.x].w)]] });
      return true;
    }
    const x = s.x,
      own = P_(me.id);
    if (x[0] === 'p') {
      const q = this.p[num(x)];
      if (s.from === 'ground') {
        if (q.stuck && !q.down) return this.haul(me, s, q);
        if (!q.down || q.carried || d2(q, me) > 6 || me.mem.gone?.[q.id]) return false;
        if (this.footY(me) - this.footY(q) > 1.1) {
          const h = this.haul(me, s, q);
          if (h !== true) return h;
        }
        if (q.pin) {
          const r = this.unpin(me, s, q);
          if (r !== true) return r === false ? false : undefined;
        }
        if (q.dead) {
          this.look(me);
          return false;
        }
        q.carried = me.id;
        me.bear = q.id;
        q.inbed = false;
        q.crawl = null;
        q.path = null;
        this.emit({ w: me.id, a: '옮김', x, n: 1, from: 'ground', to: s.to });
        if (!HOMES[q.home]) this.lodge(q, s.to);
        return true;
      }
      const H = HOMES[q.home],
        b = H ? this.bed(q) : [me.x + 0.6, me.z];
      q.x = b[0];
      q.z = b[1];
      q.at = H ? q.home : me.at;
      /* 묵는 집이 없으면 데려온 데의 바닥에 눕힌다 */ q.inbed = true;
      q.carried = 0;
      me.bear = 0;
      for (const v of Object.values(this.p)) if (v && v.mem.seen[q.id] && this.nook(v) === q.home) v.mem.seen[q.id].bed = true;
      return true;
    }
    if (s.from === 'p' + me.id && s.to[0] === 'm') {
      const q = num(s.to),
        n = Math.min(s.n, this.has(own, x));
      if (n < 1) return false;
      const mouth = this.p[q];
      if (q !== me.id && (d2(mouth, me) > 9 || !this.open(mouth, me))) return false;
      if (q !== me.id && !this.near(me, mouth, s)) return;
      const sip = !X[x].h && !X[x].raw;
      if (q === me.id && !sip && me.at === me.home && HOMES[me.home] && !s.앉 && !s.near && !me.down) {
        s.앉 = 1;
        const c = slots(me.home).A.filter((p) => seated(...p));
        if (!c.some((k) => sq(k[0] - me.x) + sq(k[1] - me.z) < 0.02)) {
          const k = c.find((k) => !this.taken(me, ...k));
          if (k && this.shift(me, k)) return;
        }
      } // 집에서는 탁자에 앉아 먹는다
      if (q !== me.id && !X[x].cure && !X[x].warm && (sip ? mouth.g.목마름 < 25 : mouth.g.허기 < 20)) {
        /* 와 보니 이미 먹고 마셨다. 되었다고 한다 */ const sn = me.mem.seen[q];
        if (sn) (sn.gave ??= {})[s.ail ?? (sip ? '목마름' : '허기')] = this.t;
        return false;
      }
      const g0 = [Math.round(me.g.허기), Math.round(me.g.목마름), Math.round(me.g.피로)],
        lots = this.take(own, x, n),
        k = lots.reduce((v, l) => v + l.n, 0);
      {
        const o = { h: X[x].h ?? 0, d: X[x].d ?? 0, raw: X[x].raw ?? 0 };
        if (X[x].warm && mouth.g.추움 > 8) {
          const was = mouth.g.추움;
          mouth.g.추움 = Math.max(0, was - X[x].warm * k);
          o.warm = Math.round(was - mouth.g.추움);
        }
        if (X[x].cure && mouth.sick > 4) {
          const was = mouth.sick;
          mouth.sick = Math.max(0, was - X[x].cure * k);
          o.cure = Math.round(was - mouth.sick);
        }
        /* 나은 만큼을 몸이 안다 */ const k0 = mouth.mem.tried[x];
        if (!k0 || (!k0.n && !k0.ill)) this.knew(mouth, '먹어 봄', x, { of: k0?.src });
        M.taste(mouth, x, o);
        if (o.cure > 3 || o.warm > 3)
          for (const w of this.p)
            if (w && w !== mouth && !w.sleep && !w.dead && (w === me || (this.open(w, mouth) && d2(w, mouth) < 30))) M.saw(w, x, o);
        if (!sip) {
          (mouth.mem.bit ??= []).push({ x, t: this.t });
          if (mouth.mem.bit.length > 6) mouth.mem.bit.shift();
        }
        if (X[x].ill) (mouth.brew ??= []).push({ t: this.t + 35 + this.pick(30, 93, mouth.id), n: X[x].ill * Math.min(1.25, 0.6 + 0.25 * k) });
      }
      mouth.g.허기 = Math.max(0, mouth.g.허기 - (X[x].h ?? X[x].raw ?? 0) * k);
      mouth.g.목마름 = Math.max(0, mouth.g.목마름 - (X[x].d ?? 0) * k);
      for (const l of lots) this.ended(l, sip ? '마심' : '먹음', q, x);
      const e = { w: me.id, a: '옮김', x, n: k, from: own, to: s.to, g: g0 };
      if (q !== me.id) {
        for (const v of this.p)
          if (v && v.id !== q && !v.sleep && !v.away && (v === me || (d2(v, me) < 60 && this.open(v, me)))) {
            /* 곁에서 본 사람도 이제 되었다고 안다 */ const sn = v.mem.seen[q];
            if (sn) (sn.gave ??= {})[s.ail ?? (sip ? '목마름' : '허기')] = this.t;
          }
      } else if (X[x].h && lots.length) {
        const by = lots.at(-1).made.at(-1);
        mouth.ate = { t: this.t, x, by: by && by !== me.id ? by : null, p: made(x) };
      }
      this.emit(e);
      me.food = { x, n: k };
      me.eating = sip ? 2 : 9;
      return;
    }
    if (s.to[0] === 'b') {
      const n = Math.min(s.n, this.has(own, x));
      if (n < 1 || me.at !== me.home) return false;
      const [a, c] = local(HOMES[me.home], ...(X[x].wash ? BASIN : CHEST)),
        P = [[a, 0.5, c]],
        g = this.toward(me, P, around(P[0], me.home), '몸', s);
      if (g !== true) return g;
      const got = this.take(own, x, n);
      if (X[x].wash) me.grime = 0;
      else if (X[x].wear) {
        me.clad = x;
        me.cladLot = got[0];
      } else {
        me.worn = 0;
        const damp = Math.min(1, me.wet / 100),
          dryer = me.wet - Math.min(me.wet * 0.12, 100);
        if (me.wet > 20) {
          M.eased(me, '추움', 'w:' + x, Math.min(40, 10 + dryer * 0.25));
          me.wet *= 0.12;
          me.g.추움 = Math.max(0, me.g.추움 - 8);
        }
        const old = this.pick(100, 91, me.id) < 4;
        this.put(
          me.home,
          old ? SPOIL : X[x].used,
          [{ n: old ? 2 : 1, made: [], id: got[0]?.id, h: got[0]?.h?.slice(), ...(damp > 0.2 ? { wet: r3(damp) } : {}) }],
          { how: '입고 벗음', w: me.id, x },
        );
        this.show(me.id, old ? SPOIL : X[x].used, 1, '남김', me.home, [me.x, 0.4, me.z]);
        this.share(me.home);
      }
      this.emit({ w: me.id, a: '옮김', x, n, from: own, to: s.to });
      return true;
    }
    if (s.from[0] === 'b') {
      if (me.clad !== x || me.at !== me.home) return false;
      const g = this.grasp(me, me.home, x, s, true);
      if (g !== true) return g;
      me.clad = null;
      this.put(me.home, x, [me.cladLot ?? { n: 1, made: [] }]);
      me.cladLot = undefined;
      this.show(me.id, x, 1, '놓음', me.home, s.touch);
      this.emit({ w: me.id, a: '옮김', x, n: 1, from: s.from, to: me.home });
      this.share(me.home);
      return true;
    }
    if (s.from[0] !== 'p' && me.at !== s.from) return false;
    if (s.to === own && s.from[0] !== 'p' && !s.got && !s.opt && this.vessel(me, s, s)) return;
    const avail = Math.floor((s.from[0] === 'p' ? this.has(s.from, x) : this.avail(me, s.from, x, s.off)) + 1e-6);
    const n = Math.min(
      s.n,
      avail,
      X[x].big && s.from[0] === 's' && !this.has(own, X[x].big) ? 2 : 99,
      s.to === own ? Math.max(0, Math.floor((M.strong(me) - M.kg(me.hand)) / X[x].w + 0.01)) : 99,
    );
    if (n < 1) {
      M.note(me, s.from, x, avail, this.t);
      return s.to === own && me.plan.length > 1 && M.n0(me.hand[x]) > 0 ? true : false;
    }
    if (s.to[0] === 'p' && s.to !== own) {
      let q = this.p[num(s.to)];
      if (s.any && s.re === undefined && (q.sleep || !this.open(q, me) || d2(q, me) > 100))
        q = this.p.find((o) => o && o.home === q.home && !o.sleep && this.open(o, me) && d2(o, me) < 100) ?? q;
      if (q.sleep || d2(q, me) > (s.re !== undefined || s.any ? 100 : 9) || !this.open(q, me)) return false;
      if (!this.near(me, q, s)) return;
      const e = this.give(me, q, x, n, s.re === undefined ? {} : { re: s.re, ...(s.swap ? { give: 1 } : {}) });
      if (s.re !== undefined) this.answered(me, q, s, e);
      return !!e;
    }
    if (s.to[0] !== 'p' && me.at !== s.to) return false;
    if (s.pan) return this.catch3(me, s, x);
    if (s.b) return this.lay(me, s, n);
    const spot = s.from[0] !== 'p' ? s.from : s.to,
      hold = s.off ? this.toward(me, [s.off], around(s.off, spot), '손', s) : this.grasp(me, spot, x, s, s.from[0] === 'p');
    if (hold !== true) {
      if (hold === false && s.off) {
        const l = this.bag(spot)[x]?.find((l) => l.at === s.off);
        if (l?.fall) {
          (me.mem.nope ??= {})[l.k] = this.t;
          if (me.mem.fell?.[spot]) me.mem.fell[spot] = me.mem.fell[spot].filter((o) => o.at !== s.off);
        }
      }
      return hold;
    } // 손이 안 닿는 데 굴러 들어간 것은 하루쯤 내버려 둔다
    const owner = s.from[0] === 'h' ? s.from : SPOTS[s.from]?.own,
      sly =
        !!owner &&
        owner !== me.home &&
        !this.p.some(
          (q) =>
            q && q.home === owner && q.mem.let?.[me.id] && this.t - q.mem.let[me.id].t < 2880 && (!q.mem.let[me.id].x || q.mem.let[me.id].x === x),
        ),
      e = { w: me.id, a: '옮김', x, n, from: s.from, to: s.to };
    if (owner) {
      e.own = owner;
      e.ok = !sly;
    }
    if (sly) {
      e.sly = true;
      const folk = this.p.filter((q) => q && q.home === owner && !q.sleep && this.open(q, me) && d2(q, me) < 60);
      if (folk.length && !s.bold) {
        me.shy = this.t;
        return false;
      }
    }
    this.skipUp = s.low ? 1 : 0;
    const lots = this.take(s.from, x, n, s.from[0] === 'p' ? null : me, s.off);
    this.skipUp = 0;
    if (!lots.length) {
      M.note(me, s.from, x, 0, this.t);
      return false;
    }
    if (s.high) {
      for (const l of lots) l.up = 1;
      e.high = 1;
    }
    e.n = M.n0(lots);
    if (lots.every((l) => l.own === me.home)) e.mine = 1;
    if (owner === me.home && s.to === own)
      (me.mem.took ??= {})[x] = { n: ((me.mem.took?.[x]?.t ?? -1e9) > this.t - 600 ? me.mem.took[x].n : 0) + e.n, t: this.t };
    if (s.off && lots.some((l) => ['떨어짐', '날림', '깨짐'].includes(l.h?.at(-1)?.[1]))) e.fell = 1;
    this.put(s.to, x, lots);
    {
      const h2 = HOMES[s.to] ? s.to : SPOTS[s.to]?.own,
        due = h2 && h2 !== me.home && me.mem.owe.find((d) => d.x === x && this.p[d.to].home === h2 && d.n <= e.n);
      if (due) {
        /* 임자의 자리에 도로 갖다 놓은 것도 갚은 것이다 */ e.debt = this.t - due.t;
        me.mem.owe = me.mem.owe.filter((d) => d !== due);
        for (const q of this.p) if (q && q.home === h2) q.mem.lent = q.mem.lent.filter((d) => d.to !== me.id);
      }
    }
    if (LOADS && s.to === own) (me.mem.heft ??= {})[x] = 1;
    /* 쓰던 연장을 어디서 집었는지 */ if (isTool(x)) {
      if (s.to === own) (me.mem.from ??= {})[x] = s.from;
      else if (me.mem.from) delete me.mem.from[x];
    }
    this.stir(spot, s.from[0] === 'p' ? '놓음' : '집음', me);
    this.show(me.id, x, n, s.from[0] === 'p' ? '놓음' : '집음', spot, s.touch);
    if (SPOTS[s.to]?.alms || SPOTS[s.to]?.use?.그리움) e.holy = 1;
    this.emit(e);
    if (sly) {
      me.mem.did.push(M.shape(e));
      me.mem.guilt = Math.min(2, me.mem.guilt + me.t.정직);
      this.thefts.push({ w: me.id, x, own: owner, t: this.t });
    }
    if (s.off && this.avail(me, s.from, x, s.off) < 1) me.mem.hot = me.mem.hot.filter((o) => o.at !== s.off);
    if (SPOTS[s.to]?.alms) {
      me.mem.gave = this.t;
      me.g.신심 = Math.max(0, me.g.신심 - 22);
    }
    if (SPOTS[s.to]?.use?.그리움) me.grief = Math.max(0, me.grief - 55);
    if (s.from === me.home || s.to === me.home) this.share(me.home);
    else if (s.from[0] !== 'p') M.note(me, s.from, x, this.has(s.from, x), this.t);
    return true;
  }
  // 새는 데 밑에 놓는다
  catch3(me, s, x) {
    const [a, b] = this.dripAt(s.to),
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
    this.emit({ w: me.id, a: '옮김', x, n: 1, from: P_(me.id), to: s.to, pan: 1, ...(s.to !== me.home ? { d: [[s.to, '쓸모', 10]] } : {}) });
    this.notes3(me);
    return true;
  }
  // 담는 것: 물은 양동이에, 죽은 그릇에 담겨야 들 수 있다. 다 쓰면 빈 것이 손에 남아 집으로 돌아간다
  // 담을 것을 먼저 가지러 간다. 없으면 없는 대로 한다
  vessel(me, s, by) {
    by.got = 1;
    const v = X[s.x].in ?? (X[s.x].big && (s.pail || (s.n > 2 && s.from[0] !== 'p')) ? X[s.x].big : null),
      own = P_(me.id);
    if (!v || s.off || this.has(own, v) || this.avail(me, s.from, v) < 1) return false;
    me.plan.unshift({ a: '옮김', x: v, n: 1, from: s.from, to: own, opt: 1 });
    return true;
  }
  // 손에서 손으로
  give(me, q, x, n, o) {
    const due =
      o.re === undefined &&
      !o.give &&
      me.mem.owe.find((d) => this.p[d.to].home === q.home && this.t - d.t > 60 && X[x].val * n >= X[d.x].val * d.n * 0.75);
    if (due) o = { ...o, debt: this.t - due.t };
    const lots = this.take(P_(me.id), x, n),
      k = lots.reduce((v, l) => v + l.n, 0);
    if (k < 1) return null;
    this.put(P_(q.id), x, lots);
    if (q.doing && !q.doing.put && M.kg(q.hand) > 0.3) q.doing.put = this.beside2(q, q.doing.spot);
    if (X[x].in && this.has(P_(me.id), X[x].in))
      (this.put(P_(q.id), X[x].in, this.take(P_(me.id), X[x].in, 1)), this.show(me.id, X[x].in, 1, '건넴', P_(q.id)));
    this.show(me.id, x, k, '건넴', P_(q.id));
    const e = this.emit({ w: me.id, a: '옮김', x, n: k, from: P_(me.id), to: P_(q.id), ...o });
    const r = M.rel(q, me.id);
    r.kind = Math.min(4, (r.kind ?? 0) + 0.5);
    const s = me.mem.seen[q.id];
    if (s)
      for (const [S, v] of [
        ['허기', X[x].h],
        ['목마름', X[x].d],
        ['추움', X[x].dress],
      ])
        if (v) (s.gave ??= {})[S] = this.t;
    if (due) {
      me.mem.owe = me.mem.owe.filter((d) => d !== due);
      for (const p of this.p) if (p && p.home === q.home) p.mem.lent = p.mem.lent.filter((d) => d.to !== me.id);
      this.stow(q, x, k);
    }
    if (q.g.허기 > 40 && X[x].h && !q.doing && !q.sleep && !q.wait) {
      q.plan = [{ a: '옮김', x, n: Math.min(k, 2), from: P_(q.id), to: 'm' + q.id }, ...q.plan.filter((v) => v.a !== '옮김' || v.to[0] !== 'm')];
      q.why = '허기';
    }
    return e;
  }
  // ---- 문: 가운데 제단에서 빌면 원자재가 생기듯, 여럿이 문을 빌면 그만큼 열린다. 누가 비는지는 가리지 않는다
  begs(q) {
    return q.asks && q.pose === '앉기' && q.at === HERE && !q.path && !q.away ? q.asks : null;
  }
  gate() {
    const G = this.door;
    let F = G.far;
    for (const q of this.p)
      if (q?.asks) {
        if (!this.begs(q)) {
          if (q.at !== HERE || q.path || q.away || (!q.plan.length && q.pose !== '앉기' && this.t - (q.said?.t ?? 0) > 4)) q.asks = null;
          continue;
        }
        q.g.피로 = Math.min(100, q.g.피로 + 0.12);
        if (q.asks === '문') F += faith(q.t);
      }
    G.lend = F - G.far;
    G.pull = F;
    if (!F && !G.k) return this.beyond();
    G.k = Math.max(0, Math.min(1, G.k + F * PULL - (F > 0 ? NEED : NEED * 2.5)));
    const was = G.open;
    if (!was && G.k >= 1) G.open = true;
    else if (was && G.k < 0.3) G.open = false;
    if (G.open !== was) {
      G.t = this.t;
      this.emit({ w: 0, a: '문', s: G.open ? '열림' : '닫힘' });
    }
    this.beyond();
  }
  // 문으로 걸어 들어간다. 들어간 사람은 저쪽에 있다
  pass(me, s) {
    if (!this.door.open) return false;
    if (!s.on) {
      s.on = 1;
      this.moved(me, s);
      this.head(me, HERE, [...DOOR]);
      me.path = [[me.x < DOOR[0] ? -1.35 : 1.35, DOOR[1] + 0.55], [...DOOR]];
      return;
    }
    if (sq(me.x - DOOR[0]) + sq(me.z - DOOR[1]) > 0.1) return false;
    this.emit({ w: me.id, a: '문', s: '들어감' });
    (me.mem.out ??= {})[me.id] = this.t;
    this.quit(me);
    me.asks = null;
    me.chat = null;
    me.voice = [];
    me.path = null;
    me.plan = [];
    me.away = 1;
    me.at = null;
    return;
  }
  // 저쪽의 셈. 마을의 1분에 저쪽에서는 몇 걸음이다. 보고 있는 화면이 있으면 그 화면이 대신 흘린다
  beyond() {
    const L = this.p.filter((q) => q?.away && !q.dead),
      G = this.door;
    if (!L.length) {
      if (this.far && this.far.p.every((q) => q.gone || q.dead)) {
        this.far = null;
        G.far = 0;
      }
      return;
    }
    if (!this.far) {
      this.far = new Field([], this.seed + (this.luck ?? 0) * 7919, PARTY.length);
      this.far.gate = 1;
    }
    const F = this.far;
    for (const q of L) F.enter(q.id);
    F.want = G.open ? 1 : 0;
    /* 저쪽 사람들의 빛은 이쪽에서 비는 이웃에게서 온다 */ F.lent = Math.max(0.15, Math.min(1.2, G.lend / 3));
    /* 대공이 문 앞에서 온기를 쬐면 문이 그만큼 닫힌다 */ if (F.drain) {
      G.k = Math.max(0, G.k - F.drain * 1.2);
      F.drain = 0;
    }
    G.far = F.pray();
    if (this.watched) return;
    for (let i = 0; i < 20 && this.far; i++) this.farStep();
  }
  farStep() {
    const F = this.far;
    F.step();
    if (!this.watched) {
      F.ev = [];
      F.said = [];
    }
    for (const p of F.p)
      if (p.dead && !p.lost) {
        p.lost = 1;
        this.p[p.id].dead = this.t;
      } else if (p.gone && !p.dead && !p.told) {
        p.told = 1;
        this.home(p.id, p);
      }
  }
  home(id, p) {
    const me = this.p[id],
      F = this.far,
      U = F.duke;
    me.wound = Object.fromEntries(Object.entries(p.w).filter(([, v]) => v > 0.12));
    me.scar = [...(me.scar ?? []), ...Object.keys(p.w).filter((k) => p.w[k] > 0.5)];
    me.sick = Math.max(me.sick, p.down ? 84 : Math.min(64, illOf(p.w) + (1 - p.blood) * 40));
    me.mem.won = !!F.done && p.out > F.done;
    for (const q of F.p) if (q !== p && (p.mem.gone ?? {})[q.id]) M.mourn(me, q.id, this.t);
    me.away = 0;
    me.at = HERE;
    me.x = DOOR[0];
    me.z = DOOR[1];
    me.asks = null;
    me.g.피로 = Math.min(100, me.g.피로 + 12);
    me.mem.been = this.t;
    me.mem.pact = null;
    me.mem.out = {};
    for (const q of F.p) if (q !== p && !q.gone && !me.mem.gone?.[q.id]) me.mem.out[q.id] = this.t;
    this.emit({ w: id, a: '문', s: '나옴', at: HERE });
    const q = this.around(me, DOOR[0] + (id % 2 ? 2 : -2), DOOR[1] + 1.4) ?? [DOOR[0] + 2, DOOR[1] + 1.4];
    if (p.down) {
      me.x = q[0];
      me.z = q[1];
      me.plan = [];
      me.path = null;
      return;
    }
    {
      const o = Object.keys(me.mem.gone ?? {}).at(-1),
        v = this.p.filter((v) => v && v !== me && this.begs(v) === '문').sort((a, b) => d2(a, me) - d2(b, me))[0];
      if (o && v) this.say(me, { to: v.id, tone: '알림', c: { s: '못돌아옴', who: +o } }, 3);
    }
    this.set(me, {
      why: '문',
      s: [
        { a: '이동', to: HERE, on: 1 },
        { a: '쉼', pose: '서기', at: HERE, n: 6 },
      ],
    });
    this.head(me, HERE, q);
    me.path = [[q[0] < DOOR[0] ? -1.35 : 1.35, DOOR[1] + 0.55], q];
  }
  // ---- 물질: 놓인 것이 받은 만큼 달라진다. 무엇이 무엇이 되는지는 land.js 의 성질이 안다
  on(h) {
    const C = {},
      S = this.bag(h.ref);
    for (const x in S) for (const l of S[x]) if (l.at === h.at) C[x] = (C[x] ?? 0) + l.n;
    return C;
  }
  // 그 자리의 물건이 지금 어떤 상태인가
  state(h) {
    const K = KIND[h.kind];
    return K === 'plot'
      ? (this.plots[h.i] ?? null)
      : K === 'lamp'
        ? { lit: this.lamps[num(h.ref)] }
        : K === 'roof'
          ? roofOf(this, 'h' + h.ref.slice(1))
          : (this.st[h.ref] ?? {});
  }
  turning(h) {
    return !!this.cooks(h) || !!this.sets(h)?.r.to;
  }
  // 불이 타는 동안 이 뜨거움에서 되는 것, 그냥 두면 되는 것
  cooks(h) {
    return h.fire > 0 ? match(this.on(h), h.kind, this.state(h), (r) => (heats(r) && !r.fire && within(r, hearth(h.ref).hot) ? 1 : 0)) : null;
  }
  sets(h) {
    return match(this.on(h), h.kind, this.state(h), (r) => (waits(r) ? 1 : 0));
  }
  // 일할 자리를 잡는다. 남이 쓰고 있거나 남의 것이 놓인 자리는 비켜 간다. 정해진 자리가 없는 곳에서는 제 앞에 놓는다
  bench(me, b) {
    if (b.i !== undefined && KIND[thing(b.ref)] === 'plot') {
      const q = PLOTS[b.i];
      return [q.x, 0.05, q.z];
    }
    const P = work(b.ref, b.tab);
    if (!P) return [me.x + (me.fx ?? 0) * 0.5, 0.05, me.z + (me.fz ?? 1) * 0.5];
    let r = null,
      rd = 1e9;
    for (const p of P) {
      const h = this.heaps.find((q) => q.ref === b.ref && sq(q.at[0] - p[0]) + sq(q.at[2] - p[2]) < 0.01);
      let d = sq(p[0] - me.x) + sq(p[2] - me.z);
      if (h) {
        if (h.fire > 0 || this.t - h.last < 5) continue;
        const S = this.bag(b.ref);
        let no = 0;
        for (const x in S)
          for (const l of S[x])
            if (l.at === h.at) {
              d += 4;
              if (x !== SPOIL && !this.mine(me, l)) no = 1;
            }
        if (no) continue;
      }
      if (d < rd) {
        rd = d;
        r = h ? h.at : [...p];
      }
    }
    return r;
  }
  heap(me, b) {
    b.at ??= this.bench(me, b);
    if (!b.at) {
      me.mem.full[b.ref] = this.t;
      return null;
    }
    let h = this.heaps.find((q) => q.at === b.at);
    if (!h)
      this.heaps.push(
        (h = { ref: b.ref, at: b.at, kind: thing(b.ref), i: b.i, got: 0, burn: {}, hands: {}, fire: 0, who: me.id, last: this.t, h0: this.h }),
      );
    else if (h.who !== me.id && !h.fire && this.t - h.last > 4) {
      h.who = me.id;
      h.hands = {};
      h.got = 0;
      h.h0 = this.h;
    }
    return h;
  }
  // 손에 든 것을 일하는 자리에 내려놓는다
  lay(me, s, n) {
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
      L.map((l) => ({ ...l, at: h.at, own: me.home, day: this.t })),
    );
    this.show(me.id, s.x, k, '내려놓음', s.to, h.at);
    this.stir(s.to, '놓음', me);
    this.emit({ w: me.id, a: '옮김', x: s.x, n: k, from: s.from, to: 'o:' + s.to });
    return true;
  }
  // 아직 통째로 하는 순서들(span · bury · bail · ditch · raise). 마음이 여덟 가지로 이어 세우게 되면 없어진다
  do_order(me, s) {
    if (s.span) return this.do_span(me, s);
    if (s.bury) return this.do_bury(me, s);
    if (WATER && s.bail) return this.do_bail(me, s);
    if (WATER && s.ditch) return this.do_dig(me, s);
    return JOIN ? this.do_raise(me, s) : false;
  }
  // 힘: 무엇으로(with, null 이면 맨손) · 무엇에(on) · 어느 쪽으로(dir) · 얼마나 세게(size). 무엇이 되는지는 닿은 것의 재질이 안다
  do_force(me, s) {
    const x = s.with ?? null,
      act = { x, dir: s.dir, size: s.size, S: M.strong(me) };
    if (x && this.has(P_(me.id), x) < 1) return false; /* 손에 있어야 그것으로 한다 */
    if (s.on?.xz) return this.delves(me, s, act);
    if (x && isFuel(x) && isFuel(s.on)) return this.chafes(me, s, act);
    return this.toils(me, s, (r, at, h) => (r.J && this.meets(r, h, s.on) ? works(r, act, at) : 0), (0.1 + 0.02 * shape(x).w) * s.size, act);
  }
  // 잇기 가운데 놓인 것에 하는 둘: 긴 것을 두르고, 뜨거운 것을 댄다
  do_join(me, s) {
    if (s.hot) return this.lights(me, s);
    if (s.how !== '두름') return false;
    const v = COIL * Math.min(1, me.age / 14) * (1 - 0.5 * Math.max(me.wound?.왼팔 ?? 0, me.wound?.오른팔 ?? 0));
    return this.toils(me, s, (r) => (r.coil ? v : 0), 0.07);
  }
  meets(r, h, on) {
    return !on || on === h.kind || Object.keys(r.of ?? {}).some((y) => y === on || alike(y).some((o) => o[0] === on));
  }
  // 이 자리의 사정: 곁에 선 것, 뜨거움, 물기, 바람
  setting(h) {
    let wet = 0;
    const S = this.bag(h.ref);
    for (const x in S) for (const l of S[x]) if (l.at === h.at) wet = Math.max(wet, l.wet ?? 0);
    return {
      L: beside(h.at[0], h.at[2]),
      hot: h.fire > 0 ? hearth(h.ref).hot : 20,
      wet,
      soil: this.sea?.damp(cellAt(h.at[0], h.at[2])) ?? 0.4,
      wind: this.breeze(),
    };
  }
  breeze() {
    return this.sky === '바람' ? (this.windv?.() ?? 9) : this.sky === '안개' ? 1.5 : FAIR;
  }
  // 놓인 것에 무엇을 준다. gets 는 이번 1분에 그 성질에 먹힌 만큼이다. 여럿이 한 자리에 주면 그만큼 빨리 찬다
  toils(me, s, gets, tire, act) {
    if (me.at !== s.b.ref) return false;
    const lead = s.aid ? this.p[s.aid] : null;
    if (lead && lead.doing?.spot !== s.b.at) return true;
    const h = this.heap(me, s.b);
    if (!h) return false;
    h.last = this.t;
    if (!this.near2(me, h)) {
      const g = this.toward(me, [h.at], around(h.at, h.ref), '일', s);
      if (g !== true) return g;
    }
    const C = this.on(h),
      o = this.state(h),
      at = this.setting(h),
      m = match(C, h.kind, o, (r, i) =>
        lead
          ? i === h.now
            ? Math.max(gets(r, at, h), 0.25 * (lead.doing.v ?? 0)) /* 붙들어 주기만 해도 그만큼은 거든다. 잠정 */
            : 0
          : gets(r, at, h),
      );
    if (!m) {
      /* 재료는 맞는데 하나도 안 먹혔으면 이것으로는 안 된다는 것을 안다 */ const q =
        act && !lead && match(C, h.kind, o, (r) => (r.J && this.meets(r, h, s.on) && !(r.hot && at.hot < r.hot[0]) ? 1 : 0));
      if (q) M.felt(me, called(q.r), act, 0);
      return !!lead;
    }
    const r = m.r;
    if (this.sky === '비' && !s.hot && this.t % 10 === 0 && this.over(h.at[0], h.at[2]) < 1) {
      if (JOIN && !r.sun) this.bother(me, h.ref, 1.4);
      if (r.sun) return (this.stop(me), false);
      if (this.weigh(me)) return;
    }
    const all = span(r, m.f),
      v = m.v / (1.5 - 0.6 * (me.sk[r.as] ?? 0)),
      eff = act ? m.v / labor(ALL, act) : 0;
    if (me.doing?.s !== s) {
      const d = { s, a: s.a, p: called(r) ?? s.p, at: h.ref, spot: h.at, i: h.i };
      if (act?.x) d.tool = act.x;
      if (s.hot) d.hot = 1;
      if (lead) d.with = lead.id;
      else h.who = me.id;
      me.doing = d;
      me.pose = null;
      const e = { w: me.id, a: s.a, p: d.p };
      if (act) Object.assign(e, { with: act.x, on: s.on, dir: s.dir, size: s.size, v: Math.round(eff * 100) / 100 });
      else {
        e.how = s.how;
        if (s.x) e.x = s.x;
        if (s.hot) e.hot = 1;
      }
      if (lead) e.aid = lead.id;
      this.emit(e);
      /* 여기 있어야 할 더 나은 것이 떨어졌다 */ const T = act && M.prized(me, d.p);
      if (
        T &&
        T !== act.x &&
        WANT[h.ref]?.[T] &&
        this.has(h.ref, T) < 1 &&
        !this.p.some((q) => q && q !== me && q.at === h.ref && this.has(P_(q.id), T) >= 1)
      )
        this.short(me, h.ref, T);
    }
    if (h.now !== m.i) {
      h.now = m.i;
      h.got = 0;
    }
    h.got += v;
    h.hands[me.id] = 1;
    me.g.피로 = Math.min(100, me.g.피로 + tire * (lead ? 0.4 : 1));
    if (lead) me.g.외로움 = Math.max(0, me.g.외로움 - 0.15);
    const d = me.doing;
    d.v = m.v;
    d.all = all / v;
    d.left = Math.max(0, (all - h.got) / v);
    d.n = (d.n ?? 0) + 1;
    if (h.got < all) {
      /* 하루가 가도 안 될 것 같으면 손을 놓는다 */ if (lead || d.n < 10 || d.left < DAY) return;
      if (act) M.felt(me, d.p, act, eff);
      return false;
    }
    if (act) M.felt(me, d.p, act, eff);
    const boss = lead ?? me,
      ok = this.turn1(h, m, boss, 1);
    for (const q of this.p)
      if (q?.doing?.spot === h.at) {
        if (q.doing.tool) this.blunt(q, q.doing.tool, m, h.at);
        q.doing = null;
        if (q === me) continue;
        if (q === boss && ok) q.plan.shift();
        else q.plan = [];
      }
    return lead ? true : ok;
  }
  // 뜨거운 것을 댄다. b 가 있으면 놓인 것에 불을 옮기고, 없으면 여기 있는 불에 손에 든 것을 대어 불을 얻는다
  lights(me, s) {
    if (!s.b) {
      const L = me.hand[s.x];
      if (!L?.length || !this.flame({ hand: {} }, me.at)) {
        (me.mem.cold ??= {})[me.at] = this.t;
        return false;
      }
      for (const l of L) l.lit = this.t + CARRY;
      this.emit({ w: me.id, a: s.a, how: s.how, x: s.x, hot: 1, from: me.at });
      return true;
    }
    if (me.at !== s.b.ref) return false;
    const h = this.heap(me, s.b);
    if (!h) return false;
    if (!this.flame(me, h.ref, h)) {
      (me.mem.cold ??= {})[h.ref] = this.t; /* 불씨가 죽은 것을 와 보고 안다 */
      return false;
    }
    return this.toils(me, s, (r) => (heats(r) && within(r, EMBER) ? 1 : 0), 0.05);
  }
  // 마른 나무끼리 비벼 불을 얻는다. 힘이 열이 되는 것은 heat.js 가 안다
  chafes(me, s, act) {
    if (me.at !== s.b.ref) return false;
    const h = this.heap(me, s.b);
    if (!h) return false;
    h.last = this.t;
    if (!this.near2(me, h)) {
      const g = this.toward(me, [h.at], around(h.at, h.ref), '일', s);
      if (g !== true) return g;
    }
    /* 곁에 불이 있으면 비빌 까닭이 없다. 그 불을 옮긴다 */ if (this.flame(me, h.ref, h)) {
      me.doing = null;
      for (const k of ['with', 'on', 'dir', 'size']) delete s[k];
      Object.assign(s, { a: '잇기', how: '얹음' });
      return;
    }
    const m = match(this.on(h), h.kind, this.state(h), (r) => (heats(r) && within(r, EMBER) ? 1 : 0));
    if (!m) return false;
    if (me.doing?.s !== s) {
      me.doing = { s, a: s.a, p: s.p, at: h.ref, spot: h.at, all: 12, left: 12, tool: act.x, hot: 1 };
      me.pose = null;
      this.emit({ w: me.id, a: s.a, p: s.p, with: act.x, on: s.on, dir: s.dir, size: s.size, hot: 1 });
    }
    const J = labor(shape(act.x), act) / (1.5 - 0.6 * (me.sk[m.r.as] ?? 0)),
      k = this.rubs(h, act.x, J, s.dir, this.setting(h).wet);
    me.g.피로 = Math.min(100, me.g.피로 + 0.12);
    me.doing.left = Math.max(1, 12 * (1 - k));
    if (k < 1) return (s.n = (s.n ?? 0) + 1) > 40 ? false : undefined;
    me.doing = null;
    return this.turn1(h, m, me, 1);
  }
  // 이 힘이 이 칸의 흙을 1분에 얼마나 헐겁게 하나(m3)와, 온 힘의 몇 할이 먹혔나. 젖은 흙은 무르다
  loosens(me, act, c) {
    const mat = X[SOIL].mat,
      t = shape(act.x),
      J = gives(mat.takes, t, act, { mat, wet: this.sea?.damp(c) ?? 0.4 }) * labor(t, act);
    return { v: J / DIG / (1.4 - 0.5 * (me.sk[WATER.key] ?? 0)), k: J / labor(ALL, act) };
  }
  // 땅에 힘을 준다: on { xz } 칸이 til(그 땅의 눈금)까지 낮아지고, 떨어져 나온 흙은 힘이 옆으로 향한 쪽에 쌓인다
  delves(me, s, act) {
    const S = this.sea,
      [x, z] = s.on.xz,
      c = S ? cellAt(x, z) : -1;
    if (c < 0) return false;
    const at = [x, 0.1, z],
      g = this.toward(me, [at], around(at, null), '일', s);
    if (g !== true) return g;
    const { v, k } = this.loosens(me, act, c),
      A = GRID.C * GRID.C,
      left = S.z(c) - s.til,
      e = Math.abs(s.dir[0]) + Math.abs(s.dir[2]) > 0.1 ? cellAt(x + s.dir[0], z + s.dir[2]) : -1;
    if (left > 0) {
      if (me.doing?.s !== s) {
        me.doing = { s, a: s.a, p: WATER.as[0], at: me.at, spot: at, xyz: at, tool: act.x ?? undefined };
        me.pose = null;
        this.emit({ w: me.id, a: s.a, p: WATER.as[0], with: act.x, on: s.on, dir: s.dir, size: s.size, v: Math.round(k * 100) / 100 });
        s.top = S.z(c);
        s.v = 0;
      }
      s.v += v;
      const n = Math.min(left, Math.floor((s.v / A) * 100000));
      s.v -= (n * A) / 100000;
      if (n) {
        S.dig(c, -n);
        if (e >= 0 && e !== c) S.dig(e, n);
        else S.lost = (S.lost ?? 0) + n;
      }
      me.g.피로 = Math.min(100, me.g.피로 + (0.1 + 0.02 * shape(act.x).w) * s.size);
      const min = (h) => ((h / 100000) * A) / Math.max(1e-9, v);
      Object.assign(me.doing, { all: min(s.top - s.til), left: min(left - n), n: (me.doing.n ?? 0) + 1 });
      if (left - n > 0) {
        if (me.doing.n < 10 || me.doing.left < DAY) return;
        M.felt(me, WATER.as[0], act, k);
        return false;
      }
    }
    me.doing = null;
    if (!(s.top > s.til)) return true;
    M.felt(me, WATER.as[0], act, k);
    const kg = ((s.top - s.til) / 100000) * A * X[SOIL].mat.dens;
    this.emit({ w: me.id, a: '바꿈', p: WATER.as[0], out: SOIL, n: Math.max(1, Math.round(kg / X[SOIL].w)), ok: true });
    return true;
  }
  // 두 손을 쓰려면 들고 있던 것을 발치에 놓는다. 일하는 자리에서 먼 쪽의 빈 곳
  beside2(me, at) {
    let b = [me.x, 0, me.z],
      bd = -1;
    for (const o of RING12) {
      const x = me.x + o[0] * 0.5,
        z = me.z + o[1] * 0.5;
      if (!clear(x, z, 0.14)) continue;
      const d = sq(x - at[0]) + sq(z - at[2]) + (this.p.some((q) => q && q !== me && sq(q.x - x) + sq(q.z - z) < 0.1) ? -1 : 0);
      if (d > bd) {
        bd = d;
        b = [x, 0, z];
      }
    }
    return b;
  }
  // 함께 쓰는 것이 떨어진 것을 안 사람은 그것을 만들 줄 아는 사람에게 말하러 간다
  short(me, ref, T) {
    M.note(me, ref, T, 0, this.t);
    if (me.age < 14 || me.mem.say.some((s) => s.c?.x === T)) return;
    const key = ways().find((w) => w.out === T)?.key,
      by = (q) => q.sk[key] ?? 0,
      best = this.p.filter((q) => q && q !== me && !q.down && !me.mem.gone?.[q.id]).sort((a, b) => by(b) - by(a))[0];
    (me.mem.told ??= {})[ref + T] = this.t;
    if (best && by(best) > by(me)) me.mem.say.push({ to: best.id, tone: '알림', c: { x: T, at: ref, low: true, gone: 1 }, t: this.t });
  }
  // 연장은 쓸수록 무뎌진다. 받은 일이 많고 닿은 재질이 깔깔할수록 빨리. 무딘 것은 쇠를 덧대 벼려야 다시 쓴다
  blunt(me, x, m, at) {
    const D = X[x]?.dull,
      r = m.r,
      /* 얇은 날이 재료를 지나 돌이나 쇠 받침에 닿으면 훨씬 빨리 상한다. 잠정 */ bed =
        r.of && !r.skin && shape(x).th < 0.01 && beside(at[0], at[2]).some((o) => o.d < 0.45 && o.hard > 5e8) ? 4 : 1,
      grit = ((r.skin ?? MAT(Object.keys(r.of ?? {})[0])).gritty ?? 0) * bed;
    if (!D || !r.J || this.pick(1000, 92, me.id) >= 40 * grit * (r.J / 1.6e5) /* 하루 일 한 번에 스물다섯에 하나쯤. 잠정 */) return;
    const L = this.take(P_(me.id), x, 1);
    if (!M.n0(L)) return;
    this.put(P_(me.id), D, L, { how: '무뎌짐', w: me.id, x });
    for (const k of me.plan) if (k.x === x && k.from === P_(me.id)) k.x = D; /* 갖다 놓으려던 것이 그것이다 */
    this.look(me);
  }
  // 다 찼다: 놓인 것이 다른 것이 되어 그 자리에 놓인다. lead 는 이 일을 벌인 사람이고, 곁에 없을 수도 있다
  turn1(h, m, lead, hand) {
    this.stir(h.ref, '됨', lead);
    const r = m.r,
      f = m.f,
      S = this.bag(h.ref),
      made = new Set(),
      used = [],
      use = (x0, n0) => {
        for (const [x, k] of n0 > 0 ? alike(x0).filter((o) => S[o[0]]?.some((l) => l.at === h.at)) : []) {
          let n = n0 / k;
          const L = S[x] ?? [];
          for (const l of L)
            if (l.at === h.at && n > 0) {
              const k = Math.min(n, l.n);
              l.n -= k;
              n -= k;
              for (const q of l.made) made.add(q);
              const h0 = l.h?.[0];
              if (used.length < 4 && !used.some((u) => u[0] === x)) used.push([x, ...(h0 ? [h0[1], h0[2], h0[3], h0[0]] : [])]);
              if (l.n <= 1e-9) this.ended(l, '씀', lead.id, called(r));
            }
          S[x] = L.filter((l) => l.n > 1e-9);
          if (!S[x].length) delete S[x];
          n0 = n * k;
          if (n0 <= 1e-9) break;
        }
      };
    let w = 0;
    h.got = 0;
    h.now = -1;
    h.rub = 0;
    h.last = this.t;
    if (r.fire) {
      const C = this.on(h);
      for (const x of FUELS)
        if (C[x]) {
          use(x, C[x]);
          this.feed(h, x, C[x]);
        }
      h.lit = lead.id;
      h.burn = {};
      const q = this.cooks(h);
      if (q) {
        const sk = lead.sk[q.r.as] ?? 0;
        lead.mem.hot.push({
          ref: h.ref,
          at: h.at,
          x: first(q.r),
          n: part(Object.values(q.r.to)[0], q.f),
          key: q.r.as,
          t: this.t,
          due: this.t + Math.round(span(q.r, q.f) * (1 + (1 - sk) * (this.pick(100, 43, lead.id) / 100 - 0.3) * 1.1)),
        });
      }
      return true;
    }
    const p = called(r),
      sk = lead.sk[r.as] ?? 0,
      others = Object.keys(h.hands)
        .map(Number)
        .filter((q) => q !== lead.id),
      ok =
        !hand ||
        this.pick(1000, 41, lead.id) / 1000 <
          clamp(1 - (r.hard ?? 0) * p15(1 - sk) + others.reduce((v, q) => v + (this.p[q].sk[r.as] ?? 0) * 0.3, 0), 0.1, 1);
    const again = !ok && r.again;
    for (const x in r.of) {
      if (again || r.keep) break;
      const n = part(r.of[x], f);
      w += X[x].d ? 0 : n * X[x].w;
      use(x, n);
    }
    const from = [...made],
      put = (x, n, by2, own) => {
        if (n > 0) {
          this.put(h.ref, x, [{ n, made: by2, at: h.at, own, day: this.t }], {
            how: x === SPOIL && !r.to?.[x] ? '망침' : '만듦',
            w: lead.id,
            x: p,
            of: used,
          });
          this.show(lead.id, x, n, '생김', h.ref, h.at);
        }
      },
      all = [...new Set([...from, lead.id, ...others])];
    let out = 0;
    if (ok) {
      const o = this.state(h);
      for (const x in r.to) {
        let n = part(r.to[x], f);
        if (r.slip && sk <= 0.7 && n > 1) {
          if (!out) n -= r.slip;
          else if (x === r.slipTo) n += r.slip;
        }
        out = out || n;
        put(x, n, all, lead.home);
      }
      if (KIND[h.kind] === 'lamp' && r.on) this.lamps[num(h.ref)] = true;
      else {
        for (const k in r.set) o[k] = r.set[k];
        if (r.set?.slack === 0) this.retie(h.ref);
        for (const k in r.add) o[k] = Math.max(0, Math.min(100, o[k] + r.add[k][0] + r.add[k][1] * sk));
      }
      const n = this.sets(h);
      if (n?.r.to)
        lead.mem.hot.push({
          ref: h.ref,
          at: h.at,
          x: first(n.r),
          n: part(Object.values(n.r.to)[0], n.f),
          key: n.r.as,
          t: this.t,
          due: this.t + Math.round(span(n.r, n.f)),
        });
    } else if (!r.on && !again) put(SPOIL, Math.round((w * 0.35) / X[SPOIL].w), []);
    /* 놓아둔 사람이 그사이 숨졌으면 시간과 불이 혼자 한 일이다 */ const e = {
      w: lead.dead ? 0 : lead.id,
      a: '바꿈',
      p,
      out: first(r),
      n: ok ? out || 1 : 0,
      ok,
      sk: +sk.toFixed(3),
    };
    if (others.length) e.by = others;
    if (!lead.tried?.[p] && !((PEOPLE[lead.id].sk[r.as] ?? 0) > 0)) e.first = true;
    if (from.length) e.made = all;
    (lead.tried ??= {})[p] = 1;
    this.emit(e, h);
    if (lead.dead) e.at = h.ref;
    else this.learn(lead, r, ok, sk, h.h0, e);
    if (HOMES[h.ref]) this.share(h.ref);
    for (const q of others) {
      const b = this.p[q],
        s2 = b.sk[r.as] ?? 0;
      b.sk[r.as] = s2 + (1 - s2) * 0.035 * (0.6 + sk);
      b.mem.watched[p] = (b.mem.watched[p] ?? 0) + 3;
      sway(lead, { w: q, a: '바꿈', d: [[P_(lead.id), '쓸모', 14]] }, this.t);
      M.rel(lead, q).kind = Math.min(4, (M.rel(lead, q).kind ?? 0) + 1);
      sway(b, { w: lead.id, a: '바꿈', d: [[P_(q), '마음', 9]] }, this.t);
      b.g.심심 = Math.max(0, b.g.심심 - 25);
      if (!M.kin(lead.id, q) || this.pick(3, 42, q) < 1) this.say(lead, { to: q, tone: '고마움', c: { a: '바꿈', w: q, p, help: true } }, 1);
    }
    h.hands = {};
    h.last = this.t - 9;
    return ok;
  }
  learn(me, r, ok, sk, h0, e) {
    const k = r.as;
    if (r.self) {
      me.mem.drilled = this.t;
      me.g.심심 = Math.max(0, me.g.심심 - 30);
    }
    if (d2(me, e.xz) < 81 && this.open(me, e.xz)) M.remember(me, e, this.t);
    delete e.xz;
    if (!mid(e.out)) M.practise(me, k, h0);
    {
      const q = ((me.done ??= {})[k] ??= { n: 0, d: -1 });
      if (q.d !== this.day) {
        q.d = this.day;
        q.n++;
      }
    }
    me.sk[k] = sk + (1 - sk) * (ok ? 0.05 : 0.09);
    me.worked = this.t;
    for (const q of this.p)
      if (q && q.home === me.home) {
        this.know(q);
        if (this.st[e.at]) q.mem.st[e.at] = { ...this.st[e.at] };
      }
    if (this.st[e.at]) me.mem.st[e.at] = { ...this.st[e.at] };
    if (!ok) {
      (me.mem.fail ??= {})[k] = this.t;
      me.g.심심 *= 0.7;
    }
  }
  // 사람이 없어도 흐르는 것: 불은 타고, 열을 받은 것은 익고, 지나치면 탄다. 물은 스민다
  matter() {
    this.drowns();
    for (const h of this.heaps) {
      const C = this.on(h),
        who = this.p[h.who],
        /* k 는 불이 하는 것(1)과 시간이 하는 것(0)을 따로 센다 */ go = (m, k, by) => {
          if (!m) return false;
          if (m.r.sun && this.sky === '비') return true;
          const G = ((h.slow ??= {})[k] ??= { i: -1, n: 0 });
          if (G.i !== m.i) {
            G.i = m.i;
            G.n = 0;
          }
          G.n += m.r.sun ? Math.min(1.3, DRYAIR[this.sky] ?? 0.6) * (1.15 - 0.75 * darkAt(this.h)) * airy(beside(h.at[0], h.at[2])) : 1;
          if (G.n >= span(m.r, m.f)) {
            h.slow = {};
            this.turn1(h, m, by, 0);
          }
          return true;
        };
      go(this.sets(h), 0, who);
      if (h.fire > 0 && WATER && this.sea?.live && this.sea.depth(cellAt(h.at[0], h.at[2])) > (hearth(h.ref).low ?? 0.2)) {
        this.dies(h, 1);
        this.log.push({ w: 0, a: '물길', s: '꺼짐', to: h.ref, at: h.ref, seen: [], t: this.t, i: this.base + this.log.length });
      } /* 물에 잠긴 불은 꺼진다 */
      if (h.fire > 0) {
        h.fire--;
        const out = this.douse(h, h.ref, h.at, h.hot0 ?? 3500);
        for (const x of FUELS)
          if (C[x]) {
            this.eat(h, x, C[x]);
            this.feed(h, x, C[x]);
          }
        if (out) this.dies(h, 1);
        else if (!(h.fire > 0)) this.dies(h, 0);
        if (!go(this.cooks({ ...h, fire: 1 }), 1, this.p[h.lit]))
          for (const x in C) if (X[x].burn && (h.burn[x] = (h.burn[x] ?? 0) + 1) >= X[x].burn) this.char(h, x, C[x]);
        for (const x in h.burn) if (!C[x]) delete h.burn[x];
      }
      h.off = !(h.fire > 0) && this.t - h.last > 20 && !Object.keys(C).length;
    }
    if (this.heaps.some((h) => h.off)) this.heaps = this.heaps.filter((h) => !h.off);
  }
  eat(h, x, n) {
    const S = this.bag(h.ref);
    for (const l of S[x] ?? [])
      if (l.at === h.at) {
        l.n = 0;
        this.ended(l, '탐', h.lit, x);
      }
    S[x] = S[x].filter((l) => l.n > 0);
    if (!S[x].length) delete S[x];
    void n;
  }
  // 때는 것마다 지닌 열만큼 오래 탄다
  feed(h, x, n) {
    const H = hearth(h.ref),
      k = fuelJ(x) / fuelJ(FUEL);
    h.fire = Math.round(h.fire + n * k * H.burn);
    h.hot0 = Math.round(fuelJ(FUEL) / (H.burn * 60));
    this.ash(h, n * k);
  }
  // 장작이 타면 재가 남는다. 화로의 재받이와 화덕 앞에 쌓인다
  ash(h, n) {
    const k = (this.soot[h.ref] = (this.soot[h.ref] ?? 0) + n * 0.5),
      m = Math.floor(k);
    if (m && X[FUEL].left) {
      this.soot[h.ref] = k - m;
      this.put(h.ref, X[FUEL].left, [{ n: m, made: [] }], { how: '타고 남음', x: FUEL });
      this.show(0, X[FUEL].left, m, '남김', h.ref, h.at);
    }
  }
  char(h, x, n) {
    this.eat(h, x, n);
    const ash = X[x].ash === undefined ? SPOIL : X[x].ash,
      k = Math.round((n * X[x].w * 0.5) / X[SPOIL].w),
      me = this.p[h.lit],
      w = makes(x);
    delete h.burn[x];
    if (ash && k) {
      this.put(h.ref, ash, [{ n: k, made: [], at: h.at, day: this.t }], { how: '탐', w: h.lit, x });
      this.show(me.id, ash, k, '생김', h.ref, h.at);
    }
    if (w) {
      const sk = me.sk[w.key] ?? 0,
        e = { w: me.dead ? 0 : me.id, a: '바꿈', p: w.name, out: x, n: 0, ok: false, sk: +sk.toFixed(3) };
      this.emit(e, h);
      if (me.dead) e.at = h.ref;
      else this.learn(me, w.r, false, sk, h.h0, e);
    }
  }
  // ---- 쉼: 눕기 · 앉기 · 서서 기다리기. til 은 기다리는 것(답, 불 위의 것)
  do_rest(me, s) {
    if (s.til === '답') {
      const w = me.wait;
      if (!w) return false;
      if (w.done !== undefined) {
        me.wait = null;
        return !!w.done;
      }
      if (this.t - w.t > 14) {
        me.wait = null;
        return false;
      }
      return;
    }
    if (s.at && me.at !== s.at && s.at !== null) return false;
    if (s.til) {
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
      const g = this.toward(me, [h.at], around(h.at, h.ref), '곁', s);
      if (g === false) return ((s.곁 = 0), undefined);
      return;
    }
    if (s.warm && !s.w1) {
      s.w1 = 1;
      const f = (this.lit ?? [])
        .filter((q) => q.h?.ref === me.at)
        .sort((a, b) => sq(a.at[0] - me.x) + sq(a.at[2] - me.z) - sq(b.at[0] - me.x) - sq(b.at[2] - me.z))[0];
      if (f) {
        let b = null,
          bs = 1e9;
        for (const r of [0.75, 0.95, 1.2, 1.5])
          for (const o of RING12) {
            const x = f.at[0] + o[0] * r,
              z = f.at[2] + o[1] * r;
            if (!free(x, z) || this.taken(me, x, z) || this.split(x, z, f.at[0], f.at[2])) continue;
            const v = r * 3 + Math.sqrt(sq(x - me.x) + sq(z - me.z)) * 0.2;
            if (v < bs) {
              bs = v;
              b = [x, z];
            }
          }
        s.to = 1;
        if (b && this.shift(me, b)) return;
      }
    }
    if (s.left === undefined) {
      const pots =
        s.relief && !s.off ? (me.at === me.home && HOMES[me.home] ? [local(HOMES[me.home], ...POTTY)] : me.at ? slots(me.at).A : []) : null;
      if (pots && !pots.length) s.off = 1;
      /* 앉을 데가 없으면 기다릴 것도 없다. 쪼그려 앉는다 */ if (s.relief && s.off && !s.sat) {
        s.sat = 1;
        const near = this.p.filter((q) => q && q !== me && !q.sleep && d2(q, me) < 200 && this.open(q, me));
        let b = null,
          bs = -1;
        for (const o of RING12)
          for (const R of [2, 4]) {
            const x = me.x + o[0] * R,
              z = me.z + o[1] * R;
            if (!clear(x, z, 0.2)) continue;
            const v = Math.min(99, ...near.map((q) => sq(q.x - x) + sq(q.z - z))) - R;
            if (v > bs) {
              bs = v;
              b = [x, z];
            }
          }
        if (b) {
          this.shift(me, this.stand(me, b));
          return;
        }
      }
      if (s.relief && !s.off) {
        s.to = 1;
        const A = pots ?? [];
        if (!A.some((q) => sq(q[0] - me.x) + sq(q[1] - me.z) < 0.02)) {
          const q = A.find((q) => !this.taken(me, ...q));
          if (q && !s.sat) {
            s.sat = 1;
            this.shift(me, [...q]);
            return;
          }
          s.sat = 0;
          if ((s.줄 = (s.줄 ?? 0) + 1) > 4 + 20 * (1 - me.t.성미) /* 성미가 급하면 오래 못 기다린다. 잠정 */) {
            if (me.gut < 70) return false;
            s.off = 1;
          }
          /* 더는 못 참으면 한데서 본다 */ return;
        }
      } // 앞사람이 나올 때까지 기다린다
      if (s.pose === '눕기' && me.at === me.home && HOMES[me.home] && !s.to) {
        s.to = 1;
        me.pose = null;
        if (this.shift(me, this.bed(me))) return;
      }
      if (s.nest && !s.to) {
        s.to = 1;
        me.pose = null;
        const b = this.bunk(me, s.at);
        if (!b) return false;
        if (this.shift(me, [b[0] - (b[2] ?? 0), b[1] - (b[3] ?? -1)])) return;
      }
      if (s.pose === '앉기' && me.at && !s.to) {
        s.to = 1;
        const S = slots(me.at);
        if (S.A.length && !S.A.some((q) => sq(q[0] - me.x) + sq(q[1] - me.z) < 0.02)) {
          const q = S.A.find((q) => !this.taken(me, ...q));
          if (q && this.shift(me, [...q])) return;
        }
      }
      me.pose = s.pose;
      const nest = s.nest ? this.bunk(me, s.at) : null,
        bed = !!nest || (s.pose === '눕기' && me.at === me.home && !!HOMES[me.home]);
      me.nest = nest ? s.at : null;
      s.left = s.n ?? 20;
      if (s.pose === '눕기') {
        me.inbed = false;
        if (!me.down) {
          me.sleep = 1;
          me.slept = this.t;
        }
        me.eating = 0;
        me.food = null;
        if (bed) {
          const b = nest ?? this.bed(me);
          me.inbed = !!nest || lying(b[0], b[1]);
          if (nest) {
            me.fx = nest[2] ?? 0;
            me.fz = nest[3] ?? -1;
          }
          me.x = b[0];
          me.z = b[1];
        }
        me.plan = [];
        me.crawl = 0;
        if (me.down) return;
      }
      if (s.pose !== '서기') {
        const e = { w: me.id, a: '쉼', pose: s.relief ? '볼일' : s.pose, bed };
        if (s.n) e.n = s.n;
        this.emit(e);
      }
      if (s.pose === '앉기' && SPOTS[me.at]?.see?.view) M.practise(me, me.at, this.h);
      if (s.pose === '눕기') return;
    }
    if (s.relief && s.left === 1) {
      me.gut = 0;
      const here = me.at ?? this.nearRef(me.x, me.z);
      if (me.mem.place[me.at]) {
        const P = me.mem.place[me.at];
        P.use.볼일 = 1;
        (P.did ??= {}).볼일 = (P.did.볼일 ?? 0) + 1;
      }
      if (DUNG) this.put(here, DUNG, [{ n: 1, made: [], ...(s.off || !me.at ? { P: [[me.x, 0.05, me.z, 1, 0]] } : {}) }]);
      if (DUNG) this.show(me.id, DUNG, 1, '남김', here, [me.x, 0.2, me.z]);
      if (me.at === me.home) this.share(me.home);
    }
    if (SPOTS[me.at]?.see?.view && this.h > 16.5 && this.h < 19.5) me.g.심심 = Math.max(0, me.g.심심 - 1.6);
    else me.g.심심 = Math.max(0, me.g.심심 - 0.25);
    if (--s.left <= 0) {
      if (s.tomb) {
        (me.mem.wept ??= {})[s.tomb] = this.t;
        me.grief = Math.max(0, me.grief - 25);
      }
      const k = me.plan[1];
      if (!(k && (k.a === '말' || (k.a === '쉼' && k.pose === s.pose)))) me.pose = null;
      return true;
    }
  }
  touch(me, q, how) {
    const o = this.p[q];
    this.emit({ w: me.id, a: '닿음', to: P_(q), how });
    if (how === 0) {
      M.rel(me, q).like = Math.min(100, M.rel(me, q).like + 0.8);
      if (!o.sleep && !o.doing && !o.eating && !o.path?.fake && M.playful(o, this.view(o, [])) && M.rel(o, me.id).like >= 0 && !this.over(o.x, o.z)) {
        this.set(o, { why: '심심', key: '놀이', whom: me.id, s: M.chaseBack(me.id) });
        me.plan.push({ a: '이동', to: me.home, away: P_(q), flee: 1, run: 1 });
        me.key = '놀이';
      }
      return;
    } // 잡힌 아이가 놀 마음이면 이번에는 그 아이가 쫓는다
    if (how === 1) {
      o.g.외로움 = Math.max(0, o.g.외로움 - 30);
      me.g.외로움 = Math.max(0, me.g.외로움 - 15);
      const r = me.mem.seen[q];
      if (r) r.visited = this.t;
    } else if (how >= 3) {
      this.blow3(me, o);
      me.mem.guilt = Math.min(2, me.mem.guilt + 0.35 * me.t.인정);
      o.g.피로 = Math.min(100, o.g.피로 + 5);
      if (this.pick(10, 51, me.id) < 3 + me.t.인정 * 7)
        me.mem.say.push({ to: q, tone: '사과', c: { a: '닿음', w: me.id, to: P_(q), how, t: this.t }, t: this.t + 200 });
    }
  }
  // 세게 밀치거나 친다. 쥔 것의 무게와 날이 그대로 닿는다
  blow3(me, o) {
    let E = 5 + M.strong(me) * 0.6,
      x = null;
    for (const k in me.hand) {
      const q = edge(k),
        w = X[k].w,
        v = 0.5 * (2.5 + w) * 9 * 0.35 * (1 + 6 * (q.edge ?? 0) + 5 * (q.tip ?? 0));
      if (w < 8 && X[k].firm !== 0 && MAT(k).dens > 500 && !X[k].h && !X[k].d && v > E) {
        E = v;
        x = k;
      }
    }
    this.harm(o, { 몸: E }, '맞음', x, me.id);
  }
  do_touch(me, s) {
    if (s.to === BELFRY) {
      if (me.at !== BELFRY) return false;
      if (this.t - this.rung < 120 || !still(ROPE[0], ROPE[2])) return false;
      {
        const g = this.toward(me, [ROPE], around(ROPE, BELFRY), '줄', s);
        if (g !== true) return g;
      }
      this.rung = this.t;
      this.emit({ w: me.id, a: '닿음', to: BELFRY, how: 2 });
      M.practise(me, BELFRY, this.h);
      for (const q of this.p)
        if (q && (!q.sleep || (this.h > 5.2 && this.pick(10, 52, q.id) < 3 + q.t.믿음 * 6))) {
          q.mem.bell = this.t;
          if (q.sleep && q.g.피로 < 38) this.wake(q);
          else if (!q.sleep && !q.doing && !q.path && !q.eating && !q.down) {
            q.plan = [];
            q.pose = null;
          }
        }
      return true;
    }
    const q = this.p[num(s.to)];
    if (d2(q, me) > (s.how ? 9 : 1.7) || !this.open(q, me)) return false;
    if (s.how && d2(q, me) > 1.1) {
      /* 안거나 밀치려면 팔이 닿는 데까지 간다 */ if ((s.곁 = (s.곁 ?? 0) + 1) > 5) return false;
      me.pose = null;
      if (this.shift(me, this.beside(me, q))) return;
    }
    this.touch(me, q.id, s.how);
    return true;
  }
  // ---- 말. 신에게, 어느 집의 누구에게든(to 가 집), 아는 사람에게. open 은 이야기를 여는 말
  // 가운데 제단에서 원자재를 빌면 그 자리에 생긴다. 이미 있으면 더 생기지 않는다. 함께 빈 사람이 많으면 하나 더 생긴다
  grace(me, x) {
    if (this.has(PLEA, x) >= 1 || !still(ALTAR[0], ALTAR[1])) return;
    const n = X[x].pray + (this.p.some((q) => q && q !== me && q.at === PLEA && q.plan.some((k) => k.a === '말' && k.to === '신')) ? 1 : 0);
    this.put(PLEA, x, [{ n, made: [] }], { how: '내림', w: me.id });
    this.show(me.id, x, n, '내림', PLEA, [ALTAR[0], 0.95, ALTAR[1]]);
    this.emit({ w: me.id, a: '바꿈', p: '내림', out: x, x, n, ok: true, sk: 1 });
    this.look(me);
    me.mem.awe = Math.min(1.5, me.mem.awe + 0.2);
  }
  do_say(me, s) {
    if (s.fetch && (me.mem.fetch ??= {})[s.fetch] !== this.t) me.mem.fetch[s.fetch] = this.t;
    if (s.to === '신') {
      const k = s.k,
        holy = !!SPOTS[me.at]?.use?.빔,
        e = annotate(me, { w: me.id, a: '말', to: '신', tone: k.tone, c: k.c, true: true });
      this.emit(e);
      me.said = { e, t: this.t };
      if (k.did) {
        k.did.told = true;
        me.mem.guilt *= 0.3;
      }
      if (k.c.s === '비' && k.tone === '부탁') me.mem.askedRain = this.t;
      if (k.thank) me.mem.askedRain = -1e9;
      me.g.신심 = Math.max(0, me.g.신심 - (holy ? 29 : 12));
      me.g.외로움 = Math.max(0, me.g.외로움 - 3);
      if (holy) {
        me.mem.awe *= 0.7;
        me.mem.guilt *= 0.78;
        me.mem.bell = -1e9;
        me.prayed = this.t;
      }
      if (me.at === PLEA) me.mem.begged = this.t;
      if (me.at === HERE && k.tone === '부탁') me.asks = k.c.x;
      if (me.at === PLEA && k.tone === '부탁' && X[k.c.x]?.pray) this.grace(me, k.c.x);
      return true;
    }
    if (s.to[0] === 'h') {
      if (me.at !== s.to) return false;
      const L = this.p
        .filter((q) => q && q.home === s.to && !q.sleep && !q.down && q.age > 13 && this.open(q, me) && d2(q, me) < 30)
        .sort((a, b) => M.rel(me, b.id).like - M.rel(me, a.id).like);
      if (!L.length) {
        me.mem.empty[s.to] = this.t;
        return false;
      }
      const q = L[0];
      if (!together(me.id, q.id)) {
        const w = about(me, q.id);
        if (!w.h) {
          w.h = s.to;
          me.mem.wv = (me.mem.wv ?? 0) + 1;
        }
      }
      const c = { ...s.c, w: q.id, to: P_(me.id) },
        y = s.c.give;
      if (y) {
        const n = Math.min(y.n, this.has(P_(me.id), y.x));
        if (n >= 1) c.give = { ...y, n };
        else delete c.give;
      }
      me.wait = { t: this.t, x: s.c.x };
      this.say(me, { to: q.id, tone: s.tone, c });
      return true;
    }
    const q = this.p[s.to];
    if (s.open) {
      if (q.sleep || d2(q, me) > 40 || !this.open(q, me)) {
        /* 와 보니 없거나 잔다. 한동안은 다시 오지 않는다 */ const K = me.mem.seen[s.to];
        (me.mem.nogo ??= {})[s.to] = this.t;
        if (K && K.at === me.at && !q.sleep) {
          K.at = null;
          K.x = undefined;
        }
        return false;
      }
      if (d2(q, me) > 3 && !q.path && !s.near) {
        s.near = 1;
        if (this.shift(me, this.beside(me, q))) return;
      }
      if (!me.chat && this.t - (me.met[s.to] ?? -1e9) > 60) this.chat(me, q);
      return true;
    }
    if (s.done) {
      if (q.sleep || d2(q, me) > 30 || !this.open(q, me)) {
        s.done.tried = this.t;
        return false;
      }
      if (me.mem.say.includes(s.done)) this.say(me, s);
      return true;
    }
    if (STREAM && q && !q.sleep && this.apart2(me, q) && d2(q, me) < 260 && this.open(q, me)) {
      this.say(me, s);
      return true;
    }
    if (!q || q.sleep || d2(q, me) > 16 || !this.open(q, me)) return s.tone === '달램' && q?.down ? (this.say(me, s), true) : s.tone === '부탁';
    this.say(me, s);
    return true;
  }
  // q가 me의 부탁을 들어준다: 하던 일 앞에 「꺼낸다 · 건넨다」를 끼워 넣는다
  grant(q, me, e, a) {
    if (me.wait) me.wait.t = this.t + 14;
    const k = e.c,
      id = P_(q.id),
      own = this.has(id, k.x),
      inn = this.nook(q) === q.home || q.at === q.home,
      side = this.t * 32 + q.id,
      more = { side, asker: me.id },
      n = Math.floor(Math.min(a.n, own + (inn ? this.avail(q, q.home, k.x) : 0)));
    if (n < 1) {
      if (me.wait) me.wait.done = false;
      return;
    }
    if (q.path) {
      q.path = null;
      if (q.plan[0]) {
        q.plan[0].on = undefined;
      }
      if (!q.at) q.at = this.where(q);
    }
    q.pose = null;
    const L = [];
    if (own < n) L.push({ a: '옮김', x: k.x, n: n - own, from: q.home, to: id, ...more });
    L.push({ a: '옮김', x: k.x, n, from: id, to: P_(me.id), re: e.i, swap: k.give, of: k.n, ...(k.mk ? { mk: k.mk } : {}), ...more });
    q.plan.splice(q.eating ? 1 : 0, 0, ...L);
  }
  // 부탁한 것이 건네졌다: 바꾸기로 했으면 맞바꿀 것을 주고, 아니면 빚으로 남는다
  answered(q, me, s, e) {
    if (me.wait) me.wait.done = !!e;
    if (!e) return;
    if (s.swap) {
      const y = Math.max(1, Math.round((s.swap.n * e.n) / s.of)),
        b = this.give(me, q, s.swap.x, y, { give: 1 });
      if (b) this.stow(q, s.swap.x, b.n);
    } else {
      const k = s.mk ? { x: s.mk, n: 1, mk: 1 } : { x: s.x, n: e.n };
      me.mem.owe.push({ to: q.id, ...k, t: this.t });
      q.mem.lent.push({ to: me.id, x: k.x, n: k.n, t: this.t });
    }
  }
  // 받은 것을 제집 자리에 갖다 둔다
  stow(q, x, n) {
    q.plan.push({ a: '옮김', x, n, from: P_(q.id), to: q.home });
    if (!q.why) q.why = '살림';
  }
  // ---- 입. 말은 몸이 하는 일과 함께 갈 수 있다
  say(me, k, wait = 0) {
    me.voice.push({ at: this.t + wait, k });
    if (me.voice.length > 4) me.voice.shift();
  }
  speak(me) {
    if (!me.voice.length || me.sleep || (me.down && me.sick > 75)) return;
    if (this.t - me.spokeAt < 3) return;
    const v = me.voice[0];
    if (v.at > this.t) return;
    me.voice.shift();
    const k = v.k,
      q = this.p[k.to];
    if (!q || q.sleep || d2(q, me) > 36 || !this.open(q, me)) {
      if (k.re !== undefined && q?.wait) q.wait.done = false;
      return;
    }
    this.utter(me, q, k);
  }
  utter(me, q, k) {
    const e = { w: me.id, a: '말', ...(STREAM && this.apart2(me, q) ? { far: 1 } : {}), to: q.id, tone: k.tone, c: k.c };
    if (k.c?.know) (me.mem.told ??= {})[q.id + k.c.know[0]] = +k.c.know[1];
    if (k.re !== undefined) e.re = k.re;
    if (k.src !== undefined) e.src = k.src;
    if (k.hop) e.hop = k.hop;
    e.true = !k.lie && this.real(k.c);
    if (k.lie) e.lie = true;
    const nl = [spoken(k.c)].find((r) => SPOTS[r] && !SPOTS[r].name);
    if (nl && me.mem.place[nl]) {
      const P = me.mem.place[nl];
      if (!P.nm) {
        P.nm = coin(P, me);
        this.knew(me, '이름', nl, { nm: P.nm });
      }
      e.nm = P.nm;
      const S = (P.said ??= {});
      S[P.nm] = (S[P.nm] ?? 0) + 0.7;
    }
    annotate(me, e);
    if (k.c.at === '?' && k.c.x) me.mem.quest = k.c.x;
    else if (k.c.s === '목마름' && k.c.w === me.id && !together(me.id, q.id)) me.mem.quest = M.drinks(me)[0];
    const fed = q.mem.tried[k.c.x];
    this.emit(e);
    this.names(me, q, e);
    const T0 = k.c.ill && q.mem.tried[k.c.x]?.ill;
    me.said = { e, t: this.t };
    me.spokeAt = this.t;
    q.spokeAt = Math.max(q.spokeAt, this.t);
    M.spoke(me, q.id, k);
    for (const p of [me, q]) p.g.외로움 = Math.max(0, p.g.외로움 - 7);
    me.mem.seen[q.id] ??= { t: this.t };
    me.mem.seen[q.id].met = this.t;
    if (!together(me.id, q.id))
      for (const p of [me, q])
        if (p.key !== '놀이') {
          p.hold = this.t + 5;
        }
    /* 낯선 사이는 걸음을 멈추고 마주 본다 */ if (!me.path && !q.path) {
      this.turn(me, q);
      if (!q.doing) this.turn(q, me);
    }
    if (k.tone === '승낙' && k.grant) this.grant(me, q, k.grant.e, k.grant.a);
    else if (k.tone === '승낙' && k.c.a === '옮김' && k.c.from && q.wait) {
      /* 거기 가서 가져가라고 한다 */ q.wait.done = true;
      q.mem.owe.push({ to: me.id, x: k.c.mk ?? k.c.x, n: k.c.mk ? 1 : k.c.n, t: this.t, ...(k.c.mk ? { mk: 1 } : {}) });
      me.mem.lent.push({ to: q.id, x: k.c.mk ?? k.c.x, n: k.c.mk ? 1 : k.c.n, t: this.t });
    }
    if (k.tone === '거절' && q.wait) q.wait.done = false;
    if (k.join && !me.doing && !me.sleep)
      this.set(me, {
        why: '함께',
        s: [
          { a: '이동', to: k.join.to, with: k.join.with },
          { a: '쉼', pose: '앉기', at: k.join.to, n: 40 },
        ],
      });
    if (k.tone === '나무람') {
      me.shun = this.t - 180;
      M.rel(me, q.id).sore *= 0.7;
      if (this.pick(10, 71, me.id) < 2 + me.t.인정 * 5 && !k.c.sure && !k.c.took)
        me.mem.say.push({ to: q.id, tone: '사과', c: { s: '너무함', w: me.id }, t: this.t + 300 });
    }
    if (k.tone === '부탁' && k.c.a === '옮김') {
      const a = M.answer(q, e, this.view(q));
      this.say(
        q,
        {
          to: me.id,
          tone: a.yes ? '승낙' : '거절',
          c: a.none ? { ...k.c, none: true } : a.yes && a.n < k.c.n ? { ...k.c, n: a.n } : k.c,
          re: e.i,
          grant: a.yes && !(k.c.from && k.c.from !== q.home) ? { e, a } : null,
        },
        3,
      );
      if (a.yes) (q.mem.let ??= {})[me.id] = { x: k.c.x, t: this.t };
      return;
    }
    let r = M.hear(q, e, this.view(q));
    if (WATER && k.c.a === '물길' && k.c.s === '보냄' && k.c.w === q.id && k.tone === '나무람') this.told2(q, k.c, me.id);
    if (
      STREAM &&
      k.c.a === '물길' &&
      k.c.s === '막음' &&
      k.c.w === q.id &&
      k.tone === '나무람' &&
      0.55 * q.t.인정 + 0.3 * q.t.정직 + M.rel(q, me.id).like / 260 - 0.3 * q.t.성미 > 0.4
    ) {
      (q.mem.craft ??= {}).vent = 1;
      const k2 = q.mem.deep?.k;
      if (k2) {
        irk(q, k2, 3, this.t, 0);
        this.repic(k2);
      }
    }
    if (q.mem.lost2) {
      const o = q.mem.lost2;
      delete q.mem.lost2;
      this.accuse(q, o.x, o.n);
    }
    if (JOIN && k.c.irk && isSpan(k.c.irk)) {
      this.heardDeep(q, k.c.irk);
      if (k.c.s === '받쳐야 함') this.takes(q, k.c);
      if (k.c.s === '터야 함') {
        (q.mem.craft ??= {}).vent = 1;
        this.repic(k.c.irk);
      }
      k.c.irk = q.mem.deep?.k ?? k.c.irk;
    }
    if (JOIN && k.c.irk) {
      if (!isSite(k.c.irk)) irk(q, k.c.irk, 0.9, this.t, 0);
      else if (q.home === me.home && this.agree(q, k.c.irk, me)) {
        irk(q, k.c.irk, 5, this.t, 0);
      }
      r ??= {
        to: me.id,
        tone: '알림',
        c: {
          s: isSpan(k.c.irk)
            ? k.c.s !== '물에 막힘'
              ? '그러자'
              : (q.mem.irk[k.c.irk]?.n ?? 0) > 1.6
                ? '놓자'
                : '저런'
            : (q.mem.irk[k.c.irk]?.n ?? 0) > 1.6
              ? k.c.irk[0] === '~'
                ? '파야겠어'
                : '나도막힘'
              : k.c.irk?.[0] === 'n'
                ? '함께짓자'
                : '저런',
          w: me.id,
        },
      };
    }
    if (k.c.at && k.c.x && !fed && q.mem.tried[k.c.x]) {
      this.knew(q, '써도 된다고 들음', k.c.x, { of: me.id });
      if (q.hunt && !q.eating) {
        this.stop(q);
        q.hunt = undefined;
        q.hold = 0;
      }
    }
    if (k.c.s === '묵음' && k.tone === '승낙') this.lodge(me, k.c.at);
    if (k.c.a === '떨어짐' && k.c.how === '무게') this.holds(q, k.c.to, k.c.x, '무게', 0, me.id, true);
    if (k.c.ill && !T0 && q.mem.tried[k.c.x]?.ill) {
      this.knew(q, '앓는다고 들음', k.c.x, { of: me.id });
      this.spit(q, k.c.x);
    }
    {
      const ref = [spoken(k.c)].find((r) => SPOTS[r]);
      if (ref) {
        if (!q.mem.place[ref]) {
          M.meet(q, ref, SPOTS[ref]);
          this.knew(q, '있다고 들음', ref, { of: me.id });
        }
        const P = q.mem.place[ref];
        if (!P.nm && SPOTS[ref].name && placeNm(q, ref) === null && placeNm(me, ref) !== null) {
          P.nm = SPOTS[ref].name;
          this.knew(q, '이름 들음', ref, { of: me.id, nm: P.nm });
        }
        if (e.nm) {
          const S = (P.said ??= {});
          S[e.nm] = (S[e.nm] ?? 0) + 1;
          if (!P.nm || S[e.nm] > (S[P.nm] ?? 0) + 0.5) {
            const was = P.nm;
            P.nm = e.nm;
            if (was !== e.nm) this.knew(q, '이름 들음', ref, { of: me.id, nm: e.nm });
          }
        }
      }
    }
    if (r) this.say(q, { ...r, re: e.i, join: r.go ?? undefined }, 3);
    if (k.tone === '알림' && k.c.not && k.c.sly !== undefined && e.true === false) {
      const o = q.mem.ev.find((v) => v.e.sly && v.e.w === me.id && !v.src);
      if (o) {
        q.mem.liar[me.id] = (q.mem.liar[me.id] ?? 0) + 0.6;
        sway(q, { w: me.id, a: '말', d: [[P_(q.id), '마음', -18]] }, this.t);
      }
    }
  }
  // 말 속의 이름을 곁에서 들은 사람이 익힌다. 부르는 소리와 제 이름을 대는 말은 얼굴에 붙고, 이야기 속의 이름은 이름으로만 남는다
  names(me, q, e) {
    const L = [q, ...(e.seen ?? []).map((i) => this.p[i])],
      c = e.c,
      t = this.t;
    for (const o of new Set(L)) {
      const learn = (who) => {
        if (o.id === who || named(o, who)) return;
        const how = M.learnName(o, who, t);
        if (how) this.knew(o, how, null, { of: who, by: me.id });
      };
      if (e.hey) learn(q.id);
      if ((c.s === '이름' || c.s === '나야') && c.w === me.id) learn(me.id);
      for (const w of namesIn(e))
        if (w !== o.id && !named(o, w)) {
          const a = about(o, w);
          if (!a.hn) {
            a.hn = t;
            this.knew(o, '이름만 들음', null, { of: w });
          }
        }
      for (const x of itemsIn(e))
        if (!nameX(o, x)) {
          const there = [me, q, o].some((p) => M.n0(p.hand[x])) || (me.at && this.has(me.at, x) >= 1) || e.re !== undefined || c.name;
          if (there && (o.mem.tried[x] || o.mem.odd?.[x] || there)) {
            (o.mem.nx ??= {})[x] = t;
            this.knew(o, '물건 이름', x, { of: me.id });
          }
        }
    }
  }
  turn(a, b) {
    const dx = b.x - a.x,
      dz = b.z - a.z,
      d = Math.sqrt(dx * dx + dz * dz) || 1;
    a.fx = dx / d;
    a.fz = dz / d;
  }
  // 말한 것이 사실인가. 사람들은 모르고, 보는 쪽만 안다
  real(c) {
    if (c.a === '말') return this.real(c.c);
    if (c.ill) return !!X[c.x].ill;
    if (c.a === '옮김' && c.sly) {
      const yes =
        c.i !== undefined ? this.facts[c.i]?.w === c.w && !c.big : !c.w || this.thefts.some((d) => d.w === c.w && d.own === c.own && d.x === c.x);
      return c.not ? !yes : yes;
    }
    if (c.a === '떨어짐' && c.miss) {
      const yes = !c.w || (this.breaks ?? []).some((d) => d.w === c.w && d.x === c.x && d.at === c.to);
      return c.not ? !yes : yes;
    }
    if (c.i !== undefined && this.facts[c.i]?.a === c.a) {
      const o = this.facts[c.i];
      return o.w === c.w && !c.big && (o.s === undefined || o.s === c.s);
    }
    if (!c.a && c.x && c.at && c.at !== '?' && !c.low) return this.has(c.at, c.x) >= 1;
    if (c.s === '앓음' && c.w) return this.p[c.w].sick > 20;
    return true;
  }
  chat(me, q) {
    if (me.chat || q.chat || me.key === '놀이' || q.key === '놀이') return;
    const C = { a: me.id, b: q.id, turn: me.id, left: 2 + this.pick(3, 81, me.id) + Math.round((me.t.말수 + q.t.말수) * 1.2), next: this.t, dud: 0 };
    me.chat = q.chat = C;
    me.met[q.id] = q.met[me.id] = this.t;
  }
  talks() {
    const t = this.t;
    for (const me of this.p) {
      if (!me || me.away) continue;
      const C = me.chat;
      if (C) {
        if (this.p[C.a].chat !== C || this.p[C.b].chat !== C) {
          me.chat = null;
          continue;
        }
        /* 상대가 먼저 떠났으면 이야기는 끝난 것이다 */ if (C.a !== me.id) continue;
        const a = this.p[C.a],
          b = this.p[C.b],
          end = () => {
            a.chat = b.chat = null;
            a.met[b.id] = b.met[a.id] = t;
          };
        if (a.sleep || b.sleep || a.down || b.down || d2(a, b) > 30 || !this.open(a, b) || C.left <= 0 || C.dud > 1) {
          end();
          continue;
        }
        if (t < C.next || a.voice.length || b.voice.length) continue;
        const s = this.p[C.turn],
          o = this.p[C.turn === C.a ? C.b : C.a],
          k = M.topic(s, o.id, this.view(s), true);
        C.turn = o.id;
        C.left--;
        if (!k) {
          C.dud++;
          continue;
        }
        C.dud = 0;
        C.next = t + 3;
        this.utter(s, o, { to: o.id, ...k });
        continue;
      }
      if (
        (t + me.id) % 6 ||
        me.sleep ||
        me.down ||
        me.key === '놀이' ||
        me.asks ||
        me.path ||
        me.voice.length ||
        (this.view(me).late && me.why !== '할 말')
      )
        continue;
      for (const q of this.p) {
        if (!q || q === me || q.sleep || q.down || q.chat || q.asks || q.key === '놀이' || q.path || d2(q, me) > 16 || !this.open(q, me)) continue;
        const due = me.mem.say.some((s) => s.to === q.id),
          r = M.rel(me, q.id),
          gap = t - (me.met[q.id] ?? -1e9);
        if (due ? gap < 8 : gap < (M.kin(me.id, q.id) ? 260 : 150) || r.like < -5) continue;
        if (due || this.pick(100, 82, me.id) < 1 + me.t.말수 * 4 + me.g.외로움 * 0.22 + r.like * 0.02 + (named(me, q.id) ? 0 : 3 + 4 * me.t.말수)) {
          this.chat(me, q);
          break;
        }
      }
    }
  }
  // ---- 보관과 되돌리기: 기록은 따로 둔다
  save() {
    const { log, trail, shown, watched, moves, stirred, hands, sea, leanB, prL, prT, prN, hiL, hiT, hiN, ...o } = this;
    void leanB;
    void prL;
    void prT;
    void prN;
    void hiL;
    void hiT;
    void hiN;
    return pack({ ...o, ...(sea ? { sea: sea.pack() } : {}), base: this.base + log.length });
  }
  static load(str) {
    const w = Object.create(World.prototype);
    Object.assign(w, unpack(str));
    if (w.sea) w.sea = Pool.from(w.sea);
    for (const p of w.p)
      for (const k in p?.mem.irk ?? {})
        if (isSite(k)) siteOf(k);
        else if (isSpan(k)) spotOf(k);
    for (const k in w.store) if (isSpan(k)) spotOf(k);
    for (const p of w.p) for (const k in p?.mem.pic ?? {}) if (isSpan(k)) spotOf(k);
    if (w.far) Object.setPrototypeOf(w.far, Field.prototype);
    w.log = [];
    w.trail = {};
    w.shown = [];
    recut(w);
    return w;
  }
  // 오래된 기록을 앞에서 덜어 낸다(번호는 그대로 이어진다)
  trim(n) {
    const k = this.log.length - n;
    if (k > 0) {
      this.log.splice(0, k);
      this.base += k;
    }
  }
}
const spoken = (c) => (c.a === '이동' ? c.to : c.a ? null : c.at); // 말에 정말 나오는 자리
const made = (x) => makes(x)?.name,
  t0 = (t, k) => t % k === 0;
void FAMILY;

// 같은 것을 가리키는 것끼리 이어진 채로 글자로 옮긴다
export function pack(o) {
  const id = new Map(),
    L = [];
  const go = (v) => {
    if (v === undefined) return -1;
    if (v === null || typeof v !== 'object') return L.push(v === -Infinity || Number.isNaN(v) ? null : v) - 1;
    if (id.has(v)) return id.get(v);
    const i = L.push(0) - 1;
    id.set(v, i);
    L[i] = Array.isArray(v)
      ? [0, ...v.map(go)]
      : Object.fromEntries(
          Object.entries(v)
            .filter(([, q]) => q !== undefined)
            .map(([k, q]) => [k, go(q)]),
        );
    return i;
  };
  go(o);
  return JSON.stringify(L);
}
export function unpack(str) {
  const L = typeof str === 'string' ? JSON.parse(str) : str,
    M2 = new Array(L.length),
    go = (i) => {
      if (i === -1) return undefined;
      const v = L[i];
      if (v === null || typeof v !== 'object') return v;
      if (M2[i]) return M2[i];
      if (Array.isArray(v)) {
        const a = (M2[i] = []);
        for (let k = 1; k < v.length; k++) a.push(go(v[k]));
        return a;
      }
      const o = (M2[i] = {});
      for (const k in v) o[k] = go(v[k]);
      return o;
    };
  return go(0);
}
const sqrt3 = Math.sqrt,
  NH = Object.keys(HOMES).length;
/* 등은 집 다음에 적혀 있다 */ const roofOf = (W, h) => ({
  get leak() {
    return W.leakOf(h);
  },
  set leak(v) {
    W.roofs(h, v);
  },
});
for (const m of [
  Stood,
  Shelter,
  Grown,
  Give,
  Rest,
  Place,
  Hurt,
  Heat,
  Body3,
  Sense,
  ...(JOIN ? [Raise] : []),
  ...(WATER ? [Flow] : []),
  ...(STREAM ? [Stream] : []),
  ...(JOIN ? [Span, Push] : []),
])
  for (const k in m) {
    if (k in World.prototype && !(m === Span && ['ruins', 'agree'].includes(k))) throw Error(`이름이 겹친다: ${k}`);
    World.prototype[k] = m[k];
  }
