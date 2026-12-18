// 데이터의 식 — 글자 식을 한 번 파싱한 트리로 두고, 이름 붙은 값으로 계산한다.
// Rust 엔진(crates/0-base/expr)도 같은 문법 · 같은 계산 규칙을 따른다. 문법을 바꾸면 docs/EXPR.md와 두 구현을 함께 고친다.
//   수: 12 · 0.25        글자: 'fire' "fire"        이름: lv · day · purse …(값을 줄 때 없으면 오류)
//   연산(우선순위 낮은 것부터): || · && · == != · < <= > >= · + - · * / % · 단항 - !
//   함수: min(a,b,…) max(a,b,…) floor(x) ceil(x) round(x) abs(x) pow(a,b) if(c,a,b)
//   참거짓은 수로 다룬다: 참 1, 거짓 0. 0이 아닌 수는 참. round는 0.5를 위로(Math.round와 같게).
const FN = {
  min: (...a) => Math.min(...a), max: (...a) => Math.max(...a), floor: Math.floor, ceil: Math.ceil,
  round: (x) => Math.floor(x + 0.5), abs: Math.abs, pow: Math.pow,
};
const ARITY = { min: [1, 99], max: [1, 99], floor: [1, 1], ceil: [1, 1], round: [1, 1], abs: [1, 1], pow: [2, 2], if: [3, 3] };

function tokenize(src) {
  const out = []; let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === ' ' || c === '\t' || c === '\n') { i++; continue; }
    if (/[0-9.]/.test(c)) { let j = i; while (j < src.length && /[0-9.]/.test(src[j])) j++; const v = Number(src.slice(i, j)); if (Number.isNaN(v)) throw new Error(`수가 아님: ${src.slice(i, j)}`); out.push({ t: 'num', v }); i = j; continue; }
    if (/[A-Za-z_]/.test(c)) { let j = i; while (j < src.length && /[A-Za-z0-9_]/.test(src[j])) j++; out.push({ t: 'id', v: src.slice(i, j) }); i = j; continue; }
    if (c === "'" || c === '"') { const j = src.indexOf(c, i + 1); if (j < 0) throw new Error('글자가 닫히지 않음'); out.push({ t: 'str', v: src.slice(i + 1, j) }); i = j + 1; continue; }
    const two = src.slice(i, i + 2);
    if (['||', '&&', '==', '!=', '<=', '>='].includes(two)) { out.push({ t: 'op', v: two }); i += 2; continue; }
    if ('+-*/%<>!(),'.includes(c)) { out.push({ t: 'op', v: c }); i++; continue; }
    throw new Error(`모르는 글자: ${c}`);
  }
  return out;
}
const LEVELS = [['||'], ['&&'], ['==', '!='], ['<', '<=', '>', '>='], ['+', '-'], ['*', '/', '%']];

/** 글자 식 → 트리. 틀리면 Error(까닭). */
export function parse(src) {
  if (typeof src === 'number') return { k: 'num', v: src };
  const tk = tokenize(String(src)); let p = 0;
  const peek = () => tk[p], eat = (v) => { const x = tk[p]; if (!x || x.v !== v) throw new Error(`'${v}'가 있어야 함`); p++; };
  const bin = (lv) => {
    if (lv >= LEVELS.length) return unary();
    let l = bin(lv + 1);
    while (peek() && peek().t === 'op' && LEVELS[lv].includes(peek().v)) { const op = tk[p++].v; l = { k: 'bin', op, l, r: bin(lv + 1) }; }
    return l;
  };
  const unary = () => { const x = peek(); if (x && x.t === 'op' && (x.v === '-' || x.v === '!')) { p++; return { k: 'un', op: x.v, e: unary() }; } return atom(); };
  const atom = () => {
    const x = tk[p++]; if (!x) throw new Error('식이 끝남');
    if (x.t === 'num') return { k: 'num', v: x.v };
    if (x.t === 'str') return { k: 'str', v: x.v };
    if (x.t === 'op' && x.v === '(') { const e = bin(0); eat(')'); return e; }
    if (x.t === 'id') {
      if (peek() && peek().v === '(') {
        if (!ARITY[x.v]) throw new Error(`모르는 함수: ${x.v}`);
        p++; const args = []; if (peek() && peek().v !== ')') { args.push(bin(0)); while (peek() && peek().v === ',') { p++; args.push(bin(0)); } } eat(')');
        const [a, b] = ARITY[x.v]; if (args.length < a || args.length > b) throw new Error(`${x.v}의 인수 수가 맞지 않음`);
        return { k: 'call', f: x.v, args };
      }
      if (x.v === 'true') return { k: 'num', v: 1 }; if (x.v === 'false') return { k: 'num', v: 0 };
      return { k: 'var', n: x.v };
    }
    throw new Error(`여기에 올 수 없음: ${x.v}`);
  };
  const e = bin(0); if (p < tk.length) throw new Error(`남은 글자: ${tk[p].v}`); return e;
}
/** 트리가 읽는 이름들(세울 때 검사용). */
export function names(e, out = new Set()) {
  if (e.k === 'var') out.add(e.n); else if (e.k === 'bin') { names(e.l, out); names(e.r, out); } else if (e.k === 'un') names(e.e, out); else if (e.k === 'call') e.args.forEach((a) => names(a, out));
  return out;
}
const truth = (v) => (typeof v === 'string' ? v.length > 0 : v !== 0);
/** 트리를 값 env로 계산한다. env에 없는 이름은 오류. 결과는 수(비교 · 논리는 1/0) 또는 글자. */
export function evaluate(e, env) {
  switch (e.k) {
    case 'num': case 'str': return e.v;
    case 'var': { if (!(e.n in env)) throw new Error(`식이 읽는 값이 없음: ${e.n}`); const v = env[e.n]; return typeof v === 'boolean' ? (v ? 1 : 0) : v; }
    case 'un': { const v = evaluate(e.e, env); return e.op === '-' ? -v : truth(v) ? 0 : 1; }
    case 'call': {
      if (e.f === 'if') return truth(evaluate(e.args[0], env)) ? evaluate(e.args[1], env) : evaluate(e.args[2], env);
      return FN[e.f](...e.args.map((a) => evaluate(a, env)));
    }
    case 'bin': {
      if (e.op === '&&') return truth(evaluate(e.l, env)) && truth(evaluate(e.r, env)) ? 1 : 0;
      if (e.op === '||') return truth(evaluate(e.l, env)) || truth(evaluate(e.r, env)) ? 1 : 0;
      const a = evaluate(e.l, env), b = evaluate(e.r, env);
      switch (e.op) {
        case '+': return a + b; case '-': return a - b; case '*': return a * b; case '/': return a / b; case '%': return a % b;
        case '==': return a === b ? 1 : 0; case '!=': return a !== b ? 1 : 0;
        case '<': return a < b ? 1 : 0; case '<=': return a <= b ? 1 : 0; case '>': return a > b ? 1 : 0; case '>=': return a >= b ? 1 : 0;
      }
    }
  }
  throw new Error('모르는 트리');
}
/** 자주 쓰는 꼴: 글자 식을 받아 env → 값 함수로. */
export function compile(src) { const t = parse(src); const f = (env) => evaluate(t, env); f.tree = t; f.names = names(t); f.src = src; return f; }
