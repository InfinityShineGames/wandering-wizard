// 표시가 닿는 데를 센다. 줄의 글자가 아니라 코드의 뜻을 따라간다(사용자 2026-12-30 15:56 「이걸 하드코딩없이 어떻게 해결했어?」)
// 표시(흐름 · 달림 · 걸림 …)나 산 것인지 · 물건 이름 · 자세를 읽어 그 답을 내는 함수를 부르고, 그 답으로 가르면 그 줄도 갈리는 줄이다. 부름을 끝까지 따라가므로 함수로 모으거나 이름을 새로 지어도 수가 안 준다
//   node tools/reach.mjs [커밋]                 무리마다 그 답을 내는 함수와 부르는 데
// 셈: 갈리는 줄 = 글자로 세던 줄 + 답을 받아 가르는 줄 - 답을 내는 함수마다 한 줄. 한 줄을 빼는 것은 함수로 옮긴 것만으로는 늘지도 줄지도 않게 하려는 것이다(네 군데의 조건을 함수 하나로 모으면 1 + 4 - 1 = 4)
// 답이라고 보는 것: 읽은 것 그대로 · 그것으로 만든 참거짓과 비교 · 「가르면 빈 것이나 정해진 값」(visc 처럼 흐르면 수, 아니면 없음) · 그것으로 골라낸 목록. 두 쪽이 다 계산한 값이면 답으로 안 본다
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { sources } from './big.mjs';
let ACORN;
/* node 안에 든 읽는 이를 쓴다. 없으면 세지 않고 넘어가지 않고 선다 */ export const parse = (s) => {
  if (!ACORN) {
    const src = process.binding('natives')['internal/deps/acorn/acorn/dist/acorn'];
    if (!src) throw new Error('이 node 에는 코드를 읽는 이(acorn)가 없다. 갈리는 줄을 못 센다');
    const m = { exports: {} };
    new Function('exports', 'module', 'define', src)(m.exports, m, undefined);
    ACORN = m.exports;
  }
  return ACORN.parse(s, { ecmaVersion: 'latest', sourceType: 'module', locations: true, allowHashBang: true });
};
const FN = /Function/,
  /* 목록이 본디 가진 함수. 이름만으로는 우리 함수로 안 친다 */ BUILT = new Set('map flatMap filter some every find findIndex findLast findLastIndex includes indexOf get set has add delete push pop shift unshift slice splice sort join concat reduce forEach keys values entries at fill flat reverse call apply bind toString trim split replace match test next then has size max min'.split(' ')),
  SIFT = new Set(['filter', 'find', 'findLast', 'flatMap']),
  ASK = new Set(['some', 'every', 'filter', 'find', 'findIndex', 'findLast', 'findLastIndex']),
  POSE = new Set(['lie', 'sit', 'stand', 'crawl', 'kneel']),
  MARKS = new Set(['flows', 'soft', 'drapes', 'opens', 'mill', 'dull', 'ply', 'twig', 'hung']);
/* 무리마다 표시를 바로 읽는 것 */ const prop = (n) => (n.type === 'MemberExpression' ? (n.computed ? (n.property.type === 'Literal' ? n.property.value : null) : n.property.name) : null),
  SEED = {
    표시: (n) => MARKS.has(prop(n)),
    '산 것인지': (n) => prop(n) === 'alive' || (n.type === 'CallExpression' && prop(n.callee) === 'of' && (prop(n.callee.object) ?? n.callee.object.name) === 'bodies'),
    '물건 이름': (n) => cmp(n) && [n.left, n.right].some((x) => ['kind', 'like'].includes(prop(x)) || (x.type === 'Identifier' && x.name === 'kind')),
    자세: (n) => cmp(n) && [n.left, n.right].some((x) => x.type === 'Literal' && POSE.has(x.value)),
  },
  PULL = { 표시: MARKS, '산 것인지': new Set(['alive']), '물건 이름': new Set(), 자세: new Set() };
const cmp = (n) => n.type === 'BinaryExpression' && /^[!=]==?$/.test(n.operator),
  kids = (n) => {
    const O = [];
    for (const k in n) {
      if (['loc', 'up', 'scope', 'fn', 'outs', 'file'].includes(k)) continue;
      const v = n[k];
      if (Array.isArray(v)) for (const x of v) x?.type && O.push(x);
      else if (v?.type) O.push(v);
    }
    return O;
  },
  still = (n) => !n || n.type === 'Literal' || (n.type === 'Identifier' && ['undefined', 'NaN', 'Infinity'].includes(n.name)) || (n.type === 'UnaryExpression' && still(n.argument)) || (n.type === 'ArrayExpression' && n.elements.every(still)) || (n.type === 'ObjectExpression' && !n.properties.length);
export { kids };
const base = (f) => f.replace(/.*\//, '').replace(/\.js$/, '');
/* 그 판의 코드를 읽어 이름이 어디서 왔는지까지 잇는다 */ const read = (S) => {
  const files = new Map(),
    ports = new Map(),
    fns = [];
  for (const [f, s] of S) {
    if (!/^engine\/[0-3]-/.test(f)) continue;
    let T;
    try {
      T = parse(s);
    } catch (e) {
      throw new Error(`${f}: 코드를 못 읽는다(${e.message})`);
    }
    const file = { f, T, exports: new Map() };
    files.set(f, file);
    const put = (sc, name, d) => sc.names.set(name, d),
      pattern = (sc, p, from, to = null) => {
        if (!p) return;
        if (p.type === 'Identifier') put(sc, p.name, { to, from, sets: [], file });
        else if (p.type === 'AssignmentPattern') pattern(sc, p.left, from, to);
        else if (p.type === 'RestElement') pattern(sc, p.argument, from);
        else if (p.type === 'ArrayPattern') p.elements.forEach((e, i) => pattern(sc, e, from, from?.type === 'ArrayExpression' ? from.elements[i] : null));
        else if (p.type === 'ObjectPattern')
          for (const q of p.properties) {
            if (q.type === 'RestElement') continue;
            const v = q.value.type === 'AssignmentPattern' ? q.value.left : q.value,
              key = q.key.name ?? q.key.value;
            if (v.type === 'Identifier') put(sc, v.name, { pull: key, from, sets: [], file });
            else pattern(sc, v, null);
          }
      };
    const go = (n, up, sc, fn) => {
      n.up = up;
      n.scope = sc;
      n.file = file;
      n.fn = fn;
      if (n.type === 'ImportDeclaration') {
        const to = new URL(n.source.value, 'file:///' + f).pathname.slice(1);
        for (const q of n.specifiers) put(sc, q.local.name, q.type === 'ImportSpecifier' ? { port: [to, q.imported.name], sets: [] } : { all: to, sets: [] });
        return;
      }
      if (FN.test(n.type)) {
        if (n.type === 'FunctionDeclaration' && n.id) put(sc, n.id.name, { to: n, sets: [] });
        const s2 = { names: new Map(), up: sc };
        n.outs = [];
        fns.push(n);
        /* 그 자리에서 바로 부르는 것은 넣은 값이 무엇인지 안다 */ const args = up?.type === 'CallExpression' && up.callee === n ? up.arguments : null;
        n.params.forEach((p, i) => pattern(s2, p, args?.[i] ?? null, args?.[i] ?? null));
        for (const p of n.params) go(p, n, s2, n);
        go(n.body, n, s2, n);
        return;
      }
      let s2 = sc;
      if (/^(BlockStatement|ForStatement|ForOfStatement|ForInStatement|CatchClause|SwitchStatement)$/.test(n.type)) s2 = { names: new Map(), up: sc };
      if (n.type === 'VariableDeclarator') pattern(sc, n.id, n.init, n.init);
      if (n.type === 'ReturnStatement') fn?.outs.push(n);
      if (n.type === 'Property' && !n.computed && up.type === 'ObjectExpression') {
        const k = n.key.name ?? n.key.value;
        (ports.get(k) ?? ports.set(k, []).get(k)).push({ f, v: n.value, sc: s2 });
      }
      for (const k of kids(n)) go(k, n, s2, fn);
      if (n.type === 'ExportNamedDeclaration') {
        for (const d of n.declaration?.declarations ?? []) if (d.id.name) file.exports.set(d.id.name, d.init);
        if (n.declaration?.type === 'FunctionDeclaration') file.exports.set(n.declaration.id.name, n.declaration);
      }
    };
    go(T, null, { names: new Map(), up: null }, null);
  }
  const find = (n, name = n.name) => {
    for (let s = n.scope; s; s = s.up) if (s.names.has(name)) return s.names.get(name);
    return null;
  };
  for (const { T } of files.values()) {
    const go = (n) => {
      if (n.type === 'AssignmentExpression' && n.left.type === 'Identifier') find(n.left)?.sets.push(n);
      kids(n).forEach(go);
    };
    go(T);
  }
  for (const { T } of files.values()) {
    const go = (n) => {
      if (n.type === 'MemberExpression' && n.computed) n.look = find;
      kids(n).forEach(go);
    };
    go(T);
  }
  const names = new Set([...files.keys()].map(base));
  /* 부르는 이름이 가리키는 함수들 */ const RES = new Map();
  const fnOf = (v, seen = new Set()) => {
      if (!v || seen.has(v)) return [];
      seen.add(v);
      if (FN.test(v.type)) return [v];
      if (v.type === 'Identifier') return byDecl(find(v), seen);
      if (v.type === 'MemberExpression') return byPort(prop(v), prop(v.object) ?? v.object.name, seen, v.object);
      /* 기억해 두는 껍데기: once((k) => …) */ if (v.type === 'CallExpression') return v.arguments.filter((a) => FN.test(a.type)).slice(0, 1);
      return [];
    },
    byDecl = (d, seen = new Set()) => (!d ? [] : d.port ? fnOf(files.get(d.port[0])?.exports.get(d.port[1]), seen) : d.pull ? byPort(d.pull, d.from && (prop(d.from) ?? d.from.name), seen) : d.to ? fnOf(d.to, seen) : []),
    byPort = (name, by, seen = new Set(), obj) => {
      if (!name) return [];
      if (obj?.type === 'Identifier') {
        const d = find(obj);
        if (d?.all) return fnOf(files.get(d.all)?.exports.get(name), seen);
        if (d?.to?.type === 'ObjectExpression') return d.to.properties.filter((q) => (q.key?.name ?? q.key?.value) === name).flatMap((q) => fnOf(q.value, seen));
      }
      const P = ports.get(name) ?? [];
      if (by === 'from') return P.filter((p) => /\/(2-from|3-run)\//.test('/' + p.f)).flatMap((p) => fnOf(p.v, seen));
      if (names.has(by)) return P.filter((p) => base(p.f) === by).flatMap((p) => fnOf(p.v, seen));
      /* 누구의 것인지 모르는 이름은 후보가 하나일 때만 */ const F = BUILT.has(name) ? [] : [...new Set(P.flatMap((p) => fnOf(p.v, seen)))];
      return F.length === 1 ? F : [];
    };
  const called = (n) => {
    if (!RES.has(n)) RES.set(n, [...new Set(FN.test(n.callee.type) ? [n.callee] : n.callee.type === 'Identifier' ? byDecl(find(n.callee)) : n.callee.type === 'MemberExpression' ? byPort(prop(n.callee), prop(n.callee.object) ?? n.callee.object.name, new Set(), n.callee.object) : [])]);
    return RES.get(n);
  };
  return { files, fns, find, called };
};
const READ = new Map();
/* 표시의 이름을 목록에 적어 두고 at[이름]으로 읽는 것도 표시를 읽은 것이다 */ const listed = (n) => {
  if (n.property.type === 'Literal') return false;
  if (n.mark !== undefined) return n.mark;
  let top = n;
  while (top.up && !/Statement|VariableDeclarator|Program/.test(top.type)) top = top.up;
  const named = (x) => (x.type === 'ArrayExpression' ? x.elements.some((e) => e?.type === 'Literal' && MARKS.has(e.value)) : false),
    has = (x) => named(x) || (x.type === 'Identifier' && ((d) => !!d?.to && (named(d.to) || (d.to.type === 'CallExpression' && d.to.arguments.some(named))))(n.look(x))) || kids(x).some(has);
  return (n.mark = has(top));
};
const line = (n) => n.loc.start.line;
/* 부르는 말은 함수의 이름이 있는 줄, 나머지는 시작하는 줄 */ const spot = (n) => (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' ? n.callee.property.loc.start.line : n.type === 'MemberExpression' ? n.property.loc.start.line : line(n));
/* 그 판에서 무리마다 { fns 답을 내는 함수, lines 가르는 줄(파일 → 줄 → 까닭), drop 빼는 줄 }. fine(파일, 줄)이 참이면 정당한 줄이라 거기서 읽은 것은 안 따라간다 */ export const reach = (S, fine = () => false) => {
  if (!READ.has(S)) READ.set(S, read(S));
  const { files, fns, find, called } = READ.get(S),
    R = {};
  for (const g in SEED) {
    const says = new Set(),
      ok = (n) => fine(n.file.f, spot(n));
    let memo, busy;
    /* 그 말이 표시의 답인가. 0 아님 · 1 답 · 2 답으로 골라낸 목록 */ const is = (n) => {
      if (!n) return 0;
      if (memo.has(n)) return memo.get(n);
      if (busy.has(n)) return 0;
      busy.add(n);
      const v = work(n);
      busy.delete(n);
      memo.set(n, v);
      return v;
    };
    const cb = (a) => a && (FN.test(a.type) ? outs(a) : a.type === 'Identifier' ? (called({ callee: a }) ?? []).some((f) => says.has(f)) : 0);
    const decl = (d) => {
      if (!d) return 0;
      if (d.pull) return PULL[g].has(d.pull) && !(d.from && ok(d.from)) ? 1 : 0;
      return (d.to && !FN.test(d.to.type) ? is(d.to) : 0) || (d.sets.some((a) => is(a.right) || (still(a.right) && guarded(a))) ? 1 : 0);
    };
    const work = (n) => {
      switch (n.type) {
        case 'MemberExpression':
          return (SEED[g](n) || (g === '표시' && n.computed && listed(n))) && !ok(n) ? 1 : is(n.object) === 2 && prop(n) === 'length' ? 2 : 0;
        case 'Identifier':
          return ok(n) ? 0 : decl(find(n));
        case 'ChainExpression':
        case 'ParenthesizedExpression':
          return is(n.expression);
        case 'UnaryExpression':
          return is(n.argument) ? 1 : 0;
        case 'LogicalExpression':
          return is(n.right) || (is(n.left) && (n.operator === '&&' ? 1 : is(n.left)));
        case 'BinaryExpression':
          if (SEED[g](n) && !ok(n)) return 1;
          return /^[<>!=]/.test(n.operator) && (is(n.left) || is(n.right)) ? 1 : 0;
        case 'ConditionalExpression':
          return is(n.consequent) || is(n.alternate) || (is(n.test) && (still(n.consequent) || still(n.alternate)) ? 1 : 0);
        case 'ArrayExpression':
          return n.elements.some((e) => e && e.type !== 'SpreadElement' && is(e) === 1 && bare(e)) ? 1 : 0;
        case 'SequenceExpression':
          return is(n.expressions.at(-1));
        case 'CallExpression': {
          if (SEED[g](n)) return ok(n) ? 0 : 1;
          const m = prop(n.callee);
          if (m && ASK.has(m) && cb(n.arguments[0])) return SIFT.has(m) ? 2 : 1;
          if (m && BUILT.has(m) && is(n.callee.object)) return SIFT.has(m) ? is(n.callee.object) : ASK.has(m) || m === 'includes' || m === 'has' ? 1 : is(n.callee.object) === 2 ? 2 : 0;
          if (n.callee.type === 'Identifier' && ['Boolean', 'Number'].includes(n.callee.name)) return is(n.arguments[0]);
          return !ok(n) && called(n).some((f) => says.has(f)) ? Math.max(...called(n).map((f) => (says.has(f) ? kindOf.get(f) : 0))) : 0;
        }
      }
      return 0;
    };
    /* 목록의 칸에 든 것이 표시를 읽은 값 그대로인가: [at.in ?? at.twig] */ const bare = (e) => e.type === 'MemberExpression' || (e.type === 'LogicalExpression' && e.operator === '??');
    const kindOf = new Map();
    /* 가르는 줄 안의 정해진 값: if (표시) return null */ const guarded = (n) => {
      for (let p = n.up, c = n; p && !FN.test(p.type); c = p, p = p.up) if (p.type === 'IfStatement' && c !== p.test && is(p.test)) return true;
      return false;
    };
    const outs = (f) => {
      if (f.body.type !== 'BlockStatement') return is(f.body);
      const V = f.outs.filter((r) => r.argument && !still(r.argument)),
        K = V.map((r) => is(r.argument)),
        gate = f.outs.some((r) => still(r.argument) && guarded(r));
      /* 나가는 데가 모두 답이거나 정해진 값이다. 「표시면 빈 것, 아니면 계산한 값」은 ? : 로 적은 것과 같다 */ if (K.every((k) => k)) return Math.max(...K, V.length ? 0 : gate && f.outs.some((r) => r.argument) ? 1 : 0, 0);
      return gate && V.length === 1 && f.outs.length === 2 ? 1 : 0;
    };
    for (let more = true; more; ) {
      more = false;
      memo = new Map();
      busy = new Set();
      for (const f of fns)
        if (!says.has(f)) {
          const k = outs(f);
          if (k) says.add(f), kindOf.set(f, k), (more = true);
        }
    }
    memo = new Map();
    busy = new Set();
    /* 가르는 데와 답을 내는 데의 잎을 모은다 */ const lines = new Map(),
      callers = new Map(),
      own = new Map();
    const hit = (n, f) => {
      const q = n.file.f,
        l = spot(n);
      const L = lines.get(q) ?? lines.set(q, new Map()).get(q);
      L.set(l, [...new Set([...(L.get(l) ?? []), f ? name(f) : ''])]);
      if (f) (callers.get(f) ?? callers.set(f, new Set()).get(f)).add(q + ':' + l);
      /* 답을 내는 함수 안의 줄이면 그 함수의 것 */ for (let p = n.fn; p; p = p.fn) if (says.has(p)) (own.get(p) ?? own.set(p, new Set()).get(p)).add(q + ':' + l);
    };
    const leaves = (n) => {
      if (!n || !is(n)) return;
      if (n.type === 'Identifier') return void hit(n, null);
      if (n.type === 'CallExpression') {
        if (SEED[g](n)) return void hit(n, null);
        const F = called(n).filter((f) => says.has(f));
        if (F.length) return void F.filter((f) => f !== n.callee).forEach((f) => hit(n, f));
      }
      if (n.type !== 'CallExpression' && (SEED[g](n) || (n.type === 'MemberExpression' && n.computed && listed(n)))) return void hit(n, null);
      if (n.type === 'ConditionalExpression') leaves(n.test);
      for (const k of kids(n)) if (!FN.test(k.type)) leaves(k);
    };
    const walk = (n) => {
      switch (n.type) {
        case 'IfStatement':
        case 'WhileStatement':
        case 'DoWhileStatement':
        case 'ForStatement':
        case 'ConditionalExpression':
          leaves(n.test);
          break;
        case 'LogicalExpression':
        case 'UnaryExpression':
          leaves(n);
          break;
        case 'BinaryExpression':
          if (is(n)) leaves(n);
          break;
        case 'CallExpression':
          if (is(n) === 2 && n.up.type !== 'ExpressionStatement') leaves(n);
          break;
        default:
          if (FN.test(n.type) && says.has(n)) {
            if (n.body.type !== 'BlockStatement') leaves(n.body);
            else for (const r of n.outs) leaves(r.argument);
          } else if (FN.test(n.type) && n.up.type === 'CallExpression' && ASK.has(prop(n.up.callee)) && n.body.type !== 'BlockStatement') leaves(n.body);
      }
      kids(n).forEach(walk);
    };
    for (const { T } of files.values()) walk(T);
    /* 부르는 데가 세어진 함수마다 제 줄 하나를 뺀다 */ const drop = new Set();
    for (const [f, C] of callers) {
      const q = [...(own.get(f) ?? [])].find((x) => !drop.has(x) && !C.has(x));
      if (q) drop.add(q);
    }
    R[g] = { fns: [...says].map((f) => ({ name: name(f), at: `${f.file.f.slice(7)}:${line(f)}`, by: callers.get(f)?.size ?? 0, from: [...(callers.get(f) ?? [])].map((x) => x.slice(7)) })), lines, drop };
  }
  return R;
};
const name = (f) => {
  const u = f.up;
  if (f.id) return f.id.name;
  if (u?.type === 'VariableDeclarator') return u.id.name ?? '이름 없음';
  if (u?.type === 'Property') return u.key.name ?? u.key.value;
  if (u?.type === 'CallExpression' && u.up?.type === 'VariableDeclarator') return u.up.id.name;
  if (u?.type === 'CallExpression' && u.up?.type === 'Property') return u.up.key.name;
  return '이름 없음';
};
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const R = reach(sources(process.argv[2] ?? null));
  for (const g in R) {
    console.log(`\n${g}: 답을 내는 함수 ${R[g].fns.length} · 가르는 줄 ${[...R[g].lines.values()].reduce((s, L) => s + L.size, 0)}`);
    for (const f of R[g].fns.filter((f) => f.by).sort((a, b) => b.by - a.by)) console.log(`  ${f.name}  ${f.at}  부르는 데 ${f.by}: ${f.from.slice(0, 6).join(' ')}`);
  }
}
