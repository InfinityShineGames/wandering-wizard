// 엔진이 도는 동안 표시를 읽는 자리를 붙잡는다. 불러올 때 엔진의 글에서 읽는 데마다 지나는 함수를 끼운다. 엔진의 파일은 안 건드린다
// 붙잡는 것: 물건의 twig · hung · kind(마음에서는 like), 모양의 flows, visc, 몸의 alive · pose, bodies.of 가 준 것이 있나 없나. at[이름]처럼 도는 때에 정해지는 이름도 그때 본다. 함수로 감싸도 그 함수 속의 읽는 자리에서 붙잡힌다
// 물건에 접근자를 달지 않은 까닭: 물건과 모양은 얼려 두고 그것 자체를 열쇠로 쓰므로(WeakMap) 감싸면 딴 세계가 되고, 부른 줄을 알려면 읽을 때마다 부름의 자취를 떠야 해서 네 땅을 못 살린다
// reads.mjs 와 flipall.mjs 가 엔진보다 먼저 부른다. 이것만으로는 결과가 안 바뀐다
import module from 'node:module';
import { fileURLToPath } from 'node:url';
import { parse, kids } from './reach.mjs';
export const KEYS = ['twig', 'hung', 'flows', 'visc', 'alive', 'pose', 'kind', 'like'],
  SITES = [] /* { at 파일:줄, key, use 어떻게 쓰나 } */,
  MISS = [] /* 못 끼운 자리 */;
const ROOT = fileURLToPath(new URL('../', import.meta.url)),
  K = new Set(KEYS),
  CALL = new Set(['visc', 'pose']),
  BODIES = new WeakSet();
/* 도는 때의 값. N 자리마다 읽은 수, Y 자리마다 있던 수, flip 뒤집을 자리들 */ export const S = { N: [], Y: [], flip: null, hits: 0 };
/* 그 표시만 뒤집은 값. 뒤집을 수 없으면 그대로 */ const turn = (key, v, use) => {
  if (key === 'twig' || key === 'hung' || key === 'body') return undefined;
  if (key === 'flows') return v ? undefined : 1;
  if (key === 'visc') return v === undefined ? 0.001 : undefined;
  if (key === 'alive') return !v;
  if (key === 'pose') return v === 'lie' ? 'stand' : typeof v === 'string' ? 'lie' : v;
  return use === '비교' && typeof v === 'string' ? v + '?' : v;
};
const seen = (i, v, key = SITES[i].key) => {
  S.N[i]++;
  if (v !== undefined && v !== false && v !== null) S.Y[i]++;
  if (!S.flip?.has(i)) return v;
  const w = turn(key, v, SITES[i].use);
  if (w !== v) S.hits++;
  return w;
};
globalThis.__tap = {
  r: seen,
  /* a[x] */ d: (i, a, x) => (K.has(x) ? ((SITES[i].keys ??= new Set()).add(x), seen(i, a[x], x)) : a[x]),
  /* const { twig } = a */ p: (i, a) => {
    if (a === null || a === undefined) return a;
    const o = { ...a };
    for (const j of i) o[SITES[j].key] = seen(j, a[SITES[j].key]);
    return o;
  },
  /* X.of(k) */ o: (i, X, ...a) => {
    const v = X.of(...a);
    return BODIES.has(X.of) ? ((SITES[i].body = 1), seen(i, v, 'body')) : v;
  },
  b: (f) => (BODIES.add(f), f),
};
const useOf = (n, up) => {
  if (!up) return '';
  if (up.type === 'ChainExpression') return useOf(up, up.up);
  if (up.type === 'BinaryExpression' && /^[!=]==?$/.test(up.operator)) return '비교';
  if (up.type === 'MemberExpression' && up.computed && up.property === n) return '찾기';
  return '';
};
export const tap = (src, file) => {
  const T = parse(src),
    E = [] /* [자리, 끝인가, 길이, 글] */,
    wrap = (n, a, z = ')') => E.push([n.start, 1, -(n.end - n.start), a], [n.end, 0, n.end - n.start, z]),
    site = (n, key, use = '') => SITES.push({ at: `${file}:${n.loc.start.line}`, key, use }) - 1 + (S.N.push(0), S.Y.push(0), 0),
    miss = (n, why) => MISS.push(`${file}:${n.loc.start.line} ${why}`);
  const go = (n, up) => {
    n.up = up;
    const lhs = up && ((up.type === 'AssignmentExpression' && up.left === n) || up.type === 'UpdateExpression' || (up.type === 'UnaryExpression' && up.operator === 'delete') || (/^For(Of|In)/.test(up.type) && up.left === n)),
      callee = up?.type === 'CallExpression' && up.callee === n;
    if (n.type === 'MemberExpression' && !lhs && !callee) {
      const chain = (() => {
          for (let p = n; p; p = p.up) if (p.type === 'ChainExpression') return p.expression !== n;
            else if (!/^(MemberExpression|CallExpression)$/.test(p.type) || (p !== n && p.up && p.up.object !== p && p.up.callee !== p && p.up.type !== 'ChainExpression')) return false;
          return false;
        })(),
        inside = chain && ((up.type === 'MemberExpression' && up.object === n) || (up.type === 'CallExpression' && up.callee === n));
      const key = n.computed ? (n.property.type === 'Literal' ? n.property.value : null) : n.property.name;
      if (key !== null && K.has(key)) {
        if (inside) miss(n, key + ' 다음에 더 이어 읽음');
        else wrap(up?.type === 'ChainExpression' ? up : n, `__tap.r(${site(n, key, useOf(n, up))},`);
      } else if (n.computed && n.property.type !== 'Literal' && !n.optional && !inside && !/^(BinaryExpression|UpdateExpression|UnaryExpression)$/.test(n.property.type) && !/\/0-kernel\//.test('/' + file) && !(up?.type === 'ChainExpression') && !/^[ijn]$/.test(n.property.name ?? '')) {
        let q = n.object.end;
        while (src[q] !== '[') q++;
        E.push([n.start, 1, -(n.end - n.start), `__tap.d(${site(n, '이름', '')},`], [q, 2, 0, ','], [n.end - 1, 2, 0, ')']);
      }
    }
    if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && !n.callee.computed) {
      const m = n.callee.property.name,
        long = up?.type === 'MemberExpression' && up.object === n && src.slice(n.start, up.end).includes('?.');
      if (CALL.has(m) && !long) wrap(up?.type === 'ChainExpression' ? up : n, `__tap.r(${site(n, m, useOf(n, up))},`);
      else if (m === 'of' && n.callee.object.type === 'Identifier' && !n.optional && !n.callee.optional && !(up?.type === 'MemberExpression' && up.object === n)) {
        /* 뒤에 이어 읽는 것(bodies.of(k).tall)은 있나를 묻는 것이 아니다 */ E.push([n.start, 1, -(n.end - n.start), `__tap.o(${site(n, 'of')},`], [n.callee.object.end, 3, 0, n.arguments.length ? ',' : '', src.indexOf('(', n.callee.end) + 1]);
      }
    }
    if (n.type === 'VariableDeclarator' && n.id.type === 'ObjectPattern' && n.init) {
      const Q = n.id.properties.filter((q) => q.key && K.has(q.key.name));
      if (Q.length) wrap(n.init, `__tap.p([${Q.map((q) => site(q, q.key.name))}],`);
    } else if (n.type === 'ObjectPattern' && up?.type !== 'VariableDeclarator') for (const q of n.properties) if (q.key && K.has(q.key.name)) miss(q, q.key.name + ' 받는 자리에서 꺼냄');
    /* 몸의 소유자가 내놓는 of */ if (/1-own\/bodies\.js$/.test(file) && n.type === 'Property' && !n.computed && n.key.name === 'of' && !n.shorthand && up.type === 'ObjectExpression') wrap(n.value, '__tap.b(');
    kids(n).forEach((k) => go(k, n));
  };
  go(T, null);
  /* 같은 자리에서는 닫는 것이 먼저, 여는 것은 긴 것이 먼저 */ E.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  let out = '',
    p = 0;
  for (const [at, how, , s, to] of E) {
    if (at < p) throw new Error(`${file}: 끼울 자리가 겹친다`);
    out += src.slice(p, at) + s;
    /* 2 는 그 글자를 갈아 끼운다, 3 은 거기부터 to 까지 갈아 끼운다 */ p = how === 2 ? at + 1 : how === 3 ? to : at;
  }
  return out + src.slice(p);
};
const TESTS = [] /* 모은 시험 { name, fn, file } */;
export const collect = () => TESTS.splice(0);
globalThis.__tests = (file) => {
  const t = (name, a, b) => void ((f) => f && !a?.skip && !a?.todo && TESTS.push({ name, fn: f, file }))(typeof a === 'function' ? a : b);
  return Object.assign(t, { test: t, skip: () => {}, todo: () => {} });
};
/* 세운 세계들 */ export const WORLDS = [];
/* 세우기 앞에 자료를 바꾸는 것 */ export const LAND = { change: null };
globalThis.__built = (f) => (land, o) => {
  const w = f(LAND.change ? LAND.change(land) : land, o);
  WORLDS.push(w);
  return w;
};
module.registerHooks({
  resolve: (s, c, next) => (s === 'node:test' && c.parentURL?.includes('/engine/test/') ? { url: 'tap:' + c.parentURL.replace(/.*\//, ''), shortCircuit: true } : next(s, c)),
  load: (url, c, next) => {
    if (url.startsWith('tap:')) return { format: 'module', shortCircuit: true, source: `const t = globalThis.__tests(${JSON.stringify(url.slice(4))}); export default t; export const test = t, it = t, before = () => {}, after = () => {}, beforeEach = () => {}, afterEach = () => {}, describe = (n, f) => f?.();` };
    const r = next(url, c);
    if (!url.startsWith('file:')) return r;
    const f = fileURLToPath(url).replace(ROOT, '');
    if (!/^engine\/[0-3]-.*\.js$/.test(f)) return r;
    let s = String(r.source);
    if (f === 'engine/3-run/build.js') s = s.replace('export const build = ', 'const build0 = ') + '\nexport const build = globalThis.__built(build0);\n';
    if (!/^engine\/[0-2]-/.test(f)) return { ...r, source: s };
    return { ...r, source: tap(s, f.slice(7)) };
  },
});
/* 세계의 지금을 거친 글로. 몸마다 · 물건마다 한 줄 */ export const print = (w) => {
  const { own, from } = w.bench,
    T = own.things.read,
    t = own.time.read.now(),
    r = (x, n = 100) => (typeof x === 'number' ? Math.round(x * n) / n : x),
    P = new Map();
  const put = (k, s) => P.set(k, s);
  for (const o of T.all()) {
    let p = null;
    try {
      p = T.at(o.k, t).p.map((x) => r(x, 20));
    } catch {}
    put('물 ' + o.k, JSON.stringify([o.kind, r(o.n), p, Object.keys(o.at).filter((k) => k !== 'i' && k !== 'p' && k !== 'q').sort(), r(o.s?.wet ?? 0, 20), r((o.s?.heat ?? 0) / 10, 1), o.shape ? 1 : 0, own.fire.read.of(o.k) ? 1 : 0]));
  }
  for (const b of own.bodies.read.all()) put('몸 ' + b.k, JSON.stringify([!!b.alive, !!b.asleep, T.pose(b.k), Object.entries(b.g ?? {}).map(([k, v]) => [k, r(v / 5, 1)]), Object.keys(b.wounds ?? {})]));
  return P;
};
