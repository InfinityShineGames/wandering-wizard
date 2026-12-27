// 싸움의 법칙. 사람과 대공이 같은 법칙을 쓴다. 다른 것은 몸과 쥔 것과 모으는 힘뿐이다
// 마법은 목록이 아니라 조합이다: 힘을 모아(빛 · 열) → 어딘가에 싣고(HOLD) → 보낸다(SEND)
import { SOLID } from './ash.js';
import { bearJ, dent, pile, vital, illOf, FATAL, DOWN } from './harm.js';
const sq = (v) => v * v,
  cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  D = (a, b) => Math.sqrt(sq(a.x - b.x) + sq(a.z - b.z)),
  turn = (a, b) => {
    let d = (b - a) % 6.283185307;
    if (d > 3.141592654) d -= 6.283185307;
    if (d < -3.141592654) d += 6.283185307;
    return d;
  };
// 싣는 곳: len 닿는 거리 m, bite 상하게 하는 정도, far 힘을 실으면 더 닿는 거리, slow 다루는 무게
// J 닿을 때 옮기는 세기(잠정). 큰 것에 맞은 사람은 밀려나서 그 가운데 얼마만 받는다(SHARE)
export const HOLD = {
  칼: { len: 1.5, bite: 0.011, far: 2.6, slow: 1 },
  창: { len: 2.5, bite: 0.012, far: 7.5, slow: 1.1 },
  방패: { len: 0.9, bite: 0.004, far: 0, slow: 1 },
  지팡이: { len: 1.2, bite: 0.006, far: 0, slow: 1 },
  손: { len: 0.95, bite: 0, far: 0, slow: 1 },
  큰칼: { len: 5.0, J: 2400, far: 0, slow: 2.1 },
  가슴: { len: 17, J: 480, hot: 1, far: 0, slow: 2.2 },
};
// 보내는 법: wind 채비 초, half 너비(라디안의 절반), back 거두는 초, need 드는 힘(빛 또는 열), part 어디를 맞나(높이에서 나온다)
export const SEND = {
  휘두름: { wind: 0.55, half: 1.45, back: 0.55, need: 0.026, part: ['몸', '몸', '왼팔', '오른팔', '왼팔', '오른팔', '머리'] },
  내리침: { wind: 0.68, ring: 2.1, back: 0.85, need: 0.038, part: ['왼다리', '오른다리', '몸', '왼팔', '오른팔'] },
  찌름: { wind: 0.5, half: 0.2, back: 0.5, need: 0.05 },
  뿜음: { wind: 0.85, wide: 0.75, last: 1.3, back: 0.7, need: 0.066, part: ['몸', '몸', '왼팔', '오른팔', '왼다리', '오른다리'] },
  댐: { wind: 1.1, back: 0.2, need: 0.28 },
  세움: { wind: 0.35, back: 0.2, need: 0.1 },
};
const SHARE = 0.08,
  bearing = new Map(); // 몸은 가벼워 밀려난다. 잠정
export const LIT = 0.34; // 무기에 실으려면 모아야 하는 빛
export const EMBERS = [
  [0.2, -19.0],
  [2.3, -14.2],
  [-1.5, -11.9],
  [-2.6, -16.6],
]; // 바닥에서 아직 뜨거운 자리
// 입은 것이 삼키고 남는 몫. 잠정
const ARMOUR = {
  갑옷: { 머리: 0.3, 몸: 0.25, 왼팔: 0.36, 오른팔: 0.36, 왼다리: 0.42, 오른다리: 0.42 },
  제의: { 머리: 1, 몸: 0.9, 왼팔: 0.92, 오른팔: 0.92, 왼다리: 0.92, 오른다리: 0.92 },
};
export const PARTS = ['머리', '몸', '왼팔', '오른팔', '왼다리', '오른다리'],
  SHELL = ['심장', '가슴판', '투구', '왼팔', '오른팔', '치마'];
export const body = (kit) => ({
  w: Object.fromEntries(PARTS.map((k) => [k, 0])),
  blood: 1,
  breath: 1,
  light: 0,
  clad: kit.includes('갑옷') ? '갑옷' : '제의',
  arm: kit.find((k) => HOLD[k]) ?? '손',
  stun: 0,
  dread: 0,
  down: false,
  dead: false,
  low: 0,
  do: null,
  rest: 0,
  face: 0,
});
export const shell = () => ({
  w: Object.fromEntries(SHELL.map((k) => [k, 0])),
  heat: 0.86,
  stun: 0,
  do: null,
  rest: 0,
  arm: '큰칼',
  stiff: false,
  dead: false,
});
export const hurtOf = (w) => PARTS.reduce((v, k) => v + w[k], 0),
  legs = (p) => cl(1 - 0.55 * p.w.왼다리 - 0.55 * p.w.오른다리, 0.25, 1),
  grip = (p) => cl(1 - 0.8 * p.w.오른팔, 0.2, 1);
export const cracks = (U) => SHELL.reduce((v, k) => v + U.w[k], 0);
// 채비가 걸리는 시간: 무게, 식은 정도나 숨찬 정도, 다친 팔
export const windOf = (o, hold, how) =>
  SEND[how].wind * HOLD[hold].slow * (o.heat !== undefined ? 1 + 0.55 * (1 - o.heat) : 1 + 0.4 * (1 - o.breath) + 0.4 * (1 - grip(o)));
// 이 보냄이 저 자리에 닿는가. 모양은 보내는 법에서, 크기는 싣는 곳에서 나온다
export function covers(o, act, q, more = 0) {
  const H = HOLD[act.hold],
    S = SEND[act.how],
    reach = H.len + (act.lit ? H.far : 0) + more,
    d = D(o, q);
  if (S.ring) return D(act.at, q) < S.ring + more;
  const a = turn(act.d ?? o.d, Math.atan2(q.x - o.x, q.z - o.z));
  if (S.wide) {
    const f = Math.cos(a) * d;
    return f > 0.4 && f < reach && Math.abs(Math.sin(a) * d) < S.wide + more;
  }
  return d < reach && (d < 0.9 || Math.abs(a) < S.half + more * 0.12);
}
// ---- 싸움터(Field)에 붙는 법칙
export const LAW = {
  // 채비를 시작한다. 힘이 모자라면 못 한다
  begin(o, act) {
    const S = SEND[act.how];
    if (o.stun > 0 || o.do || o.rest > 0) return false;
    const w = windOf(o, act.hold, act.how);
    o.do = { ...act, t: 0, wind: w, on: 0 };
    if (act.to !== undefined && !act.at) {
      const q = this.who(act.to);
      if (q) o.do.at = { x: q.x, z: q.z };
    }
    void S;
    return true;
  },
  who(id) {
    return id === 'U' ? this.duke : this.p.find((p) => p.id === id);
  },
  break_(o) {
    if (!o.do) return;
    this.ev.push({ a: '끊김', w: o.id ?? 'U', how: o.do.how });
    o.do = null;
    o.rest = 0.25;
  },
  // 채비 → 보냄 → 거둠
  run(o, dt) {
    o.stun = Math.max(0, o.stun - dt);
    if (!o.do) {
      o.rest = Math.max(0, o.rest - dt);
      return;
    }
    const A = o.do,
      S = SEND[A.how],
      big = o === this.duke;
    A.t += dt;
    if (!A.on) {
      const q = A.to !== undefined ? this.who(A.to) : null;
      if (q && A.t < A.wind * (S.ring ? 0.62 : 0.8)) {
        A.at = { x: q.x, z: q.z };
      }
      if (A.at && (!S.wide || A.t < A.wind * 0.8)) {
        const g = Math.atan2(A.at.x - o.x, A.at.z - o.z);
        o.d += turn(o.d, g) * Math.min(1, dt * (big ? 3.4 : 9));
        A.d = o.d;
      }
      if (A.t < A.wind) return;
      this.send(o, A);
      if (!o.do) return;
      A.on = 1;
      A.t = 0;
      return;
    }
    if (S.last) {
      if (A.t < S.last) {
        const q = this.who(A.to);
        if (q) A.d += cl(turn(A.d, Math.atan2(q.x - o.x, q.z - o.z)), -1, 1) * dt * 0.42;
        o.d = A.d;
        this.scorch(o, A, dt);
        return;
      }
    }
    if (A.how === '세움' && A.keep) return;
    o.do = null;
    o.rest = S.back * (big ? 1.5 + 0.5 * (1 - o.heat) : 1);
  },
  spend(o, n) {
    if (o.heat !== undefined) o.heat = Math.max(0, o.heat - n);
    else o.light = Math.max(0, o.light - n);
  },
  send(o, A) {
    const S = SEND[A.how],
      big = o === this.duke,
      id = o.id ?? 'U';
    if (big) this.spend(o, S.need);
    else {
      o.breath = Math.max(0, o.breath - 0.09);
      if (A.lit) this.spend(o, LIT);
    }
    if (A.how === '댐') return this.mend(o, A);
    if (A.how === '세움') {
      this.spend(o, S.need);
      this.walls.push({ by: o.id, x: o.x + Math.sin(o.d) * 0.9, z: o.z + Math.cos(o.d) * 0.9, d: o.d, hp: 0.55 + 0.6 * this.lent });
      this.ev.push({ a: '벽', w: id, x: o.x, z: o.z, d: o.d });
      return;
    }
    this.ev.push({ a: '보냄', w: id, hold: A.hold, how: A.how, lit: !!A.lit, x: o.x, z: o.z, d: o.d, at: A.at });
    if (S.last) return;
    if (big) {
      if (S.ring) o.bent = 1.9;
      this.tremble(A.how === '내리침' ? A.at : o, A.how === '내리침' ? 3.2 : 0);
      for (const q of this.p) if (q.in && !q.dead && covers(o, A, q)) this.strike(o, A, q, HOLD[A.hold].J * SHARE * (A.how === '내리침' ? 1.25 : 1));
      this.smash(o, A, HOLD[A.hold].J);
    } else if (covers(o, A, this.duke, 1.05)) this.chip(o, A);
  },
  scorch(o, A, dt) {
    A.hit ??= 0;
    for (const w of this.walls)
      if (covers(o, A, w, 0.9)) {
        w.hp -= dt * 0.5;
        w.lit = this.t;
      }
    for (const q of this.p)
      if (q.in && !q.dead && covers(o, A, q) && !this.shaded(o, q)) {
        if ((q.sear ?? -9) > this.t - 0.4) continue;
        q.sear = this.t;
        this.strike(o, A, q, HOLD[A.hold].J * SHARE);
      }
  },
  // 서 있는 것도 맞는다. 재료와 무게만큼 버티다가 부서지고, 키가 있으면 맞은 쪽으로 넘어간다. 그 밑에 있으면 같은 법칙으로 다친다
  smash(o, A, J) {
    SOLID.forEach((s, i) => {
      if (this.gone[i] || !covers(o, A, s, s.r ?? Math.max(s.w, s.d))) return;
      const need = bearing.get(s) ?? bearing.set(s, bearJ(s.made)).get(s),
        was = this.worn[i] ?? 0;
      this.worn[i] = was + J / need;
      this.ev.push({ a: '부딪힘', x: s.x, z: s.z, name: s.name });
      if (this.worn[i] < 1) return;
      const d = D(o, s) || 1,
        ux = (s.x - o.x) / d,
        uz = (s.z - o.z) / d,
        h = s.made.high;
      this.gone[i] = [Math.atan2(ux, uz), this.t];
      this.ev.push({ a: '부서짐', i, x: s.x, z: s.z, d: Math.atan2(ux, uz), h, name: s.name });
      if (h > 1.2)
        for (const q of this.p) {
          if (!q.in || q.dead) continue;
          const a = (q.x - s.x) * ux + (q.z - s.z) * uz,
            b = Math.abs((q.x - s.x) * uz - (q.z - s.z) * ux);
          if (a < 0 || a > h || b > 0.5) continue;
          this.wound(q, '몸', ((s.made.kg * 9.8 * h * 0.5 * 0.42) / h) * SHARE, '무너짐');
        }
    });
  },
  // 벽 뒤에 있나
  shaded(o, q) {
    return this.walls.find((w) => {
      const dx = q.x - o.x,
        dz = q.z - o.z,
        L = Math.sqrt(dx * dx + dz * dz) || 1,
        f = ((w.x - o.x) * dx + (w.z - o.z) * dz) / L;
      return f > 0 && f < L && Math.abs(((w.x - o.x) * dz - (w.z - o.z) * dx) / L) < 1.55;
    });
  },
  // 사람이 맞는다
  strike(o, A, q, J) {
    let n = dent('몸', J);
    const S = SEND[A.how],
      wall = this.shaded(o, q);
    if (wall && A.how !== '내리침') {
      wall.hp -= n * 0.8;
      wall.lit = this.t;
      this.ev.push({ a: '막음', w: wall.by, x: wall.x, z: wall.z, wall: 1 });
      if (wall.hp > 0) return;
      J *= 0.3;
    }
    if (q.low > 0 && A.how === '휘두름' && D(o, q) > 1.6) {
      this.note(q, { a: '피함', how: A.how });
      return;
    }
    const front = Math.abs(turn(q.d, Math.atan2(o.x - q.x, o.z - q.z))) < 1.1;
    let part = S.part[Math.floor(this.rnd(q.id + 7) * S.part.length)];
    J *= 0.7 + 0.6 * this.rnd(q.id + 9);
    n = dent('몸', J);
    if (q.guard && front && q.breath > 0.12) {
      q.breath = Math.max(0, q.breath - 0.3);
      this.push(q, o, 0.9);
      this.ev.push({ a: '막음', w: q.id, x: q.x, z: q.z });
      this.note(q, { a: '버팀', how: A.how });
      J *= 0.08;
      part = '왼팔';
      q.stun = Math.max(q.stun, 0.25);
    } else {
      this.push(q, o, 1.5 + n * 2);
      q.stun = Math.max(q.stun, 0.45 + n);
      this.break_(q);
    }
    this.wound(q, part, J * ARMOUR[q.clad][part], A.how);
  },
  // 무엇에 맞았든 같다: 부위가 버티는 만큼 빼고 상처가 겹친다
  wound(q, part, J, how) {
    const n = dent(part, J);
    q.w[part] = pile(q.w[part], n);
    if (n > 0.05) this.ev.push({ a: '맞음', w: q.id, part, n, x: q.x, z: q.z });
    this.note(q, { a: '맞음', how, n, part });
    this.fallen(q);
  },
  push(q, o, m) {
    const d = D(q, o) || 1;
    for (let i = 0; i < 6; i++) {
      const x = q.x + ((q.x - o.x) / d) * (m / 6),
        z = q.z + ((q.z - o.z) / d) * (m / 6);
      if (this.block(x, z)) break;
      q.x = x;
      q.z = z;
    }
    q.to = q.path = null;
  },
  fallen(q) {
    if (q.dead) return;
    if (q.blood < 0.16 || vital(q.w) > FATAL) {
      q.dead = true;
      q.down = true;
      this.drop(q);
      this.ev.push({ a: '숨짐', w: q.id, x: q.x, z: q.z });
      for (const m of this.p) if (m !== q && m.in && !m.dead && this.sees(m, q)) this.note(m, { a: '숨짐', who: q.id });
      return;
    }
    const over = q.blood < 0.45 || illOf(q.w) > DOWN || (q.w.왼다리 > 0.7 && q.w.오른다리 > 0.7);
    if (over && !q.down) {
      q.down = true;
      this.drop(q);
      this.ev.push({ a: '쓰러짐', w: q.id, x: q.x, z: q.z });
      for (const m of this.p) if (m !== q && m.in && !m.dead && this.sees(m, q)) this.note(m, { a: '쓰러짐', who: q.id });
    } else if (!over && q.down) {
      q.down = false;
      q.stun = 0.9;
      this.ev.push({ a: '일어남', w: q.id, x: q.x, z: q.z });
      this.stood = { w: q.id, t: this.t, x: q.x, z: q.z };
    }
  },
  drop(q) {
    q.do = null;
    q.guard = false;
    q.mv = false;
    q.v = 0;
    q.low = 0;
    q.to = q.path = null;
    if (q.bear) {
      const b = this.who(q.bear);
      if (b) b.borne = 0;
      q.bear = 0;
    }
    this.walls = this.walls.filter((w) => w.by !== q.id);
  },
  // 대공이 맞는다. 사람 손은 낮은 데만 닿는다. 숙였거나 가슴을 열었을 때만 심장이 드러난다
  chip(o, A) {
    const U = this.duke,
      H = HOLD[A.hold],
      open = this.bare(),
      high = A.lit && H.far > 5,
      a = turn(U.d, Math.atan2(o.x - U.x, o.z - U.z)),
      front = Math.abs(a) < 1.2;
    let part =
      open && front
        ? U.w.가슴판 > 0.5 || open === 2
          ? '심장'
          : '가슴판'
        : high && front
          ? '가슴판'
          : Math.abs(a) > 2
            ? '치마'
            : a > 0
              ? high
                ? '왼팔'
                : '치마'
              : high
                ? '오른팔'
                : '치마';
    const n = H.bite * (A.lit ? 7.5 : 1) * grip(o) * (0.75 + 0.5 * this.rnd(o.id + 21)) * (part === '심장' ? 3.2 : 1);
    U.w[part] = Math.min(1, U.w[part] + n);
    this.ev.push({
      a: '금감',
      w: o.id,
      part,
      n,
      lit: !!A.lit,
      x: U.x,
      z: U.z,
      y: part === '심장' || part === '가슴판' ? 3.7 : part === '투구' ? 5 : part === '치마' ? 1.5 : 3.6,
    });
    this.note(o, { a: '때림', part, n, lit: A.lit });
    (U.mem.felt ??= []).push({ id: o.id, n, t: this.t, lit: !!A.lit });
    if (U.do && !U.do.on && n > 0.1 && (part === '심장' || part === '가슴판')) {
      this.break_(U);
      U.stun = 0.7;
    }
    if (U.w.심장 >= 1 && !U.dead) {
      U.dead = true;
      U.do = null;
      this.ev.push({ a: '무너짐대공', x: U.x, z: U.z });
      this.done = this.t;
    }
  },
  // 2 가슴을 열고 모으거나 뿜는 중, 1 내리친 뒤 숙인 채 거두는 중
  bare() {
    const U = this.duke;
    return U.do?.how === '뿜음' ? 2 : U.bent > 0 ? 1 : 0;
  },
  mend(o, A) {
    const q = this.who(A.to);
    if (!q || q.dead || D(o, q) > 1.35 || o.light < 0.12) return;
    const k = PARTS.reduce((a, b) => (q.w[a] >= q.w[b] ? a : b)),
      n = Math.min(q.w[k], 0.34 + 0.14 * o.t.믿음);
    this.spend(o, SEND.댐.need);
    q.w[k] -= n;
    q.blood = Math.min(1, q.blood + 0.1);
    this.ev.push({ a: '나음', w: o.id, to: q.id, part: k, x: q.x, z: q.z });
    this.glow = { w: o.id, t: this.t };
    this.note(q, { a: '나음', by: o.id });
    this.note(o, { a: '낫게함', who: q.id });
    this.fallen(q);
  },
  // 땅을 치면 둘레의 재 사람이 무너진다
  tremble(at, r) {
    if (r) this.crumbs(at, r);
  },
  // ---- 몸의 흐름
  flow(p, dt) {
    if (p.dead) return;
    let leak = 0;
    for (const k of PARTS) leak += Math.max(0, p.w[k] - 0.22);
    p.blood = Math.max(0, p.blood - leak * 0.0062 * dt);
    const run = p.mv && p.v > 2.2;
    p.breath = cl(p.breath + (run ? -0.055 : p.guard ? 0.015 : 0.095) * dt, 0, 1);
    p.dread = Math.max(0, p.dread - (p.dread > 0 ? 3.2 * (1.2 - p.t.겁) : 0) * dt);
    if (p.low > 0) p.low = Math.max(0, p.low - dt);
    if (p.act === '모음' && !p.stun && !p.do) p.light = Math.min(1, p.light + (0.05 + 0.1 * p.t.믿음) * (0.35 + 0.85 * this.lent) * dt);
    this.fallen(p);
  },
  // 대공의 열: 가만있어도 식고, 금이 간 데로 샌다. 잔불과 문에서는 데워진다
  smoulder(U, dt) {
    if (U.dead) return;
    const W = this.warm(U);
    U.heat = cl(U.heat - (0.0019 + cracks(U) * 0.0015) * dt, 0, 1);
    U.bent = Math.max(0, (U.bent ?? 0) - dt);
    if (W && !U.mv && !U.do) {
      const n = Math.min(0.055 * dt, 1 - U.heat, W.q ?? 9);
      U.heat += n;
      if (W.q !== undefined) W.q -= n * 0.55;
      else this.drain = (this.drain ?? 0) + n;
      U.sip = this.t;
    }
    if (U.heat <= 0.004 && !U.stiff) {
      U.stiff = true;
      U.do = null;
      this.ev.push({ a: '굳음', x: U.x, z: U.z });
      this.done = this.t;
    }
  },
  warm(U) {
    const e = this.embers.find((e) => e.q > 0.02 && sq(e.x - U.x) + sq(e.z - U.z) < 1.4);
    if (e) return e;
    return this.gate > 0.3 && D(U, this.door) < 2.3 ? this.door : null;
  },
};
export { D, turn, cl, sq };
