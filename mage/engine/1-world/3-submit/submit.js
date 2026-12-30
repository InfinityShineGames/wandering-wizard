// 제출. 법칙이 하려는 바꿈을 한꺼번에 받아, 모두 되면 모두 하고 하나라도 안 되면 아무것도 하지 않는다
// 새 번호는 여기서 매긴다: 언제 · 누가 만들었나 · 그 초의 몇째. 앞뒤의 무게를 재어 까닭 없이 달라지면 멈춘다
// 한 초의 몸짓들이 낸 것은 모아 두었다가 함께 받는다(gather → settle). 그동안 읽는 것은 모두 그 초 앞의 세계다
import { number } from '../../0-kernel/rand.js';
import { mul } from '../../0-kernel/shape.js';
import { bearersOf, holderOf } from '../1-own/things.js';
// 같은 것에 걸린 양은 더해서 묻는다. [번호가 몇째 인자인가, 양이 몇째 인자인가]
const SUM = { 'things.move': [0, 1], 'things.lose': [0, 1], 'ground.pour': [0, 1] },
  /* 한 제출에 한 번만 */ ONCE = new Set(['joins.untie', 'things.shape']);
// air 마른 물이 나간 까닭의 이름, rises(kg, p) 그 물을 받는 공기
export const make = (own, { strict = true, air, rises } = {}) => {
  const T = own.time.read,
    seen = new Map(),
    /* 무게가 있는 소유자는 모두 total 을 내놓는다 */ weigh = () => Object.values(own).reduce((s, o) => s + (o.read?.total?.() ?? 0), 0);
  let changed = new Map() /* 바뀐 것의 이름 → 번호나 칸들 */,
    MOVES = [],
    Q = null /* 모으는 중인 제출들 */,
    out = {},
    at = -1;
  // 이 초에 이 사람이나 이 물건이 만든 몇째인가
  const tied = (k) => own.joins.read.of(k).length > 0 || (own.things.read.of(k)?.at.hung !== undefined && own.joins.read.of(own.things.read.of(k).at.hung).some((j) => j.by.k === k)),
    /* 번호를 매기는 소유자들 */ NUM = [own.things.read.of, ...Object.values(own).filter((o) => o.fresh).map((o) => o.read.get)];
  const fresh = (by) => {
    const t = T.now();
    if (t !== at) {
      seen.clear();
      at = t;
    }
    const n = seen.get(by) ?? 0;
    seen.set(by, n + 1);
    const k = number(t, by, n);
    /* 저장하고 이은 초에 이미 있는 번호면 그다음 것 */ return NUM.some((f) => f(k)) ? fresh(by) : k;
  };
  const refs = (j) => !!j?.by && [j.a, j.b, j.by.k].some((v) => v?.of !== undefined),
    real = (v, made) => (v?.of !== undefined ? made[v.of] : v);
  const split = (s) => {
    const i = s.indexOf('.');
    return [s.slice(0, i), s.slice(i + 1)];
  };
  // 받치거나 담고 있던 것이 세계에서 없어지거나 몸속으로 간다. 그 위와 그 속의 것은 있던 데에 남고, 옮겨진 것으로 적혀 떨어짐이 불린다
  const shed = (k, inside) => {
    const R = own.things.read;
    for (const c of R.kept(k)) {
      if (c.at.on !== k && !inside) continue;
      const w = R.at(c.k, T.now());
      own.things.do.move(c.k, c.n, c.at, { p: w.p, q: w.q });
      MOVES.push({ k: c.k, from: { p: w.p } });
    }
  };
  // ops [[이름, …받는 것], …]. by 만든 쪽(사람의 열쇠나 어미 물건의 번호나 칸)
  // 줄 하나가 앞줄이 옮기거나 만든 것을 가리킬 때는 번호 대신 { of: 몇째 줄 }
  // late 는 모아 둔 것을 받는 중이라는 뜻이다. 그 초의 다른 이가 먼저 바꾼 것이면 잘못이 아니라 늦은 것이다
  const now = (ops, by, why, late) => {
    const sums = new Map(),
      once = new Set(),
      refuse = (f, a) => {
        own.ledger?.do.line({ t: T.now(), no: f, a, why });
        if (strict && !late) throw new Error(`거절: ${f} ${JSON.stringify(a)} 지금 ${JSON.stringify(own.things.read.of(a[0])?.at)} ${why ?? ''}`);
        return false;
      },
      id = (f, a) => f.slice(0, f.indexOf('.')) + a[0];
    for (const [f, ...a] of ops) {
      const s = SUM[f];
      if (s) sums.set(id(f, a), (sums.get(id(f, a)) ?? 0) + a[s[1]]);
      if (ONCE.has(f)) {
        if (once.has(f + a[0])) return refuse(f, a);
        once.add(f + a[0]);
      }
    }
    for (const [f, ...a] of ops) {
      const [m, g] = split(f),
        ask = own[m]?.can[g],
        s = SUM[f],
        all = s && sums.get(id(f, a)),
        /* 옮기는 것은 그 데로 가는 만큼이 들어갈 자리를 묻고, 있는 양은 거기서 빠지는 모두로 묻는다 */ b = f === 'things.move' ? [a[0], a[3]?.in === undefined ? a[1] : ops.reduce((n, q) => (q[0] === f && q[1] === a[0] && q[4]?.in === a[3].in ? n + q[2] : n), 0), a[2], a[3], all] : s ? a.map((v, i) => (i === s[1] ? all : v)) : a;
      if (!own[m]?.do[g]) throw new Error('없는 함수 ' + f);
      if (typeof a[0]?.of === 'number' || refs(a[0])) continue;
      if (ask && !ask(...b)) return refuse(f, a);
      /* 이어진 채로 없어질 수 없다. 같은 제출에서 먼저 푼다 */ if (f === 'things.lose' && a[1] >= own.things.read.of(a[0]).n - 1e-9 && own.joins.read.of(a[0]).some((j) => !once.has('joins.untie' + j.i))) return refuse(f, a);
    }
    const before = strict ? weigh() : 0,
      made = [],
      R = own.things.read;
    let outside = 0;
    /* 이것들이 함께 kg 만큼 무거워졌다. 담겨서든 젖어서든 같다. 무엇을 누르는지는 묻는 쪽이 따라간다 */ const heavier = (K, kg) => {
        if (!kg || !K.length) return;
        const L = changed.get('things.load') ?? changed.set('things.load', []).get('things.load');
        for (const k of K) L.push([k, kg / K.length]);
      },
      laden = (at, kg) => heavier(bearersOf(at), kg);
    const place = (k, how) => (how && how === air ? R.at(k, T.now()).p : null);
    const count = (how, d, p) => {
      outside += d;
      if (how) out[how] = (out[how] ?? 0) + d;
      /* 마른 물은 거기 공기가 받는다 */ if (how && how === air) rises?.(-d, p);
    };
    ops.forEach(([f, ...a], i) => {
      const [m, g] = split(f);
      if (typeof a[0]?.of === 'number') a[0] = made[a[0].of];
      /* 이어짐은 양쪽과 끈이 모두 앞줄의 것일 수 있다 */ if (refs(a[0])) a[0] = { ...a[0], a: real(a[0].a, made), b: real(a[0].b, made), by: { ...a[0].by, ...(a[0].by.k !== undefined ? { k: real(a[0].by.k, made) } : {}) } };
      if (f === 'things.move') {
        if (a[3].gut !== undefined && a[1] >= R.of(a[0]).n - 1e-9) shed(a[0]);
        const o = R.of(a[0]),
          kg = bearersOf(o.at).length || bearersOf(a[3]).length ? (a[1] >= o.n - 1e-9 ? R.load(o.k) : (R.kg(o.k) * a[1]) / o.n) : 0;
        laden(o.at, -kg);
        laden(a[3], kg);
        made[i] = own.things.do.move(a[0], a[1], a[2], a[3], fresh(by), tied);
        /* to 는 옮겨 간 것의 번호, n 은 옮긴 만큼 */ MOVES.push({ k: a[0], from: a[2], n: a[1], to: made[i] });
        if (made[i] !== a[0]) MOVES.push({ k: made[i] });
      } else if (f === 'things.gain') {
        const [th, to, how] = a,
          b = strict ? R.total() : 0,
          /* 거기 있던 것과 섞이면 섞인 뒤의 무게는 둘의 가운데다. 생긴 것은 생긴 것으로 잰다 */ kg = R.weighs(th),
          k = (made[i] = own.things.do.gain(th, to, fresh(by), tied));
        MOVES.push({ k });
        laden(to, kg);
        if (strict && Math.abs(R.total() - b - kg) > 1e-6) throw new Error(`${kg}kg이 생겼는데 ${R.total() - b}kg이 달라졌다`);
        if (how) count(how, kg);
      } else if (f === 'things.lose') {
        const [k, n, , how] = a;
        if (n >= R.of(k).n - 1e-9) shed(k, 1);
        const b = strict ? R.total() : 0,
          kg = (R.kg(k) / R.of(k).n) * Math.min(n, R.of(k).n),
          like = R.of(k).kind,
          flows = R.form(k).flows,
          p = place(k, how);
        own.things.do.lose(k, n);
        laden(a[2], -kg);
        /* 없어진 것이 무엇이었는지는 받치던 것이 알아야 한다 */ MOVES.push({ k, from: a[2], like, flows, kg });
        if (strict && Math.abs(R.total() - b + kg) > 1e-6) throw new Error(`${kg}kg을 없앴는데 ${R.total() - b}kg이 달라졌다`);
        if (how) count(how, -kg, p);
      } else if (own[m].fresh?.includes(g)) {
        /* 바뀐 것으로 알리는 것은 새로 받은 번호다 */ const n = fresh(by);
        made[i] = own[m].do[g](a[0], n) ?? n;
      }
      else if (f === 'things.turn') {
        const d = own.things.do.turn(a[0], a[1]);
        heavier([a[0]], d);
        /* 까닭이 있으면 바깥과 드나든 것이고, 없으면 같은 제출 안에서 짝이 맞아야 한다 */ if (a[2]) count(a[2], d, place(a[0], a[2]));
      }
      else {
        /* 소유자가 제 안에서 돌린 계산이 바깥과 드나든 것을 { 까닭: kg }로 돌려주면 그대로 센다 */ const r = own[m].do[g](...a);
        if (r && typeof r === 'object') for (const how in r) if (r[how]) count(how, r[how]);
        if (f === 'things.shape') MOVES.push({ k: a[0], from: R.of(a[0]).at });
      }
      const name = m === 'things' ? (g === 'turn' ? 'things.state' : 'things.place') : m === 'joins' || m === 'ground' ? m : f;
      const L = changed.get(name) ?? changed.set(name, []).get(name),
        n = made[i] ?? a[0];
      /* 소유자가 제 안에서 온통 센 것에는 번호가 없다 */ if (typeof n !== 'object') L.push(n);
    });
    if (strict) {
      const d = weigh() - before - outside;
      if (Math.abs(d) > 1e-6) throw new Error(`무게가 ${d}kg 달라졌다: ${JSON.stringify(ops)}`);
    }
    own.ledger?.do.line({ t: T.now(), by, ops, why });
    return true;
  };
  // 긴 것은 어디를 쥐었는지도 함께 간다: 손마다 제 자리에서 잰 점과, 첫 손에서 잰 방향. 쥐기에 점이 딸려 왔을 때만
  const where = (o, H, on) => {
    const G = Object.fromEntries([...(o.at.g ?? []), ...on.flatMap((x) => Object.entries(x.a[2] ?? {}).map(([h, p]) => [+h, p]))]),
      g = H.filter((h) => G[h]).map((h) => [h, G[h]]);
    if (!g.length || g.length < H.length) return {};
    const R = own.things.read,
      a = R.at(g[0][0], T.now()).q;
    return { g, q: mul([-a[0], -a[1], -a[2], a[3]], R.at(o.k, T.now()).q) };
  };
  // 쥐는 손과 놓는 손. 그 초 뒤에 쥔 손은 앞의 손에서 놓은 손을 빼고 쥔 손을 더한 것이다. 못 쥔 이들의 이름을 돌려준다
  const hands = (L, late) => {
    const by = new Map(),
      no = [];
    /* 서로를 쥐거나 서로에게 담기면 아무도 딛고 설 데가 없다. 쥐는 이와 담는 것을 따라가다 저에게 돌아오는 것은 모두 안 된다 */ const holds = new Map(),
      add = (k, h) => (holds.get(k) ?? holds.set(k, []).get(k)).push(h);
    for (const { ops } of L)
      for (const [f, k, , x] of ops)
        if (f === 'things.grip') for (const h of x) add(k, h);
        else if (x) for (const h of holderOf(x)) add(k, h);
    const round = (k, h, seen = new Set()) => {
      if (h === k) return true;
      if (seen.has(h)) return false;
      seen.add(h);
      const o = own.things.read.of(h);
      return [...(holds.get(h) ?? []), ...(o ? holderOf(o.at) : [])].some((x) => round(k, x, seen));
    };
    for (const { ops, who } of L)
      for (const [f, k, ...a] of ops) {
        /* 무엇에 이어진 것은 손에 들리지 않는다 */ if (f === 'things.grip' && (tied(k) || a[1].some((h) => round(k, h)))) no.push(...a[1]);
        else if (f === 'things.let' && a[1] && holderOf(a[1]).some((h) => round(k, h))) no.push(a[0]);
        else (by.get(k) ?? by.set(k, []).get(k)).push({ f, who, a });
      }
    for (const [k, A] of [...by].sort((x, y) => x[0] - y[0])) {
      const o = own.things.read.of(k);
      /* 그 초에 남이 다 먹었거나 벌써 몸속에 있다. 놓는 이는 놓을 것이 없고, 쥐려던 이는 빈손이다 */ if (!o || o.at.gut !== undefined) {
        for (const x of A) if (x.f === 'things.grip') no.push(...x.a[1]);
        continue;
      }
      const was = o.at.hand ?? [],
        i = T.now(),
        /* 누구에게만 놓는 손(건네기): 그 사람이 쥔 만큼에서만 손을 뗀다 */ pass = A.filter((x) => x.f === 'things.let' && x.a[3] !== undefined),
        off = A.filter((x) => x.f === 'things.let' && x.a[3] === undefined).sort((x, y) => x.a[0] - y.a[0]),
        /* 혼자 쥔 것은 일부만 내려놓을 수 있다 */ part = off.filter((x) => was.length === 1 && x.a[2] !== undefined && x.a[2] < o.n - 1e-9),
        full = off.filter((x) => !part.includes(x)),
        gone = new Set(full.map((x) => x.a[0])),
        stay = was.filter((h) => !gone.has(h)),
        on = A.filter((x) => x.f === 'things.grip').sort((x, y) => x.a[1][0] - y.a[1][0]);
      const left = (H) => new Set(pass.filter((x) => H.includes(x.a[3])).map((x) => x.a[0])),
        uni = (H) => [...new Set([...stay, ...H])].filter((h) => !left(H).has(h)).sort((x, y) => x - y),
        ops = [];
      let rest = o.n;
      for (const x of part) {
        ops.push(['things.move', k, x.a[2], o.at, x.a[1]]);
        rest -= x.a[2];
      }
      const whole = on.filter((x) => x.a[0] >= rest - 1e-9);
      for (const x of on) {
        if (whole.includes(x)) continue;
        const n = Math.min(x.a[0], rest);
        if (n <= 1e-9) no.push(...x.a[1]);
        else ops.push(['things.move', k, n, o.at, { hand: uni(x.a[1]), i, ...where(o, uni(x.a[1]), [x]) }]);
        rest -= n;
      }
      const H = uni(whole.flatMap((x) => x.a[1]));
      if (rest > 1e-9) {
        if (H.length && (whole.length || gone.size)) ops.push(['things.move', k, rest, o.at, { hand: H, i: whole.length && !was.length ? i : (o.at.i ?? i), ...where(o, H, whole) }]);
        else if (!H.length && gone.size) {
          /* 마지막 손들이 저마다 다른 데로 놓으면 어디로도 못 간다. 있던 데에서 떨어진다 */ const w = own.things.read.at(k, i),
            one = full.every((x) => JSON.stringify(x.a[1]) === JSON.stringify(full[0].a[1]));
          ops.push(['things.move', k, rest, o.at, one ? full[0].a[1] : { p: w.p, q: w.q }]);
        }
      }
      if (ops.length && !now(ops, k, 'hands', late)) {
        for (const x of on) no.push(...x.a[1]);
        for (const x of off) no.push(x.a[0]);
      }
    }
    return no;
  };
  const isHand = ([f]) => f === 'things.grip' || f === 'things.let';
  // 낸 때의 세계에서 될 일인가. 모으는 동안에도 법칙의 잘못은 바로 드러나게 한다
  const fine = (ops) => ops.every(([f, ...a]) => typeof a[0]?.of === 'number' || refs(a[0]) || (([m, g]) => !own[m]?.can[g] || own[m].can[g](...a))(split(f)));
  const submit = (ops, by = 0, why) => {
    const h = ops.filter(isHand),
      o = ops.filter((x) => !isHand(x));
    if (Q) {
      /* 될 수 없는 것을 냈으면 그 자리에서 말한다 */ if (!fine(o)) return now(o, by, why);
      Q.push({ ops, by, why });
      return true;
    }
    if (h.length) hands([{ ops: h, who: by }]);
    return !o.length || now(o, by, why);
  };
  // 일부를 떼어 가는 것이 먼저, 남은 것을 통째로 옮기는 것이 그다음, 손이 마지막이다. 손은 그 초 뒤에 거기 남은 것을 쥐고 놓는다
  const rank = (ops) => (ops.some(([f, k, n]) => f === 'ground.pour' || (SUM[f] && n < own.things.read.of(k).n - 1e-9)) ? 0 : 1);
  return {
    submit,
    fresh,
    gather: () => {
      Q = [];
    },
    // 모아 둔 것을 함께 받는다. 그 초의 다른 이에게 밀려 안 된 이들을 돌려준다
    settle: () => {
      const L = Q,
        no = new Set();
      Q = null;
      /* 낸 차례가 아니라 내용의 차례로 */ const plain = L.map((x) => ({ ...x, ops: x.ops.filter((o) => !isHand(o)) }))
        .filter((x) => x.ops.length)
        .map((x) => ({ ...x, r: rank(x.ops), s: JSON.stringify([x.by, x.ops]) }))
        .sort((a, b) => a.r - b.r || (a.s < b.s ? -1 : a.s > b.s ? 1 : 0));
      const H = L.map((x) => ({ who: x.by, ops: x.ops.filter(isHand) })).filter((x) => x.ops.length);
      for (const x of plain) if (!now(x.ops, x.by, x.why, 1)) no.add(x.by);
      if (H.length) for (const k of hands(H, 1)) no.add(k);
      return no;
    },
    // 지난번에 물은 뒤로 바뀐 것 Map(이름 → [번호나 칸]). 진행이 「바뀌면 불리는 법칙」을 부를 때 쓴다
    changed: () => {
      const c = changed;
      changed = new Map();
      return c;
    },
    // 지난번에 물은 뒤로 자리가 바뀐 것들 [{ k, from }]
    moves: () => {
      const L = MOVES;
      MOVES = [];
      return L;
    },
    // 세계가 막 섰다: 놓인 것은 모두 이제 막 놓인 것이다. 받치는 것이 있는지 법칙이 한 번 본다
    placed: (ks) => {
      changed.set('things.place', [...(changed.get('things.place') ?? []), ...ks]);
      for (const k of ks) MOVES.push({ k });
    },
    // 까닭마다 드나든 kg
    outside: () => out,
  };
};
