// 떨어진 것이 사람에게 닿을 때. 아는 것은 몸의 크기와, 부딪힌 세기(J)와, 얹힌 무게뿐이다. 집이 무너졌는지 단지가 떨어졌는지는 모른다
// 다침 → 깔림 → 들어내기 → 업어 옮기기 → 낫거나 숨지기 → 묻기. 업고 돌보고 그리워하는 것은 앓는 사람에게 하던 것 그대로다
import { bid } from './said.js';
import { sit, HOW } from './limbs.js';
import { STUFF as X, WATER, HOMES, SPOTS, GROUND, PEOPLE } from './land.js';
import { rot, makeBody } from './phys.js';
import { cellAt, midAt, GRID } from './wet.js';
import { clear, sq } from './solid.js';
import { roadAt, GATE } from './nav.js';
import * as M from './mind.js';
import { order, spent } from './order.js';
import { TOUGH, FATAL, DOWN, dent, pile, vital, illOf } from './harm.js';
const sqrt = Math.sqrt,
  abs = Math.abs,
  r3 = (v) => Math.round(v * 1000) / 1000,
  U = 100000,
  { land, slow = () => false } = GROUND;
// SOFT 단단하지 않은 것은 눌리면서 힘을 삼킨다. FELL 이만큼 맞으면 넘어진다, GRAVE 내버려 두면 나빠지는 만큼. 모두 잠정
const SOFT = 0.3,
  NOTE = 0.15,
  GRAVE = 0.7,
  HEAVE = 2.2,
  DEEP = 36000; /* 누운 몸이 덮일 만큼의 깊이(0.01mm). 잠정 */
export const tall = (q) => Math.min((PEOPLE[q.id] ?? q).sex === 'f' ? 1.6 : 1.7, 0.78 + 0.06 * q.age),
  flat = (q) => !!(q.sleep || q.down);
export const Hurt = {
  // 사람의 몸을 네모 셋으로 본다: 머리, 몸통, 다리. 누운 사람은 바라보던 쪽으로 발을 뻗고 있다
  frameOf(q, ref) {
    if (q.kind) {
      const y = this.soilY(q.x, q.z);
      return [{ who: 'b' + q.id, part: '몸', p: [q.x, y + 0.14, q.z], h: [0.1, 0.14, 0.14], c: 1, s: 0, mu: 0.8 }];
    }
    const y = this.footY(q),
      n = sqrt(sq(q.fx ?? 0) + sq(q.fz ?? 1)) || 1,
      s = (q.fx ?? 0) / n,
      c = (q.fz ?? 1) / n,
      H = tall(q),
      at = (v, u) => [q.x + s * v, u, q.z + c * v],
      box = (part, p, h) => ({ who: q.id, part, p, h, c, s, mu: 0.8 });
    if (flat(q)) {
      const b = y + (q.nest ? 0.12 : 0);
      return [
        box('머리', at(-0.42 * H, b + 0.1), [0.09, 0.1, 0.11]),
        box('몸', at(-0.16 * H, b + 0.11), [0.21, 0.11, 0.18 * H]),
        box('다리', at(0.24 * H, b + 0.08), [0.15, 0.08, 0.22 * H]),
      ];
    }
    const sit = this.sits(q) ? 0.4 : 0;
    return [
      box('머리', at(0, y + H - sit - 0.12), [0.09, 0.12, 0.1]),
      box('몸', at(0, y + 0.68 * H - sit), [0.21, 0.17 * H, 0.12]),
      box('다리', at(0, y + 0.25 * H - sit * 0.5), [0.14, 0.25 * H - sit * 0.5, 0.1]),
    ];
  },
  // 무너지는 것 밑과 곁에 누가 있나. 가벼운 것은 따지지 않는다
  under3(ref, L) {
    if (!L.some((o) => o.b.w > 0.4)) return [];
    return [...this.p, ...(this.beasts ?? []).filter((b) => !b.in && !b.dead)].filter(
      (q) => q && !q.away && !q.carried && L.some((o) => sq(o.p[0] - q.x) + sq(o.p[2] - q.z) < sq(1.3 + Math.max(o.b.size[0], o.b.size[2] ?? 0))),
    );
  },
  // 맞은 자리마다 상처가 된다. 여러 번 맞으면 겹친다. 넘어진 사람이 있으면 참
  struck(f, UL, ref, how) {
    const T = {};
    for (const h of f.hits ?? []) {
      if (h.k || h.g) continue;
      if (typeof h.who === 'string') {
        this.bruise(
          this.beasts.find((b) => 'b' + b.id === h.who),
          h.e * (X[UL[h.i].x].firm ? 1 : SOFT),
          how,
          UL[h.i].x,
        );
        continue;
      }
      const o = UL[h.i],
        x = o.x,
        E = h.e * (X[x].firm ? 1 : SOFT);
      let k = h.part;
      const side = h.a < 0 ? '왼' : '오른';
      if (k === '다리') k = side + '다리';
      else if (k === '몸' && abs(h.a) > 0.17) k = side + '팔';
      const P = (T[h.who] ??= {}),
        q = (P[k] ??= { no: 1, e: 0, x });
      q.no *= TOUGH[k] / (TOUGH[k] + E);
      if (E > q.e) {
        q.e = E;
        q.x = x;
      }
    }
    let fell = false;
    for (const id in T) {
      const me = this.p[id],
        was = flat(me);
      if (me.dead) continue;
      const S = Object.fromEntries(Object.entries(T[id]).map(([k, o]) => [k, 1 - o.no])),
        x = Object.values(T[id]).sort((a, b) => b.e - a.e)[0];
      this.wounds(me, S, how, x.x, Math.round(x.e));
      if (!was && flat(me)) fell = true;
      else if (!me.dead && x.e > 60) this.lets(me); /* 세게 맞으면 든 것을 놓친다 */
    }
    return fell;
  },
  // 부위마다 받은 세기(J)를 상한 만큼으로 바꾼다. 떨어졌든 맞았든 찔렸든 같다
  harm(me, E, how, x, by) {
    const S = {};
    let top = 0;
    for (const k in E)
      if (E[k] > 0) {
        S[k] = dent(k, E[k]);
        top = Math.max(top, E[k]);
      }
    this.wounds(me, S, how, x, Math.round(top), by);
  },
  // 상한 만큼(0~1)이 상처와 앓음이 된다
  wounds(me, S, how, x, J, by) {
    if (me.dead) return;
    const L = Object.entries(S)
      .filter((o) => o[1] > NOTE)
      .sort((a, b) => b[1] - a[1]);
    if (!L.length) {
      if (me.sleep) this.wake(me);
      return;
    }
    const W = (me.wound ??= {});
    for (const [k, v] of L) W[k] = pile(W[k], v);
    const [k, v] = L[0];
    this.stop(me);
    if (me.sleep) this.wake(me);
    me.chat = null;
    me.hurt = this.t;
    me.scar = [...new Set([...(me.scar ?? []), ...L.filter((q) => q[1] > 0.5).map((q) => q[0])])];
    const sick = Math.max(me.sick, illOf(W)),
      was = me.sick;
    me.sick = sick;
    this.hap(me, '다침', { part: k, ...(x ? { x } : {}), J, n: L.length, how, deep: v > 0.5 ? 1 : 0, ...(by ? { by } : {}) }, was);
    if (vital(W) > FATAL) this.die(me, x, k);
    else if (me.sick > DOWN && !me.down) this.drop2(me);
  },
  // 몸에 일어난 일. 앞뒤가 얼마나 달라졌는지를 함께 남긴다
  hap(me, s, more, was) {
    const o = (this.bodies ??= {})[me.id] ?? { sick: 0, wet: 0 },
      v = Math.round((was ?? o.sick) - me.sick - Math.max(0, me.wet - o.wet) * 0.25 - (me.pin ? 30 : 0));
    this.bodies[me.id] = { sick: me.sick, wet: me.wet };
    return this.emit({ w: me.id, a: '몸', s, ...more, d: [['p' + me.id, '몸', s === '숨짐' ? -100 : v]] });
  },
  // 뜨거워서 덴다. 아프면 자다가도 깨어 물러난다
  scorch(me, q, f) {
    const free2 = !me.sleep && !me.down && !me.pin && !me.carried,
      k = ((q - 2000) / 1000) * (free2 ? 0.25 : 1);
    /* 깨어 있고 움직일 수 있으면 뜨거운 데서 몇 초 만에 몸을 뺀다. 한 분을 다 데지 않는다. 잠정 */ me.singe = Math.min(200, (me.singe ?? 0) + k);
    if (me.sleep) this.wake(me);
    if (me.singe > 6 && !(me.burnt > this.t - 3)) {
      me.burnt = this.t;
      const S = { 몸: 1 - 40 / (40 + me.singe), [this.dice3(me, 3) % 2 ? '왼팔' : '오른팔']: 1 - 22 / (22 + me.singe) };
      me.singe = 0;
      this.wounds(me, S, '뎀', f?.b?.x ?? null, Math.round(q / 100), f?.who);
      if (me.dead) return;
    }
    if (me.down || me.carried || me.pin || (me.shy2 ?? -1e9) > this.t - 2) return;
    me.shy2 = this.t;
    const at = f.at,
      sp = this.nook(me);
    if (GATE[sp] && (f.b?.home === sp || q > 8000)) {
      this.set(me, {
        why: '불길',
        v: 99,
        s: [{ a: '이동', xz: this.stand(me, [GATE[sp][0] + (GATE[sp][0] - at[0]) * 0.6, GATE[sp][1] + (GATE[sp][1] - at[2]) * 0.6]) }],
      });
      return;
    }
    const dx = me.x - at[0],
      dz = me.z - at[2],
      d = sqrt(sq(dx) + sq(dz)) || 0.3,
      far = Math.min(6, 1.4 + sqrt(f.P / 4000));
    this.set(me, { why: '불길', v: 99, s: [{ a: '이동', xz: this.stand(me, [at[0] + (dx / d) * far, at[2] + (dz / d) * far]) }] });
  },
  // 쓰러진다. 쓰러진 자리에 그대로 눕는다
  drop2(me) {
    this.stop(me);
    this.lets(me);
    if (me.sleep) this.wake(me);
    me.down = true;
    me.pose = '눕기';
    me.sleep = 0;
    me.nest = null;
    me.inbed = false;
    me.crawl = 0;
    this.hap(me, '쓰러짐', { down: 1 });
    me.hurt = this.t;
  },
  // 위에 얹힌 것들. 가운데 무거운 것이 하나라도 있으면 몸을 빼지 못한다
  weight(q) {
    const ref = q.pin;
    if (!ref || !this.store[ref]) return [];
    const B = this.frameOf(q, ref),
      O = [];
    for (const o of this.things(ref)) {
      if (o.b.w < 0.4) continue;
      const b = makeBody('', o.b, o.p.slice(0, 3), o.p.length > 5 ? o.p.slice(3) : [0, 0, 0, 1]);
      if (o.p.length <= 5) {
        const w = sqrt(Math.max(0, (1 + o.p[3]) / 2));
        b.q = w < 0.01 ? [0, 1, 0, 0] : [0, o.p[4] / (2 * w), 0, w];
      }
      if (sq(o.p[0] - q.x) + sq(o.p[2] - q.z) > sq(b.R + 1.3)) continue;
      let on = 0;
      for (const s of b.S) {
        const r = rot(b.q, s),
          x = b.p[0] + r[0],
          y = b.p[1] + r[1],
          z = b.p[2] + r[2];
        for (const k of B) {
          const dx = x - k.p[0],
            dz = z - k.p[2],
            u = abs(dx * k.c - dz * k.s) - k.h[0],
            v = abs(dx * k.s + dz * k.c) - k.h[2],
            h = y - k.p[1];
          if (u < s[3] + 0.04 && v < s[3] + 0.04 && h > 0 && h < k.h[1] + s[3] + 0.6) on = 1;
        }
      }
      if (on) O.push({ ...o, top: o.p[1] });
    }
    /* 가벼운 것은 털고 일어난다. 제 무게의 열에 하나쯤부터 버겁다. 잠정 */ if (
      O.reduce((n, o) => n + o.b.w, 0) < (q.kind ? 0.3 : 0.1 * this.heft(q))
    )
      return [];
    return O.sort((a, b) => b.top - a.top);
  },
  // 하나를 들어 곁에 내려놓는다. 남은 것은 다시 가라앉는다. 물건은 사라지지 않고 옮겨질 뿐이다
  heave(q, o, by) {
    const ref = q.pin,
      n = sqrt(sq(q.fx ?? 0) + sq(q.fz ?? 1)) || 1,
      s = (q.fx ?? 0) / n,
      c = (q.fz ?? 1) / n,
      h = o.b.form === 'ball' ? o.b.size[0] : (o.b.size[1] ?? o.b.size[0]),
      sd = [1, -1].sort(
        (a, b) => (clear(q.x + c * b * 0.95, q.z - s * b * 0.95, 0.1) ? 1 : 0) - (clear(q.x + c * a * 0.95, q.z - s * a * 0.95, 0.1) ? 1 : 0),
      )[0];
    let d = 0.75 + (o.b.size[2] ?? 0.1);
    for (let i = 0; i < 8; i++, d += 0.16) {
      const x = q.x + c * sd * d,
        z = q.z - s * sd * d;
      if (!this.things(ref).some((v) => v.l !== o.l && sq(v.p[0] - x) + sq(v.p[2] - z) < 0.03)) break;
    }
    const x = r3(q.x + c * sd * d),
      z = r3(q.z - s * sd * d);
    o.l.P[o.i] = [x, r3(this.soilY(x, z) + h), z, r3(s), r3(c)];
    if (o.l.at) o.l.at = [x, 0.05, z];
    if (by) this.emit({ w: by.id, a: '몸', s: '들어냄', of: q.id, x: o.x, d: [['p' + q.id, '몸', Math.round(8 + Math.min(30, X[o.x].w))]] });
    const L = this.weight(q);
    if (L.length) {
      this.quiet = 1;
      this.tumble(
        ref,
        L.map((k) => ({ x: k.x, l: k.l, i: k.i, p: k.p, b: k.b })),
        { how: '들어냄', w: by?.id ?? 0 },
      );
      this.quiet = 0;
    }
    if (!this.weight(q).length) {
      q.pin = null;
      q.freed = this.t;
    }
  },
  // 1분마다: 얹힌 것을 스스로 밀어 내거나, 못 밀면 소리쳐 부른다
  pinned(me) {
    if (!me.pin) return false;
    const L = this.weight(me);
    if (!L.length) {
      me.pin = null;
      return false;
    }
    if (me.dead) return true;
    const o = L[0],
      can = !me.down && X[o.x].w * 0.5 <= HEAVE * M.strong(me);
    me.path = null;
    if (can) {
      if ((me.tug = (me.tug ?? 0) + 1) > 1 + X[o.x].w / 5) {
        me.tug = 0;
        this.heave(me, o, me);
      }
      return true;
    }
    if (!(me.cry > this.t - 25) && me.sick < 90) {
      me.cry = this.t;
      const near = this.p.filter(
        (q) => q && q !== me && !q.away && !q.dead && !q.down && sq(q.x - me.x) + sq(q.z - me.z) < (this.open(q, me) ? 700 : 400),
      );
      /* 벽 너머에서는 덜 들린다 */ this.emit({ w: me.id, a: '몸', s: '부름', x: o.x });
      for (const q of near) {
        if (q.sleep) {
          if (this.dice(210 + q.id) % 100 < (this.open(q, me) ? 60 : 30)) this.wake(q);
          else continue;
        }
        const s = (q.mem.seen[me.id] ??= { t: this.t });
        s.t = this.t;
        s.at = me.at ?? null;
        s.down = true;
        s.sick = true;
        s.bed = false;
        s.hurt = this.t;
        s.stuck = 1;
        if (!q.doing || q.doing.left > 10) {
          q.think = 1; /* 가 볼지는 하던 일과 견줘 그 사람이 정한다 */
        }
      }
    }
    return true;
  },
  // 깔린 사람에게서 위의 것부터 치운다. 한쪽 끝만 들면 되니 무게의 반이다. 그래도 모자라면 손을 더 부른다. 다 치웠으면 참
  unpin(me, s, q) {
    const L = this.weight(q);
    if (!L.length) {
      q.pin = null;
      return true;
    }
    const o = L[0],
      H = this.p.filter((v) => v && !v.sleep && !v.down && !v.away && (v === me || (this.sameDeed(v, s) && sq(v.x - q.x) + sq(v.z - q.z) < 9)) && this.open(v, q)); /* 보고만 있는 사람의 힘은 보태지지 않는다 */
    if (X[o.x].w * 0.5 > HEAVE * H.reduce((n, v) => n + M.strong(v), 0)) {
      if ((s.w8 = (s.w8 ?? 0) + 1) > 60) return false;
      if (s.w8 % 12 === 1) {
        const v = this.p
          .filter((v) => v && !H.includes(v) && !v.sleep && !v.down && !v.away && v.age > 13 && this.open(v, me))
          .sort((a, b) => sq(a.x - me.x) + sq(a.z - me.z) - sq(b.x - me.x) - sq(b.z - me.z))[0];
        if (v && sq(v.x - me.x) + sq(v.z - me.z) < 700)
          this.say(me, { to: v.id, c: bid(me.id, { a: '들어냄', w: v.id, of: q.id, x: o.x, ...(q.dead ? { dead: 1 } : {}) }) }, 1);
      }
      return null;
    }
    me.lift = this.t;
    s.h2 = (s.h2 ?? 0) + 1;
    me.g.피로 = Math.min(100, me.g.피로 + 0.4);
    if (s.h2 < 2 + X[o.x].w / 6 / Math.max(1, H.length)) return null;
    s.h2 = 0;
    this.heave(q, o, me);
    return q.pin ? null : true;
  },
  // 다친 데가 깊으면 내버려 둔 사이에 나빠진다. 눕혀 돌보면 멎는다
  worsen(me) {
    const v = Math.max(me.wound?.머리 ?? 0, me.wound?.몸 ?? 0);
    me.sick = Math.max(me.sick, 60 * v);
    /* 상처가 아물기 전에는 털고 일어나지 못한다 */ if (v > GRAVE && !me.inbed && !me.carried) {
      me.sick = Math.min(100, me.sick + 0.06 + (me.pin ? 0.03 : 0));
      if (me.sick >= 100) this.die(me, null, (me.wound.머리 ?? 0) > (me.wound.몸 ?? 0) ? '머리' : '몸');
    }
  },
  // 지금 같은 것에 같은 짓을 하고 있나. 손을 대고 있는 사람만 힘이 된다
  sameDeed(q, s) {
    const k = q.plan[0];
    return !!k && k.a === s.a && k.x === s.x && !q.path;
  },
  // 업은 사람에게서 손을 뗀다. 함께 업은 사람이 혼자 들 수 있으면 그 사람이 마저 업고, 아니면 그 자리에 내려진다. 내려졌으면 참
  unhands(me) {
    const q = this.p[me.bear],
      L = this.p.filter((o) => o && o !== me && o.bear === q.id);
    me.bear = 0;
    if (L.length && L.reduce((n, o) => n + M.strong(o), 0) * HOW.얹음.bears >= this.mass(q)) {
      if (q.carried === me.id) {
        q.carried = L[0].id;
        q.x = L[0].x;
        q.z = L[0].z;
      }
      return false;
    }
    for (const o of L) o.bear = 0;
    q.carried = 0;
    return true;
  },
  // 업은 사람을 데려다줄 마음이 끊겼으면 그 자리에 내려놓는다. 업힌 채로 남지 않는다
  bearing(me) {
    const id = 'p' + me.bear;
    if (me.goal?.who === me.bear || me.goal?.x === id || me.plan.some((k) => k.x === id)) return;
    const q = this.p[me.bear];
    if (!this.unhands(me)) return;
    q.x = me.x;
    q.z = me.z;
    q.at = me.at;
    q.inbed = false;
    const s = me.mem.seen[q.id];
    if (s) {
      s.bed = false;
      s.t = this.t;
    }
    const p = this.around(me, me.x, me.z);
    if (p) this.shift(me, p);
  },
  die(me, x, part) {
    if (me.dead) return;
    this.stop(me);
    if (me.bear) this.unhands(me);
    me.dead = this.t;
    me.down = true;
    me.sleep = 1;
    me.pose = '눕기';
    me.nest = null;
    me.inbed = false;
    me.chat = null;
    me.voice = [];
    me.asks = null;
    me.crawl = 0;
    this.hap(me, '숨짐', { dead: 1, ...(x ? { x } : {}), part });
  },
  // 곁에 와서야 숨이 멎은 것을 안다
  know3(me, v) {
    const q = this.p[v.id];
    if (!q.dead || v.d > 2.8) return;
    if (!me.mem.gone?.[q.id]) {
      M.mourn(me, q.id, this.t);
      this.knew(me, '숨진 것을 봄', null, { of: q.id });
    }
    (me.mem.body ??= {})[q.id] = [r3(q.x), r3(q.z), this.t];
  },
  // 주검이 그대로 있는 것을 아는 사람은 어디를 얼마나 낮추고 어디로 도로 메울지 땅에 그려 본다. 남이 벌써 낮추고 있으면 거기를 함께 한다
  resting(me, w) {
    const q = this.p[w],
      S = this.sea,
      L = (me.mem.pit ??= {});
    let G = L[w];
    const seen = q.pit && sq(q.pit[0] - me.x) + sq(q.pit[1] - me.z) < 60 ? q.pit : null;
    if (!G || (seen && seen[0] !== G.at[0])) {
      const at = seen ?? this.plotFor(me);
      if (!at) return;
      const row = (v) => [-0.5, 0, 0.5].map((u) => cellAt(at[0] + u, at[1] + v)),
        A = row(0),
        B = row(0.55),
        cell = (c, to, b) => ({ c, at: midAt(c), to: midAt(to), b, y: S.z(c) });
      G = L[w] = {
        at: at.slice(),
        side: [at[0], r3(at[1] - 1.3)],
        low: A.map((c, i) => cell(c, B[i], S.z(c) - S.cut[c] - DEEP)),
        high: B.map((c, i) => cell(c, A[i], S.z(c) - S.cut[c])),
      };
    }
    if (sq(G.at[0] - me.x) + sq(G.at[1] - me.z) < 56) for (const o of [...G.low, ...G.high]) o.y = S.z(o.c);
    if (sq(q.x - me.x) + sq(q.z - me.z) < 60 && !q.carried && this.open(me, q)) me.mem.body[w] = [r3(q.x), r3(q.z), me.mem.body[w][2]];
    G.done = !!me.mem.tomb?.[w];
  },
  // 흙이 몸을 덮었나. 덮인 주검은 거기 묻힌 것이다
  covers(c, me) {
    const [x, z] = midAt(c);
    for (const q of this.p) {
      if (!q?.dead || q.buried || q.carried || q.lay0 === undefined || sq(q.x - x) + sq(q.z - z) > 0.6) continue;
      const over = [-0.5, 0, 0.5].every((u) => this.sea.z(cellAt(q.x + u, q.z)) - q.lay0 >= DEEP * 0.95);
      if (!over) continue;
      (this.graves ??= []).push({ x: q.x, z: q.z, w: q.id, by: me.id, t: this.t });
      q.away = 1;
      q.buried = this.t;
      delete q.pit;
      delete q.lay0;
      this.emit({ w: me.id, a: '몸', s: '묻음', of: q.id });
      for (const o of this.p)
        if (o && !o.sleep && !o.away && (o === me || this.log.at(-1).seen.includes(o.id))) (o.mem.tomb ??= {})[q.id] = [q.x, q.z];
      me.g.신심 = Math.max(0, me.g.신심 - 10);
    }
  },
  // 묻을 자리: 사람들이 그리워하러 가는 데가 있으면 그 곁, 없으면 비는 데 곁. 집과 길에서 떨어진 무른 땅
  plotFor(me) {
    const G = Object.keys(me.mem.place).filter((s) => SPOTS[s]),
      g = G.find((s) => me.mem.place[s].use?.그리움) ?? G.find((s) => me.mem.place[s].use?.빔) ?? G.find((s) => me.mem.place[s].see?.view) ?? G[0],
      o = SPOTS[g] ?? me;
    let b = null,
      bs = 1e9;
    for (let i = -24; i <= 24; i++)
      for (let j = -24; j <= 24; j++) {
        const x = (Math.round(o.x * 2) + i) / 2 + 0.25,
          z = (Math.round(o.z * 2) + j) / 2 + 0.25,
          d = sqrt(sq(x - o.x) + sq(z - o.z));
        if (d >= bs || d < (o.r ?? 0) + 0.6) continue;
        let ok = true;
        for (const u of [-1.1, -0.55, 0, 0.55, 1.1])
          for (const v of [-0.6, 0, 0.6])
            if (!land(x + u, z + v, 1) || slow(x + u, z + v) || !clear(x + u, z + v, 0.15) || roadAt(x + u, z + v) < 0.5 || cellAt(x + u, z + v) < 0)
              ok = false;
        if (
          !ok ||
          (this.graves ?? []).some((q) => sq(q.x - x) + sq((q.z - z) * 1.6) < 4) ||
          Object.values(HOMES).some((h) => sq(h.x - x) + sq(h.z - z) < 30) ||
          (this.frames ?? []).some((f) => f.g && sq(f.g.cx - x) + sq(f.g.cz - z) < 12)
        )
          continue;
        bs = d;
        b = [x, z];
      }
    return b;
  },
  // 무덤이 눈에 들어온다. 누구의 것인지는 묻는 것을 봤거나 가까웠던 사람만 안다
  eye3(me) {
    for (const g of this.graves ?? []) if (sq(g.x - me.x) + sq(g.z - me.z) < 40 && me.mem.gone?.[g.w]) (me.mem.tomb ??= {})[g.w] = [g.x, g.z];
  },
};
// 판단: 숨진 사람이 그대로 누워 있는 것을 알면 묻어 주고 싶고, 묻은 데를 알면 그리울 때 찾아간다
export function mourning(me, c, add, H) {
  const cost = (m) => H.cost(me, m, c);
  for (const q in me.mem.body ?? {}) {
    const [, , t] = me.mem.body[q];
    if (me.mem.tomb?.[q]) {
      delete me.mem.body[q];
      delete me.mem.pit?.[q];
      continue;
    }
    if (me.age < 15 || c.late || c.wet || c.t - t > 4320 || Object.keys(me.hand).length > 3) continue;
    const r = order(me, { who: +q }, c, H);
    if (!r || r.no) continue;
    add('그리움', (H.kin(+q) ? 1 : 0.2 + (H.rel(+q).like / 100) * 0.5 + me.t.인정 * 0.4) * 44 + me.t.믿음 * 8 - cost(spent(me, r, c)), r.s, {
      whom: +q,
      goal: { who: +q },
    });
  }
  if (me.lost && !c.late && !c.wet)
    for (const q in me.mem.tomb ?? {})
      if (H.rel(+q).like > 40 || H.kin(+q)) {
        const [x, z] = me.mem.tomb[q];
        if (!(me.mem.wept?.[q] > c.t - 1440))
          add('그리움', me.grief * 0.16 - cost(sqrt(sq(x - me.x) + sq(z - me.z)) / 1.8), [{ a: '이동', xz: [x + 0.2, z + 1.0] }, ...sit(null, 18)]);
      }
}
void midAt;
void GRID;
void WATER;
