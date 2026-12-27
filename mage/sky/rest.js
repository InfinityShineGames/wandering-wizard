import { feels } from './said.js';
import { isSheet } from './stuff.js'; // 놓인 것이 실제로 받쳐지는가. 물건을 내려놓거나 집거나 바람이 불면, 그 자리의 물리를 가라앉을 때까지 흘려 보고 그 결과를 세계에 적는다
import { STUFF as X, SPOIL, GROUND, BODY, HOMES } from './land.js';
import { Phys, makeBody, makeCloth } from './phys.js';
import { OUTER } from './solid.js';
import { keep } from './keep.js';
import { CLOTH, high, bodyOf, posts } from './tops.js';
import { launch } from './place.js';
export { CLOTH, high, bodyOf, posts };
void GROUND;
void BODY;
const r3 = (v) => Math.round(v * 1000) / 1000,
  sq = (v) => v * v,
  UNIT = 14;
const solids = (C) =>
  OUTER.filter((o) => o.name !== C.name && sq(o.x - C.at[0]) + sq(o.z - C.at[2]) < 20).map((o) => ({
    p: [o.x, 0.4, o.z],
    h: o.r !== undefined ? [o.r * 0.85, 0.4, o.r * 0.85] : [o.w, 0.4, o.d],
    c: o.c ?? 1,
    s: o.s ?? 0,
  }));
// 어떤 물리에서 시작하나. 화면도 이것을 받아 똑같이 흘린다
export function start(m) {
  if (!CLOTH[m.ref]) return launch(m);
  const C = CLOTH[m.ref],
    cloth = C && makeCloth(C);
  if (cloth) {
    if (m.P) cloth.P.set(m.P);
    cloth.ties.forEach((T, i) => {
      T.on = m.on[i];
      T.f = 0;
    });
  }
  const f = new Phys({
    ground: high,
    boxes: C ? [...solids(C), ...posts(C).map(([x, z]) => ({ p: [x, C.at[1] / 2, z], h: [0.035, C.at[1] / 2, 0.035], c: 1, s: 0 }))] : m.boxes,
    cloth,
    wind: m.wind,
  });
  for (const [id, x, p, q, v] of m.B) f.add(makeBody(id, bodyOf(x), p, q, v));
  return f;
}
export const Rest = {
  bedOf(ref) {
    return ((this.linen ??= {})[ref] ??= { on: [1, 1, 1, 1], P: null, b: {} });
  },
  // 이 자리에 손이 갔다. 걸음이 끝날 때 한 번에 셈한다
  stir(ref, how, me) {
    if (me && ref[0] !== 'p') ((this.hands ??= {})[ref] ??= {}).w = me.id;
    if (!CLOTH[ref]) return;
    const S = (this.stirred ??= {}),
      o = S[ref];
    if (!o || o.how === '집음' || o.how === '됨') S[ref] = { how, w: me?.id ?? 0 };
  },
  // 바람은 불다 잦아들다 한다. 천에 가벼운 것이 있으면 센 바람이 올 때마다 다시 따져 본다
  // 덮고 두른 풀은 비와 볕에 삭는다. 다 삭은 장은 떨어져 없어지고 그 자리가 빈다
  moulder(wet) {
    for (const f of this.frames ?? []) {
      let n = 0;
      for (let i = f.parts.length - 1; i >= 0; i--) {
        const q = f.parts[i];
        if (!q.up || !isSheet(q.x)) continue;
        q.old = (q.old ?? 0) + (wet ? 0.045 : 0.011);
        if (q.old < 1 || f.parts.some((o) => o.rests?.includes(i))) continue;
        this.unlink(f.parts, i);
        n++;
      }
      if (n) {
        f.done = 0;
        const e = this.tell({ w: 0, a: '지음', s: '삭음', to: f.ref, k: f.k, way: '위', n }, [f.g?.cx ?? 0, 1.5, f.g?.cz ?? 0]);
        /* 못 본 사람은 와서 보거나 비를 맞아 봐야 안다 */ for (const i of e.seen) if (this.p[i].mem.irk?.[f.k]) this.p[i].mem.irk[f.k].n = Math.max(this.p[i].mem.irk[f.k].n, 1);
      }
    }
  },
  clothes() {
    return CLOTH;
  },
  light(ref) {
    for (const x in this.store[ref]) if (X[x].w < 0.5 && this.store[ref][x].some((l) => this.onCloth(ref, l))) return true;
    return false;
  },
  loadOn(ref) {
    let w = 0;
    for (const x in this.store[ref]) for (const l of this.store[ref][x]) if (this.onCloth(ref, l)) w += l.n * X[x].w;
    return w;
  },
  // 위에서 떨어지는 것이 쳐 둔 천에 걸린다. 매듭 하나가 삼킬 수 있는 세기는 60J 쯤이고(잠정), 넘으면 매듭이 풀리며 뚫고 지나간다
  nets(L) {
    for (const ref in CLOTH) {
      const C = CLOTH[ref],
        B = this.bedOf(ref);
      let e = 0;
      for (const o of L) {
        const dx = o.p[0] - C.at[0],
          dz = o.p[2] - C.at[2],
          a = o.b.form === 'log' ? o.b.size[0] : 0;
        if (o.p[1] > C.at[1] + 0.1 && Math.abs(dx * C.u[0] + dz * C.u[1]) < C.half[0] + a && Math.abs(dx * C.v[0] + dz * C.v[1]) < C.half[1])
          e += o.b.w * 9.8 * (o.p[1] - C.at[1]);
      }
      if (e < 5) continue;
      let k = Math.floor(e / 60);
      for (let i = 0; i < 4 && k > 0; i++)
        if (B.on[i]) {
          B.on[i] = 0;
          k--;
        }
      if (B.on.some((v) => !v)) {
        (this.st[ref] ??= {}).slack = 1;
        B.P = null;
      }
      this.stir(ref, '맞음');
    }
  },
  onCloth(ref, l) {
    return !!l.at && keep(ref, '').pts.some((p) => sq(p[0] - l.at[0]) + sq(p[2] - l.at[2]) < 0.01) && l.at[1] > 0.5;
  },
  rest() {
    const S = this.stirred;
    if (!S) return;
    this.stirred = undefined;
    for (const ref in S) this.sink(ref, S[ref]);
  },
  sink(ref, { how, w }) {
    const bed = this.bedOf(ref),
      C = CLOTH[ref],
      S = this.store[ref] ?? {},
      B = [],
      U = [],
      was = bed.b,
      wind = this.sky === '바람' ? { v: this.windv(), d: this.windway(), seed: this.t % 997 } : null,
      used = {};
    let i = 0;
    for (const x of Object.keys(S))
      for (const l of S[x])
        if (this.onCloth(ref, l))
          for (let k = 0; k < Math.ceil(l.n - 1e-6) && B.length < UNIT; k++) {
            const key = l.k + '.' + k;
            let o = was[key];
            if (o) used[key] = 1;
            else {
              const f = l.of && Object.keys(was).find((q) => !used[q] && !B.some((b) => b[0] === q) && Math.abs(was[q][0][0] - l.at[0]) < 0.6);
              if (f) {
                o = was[f];
                used[f] = 1;
              }
            }
            if (!o) {
              const a = [((i % 3) - 1) * 0.2, 0, Math.floor(i / 3) % 2 ? 0.17 : -0.1],
                p = [l.at[0] + C.u[0] * a[0] + C.v[0] * a[2], 0, l.at[2] + C.u[1] * a[0] + C.v[1] * a[2]];
              let y = C.at[1] + 0.03;
              for (const b of B) if (sq(b[2][0] - p[0]) + sq(b[2][2] - p[2]) < 0.045) y = Math.max(y, b[2][1] + 0.09);
              p[1] = y + bodyOf(x).size[1 % bodyOf(x).size.length];
              o = [p, [0, 0, 0, 1]];
              i++;
            }
            B.push([key, x, o[0].slice(), o[1].slice(), [0, 0, 0]]);
            U.push([x, l, k]);
          }
    if (how === '집음' || how === '됨') {
      bed.b = {};
      B.forEach((b, j) => {
        bed.b[U[j][1].k + '.' + U[j][2]] = [b[2], b[3]];
      });
      if (this.st[ref] && !this.light(ref)) this.st[ref].fly = 0;
      return;
    }
    if (!B.length) {
      (this.st[ref] ??= {}).fly = 0;
      return;
    }
    const tied = bed.on.filter(Boolean).length,
      m = { ref, t: this.t, how, P: bed.P, on: bed.on.slice(), B, wind };
    this.moves = [...(this.moves ?? []).filter((q) => q.t === this.t), m];
    const f = start(m).settle(wind ? 5 : 8);
    // 가라앉은 모습을 적는다. 적은 값에서 다시 시작하므로 어림한 값이 곧 세계의 값이다
    bed.P = Array.from(f.cloth.P, r3);
    bed.on = f.cloth.ties.map((T) => T.on);
    bed.b = {};
    const fell = [],
      brk = [];
    m.end = f.t;
    f.B.forEach((b, j) => {
      const [x, l, k] = U[j],
        p = b.p.map(r3),
        q = b.q.map((v) => Math.round(v * 1e4) / 1e4);
      if (b.broken) brk.push([x, l, p, q]);
      else if (p[1] < C.at[1] * 0.42) fell.push([x, l, p, q]);
      else bed.b[l.k + '.' + k] = [p, q];
    });
    const load = B.reduce((v, b) => v + X[b[1]].w, 0),
      loose = bed.on.filter(Boolean).length < tied,
      st = (this.st[ref] ??= {});
    if (loose) st.slack = 1;
    for (const [x, l, p, q] of [...fell, ...brk]) {
      l.n = Math.max(0, l.n - 1);
      if (this.swept(x, l, p)) continue;
      const to = brk.some((b) => b[1] === l && b[2] === p) ? SPOIL : x,
        n = {
          n: 1,
          made: l.made,
          hand: l.hand,
          day: this.t,
          at: [p[0], Math.max(0.03, p[1]), p[2]],
          q,
          id: l.id,
          h: (l.h ?? []).slice(),
          ...(l.of ? { of: l.of } : {}),
        };
      n.h.push([this.t, how === '바람' ? '날림' : '떨어짐', ref, w, C.name]);
      (S[to] ??= []).push(n);
      n.k = ++this.uid;
    }
    for (const x of Object.keys(S)) {
      S[x] = S[x].filter((l) => l.n > 1e-6);
      if (!S[x].length) delete S[x];
    }
    const E = {};
    for (const [x] of fell) E[x] = (E[x] ?? 0) + 1;
    for (const [x] of brk) E[x] = (E[x] ?? 0) + 1;
    const heavy = Object.keys(E).sort((a, b) => X[b].w - X[a].w)[0],
      why = heavy && (loose || X[heavy].w >= 1.5) ? '무게' : wind ? '바람' : '구름';
    st.fly = wind && this.light(ref) ? 1 : 0;
    if (heavy) {
      this.fell(ref, heavy, E[heavy], why, +load.toFixed(2), w, C);
      if (brk.length) this.fell(ref, brk[0][0], brk.length, '깨짐', 0, w, C);
    } else if (w && how === '놓음' && !loose) {
      const H = ((this.p[w].mem.hold ??= {})[ref] ??= { no: {}, ok: 0 });
      H.ok = Math.max(H.ok, load);
    }
  },
  windway() {
    const k = ((Math.floor((this.turned ?? 0) / 7) % 8) + 8) % 8;
    return [
      [1, 0],
      [0.8, 0.6],
      [0, 1],
      [-0.8, 0.6],
      [-1, 0],
      [-0.8, -0.6],
      [0, -1],
      [0.8, -0.6],
    ][k];
  },
  // 떨어졌다. 곁에서 본 사람은 무엇이 버티지 못했는지, 누구 손에서 떨어졌는지 안다
  fell(ref, x, n, how, kg, w, C, gone) {
    if (this.quiet) return;
    const e = { w, a: '떨어짐', x, n, to: ref, how, ...(kg ? { kg } : {}) },
      at = C.at;
    if (w) this.emit(e);
    else {
      e.at = ref;
      e.seen = this.p.filter((q) => q && !q.sleep && sq(q.x - at[0]) + sq(q.z - at[2]) < 81 && !this.split(q.x, q.z, at[0], at[2])).map((q) => q.id);
      e.t = this.t;
      e.i = this.base + this.log.length;
      this.log.push(e);
      for (const q of e.seen) this.witness(this.p[q], e);
    }
    for (const q of new Set([w, ...(e.seen ?? [])]))
      if (q) {
        if (gone) for (const [u] of gone) if (u.x === x && u.k2) (this.p[q].mem.shard ??= {})[u.k2] = this.t;
        if (CLOTH[ref]) this.holds(this.p[q], ref, x, how, kg, w);
      }
    if (w && how !== '바람') {
      const me = this.p[w];
      me.mem.did.push({ a: '떨어짐', x, n, to: ref, how, t: this.t, w });
      if (how === '깨짐') {
        (this.breaks ??= []).push({ w, x, at: ref, t: this.t });
        if (this.breaks.length > 20) this.breaks.shift();
        this.owned(me, x, n, ref, e);
      }
    }
  },
  // 남의 것을 깨뜨렸다. 임자가 곁에 안 보였으면 말할지 말지는 그 사람의 정직에 달렸다
  owned(me, x, n, ref, e) {
    const h = HOMES[ref] ? ref : (me.mem.place[ref]?.own ?? me.mem.place[ref]?.alms);
    if (!h) return;
    const q = this.p.filter((o) => o && o.home === h && o !== me && o.age > 13 && !me.mem.gone?.[o.id] && !(!o.away && !o.dead && this.sees3(me, o.x, o.z))).sort((a, b) => b.age - a.age)[0];
    if (!q) return;
    if (me.t.정직 * 0.9 + (me.home === h ? 0.1 : 0) > 0.5)
      ((me.mem.did.at(-1).told = 1),
        me.mem.say.push({ to: q.id, c: feels(me.id, -1, { a: '떨어짐', w: me.id, x, n, to: ref, how: '깨짐', t: this.t }), t: this.t }));
    else if (me.home !== h) me.mem.guilt = Math.min(2, me.mem.guilt + 0.25 * me.t.정직);
  },
  holds(q, ref, x, how, kg, of, ear) {
    (q.mem.st[ref] ??= {}).fly = this.st[ref]?.fly ?? 0;
    if (how !== '무게') return;
    const H = ((q.mem.hold ??= {})[ref] ??= { no: {}, ok: 0 }),
      had = H.no[x];
    if (this.st[ref]?.slack && !ear) (q.mem.st[ref] ??= {}).slack = 1;
    H.no[x] = this.t;
    if (q.mem.heft?.[x] && kg) H.kg = Math.min(H.kg ?? 1e9, kg);
    if (!had) this.knew(q, ear ? '못 버틴다고 들음' : '못 버팀', x, { at2: ref, ...(of && of !== q.id ? { of } : {}) });
  },
  // 매듭을 다시 묶거나 바람이 잦아들었다
  retie(ref) {
    const b = this.bedOf(ref),
      h = CLOTH[ref].at[1];
    b.on = [1, 1, 1, 1];
    b.P = null;
    for (const k in b.b) b.b[k][0][1] = h + 0.12;
    this.stir(ref, '매기');
  },
};
