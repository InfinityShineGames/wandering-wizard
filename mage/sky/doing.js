// 몸이 하는 것이 세계에서 무엇이 되나: 땅 · 조각 · 물 · 몸에 대한 잇기, 끊기, 힘 주기, 기울이기, 말하기
// 무엇이 되는지는 닿은 것이 정한다. 땅에 힘을 주면 흙이 떨어져 나와 힘이 향한 쪽에 쌓이고, 박은 것에 주면 들어가고, 걸친 것을 떠받치면 거기 얹힌 것이 따라 기운다
// 얼마나 했는지는 하는 사람에게 적지 않는다. 판 깊이, 박힌 깊이, 감긴 끈, 쌓인 높이가 곧 그것이다. 다른 사람이 이어 해도, 누가 도로 풀어도 거기서부터다
import { STUFF as X, JOIN, WATER, SOIL } from './land.js';
import { KIND, holdsOf } from './stuff.js';
import { cellAt, midAt, GRID, SIDE, roomOf } from './wet.js';
import { STREAM as D, inBed } from './stream.js';
import { part, free } from './nav.js';
import { sq } from './solid.js';
import { bodyOf } from './tops.js';
import { axis3 } from './body3.js';
import { isStood, stoodOf, lumps } from './stood.js';
import { flatOf } from './raise.js';
import { same, midOf, ends, mine, later, refOf, LID } from './span.js';
import { order, aids } from './order.js';
import { feels, ask, HAND } from './said.js';
import { isBody, HOW, loose } from './limbs.js';
import * as M from './mind.js';
const sqrt = Math.sqrt,
  abs = Math.abs,
  r3 = (v) => Math.round(v * 1000) / 1000,
  P_ = (q) => 'p' + q,
  num = (r) => +String(r).slice(1),
  U = 100000,
  A = GRID.C * GRID.C,
  // 한참(분) 이어 했으면 다른 일과 함께 다시 견준다. 잠정
  /* 긴 것은 끝에서 이만큼 안쪽을 쥔다(m). 잠정 */ HOLD = 0.45,
  SPELL = 45,
  // 힘껏 들면 오래 들 때의 두 배 남짓을 든다(hurt.js 의 HEAVE 와 같은 값)
  HEAVE = 2.2,
  // 부어 둔 것을 어른이 1분에 집어 던지는 부피(m3)와, 한 번 뒤집혀 성긴 흙이 다져진 흙보다 얼마나 쉬운가. 잠정
  DIG = 0.0045,
  LOOSE = 4,
  // 끈 한 번 감는 데 드는 때, 하나를 1m 박는 데 드는 때(분). 잠정
  WIND = 5,
  SINK = 60,
  // 이보다 얕게 박힌 것은 손을 놓으면 넘어진다(m). 잠정
  SHY = 0.12,
  // 부은 것이 옆으로 흘러내리는 높이의 차(m). 잠정
  SLUMP = 0.35,
  // 조각마다 적어 두는 놓인 모양
  SIT = [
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
    'bar',
    'slope',
    'sheet',
  ],
  sitOf = (q) =>
    q.wall
      ? 'wall'
      : q.tough
        ? 'tough'
        : q.post
          ? 'post'
          : q.bar
            ? q.big
              ? 'beam'
              : 'bar'
            : (['sheet', 'run', 'roll', 'leaf', 'side', 'bed', 'slope'].find((n) => q[n]) ?? 'bar'),
  // 그 조각으로 볼 것 가운데 가장 가까이 있는 것
  nearestLike = (P, q) => {
    let b = -1,
      bd = 1e9;
    (P ?? []).forEach((o, i) => {
      if (!same(q, o)) return;
      const m = midOf(q),
        r = midOf(o),
        d = abs(m[0] - r[0]) + abs(m[1] - r[1]) + abs(m[2] - r[2]);
      if (d < bd) {
        bd = d;
        b = i;
      }
    });
    return b;
  },
  aim = (a, b) => a && b && ['k', 'cut', 'who', 'dry', 'with'].every((n) => a[n] === b[n]);
export const sameGoal = aim;
export const Doing = {
  // ---- 이어 하기: 바라는 것이 남아 있으면 지금 본 것에서 다음 하나를 고른다. 다 되었거나 길이 없으면 놓는다
  onward(me) {
    const g = me.goal,
      c = this.view(me, this.look(me)),
      busy = me.grip || me.bear || this.propped(me, g.k);
    if (
      (!busy && !g.with && this.t - g.since > SPELL) ||
      (g.k && later(me, c, g.k)) ||
      (g.cut && (c.rain || c.late)) ||
      (g.who && c.wet && !me.bear)
    ) {
      me.goal = null;
      return null;
    }
    if (g.k) this.regards(me, g.k);
    if (g.dry) this.puddles(me, g.dry);
    if (g.who) this.resting(me, g.who);
    const r = order(me, g, c, M.handsOf(me, c));
    if (!r && g.k) this.deemed(me, g.k);
    if (!r || r.no) {
      me.goal = null;
      if (me.grip) this.ungrip(me);
      return null;
    }
    return r.s.map((s) => ({ ...s }));
  },
  // 놓으면 떨어질 것을 붙들고 있나: 아직 매지 않았거나 얕게 박힌 것
  propped(me, k) {
    const P = k && me.mem.pic?.[k]?.parts,
      f = P && this.spanAt(k);
    return !!f?.parts.some((q) => q.held?.[me.id] !== undefined && (q.post ? q.deep < SHY : !(q.ties > 0) && P.find((o) => same(o, q))?.ties > 0));
  },
  // 짓던 사람이 보기에 모자란 것이 없다. 이만하면 다 선 것이다
  deemed(me, k) {
    const f = this.spanAt(k),
      p = me.mem.pic?.[k];
    if (!f || f.done || isStood(k) || p?.fill || !f.parts.length) return;
    f.done = this.t;
    f.hands = [...new Set(f.parts.map((o) => o.w))];
    const again = f.fix;
    delete f.fix;
    if (f.over) f.drip = 0;
    if (f.proof) f.proof.rain = 0;
    this.emit({
      w: me.id,
      a: '지음',
      s: again ? '고침' : '섬',
      to: f.ref,
      k,
      way: f.z !== undefined ? '건너' : f.rest ? '안' : f.edge ? '가' : '위',
      how: p?.how,
      ...(p?.g2 ? { gap: 1 } : {}),
      by: f.hands.filter((o) => o !== me.id),
    });
    me.g.심심 = Math.max(0, me.g.심심 - 25);
    this.allSee();
  },
  allSee() {
    for (const o of this.p)
      if (o && !o.sleep && !o.away) {
        this.eyes(o);
        if (D) this.farther(o);
      }
  },
  // 손을 대기 시작한다
  begins(me, s, act, at, left, e) {
    if (me.doing?.s !== s) {
      me.doing = { s, act, at: me.at, spot: at, xyz: at, k: s.k, all: left, left };
      me.pose = null;
      this.emit({ w: me.id, ...e });
    }
    me.doing.left = Math.max(0, left);
  },
  // 거기로 다가간다. 물속이면 걸어 들어가고, 못 가는 데면 이쪽에서 손이 닿는 데까지 간다
  comes(me, s) {
    const p = s.xz,
      d = sqrt(sq(p[0] - me.x) + sq(p[1] - me.z)),
      here = () => {
        if (s.at) me.at = s.at;
        return true;
      };
    if (d < 0.35) return here();
    if ((s.n = (s.n ?? 0) + 1) > 6 || me.x + ',' + me.z === s.was) return d <= (s.r ?? 1.3) + 0.05 ? here() : false;
    s.was = me.x + ',' + me.z;
    let q = p;
    if (D && part(...p) !== part(me.x, me.z) && !this.knownWay(me).length) {
      const e = ends(p[1])[mine(me)],
        u = e[0] < p[0] ? 1 : -1;
      let b = null;
      for (let v = 0; v <= abs(p[0] - e[0]); v += 0.1) {
        const x = e[0] + u * v;
        if (part(x, p[1]) === part(me.x, me.z) && free(x, p[1])) b = [r3(x), p[1]];
      }
      if (!b) return false;
      if (sq(b[0] - me.x) + sq(b[1] - me.z) < 0.09) return d <= (s.r ?? 1.3) + 0.05 ? here() : false;
      q = b;
    }
    if (d > 6) this.moved(me, { to: s.at ?? this.nearRef(...p), xz: 1 });
    const to = free(...q) ? [...q] : (this.around(me, q[0], q[1]) ?? [...q]),
      wade = inBed(...q) && this.stands(...q);
    me.path = D ? [...this.legs(me, [me.x, me.z], to)] : [...this.goes(me, [me.x, me.z], to)];
    if (wade && me.path.length) me.path[me.path.length - 1] = [...q];
    me.spot = wade ? [...q] : to;
    me.dest = s.at ?? null;
    me.pose = null;
    me.inbed = false;
    return undefined;
  },
  // ---- 잇기
  // 땅 · 조각 · 여럿이 드는 것에 대한 잇기. 이 몫이 아니면 null 이고, 손에 드는 것(hands.js)이 이어 받는다
  ties(me, s) {
    if (s.on?.q) return this.winds(me, s); // 무엇에 두르나
    if (s.from?.q) return this.steadies(me, s);
    if (isBody(s.x)) {
      /* 혼자 업을 수 없거나 벌써 누가 들고 있으면 함께 든다 */ const q = this.p[num(s.x)];
      return s.how === '얹음' && (this.carries(me, s.how, this.mass(q)) < 1 || (q.carried && q.carried !== me.id)) ? this.takesUp(me, s) : null;
    }
    return s.how === '쥠' && s.from && !isBody(s.from) && X[s.x]?.w > M.strong(me) ? this.grips(me, s) : null;
  },
  // 혼자 못 드는 것을 쥔다. 한 사람이 쥐면 누운 채 있고, 쥔 사람들의 힘이 무게를 넘으면 들린다
  grips(me, s) {
    const x = s.x,
      ref = s.from,
      half = KIND(x).half ?? bodyOf(x).size[0];
    if (me.grip) return me.grip.x === x;
    if (me.at !== ref) return false;
    /* 벌써 들린 것도 곁에 가면 함께 쥔다 */ let L = (this.loads ?? []).find(
      (o) => o.x === x && Object.keys(o.by).length < 4 && ((!o.up && !o.moved && o.ref === ref) || ['a', 'b'].some((e) => sq(o[e][0] - me.x) + sq(o[e][2] - me.z) < 6)),
    );
    if (!L) {
      const g = this.grasp(me, ref, x, s);
      if (g !== true) return g;
      const at = s.touch ?? [me.x, 0, me.z];
      let p = null;
      for (const l of this.store[ref]?.[x] ?? [])
        for (const q of l.P ?? []) if (q && (!p || sq(q[0] - at[0]) + sq(q[2] - at[2]) < sq(p[0] - at[0]) + sq(p[2] - at[2]))) p = q;
      const [l] = this.take(ref, x, 1, me);
      if (!l) {
        M.note(me, ref, x, 0, this.t);
        return false;
      }
      const u = p ? axis3(p) : [1, 0, 0],
        m = p ?? [at[0], KIND(x).r ?? 0.1, at[2]],
        n = p ? half : 0.8;
      L = {
        x,
        l,
        ref,
        ...(p ? { P: p.slice() } : {}),
        by: {},
        up: 0,
        a: [r3(m[0] - u[0] * n), r3(m[1]), r3(m[2] - u[2] * n)],
        b: [r3(m[0] + u[0] * n), r3(m[1]), r3(m[2] + u[2] * n)],
      };
      (this.loads ??= []).push(L);
      this.stir(ref, '집음', me);
    } else {
      const e = this.endOf(L, me),
        p = L[e];
      if (sq(p[0] - me.x) + sq(p[2] - me.z) > 1.7 && (s.tries = (s.tries ?? 0) + 1) < 6 && this.shift(me, this.around(me, p[0], p[2])))
        return undefined;
    }
    L.by[me.id] = this.endOf(L, me);
    L.t = this.t;
    me.grip = L;
    delete me.mem.yank;
    this.hoist(L);
    this.emit({
      w: me.id,
      a: '잇기',
      how: '쥠',
      x,
      n: 1,
      from: ref,
      ...(Object.keys(L.by).length > 1
        ? {
            by: Object.keys(L.by)
              .map(Number)
              .filter((q) => q !== me.id),
          }
        : {}),
    });
    return true;
  },
  // 비어 있는 쪽 끝, 둘 다 비었으면 가까운 끝
  endOf(L, me) {
    const T = Object.values(L.by),
      d = (e) => sq(L[e][0] - me.x) + sq(L[e][2] - me.z);
    return T.includes('a') && !T.includes('b') ? 'b' : T.includes('b') && !T.includes('a') ? 'a' : d('a') <= d('b') ? 'a' : 'b';
  },
  // 쥔 힘이 무게를 넘나. 들리면 두 끝이 어깨 높이에 오고, 못 들면 놓인 끝이 땅에 있다
  hoist(L) {
    const H = Object.keys(L.by).map((q) => this.p[q]),
      up = H.reduce((n, q) => n + M.strong(q), 0) * HEAVE >= X[L.x].w ? 1 : 0;
    if (up)
      for (const q of H) {
        const p = L[L.by[q.id]];
        p[1] = r3(this.soilY(p[0], p[2]) + 1.2); /* 어깨에 멘 높이(m). 잠정 */
      }
    if (up && !L.up) L.t = this.t;
    L.up = up;
  },
  // 손을 놓는다. 남은 힘으로 못 들면 놓은 쪽 끝이 떨어지고, 아무도 안 쥐면 그 자리에 눕는다
  ungrip(me) {
    const L = me.grip;
    if (!L) return;
    const was = L.up,
      e = L.by[me.id];
    me.grip = null;
    delete L.by[me.id];
    this.hoist(L);
    const r = KIND(L.x).r ?? 0.1;
    if (Object.keys(L.by).length) {
      if (was && !L.up) {
        const T = Object.values(L.by);
        for (const k of ['a', 'b']) if (!T.includes(k) || k === e) L[k][1] = r3(this.soilY(L[k][0], L[k][2]) + r);
        this.emit({ w: me.id, a: '떨어짐', x: L.x, n: 1, how: '놓침', to: this.nearRef(L[e][0], L[e][2]) });
      }
      return;
    }
    this.loads = this.loads.filter((o) => o !== L);
    if (!L.moved) {
      /* 들지 못하고 놓았다: 있던 대로다 */ if (L.P) L.l.P = [L.P];
      this.put(L.ref, L.x, [L.l]);
    } else {
      const m = [0, 2].map((i) => r3((L.a[i] + L.b[i]) / 2)),
        d = [L.b[0] - L.a[0], L.b[2] - L.a[2]],
        n = sqrt(d[0] * d[0] + d[1] * d[1]) || 1,
        ref = this.nearRef(...m);
      L.l.P = [[m[0], r3(this.soilY(...m) + r), m[1], r3(d[0] / n), r3(-d[1] / n)]];
      this.put(ref, L.x, [L.l], { how: '놓음', w: me.id });
    }
    this.emit({ w: me.id, a: '끊기', x: L.x, n: 1, to: L.moved ? this.nearRef(L.a[0], L.a[2]) : L.ref });
  },
  // 같은 것을 함께 든 사람들. 들보를 맞들었거나 한 사람을 함께 메었다
  crewOf(me) {
    return this.p.filter((q) => q && ((me.grip?.up && q.grip === me.grip) || (me.bear && q.bear === me.bear)));
  },
  // 든 사람마다 제가 가려는 쪽으로 제 힘만큼 끌고, 든 것은 그 힘을 다 더한 쪽으로, 남은 힘만큼 빠르게 간다. 다 맞서면 서 있다
  // 이번 분에 몸이 먼저 나가는 사람(lead)과, 든 것이 갈 쪽(u)과, 남은 힘의 몫(k)을 돌려준다
  tugs(me) {
    const o = me.grip ?? this.p[me.bear];
    if (o.pull?.t === this.t) return o.pull;
    const A = [];
    for (const q of this.crewOf(me)) {
      if (!q.path) continue;
      const p = q.path.find((v) => sq(v[0] - q.x) + sq(v[1] - q.z) > 0.01);
      /* 한 걸음도 안 남았으면 다 온 것이다 */ if (!p) {
        this.arrives(q);
        continue;
      }
      const e = q.path.at(-1),
        d = [p[0] - q.x, p[1] - q.z],
        n = sqrt(d[0] * d[0] + d[1] * d[1]);
      A.push({ q, u: [d[0] / n, d[1] / n], far: sqrt(sq(e[0] - q.x) + sq(e[1] - q.z)) });
    }
    const near = me.grip ? 2 * (KIND(o.x).half ?? 0.8) + 0.5 : 1.5;
    /* 다 와 갈수록 덜 끈다. 가려던 데서 멀어지면 다시 버틴다 */ for (const v of A) v.f = M.strong(v.q) * Math.min(1, v.far / near);
    /* 함께 든 사람들이 저마다 팔이 닿을 만큼 왔으면 다 온 것이다. 잠정 */ if (A.length > 1 && A.every((v) => v.far < 1.2)) {
      for (const v of A) this.arrives(v.q);
      A.length = 0;
    }
    const N = [0, 1].map((i) => A.reduce((n, v) => n + v.f * v.u[i], 0)),
      all = A.reduce((n, v) => n + v.f, 0),
      n = sqrt(N[0] * N[0] + N[1] * N[1]),
      /* 디디고 선 발이 버티는 몫. 잠정 */ k = n > 0.1 * all ? n / all : 0,
      u = k ? [N[0] / n, N[1] / n] : [0, 0],
      along = (v) => v.u[0] * u[0] + v.u[1] * u[1];
    A.sort((v, w) => along(w) * w.f - along(v) * v.f || v.far - w.far || v.q.x - w.q.x || v.q.z - w.q.z);
    const lead = k ? A[0].q : null;
    /* 가려던 쪽과 다르게 끌리면 손에 느낀다 */ if (A.length > 1)
      for (const v of A) if (!k || along(v) < 0.9) v.q.drawn = { t: this.t, w: A.filter((w) => w !== v).sort((x, y) => y.f - x.f)[0].q.id };
    if (lead && o.pull?.lead !== lead.id) lead.tow = null;
    o.pull = { t: this.t, lead: lead?.id ?? 0, k, u, off: A.some((v) => along(v) < 0.98) ? 1 : 0 };
    if (lead?.bear) this.p[lead.bear].carried = lead.id;
    return o.pull;
  },
  arrives(me) {
    me.path = null;
    me.at = me.dest ?? this.where(me);
    if (me.bear) this.p[me.bear].at = me.at;
    this.look(me);
  },
  // 함께 든 것이 내가 가려던 데와 다른 쪽으로 끌린다. 잠깐이면 길이 굽은 것이다. 이어지면 어디로 가져가는지 묻고,
  // 같은 데로 가는 것이면 그대로 가고, 다른 데면 그 사람을 거드는 값과 내 일의 값을 견줘 따르거나 놓는다
  drawnOff(me) {
    const g = me.drawn,
      x = me.grip ? me.grip.x : P_(me.bear);
    let K = me.mem.yank;
    me.drawn = null;
    if (g.t < this.t - 1) return false;
    if (K?.w !== g.w || K.x !== x) K = me.mem.yank = { w: g.w, x, n: 0 };
    if (++K.n < 2) return false;
    if (K.asked === undefined) {
      K.asked = this.t;
      this.say(me, { to: g.w, c: ask(me.id, { a: HAND, w: g.w, x, to: '?' }) });
      return false;
    }
    if (K.to !== undefined && K.to === (me.dest ?? me.plan[0]?.to)) return false;
    /* 대답을 기다리고 버텨 보는 동안(분). 둘이 똑같으면 누가 먼저 그만두는지는 우연이다. 잠정 */ K.wait ??= 4 + this.pick(4, 91, me.id);
    if (this.t - K.asked < (K.to === undefined ? K.wait : K.wait - 3)) return false;
    const v = aids(me, g.w, M.handsOf(me, this.view(me)));
    if (v > (me.val ?? 0)) {
      this.set(me, { why: '정', v, whom: g.w, goal: { with: g.w, x, from: me.at, got: 1, t0: this.t }, s: [{ a: '쉬기', n: 2, x }] });
      return true;
    }
    const b = me.bear;
    this.stop(me);
    if (b) me.plan = [loose(P_(b), 1, this.where(me))];
    return true;
  },
  // 앞에 선 사람이 걸은 만큼, 같은 것을 든 사람은 든 자리만큼 떨어져 딸려 온다. 저마다 가려던 뜻은 그대로 남는다
  hauls(me) {
    const L = me.grip?.up ? me.grip : null,
      F = this.crewOf(me).filter((q) => q !== me),
      half = L ? (KIND(L.x).half ?? bodyOf(L.x).size[0]) : 0;
    if (L) L.moved = 1;
    const T = (me.tow ??= [[me.x, me.z], ...(F[0] ? [[F[0].x, F[0].z]] : [])]),
      p = T[0];
    if (sq(me.x - p[0]) + sq(me.z - p[1]) > 0.04) T.unshift([me.x, me.z]);
    const back = (need) => {
      let d = 0;
      for (let i = 1; i < T.length; i++) {
        const e = sqrt(sq(T[i][0] - T[i - 1][0]) + sq(T[i][1] - T[i - 1][1]));
        if (d + e >= need) {
          const t = (need - d) / (e || 1);
          return [T[i - 1][0] + (T[i][0] - T[i - 1][0]) * t, T[i - 1][1] + (T[i][1] - T[i - 1][1]) * t];
        }
        d += e;
      }
      return null;
    };
    let side = 0;
    for (const q of F) {
      const end = q.path?.at(-1),
        far = L && L.by[q.id] !== L.by[me.id],
        a = back(far ? 2 * half - 2 * HOLD : 0.7 + 0.5 * side++);
      if (a) {
        this.trail[q.id] = [[q.x, q.z], a];
        q.fx = me.x - a[0];
        q.fz = me.z - a[1];
        [q.x, q.z] = a;
      }
      q.path = end && (me.path || q.dest !== me.at) && sq(end[0] - q.x) + sq(end[1] - q.z) > 0.04 ? [...this.goes(q, [q.x, q.z], end)] : null;
      q.pose = null;
      q.at = me.path || q.path ? null : me.at;
    }
    if (L) {
      /* 든 것의 길이는 몇이 들든 그대로다: 앞에 든 자리와 그 뒤로 끌린 쪽에서 두 끝이 나온다 */ const e = L.by[me.id] === 'b' ? ['b', 'a'] : ['a', 'b'],
        z = back(2 * half - 2 * HOLD) ?? [L[e[1]][0], L[e[1]][2]],
        d = [z[0] - me.x, z[1] - me.z],
        n = sqrt(d[0] * d[0] + d[1] * d[1]) || 1,
        put = (r) => {
          const x = me.x + (d[0] / n) * r,
            y = me.z + (d[1] / n) * r;
          return [r3(x), r3(this.soilY(x, y) + 1.2), r3(y)];
        };
      L[e[0]] = put(-HOLD);
      L[e[1]] = put(2 * half - HOLD);
    }
    while (T.length > 12) T.pop();
    if (!me.path) me.tow = null;
  },
  // 사람의 몸을 쥔다. 등에 업거나, 이미 쥔 사람이 있으면 함께 든다
  takesUp(me, s) {
    const q = this.p[num(s.x)];
    if (!q || q.buried || q.away) return false;
    if (me.bear === q.id) return true;
    if (sq(q.x - me.x) + sq(q.z - me.z) > 6 || !this.open(q, me) || !(q.dead || q.down)) return false;
    if (this.footY(me) - this.footY(q) > 1.1) {
      const h = this.haul(me, s, q);
      if (h !== true) return h;
    }
    if (q.pin) {
      const r = this.unpin(me, s, q);
      if (r !== true) return r === false ? false : undefined;
    }
    const by = this.p.filter((o) => o && o !== me && o.bear === q.id).map((o) => o.id),
      /* 곁에서 같이 들려는 사람의 힘까지 더해 무게를 넘어야 들린다. 모자라면 기다린다 */ H = this.p.filter(
        (o) => o && (o === me || o.bear === q.id || (o.plan[0]?.a === s.a && o.plan[0].x === s.x && sq(o.x - q.x) + sq(o.z - q.z) < 6)),
      );
    if (H.reduce((n, o) => n + M.strong(o), 0) * HOW.얹음.bears < this.mass(q)) return (s.w8 = (s.w8 ?? 0) + 1) > 20 ? false : undefined;
    me.bear = q.id;
    delete me.mem.yank;
    if (!by.length) q.carried = me.id;
    q.inbed = false;
    q.crawl = null;
    q.path = null;
    delete q.lay0;
    this.emit({ w: me.id, a: '잇기', how: s.how, x: s.x, n: 1, ...(by.length ? { by } : {}) });
    return true;
  },
  // 끈을 조각에 두른다. 감은 만큼 버틴다
  winds(me, s) {
    const f = this.spanAt(s.on.k),
      q = f?.parts[nearestLike(f.parts, s.on.q)],
      id = P_(me.id);
    if (!q || !this.reaches(me, q, s.on.q)) return false;
    if (this.has(id, s.x) < 1 || (s.did ?? 0) >= s.n) return this.wrapUp(me, f);
    const v = this.deft(me, q);
    this.begins(me, s, { a: '잇기', how: '두름', on: { k: f.k, q } }, this.palm(me, q), (WIND * (s.n - (s.did ?? 0)) - (s.spent ?? 0)) / v, {
      a: '잇기',
      how: '두름',
      x: s.x,
      n: s.n,
      to: f.ref,
      raise: f.k,
    });
    this.handOn(q, me);
    s.spent = (s.spent ?? 0) + v;
    me.g.피로 = Math.min(100, me.g.피로 + 0.05);
    if (s.spent < WIND) return;
    s.spent -= WIND;
    s.did = (s.did ?? 0) + 1;
    for (const l of this.take(id, s.x, 1)) this.ended(l, '묶음', me.id, s.x);
    q.ties = (q.ties ?? 0) + 1;
    if (s.did < s.n) return;
    return this.wrapUp(me, f);
  },
  wrapUp(me, f) {
    me.doing = null;
    if (f?.over) this.bearFree(f, this.gustNow());
    return true;
  },
  // 남이 손대고 있는 조각을 맞잡아 준다. 그 사람이 손을 떼면 놓는다
  steadies(me, s) {
    const f = this.spanAt(s.from.k),
      at = s.from.q,
      o = this.p.find((q) => q?.doing?.act?.on?.q && q !== me && !q.doing.with && same(q.doing.act.on.q, at));
    if (!o || !this.reaches(me, at, at)) {
      if (me.doing?.s === s) me.doing = null;
      if (!o) return true;
      if ((s.tries = (s.tries ?? 0) + 1) > 6) return false;
      return this.shift(me, this.around(me, at.from?.[0] ?? midOf(at)[0], at.from?.[1] ?? midOf(at)[2])) ? undefined : false;
    }
    this.begins(me, s, { a: '잇기', how: '쥠', on: s.from }, this.palm(me, at), o.doing.left, {
      a: '잇기',
      how: '쥠',
      x: s.x,
      n: 1,
      from: s.from.k,
      by: [o.id],
      raise: s.from.k,
    });
    me.doing.with = o.id;
    const q = f?.parts[nearestLike(f.parts, at)];
    if (q) this.handOn(q, me);
    me.g.피로 = Math.min(100, me.g.피로 + 0.03);
    me.g.외로움 = Math.max(0, me.g.외로움 - 0.15);
    return undefined;
  },
  handOn(q, me) {
    (q.held ??= {})[me.id] = this.t;
  },
  // 손이 닿나: 서서 일할 데로 봐 둔 곳 곁이거나, 조각 곁이다
  reaches(me, q, o) {
    const at = o.from ?? q.from,
      d = [q.b[0] - q.a[0], q.b[2] - q.a[2]],
      n = d[0] * d[0] + d[1] * d[1],
      t = n ? Math.max(0, Math.min(1, ((me.x - q.a[0]) * d[0] + (me.z - q.a[2]) * d[1]) / n)) : 0;
    return (at && sq(at[0] - me.x) + sq(at[1] - me.z) < 2.9) || sq(q.a[0] + d[0] * t - me.x) + sq(q.a[2] + d[1] * t - me.z) < 2.9;
  },
  palm(me, q) {
    const m = midOf(q);
    return [r3(m[0]), r3(Math.max(0.1, Math.min(2, m[1]))), r3(m[2])];
  },
  // 솜씨와, 맞잡아 주는 손만큼 빠르다
  deft(me, q) {
    const n =
      this.p.filter((o) => o && o !== me && o.doing?.with === me.id && o.doing.act?.on?.q && same(o.doing.act.on.q, q)).length +
      (me.grip ? Object.keys(me.grip.by).length - 1 : 0);
    /* 손이 하나 붙을 때마다, 솜씨가 있을수록 빠르다. 잠정 */ return (1 + 0.6 * n) / (1.5 - 0.6 * (me.sk[JOIN.key] ?? 0));
  },
  // ---- 끊기
  frees2(me, s) {
    if (s.from?.q) return this.unties(me, s);
    if (isBody(s.x)) return s.to?.xz ? this.laysDown(me, s) : null;
    if (s.to?.q) return this.seats(me, s);
    if (s.to?.xz) return this.pours(me, s);
    return me.grip?.x === s.x ? (this.ungrip(me), true) : null;
  },
  // 쥔 것을 거기 대고 놓는다. 받치는 것이 그대로 있어야 놓인다. 놓은 것이 서 있을지는 힘의 법칙이 정한다
  seats(me, s) {
    const { k, q, on, lash, role } = s.to,
      x = s.x,
      id = P_(me.id),
      many = lumps(q) > 1,
      L = me.grip?.x === x ? me.grip : null,
      sk = me.sk[JOIN.key] ?? 0,
      n = many ? Math.min(s.n, Math.floor(this.has(id, x))) : 1;
    let f = this.spanAt(k);
    if (L ? !L.up : this.has(id, x) < 1) return false;
    if (!this.reaches(me, q, q)) return false;
    const idx = (o) => (o ? nearestLike(f?.parts, o) : -1),
      was = f?.parts[idx(q)],
      full = was && was.grow === undefined && [0, 1, 2].every((i) => abs(midOf(was)[i] - midOf(q)[i]) < 0.06);
    /* 그새 누가 놓았거나 받칠 것이 없어졌다. 다시 본다 */ if (full || on.some((o) => o && idx(o) < 0)) return false;
    /* 대고 놓는 데 드는 때(분): 무거울수록, 짐이 많을수록. 잠정 */ const all = many ? 4 + 2 * n : 5 + 0.3 * X[x].w,
      v = this.deft(me, q);
    this.begins(me, s, { a: '끊기', on: { k, q } }, this.palm(me, q), (all - (s.spent ?? 0)) / v, { a: '끊기', x, n, to: refOf(k), raise: k });
    if (midOf(q)[1] > JOIN.step.reach && !q.post) me.doing.step = 1;
    s.spent = (s.spent ?? 0) + v;
    me.g.피로 = Math.min(100, me.g.피로 + (q.big ? 0.08 : 0.05));
    if (D && this.deepAt(me.x, me.z) > 0.05) me.wet = Math.min(60, me.wet + 1);
    if (s.spent < all) return;
    me.doing = null;
    const by = L
      ? Object.keys(L.by)
          .map(Number)
          .filter((o) => o !== me.id)
      : this.p.filter((o) => o?.doing?.with === me.id).map((o) => o.id);
    let l = L?.l;
    if (L) {
      this.loads = this.loads.filter((o) => o !== L);
      for (const o of Object.keys(L.by)) {
        this.p[o].grip = null;
        this.p[o].tow = null;
      }
    } else [l] = this.take(id, x, n);
    if (!l) return false;
    if (!f) {
      f = isStood(k)
        ? { ...stoodOf(k), parts: [], done: 0, by: me.id, t: this.t }
        : { k, ref: refOf(k), by: me.id, t: this.t, wet: 0, parts: [], ...structuredClone(role ?? LID) };
      (isStood(k) ? this.stood : (this.frames ??= [])).push(f);
    }
    const lot = { made: l.made, id: l.id, h: l.h };
    if (many) {
      /* 짐을 쌓아 올린다. 쌓은 만큼 높아진다 */ let o = was?.grow === undefined ? null : was;
      const whole = lumps(q);
      if (!o) {
        o = { ...structuredClone(q), rests: on.map(idx), up: this.t, w: me.id, wet: 0, grow: 0, lot };
        delete o.crushed;
        f.parts.push(o);
      }
      o.on = o.rests.filter((i) => i >= 0);
      o.grow += n;
      const t = Math.min(1, o.grow / whole);
      o.b = q.a.map((w, i) => r3(w + (q.b[i] - w) * Math.max(0.15, t)));
      o.kg = Math.round(q.kg * t);
      if (o.grow >= whole) {
        delete o.grow;
        o.b = q.b.slice();
        o.kg = q.kg;
      }
    } else {
      const up = q.post ? q.deep : 0,
        rise = (p) => [p[0], r3(p[1] + up + (q.bed ? this.raisedAt(q.p) : 0)), p[2]],
        o = {
          x,
          r: q.r,
          a: rise(q.a),
          b: rise(q.b),
          ...(q.p ? { p: rise(q.p) } : {}),
          rests: on.map(idx),
          from: q.from,
          ...(q.post ? { post: 1, deep: 0 } : {}),
          ...Object.fromEntries(SIT.filter((i) => q[i]).map((i) => [i, q[i]])),
          ...(q.lap ? { lap: q.lap } : {}),
          up: this.t,
          w: me.id,
          ties: 0,
          q: r3(Math.min(1, 0.5 + 0.45 * sk + (this.dice(131) % 100) / 700)),
          on: [],
          lot,
        };
      f.parts.push(o);
      o.on = o.rests.filter((i) => i >= 0);
      const j = lash ? idx(lash) : -1;
      if (j >= 0 && j < f.parts.length - 1) {
        o.lash = j;
        f.parts[j].lash = f.parts.length - 1;
      }
      this.handOn(o, me);
    }
    this.fv = (this.fv ?? 0) + 1;
    shapeOf(f);
    if (!q.post || many) this.emit({ w: me.id, a: '바꿈', out: x, n, ok: true, raise: k, sit: sitOf(q), ...(by.length ? { by } : {}) });
    me.sk[JOIN.key] = sk + (1 - sk) * (many ? 0.004 : 0.02);
    me.worked = this.t;
    if (L)
      for (const o of by) me.mem.say.push({ to: o, c: feels(me.id, 1, { a: '바꿈', w: o, out: x, raise: k, sit: sitOf(q), t: this.t }), t: this.t });
    this.show(me.id, x, n, '남김', f.ref, midOf(q));
    if (many) this.settles(f, me);
    if (f.over) this.bearFree(f, this.gustNow());
    this.allSee();
    return true;
  },
  raisedAt(p) {
    const c = p ? cellAt(p[0], p[2]) : -1;
    return c < 0 || !this.sea ? 0 : Math.max(0, this.sea.cut[c] / U);
  },
  // 서 있던 것을 푼다. 내려놓을 힘이 되면 곁에 내려놓고, 안 되면 떨어진다
  unties(me, s) {
    const f = this.spanAt(s.from.k),
      j = nearestLike(f?.parts, s.from.q);
    if (j < 0) return false;
    const q = f.parts[j],
      all = 6 + 0.55 * X[q.x].w /* 푸는 데 드는 때(분). 잠정 */,
      v = this.deft(me, q);
    if (!this.reaches(me, q, q)) return false;
    this.begins(me, s, { a: '끊기', on: { k: f.k, q } }, this.palm(me, q), (all - (s.spent ?? 0)) / v, {
      a: '끊기',
      x: q.x,
      n: 1,
      from: f.ref,
      raise: f.k,
    });
    s.spent = (s.spent ?? 0) + v;
    me.g.피로 = Math.min(100, me.g.피로 + 0.05);
    if (s.spent < all) return;
    me.doing = null;
    if (f.done && f.drip) f.fix = 1;
    if (X[q.x].w <= HEAVE * M.strong(me)) this.loosen(f, j, me);
    else this.comesDown(f, j, me);
    this.emit({ w: me.id, a: '바꿈', out: q.x, n: 1, ok: true, raise: f.k, sit: 'off' });
    for (const q of this.p) if (q && !q.sleep && !q.away && (q === me || this.sees3(q, me.x, me.z))) this.repic(q, f.k);
    this.allSee();
    return true;
  },
  // 붙든 것이 없어진 조각이 제 무게로 떨어진다
  comesDown(f, j, me) {
    const q = f.parts[j],
      m = midOf(q),
      ref = this.nearRef(m[0], m[2]),
      l = { n: 1, made: q.lot?.made ?? [], id: q.lot?.id, h: q.lot?.h ?? [], day: this.t },
      p = [r3(m[0]), r3(Math.max(m[1], (q.r ?? 0.05) + 0.02)), r3(m[2]), ...flatOf(q).q.map((v) => Math.round(v * 1e4) / 1e4)];
    this.unlink(f.parts, j);
    for (const r of f.parts) r.on = r.rests.filter((i) => i >= 0);
    if (q.ties) this.put(ref, JOIN.cord.x, [{ n: q.ties, made: [], day: this.t }], { how: '풀어 놓음', w: me?.id ?? 0 });
    this.put(ref, q.x, [l], { how: '놓침', w: me?.id ?? 0 });
    l.P = [p];
    f.done = 0;
    this.fv = (this.fv ?? 0) + 1;
    if (!f.parts.length) this.frames = this.frames?.filter((o) => o !== f);
    else shapeOf(f);
    this.tumble(ref, [{ x: q.x, l, i: 0, p, b: bodyOf(q.x), v: [0, 0, 0] }], { how: '놓침', w: me?.id ?? 0 });
  },
  // 부리는 것을 쏟는다. 쌓이는 것은 낮은 데부터 차고, 비탈지면 옆으로 흘러내린다
  pours(me, s) {
    const x = s.x,
      id = P_(me.id),
      at = s.to.xz,
      c = cellAt(...at),
      k = s.k;
    if (this.has(id, x) < 1 || sq(at[0] - me.x) + sq(at[1] - me.z) > 7) return false;
    const n = Math.min(s.n, Math.floor(this.has(id, x)));
    if (!X[x].vol || !D || c < 0 || !inBed(...at)) {
      const L = this.take(id, x, n);
      for (const l of L) l.P = [[r3(at[0]), r3(this.soilY(...at) + (bodyOf(x).size[1] ?? 0.05)), r3(at[1]), 1, 0]];
      this.put(this.nearRef(...at), x, L, { how: '놓음', w: me.id });
      this.emit({ w: me.id, a: '끊기', x, n, to: this.nearRef(...at) });
      return true;
    }
    this.begins(me, s, { a: '끊기', on: { xz: at } }, [at[0], 0, at[1]], 3 - (s.spent ?? 0), {
      a: '끊기',
      x,
      n,
      to: k ?? this.nearRef(...at),
      raise: k,
    });
    s.spent = (s.spent ?? 0) + 1;
    me.g.피로 = Math.min(100, me.g.피로 + 0.12);
    if (s.spent < 3) return;
    me.doing = null;
    for (const l of this.take(id, x, n)) this.ended(l, '쏟음', me.id, x);
    const C = [c, ...SIDE.map((d) => c + d)].filter((o) => o >= 0 && inBed(...midAt(o)));
    this.running();
    this.heapIn(C, x, n, Object.fromEntries(C.map((o) => [o, o === c ? 0 : SLUMP])));
    this.emit({ w: me.id, a: '바꿈', out: x, n, ok: true, raise: k, sit: 'fill' });
    const sk = me.sk[JOIN.key] ?? 0;
    me.sk[JOIN.key] = sk + (1 - sk) * 0.003;
    if (!this.run.fillBy?.includes(me.id)) (this.run.fillBy ??= []).push(me.id);
    const G = me.mem.site?.[k];
    if (G?.fill && !this.run.forded && this.passes(G.shore[1])) {
      this.run.forded = this.t;
      this.emit({ w: me.id, a: '지음', s: '섬', to: k, k, way: '메움', by: this.run.fillBy.filter((o) => o !== me.id) });
      this.levels();
    }
    return true;
  },
  // 쥔 몸을 거기 내려놓는다
  laysDown(me, s) {
    const q = this.p[num(s.x)],
      at = s.to?.xz ?? [me.x, me.z];
    if (me.bear !== q.id || sq(at[0] - me.x) + sq(at[1] - me.z) > 4) return false;
    for (const o of this.p) if (o?.bear === q.id) o.bear = 0;
    q.carried = 0;
    [q.x, q.z] = at;
    q.y = undefined;
    q.at = this.where(q);
    q.fx = 1;
    q.fz = 0;
    if (this.sea) q.lay0 = this.sea.z(cellAt(...at));
    if (me.mem.body?.[q.id]) me.mem.body[q.id] = [r3(at[0]), r3(at[1]), me.mem.body[q.id][2]];
    this.emit({ w: me.id, a: '끊기', x: s.x, n: 1, to: '땅' });
    return true;
  },
  // ---- 힘
  thrusts(me, s) {
    if (s.on?.xz) return this.scoops(me, s);
    if (s.on?.wet) return this.wipes(me, s);
    if (s.on?.q) return s.dir[1] < 0 ? this.drives(me, s) : this.propsUp(me, s);
    return false;
  },
  // 땅: 흙이 떨어져 나와 힘이 향한 쪽에 쌓인다. 뾰족하고 넓적할수록, 성길수록 많이 뜬다. 흙은 늘거나 사라지지 않는다
  scoops(me, s) {
    const S = this.sea,
      [x, z] = s.on.xz,
      c = cellAt(x, z),
      to = [x + s.dir[0], z + s.dir[2]],
      e = cellAt(...to);
    if (!S || c < 0 || c === e || sq(x - me.x) + sq(z - me.z) > 8) return false;
    const F = this.run?.fill?.[c],
      left = this.topOf(c) - s.til,
      sk = me.sk[WATER.key] ?? 0,
      act = { x: s.with ?? null, dir: s.dir, size: s.size, S: M.strong(me) },
      E = this.loosens(me, act, c) /* 연장과 흙의 물기와 방향이 정한다 */,
      /* 부어 둔 것은 헐거워 하나씩 집어 던지면 된다 */ v = F ? DIG * Math.min(1, M.strong(me) / 11) * s.size : E.v * (S.cut[c] > 0 ? LOOSE : 1);
    if (!F && s.v === undefined) M.felt(me, SOIL, act, E.k);
    if (!F && E.k < 0.01 && left > 0) return false; /* 이것으로는 땅이 안 파인다. 겪어 보고 안다 */
    if (left > 0) {
      this.begins(me, s, { a: '힘', on: s.on, dir: s.dir, til: s.til, k: s.k }, [x, 0.2, z], (left / U) * (A / v), {
        a: '힘',
        with: s.with ?? null,
        to: this.nearRef(x, z),
        dir: s.dir.map(r3),
        size: s.size,
        ...(s.k ? { dug: s.k } : {}),
      });
      me.g.피로 = Math.min(100, me.g.피로 + 0.09);
      s.v = (s.v ?? 0) + v;
      const n = Math.min(left, Math.floor((s.v / A) * U));
      s.v -= (n * A) / U;
      s.L = (s.L ?? 0) + (n * A * 1000) / U;
      if (F) {
        /* 기슭으로 걷는 것은 한 짐씩이다. 한 짐이 못 되는 힘은 다음 분에 보탠다 */ const did = this.shovels(F, c, n / U, e, to);
        s.v += (n / U - did.h) * A;
        s.L -= ((n / U - did.h) * A * 1000);
        /* 남은 것이 한 짐도 안 되면 더 걷을 것이 없다 */ const one = F.length && !(e >= 0 && inBed(...to)) ? X[F.at(-1)[0]].vol / A : 0;
        if (!did.stuck && (this.topOf(c) - s.til) / U > Math.max(one - 1e-9, 0) && (s.m = (s.m ?? 0) + 1) < 40) return;
      } else {
        S.dig(c, -n);
        if (e >= 0) S.dig(e, n);
        else S.lost = (S.lost ?? 0) + n;
      }
      if (!F && left - n > 0 && (s.m = (s.m ?? 0) + 1) < 40) return;
    }
    me.doing = null;
    if (F && !(s.L > 1e-6)) return true;
    if (F) this.run.v = (this.run.v ?? 0) + 1;
    this.emit({ w: me.id, a: '바꿈', n: Math.round(s.L ?? 0), ok: true, dug: s.k ?? 1 });
    me.sk[WATER.key] = sk + (1 - sk) * 0.015;
    me.worked = this.t;
    /* 누구를 눕히려고 그린 줄을 파기 시작했으면 남도 그 줄을 본다 */ for (const w in me.mem.pit ?? {})
      if (!this.p[w].buried && me.mem.pit[w].low.some((o) => o.c === c)) this.p[w].pit ??= me.mem.pit[w].at.slice();
    if (s.k && this.traces) this.traces(me, s.k, c);
    if (e >= 0) this.covers(e, me);
    const G = me.mem.site?.[s.k];
    if (F && G?.clog?.some((o) => o.c === c) && this.clogs(G.shore[1]) < 0.12) {
      this.levels();
      for (const q of this.p) if (q && !q.sleep && !q.away && (q === me || this.sees3(q, me.x, me.z))) this.repic(q, s.k);
      this.emit({ w: me.id, a: '지음', s: '틔움', to: s.k, k: s.k, way: '메움' });
    }
    for (const o of this.p) if (o && !o.sleep && !o.away) this.eye2(o);
    return true;
  },
  // 부어 둔 것을 위에서부터 걷는다. 물길에 던지면 거기 쌓이고, 기슭에 던지면 한 짐씩 놓인다. 한 짐이 못 되는 것은 떠내지 않고 그대로 둔다
  // 돌려주는 것: h 실제로 걷은 깊이(m), stuck 맨 위의 것이 한 짐도 안 되어 더는 못 걷나
  shovels(F, c, h0, e, to) {
    let h = h0,
      stuck = false;
    while (h > 1e-9 && F.length) {
      const o = F.at(-1);
      let d = Math.min(o[1], h);
      if (e >= 0 && inBed(...to)) {
        const T = (this.run.fill[e] ??= []);
        if (T.at(-1)?.[0] === o[0]) T.at(-1)[1] += d;
        else T.push([o[0], d]);
      } else {
        const y = o[0],
          V = X[y].vol,
          k = Math.floor((d * A) / V + 1e-9);
        if (k < 1) {
          stuck = o[1] * A < V - 1e-9;
          break;
        }
        d = (k * V) / A;
        for (let i = 0; i < k; i++) {
          const b = bodyOf(y).size,
            j = this.toss(133, 9),
            p = [r3(to[0] + ((j % 3) - 1) * 0.2), r3(to[1] + (Math.floor(j / 3) - 1) * 0.2)],
            up = this.things(this.nearRef(...p)).filter((q) => sq(q.p[0] - p[0]) + sq(q.p[2] - p[1]) < 0.03).length;
          this.put(this.nearRef(...p), y, [{ n: 1, made: [], day: this.t, P: [[p[0], r3(this.soilY(...p) + b[1] * (1 + 1.7 * up)), p[1], 1, 0]] }], {
            how: '걷어 냄',
          });
        }
      }
      o[1] -= d;
      h -= d;
      if (o[1] < 1e-6) F.pop();
    }
    if (!F.length) delete this.run.fill[c];
    return { h: h0 - h, stuck: stuck || !F.length };
  },
  // 고인 물을 손으로 쓸어 보낸다
  wipes(me, s) {
    const S = this.sea,
      [x, z] = s.on.wet,
      c = cellAt(x, z),
      e = cellAt(x + s.dir[0], z + s.dir[2]);
    if (!S || c < 0 || e < 0 || sq(x - me.x) + sq(z - me.z) > 4) return false;
    /* 벽 너머로는 못 쓸어 보낸다 */ if (this.split(x, z, ...midAt(e))) return false;
    this.begins(me, s, { a: '힘', on: s.on, dir: s.dir }, [x, 0.05, z], s.n - (s.spent ?? 0), {
      a: '힘',
      with: null,
      to: me.at,
      dir: s.dir.map(r3),
      size: s.size,
      wet: 1,
    });
    S.add(e, S.draw(c, 1.1)); /* 두 손으로 쓸어 보내는 양(L). 잠정 */
    me.g.피로 = Math.min(100, me.g.피로 + 0.12);
    if ((s.spent = (s.spent ?? 0) + 1) < s.n && S.depth(c) > 0.003) return;
    me.doing = null;
    return true;
  },
  // 세워 댄 것을 땅에 박는다. 여럿이 치면 그만큼 빨리 들어간다
  drives(me, s) {
    const f = this.spanAt(s.on.k),
      q = f?.parts.find((o) => o.post && o.x === s.on.q.x && sq(o.a[0] - s.on.q.a[0]) + sq(o.a[2] - s.on.q.a[2]) < 0.01);
    if (!q) return false;
    if (!this.reaches(me, q, s.on.q)) return false;
    const v = ((this.deft(me, q) * this.digging(me)) / SINK) * s.size,
      left = s.til - q.deep;
    this.begins(me, s, { a: '힘', on: { k: f.k, q }, dir: s.dir, til: s.til }, [q.a[0], 0.9, q.a[2]], left / v, {
      a: '힘',
      with: s.with ?? null,
      x: q.x,
      to: f.ref,
      dir: s.dir,
      size: s.size,
      raise: f.k,
    });
    this.handOn(q, me);
    const d = Math.min(left, v);
    q.deep = Math.round((q.deep + d) * 10000) / 10000;
    q.a[1] = Math.round((q.a[1] - d) * 10000) / 10000;
    q.b[1] = Math.round((q.b[1] - d) * 10000) / 10000;
    me.g.피로 = Math.min(100, me.g.피로 + 0.1);
    if (D && this.deepAt(me.x, me.z) > 0.05) me.wet = Math.min(60, me.wet + 1);
    if (q.deep < s.til - 0.001) return;
    this.fv = (this.fv ?? 0) + 1;
    const by = this.p.filter((o) => o?.doing?.with === me.id).map((o) => o.id);
    this.emit({ w: me.id, a: '바꿈', out: q.x, n: 1, ok: true, raise: f.k, sit: sitOf(q), deep: r3(q.deep), ...(by.length ? { by } : {}) });
    this.allSee();
    return this.wrapUp(me, f);
  },
  // 걸친 것을 떠받쳐 올린다. 맨 데는 느슨해지고, 거기 얹힌 것은 건너편 받침을 축으로 따라 기운다
  propsUp(me, s) {
    const f = this.spanAt(s.on.k),
      j =
        f?.parts.findIndex(
          (o) => o.x === s.on.q.x && sq(midOf(o)[0] - midOf(s.on.q)[0]) + sq(midOf(o)[2] - midOf(s.on.q)[2]) < 0.05 && !!o.bar === !!s.on.q.bar,
        ) ?? -1,
      q = f?.parts[j];
    if (!q) return false;
    if (!this.reaches(me, q, s.on.q)) return false;
    const P = f.parts,
      v = 0.02 * this.deft(me, q) * s.size /* 1분에 떠받쳐 올리는 높이(m). 잠정 */,
      left = s.til - q.a[1];
    if (left <= 0.005) return this.wrapUp(me, f);
    this.begins(me, s, { a: '힘', on: { k: f.k, q }, dir: s.dir, til: s.til }, this.palm(me, q), left / v, {
      a: '힘',
      with: null,
      x: q.x,
      to: f.ref,
      dir: s.dir,
      size: s.size,
      raise: f.k,
    });
    const dy = Math.min(left, v),
      up = new Set([j]);
    for (let n = -1; n !== up.size;) {
      n = up.size;
      P.forEach((o, i) => o.rests.some((r) => up.has(r)) && up.add(i));
    }
    const T = P.find((o) => o.rests.includes(j)),
      h = T ? T.rests.find((r) => r !== j && r >= 0) : undefined,
      m = midOf(q),
      e = !T ? null : h !== undefined ? midOf(P[h]) : T.a[1] < T.b[1] ? T.a : T.b,
      d = e ? [m[0] - e[0], m[2] - e[2]] : [1, 0],
      dd = d[0] * d[0] + d[1] * d[1] || 1,
      lift = (p) => (p[1] = r3(p[1] + dy * (e ? ((p[0] - e[0]) * d[0] + (p[2] - e[2]) * d[1]) / dd : 1)));
    for (const i of up) {
      const o = P[i];
      if (i === j) for (const p of [o.a, o.b]) p[1] = r3(p[1] + dy);
      else for (const p of [o.a, o.b, ...(o.p ? [o.p] : [])]) lift(p);
    }
    for (const r of q.rests) if (r >= 0 && P[r].post) P[r].b[1] = r3(P[r].b[1] + dy);
    if (q.ties) {
      const c = this.store[f.ref] ? f.ref : this.nearRef(m[0], m[2]);
      this.put(c, JOIN.cord.x, [{ n: q.ties, made: [], day: this.t }], { how: '풀어 놓음', w: me.id });
      q.ties = 0;
    }
    f.done = 0;
    f.fix = 1;
    this.handOn(q, me);
    this.fv = (this.fv ?? 0) + 1;
    shapeOf(f);
    me.g.피로 = Math.min(100, me.g.피로 + 0.07);
    if (left - dy > 0.005) return;
    return this.wrapUp(me, f);
  },
  // ---- 자세
  leans(me, s) {
    // 그릇을 기울인다: 물에 잠기면 차고, 물 밖이면 쏟아진다. 차는 양은 그릇의 부피까지다
    const L = me.hand[s.x],
      l = L?.find((o) => o.fill > 0.05) ?? L?.[0],
      c = cellAt(...s.xz),
      S = this.sea;
    if (!l || !S || c < 0 || sq(s.xz[0] - me.x) + sq(s.xz[1] - me.z) > 4) return false;
    this.turn(me, { x: s.xz[0], z: s.xz[1] });
    me.g.피로 = Math.min(100, me.g.피로 + 0.12);
    let n = 0;
    if (l.fill > 0.05) {
      n = -S.add(c, l.fill);
      delete l.fill;
    } else {
      for (const o of [c, ...SIDE.map((d) => c + d)]) if (o >= 0 && roomOf(o) === roomOf(c) && S.depth(o) > 0.002) n += S.draw(o, holdsOf(s.x) - n);
      if (n > 0) l.fill = n;
    }
    this.emit({ w: me.id, a: '자세', pose: '기울이기', x: s.x, L: Math.round(n * 10) / 10 });
    return true;
  },
  // ---- 법칙: 손을 떼면 매이지도 박히지도 않은 것은 떨어진다
  unheld() {
    for (const f of [...(this.frames ?? []), ...(this.stood ?? [])]) {
      let gone = null;
      for (const q of f.parts) {
        if (!q.held) continue;
        for (const w in q.held) if (this.t - q.held[w] > 2) delete q.held[w];
        if (Object.keys(q.held).length) continue;
        delete q.held;
        (gone ??= []).push(q);
      }
      if (!gone) continue;
      for (const q of gone)
        if (q.post && !(q.base > 0) && q.deep < SHY) {
          const j = f.parts.indexOf(q);
          if (j >= 0 && !f.parts.some((o) => o.rests.includes(j))) this.comesDown(f, j, null);
        }
      if (!f.parts.length || this.bearFree(f, this.gustNow())) continue;
      this.settles(f, this.p[gone[0].w]);
    }
  },
  // 본디 서 있던 것은 빠진 조각이 없으면 도로 선 것이다
  settles(f, me) {
    if (!isStood(f.k) || f.done || f.parts.some((o) => o.held)) return;
    this.whole(f);
    if (f.done && me)
      this.emit({
        w: me.id,
        a: '지음',
        s: '고침',
        to: f.ref ?? refOf(f.k),
        k: f.k,
        way: '위',
        by: [...new Set(f.parts.filter((o) => o.up >= f.t && o.w).map((o) => o.w))].filter((o) => o !== me.id),
      });
  },
};
// 이어진 것의 모양에서 읽는 것: 어디가 가운데인가, 덮은 것이 어느 쪽으로 얼마나 기울었나, 누울 자리가 몇인가
export const shapeOf = (f) => {
  if (!f.over) return;
  let x0 = 1e9,
    x1 = -1e9,
    z0 = 1e9,
    z1 = -1e9,
    top = null;
  const beds = new Set();
  for (const q of f.parts) {
    for (const p of [q.a, q.b]) {
      x0 = Math.min(x0, p[0]);
      x1 = Math.max(x1, p[0]);
      z0 = Math.min(z0, p[2]);
      z1 = Math.max(z1, p[2]);
    }
    if (q.bed) beds.add(q.bed);
    else if ((q.sheet && !q.side) || (q.slope && !top)) {
      const d = [q.b[0] - q.a[0], q.b[1] - q.a[1], q.b[2] - q.a[2]],
        n = sqrt(d[0] * d[0] + d[2] * d[2]);
      if (n > 0.05 && abs(d[1]) > 0.01 * n && (!top || (q.sheet && !top.sheet))) {
        const s = d[1] < 0 ? 1 : -1;
        top = { sheet: q.sheet, tilt: r3(abs(d[1]) / n), dir: [r3((s * d[0]) / n), r3((s * d[2]) / n)] };
      }
    }
  }
  if (top) {
    f.tilt = top.tilt;
    f.dir = top.dir;
  }
  f.g = { ...(f.g ?? {}), cx: r3((x0 + x1) / 2), cz: r3((z0 + z1) / 2), C: [], up: f.dir };
  if (beds.size) f.rest = beds.size;
};
