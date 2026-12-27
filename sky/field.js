// 문 너머의 셈. 마을의 한 걸음은 1분이지만 여기서는 0.05초다. 누가 무엇을 보고 들었는지에서 몸짓이 나온다
// 들어서고, 둘러보고, 대공이 알아차리고, 싸운다. 법칙은 war.js, 마음은 nerve.js 에 있고 여기서는 누가 무엇을 보고 듣는지를 잇는다
import { bid, core } from './said.js';
import { PEOPLE } from './land.js';
import { ALTAR } from './solid.js';
import { SOLID, KNEEL, REST, GATE, hit, edge } from './ash.js';
import { LAW, HOLD, SEND, EMBERS, PARTS, body, shell, hurtOf, legs, cracks, covers, windOf } from './war.js';
import { brave, lordly, mark, hear, saw } from './nerve.js';
export const DT = 0.05;
const sq = (v) => v * v,
  D = (a, b) => Math.sqrt(sq(a.x - b.x) + sq(a.z - b.z)),
  turnTo = (a, b) => {
    let d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
  };
const mix = (s, a, b) => {
  let h = Math.imul(s ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(a + 0x7f4a7c15, 0xc2b2ae35) ^ Math.imul(b + 0x165667b1, 0x27d4eb2f);
  h ^= h >>> 15;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const SHOUT = 0.2;
export class Field {
  constructor(ids, seed = 1, all = ids.length) {
    this.t = 0;
    this.seed = seed;
    this.n = 0;
    this.gate = 0;
    this.want = 1;
    this.ev = [];
    this.said = [];
    this.fell = KNEEL.map(() => false);
    this.over = false;
    this.walls = [];
    this.worn = {};
    this.gone = {};
    this.embers = EMBERS.map(([x, z], i) => ({ i, x, z, q: 1 }));
    this.door = { x: GATE[0], z: GATE[1] };
    this.lent = 0.7;
    this.done = 0;
    this.drain = 0;
    this.glow = null;
    this.tale = [];
    this.all = all;
    this.p = [];
    ids.forEach((id, i) => this.enter(id, 1.4 + i * 1.5));
    this.duke = { x: REST[0], z: REST[1], d: 0, hy: 0, wake: -1, mem: {}, foe: 0, n: 0, sip: -9, sipN: 0, next: 0, act: '', mv: false, ...shell() };
  }
  // 문을 지나 들어온 사람. 들어온 차례대로 선다
  enter(id, due = this.t + 0.3) {
    if (this.p.some((q) => q.id === id)) return;
    const P = PEOPLE[id];
    this.p.push({
      id,
      kind: P.kind,
      model: P.model,
      t: P.t,
      x: GATE[0],
      z: GATE[1] - 0.05,
      d: Math.PI,
      v: 0,
      mv: false,
      act: '',
      in: false,
      home: false,
      due,
      to: null,
      path: null,
      mem: {},
      wait: 0,
      look: null,
      shy: 0,
      kit: P.kit ?? [],
      ...body(P.kit ?? []),
      still: 0,
      bear: 0,
      borne: 0,
      leaving: false,
      next: 0,
      guard: false,
      why: '',
    });
  }
  rnd(k) {
    return mix(this.seed, Math.round(this.t * 20), k * 131 + this.n++);
  }
  pop() {
    const e = this.ev;
    this.ev = [];
    return e;
  }
  // ---- 지각: 앞의 넓은 각 안에 있고, 사이에 가린 것이 없어야 본다. 가까운 소리는 뒤에서도 듣는다
  clear(a, b, tall = 0) {
    const n = Math.ceil(D(a, b) / 0.3);
    for (let i = 1; i < n; i++) {
      const x = a.x + ((b.x - a.x) * i) / n,
        z = a.z + ((b.z - a.z) * i) / n;
      for (const [k, o] of SOLID.entries()) if (!this.gone[k] && o.made.high > (tall && o.r > 1 ? 9 : 1.6) && hit(o, x, z, 0)) return false;
    }
    return true;
  }
  sees(a, b, tall) {
    const d = D(a, b);
    return d < 30 && (d < 1.2 || Math.abs(turnTo(a.d + (a.hy ?? 0), Math.atan2(b.x - a.x, b.z - a.z))) < 1.25) && this.clear(a, b, tall);
  }
  tell(p, to, c) {
    this.said.push({ a: '말', w: p.id, to, loud: SHOUT, c, t: this.t });
    p.mouth = this.t + 1.6;
    for (const q of this.p) if (q !== p && q.in && !q.dead && D(p, q) < 15) hear(q, p.id, c, this.t); /* 싸움터에서는 목청껏 외친다 */
  }
  // 문이 닫혔을 때 저쪽 제단에서 비는 힘
  pray() {
    return !this.want || this.gate < 0.98 ? this.p.reduce((n, p) => n + (p.in && p.act === '꿇음' && !p.down ? 0.35 + 0.65 * p.t.믿음 : 0), 0) : 0;
  }
  mates(p) {
    return this.p.filter((q) => q !== p && q.in && !q.borne);
  }
  // ---- 걸음: 막힌 것과 남을 돌아간다
  block(x, z) {
    return edge(x, z) > -0.7 || SOLID.some((o, i) => !this.gone[i] && hit(o, x, z, 0.34));
  }
  route(p, x, z) {
    const g = 0.4,
      K = (i, j) => (i + 256) * 1024 + j + 256,
      s = [Math.round(p.x / g), Math.round(p.z / g)],
      e = [Math.round(x / g), Math.round(z / g)],
      N = new Map([[K(...s), { i: s[0], j: s[1], c: 0, p: null }]]),
      Q = [N.get(K(...s))];
    let best = null,
      bd = 1e9;
    for (let n = 0; Q.length && n < 5000; n++) {
      let k = 0;
      for (let i = 1; i < Q.length; i++) if (Q[i].f < Q[k].f) k = i;
      const a = Q[k];
      Q[k] = Q.at(-1);
      Q.pop();
      if (a.done) continue;
      a.done = 1;
      const h = Math.sqrt(sq(a.i - e[0]) + sq(a.j - e[1]));
      if (h < bd) {
        bd = h;
        best = a;
      }
      if (h < 0.8) break;
      for (let u = -1; u < 2; u++)
        for (let v = -1; v < 2; v++) {
          if (!u && !v) continue;
          const i = a.i + u,
            j = a.j + v,
            key = K(i, j);
          if (this.block(i * g, j * g)) continue;
          const c = a.c + (u && v ? 1.414 : 1);
          let b = N.get(key);
          if (!b) N.set(key, (b = { i, j, c: 1e9 }));
          if (b.done || c >= b.c) continue;
          b.c = c;
          b.p = a;
          b.f = c + Math.sqrt(sq(i - e[0]) + sq(j - e[1]));
          Q.push(b);
        }
    }
    const P = [];
    for (let a = best; a?.p; a = a.p) P.unshift([a.i * g, a.j * g]);
    const see = (a, b) => {
        const n = Math.ceil(Math.sqrt(sq(a[0] - b[0]) + sq(a[1] - b[1])) / 0.2);
        for (let i = 1; i < n; i++) if (this.block(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)) return false;
        return true;
      },
      out = [];
    let k = [p.x, p.z],
      i = 0;
    while (i < P.length) {
      let j = P.length - 1;
      while (j > i && !see(k, P[j])) j--;
      out.push(P[j]);
      k = P[j];
      i = j + 1;
    }
    if (!this.block(x, z)) out.push([x, z]);
    return out;
  }
  go(p, x, z, v = 1.5) {
    if (p.to && Math.abs(p.to[0] - x) + Math.abs(p.to[1] - z) < 0.35) {
      p.to[2] = v;
      return;
    }
    p.to = [x, z, v];
    p.path = this.free(p, x, z) ? [[x, z]] : this.route(p, x, z);
  }
  free(p, x, z) {
    const n = Math.ceil(Math.sqrt(sq(x - p.x) + sq(z - p.z)) / 0.25);
    if (this.block(x, z)) return false;
    for (let i = 1; i < n; i++) if (this.block(p.x + ((x - p.x) * i) / n, p.z + ((z - p.z) * i) / n)) return false;
    return true;
  }
  halt(p) {
    p.to = p.path = null;
    p.mv = false;
    p.v = 0;
  }
  walk(p) {
    const n = p.path?.[0];
    p.mv = !!n;
    if (!n) {
      p.v = 0;
      if (p.to) p.to = null;
      if (p.look) p.d += turnTo(p.d, Math.atan2(p.look.x - p.x, p.look.z - p.z)) * Math.min(1, DT * 5);
      return;
    }
    const v = p.to[2],
      dx = n[0] - p.x,
      dz = n[1] - p.z,
      d = Math.sqrt(dx * dx + dz * dz),
      s = v * DT;
    p.v = v;
    if (d <= s) {
      p.x = n[0];
      p.z = n[1];
      p.path.shift();
      return;
    }
    let ux = dx / d,
      uz = dz / d;
    for (const q of this.mates(p)) {
      const a = p.x - q.x,
        b = p.z - q.z,
        r = Math.sqrt(a * a + b * b);
      if (r < 0.85 && r > 0.01 && a * ux + b * uz < 0.1) {
        ux += (a / r) * (0.85 - r) * 1.5;
        uz += (b / r) * (0.85 - r) * 1.5;
      }
    }
    const l = Math.sqrt(ux * ux + uz * uz) || 1,
      x = p.x + (ux / l) * s,
      z = p.z + (uz / l) * s;
    if (!this.block(x, z)) {
      p.x = x;
      p.z = z;
    } else {
      p.x += (dx / d) * s;
      p.z += (dz / d) * s;
    }
    const back = p.act === '물러섬' || p.facing;
    if (!back) p.d += turnTo(p.d, Math.atan2(ux, uz)) * Math.min(1, DT * 8);
    else if (p.look) p.d += turnTo(p.d, Math.atan2(p.look.x - p.x, p.look.z - p.z)) * Math.min(1, DT * 6);
  }
  // ---- 한 걸음
  step() {
    const t = (this.t += DT),
      U = this.duke;
    this.gate += (this.want - this.gate) * DT * (this.want ? 1.6 : 0.9);
    if (Math.abs(this.want - this.gate) < 0.01) this.gate = this.want;
    for (const p of this.p) {
      if (!p.in) {
        if (!p.home && !p.gone && t > p.due && this.gate > 0.8) {
          p.in = true;
          p.x = GATE[0];
          p.z = GATE[1] - 0.1;
          p.d = Math.PI;
          p.fade = 0.9;
          p.born = t;
          this.ev.push({ a: '나옴', x: p.x, z: p.z });
        }
        continue;
      }
      if (p.fade > 0) p.fade = Math.max(0, p.fade - DT * 1.6);
      if (p.borne) {
        const b = this.who(p.borne);
        if (!b || b.gone) {
          p.borne = 0;
          continue;
        }
        p.x = b.x;
        p.z = b.z;
        p.d = b.d;
        this.flow(p, DT);
        continue;
      }
      this.flow(p, DT);
      this.run(p, DT);
      if (p.down || p.dead) continue;
      if (this.over) this.fight(p, t);
      else this.mind(p, t);
      if (p.stun > 0) {
        p.mv = false;
        continue;
      }
      if (!p.in) continue;
      this.walk(p);
      this.brush(p);
      const q = !p.mv && !p.do && ['모음', '숨죽임', '꿇음'].includes(p.act) && (p.act !== '모음' || p.kit.includes('지팡이'));
      p.still = q ? p.still + DT : 0;
    }
    if (this.over) this.war(U, t);
    else this.lord(U, t);
    this.walls = this.walls.filter((w) => w.hp > 0 && this.who(w.by)?.do?.how === '세움');
  }
  // 재 사람은 껍질뿐이라 스치면 무너진다
  crumbs(at, r) {
    KNEEL.forEach(([x, z], i) => {
      if (this.fell[i] || sq(x - at.x) + sq(z - at.z) > r * r) return;
      this.fell[i] = true;
      this.ev.push({ a: '무너짐', x, z });
    });
  }
  brush(p) {
    KNEEL.forEach(([x, z], i) => {
      if (this.fell[i] || sq(x - p.x) + sq(z - p.z) > 0.36) return;
      this.fell[i] = true;
      this.ev.push({ a: '무너짐', x, z });
      for (const q of this.p) if (q.in && D(q, { x, z }) < 5) (q.mem.crumb ??= []).push({ t: this.t, x, z, me: q === p });
    });
  }
  // ---- 들어온 사람의 판단
  mind(p, t) {
    const U = this.duke,
      M = p.mem,
      b = p.t;
    if (t < p.wait) return;
    // 본 것을 적는다
    if (!M.lord && this.sees(p, U, 1)) M.lord = t;
    if (M.lord && U.wake >= 0.6 && !M.woke && (this.sees(p, U, 1) || D(p, U) < 9)) {
      M.woke = t + 0.25 + b.겁 * 0.5;
    }
    if (!M.ash) {
      let n = 0;
      for (const [i, k] of KNEEL.entries()) if (!this.fell[i] && D(p, { x: k[0], z: k[1] }) < 5.5 && this.sees(p, { x: k[0], z: k[1] })) n++;
      if (n > 3) M.ash = t;
    }
    // 1 대공이 깼다: 겁이 많으면 한 발 물러서고, 그다음 저마다 설 자리로 간다. 자리는 지킬 사람과 위협 사이에서 나온다
    if (M.woke && t > M.woke) {
      p.look = U;
      if (!M.back && b.겁 > 0.35) {
        M.back = t;
        const a = Math.atan2(p.x - U.x, p.z - U.z);
        p.act = '물러섬';
        this.go(p, p.x + Math.sin(a) * (0.5 + b.겁), p.z + Math.cos(a) * (0.5 + b.겁), 1.3);
        p.wait = t + 0.5 + b.겁;
        return;
      }
      const heal = this.p.find((q) => q.kind === '사제'),
        c = heal?.in ? heal : p,
        dx = U.x - c.x,
        dz = U.z - c.z,
        l = Math.sqrt(dx * dx + dz * dz) || 1,
        ux = dx / l,
        uz = dz / l;
      let g;
      if (p.kind === '사제') {
        const a = [p.x - U.x, p.z - U.z],
          r = Math.sqrt(sq(a[0]) + sq(a[1])) || 1,
          want = 7.0;
        g = Math.abs(r - want) < 0.8 ? null : [U.x + (a[0] / r) * want, Math.min(GATE[1] - 0.8, U.z + (a[1] / r) * want)];
      } else if (p.kind === '방패') g = [c.x + ux * 2.4, c.z + uz * 2.4];
      else {
        const sd = p.kind === '창' ? 1 : -1,
          f = p.kind === '창' ? 1.5 : 2.1;
        g = [c.x + ux * f - uz * 1.75 * sd, c.z + uz * f + ux * 1.75 * sd];
      }
      if (g && Math.sqrt(sq(g[0] - p.x) + sq(g[1] - p.z)) > 0.4) {
        p.act = M.set ? '맞섬' : '';
        this.go(p, g[0], g[1], 2.6);
      } else {
        this.halt(p);
        p.act = '맞섬';
        if (!M.set) M.set = t;
      }
      if (!M.told) {
        M.told = 1;
        const near = this.mates(p).sort((a, q) => D(p, a) - D(p, q))[0];
        if (near) {
          if (p.kind === '방패' && heal) this.tell(p, heal.id, bid(p.id, { a: '이동', w: heal.id, to: 'p' + p.id }));
          else if (!this.p.some((q) => q !== p && q.mem.cry)) {
            M.cry = 1;
            this.tell(p, near.id, { s: '깼어' });
          }
        }
      }
      return;
    }
    // 2 재 사람이 무너지는 것을 봤다: 멈추어 굽어본다. 남을 위하는 사람일수록 오래
    const cr = M.crumb?.find((c) => !c.done);
    if (cr) {
      cr.done = 1;
      if (!(M.sorry && t - M.sorry < 6)) {
        M.sorry = t;
        M.near = 1;
        this.halt(p);
        p.act = '굽어봄';
        p.look = cr;
        p.wait = t + 1.2 + b.인정 * 1.8;
        if (cr.me && b.인정 > 0.4) {
          const n = this.mates(p)[0];
          if (n) this.tell(p, n.id, { s: '재사람' });
        }
        return;
      }
    }
    // 3 대공을 봤다: 아직 움직이지 않으니 알리고, 천천히 다가가 살핀다
    // 사제는 뒤의 제단과 재 사람부터 돌아본다
    const tend = p.kind === '사제' && !M.near;
    if (tend && M.out && !p.path?.length && !M.ash) {
      p.look = { x: ALTAR[0] + 0.8, z: ALTAR[1] };
      p.act = '살핌';
      if (!M.turn) M.turn = t;
      if (t - M.turn > 2.5) M.near = 1;
      return;
    }
    if (M.lord && !tend) {
      p.look = U;
      if (!M.point) {
        M.point = 1;
        const n = this.mates(p).find((q) => !q.mem.lord);
        if (n) {
          this.tell(p, n.id, { s: '누구' });
          n.look = U;
          n.wait = Math.min(n.wait, t + 0.3);
          this.halt(p);
          p.act = '살핌';
          p.wait = t + 1.3;
          return;
        }
      }
      const i = this.p.indexOf(p),
        lead = p.kind === '방패' ? 0 : p.kind === '사제' ? 2.2 : 0.9 + b.겁,
        z = -11.8 + lead + Math.max(0, 7 - (t - M.lord)) * 0.22,
        x = [0, -1.7, 1.7, 0.3][i] ?? 0;
      if (Math.abs(p.z - z) + Math.abs(p.x - x) > 0.6) {
        p.act = '';
        this.go(p, x, z, 0.85);
      } else {
        this.halt(p);
        p.act = '살핌';
      }
      if (p.kind === '사제' && !M.same && U.wake < 0 && t > M.lord + 1.5) {
        M.same = 1;
        const n = this.mates(p)[0];
        if (n) this.tell(p, n.id, { s: '같은제단' });
      }
      return;
    }
    // 4 막 들어섰다: 비켜서서 둘러본다. 호기심이 있으면 재 사람 가까이로 간다
    if (!M.out) {
      M.out = 1;
      const i = this.p.indexOf(p),
        a = [
          [0, -9.4],
          [-2.2, -8.3],
          [2.3, -8.4],
          [0.9, -8.2],
        ][i];
      this.go(p, a[0], a[1], 1.25);
      return;
    }
    if (p.path?.length) return;
    if (M.ash && !M.near && p.kind === '사제') {
      M.near = 1;
      const k = KNEEL.map((q, i) => ({ q, i }))
        .filter((o) => !this.fell[o.i])
        .sort((a, c) => D(p, { x: a.q[0], z: a.q[1] }) - D(p, { x: c.q[0], z: c.q[1] }))[0];
      if (k) {
        const o = { x: k.q[0], z: k.q[1] },
          l = D(p, o) || 1;
        p.look = o;
        this.go(p, o.x + ((p.x - o.x) / l) * 0.45, o.z + ((p.z - o.z) / l) * 0.45, 1.0);
        p.wait = t + l / 1.0 + 0.4;
        p.act = '';
        return;
      }
    }
    p.act = '살핌';
    if (!p.turnAt || t > p.turnAt) {
      p.turnAt = t + 1.1 + this.rnd(p.id) * 1.2;
      const a = Math.PI + (this.rnd(p.id + 40) - 0.5) * 3.6;
      p.look = { x: p.x + Math.sin(a) * 4, z: p.z + Math.cos(a) * 4 };
    }
  }
  // ---- 싸움 속에서 보이는 것. 상대의 속은 넘기지 않는다: 몸짓, 금, 빛의 세기만 보인다
  view(p) {
    const U = this.duke,
      t = this.t,
      A = U.do && !U.do.on ? U.do : null,
      ok = this.sees(p, U, 1) || (D(p, U) < 6 && this.clear(p, U, 1)),
      front = this.p
        .filter((q) => q.in && !q.down && Math.abs(turnTo(U.d, Math.atan2(q.x - U.x, q.z - U.z))) < 0.35)
        .sort((a, b) => D(U, a) - D(U, b))[0];
    return {
      t,
      dt: 0.2,
      lent: this.lent,
      gate: { x: GATE[0], z: GATE[1], open: this.gate > 0.6 },
      walls: this.walls,
      embers: this.embers,
      rnd: (k) => mix(this.seed, Math.round(t * 20), p.id * 977 + k),
      duke: ok
        ? {
            x: U.x,
            z: U.z,
            d: U.d,
            n: U.n,
            shape: A?.how ?? null,
            left: A ? A.wind - A.t : 0,
            firing: U.do?.on && U.do.how === '뿜음',
            open: this.bare(),
            glow: Math.round(U.heat * 10) / 10,
            crack: Math.min(1, cracks(U) / 1.9),
            still: U.dead || U.stiff,
            sip: t - U.sip < 0.3,
            sipN: U.sipN,
            moved: U.mv,
            face: Math.abs(turnTo(U.d, Math.atan2(p.x - U.x, p.z - U.z))),
            aim: front ? { x: front.x, z: front.z } : { x: U.x + Math.sin(U.d) * 4.4, z: U.z + Math.cos(U.d) * 4.4 },
          }
        : null,
      mates: this.p
        .filter((q) => q !== p && q.in && !q.gone && (this.sees(p, q) || D(p, q) < 7))
        .map((q) => ({
          id: q.id,
          x: q.x,
          z: q.z,
          d: D(p, q),
          down: q.down,
          w: q.w,
          blood: q.down ? 0.4 : q.blood,
          guard: q.guard,
          arm: q.arm,
          heals: q.kit.includes('지팡이'),
          borne: q.borne,
          leaving: q.leaving,
          shaken: q.dread > 52,
        })),
    };
  }
  fight(p, t) {
    if (p.act === '덮음' && !p.mv) {
      const e = this.embers.find((e) => D(e, p) < 1.2);
      if (e) e.q = Math.max(0, e.q - 0.16 * DT);
    }
    const U = this.duke;
    if (D(p, U) < 6 && !U.dead && !U.stiff) p.dread = Math.min(100, p.dread + DT * (1.5 + 7 * p.t.겁));
    if (p.leaving && D(p, this.door) < 0.42 && this.gate > 0.6) return this.exit(p);
    if (p.stun > 0) {
      p.guard = false;
      return;
    }
    if (t < p.next) return;
    p.next = t + 0.16 + 0.08 * this.rnd(p.id);
    const c = this.view(p),
      { L, say } = brave(p, c);
    for (const s of say) this.shout(p, s);
    const k = L[0];
    if (!k) return;
    if (
      p.do &&
      !(k.dodge && !p.do.on && p.do.how !== '세움') &&
      !(p.do.how === '세움' && k.why !== '빛의 벽' && (p.do.keep = c.duke && (c.duke.shape === '뿜음' || c.duke.firing) ? 1 : 0) === 0)
    )
      return;
    if (p.do) {
      p.do = null;
      p.rest = 0.1;
    }
    p.last = L.slice(0, 5).map((q) => ({ why: q.why, v: +q.v.toFixed(1), whom: q.whom }));
    if (p.mem.why !== k.why) p.since = t;
    p.mem.why = p.why = k.why;
    p.guard = false;
    p.leaving = !!k.leave;
    p.facing = !!(k.dodge || (k.go && !k.leave && !k.run));
    if (c.duke) p.look = { x: U.x, z: U.z };
    const spd = (run) => (run ? 4.7 * (p.breath > 0.12 ? 1 : 0.62) : 2.0) * legs(p) * (p.bear ? 0.42 : 1);
    if (k.go) {
      p.act = k.run ? '' : '맞섬';
      p.leaving = !!k.leave;
      const [x, z] = this.land(k.go);
      this.go(p, x, z, spd(k.run));
      return;
    }
    if (k.low) {
      this.halt(p);
      p.low = k.low;
      p.act = '숙임';
      return;
    }
    if (k.guard) {
      this.halt(p);
      p.guard = true;
      p.act = '막음';
      return;
    }
    if (k.cast) {
      this.halt(p);
      p.act = '침';
      this.begin(p, { ...k.cast, to: 'U', keep: k.cast.how === '세움' ? 1 : 0 });
      return;
    }
    if (k.mend) {
      const q = this.who(k.mend);
      if (q !== p && D(p, q) > 1.05) {
        p.act = '';
        const l = D(p, q),
          z = [q.x + ((p.x - q.x) / l) * 0.8, q.z + ((p.z - q.z) / l) * 0.8];
        this.go(p, ...this.land(z), spd(1));
      } else {
        this.halt(p);
        p.act = '댐';
        p.look = { x: q.x, z: q.z };
        this.begin(p, { hold: '손', how: '댐', to: q.id });
      }
      return;
    }
    if (k.lift) {
      const q = this.who(k.lift);
      if (D(p, q) > 0.9) {
        p.act = '';
        this.go(p, ...this.land([q.x, q.z]), spd(1));
      } else if (!q.borne) {
        this.halt(p);
        p.bear = q.id;
        q.borne = p.id;
        this.ev.push({ a: '업음', w: p.id, to: q.id });
      }
      return;
    }
    if (k.set) {
      const q = this.who(p.bear);
      p.bear = 0;
      if (q) q.borne = 0;
      return;
    }
    if (k.pray) {
      const x = GATE[0] + (p.id % 2 ? 1 : -1) * (0.9 + (p.id % 4) * 0.3),
        z = GATE[1] - 0.7;
      if (Math.abs(p.x - x) + Math.abs(p.z - z) > 0.7) {
        p.act = '';
        this.go(p, x, z, spd(1));
      } else {
        this.halt(p);
        p.act = '꿇음';
        p.look = { x: ALTAR[0], z: ALTAR[1] };
      }
      return;
    }
    this.halt(p);
    p.act = k.act ?? '맞섬';
  }
  // 설 수 없는 자리면 가까운 설 자리로
  land([x, z]) {
    for (let k = 0; k < 40; k++) {
      const r = 0.32 * Math.sqrt(k),
        a = k * 2.4,
        X = x + Math.cos(a) * r,
        Z = z + Math.sin(a) * r;
      if (!this.block(X, Z)) return [X, Z];
    }
    const l = Math.sqrt(sq(x - ALTAR[0]) + sq(z + 11)) || 1;
    return [ALTAR[0] + ((x - ALTAR[0]) / l) * 8, -11 + ((z + 11) / l) * 8];
  }
  exit(p) {
    for (const q of [p, this.who(p.bear)])
      if (q) {
        q.in = false;
        q.gone = q.home = true;
        q.out = this.t;
        this.ev.push({ a: '들어감', w: q.id, x: GATE[0], z: GATE[1] });
      }
  }
  shout(p, s) {
    const near = this.mates(p)
        .filter((q) => !q.down && D(p, q) < 15)
        .sort((a, b) => D(p, a) - D(p, b))[0],
      to = s.to ?? near?.id;
    if (!to || (p.mouth ?? -9) > this.t + 0.7) return;
    const { to: _, c: k, ...f } = s,
      c = k ?? f;
    this.tell(p, to, c);
    this.tale.push({ t: this.t, w: p.id, a: '말', s: core(c).s ?? core(c).a, how: core(c).how });
  }
  // 겪거나 본 일이 기억이 된다
  note(p, e) {
    mark(p, e, this.t);
    if (['맞음', '쓰러짐', '숨짐', '나음', '낫게함', '때림'].includes(e.a)) (p.mem.log ??= []).push({ ...e, t: this.t });
    if (p.mem.log?.length > 14) p.mem.log.shift();
  }
  // ---- 대공. 움직이는 것, 선 것, 빛나는 것을 산 사람으로 여긴다. 무릎 꿇고 가만있는 것은 재 사람으로 여긴다
  folk(U) {
    const L = [],
      M = (U.mem.f ??= {});
    for (const p of this.p) {
      if (!p.in || p.borne) continue;
      const d = D(U, p),
        a = Math.abs(turnTo(U.d + U.hy, Math.atan2(p.x - U.x, p.z - U.z))),
        f = (M[p.id] ??= { hurt: 0, heal: 0, miss: {}, hit: {} }),
        glow = this.glow?.w === p.id && this.t - this.glow.t < 2;
      if (!this.clear(U, p, 1) || (a > 2.1 && d > 4)) continue;
      if (p.down) continue;
      if (p.still < 0.05 || glow) {
        f.t = this.t;
      }
      if (this.t - (f.t ?? -9) > 1.3) {
        p.passed = (p.passed ?? 0) + DT;
        continue;
      }
      L.push({ id: p.id, x: p.x, z: p.z, d, guard: p.guard, glow });
    }
    return L;
  }
  war(U, t) {
    this.smoulder(U, DT);
    if (U.dead || U.stiff) return;
    U.wake += DT;
    const was = U.do;
    this.run(U, DT);
    if (U.stun > 0) return;
    const F = this.folk(U),
      sip = t - U.sip < DT * 1.5;
    if (sip && !U.sipping) U.sipN++;
    U.sipping = sip;
    for (const e of this.ev) {
      if (e.seen) continue;
      e.seen = 1;
      if (e.a === '금감') saw(U, { a: '아픔', id: e.w, n: e.n }, t);
      if (e.a === '나음' && this.clear(U, e, 1) && Math.abs(turnTo(U.d + U.hy, Math.atan2(e.x - U.x, e.z - U.z))) < 2.1) {
        saw(U, { a: '낫게함', id: e.w }, t);
        U.mem.knows ??= t;
      }
    }
    void was;
    if (U.do) {
      U.mv = false;
      return;
    }
    if (U.rest > 0) {
      U.mv = false;
      return;
    }
    if (t >= U.next || U.aimId === undefined) {
      U.next = t + 0.3;
      const c = {
          t,
          folk: F,
          embers: this.embers.filter((e) => e.q > 0.03 || !(U.mem.cold ?? {})[e.i]),
          gate: { x: GATE[0], z: GATE[1], open: this.gate > 0.4 },
          warm: !!this.warm(U),
          rnd: (k) => mix(this.seed + 5, Math.round(t * 20), 5077 + k),
        },
        L = lordly(U, c),
        k = L[0];
      U.last = L.slice(0, 5).map((q) => ({ why: q.why, v: +q.v.toFixed(1), whom: q.whom, how: q.cast?.how }));
      if (U.mem.why !== k.why) U.since = t;
      U.mem.why = U.why = k.why;
      U.whom = k.whom;
      U.way = k.go ? [...k.go, k.near ?? 0.5] : null;
      for (const e of this.embers) if (e.q <= 0.03 && D(e, U) < 1.6) (U.mem.cold ??= {})[e.i] = 1;
      if (k.cast) {
        U.n++;
        const q = this.who(k.cast.to);
        U.mem.last = k.cast.how;
        U.way = null;
        this.begin(U, { ...k.cast, at: { x: q.x, z: q.z } });
        return;
      }
    }
    const near = F.slice().sort((a, b) => a.d - b.d)[0];
    if (near) U.hy += (Math.max(-0.7, Math.min(0.7, turnTo(U.d, Math.atan2(near.x - U.x, near.z - U.z)))) - U.hy) * DT * 3;
    U.mv = false;
    if (U.way) {
      const [x, z, stop] = U.way,
        d = Math.sqrt(sq(x - U.x) + sq(z - U.z));
      if (d > stop) {
        const v = 1.75 * (0.5 + 0.5 * U.heat) * (1 - 0.35 * U.w.치마) * DT,
          a = Math.atan2(x - U.x, z - U.z);
        U.d += turnTo(U.d, a) * DT * 2.6;
        const X = U.x + Math.sin(a) * v,
          Z = U.z + Math.cos(a) * v,
          wall = SOLID.some((o, i) => !this.gone[i] && o.made.high > 1.2 && hit(o, X, Z, 0.7));
        U.x = X + (wall ? Math.cos(a) * v : 0);
        U.z = Z - (wall ? Math.sin(a) * v : 0);
        U.mv = true;
        this.crumbs(U, 1.25);
      }
    }
  }
  // ---- 대공: 문의 빛과 발소리와 무너지는 소리로 알아차린다. 본 다음에야 몸을 든다
  lord(U, t) {
    const M = U.mem;
    if (U.wake < 0) {
      let h = 0;
      if (this.gate > 0.5) h += DT * 0.016;
      for (const p of this.p)
        if (p.in) {
          const d = D(p, U);
          if (p.mv) h += (DT * 0.085 * p.v) / Math.max(1, d - 3);
          if (d < 5) h += DT * 0.1;
        }
      for (const e of this.ev)
        if (e.a === '무너짐' && !e.heard) {
          e.heard = 1;
          h += 0.4;
        }
      M.stir = (M.stir ?? 0) + h;
      if (M.stir > 1) {
        U.wake = 0;
        this.ev.push({ a: '눈뜸', x: U.x, z: U.z });
      }
      return;
    }
    const w0 = U.wake;
    U.wake += DT;
    if (w0 < 2.3 && U.wake >= 2.3) this.ev.push({ a: '칼뽑음', x: U.x, z: U.z });
    if (U.wake >= 3.0) this.over ||= t;
    // 본 사람 가운데 가장 가까운 이를 본다
    const L = this.p.filter((p) => p.in && this.clear(U, p, 1)).sort((a, b) => D(U, a) - D(U, b));
    if (L[0]) {
      U.foe = L[0].id;
      const a = turnTo(U.d, Math.atan2(L[0].x - U.x, L[0].z - U.z));
      U.hy = Math.max(-0.7, Math.min(0.7, a));
      if (U.wake > 3) U.d += a * DT * 0.8;
    } else U.hy *= 0.95;
  }
}
Object.assign(Field.prototype, LAW);
