// 제출. 법칙이 하려는 바꿈을 한꺼번에 받아, 모두 되면 모두 하고 하나라도 안 되면 아무것도 하지 않는다
// 새 번호는 여기서 매긴다: 언제 · 누가 만들었나 · 그 초의 몇째. 앞뒤의 무게를 재어 까닭 없이 달라지면 멈춘다
import { number } from '../../0-kernel/rand.js';
// 같은 것에 걸린 양은 더해서 묻는다. [모듈.함수, 번호가 몇째 인자인가, 양이 몇째 인자인가]
const SUM = { 'things.move': [0, 1], 'things.lose': [0, 1] };
export const make = (own, { strict = true } = {}) => {
  const T = own.time.read,
    seen = new Map(),
    weigh = () => own.things.read.total() + (own.ground?.read.total?.() ?? 0);
  let changed = new Set(),
    MOVES = [],
    out = {},
    at = -1;
  // 이 초에 이 사람이나 이 물건이 만든 몇째인가
  const fresh = (by) => {
    const t = T.now();
    if (t !== at) {
      seen.clear();
      at = t;
    }
    const n = seen.get(by) ?? 0;
    seen.set(by, n + 1);
    return number(t, by, n);
  };
  const split = (s) => {
    const i = s.indexOf('.');
    return [s.slice(0, i), s.slice(i + 1)];
  };
  // ops [[이름, …받는 것], …]. by 만든 쪽(사람의 열쇠나 어미 물건의 번호나 칸)
  const submit = (ops, by = 0, why) => {
    const sums = new Map();
    for (const [f, ...a] of ops) {
      const s = SUM[f];
      if (s) sums.set(a[s[0]], (sums.get(a[s[0]]) ?? 0) + a[s[1]]);
    }
    for (const [f, ...a] of ops) {
      const [m, g] = split(f),
        ask = own[m]?.can[g],
        s = SUM[f],
        b = s ? a.map((v, i) => (i === s[1] ? sums.get(a[s[0]]) : v)) : a;
      if (!own[m]?.do[g]) throw new Error('없는 함수 ' + f);
      if (ask && !ask(...b)) {
        own.ledger?.do.line({ t: T.now(), no: f, a, why });
        if (strict) throw new Error(`거절: ${f} ${JSON.stringify(a)} ${why ?? ''}`);
        return false;
      }
    }
    const before = strict ? weigh() : 0,
      left = new Map(); /* 같은 제출 안에서 앞의 줄이 나눈 뒤, 그 자리에 남은 것의 번호 */
    let outside = 0;
    for (const [f, ...a] of ops) {
      const [m, g] = split(f);
      if (f === 'things.move') {
        const k = left.get(a[0]) ?? a[0];
        left.set(a[0], own.things.do.move(k, a[1], a[2], a[3], fresh(by)) || k);
        MOVES.push({ k: a[0], from: a[2] });
      } else if (f === 'things.gain') {
        const [th, to, how] = a,
          b = own.things.read.total();
        const nk = fresh(by);
        own.things.do.gain(th, to, nk);
        MOVES.push({ k: nk });
        const d = own.things.read.total() - b;
        if (how) {
          out[how] = (out[how] ?? 0) + d;
          outside += d;
        }
      } else if (f === 'things.lose') {
        const [k, n, , how] = a,
          b = own.things.read.total();
        own.things.do.lose(left.get(k) ?? k, n);
        MOVES.push({ k, from: a[2] });
        const d = own.things.read.total() - b;
        if (how) {
          out[how] = (out[how] ?? 0) + d;
          outside += d;
        }
      } else if (f === 'joins.tie') own.joins.do.tie(a[0], fresh(by));
      else own[m].do[g](...a);
      changed.add(m === 'things' ? (g === 'turn' ? 'things.state' : 'things.place') : f);
    }
    if (strict) {
      const d = weigh() - before - outside;
      /* 젖고 마르는 것은 물이 드나드는 것이라 turn 이 따로 적는다 */ if (Math.abs(d) > 1e-6 && !ops.some(([f]) => f === 'things.turn' || f === 'things.shape')) throw new Error(`무게가 ${d}kg 달라졌다: ${JSON.stringify(ops)}`);
    }
    own.ledger?.do.line({ t: T.now(), by, ops, why });
    return true;
  };
  return {
    submit,
    fresh,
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
