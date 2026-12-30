// 있는 것 모두의 자리와 모양과 상태. 물건도 물도 벽도 사람의 몸도 여기 한 곳에만 있다
// 돌려주는 것은 얼려 있고, 바꿀 때마다 새것으로 갈아 끼운다
import { nowOf } from '../../0-kernel/force.js';
import { boxOf, moved, bounds, volumeOf, heap, spin, mul, facing, swing, NOTURN } from '../../0-kernel/shape.js';
import { carried, handOf } from '../../0-kernel/carried.js';
import { meal, mix, rests, TEETH, thaws, warmsUp } from '../../0-kernel/stuff.js';
import { clings, fineness, frozen, holds, slurry, stands } from '../../0-kernel/mash.js';
import { stir } from '../../0-kernel/stir.js';
import { chord } from '../../0-kernel/heat.js';
import { hollow, TIGHT, HAND } from '../../0-kernel/hollow.js';
const CELL = 2,
  OUT = 2.5 /* 그릇의 가장 긴 쪽의 이 배까지 꽂아 둘 수 있다 */,
  GRAIN = [0.15, 0.06, 0.02, TIGHT] /* 담을 것의 크기(m). 이보다 좁은 틈으로는 안 빠진다. 넷으로 가른다. 잠정 */,
  DONE = new WeakSet() /* 이미 속까지 얼린 것. 세계의 값이 아니다 */,
  freeze = (o) => {
    /* 겉이 얼어 있어도 속을 본다. 수를 한 줄로 편 것은 얼릴 수 없다 */ if (o && typeof o === 'object' && !ArrayBuffer.isView(o) && !DONE.has(o)) {
      DONE.add(o);
      for (const k in o) freeze(o[k]);
      Object.freeze(o);
    }
    return o;
  },
  /* 섞인 것의 속. 세계의 값이 아니다 */ MIXED = new WeakMap(),
  /* 덩이의 겉에 묻는 물(kg/kg). 잠정 */ DEW = 0.02,
  HOLD = ['on', 'back', 'worn', 'in', 'gut', 'hung', 'twig', 'smear'];
// 자리가 누구나 무엇에 딸렸나. 땅에 놓였거나 가는 중이면 없다
// 점 p 는 on 이 있으면 그것에서 잰 점이고, 없으면 땅에서 잰 점이다. 그래서 상을 들고 걸어도 상 위의 것은 고칠 것이 없다
export const holderOf = (at) => (at.hand ? at.hand : HOLD.filter((h) => at[h] !== undefined).map((h) => at[h]));
// 그 자리에 있는 것의 무게를 지닌 것들. 얹히거나 걸린 것(on · hung)은 지닌 것이 아니라 누르는 것이라 닿은 데로 센다
export const bearersOf = (at) => at.hand ?? [at.in ?? at.gut ?? at.worn ?? at.back ?? at.twig ?? at.smear].filter((h) => h !== undefined);
const same = (a, b) => {
  const ka = Object.keys(a),
    kb = Object.keys(b);
  return ka.length === kb.length && ka.every((k) => (typeof a[k] === 'object' ? JSON.stringify(a[k]) === JSON.stringify(b[k]) : a[k] === b[k]));
};
// 가는 중인 것이 t 초에 어디 있나. 지날 점들을 v m/s 로 간다. fall 이면 빠르기가 붙는다
const along = (w, t) => {
  const s = Math.max(0, t - w.from);
  /* 떨어지는 것은 빨라진다 */ let d = w.falls && !w.go ? 4.9 * s * s : s * w.v;
  const P = w.way;
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1],
      b = P[i],
      x = b[0] - a[0],
      y = b[1] - a[1],
      z = b[2] - a[2],
      n = Math.sqrt(x * x + y * y + z * z);
    if (d < n) return { p: [a[0] + (x * d) / n, a[1] + (y * d) / n, a[2] + (z * d) / n], q: w.q ?? (x || z ? facing(x, z) : NOTURN) };
    d -= n;
  }
  const a = P.at(-2) ?? P[0],
    b = P.at(-1);
  return { p: b, q: w.q ?? (a !== b && (b[0] - a[0] || b[2] - a[2]) ? facing(b[0] - a[0], b[2] - a[2]) : NOTURN) };
};
// 적은 차례와 상관없이 같은 것은 같은 글로
const canon = (v) => (v && typeof v === 'object' ? (Array.isArray(v) ? '[' + v.map(canon).join() + ']' : '{' + Object.keys(v).sort().map((k) => k + ':' + canon(v[k])).join() + '}') : v === undefined ? '' : JSON.stringify(v));
// bonds 이어짐의 읽기 { of, rev }. 이어 붙인 것은 함께 한 모양이다. air 지금 둘레의 기온: 온도가 안 적힌 것의 온도다
export const make = ({ known, truth }, bonds = { of: () => [], rev: () => 0 }, air = () => 17) => {
  const M = new Map(),
    KEPT = new Map(),
    GRID = new Map(),
    POS = new Map() /* 멈춰 있는 것의 세계의 자리 */,
    BOXES = new Map() /* 멈춰 있는 것의 상자들. 저장하지 않는다 */,
    ways = new Set(),
    R = { block: 0, floor: 0, place: 0 },
    /* 길이나 눈길이나 딛는 면을 바꾼 것의 번호를 난 차례로. 나온 값을 세는 쪽이 어디까지 셌는지를 쥔다. 저장하지 않는다 */ LOG = { from: 0, L: [] },
    /* 자리가 바뀐 것 모두와 그때 있던 데: 떠난 데와 온 데가 따로 적힌다 */ MOVED = { from: 0, L: [], at: [] },
    FORMS = new Map(),
    PILES = new Map() /* 흐르는 것은 양마다 */,
    HOLES = new WeakMap() /* 모양 → 기운 쪽마다의 속 */,
    SETS = new Map() /* 번호 → 이어진 것이 함께 이룬 속. 이음과 자리와 모양이 그대로인 동안만 쓴다 */,
    /* 생김새마다의 속. 자료에서 한 번 센다 */ MIX = new Map(Object.keys(known.kinds).map((k) => [k, freeze(mix(truth.kinds?.[k]?.of ?? truth.mats[known.kinds[k].mat]?.of, truth.stuff))])),
    /* 무엇으로 되어 있나. 섞인 것은 저마다 제 속이 있다 */ made = (o) => o.of ?? truth.kinds?.[o.kind]?.of ?? truth.mats[known.kinds[o.kind].mat]?.of,
    mixOf = (x) => {
      if (!x.of) return MIX.get(x.kind ?? x);
      if (!MIXED.has(x.of)) MIXED.set(x.of, freeze(mix(x.of, truth.stuff)));
      return MIXED.get(x.of);
    },
    grainOf = (kind) => truth.kinds?.[kind]?.grain ?? truth.mats[known.kinds[kind].mat].grain,
    /* 지금 알갱이의 크기(m). 부서진 만큼 잘다 */ sizeOf = (o) => {
      const d = grainOf(o.kind);
      return d && o.s?.fine ? fineness(d, o.s.fine, truth.mats[known.kinds[o.kind].mat].bond) : d;
    },
    /* 제 모양이 안 적힌 것은 양에서 모양이 나온다. 엉겨 제 모양을 얻으면 덩이다 */ runs = (o) => !(o.shape ?? known.kinds[o.kind]?.parts);
  const unitOf = (o) => (runs(o) ? (Math.PI / 6) * (sizeOf(o) ?? 0) ** 3 * truth.mats[known.kinds[o.kind].mat].dens : 1);
  // 속까지 가는 길의 반 [가장 얇은 쪽, 가운데, 긴 쪽] m. 낱낱인 것은 그 알갱이 하나이고, 성긴 것은 그만큼 가늘다
  const halfOf = (boxes, fill, grain) => {
    if (grain) return [grain / 2, grain / 2, grain / 2];
    const h = boxes.reduce((a, b) => (b.h[0] * b.h[1] * b.h[2] > a.h[0] * a.h[1] * a.h[2] ? b : a)).h.slice().sort((a, b) => a - b),
      f = Math.sqrt(Math.min(1, fill));
    return [h[0] * f, h[1] * f, h[2]];
  };
  const skinOf = (boxes) => boxes.reduce((s, b) => s + 8 * (b.h[0] * b.h[1] + b.h[1] * b.h[2] + b.h[0] * b.h[2]), 0);
  // 생김새 하나의 상자들과 마른 무게와 크기
  const formOf = (th) => {
    if (runs(th)) {
      const key = th.kind + ' ' + (th.n ?? 1);
      let p = PILES.get(key);
      if (!p) {
        if (PILES.size > 4000) PILES.clear();
        PILES.set(key, (p = freeze(pile(th))));
      }
      return p;
    }
    const key = th.shape ?? th.kind;
    let f = FORMS.get(key);
    if (f) return f;
    const K = known.kinds[th.kind];
    if (!K) throw new Error('모르는 생김새 ' + th.kind);
    const parts = th.shape ?? K.parts,
      boxes = parts.map(boxOf),
      b = bounds(boxes);
    let kg = 0,
      solid = 0;
    for (const o of parts) {
      const V = volumeOf(o) * (o.fill === undefined ? (K.fill ?? 1) : 1);
      solid += V;
      kg += V * truth.mats[o.mat ?? K.mat].dens;
    }
    f = {
      boxes,
      kg: kg / (K.per ?? 1),
      lo: b.lo,
      hi: b.hi,
      reach: Math.sqrt(Math.max(b.lo[0] * b.lo[0], b.hi[0] * b.hi[0]) + Math.max(b.lo[2] * b.lo[2], b.hi[2] * b.hi[2])),
      wide: Math.max(b.hi[0] - b.lo[0], b.hi[2] - b.lo[2], b.hi[1] - b.lo[1]),
      flows: false,
      bulk: boxes.reduce((s, b) => s + 8000 * b.h[0] * b.h[1] * b.h[2], 0) / (K.per ?? 1),
      /* 그 가운데 꽉 찬 것(㎥). 나머지는 물도 바람도 드는 틈이다 */ solid: solid / (K.per ?? 1),
      parts,
      half: halfOf(boxes, parts[0].fill ?? K.fill ?? 1, K.flows ? undefined : grainOf(th.kind)),
      skin: skinOf(boxes) / (K.per ?? 1),
    };
    freeze(f);
    FORMS.set(key, f);
    return f;
  };
  // 흐르는 것은 양에서 모양이 나온다. 그릇의 속에 있으면 그릇의 모양이다
  const volOf = (kind, n) => n * (known.kinds[kind].vol ?? 1 / (truth.mats[known.kinds[kind].mat].dens * (known.kinds[kind].fill ?? 1)));
  const pile = (th) => {
    const K = known.kinds[th.kind],
      n = th.n ?? 1,
      o = heap(volOf(th.kind, n));
    return { half: halfOf([boxOf(o)], 1, grainOf(th.kind)), skin: skinOf([boxOf(o)]) / n, boxes: [boxOf(o)], kg: 1, lo: [-o.h[0], 0, -o.h[2]], hi: [o.h[0], 2 * o.h[1], o.h[2]], reach: o.h[0] * 1.4143, wide: 2 * o.h[0], flows: true, parts: [o] };
  };
  // 돌려 놓은 뒤의 옆으로 가장 먼 데
  const spanOf = (th, q) => {
    const f = formOf(th);
    if (!q || (Math.abs(q[0]) < 1e-9 && Math.abs(q[2]) < 1e-9)) return f.reach;
    const b = bounds(f.boxes.map((x) => moved(x, [0, 0, 0], q)));
    return Math.sqrt(Math.max(b.lo[0] * b.lo[0], b.hi[0] * b.hi[0]) + Math.max(b.lo[2] * b.lo[2], b.hi[2] * b.hi[2]));
  };
  // 무엇에서 잰 자리를 세계의 자리로
  const up = (b, a) => {
    const d = spin(b.q, a.p);
    return { p: [b.p[0] + d[0], b.p[1] + d[1], b.p[2] + d[2]], q: a.q ? mul(b.q, a.q) : b.q };
  };
  const cells = (th, p) => {
    const r = spanOf(th, POS.get(th.k)?.q),
      L = [];
    for (let i = Math.floor((p[0] - r) / CELL); i <= Math.floor((p[0] + r) / CELL); i++) for (let j = Math.floor((p[2] - r) / CELL); j <= Math.floor((p[2] + r) / CELL); j++) L.push(i * 4096 + j);
    return L;
  };
  // 멈춰 있는 것만 칸에 적는다. 그 위에 놓인 것도 따라 적는다. 들리거나 가는 중인 것 위의 것은 적지 않는다
  const still = (th) => {
    const a = th.at,
      w = !a.p ? null : a.on === undefined ? { p: a.p, q: a.q ?? NOTURN } : POS.has(a.on) ? up(POS.get(a.on), a) : null;
    if (w) {
      POS.set(th.k, w);
      for (const c of cells(th, w.p)) {
        if (GRID.has(c)) GRID.get(c).add(th.k);
        else GRID.set(c, new Set([th.k]));
      }
    }
    for (const k of KEPT.get(th.k) ?? []) {
      const o = M.get(k);
      if (o?.at.on === th.k && !!w !== POS.has(k)) still(o);
    }
  };
  const loose = (th) => {
    const w = POS.get(th.k);
    if (!w) return;
    for (const c of cells(th, w.p)) GRID.get(c)?.delete(th.k);
    POS.delete(th.k);
    for (const k of KEPT.get(th.k) ?? []) {
      const o = M.get(k);
      if (o?.at.on === th.k) loose(o);
    }
  };
  const seat = (th) => {
    still(th);
    if (th.at.way) ways.add(th.k);
    for (const h of holderOf(th.at)) {
      if (KEPT.has(h)) KEPT.get(h).add(th.k);
      else KEPT.set(h, new Set([th.k]));
    }
  };
  const lift = (th) => {
    loose(th);
    ways.delete(th.k);
    for (const h of holderOf(th.at)) {
      KEPT.get(h)?.delete(th.k);
      if (!KEPT.get(h)?.size) KEPT.delete(h);
    }
  };
  // 뜻마다 바뀐 횟수. 작은 것은 길도 눈길도 막지 않는다
  const bump = (th) => {
    R.place++;
    MOVED.L.push(th.k);
    MOVED.at.push(th.at);
    if (MOVED.L.length > 8192) {
      MOVED.L.splice(0, 4096);
      MOVED.at.splice(0, 4096);
      MOVED.from += 4096;
    }
    if (!th.at.p) return;
    const f = formOf(th);
    if (f.flows) return;
    if (f.wide > 0.3) R.block++;
    if (f.wide > 0.12) {
      R.floor++;
    }
    LOG.L.push(th.k);
    if (LOG.L.length > 8192) {
      LOG.L.splice(0, 4096);
      LOG.from += 4096;
    }
    /* 그 위에 놓인 것도 함께 옮겨진다 */ for (const k of KEPT.get(th.k) ?? []) if (M.get(k)?.at.on === th.k) bump(M.get(k));
  };
  const put = (th) => {
    if (M.has(th.k)) throw new Error('이미 있는 번호 ' + th.k);
    /* 건네받은 자리를 밖에서 고칠 수 없게 베껴 둔다 */ const o = freeze({ ...th, at: Object.isFrozen(th.at) ? th.at : structuredClone(th.at) });
    M.set(o.k, o);
    seat(o);
    bump(o);
  };
  const drop = (o) => {
    lift(o);
    bump(o);
    M.delete(o.k);
  };
  const need = (k) => {
    const o = M.get(k);
    if (!o) throw new Error('없는 번호 ' + k);
    return o;
  };
  /* 탄 만큼(burnt), 품은 물이 빠진 만큼(sere), 썩히는 것이 먹은 만큼(rot) 가벼워진다. n 은 싱싱할 때의 양이다 */ const lean = (o, f) => o.n * f.kg * (1 - (o.s.burnt ?? 0)) * (mixOf(o).all - (o.s.sere ?? 0) * mixOf(o).sap - (o.s.rot ?? 0) * mixOf(o).wanes);
  /* 겉과 틈에 머금을 수 있는 물. 품은 물이 빠져도 그 그릇은 그대로다 */ const sipOf = (o) => {
    const K = known.kinds[o.kind],
      v = truth.mats[K.mat].sip ?? 0;
    /* 붙어서 선 덩이는 틈이 벌써 찼다. 부서진 것은 잘아진 만큼 틈이 더 붙든다 */ return o.s?.knit && o.shape ? DEW : o.s?.fine && grainOf(o.kind) ? v + holds(sizeOf(o)) - holds(grainOf(o.kind)) : v;
  };
  const sips = (o, f) => o.n * f.kg * (1 - (o.s.burnt ?? 0)) * sipOf(o);
  const wetKg = (o, f) => (o.s.wet ? o.s.wet * sips(o, f) : 0);
  const kg = (k) => {
    const o = need(k),
      f = formOf(o);
    return lean(o, f) + wetKg(o, f);
  };
  /* 1도 데우는 열(J). 든 물과 마른 속을 따로 센다 */ const warmth = (o) => {
    const f = formOf(o),
      m = mixOf(o),
      u = o.n * f.kg * (1 - (o.s.burnt ?? 0));
    return m.warms ? (u * m.sap * (1 - (o.s.sere ?? 0)) + wetKg(o, f)) * m.warms.water + u * warmsUp(m, o.s.rot) : lean(o, f) * (truth.mats[known.kinds[o.kind].mat].c ?? 1000) + wetKg(o, f) * 4190;
  };
  /* 섞는 셈이 읽는 꼴 */ const portion = (o) => ({ kg: o.n * formOf(o).kg, of: made(o), s: o.s, sip: sipOf(o), C: warmth(o), grain: grainOf(o.kind), bond: truth.mats[known.kinds[o.kind].mat].bond });
  // 섞는다. 성분도 물도 열도 kg과 J로 더한다(0-kernel/stir). L 물건들(번호 없이 { kind, n, s, of }여도 된다). wring 이면 묻은 물까지 다 속의 물로 친다
  const mixed = (L, wring) => stir(L.map((o) => portion(o.s ? o : { ...o, s: {} })), truth.stuff, air(), wring);
  const part = (s, m) => (s.work ? { ...s, work: Object.fromEntries(Object.entries(s.work).map(([j, v]) => [j, v * m])) } : s);
  // 그것이 세계에서 없어진다. 딸린 것은 제출이 먼저 내려놓는다
  const gone = (o) => {
    if (KEPT.has(o.k)) throw new Error('딸린 것이 있는 채로 없어질 수 없다 ' + o.k);
    drop(o);
  };
  // 같은 데 있는 같은 것과 합친다. 흐르는 것은 같은 속에 있으면 섞인다. 온전한 것은 모습과 자국까지 같아야 한 무더기다
  // 무엇이 얹히거나 담기거나 이어져 있으면 합치지 않는다: 그것들이 이 번호를 가리키고 있다
  const alike = (a, b) => a === b || canon(a) === canon(b);
  /* 한데 놓인 같은 것끼리 온도(도)와 물기의 몫이 같은 칸(이만큼마다 하나)에 들면 한 무더기로 친다. 섞은 것도 그 칸을 안 벗어나므로 넣는 차례에 안 달린다. 맞닿아 곧 같아진다. 섞일 때 열도 물도 더하므로 없어지는 것은 없다. 썩은 만큼은 섞는다고 옮지 않는다. 잠정 */ const WARM = 20,
    CLOSE = 0.02,
    cool = ({ heat, core, skin, spot, brood, wet, sere, ...s }) => s,
    bin = (v = 0, w) => Math.floor(v / w + 1e-9),
    kin = (a, b) => bin(a.heat, WARM) === bin(b.heat, WARM) && bin(a.wet, CLOSE) === bin(b.wet, CLOSE) && bin(a.sere, CLOSE) === bin(b.sere, CLOSE) && alike(cool(a), cool(b));
  // 흐르는 것 th 를 쏟은 데에 벌써 있던 더미. 하나의 가운데가 다른 하나 위에 있으면 한 더미다. 가까운 것부터
  const under = (th, f) => {
    const at = (a) => (a.on === undefined ? a.p : POS.has(a.on) ? up(POS.get(a.on), a).p : null),
      p = at(th.at);
    if (!p) return [];
    const N = read.near(p, f.reach),
      flat = (o) => Math.sqrt((o.at.p[0] - th.at.p[0]) * (o.at.p[0] - th.at.p[0]) + (o.at.p[2] - th.at.p[2]) * (o.at.p[2] - th.at.p[2])),
      /* 낮은 쪽의 꼭대기 높이로 둘을 잇는 줄을 막은 것이 있나 */ walled = (o) => {
        const y = Math.min(f.hi[1], formOf(o).hi[1]),
          q = at(o.at),
          d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]],
          n = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]);
        return n > 1e-6 && N.some((x) => !formOf(x).flows && x.k !== th.at.on && POS.has(x.k) && read.boxes(x.k, 0).some((b) => chord(b, [p[0], p[1] + y, p[2]], d.map((v) => v / n), n)));
      };
    return N.filter((o) => o.at.p && o.at.on === th.at.on && o.at.twig === undefined && formOf(o).flows && flat(o) < Math.max(f.reach, formOf(o).reach) / 1.4143 && Math.abs(o.at.p[1] - th.at.p[1]) < f.hi[1] + formOf(o).hi[1] && !walled(o))
      .map((o) => [flat(o), o])
      .sort((a, b) => a[0] - b[0] || b[1].n - a[1].n)
      .map(([, o]) => o.k);
  };
  /* 묻은 것은 겉에 붙어 있을 뿐이라 섞이는 데 걸리지 않는다 */ const laden = (k) => [...(KEPT.get(k) ?? [])].some((i) => M.get(i).at.smear === undefined);
  // born 막 생긴 것이라 아직 아무도 모르는 번호다: 있던 더미의 번호를 잇는다
  const join = (th, tied, born) => {
    const f = formOf(th),
      heaped = f.flows && th.at.p && th.at.twig === undefined && th.at.hung === undefined,
      h = th.at.in ?? th.at.gut ?? th.at.twig ?? th.at.smear ?? (th.at.hand?.length === 1 ? th.at.hand[0] : undefined);
    if ((h === undefined && !heaped) || tied?.(th.k) || laden(th.k)) return put(th), th.k;
    for (const k of heaped ? under(th, f) : (KEPT.get(h) ?? [])) {
      const o = M.get(k);
      if (o.kind !== th.kind || (!heaped && !same({ ...o.at, i: 0 }, { ...th.at, i: 0 })) || !alike(o.shape, th.shape) || !alike(o.marks, th.marks) || (!f.flows && (!kin(o.s, th.s) || !alike(o.of, th.of))) || laden(k) || tied?.(k)) continue;
      const big = born || o.n >= th.n ? o : th,
        /* 속도 상태도 같으면 더할 것은 양뿐이다. 받은 일은 저마다의 것이다 */ one = alike(made(o), made(th)),
        q = one && alike(o.s, th.s) && !o.s.work ? null : mixed([o, th]),
        w = th.n / (o.n + th.n);
      drop(o);
      /* 쏟은 더미는 둘의 무게 가운데에 앉고, 넓어진 발치가 또 닿은 것과 이어진다 */ const all = { ...big, ...(q && !one ? { of: q.of } : {}), n: q ? q.kg / f.kg : o.n + th.n, at: heaped ? { ...o.at, p: o.at.p.map((v, i) => v + (th.at.p[i] - v) * w) } : o.at, s: q ? q.s : o.s };
      if (heaped) return join(all, tied);
      put(all);
      /* 둘에 묻어 있던 것도 한 더미의 겉에 묻은 것이다 */ for (const i of [...(KEPT.get(big === o ? th.k : o.k) ?? [])].sort((a, b) => a - b)) ((x) => (drop(x), join({ ...x, at: { smear: big.k } })))(M.get(i));
      return big.k;
    }
    put(th);
    return th.k;
  };
  /* 담긴 차례가 답에 새지 않게 번호로 늘어놓는다 */ const kept = (k) => [...(KEPT.get(k) ?? [])].sort((a, b) => a - b).map((i) => M.get(i));
  // h 가 k 이거나 k 에 딸려 있나
  const inside = (h, k) => {
    for (let i = h; i !== undefined; i = M.has(i) ? holderOf(M.get(i).at)[0] : undefined) if (i === k) return true;
    return false;
  };
  // 누구의 몸속에 있나. 몸속의 것은 무엇도 받치거나 담지 못한다
  const eaten = (h) => {
    for (let i = h; M.has(i); i = holderOf(M.get(i).at)[0]) if (M.get(i).at.gut !== undefined) return true;
    return false;
  };
  // 부피(L)
  const bulk = (k, n) => {
    const f = formOf(need(k));
    return f.flows ? (n / truth.mats[known.kinds[M.get(k).kind].mat].dens) * 1000 : n * f.bulk;
  };
  // 그것이 지금 기운 채로 담는 속 { L, low 바닥과 top 넘치는 데의 높이(그것의 자리에서), mouth, wide, rim 입의 가운데(그것에서 잰 점) }. 못 담으면 null. 쓰임이 아니라 모양에서 센다
  const cave = (k, size = TIGHT) => {
    const o = need(k),
      f = formOf(o),
      g = GRAIN.find((x) => x <= size + 1e-9) ?? TIGHT;
    if (bonds.of(k).length) return shared(k, g);
    if (f.boxes.length < 2) return null;
    const /* 가는 동안에도 지금 기운 채로다. 반듯하다고 보면 엎어진 그릇이 가는 동안만 물을 막아 떴다가 멎으면 가라앉기를 되풀이한다 */ q = POS.get(k)?.q ?? (o.at.way && o.at.q) ?? NOTURN,
      /* 그것에서 본 위쪽 */ v = q[0] || q[2] ? spin([-q[0], -q[1], -q[2], q[3]], [0, 1, 0]).map((x) => Math.round(x * 50) / 50) : [0, 1, 0],
      key = g + ' ' + v;
    let H = HOLES.get(f);
    if (!H) HOLES.set(f, (H = new Map()));
    if (!H.has(key)) {
      const n = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]),
        T = swing(v.map((x) => x / n), [0, 1, 0]),
        h = hollow(v[1] === 1 ? f.boxes : f.boxes.map((b) => moved(b, [0, 0, 0], T)), g);
      H.set(key, h && freeze({ ...h, rim: h.at && spin([-T[0], -T[1], -T[2], T[3]], [h.at[0], h.top, h.at[1]]) }));
    }
    return H.get(key);
  };
  // 이어진 것끼리 함께 이룬 속. 속은 그 바닥이 된 것의 것이다
  const shared = (k, g) => {
    if (!POS.has(k)) return null;
    let c = SETS.get(k);
    if (!c || c.rev !== bonds.rev() || c.off.some((i) => POS.has(i)) || !c.S.every(([i, w, f]) => POS.get(i) === w && M.has(i) && formOf(M.get(i)) === f)) {
      const S = [k],
        off = [];
      for (const i of S) for (const j of bonds.of(i)) for (const n of [j.a, j.b]) if (n && !S.includes(n)) (POS.has(n) ? S : off).push(n);
      c = { rev: bonds.rev(), off, S: S.sort((a, b) => a - b).map((i) => [i, POS.get(i), formOf(M.get(i))]), H: new Map() };
      for (const i of S) SETS.set(i, c);
    }
    if (!c.H.has(g)) {
      const h = hollow(
        c.S.flatMap(([i, w, f]) => (f.flows ? [] : f.boxes.map((b) => ({ ...moved(b, w.p, w.q), k: i })))),
        g,
      );
      c.H.set(g, h);
    }
    const h = c.H.get(g);
    if (!h || h.by !== k) return null;
    const w = POS.get(k);
    return { ...h, low: h.low - w.p[1], top: h.top - w.p[1], rim: h.at && spin([-w.q[0], -w.q[1], -w.q[2], w.q[3]], [h.at[0] - w.p[0], h.top - w.p[1], h.at[1] - w.p[2]]) };
  };
  const room = (k, size) => (cave(k, size)?.L ?? 0) - kept(k).reduce((s, o) => (o.at.in === k ? s + bulk(o.k, o.n) : s), 0);
  // 얼마나 좁은 틈으로 빠지나: 가장 얇은 쪽의 크기. 낱낱인 것은 알갱이 하나에, 서로 붙어 틈에 걸치는 너비(2 × 붙은 힘 ÷ 무게. Jenike 1964의 꼴)를 더한 것이다
  const thin = (k) => {
    const o = need(k),
      f = formOf(o),
      all = Math.min(f.hi[0] - f.lo[0], f.hi[1] - f.lo[1], f.hi[2] - f.lo[2]);
    return runs(o) ? Math.min(all, (sizeOf(o) ?? 0) + read.bears(k) * f.hi[1]) : all;
  };
  // 조각 하나의 가장 긴 쪽(m)
  const spanFull = (k) => ((o) => (runs(o) ? (sizeOf(o) ?? 0) : formOf(o).wide))(need(k));
  // 들어가고, 넘어지지 않을 만큼만 삐져나오나. 잠정
  const fits = (k, n, h) => bulk(k, n) <= room(h, thin(k)) + 1e-6 && spanFull(k) <= OUT * formOf(need(h)).wide;
  // 온전한 것은 하나씩만 떼어 간다. 베어 먹던 하나는 그대로 하나다
  const piece = (k, n) => {
    const o = need(k),
      f = (v) => Math.abs(v - Math.round(v)) < 1e-6;
    return formOf(o).flows || n >= o.n - 1e-9 || f(n) || f(o.n - n);
  };
  // 한 사람의 손 앞
  const held1 = (h, t) => handOf(read.at(h, t), formOf(need(h)));
  const read = {
    // 그 속에 더 들어갈 L · 그만큼이 차지하는 L · 담는 속 · 가장 얇은 쪽
    room,
    bulk,
    cave,
    thin,
    // 손과 눈이 드나들 만큼 위로 트인 속이 있나
    open: (k) => (cave(k)?.wide ?? 0) > HAND,
    // 젖은 물을 뺀 무게
    dry: (k) => {
      const o = need(k);
      return lean(o, formOf(o));
    },
    // 그 생김새의 속(0-kernel/stuff.js 의 mix) · 그것이 품은 물 가운데 남은 것(kg) · 싱싱한 것 1kg에 지금 든 물(kg). 머금은 물까지
    mix: mixOf,
    made,
    // 알갱이의 크기(m). 낱낱이 아니면 없다. born 부서지기 앞의
    grain: (k, born) => (born ? grainOf(need(k).kind) : sizeOf(need(k))),
    // 지금 든 물 ÷ 다 불리는 데 드는 물. more 더 부을 물(kg)
    soaked: (k, more = 0) => {
      const o = need(k),
        m = mixOf(o),
        f = formOf(o),
        dry = o.n * f.kg * (1 - (o.s.burnt ?? 0)) * (1 - m.sap);
      return m.drinks > 0 ? (read.own(k) + wetKg(o, f) + more) / (m.drinks * dry) : 0;
    },
    /* 알갱이가 다 불리고도 남은 물(kg) */ spare: (k) => {
      const o = need(k),
        m = mixOf(o),
        f = formOf(o),
        u = o.n * f.kg * (1 - (o.s.burnt ?? 0));
      return Math.max(0, read.own(k) + wetKg(o, f) - m.drinks * u * (1 - m.sap));
    },
    /* 흐르는 끈끈함(Pa·s). 서거나 쌓이는 것이면 없다. 남은 물에 떠 있을 만큼 알갱이가 성겨야 흐른다 */ visc: (k) => {
      const o = need(k),
        m = mixOf(o),
        v = m.visc === undefined ? undefined : slurry(m.visc, 1 - read.fluid(k));
      /* 물이 많아도 살이 가두고 서 있으면 안 흐른다 */ return v === undefined || read.bears(k) >= 1 ? undefined : v;
    },
    /* 다 타고 남는 성분의 몫. 여느 재와 같으면 없다 */ leaves: (k) => {
      const of = made(need(k)) ?? {},
        L = Object.keys(of).filter((n) => truth.stuff[n].ash).sort(),
        all = L.reduce((s, n) => s + of[n], 0),
        q = Object.fromEntries(L.map((n) => [n, of[n] / all]));
      return !L.length || alike(q, made({ kind: truth.ash })) ? undefined : q;
    },
    /* 녹고 어는 줄들(0-kernel/stuff) */ thaws: (k) => {
      const o = need(k),
        f = formOf(o);
      return thaws(mixOf(o), o.n * f.kg * (1 - (o.s.burnt ?? 0)), read.own(k) + wetKg(o, f), o.s.thaw);
    },
    /* 부피 가운데 흐르는 몫: 알갱이가 먹고 남은 안 언 물과, 녹은 밀랍과 기름 */ fluid: (k) => {
      const o = need(k),
        odd = (ice) => (o.s.thaw ? read.thaws(k).reduce((s, q) => s + (q.ice === ice ? q.odd : 0), 0) : 0);
      return Math.min(1, ((Math.max(0, read.spare(k) - odd(true)) + odd(false)) * truth.mats[known.kinds[o.kind].mat].dens) / 1000 / kg(k));
    },
    // 1도 데우는 열(J) · 이것들을 섞으면 { kg, of, s }
    warmth: (k) => warmth(need(k)),
    mixed,
    // 엉긴 힘(Pa). 치대지 않았으면 0
    stands: (k, more, knit) => {
      const o = need(k);
      return stands({ glue: mixOf(o).glue, knit: knit ?? o.s.knit ?? 0, set: o.s.set, s: read.soaked(k, more), d: sizeOf(o) ?? 0, hard: truth.mats[known.kinds[o.kind].mat].hard });
    },
    // 조각끼리 붙은 힘(Pa). 이어진 살은 재질의 지금 세기, 이긴 것은 이겨진 만큼, 젖은 알갱이는 사이의 물이 당기는 만큼, 언 것은 언 만큼이다. 마른 가루와 물은 0이다
    binds: (k) => {
      const o = need(k),
        m = truth.mats[known.kinds[o.kind].mat];
      if (!runs(o) && !o.s.knit) return ((q) => q.hold ?? (m.yarn ? m.yarn.pull * q.left : 0.3 * q.hard))(nowOf(m, o.s));
      return (o.s.knit ? read.stands(k) : 0) + clings(sizeOf(o) ?? 0, o.s.wet ?? 0) + (o.s.thaw < 0 ? frozen(read.thaws(k).reduce((s, q) => s + (q.ice ? q.odd : 0), 0) / kg(k)) : 0);
    },
    // 조각 하나의 양. 알갱이는 하나의 kg이고(물은 0), 온전한 것은 하나다 · n 가운데 그 조각으로 덜어 낼 수 있는 만큼(up 넘치게)
    unit: (k) => unitOf(need(k)),
    apart: (k, n, up) => ((u) => (u > 0 ? u * (up ? Math.ceil(n / u - 1e-6) : Math.floor(n / u + 1e-6)) : n))(unitOf(need(k))),
    span: spanFull,
    // 붙은 힘이 제 무게를 몇 배로 버티나. 1이 넘으면 한 몸이다. 무른 덩이가 퍼지는 셈(0-kernel/mash 의 slump)과 같다
    bears: (k) => {
      const f = formOf(need(k));
      return (2 * read.binds(k)) / (truth.mats[known.kinds[need(k).kind].mat].dens * 9.8 * Math.max(1e-6, f.hi[1] - f.lo[1]));
    },
    // 겉이 버티는 단단함(Pa)
    firm: (k) => {
      const o = need(k),
        K = known.kinds[o.kind];
      /* 붙은 몫은 반죽처럼, 안 붙은 몫은 알갱이처럼 눌린다 */ const glued = o.s.knit ? (o.shape ? 1 : o.s.knit) : 0;
      return glued ? 1 / (glued / Math.max(300, 3 * read.stands(k)) + (1 - glued) / nowOf(truth.mats[K.mat], o.s).hard) : nowOf(truth.mats[K.mat], o.s).hard;
    },
    own: (k) => {
      const o = need(k);
      return o.n * formOf(o).kg * (1 - (o.s.burnt ?? 0)) * mixOf(o).sap * (1 - (o.s.sere ?? 0));
    },
    /* 속에서 빠져나가 비어 있는 자리(kg) */ lost: (k) => {
      const o = need(k);
      return o.n * formOf(o).kg * (1 - (o.s.burnt ?? 0)) * mixOf(o).sap * (o.s.sere ?? 0);
    },
    // 지금 든 성분 { 성분: kg }. 겉에 묻은 물은 뺀다
    holds: (k) => {
      const o = need(k),
        u = o.n * formOf(o).kg * (1 - (o.s.burnt ?? 0));
      return Object.fromEntries(mixOf(o).rows.map(([x, q, n]) => [n, u * x * (q.boils === undefined ? 1 : 1 - (o.s.sere ?? 0))]));
    },
    damp: (k) => {
      const o = need(k),
        f = formOf(o);
      return (read.own(k) + wetKg(o, f)) / (o.n * f.kg);
    },
    // 하나(흐르는 것은 1kg)를 삼키면 { kcal, L 든 물, dose 든 { 성분: kg }, taint 썩은 데서 난 독, left 남아 나오는 kg, kg }
    meal: (o) => {
      const f = formOf(o),
        s = o.s ?? {},
        each = (d) => Object.fromEntries(Object.entries(d).map(([n, v]) => [n, v * f.kg])),
        e = meal(mixOf(o), s, (sizeOf(o) ?? 0) * Math.min(1, truth.mats[known.kinds[o.kind].mat].hard / TEETH));
      return { kg: f.kg, kcal: e.kcal * f.kg, dose: each(e.dose), taint: e.taint * f.kg, meat: e.meat * f.kg, nitrogen: e.nitrogen * f.kg, rest: each(e.rest), left: e.left * f.kg, L: f.kg * (1 - (s.burnt ?? 0)) * (mixOf(o).sap * (1 - (s.sere ?? 0)) + (s.wet ?? 0) * sipOf(o)) };
    },
    // 머금을 수 있는 물(kg). fine 이만큼 더 부서진 뒤에는
    sips: (k, fine) => {
      const o = need(k);
      return sips(fine ? { ...o, s: { ...o.s, fine: (o.s.fine ?? 0) + fine } } : o, formOf(o));
    },
    of: (k) => M.get(k) ?? null,
    all: () => [...M.values()],
    // 둘레보다 뜨거운 것들의 번호
    /* 살이 뜨겁다고 할 만한 것(도) */ hot: (T = 45) => [...M.values()].filter((o) => o.s.heat > T).map((o) => o.k).sort((a, b) => a - b),
    in: (k) => kept(k).filter((o) => o.at.in === k),
    gut: (k) => kept(k).filter((o) => o.at.gut === k),
    // 씹어 삼키면 차지하는 L. n 개(kg)만큼
    lump: (k, n) => (kg(k) / need(k).n / (truth.mats[known.kinds[need(k).kind].mat].dens / 1000)) * n,
    // 배에 찬 L. 다 내려간 것은 배에 없다. 작은 것부터 더한다(번호가 끝자리에 새지 않게)
    fed: (k) =>
      kept(k)
        .filter((o) => o.at.gut === k && !o.at.low)
        .map((o) => read.lump(o.k, o.n) * (1 - (o.s.spent ?? 0)))
        .sort((a, b) => a - b)
        .reduce((s, v) => s + v, 0),
    held: (k) => kept(k).filter((o) => o.at.hand?.includes(k)).sort((a, b) => (a.at.i ?? 0) - (b.at.i ?? 0) || a.k - b.k),
    worn: (k) => kept(k).filter((o) => o.at.worn === k),
    back: (k) => kept(k).filter((o) => o.at.back === k),
    // 딸린 것까지 모두: 손 · 등 · 속 · 걸린 것
    kept,
    // t 초에 어디 있나. 손과 속에 있으면 그것을 지닌 데
    at: (k, t) => {
      const o = need(k),
        a = o.at;
      if (POS.has(k)) return POS.get(k);
      if (a.p) return a.on === undefined ? { p: a.p, q: a.q ?? NOTURN } : up(read.at(a.on, t), a);
      if (a.way) return along(a, t);
      /* 어디를 쥐었는지 아는 것은 쥔 손들을 따라 놓인다 */ if (a.g) return carried(a.g.map(([h, g]) => ({ ...held1(h, t), g })), a.q, a.low);
      if (a.hand?.length > 1) {
        /* 여럿이 쥔 것은 쥔 이들의 가운데에 있다 */ const L = a.hand.map((h) => held1(h, t)),
          p = [0, 1, 2].map((i) => L.reduce((s, x) => s + x.p[i], 0) / L.length);
        return { p, q: L[0].q };
      }
      if (a.hand) return (({ p, q }) => ({ p, q }))(held1(a.hand[0], t));
      const h = holderOf(a)[0],
        w = read.at(h, t),
        f = formOf(need(h)),
        arm = a.back !== undefined ? [0, f.hi[1] * 0.6, -0.2] : [0, (f.lo[1] + f.hi[1]) / 2, 0],
        s = spin(w.q, arm);
      return { p: [w.p[0] + s[0], w.p[1] + s[1], w.p[2] + s[2]], q: w.q };
    },
    // 세계의 점 p 를 그것에서 잰 자리로. k 가 0이면 땅에서 잰 자리
    seat: (k, p, q, t) => {
      if (!k) return { p, ...(q ? { q } : {}) };
      const w = read.at(k, t),
        b = [-w.q[0], -w.q[1], -w.q[2], w.q[3]];
      return { on: k, p: spin(b, [p[0] - w.p[0], p[1] - w.p[1], p[2] - w.p[2]]), q: mul(b, q ?? NOTURN) };
    },
    // 그 위에 놓인 것들(자리의 기준이 이것인 것)
    on: (k) => kept(k).filter((o) => o.at.on === k),
    // 몸의 자세. 모양에 적혀 있다
    pose: (k) => need(k).shape?.[0].pose ?? null,
    // 멈춰 있나: 땅까지 이어 놓여 있나
    still: (k) => POS.has(k),
    // 제 무게를 제 밑으로 보내나: 멈춰 있고, 저를 지닌 것이 깔고 있는 것뿐이다. 아니면 매달린 데로 보낸다(2-from/hangs)
    lies: (k) => POS.has(k) && !HOLD.some((h) => h !== 'on' && M.get(k).at[h] !== undefined),
    // 점 둘레 r 안에 걸친 것. 놓인 것과 가는 중인 것. 손과 속에 든 것은 빼고
    near: (p, r, t = 0) => {
      const S = new Set(),
        L = [];
      for (let i = Math.floor((p[0] - r) / CELL); i <= Math.floor((p[0] + r) / CELL); i++) for (let j = Math.floor((p[2] - r) / CELL); j <= Math.floor((p[2] + r) / CELL); j++) for (const k of GRID.get(i * 4096 + j) ?? []) S.add(k);
      for (const k of ways) S.add(k);
      for (const k of S) {
        const o = M.get(k),
          c = (POS.get(k) ?? along(o.at, t)).p,
          m = r + spanOf(o, POS.get(k)?.q);
        if ((c[0] - p[0]) * (c[0] - p[0]) + (c[2] - p[2]) * (c[2] - p[2]) <= m * m) L.push(o);
      }
      return L.sort((a, b) => a.k - b.k);
    },
    boxes: (k, t) => {
      const w = read.at(k, t),
        f = formOf(need(k)),
        c = BOXES.get(k);
      /* 멈춰 있는 것은 자리와 모양이 그대로인 동안 한 번만 센다 */ if (c && c.w === w && c.f === f) return c.L;
      const L = freeze(f.boxes.map((b) => moved(b, w.p, w.q)));
      if (POS.has(k)) BOXES.set(k, { w, f, L });
      return L;
    },
    form: (k) => formOf(need(k)),
    // 그 몸의 가운데. 둘레의 공기는 여기의 것이다: 밑점은 발바닥이라 바닥의 틈에 들 수 있다
    mid: (k, t) => ((p, f) => [p[0], p[1] + (f.lo[1] + f.hi[1]) / 2, p[2]])(read.at(k, t).p, formOf(need(k))),
    formOf: (kind) => formOf({ kind }),
    kg,
    // 아직 세계에 없는 것 { kind, n, s, of, shape } 의 무게
    weighs: (th) => ((o) => ((f) => lean(o, f) + wetKg(o, f))(formOf(o)))({ n: 1, s: {}, ...th }),
    // 속에 든 것과 지닌 것까지
    load: (k) => {
      /* 작은 것부터 더한다. 번호의 차례로 더하면 끝자리가 번호를 따라 달라지고, 걸음의 빠르기까지 간다 */ return kept(k)
        .map((i) => read.load(i.k) / (i.at.hand?.length || 1))
        .sort((a, b) => a - b)
        .reduce((s, v) => s + v, kg(k));
    },
    total: () => {
      let n = 0;
      for (const k of M.keys()) n += kg(k);
      return n;
    },
    ways: () => [...ways],
    // i 째 뒤로 바뀐 것들의 번호. 너무 오래됐으면 null: 처음부터 다시 센다
    // 흐르는 것 n kg의 부피(m³)
    vol: volOf,
    since: (i) => (i < LOG.from ? null : { ks: LOG.L.slice(i - LOG.from), to: LOG.from + LOG.L.length }),
    end: () => LOG.from + LOG.L.length,
    // 무엇이든 i 째 뒤로 자리가 바뀐 것들. 너무 오래됐으면 null
    last: () => MOVED.from + MOVED.L.length,
    moved: (i) => (i < MOVED.from ? null : { ks: MOVED.L.slice(i - MOVED.from), ats: MOVED.at.slice(i - MOVED.from), to: MOVED.from + MOVED.L.length }),
  };
  /* 새로 놓이는 것은 제 온도의 모습이다: 영하의 물은 얼음이고 뜨거운 밀랍은 녹아 있다. 어떤 모습인지 적혀 있으면 그대로다 */ const fresh = (th) => {
    if (th.s.thaw !== undefined) return th.s;
    const f = formOf(th),
      m = mixOf(th),
      thaw = m.melts.length ? rests(m, th.s.heat, m.sap * (1 - (th.s.sere ?? 0)) + wetKg({ ...th, n: 1 }, f) / f.kg) : 0;
    return thaw ? { ...th.s, thaw } : th.s;
  };
  /* 더한다. 다 빠지고 남은 셈의 끝자리만 없는 것이다. 칸은 거의 다 몫이라 아주 작아도 무거운 것에서는 무게다 */ const add = (was = 0, d) => (Math.abs(was + d) <= 1e-12 * Math.max(Math.abs(was), Math.abs(d)) ? 0 : was + d);
  const doing = {
    // nk 는 나뉠 때 새로 붙는 번호. 떠난 자리에 남은 쪽이 옛 번호를 잇는다. 옮겨 간 것의 번호를 돌려준다
    move: (k, n, from, to, nk, tied) => {
      const o = need(k);
      drop(o);
      if (n >= o.n - 1e-9) return join({ ...o, at: to }, tied);
      const rest = o.n - n;
      put({ ...o, n: rest, s: part(o.s, rest / o.n) });
      return join({ ...o, k: nk, n, at: to, s: part(o.s, n / o.n) }, tied, 1);
    },
    // 상태를 바뀐 만큼 더한다. 0이 된 칸은 지운다. 젖거나 말라 달라진 kg을 돌려준다
    turn: (k, d) => {
      const o = need(k),
        was = kg(k),
        s = { ...o.s };
      let of = o.of;
      for (const j in d) {
        /* 성분이 kg 으로 늘고 준다 */ if (j === 'of') {
          const u = o.n * formOf(o).kg * (1 - (s.burnt ?? 0));
          of = { ...made(o) };
          for (const n in d.of) of[n] = Math.max(0, (of[n] ?? 0) + d.of[n] / u);
          continue;
        }
        if (j === 'work') {
          s.work = { ...s.work };
          for (const w in d.work) {
            const v = add(s.work[w], d.work[w]);
            if (v) s.work[w] = v;
            else delete s.work[w];
          }
          if (!Object.keys(s.work).length) delete s.work;
          continue;
        }
        const v = add(s[j], d[j]);
        /* 온도 0도는 없는 것이 아니다 */ if (v || j === 'heat' || j === 'core') s[j] = v;
        else delete s[j];
      }
      const f = freeze({ ...o, s, ...(of ? { of } : {}) });
      M.set(k, f);
      R.place++;
      return kg(k) - was;
    },
    gain: (th, to, nk, tied) => join({ k: nk, kind: th.kind, n: th.n, at: to, s: fresh({ ...th, s: { ...th.s, heat: th.s?.heat ?? air() } }), ...(th.of ? { of: th.of } : {}), ...(th.shape ? { shape: th.shape } : {}), ...(th.marks ? { marks: th.marks } : {}) }, tied, 1),
    lose: (k, n) => {
      const o = need(k);
      if (n >= o.n - 1e-9) return gone(o);
      drop(o);
      put({ ...o, n: o.n - n, s: part(o.s, (o.n - n) / o.n) });
    },
    // 손에 든 채 한쪽 끝이 땅에 닿아 있다. low 땅에 닿은 점(제 자리에서 잰), 없으면 반듯이 들렸다
    tip: (k, low) => {
      const o = need(k),
        { low: _, ...at } = o.at;
      drop(o);
      put({ ...o, at: low ? { ...at, low } : at });
    },
    // more 모양과 함께 달라지는 것 { n, of, s }. 이겨진 것은 같은 것이고 속과 모양이 달라졌을 뿐이다
    shape: (k, shape, marks, more) => {
      const o = need(k);
      drop(o);
      put({ ...o, ...more, ...(shape ? { shape } : {}), ...(marks ? { marks: { ...o.marks, ...marks } } : {}) });
    },
  };
  return {
    read,
    do: doing,
    // 할 수 있나. 같은 것에 걸린 n 은 제출이 미리 더해 온다. all 은 옮기고 없애는 것을 모두 더한 만큼
    can: {
      // 가는 데가 있고, 제 속이나 제 위가 아니고, 들어갈 만큼이고, 온전한 것을 쪼개지 않나
      move: (k, n, from, to, all = n) => M.has(k) && n > 0 && M.get(k).n >= all - 1e-9 && same(M.get(k).at, from) && !!to && holderOf(to).every((h) => (M.has(h) || to.twig !== undefined) && !inside(h, k) && !eaten(h)) && (to.in === undefined || fits(k, n, to.in)) && (to.gut !== undefined || piece(k, n)),
      turn: (k) => M.has(k),
      gain: (th) => !!known.kinds[th.kind] && th.n > 0,
      lose: (k, n, from) => M.has(k) && n > 0 && M.get(k).n >= n - 1e-9 && (!from || same(M.get(k).at, from)),
      shape: (k) => M.has(k),
      tip: (k) => !!M.get(k)?.at.g,
    },
    rev: (w) => R[w],
    save: () => [...M.values()],
    load: (L) => {
        for (const m of [M, KEPT, GRID, POS, BOXES, ways, FORMS, PILES, SETS]) m.clear();
      for (const o of L) {
        const f = freeze(structuredClone(o));
        M.set(f.k, f);
      }
      for (const o of M.values()) for (const h of holderOf(o.at)) (KEPT.get(h) ?? KEPT.set(h, new Set()).get(h)).add(o.k);
      for (const o of M.values()) if (!POS.has(o.k)) seat(o);
      R.block++;
      R.floor++;
      R.place++;
      LOG.from += LOG.L.length + 1;
      LOG.L = [];
      MOVED.from += MOVED.L.length + 1;
      MOVED.L = [];
      MOVED.at = [];
    },
  };
};
