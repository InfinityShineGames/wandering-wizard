// 땅에 뿌리내린 것. 자라는 것도 한 포기씩 제 자리에 서 있다. 불에 마르고, 물살에 뽑히고, 깔리면 뭉개지고, 매달린 것은 바람에 떨어진다
// 다시 자라는 것은 살아남은 포기에서다. 다 죽은 데에서는 아무것도 나지 않는다
import { STUFF as X, SPOTS, GIVES, PLOTS } from './land.js';
import { ROOTED, high } from './tops.js';
import { keep } from './keep.js';
import { OUTER, FIXED, sq } from './solid.js';
import { MAT } from './stuff.js';
import { flux } from './heat.js';
import * as M from './mind.js';
const r3 = (v) => Math.round(v * 1000) / 1000,
  SEAR = 3500; /* 산 잎이 견디는 열(W/m2). 잠정 */
export const Grown = {
  // 처음 서 있는 포기들. 손이 가는 데마다 한 포기고, 나무에 달린 것은 그 나무를 안다
  sows() {
    this.plants = [];
    for (const ref in ROOTED)
      for (const x of ROOTED[ref]) {
        if (!X[x] || !SPOTS[ref]) continue;
        const S = SPOTS[ref],
          P = keep(ref, x)?.pts ?? [[S.x, 0.1, S.z]];
        for (const p of P) {
          let on = -1,
            d0 = 1.2;
          if (p[1] > 0.4 && !X[x].firm)
            /* 손을 뻗어 따는 것만 나무에 달려 있다 */ for (let i = 0; i < FIXED; i++) {
              const o = OUTER[i];
              if (!o.tree && !o.made?.alive) continue;
              const d = Math.sqrt(sq(o.x - p[0]) + sq(o.z - p[2])) - (o.r ?? 0.4);
              if (d < d0) {
                d0 = d;
                on = i;
              }
            }
          this.plants.push({ ref, x, at: [r3(p[0]), r3(p[1] + high(p[0], p[2])), r3(p[2])], on, hp: 1 });
        }
      }
  },
  stems(ref, x) {
    return (this.plants ?? []).filter((p) => p.ref === ref && p.x === x);
  },
  // 살아 있는 몫(0~1)
  alive1(ref, x) {
    const L = this.stems(ref, x);
    return L.length ? L.reduce((n, p) => n + p.hp, 0) / L.length : 1;
  },
  // 한 포기가 v 만큼 상했다. 거기 달려 있던 몫도 함께 없어지거나 떨어진다
  withers(p, v, how, drop = 0) {
    const L = this.stems(p.ref, p.x),
      all = L.reduce((n, q) => n + q.hp, 0),
      k = Math.min(p.hp, v);
    if (k <= 0) return;
    const n = Math.floor((this.standing(p.ref, p.x) * k) / Math.max(1e-6, all) + 0.5);
    p.hp = r3(p.hp - k);
    this.sheds(p, n, how, drop);
  },
  standing(ref, x) {
    return (this.store[ref]?.[x] ?? []).reduce((n, l) => n + (l.at || l.fall || l.P ? 0 : l.n), 0);
  },
  sheds(p, n, how, drop) {
    if (n < 1) return;
    const S = this.store[p.ref]?.[p.x];
    if (!S) return;
    let left = n;
    for (const l of S.slice()) {
      if (l.at || l.fall || l.P || left <= 0) continue;
      const k = Math.min(l.n, left);
      l.n -= k;
      left -= k;
      this.ended({ ...l, n: k }, how, 0, p.x);
    }
    this.store[p.ref][p.x] = S.filter((l) => l.n > 1e-6);
    if (!this.store[p.ref][p.x].length) delete this.store[p.ref][p.x];
    const d = Math.floor((n - left) * drop);
    if (d > 0) {
      const a = this.dice(301) % 8,
        q = [r3(p.at[0] + [0.5, 0.35, 0, -0.35, -0.5, -0.35, 0, 0.35][a]), 0, r3(p.at[2] + [0, 0.35, 0.5, 0.35, 0, -0.35, -0.5, -0.35][a])];
      q[1] = r3(this.soilY(q[0], q[2]) + 0.05);
      this.put(p.ref, p.x, [{ n: d, made: [], day: this.t, at: q, fall: 1 }], { how });
    }
  },
  // 열. 잎이 견디는 것보다 세면 시들고, 마른 풀이면 불이 붙는다
  sears(F, T) {
    for (const p of this.plants ?? []) {
      if (p.hp <= 0) continue;
      const y = p.at[1] + 0.2;
      let q = 0,
        by = null;
      for (const f of F) {
        if (sq(f.at[0] - p.at[0]) + sq(f.at[2] - p.at[2]) > 36 || this.split(f.at[0], f.at[2], p.at[0], p.at[2])) continue;
        const v = flux(f.P, f.at, [p.at[0], y, p.at[2]], 0.2) * f.guard;
        q += v;
        by ??= f;
      }
      if (q < SEAR) continue;
      const m = MAT(p.x),
        rain = this.sky === '비' && this.over(p.at[0], p.at[2]) < 1;
      if (m.grass && m.heat && q > m.crit && !rain) {
        const kg = Math.max(0.3, (this.standing(p.ref, p.x) / Math.max(1, this.stems(p.ref, p.x).filter((o) => o.hp > 0).length)) * X[p.x].w);
        (this.blaze ??= []).push({
          k: `g${p.ref}${p.x}${p.at[0]}`,
          x: p.x,
          ref: p.ref,
          at: [p.at[0], r3(p.at[1] + 0.1), p.at[2]],
          P: (kg * m.heat) / (m.last * 60),
          J: kg * m.heat,
          J0: kg * m.heat,
          who: by?.who ?? 0,
          src: by?.h?.ref ?? by?.b?.src,
          t: this.t,
        });
        this.withers(p, 1, '탐');
        continue;
      }
      this.withers(p, ((q - SEAR) / SEAR) * 0.05 * T, '시듦');
    }
    PLOTS.forEach((o, i) => {
      const g = this.plots[i];
      if (!g?.sown || g.g < 5) return;
      let q = 0;
      for (const f of F) if (sq(f.at[0] - o.x) + sq(f.at[2] - o.z) < 25) q += flux(f.P, f.at, [o.x, 0.4, o.z], 0.2) * f.guard;
      if (q > SEAR * 1.6) {
        g.g = Math.max(0, r3(g.g - (q / SEAR) * 2 * T));
        if (g.g <= 0) g.sown = false;
      }
    });
  },
  // 물살이 뽑고, 오래 잠기면 썩는다. 다섯 분에 한 번
  roots() {
    if (this.t % 5 || !(this.sea?.live || this.run)) return;
    for (const p of this.plants ?? []) {
      if (p.hp <= 0 || p.on >= 0) continue;
      const d = this.wetAt(p.at[0], p.at[2]);
      if (d < 0.12) continue;
      const v = this.fastAt?.(p.at[0], p.at[2]) ?? 0;
      this.withers(p, v > 0.9 ? 0.12 * v : 0.002, '물에 쓸림');
    }
    PLOTS.forEach((o, i) => {
      const g = this.plots[i],
        d = g?.sown && g.g > 5 ? this.wetAt(o.x, o.z) : 0;
      if (d > 0.12) g.g = Math.max(0, r3(g.g - 0.05 - (this.fastAt?.(o.x, o.z) ?? 0)));
    });
  },
  // 매달린 열매는 센 바람에 떨어진다
  shakes(v) {
    if (v < 14) return;
    for (const p of this.plants ?? [])
      if (p.hp > 0 && p.on >= 0) {
        const n = Math.floor((this.standing(p.ref, p.x) / Math.max(1, this.stems(p.ref, p.x).length)) * Math.min(0.6, (v - 12) / 60));
        if (n > 0) this.sheds(p, n, '바람에 떨어짐', 1);
      }
  },
  // 무거운 것이 떨어진 자리의 풀은 뭉개진다
  tramples(c, a, k, e) {
    for (const p of this.plants ?? []) {
      if (p.hp <= 0 || p.on >= 0) continue;
      const dx = p.at[0] - c[0],
        dz = p.at[2] - c[2],
        s = Math.max(-k, Math.min(k, dx * a[0] + dz * a[2]));
      if (sq(dx - a[0] * s) + sq(dz - a[2] * s) < 0.2) this.withers(p, Math.min(1, e / 250), '깔림');
    }
  },
  // 서 있던 나무가 없어졌다. 거기 달린 것은 땅에 쏟아진다
  uproots(i) {
    for (const p of this.plants ?? [])
      if (p.on === i) {
        this.withers(p, 1, '떨어짐', 0.5);
        p.hp = 0;
        p.off = 1;
      }
  },
  // 하루에 한 번, 살아남은 포기에서 번진다. 나무는 하루아침에 다시 서지 않는다
  creeps() {
    for (const ref in ROOTED)
      for (const x of ROOTED[ref]) {
        const L = this.stems(ref, x).filter((p) => !p.off),
          s = L.length ? L.reduce((n, p) => n + p.hp, 0) / L.length : 0;
        if (s <= 0 || s >= 1) continue;
        for (const p of L) p.hp = Math.min(1, r3(p.hp + 0.02 * s + 0.02 * p.hp));
      }
  },
};
void GIVES;
void M;
