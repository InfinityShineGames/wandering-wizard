// 모든 것은 몸이고, 몸은 그 자리의 받치는 면 위에 있다. 땅도, 판 데도, 놓인 나무도, 지붕도 면이다
// 사람이 딛고 서는 것, 오르는 것, 떨어지는 것, 물에 뜨고 가라앉는 것이 모두 여기 있다. 무엇으로 지은 무엇인지는 묻지 않는다
import { STUFF as X, HOMES, SPOTS, GROUND, JOIN } from './land.js';
import { MAT, heavy, soft, KIND, digs, RODS, bit } from './stuff.js';
import { bodyOf, high } from './tops.js';
import { STREAM as D, inBed } from './stream.js';
import { cellAt, midAt, GRID } from './wet.js';
import { sq, clear, padOf } from './solid.js';
import { tall } from './hurt.js';
import { GATE, free, route } from './nav.js';
import * as M from './mind.js';
const sqrt = Math.sqrt,
  abs = Math.abs,
  G = 9.8,
  r3 = (v) => Math.round(v * 1000) / 1000,
  cl = (v, a, b) => (v < a ? a : v > b ? b : v),
  P_ = (q) => 'p' + q;
// STEP 그냥 디디는 높이, LIFT 손을 짚고 오르는 높이(키의 몫), DROP 여기까지는 그냥 내려선다
export const STEP = 0.5,
  LIFT = 0.7,
  DROP = 0.75;
const dens = (x, l) => {
  const m = MAT(x),
    b = bodyOf(x),
    v = b.form === 'log' ? 3.1416 * b.size[1] * b.size[2] * 2 * b.size[0] : 8 * b.size[0] * b.size[1] * b.size[2];
  const full = m.dens * (1 + (l?.wet ?? 0) * m.sip * 0.5);
  return X[x].dens ?? (b.form === 'log' ? Math.max(120, (heavy(x, l) * (b.per ?? 1)) / v) : full);
};
// 긴 쪽이 향하는 데. 바로 놓인 것이든 넘어진 것이든 같은 물건이다
export const axis3 = (p) => {
  if (p.length === 5) return [p[3], 0, -p[4]];
  const q = p.slice(3);
  return [1 - 2 * (q[1] * q[1] + q[2] * q[2]), 2 * (q[0] * q[1] + q[3] * q[2]), 2 * (q[0] * q[2] - q[3] * q[1])];
};
export const floats = (x, l) => dens(x, l) < 990;
const CALL = new Map();
export const Body3 = {
  // 무엇을 쥐고 파나. 뾰족하고 넓적할수록 잘 파이고, 맨손은 더디다
  digging(me) {
    let b = JOIN.tool.bare;
    const top = digs(JOIN.tool.dig) || 1;
    for (const x in me.hand) if (M.n0(me.hand[x]) >= 1) b = Math.max(b, Math.min(1.15, digs(x) / top));
    return b;
  },
  // 그 자리 땅의 높이. 파면 낮아지고 돋우면 높아진다
  soilY(x, z) {
    return D && inBed(x, z) ? this.bedAt(x, z) : (this.raised ? this.raised(x, z) : this.sea ? this.dugAt(x, z) : 0) + high(x, z);
  },
  // 둘레에서 처음 땅과 높이가 다른 칸들. 떨어지는 것의 물리가 받아 쓴다
  lows(x, z) {
    const L = [];
    if (!this.sea) return L;
    const S = new Set();
    for (let j = -8; j <= 8; j++)
      for (let i = -8; i <= 8; i++) {
        const c = cellAt(x + i * GRID.C, z + j * GRID.C);
        if (c < 0 || S.has(c)) continue;
        S.add(c);
        const [a, b] = midAt(c),
          y = this.soilY(a, b);
        if (abs(y - high(a, b)) > 0.005) L.push([c, r3(y)]);
      }
    return L;
  },
  dugAt(x, z) {
    const c = cellAt(x, z);
    return c < 0 ? 0 : this.sea.cut[c] / 100000;
  },
  // 그 자리에 고이거나 흐르는 물의 깊이
  wetAt(x, z) {
    const a = D ? this.deepAt(x, z) : 0;
    if (a > 0.02) return a;
    const c = this.sea ? cellAt(x, z) : -1;
    return c < 0 ? 0 : this.sea.depth(c);
  },
  // 그 물에 발을 붙이고 설 수 있나
  wades(x, z, k = 1) {
    const d = this.wetAt(x, z);
    if (d < 0.05) return true;
    return D && this.deepAt(x, z) > 0.02 ? this.stands(x, z, k) : d < 1.05 * k;
  },
  // 이 자리의 면들 [높이, 무엇]. 낮은 것부터
  floors3(x, z) {
    const L = [[this.soilY(x, z), null]];
    for (const f of this.frames ?? [])
      for (let i = 0; i < f.parts.length; i++) {
        const q = f.parts[i];
        if (!q.up || q.post || q.bed || (q.side && !q.leaf) || q.leaf) continue;
        const dx = q.b[0] - q.a[0],
          dz = q.b[2] - q.a[2],
          k = dx * dx + dz * dz;
        if (k < 0.01) continue;
        const w = q.sheet ? KIND(q.x).a : (q.r ?? 0.05) + (q.run ? 0.1 : 0.02),
          t = ((x - q.a[0]) * dx + (z - q.a[2]) * dz) / k;
        if (t < -0.02 || t > 1.02) continue;
        const ex = q.a[0] + dx * t - x,
          ez = q.a[2] + dz * t - z;
        if (ex * ex + ez * ez > w * w) continue;
        L.push([
          q.a[1] + (q.b[1] - q.a[1]) * t + (q.sheet ? KIND(q.x).th : (q.r ?? 0.05)),
          { f, i },
          sq(q.b[1] - q.a[1]) > 0.12 * k /* 가파르면 걸어서는 오르지 않는다 */,
        ]);
      }
    for (const o of this.steps3(x, z)) L.push(o);
    return L.sort((a, b) => a[0] - b[0]);
  },
  // 딛고 설 만큼 크고 무거운 놓인 것. 한 분에 한 번 모은다
  props3() {
    if (this.prT === this.t && this.prN === this.uid) return this.prL;
    const L = [];
    for (const ref in this.store) {
      if (ref[0] === 'r' || ref[0] === 'l') continue;
      for (const k in this.store[ref]) {
        const b = bodyOf(k);
        if (b.pour || soft(k) || b.w < 5 || Math.max(b.size[0], b.size[1]) < 0.1) continue;
        for (const l of this.store[ref][k])
          for (let i = 0; i < (l.P?.length ?? 0); i++) {
            const p = l.P[i];
            if (p) L.push({ ref, x: k, l, i, p, b, u: axis3(p) });
          }
      }
    }
    this.prT = this.t;
    this.prN = this.uid;
    return (this.prL = L);
  },
  steps3(x, z) {
    const L = [];
    for (const o of this.props3()) {
      const dx = x - o.p[0],
        dz = z - o.p[2],
        b = o.b,
        R = Math.max(b.size[0], b.size[2]) + 0.15;
      if (dx * dx + dz * dz > R * R) continue;
      if (b.form === 'ball' || b.form === 'stone') {
        L.push([o.p[1] + b.size[1], o]);
        continue;
      }
      const s = dx * o.u[0] + dz * o.u[2],
        e = abs(dz * o.u[0] - dx * o.u[2]);
      if (abs(s) <= b.size[0] + (b.form === 'log' ? 0 : 0.12) && e <= (b.form === 'log' ? b.size[1] + 0.1 : b.size[2] + 0.12))
        L.push([o.p[1] + o.u[1] * s + (b.form === 'log' || o.p.length === 5 ? b.size[1] : Math.min(...b.size)), o]);
    }
    return L;
  },
  // 걸쳐 놓인 긴 것이 밟은 무게를 견디나. 밑이 빈 만큼 휘고, 휜 만큼 부러진다
  snaps(me, o) {
    if (o.b.form !== 'log' || !RODS()[o.x]) return false;
    const K = RODS()[o.x],
      h = K.half;
    let a = -h,
      b = h;
    const at = (s) => this.soilY(o.p[0] + o.u[0] * s, o.p[2] + o.u[2] * s) > o.p[1] + o.u[1] * s - o.b.size[1] - 0.12,
      w = (me.x - o.p[0]) * o.u[0] + (me.z - o.p[2]) * o.u[2];
    for (let s = w; s > -h; s -= 0.1)
      if (at(s)) {
        a = s;
        break;
      }
    for (let s = w; s < h; s += 0.1)
      if (at(s)) {
        b = s;
        break;
      }
    const L = b - a;
    if (L < 0.3) return false;
    const W = this.heft(me) * G,
      M1 = (W * (w - a) * (b - w)) / L,
      r = o.b.size[1];
    if (M1 <= (3.1416 * r * r * r * K.hold) / 4) return false;
    const t = cl((w + h) / (2 * h), 0.15, 0.85);
    o.l.P.splice(o.i, 1);
    o.l.n -= 1;
    const S = this.store[o.ref];
    if (o.l.n < 1e-6) {
      S[o.x].splice(S[o.x].indexOf(o.l), 1);
      if (!S[o.x].length) delete S[o.x];
    }
    for (const [k, u] of [
      [bit(o.x, h * t), t / 2 - 0.5],
      [bit(o.x, h * (1 - t)), t / 2],
    ]) {
      const c = [0, 1, 2].map((i) => o.p[i] + o.u[i] * u * 2 * h),
        y = this.soilY(c[0], c[2]) + o.b.size[1];
      this.put(o.ref, k, [{ n: 1, made: [], day: this.t, P: [[r3(c[0]), r3(y), r3(c[2]), r3(o.u[0]), r3(-o.u[2])]] }], { how: '부러짐' });
    }
    this.prT = -1;
    this.fv = (this.fv ?? 0) + 1;
    return true;
  },
  // 지금 발이 있는 높이
  footY(me) {
    return me.y ?? this.soilY(me.x, me.z);
  },
  // 거기로 한 발 옮기면 어디를 딛나: 지금 높이에서 오를 수 있는 가장 높은 면
  tread3(y, x, z, up = STEP) {
    let b = null;
    for (const o of this.floors3(x, z)) if (o[0] <= y + up && (up > STEP || !o[2] || o[0] <= y + 0.02)) b = o;
    return b;
  },
  // 걸어온 자취를 따라 발밑을 다시 본다. 발밑이 꺼지면 떨어진다
  feet(me, tr) {
    if (me.swim || me.carried) {
      me.y = undefined;
      return;
    }
    const at = tr ?? [[me.x, me.z]];
    let y = me.y ?? this.soilY(...at[0]),
      n = 0;
    let last = at[0];
    const hot = this.lit?.length ? (x, z) => this.warmth(x, 0.8, z, 0.2) : null,
      near = hot ? Math.max(2600 + 3000 * (1 - me.t.겁), hot(...at[0])) : 0;
    /* 델 만큼 뜨거운 데로는 더 다가가지 못한다. 겁이 적으면 조금 더 견딘다. 잠정 */ if (me.stuck && this.t - me.stuck > 5) me.stuck = 0;
    for (let i = 0; i < at.length; i++) {
      const [a, c] = at[Math.max(0, i - 1)],
        [x, z] = at[i],
        d = sqrt(sq(x - a) + sq(z - c)),
        k = Math.max(1, Math.ceil(d / 0.2));
      for (let j = 1; j <= k; j++) {
        const px = a + ((x - a) * j) / k,
          pz = c + ((z - c) * j) / k;
        if (hot && d > 0 && hot(px, pz) > near) {
          [me.x, me.z] = last;
          me.path = null;
          this.stop(me);
          i = at.length;
          break;
        }
        const o = this.tread3(y, px, pz) ?? this.tread3(y, px, pz, LIFT * tall(me));
        if (!o) {
          /* 앞이 키보다 높은 벽이다 */ [me.x, me.z] = last;
          me.y = abs(y - this.soilY(me.x, me.z)) < 0.03 ? undefined : r3(y);
          me.path = null;
          if (y - this.soilY(px, pz) < -LIFT * tall(me)) me.stuck = this.t;
          return;
        }
        if (o[0] - y > STEP) me.g.피로 = Math.min(100, me.g.피로 + 0.6);
        const h = y - o[0];
        if (h > DROP && !(this.wetAt(px, pz) > 0.3 && !o[1]) && d > 0 && this.wary(me, px, pz)) {
          /* 보고 아는 턱은 제 키까지는 짚고 내려가고, 더 높으면 멈춰 선다 */ if (h > tall(me)) {
            [me.x, me.z] = last;
            me.y = abs(y - this.soilY(me.x, me.z)) < 0.03 ? undefined : r3(y);
            me.path = null;
            return;
          }
          me.g.피로 = Math.min(100, me.g.피로 + h);
          y = o[0];
          last = [px, pz];
          continue;
        }
        if (h > DROP && !(this.wetAt(px, pz) > 0.3 && !o[1])) {
          me.x = px;
          me.z = pz;
          me.y = undefined;
          me.path = null;
          this.falls(me, h);
          return;
        }
        if (o[1]?.b && this.snaps({ ...me, x: px, z: pz }, o[1])) {
          me.x = px;
          me.z = pz;
          me.y = undefined;
          me.path = null;
          const d = o[0] - this.soilY(px, pz);
          if (d > DROP) this.falls(me, d);
          return;
        }
        y = o[0];
        last = [px, pz];
        n++;
      }
    }
    me.gy = r3(this.soilY(me.x, me.z));
    void n;
    me.y = abs(y - this.soilY(me.x, me.z)) < 0.03 ? undefined : r3(y);
    const w = me.y === undefined ? this.wetAt(me.x, me.z) : 0;
    if (w > 0.05) {
      me.wet = Math.min(100, me.wet + 8 + 60 * Math.min(1, w));
      if (!this.wades(me.x, me.z, tall(me) / 1.65) && !(D && inBed(me.x, me.z))) this.sinks(me);
    }
  },
  // 발밑의 턱을 알아보나: 어둡지 않고, 뛰지 않고, 아이를 업지 않았고, 새로 파인 줄 모르는 데가 아니면
  wary(me, x, z) {
    return (
      this.gloom(x, z) < 0.75 &&
      !me.plan?.[0]?.run &&
      !me.bear &&
      !this.pitL?.some((p) => !me.mem.hole?.[p[0] + ',' + p[1]] && sq(p[0] - x) + sq(p[1] - z) < 4)
    );
  },
  // 떨어졌다. 떨어진 높이와 몸무게가 곧 부딪힌 세기다. 무릎이 접히며 반쯤은 삼킨다
  falls(me, h) {
    this.learnt(me);
    const soak = this.cushion(me.x, me.z),
      E = 0.5 * this.heft(me) * G * h * 0.3 * (1 - soak),
      hurt = (q, k) => {
        const side = this.dice3(q, 7) % 2 ? '왼' : '오른';
        this.harm(q, { [side + '다리']: E * 0.7 * k, 몸: h > 1.6 || k !== 1 ? E * 0.45 * k : 0, 머리: h > 2.4 ? E * 0.08 * k : 0 }, '추락', null);
      };
    const on = me.bear ? this.p[typeof me.bear === 'object' ? me.bear.id : me.bear] : null;
    this.stop(me);
    /* 업힌 사람은 함께 떨어지고, 밑에 있던 사람은 받는다 */ hurt(me, 1);
    if (on) {
      on.x = me.x;
      on.z = me.z;
      hurt(on, 0.8);
    }
    for (const q of this.p)
      if (q && q !== me && q !== on && !q.dead && !q.away && !q.carried && sq(q.x - me.x) + sq(q.z - me.z) < 0.2) {
        if (q.sleep) this.wake(q);
        hurt(q, 0.7);
      }
    this.look(me);
  },
  // 받는 데가 무르면 그만큼 삼킨다: 쌓인 풀의 두께만큼
  cushion(x, z) {
    let h = 0;
    for (const ref in this.store)
      for (const k in this.store[ref])
        if (soft(k)) {
          const b = bodyOf(k);
          for (const l of this.store[ref][k])
            for (const p of l.P ?? []) if (p && sq(p[0] - x) + sq(p[2] - z) < sq(Math.max(b.size[0], b.size[2]) + 0.2)) h += 2 * b.size[1];
        }
    return Math.min(0.8, h * 1.6);
  },
  dice3(me, k) {
    let h = Math.imul((this.seed ^ (this.t * 2654435761)) >>> 0, 1597334677) ^ Math.imul(me.id * 131 + k, 3812015801);
    h ^= h >>> 15;
    h = Math.imul(h, 2246822519);
    return (h ^ (h >>> 13)) >>> 0;
  },
  // 물에 잠겼다. 숨은 물의 깊이와 빠르기, 든 짐, 나이와 지친 만큼 준다. 뜨는 것은 떠내려가고 무거운 것은 바닥에 가라앉는다
  drown(me, d, v) {
    let load = 0;
    for (const x of Object.keys(me.hand)) for (const l of me.hand[x]) if (!floats(x, l)) load += l.n * heavy(x, l);
    const skill = me.age < 10 ? 0.35 : me.age < 14 ? 0.6 : me.age > 65 ? 0.5 : 1,
      k = (1.5 * Math.min(d, 2) * (0.35 + v) * (1 + load / 15) * (1 + me.g.피로 / 100)) / skill,
      bad = cl((k - 3) * 9, 0, 100);
    if (bad > 6) me.sick = Math.min(100, Math.max(me.sick, bad * 0.9));
    return bad;
  },
  // 물에 떠 있을 수 있나. 움직일 수 있고 힘이 남은 몸만 머리를 물 밖에 둔다
  keeps: (me) => !me.down && !me.pin && !me.sleep && me.g.피로 < 100,
  // 입이 물에 잠긴 채로는 숨을 못 쉰다. 못 쉰 시간은 쌓이고, 나오면 풀린다
  breathes(me, d) {
    const under = d > (me.down ? 0.55 : 0.9 * tall(me)) && !this.keeps(me);
    if (!under) {
      if (me.gasp) delete me.gasp;
      return;
    }
    me.gasp = (me.gasp ?? 0) + 1;
    me.sick = Math.min(100, Math.max(me.sick, me.gasp * 20));
    if (me.gasp > 4) this.die(me, null, '숨');
  },
  sinks(me) {
    // 고인 물에 빠졌다: 가까운 가장자리로 헤엄친다
    this.learnt(me);
    const d = this.wetAt(me.x, me.z),
      bad = this.drown(me, d, 0),
      hand = me.hand;
    for (const x of Object.keys(hand)) for (const l of this.take(P_(me.id), x, 99)) this.sunk3(x, l, me.x, me.z, me.at);
    this.stop(me);
    me.wet = 100;
    me.mem.dunk = this.t;
    let b = null,
      bd = 1e9;
    /* 움직이지 못하는 몸은 헤엄치지 못한다 */ for (let r = this.keeps(me) ? 0.5 : 9; r < 9 && !b; r += 0.5)
      for (let i = 0; i < 16; i++) {
        const a = RING16[i],
          x = me.x + a[0] * r,
          z = me.z + a[1] * r,
          y = this.soilY(x, z),
          top = this.soilY(me.x, me.z) + d;
        if (this.wades(x, z) && y - top < LIFT * tall(me) && y > top - 0.6 && clear(x, z)) {
          const e = r;
          if (e < bd) {
            bd = e;
            b = [r3(x), r3(z)];
          }
        }
      }
    this.hap(me, '빠짐', { how: '웅덩이', dp: Math.round(d * 10) / 10 });
    if (bad >= 96) return this.die(me, null, '숨');
    /* 떠 있는 일은 분마다 힘이 든다. 나갈 데가 없으면 떠서 버틴다 */ const mins = b ? 1 + Math.round(bd / 2) : 1;
    me.g.피로 = Math.min(100, me.g.피로 + 3 * mins);
    if (b) me.swim = { t: this.t + mins, to: b };
    else me.stuck = this.t;
  },
  // 물에 놓인 물건. 뜨면 흐르는 물을 따라가고, 가라앉으면 그 바닥에 있다
  swims(me) {
    if (this.t < me.swim.t) return;
    [me.x, me.z] = me.swim.to;
    me.swim = null;
    me.y = undefined;
    me.at = this.where(me);
    this.look(me);
  },
  sunk3(x, l, a, z, ref) {
    if (D && inBed(a, z)) return this.adrift(x, l, a, z);
    const to = ref ?? this.nearRef(a, z);
    l.at = undefined;
    l.P = [[r3(a), r3((floats(x, l) ? this.soilY(a, z) + this.wetAt(a, z) : this.soilY(a, z)) + (bodyOf(x).size[1] ?? 0.05)), r3(z), 1, 0]];
    this.put(to, x, [l], { how: '물에 빠뜨림' });
  },
  // 여기를 사람들이 뭐라고 부르나. 물건은 위치만 갖고, 어디의 것인지는 늘 그 위치에서 다시 셈한다
  nearRef(x, z) {
    const k = x + ' ' + z;
    let b = CALL.get(k);
    if (b) return b;
    if (CALL.size > 20000) CALL.clear();
    b = padOf(x, z);
    if (!b) {
      let d0 = 1e9;
      for (const s in SPOTS) {
        const S = SPOTS[s],
          d = sqrt(sq(S.x - x) + sq(S.z - z)) - Math.min(3, S.r ?? 1);
        if (d < d0) {
          d0 = d;
          b = s;
        }
      }
    }
    CALL.set(k, b);
    return b;
  },
  // 큰물이 놓인 것을 민다. 뜨는 만큼 가벼워지고, 흐르는 만큼 밀리고, 바닥에 문지르는 만큼 버틴다
  sweeps() {
    if (this.t % 5) return;
    if (this.sea?.live)
      for (const o of this.wades3()) {
        /* 고인 물이 차오르면 뜨는 것은 물낯까지 오른다 */ if (D && inBed(o.p[0], o.p[2])) continue;
        const d = this.sea.depth(cellAt(o.p[0], o.p[2])),
          y0 = this.soilY(o.p[0], o.p[2]),
          y = floats(o.x, o.l) && d > o.b.size[1] ? y0 + d : y0 + o.b.size[1];
        if (d > 0.1 && abs(o.p[1] - y) > 0.05 && o.p[1] < y0 + d + 0.6) {
          o.p[1] = r3(y);
          this.prT = -1;
        }
      }
    if (!D) return;
    for (const ref in this.store) {
      if (ref[0] === 'r' || ref[0] === 'l') continue;
      for (const x of Object.keys(this.store[ref])) {
        const b = bodyOf(x);
        if (b.pour) continue;
        for (const l of this.store[ref][x].slice()) {
          if (!l.at && !l.P?.some((q) => q)) continue;
          /* 놓인 데가 없는 것은 아직 서 있거나 묻혀 있는 것이다 */ const p = this.spotAt(ref, l),
            d = this.deepAt(p[0], p[2]);
          if (d < 0.03) continue;
          const h = Math.max(0.02, 2 * b.size[1]),
            sub = Math.min(1, (this.soilY(p[0], p[2]) + d - (p[1] - b.size[1])) / h);
          if (sub <= 0) continue;
          /* 물낯보다 높은 데 얹힌 것은 물에 닿지 않는다 */ const v =
              this.fastAt(p[0], p[2]) * this.drafty(p[0], p[2]) /* 둘레가 막힌 만큼 물도 잔잔하다 */,
            W = heavy(x, l) * (b.per ?? 1) * G,
            lift = (W * 1000 * sub) / dens(x, l),
            u = lift < W && h < d * 0.4 ? v * 0.6 : v /* 바닥 가까이는 물이 느리다 */,
            push = 550 * u * u * 2 * b.size[0] * h * sub;
          if (lift < W && push < 0.7 * (W - lift)) continue;
          if (this.split(p[0], p[2], D.mid(p[2]), p[2]) > 0) continue;
          /* 개울까지 벽이 막고 있으면 방 안에서 떠돌 뿐이다. 떠내려가는 것은 물에 잠긴 바로 그 묶음이다 */ const S = this.store[ref],
            i = S[x]?.indexOf(l) ?? -1;
          if (i < 0) continue;
          S[x].splice(i, 1);
          if (!S[x].length) delete S[x];
          this.adrift(x, l, p[0], p[2], 1);
        }
      }
    }
  },
  // 물이 닿는 데 놓인 것 모두
  wades3() {
    const L = [];
    for (const ref in this.store)
      if (ref[0] !== 'r' && ref[0] !== 'l') for (const o of this.things(ref)) if (this.sea.depth(cellAt(o.p[0], o.p[2])) > 0.1) L.push(o);
    return L;
  },
  // 물이 차오른 데 서 있던 사람도 떠밀린다
  // 딛고 있던 것이 꺼지면 떨어진다
  aloft() {
    for (const q of this.p) {
      if (!q || q.dead || q.away || q.swim || q.carried) continue;
      if (q.y !== undefined) {
        this.feet(q);
        continue;
      }
      const y = this.soilY(q.x, q.z),
        h = (q.gy ?? y) - y;
      q.gy = r3(y);
      if (h > DROP && !(D && inBed(q.x, q.z)) && !q.path) {
        if (q.sleep) this.wake(q);
        this.wetAt(q.x, q.z) > 0.3 ? this.sinks(q) : this.falls(q, h);
      }
    }
  },
  washedOff() {
    if (!D && !this.sea?.live) return;
    for (const b of this.beasts ?? [])
      if (!b.in) {
        const d = this.wetAt(b.x, b.z);
        if (d < 0.15) continue;
        /* 발이 닿지 않으면 물이 데려간다 */ b.wet = 1;
        const v = this.fastAt?.(b.x, b.z, this.deepAt?.(b.x, b.z)) ?? 0;
        if (D && v > 0.3) {
          b.path = null;
          b.z = r3(cl(b.z + v * 1.5, -20, 20));
          b.x = r3(D.mid(b.z));
          this.bruise(b, 3 + 6 * v, '물', null);
        }
      }
    for (const q of this.p) {
      if (!q || q.away || q.swim || q.carried) continue;
      const d = this.wetAt(q.x, q.z),
        T = tall(q) / 1.65;
      if (!(D && inBed(q.x, q.z))) {
        /* 방에 찬 물도 밭에 고인 물도 물이다 */ if (d < 0.05 || q.dead) continue;
        const low = q.sleep || q.down ? 0.4 : 0;
        q.wet = Math.min(100, q.wet + (d > low ? 6 + 40 * Math.min(1, d - low) : 0));
        if (d <= low + 0.02 && low) continue;
        if (q.sleep) this.wake(q);
        this.breathes(q, d);
        if (q.dead || (d < 1.05 * T && !(q.down && d > 0.55))) continue;
        if (this.t % 5 === 0) this.hap(q, '빠짐', { how: this.nook(q) ? '방에 찬 물' : '웅덩이', dp: Math.round(d * 10) / 10 });
        const g = GATE[this.nook(q)];
        if (this.keeps(q)) {
          if (g) {
            this.stop(q);
            q.swim = { t: this.t + 2, to: this.stand(q, g) };
          } else this.sinks(q);
        }
        continue;
      }
      if (q.y !== undefined || d < 0.4 || this.wades(q.x, q.z, T) || (D && this.deckAt(q.x, q.z) !== null)) continue;
      if (q.dead) {
        /* 숨진 몸은 물을 따라간다 */ if (D && this.deepAt(q.x, q.z) > 0.4) {
          q.z = r3(cl(q.z + this.fastAt(q.x, q.z) * 2, -20, 20));
          q.x = r3(D.mid(q.z));
        }
        continue;
      }
      if (q.sleep) this.wake(q);
      if (D && this.deepAt(q.x, q.z) > 0.02) this.plunge(q, `c:${q.x < D.mid(q.z) ? 'w' : 'e'}:${Math.round(q.z * 2) / 2}`, '물이 불어남');
      else this.sinks(q);
    }
  },
  // 걸음을 막는 데: 발이 붙지 않는 물과, 한 번에 내려설 수 없게 파이거나 돋운 데
  barsAt(x, z) {
    if (D && LVok(this) && !this.stands(x, z, 0.94)) return 1;
    /* 겨우 버틸 물로는 나서지 않는다 */ const c = this.sea ? cellAt(x, z) : -1;
    if (c < 0) return 0;
    if (this.sea.depth(c) > 1.05) return 2;
    return this.sheer(c) ? 2 : 0;
  },
  // 한 번에 내려설 수 없는 턱인가. 떨어지는 법칙과 같은 높이로, 옆 칸과의 차이로 본다
  sheer(c) {
    const C = this.sea.cut,
      N = GRID.N,
      y = C[c],
      m = DROP * 100000;
    if (abs(y) > m) return true;
    for (const d of [1, -1, N, -N, N + 1, N - 1, 1 - N, -N - 1]) {
      const q = C[c + d];
      if (q !== undefined && y < q && q - y > m) return true;
    }
    return false;
  },
  // 비스듬히 기댄 것의 낮은 쪽: 밑으로는 머리가 걸리고 위로는 가파르다
  leansAt(x, z) {
    const B = this.leanB;
    if (!B?.length || !B.some((b) => x > b[0] && x < b[1] && z > b[2] && z < b[3])) return 0;
    const g = this.soilY(x, z);
    return this.floors3(x, z).some((o) => o[2] && o[0] - g > 0.15 && o[0] - g < 1.3) ? 1 : 0;
  },
  // 새로 파인 데나 고인 물이 길을 바꾼다
  holes() {
    if (!this.sea || this.t % 5) return;
    let s = 0;
    const S = this.sea;
    for (let c = 0; c < S.cut.length; c++) if (((S.cut[c] || S.W[c] > 105000) && this.sheer(c)) || S.W[c] > 105000) s = (s * 31 + c) >>> 0;
    if (s !== (this.pits ?? 0)) {
      this.pits = s;
      this.fv = (this.fv ?? 0) + 1;
      const L = (this.pitL = []);
      for (let c = 0; c < S.cut.length; c++)
        if ((S.cut[c] && this.sheer(c)) || S.W[c] > 105000) {
          const [x, z] = midAt(c);
          if (!L.some((p) => sq(p[0] - x) + sq(p[1] - z) < 2)) L.push([x, z]);
        }
      /* 땅이 달라진 데에 놓인 것은 새 바닥까지 내려앉는다 */ for (const ref of Object.keys(this.store))
        if (this.things(ref).some((o) => L.some((p) => sq(p[0] - o.p[0]) + sq(p[1] - o.p[2]) < 3))) this.sag(ref, 0);
    }
  },
  // 어디가 꺼졌는지는 본 사람만 안다. 어두우면 코앞도 못 본다
  minds(me) {
    const L = this.pitL;
    if (!L?.length) return;
    const H = (me.mem.hole ??= {}),
      K = (p) => p[0] + ',' + p[1];
    let now = 0;
    for (const p of L)
      if (!H[K(p)]) {
        const d = sq(p[0] - me.x) + sq(p[1] - me.z);
        if (d < 64 && this.gloom(p[0], p[1]) < 0.6 && !this.split(me.x, me.z, ...p)) {
          H[K(p)] = this.t;
          now = 1;
        }
      }
    return now;
  },
  learnt(me) {
    for (const p of this.pitL ?? []) if (sq(p[0] - me.x) + sq(p[1] - me.z) < 9) (me.mem.hole ??= {})[p[0] + ',' + p[1]] = this.t;
  },
  unaware(me) {
    return !!this.pitL?.some((p) => !me.mem.hole?.[p[0] + ',' + p[1]]);
  },
  // 아는 대로 길을 잡는다
  goes(me, a, b) {
    if (this.unaware(me)) {
      const P = route(a, b, true),
        H = Object.keys(me.mem.hole ?? {}).map((k) => k.split(',').map(Number));
      let q = a,
        ok = true;
      for (const p of P) {
        const n = Math.ceil(sqrt(sq(p[0] - q[0]) + sq(p[1] - q[1])) / 0.4) || 1;
        for (let i = 1; i <= n; i++)
          if (H.some((h) => sq(h[0] - q[0] - ((p[0] - q[0]) * i) / n) + sq(h[1] - q[1] - ((p[1] - q[1]) * i) / n) < 1.6)) ok = false;
        q = p;
      }
      if (ok) return P;
    }
    return route(a, b);
  },
  // 빠진 사람을 끌어올린다. 팔이 닿거나 긴 것을 내려 닿아야 하고, 당길 힘이 있어야 한다
  haul(me, s, q) {
    if (d2w(q, me) > 9) {
      if ((s.hc = (s.hc ?? 0) + 1) > 12) return false;
      this.shift(me, this.stand(me, [q.x + (me.x - q.x) * 0.4, q.z + (me.z - q.z) * 0.4]));
      return undefined;
    }
    const deep = this.footY(me) - this.footY(q);
    if (deep < 0.5) {
      q.stuck = 0;
      return true;
    }
    let long = 0;
    for (const x in me.hand) if (RODS()[x] && M.n0(me.hand[x]) >= 1) long = Math.max(long, RODS()[x].half * 2);
    const reach = 0.75 * tall(me) + (q.down ? 0 : 1.2 * tall(q)) + long * 0.9;
    if (reach < deep) {
      (me.mem.toodeep ??= {})[q.id] = this.t;
      return false;
    }
    const near = this.p.filter((o) => o && o !== me && o !== q && !o.sleep && !o.down && this.sameDeed(o, s) && d2w(o, q) < 9 && this.footY(o) > this.footY(q) + 0.5),
      pull = (M.strong(me) + near.reduce((n, o) => n + M.strong(o), 0)) * 5.7 * (q.down ? 1 : 1.8);
    if (pull < this.heft(q)) return false;
    s.hw = (s.hw ?? 0) + 1;
    me.g.피로 = Math.min(100, me.g.피로 + 1.5);
    if (s.hw < 4) return undefined;
    q.x = r3(me.x + 0.3);
    q.z = r3(me.z);
    q.y = me.y;
    q.stuck = 0;
    q.path = null;
    this.emit({ w: me.id, a: '몸', s: '끌어올림', of: q.id, d: [['p' + q.id, '몸', Math.round(16 + deep * 6)]] });
    for (const o of this.p) if (o?.mem.seen[q.id] && (o === me || o === q || (!o.sleep && !o.away && this.sees3(o, q.x, q.z)))) o.mem.seen[q.id].stuck = 0;
    return q.down ? true : true;
  },
  // 높은 데로 오른다. 짚고 오를 만한 데를 밟고 올라서고, 그 위가 버티지 못하면 사람째 꺼진다
  climb(me, s) {
    const T = s.top,
      y = this.footY(me),
      H = LIFT * tall(me),
      dx = T[0] - me.x,
      dz = T[2] - me.z,
      d = sqrt(dx * dx + dz * dz);
    if (d < 0.25 && abs(y - T[1]) < 0.3) return true;
    if ((s.c = (s.c ?? 0) + 1) > 40) return false;
    let b = null,
      bs = 1e9; // 손이 닿는 둘레에서, 지금보다 높거나 목표에 가까운 디딜 데
    for (let i = 0; i < 16; i++)
      for (const r of [0.25, 0.5, 0.75, 0.95]) {
        const x = me.x + RING16[i][0] * r,
          z = me.z + RING16[i][1] * r;
        for (const [h, o] of this.floors3(x, z)) {
          if (h > y + H || h < y - DROP) continue;
          const v = sqrt(sq(T[0] - x) + sq(T[2] - z)) + 2.2 * Math.max(0, T[1] - h) + r * 0.05;
          if (v < bs - 1e-6) {
            bs = v;
            b = [x, z, h, o];
          }
        }
      }
    const now = d + 2.2 * Math.max(0, T[1] - y);
    if (!b || bs >= now - 0.02) {
      // 여기서는 못 오른다. 둘레에 딛고 오를 것이 있는 데를 찾아간다
      if (s.tryd) return false;
      s.tryd = 1;
      let q = null,
        qd = 1e9;
      for (let r = 0.6; r < 4; r += 0.4)
        for (const a of RING16) {
          const x = T[0] + a[0] * r,
            z = T[2] + a[1] * r;
          if (!free(x, z)) continue;
          const top = this.floors3(x, z)
            .filter((o) => o[0] < this.soilY(x, z) + H && o[1])
            .at(-1);
          if (!top) continue;
          const e = sqrt(sq(x - me.x) + sq(z - me.z)) - top[0] * 3;
          if (e < qd) {
            qd = e;
            q = [x, z];
          }
        }
      if (!q) return false;
      this.head(me, null, this.stand(me, q));
      return undefined;
    }
    me.fx = b[0] - me.x;
    me.fz = b[1] - me.z;
    me.x = r3(b[0]);
    me.z = r3(b[1]);
    me.y = abs(b[2] - this.soilY(me.x, me.z)) < 0.03 ? undefined : r3(b[2]);
    me.g.피로 = Math.min(100, me.g.피로 + 0.4);
    if (b[3]?.f) {
      const f = b[3].f;
      if (this.bearFree(f, this.gustNow(), { id: me.id, x: me.x, z: me.z, W: this.heft(me) * G })) return (this.feet(me), false);
    }
    return undefined;
  },
};
const d2w = (a, b) => sq(a.x - b.x) + sq(a.z - b.z);
const LVok = (W) => W.levelAt && W.levelAt(0) > -9;
const RING16 = [
  [1, 0],
  [0.924, 0.383],
  [0.707, 0.707],
  [0.383, 0.924],
  [0, 1],
  [-0.383, 0.924],
  [-0.707, 0.707],
  [-0.924, 0.383],
  [-1, 0],
  [-0.924, -0.383],
  [-0.707, -0.707],
  [-0.383, -0.924],
  [0, -1],
  [0.383, -0.924],
  [0.707, -0.707],
  [0.924, -0.383],
];
void HOMES;
void GROUND;
void midAt;
void GRID;
void M;
