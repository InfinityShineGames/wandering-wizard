// 누울 자리를 둘러막는 법. 위에서 오는 것, 옆에서 오는 것, 밑으로 오는 것을 저마다 막고 사람 하나 드나들 틈만 남긴다. 무엇이라 부르는지는 모른다
// 바닥: 둘레를 얕게 파고 그 흙을 안에 돋운다. 위: 두 사람이 드는 굵은 나무 둘을 얹고 낮은 쪽으로 기울인다. 옆: 잎을 세워 두른다
import { JOIN, WATER, HOMES, SPOTS, STUFF as X, GROUND } from './land.js';
import { cellAt, midAt, GRID } from './wet.js';
import { clear, sq } from './solid.js';
import { roadAt, POS, posts as mark } from './nav.js';
import { irk, style } from './want.js';
import { KIND } from './stuff.js';
import * as M from './mind.js';
import { inBed } from './stream.js';
import { barred } from './span.js';
void mark;
const abs = Math.abs,
  r3 = (v) => Math.round(v * 1000) / 1000,
  U = 100000,
  W = 3.5,
  D = 2.5,
  GAP = 1.0,
  HW = W / 2,
  HD = D / 2,
  { land, slow = () => false } = GROUND;
// 자리의 이름이 곧 자리다. n:동쪽,남쪽
export const siteOf = (k) => (POS[k] ??= k.slice(2).split(',').map(Number)),
  isSite = (k) => k?.[0] === 'n' && k[1] === ':';
// 터가 될 만한 데: 비탈이 아니고, 서 있는 것과 길에 걸리지 않는 네모
let SITES = null;
export const sites = () => {
  if (SITES) return SITES;
  SITES = [];
  for (let i = -40; i < 40; i++)
    for (let j = -40; j < 40; j++) {
      const x = i * 0.5 + 0.25,
        z = j * 0.5,
        bad = () => {
          if (Math.abs(x) < 26 && Math.abs(z) < 26 && [-3, 0, 3].some((u) => [-3, 0, 3].some((v) => inBed(x + u, z + v)))) return true;
          for (let v = -HD - 1.2; v <= HD + 1.6; v += 0.35)
            for (let u = -HW - 1.2; u <= HW + 1.2; u += 0.35) {
              const a = x + u,
                b = z + v,
                inn = abs(u) < HW + 0.4 && v > -HD - 0.4 && v < HD + 0.5;
              if (!land(a, b, 1.6) || slow(a, b) || !clear(a, b, inn ? 0.35 : 0.1) || (inn && roadAt(a, b) < 0.7)) return true;
            }
          for (const s in SPOTS) if (sq(SPOTS[s].x - x) + sq(SPOTS[s].z - z) < sq(SPOTS[s].r + 1.2)) return true;
          for (const h in HOMES) if (sq(HOMES[h].x - x) + sq(HOMES[h].z - z) < 26) return true;
          return false;
        };
      if (!bad()) SITES.push([x, z]);
    }
  return SITES;
};
const Q = 2,
  QN = Math.round((2 * GRID.H) / Q),
  qa = (x, z) => Math.floor((z + GRID.H) / Q) * QN + Math.floor((x + GRID.H) / Q),
  under = (x, z) => {
    const S = new Set();
    for (const u of [-HW, 0, HW]) for (const v of [-HD, 0, HD]) S.add(qa(x + u, z + v));
    return [...S];
  };
export const Shell = {
  // 큰비가 오는 동안과 그친 뒤, 눈에 들어온 땅이 젖었는지 말랐는지 마음에 둔다. 제 방이 젖어 본 사람만 눈여겨본다
  survey(me) {
    if (!me.mem.irk?.['~' + me.home] || !(this.poured > 900) || (this.sky !== '비' && this.t - this.turned > 360)) return;
    const L = (me.mem.lay ??= {}),
      S = this.sea;
    for (let j = -3; j <= 3; j++)
      for (let i = -3; i <= 3; i++) {
        const x = me.x + i * Q,
          z = me.z + j * Q;
        if (i * i + j * j > 12 || abs(x) > 23 || abs(z) > 23) continue;
        const q = qa(x, z),
          a = (q % QN) * Q - GRID.H,
          b = Math.floor(q / QN) * Q - GRID.H;
        let w = 0;
        for (let v = 0.25; v < Q; v += 0.5) for (let u = 0.25; u < Q; u += 0.5) if (S.depth(cellAt(a + u, b + v)) > 0.006) w++;
        L[q] = w > 3 ? -9 : Math.min(4, (L[q] ?? 0) + 1);
      }
  },
  // 막아도 자꾸 젖는 방을 두고, 비가 와도 말라 있던 자리를 떠올린다. 비를 막는 기울기를 아는 사람이라야 나선다
  recall() {
    for (const me of this.p) {
      if (
        !me ||
        me.sleep ||
        me.down ||
        me.age < 16 ||
        !HOMES[me.home] ||
        (me.mem.flood?.[me.home]?.n ?? 0) < 3 ||
        style(me).tilt < JOIN.mat.sheds ||
        !me.mem.lay ||
        (() => {
          const o = Object.keys(me.mem.irk ?? {}).find(isSite);
          if (o && this.fl?.[me.home]?.max > 0.005 && me.mem.flood[me.home].t > this.t - 1440) irk(me, o, 2, this.t, 0);
          return o;
        })()
      )
        continue;
      const L = me.mem.lay,
        h = HOMES[me.home],
        known = Object.keys({ ...me.mem.fr, ...me.mem.ct })
          .filter(isSite)
          .map((q) => siteOf(q.replace('^', '')));
      let b = null,
        bs = 1e9;
      for (const [x, z] of sites()) {
        let v = Math.sqrt(sq(x - h.x) + sq(z - h.z)),
          ok = true;
        for (const q of under(x, z))
          if (!(L[q] > 0)) {
            ok = false;
            break;
          } else v -= L[q] * 0.2;
        /* 냄새 나는 데는 멀리한다 */ for (const s in me.mem.place)
          if (me.mem.place[s].see?.foul) {
            const d = Math.sqrt(sq(SPOTS[s].x - x) + sq(SPOTS[s].z - z));
            if (d < 4.5) ok = false;
            else if (d < 9) v += (9 - d) * 3;
          }
        if (ok && v < bs && !barred(me, (siteOf(`n:${x},${z}`), `n:${x},${z}`)) && !known.some(([a, b]) => sq(a - x) + sq(b - z) < 30)) {
          bs = v;
          b = [x, z];
        }
      }
      if (!b) continue;
      const k = `n:${b[0]},${b[1]}`;
      siteOf(k);
      irk(me, k, 8, this.t, 0);
      this.knew(me, '마른 자리', k, { at2: k, use: me.home });
      for (const q of this.p)
        if (q && q !== me && q.age > 15 && q.home === me.home)
          me.mem.say.push({ to: q.id, tone: '알림', c: { s: '새 자리', at: k, irk: k }, t: this.t });
    }
  },
  // 둘레를 파서 안을 돋울 자리. 위쪽 한가운데에서 두 갈래로 내려가고, 땅이 판 바닥보다 낮아지는 데까지 이어진다
  plot(k, by, g) {
    const S = this.sea,
      [cx, cz] = siteOf(k),
      up = g?.up ?? [0, -1],
      hw = g ? g.L / 2 : HW,
      hd = g ? g.D / 2 : HD,
      px = (u, v) => cx - u * up[1] - v * up[0],
      pz = (u, v) => cz + u * up[0] - v * up[1],
      fill = [],
      out = [],
      ox = hw + 0.75,
      oz = hd + 0.75,
      seen = new Set();
    for (let v = -hd + 0.1; v < hd; v += 0.5)
      for (let u = -hw + 0.1; u < hw; u += 0.5) {
        const c = cellAt(px(u, v), pz(u, v));
        if (!fill.includes(c)) fill.push(c);
      }
    for (const s of [-1, 1]) {
      const L = [];
      for (let u = 0; u <= ox + 0.01; u += 0.5) L.push([s * u, -oz]);
      for (let v = -oz + 0.5; v < oz + 6; v += 0.5) L.push([s * ox, v]);
      let y = null;
      for (const [u, v] of L) {
        const c = cellAt(px(u, v), pz(u, v));
        if (c < 0) break;
        const z = S.z(c);
        if (y !== null && v > oz && z <= y) break;
        y = Math.min(z - 0.055 * U, (y ?? z) - 0.002 * U);
        y = Math.round(y);
        if (!seen.has(c)) {
          seen.add(c);
          out.push({ c, b: y, e: -1, up: 0 });
        }
      }
    }
    const f = {
      k: k + '^',
      id: (this.cutn = (this.cutn ?? 0) + 1),
      ref: k,
      by,
      t: this.t,
      cells: out.reverse(),
      fill,
      deep: 0.07,
      side: up,
      ...(g ? { foot: { w: g.w, up } } : {}),
      near: [],
      avoid: [],
      done: 0,
      good: 0,
    };
    (this.cuts ??= []).push(f);
    return f;
  },
  mound(f, n) {
    const m = Math.floor(n / f.fill.length);
    f.fill.forEach((c, i) => this.sea.dig(c, m + (i < n - m * f.fill.length ? 1 : 0)));
  },
  // 혼자 들 수 없는 것을 둘이 멘다. 앞사람이 길을 잡고 뒷사람은 나무 길이만큼 떨어져 따라온다
  tote(me, s) {
    if (me.tote) {
      const T = me.tote,
        q = this.p[T.q];
      if (me.at !== s.to) return (this.untote(me), false);
      this.untote(me, siteOf(s.to));
      void q;
      return true;
    }
    if (me.at !== s.from) return false;
    const q = this.p[s.pair];
    if (!q || q.sleep || q.down || (s.n = (s.n ?? 0) + 1) > 60) {
      (me.mem.nogo ??= {})[s.pair] = this.t;
      return false;
    }
    const free = !q.path && !q.doing && !q.eating && !this.over(q.x, q.z);
    if (sq(q.x - me.x) + sq(q.z - me.z) > 16 || !free) return;
    if (this.has(s.from, s.x) < 1 || X[s.x].w > 2.2 * (M.strong(me) + M.strong(q)) || q.g.피로 > 80) return false;
    const [l] = this.take(s.from, s.x, 1);
    this.stop(q);
    me.tote = { x: s.x, l, q: q.id };
    q.towed = me.id;
    me.tow = [
      [me.x, me.z],
      [q.x, q.z],
    ];
    this.emit({ w: me.id, a: '잇기', how: '쥠', x: s.x, n: 1, from: s.from, to: s.to, by: [q.id], pair: 1 });
    M.rel(me, q.id).like = Math.min(100, M.rel(me, q.id).like + 2);
    this.head(me, s.to);
  },
  // 놓는다. 제자리가 아니면 그 자리에 내려놓은 채 남는다
  untote(me, at) {
    const T = me.tote;
    if (!T) return;
    const q = this.p[T.q],
      ref = at ? me.at : (this.where(me) ?? '길');
    me.tote = null;
    me.tow = null;
    if (q) {
      q.towed = 0;
      q.at = me.at;
      q.path = null;
    }
    if (at) {
      this.put(ref, T.x, [T.l], { how: '놓음', w: me.id });
      T.l.P = [[r3(at[0]), KIND(T.x).r + 0.01, r3(at[1] + HD + 1.5 + 0.35 * (this.has(ref, T.x) - 1)), 1, 0]];
      T.l.at = undefined;
    } else {
      const s = Object.keys(SPOTS).find((k) => SPOTS[k].has?.[T.x]) ?? ref;
      this.put(s, T.x, [T.l], { how: '놓음', w: me.id });
    }
  },
  towing(me) {
    const q = this.p[me.tote.q],
      L = me.tow,
      need = 2 * KIND(me.tote.x).half - 0.9,
      p = L[0];
    if (sq(me.x - p[0]) + sq(me.z - p[1]) > 0.04) L.unshift([me.x, me.z]);
    let d = 0,
      i = 1;
    for (; i < L.length; i++) {
      const e = Math.sqrt(sq(L[i][0] - L[i - 1][0]) + sq(L[i][1] - L[i - 1][1]));
      if (d + e >= need) {
        const t = (need - d) / e;
        const a = [L[i - 1][0] + (L[i][0] - L[i - 1][0]) * t, L[i - 1][1] + (L[i][1] - L[i - 1][1]) * t];
        if (Math.sqrt(sq(a[0] - q.x) + sq(a[1] - q.z)) > 0.02) {
          q.fx = me.x - a[0];
          q.fz = me.z - a[1];
        }
        this.trail[q.id] = [[q.x, q.z], a];
        q.x = a[0];
        q.z = a[1];
        L.length = i + 1;
        break;
      }
      d += e;
    }
    q.at = null;
    q.path = null;
    q.pose = null;
  },
  yields2(me, f) {
    if (f.fill && me.mem.irk?.[f.ref] && this.p[f.by].home !== me.home) delete me.mem.irk[f.ref];
  },
  // 다 두른 데에 깔아 둔 자리
  bunk(me, k) {
    if (k[1] === ':' && k[0] === 'l') return spotAt(k);
    const f = this.frame(k),
      B = f?.parts.filter((q) => q.bed && q.up) ?? [],
      i = this.mates(me.home).indexOf(me);
    {
      if (!f) return null;
      const n = (i % Math.max(1, f.rest ?? 1)) + 1,
        L = B.filter((q) => q.bed === n);
      return f.done && L.length ? [L.reduce((v, q) => v + q.p[0], 0) / L.length, L.reduce((v, q) => v + q.p[2], 0) / L.length, ...f.g.up] : null;
    }
  },
};
// 어디서 잘까: 다 선 데가 있으면, 제 방이 젖어 본 만큼 그리로 마음이 간다
const spotAt = (k) => k.split(':').slice(1).map(Number);
export const rests = (me, c) => {
  /* 집에 못 가는 밤에는 봐 둔 자리에서 잔다. 위를 가렸으면 더 끌린다 */ if (me.mem.camp && me.mem.stuck !== undefined) {
    const f = me.mem.fr?.[me.mem.camp];
    return { k: me.mem.camp, v: 14 + (f?.whole ? 8 + (c.rain ? 10 : 0) : 0) };
  }
  const k = Object.keys(me.mem.fr ?? {}).find((q) => isSite(q) && me.mem.fr[q].whole && me.mem.irk?.[q]);
  return k ? { k, v: 3 + Math.min(12, 2 * (me.mem.flood?.[me.home]?.n ?? 0)) + (c.rain ? 5 : 0) } : null;
};
void midAt;
