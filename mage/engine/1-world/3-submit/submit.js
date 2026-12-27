// 제출. 법칙이 하려는 바꿈을 한꺼번에 받아, 모두 되면 모두 하고 하나라도 안 되면 아무것도 하지 않는다
// 새 번호는 여기서 매긴다: 언제 · 누가 만들었나 · 그 초의 몇째. 앞뒤의 무게를 재어 까닭 없이 달라지면 멈춘다
// 한 초의 몸짓들이 낸 것은 모아 두었다가 함께 받는다(gather → settle). 그동안 읽는 것은 모두 그 초 앞의 세계다
import { number } from '../../0-kernel/rand.js';
// 같은 것에 걸린 양은 더해서 묻는다. [번호가 몇째 인자인가, 양이 몇째 인자인가]
const SUM = { 'things.move': [0, 1], 'things.lose': [0, 1], 'ground.pour': [0, 1] },
  /* 한 제출에 한 번만 */ ONCE = new Set(['joins.untie', 'things.shape']);
export const make = (own, { strict = true } = {}) => {
  const T = own.time.read,
    seen = new Map(),
    /* 무게가 있는 소유자는 모두 total 을 내놓는다 */ weigh = () => Object.values(own).reduce((s, o) => s + (o.read?.total?.() ?? 0), 0);
  let changed = new Set(),
    MOVES = [],
    Q = null /* 모으는 중인 제출들 */,
    out = {},
    at = -1;
  // 이 초에 이 사람이나 이 물건이 만든 몇째인가
  const tied = (k) => own.joins.read.of(k).length > 0;
  const fresh = (by) => {
    const t = T.now();
    if (t !== at) {
      seen.clear();
      at = t;
    }
    const n = seen.get(by) ?? 0;
    seen.set(by, n + 1);
    const k = number(t, by, n);
    /* 저장하고 이은 초에 이미 있는 번호면 그다음 것 */ return own.things.read.of(k) || own.joins.read.get(k) ? fresh(by) : k;
  };
  const split = (s) => {
    const i = s.indexOf('.');
    return [s.slice(0, i), s.slice(i + 1)];
  };
  // ops [[이름, …받는 것], …]. by 만든 쪽(사람의 열쇠나 어미 물건의 번호나 칸)
  // 줄 하나가 앞줄이 옮기거나 만든 것을 가리킬 때는 번호 대신 { of: 몇째 줄 }
  const now = (ops, by, why) => {
    const sums = new Map(),
      once = new Set(),
      refuse = (f, a) => {
        own.ledger?.do.line({ t: T.now(), no: f, a, why });
        if (strict) throw new Error(`거절: ${f} ${JSON.stringify(a)} 지금 ${JSON.stringify(own.things.read.of(a[0])?.at)} ${why ?? ''}`);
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
        b = s ? a.map((v, i) => (i === s[1] ? sums.get(id(f, a)) : v)) : a;
      if (!own[m]?.do[g]) throw new Error('없는 함수 ' + f);
      if (a[0]?.of !== undefined) continue;
      if (ask && !ask(...b)) return refuse(f, a);
      /* 이어진 채로 없어질 수 없다. 같은 제출에서 먼저 푼다 */ if (f === 'things.lose' && a[1] >= own.things.read.of(a[0]).n - 1e-9 && own.joins.read.of(a[0]).some((j) => !once.has('joins.untie' + j.i))) return refuse(f, a);
    }
    const before = strict ? weigh() : 0,
      made = [],
      R = own.things.read;
    let outside = 0;
    const count = (how, d) => {
      outside += d;
      if (how) out[how] = (out[how] ?? 0) + d;
    };
    ops.forEach(([f, ...a], i) => {
      const [m, g] = split(f);
      if (a[0]?.of !== undefined) a[0] = made[a[0].of];
      if (f === 'things.move') {
        made[i] = own.things.do.move(a[0], a[1], a[2], a[3], fresh(by), tied);
        /* to 는 옮겨 간 것의 번호, n 은 옮긴 만큼 */ MOVES.push({ k: a[0], from: a[2], n: a[1], to: made[i] });
        if (made[i] !== a[0]) MOVES.push({ k: made[i] });
      } else if (f === 'things.gain') {
        const [th, to, how] = a,
          b = strict ? R.total() : 0,
          k = (made[i] = own.things.do.gain(th, to, fresh(by), tied)),
          kg = (R.kg(k) / R.of(k).n) * (th.n ?? 1);
        MOVES.push({ k });
        if (strict && Math.abs(R.total() - b - kg) > 1e-6) throw new Error(`${kg}kg이 생겼는데 ${R.total() - b}kg이 달라졌다`);
        if (how) count(how, kg);
      } else if (f === 'things.lose') {
        const [k, n, , how] = a,
          b = strict ? R.total() : 0,
          kg = (R.kg(k) / R.of(k).n) * Math.min(n, R.of(k).n);
        own.things.do.lose(k, n);
        MOVES.push({ k, from: a[2] });
        if (strict && Math.abs(R.total() - b + kg) > 1e-6) throw new Error(`${kg}kg을 없앴는데 ${R.total() - b}kg이 달라졌다`);
        if (how) count(how, -kg);
      } else if (f === 'joins.tie') own.joins.do.tie(a[0], fresh(by));
      else if (f === 'things.turn') count(a[2], own.things.do.turn(a[0], a[1]));
      else {
        own[m].do[g](...a);
        if (f === 'things.shape') MOVES.push({ k: a[0], from: R.of(a[0]).at });
      }
      changed.add(m === 'things' ? (g === 'turn' ? 'things.state' : 'things.place') : m === 'joins' || m === 'ground' ? m : f);
    });
    if (strict) {
      const d = weigh() - before - outside;
      if (Math.abs(d) > 1e-6) throw new Error(`무게가 ${d}kg 달라졌다: ${JSON.stringify(ops)}`);
    }
    own.ledger?.do.line({ t: T.now(), by, ops, why });
    return true;
  };
  // 쥐는 손과 놓는 손. 그 초 뒤에 쥔 손은 앞의 손에서 놓은 손을 빼고 쥔 손을 더한 것이다
  const hands = (L) => {
    const by = new Map();
    for (const { ops, who } of L) for (const [f, k, ...a] of ops) (by.get(k) ?? by.set(k, []).get(k)).push({ f, who, a });
    for (const [k, A] of [...by].sort((x, y) => x[0] - y[0])) {
      const o = own.things.read.of(k),
        was = o.at.hand ?? [],
        i = T.now(),
        /* 누구에게만 놓는 손(건네기): 그 사람이 쥔 만큼에서만 손을 뗀다 */ pass = A.filter((x) => x.f === 'things.let' && x.a[3] !== undefined),
        off = A.filter((x) => x.f === 'things.let' && x.a[3] === undefined),
        gone = new Set(off.map((x) => x.a[0])),
        stay = was.filter((h) => !gone.has(h)),
        on = A.filter((x) => x.f === 'things.grip').sort((x, y) => x.a[1][0] - y.a[1][0]);
      const left = (H) => new Set(pass.filter((x) => H.includes(x.a[3])).map((x) => x.a[0])),
        uni = (H) => [...new Set([...stay, ...H])].filter((h) => !left(H).has(h)).sort((x, y) => x - y);
      /* 놓는 것이 일부면 그만큼만 떠난다 */ const part = off.length === 1 && was.length === 1 && off[0].a[2] !== undefined && off[0].a[2] < o.n;
      if (part && !on.length) {
        now([['things.move', k, off[0].a[2], o.at, off[0].a[1]]], off[0].who, 'let');
        continue;
      }
      const whole = on.filter((x) => x.a[0] >= o.n - 1e-9),
        ops = on.filter((x) => x.a[0] < o.n - 1e-9).map((x) => ['things.move', k, x.a[0], o.at, { hand: uni(x.a[1]), i }]);
      const H = uni(whole.flatMap((x) => x.a[1])),
        rest = o.n - ops.reduce((s, x) => s + x[2], 0);
      if (rest > 1e-9) {
        if (H.length && (whole.length || gone.size)) ops.push(['things.move', k, rest, o.at, { hand: H, i: whole.length && !was.length ? i : (o.at.i ?? i) }]);
        else if (!H.length && gone.size) ops.push(['things.move', k, rest, o.at, off[0].a[1]]);
      }
      if (ops.length) now(ops, k, 'hands');
    }
  };
  const isHand = ([f]) => f === 'things.grip' || f === 'things.let';
  const submit = (ops, by = 0, why) => {
    if (Q) {
      Q.push({ ops, by, why });
      return true;
    }
    const h = ops.filter(isHand),
      o = ops.filter((x) => !isHand(x));
    if (h.length) hands([{ ops: h, who: by }]);
    return !o.length || now(o, by, why);
  };
  // 일부를 떼어 가는 것이 먼저, 남은 것을 옮기는 것이 뒤
  const rank = (ops) => (ops.some(([f, k, n]) => f === 'ground.pour' || (SUM[f] && n < own.things.read.of(k).n - 1e-9)) ? 0 : 1);
  return {
    submit,
    fresh,
    gather: () => {
      Q = [];
    },
    settle: () => {
      const L = Q;
      Q = null;
      /* 낸 차례가 아니라 내용의 차례로 */ const plain = L.map((x) => ({ ...x, ops: x.ops.filter((o) => !isHand(o)) }))
        .filter((x) => x.ops.length)
        .map((x) => ({ ...x, r: rank(x.ops), s: JSON.stringify([x.by, x.ops]) }))
        .sort((a, b) => a.r - b.r || (a.s < b.s ? -1 : a.s > b.s ? 1 : 0));
      const H = L.map((x) => ({ who: x.by, ops: x.ops.filter(isHand) })).filter((x) => x.ops.length);
      for (const x of plain.filter((x) => x.r === 0)) now(x.ops, x.by, x.why);
      if (H.length) hands(H);
      for (const x of plain.filter((x) => x.r === 1)) now(x.ops, x.by, x.why);
    },
    // 지난번에 물은 뒤로 바뀐 것의 이름. 진행이 「바뀌면 불리는 법칙」을 부를 때 쓴다
    changed: () => {
      const c = changed;
      changed = new Set();
      return c;
    },
    // 지난번에 물은 뒤로 자리가 바뀐 것들 [{ k, from }]
    moves: () => {
      const L = MOVES;
      MOVES = [];
      return L;
    },
    // 까닭마다 드나든 kg
    outside: () => out,
  };
};
