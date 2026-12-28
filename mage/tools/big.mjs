// 큰 법칙 문서(docs/BIG.md)를 읽고, 거기 적힌 「지울 것」이 코드에 남았는지 잰다. laws.mjs 와 pulse.mjs 가 쓴다
// 지울 줄은 `파일:줄 이름` 으로 적혀 있고 줄은 「지울 줄의 기준」 커밋의 것이다. 나중에 찾은 것은 `파일:줄 이름@커밋`
// 줄은 옮겨지고 이름은 흔하다(heat, 100). 그래서 기준 커밋에서 그 이름 둘레의 낱말을 읽어 두고, 지금 코드 전체에서 같은 둘레를 찾는다
// 수는 카드가 그 줄을 짚어야만 준다. 줄이 안 보인다고 저절로 줄지 않는다
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const HOME = new URL('../', import.meta.url),
  /* 이름의 앞뒤로 이만큼의 낱말을 둘레로 친다 */ REACH = 6,
  /* 둘레가 이만큼 같으면 그 줄이 남은 것이다 · 이만큼 같으면 그대로 베낀 것이다 · 이름만 바뀐 것이다 */ SAME = 0.6,
  COPY = 0.9,
  RENAMED = 0.8,
  LAYERS = /^engine\/[0-3]-/,
  /* 새 상수를 묻는 층. 1-world 는 재질과 땅의 자료라 묻지 않는다 */ LAWS = /^engine\/(0-kernel|2-law|2-mind)\//;
/* 훅 안에서는 git 이 GIT_DIR 를 넘겨 주어 이 폴더를 맨 위로 잘못 안다. 그것은 버리고, 올린 것(색인)의 자리만 온전한 길로 바꿔 넘긴다 */ const { GIT_DIR, GIT_WORK_TREE, GIT_PREFIX, GIT_INDEX_FILE, ...ENV } = process.env,
  env = GIT_INDEX_FILE ? { ...ENV, GIT_INDEX_FILE: path.resolve(GIT_INDEX_FILE) } : ENV;
export const git = (...a) => execFileSync('git', a, { cwd: HOME, env, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
/* 그 판의 글 여럿. at 이 null 이면 지금 폴더, '' 이면 커밋에 넣으려고 올린 것 */ const texts = (at, paths) => {
  if (at === null) return new Map(paths.filter((p) => fs.existsSync(new URL(p, HOME))).map((p) => [p, fs.readFileSync(new URL(p, HOME), 'utf8')]));
  const O = new Map(),
    out = execFileSync('git', ['cat-file', '--batch'], { cwd: HOME, env, input: paths.map((p) => `${at}:./${p}`).join('\n') + '\n', maxBuffer: 1 << 28, stdio: ['pipe', 'pipe', 'pipe'] });
  let i = 0;
  for (const p of paths) {
    const end = out.indexOf(10, i),
      m = out.toString('utf8', i, end).match(/ blob (\d+)$/);
    i = end + 1;
    if (!m) continue;
    O.set(p, out.toString('utf8', i, i + +m[1]));
    i += +m[1] + 1;
  }
  return O;
};
export const text = (at, path) => texts(at, [path]).get(path) ?? null;
/* 낱말로 자른다. 주석과 줄바꿈은 버린다 */ const cut = (s) => {
  const W = [],
    N = [];
  let n = 1;
  for (const [t] of s.matchAll(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`|[\p{L}_$][\p{L}\p{N}_$]*|\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?|\n|[^\s]/gu)) {
    if (t !== '\n' && !t.startsWith('/*') && !t.startsWith('//')) W.push(t), N.push(n);
    for (const c of t) if (c === '\n') n++;
  }
  return { W, N };
};
const TREES = new Map(),
  SOURCES = new Map();
/* 그 판의 엔진의 글: 파일 → 글 */ export const sources = (at) => {
  if (SOURCES.has(at)) return SOURCES.get(at);
  const list = (at === null ? git('ls-files', '-co', '--exclude-standard', '--', 'engine') : at === '' ? git('ls-files', '--', 'engine') : git('ls-tree', '-r', '--name-only', at, '--', 'engine')).split('\n').filter((p) => LAYERS.test(p) && p.endsWith('.js')),
    S = texts(at, list);
  SOURCES.set(at, S);
  return S;
};
/* 그 판의 엔진 전체: 파일마다의 낱말, 낱말마다 나오는 데 */ export const tree = (at) => {
  if (TREES.has(at)) return TREES.get(at);
  const files = new Map([...sources(at)].map(([p, s]) => [p, cut(s)])),
    where = new Map();
  for (const [p, { W }] of files) W.forEach((w, i) => (where.get(w) ?? where.set(w, []).get(w)).push([p, i]));
  const T = { files, where };
  TREES.set(at, T);
  return T;
};
/* 두 낱말 줄에서 차례대로 같은 것의 수 */ const alike = (A, B) => {
  let P = new Array(B.length + 1).fill(0);
  for (const a of A) {
    const Q = [0];
    B.forEach((b, j) => Q.push(a === b ? P[j] + 1 : Math.max(P[j + 1], Q[j])));
    P = Q;
  }
  return P.at(-1);
};
const round = (W, i, k) => [W.slice(Math.max(0, i - REACH), i), W.slice(i + k, i + k + REACH)],
  close = ([a, b], [c, d]) => (a.length + b.length ? (alike(a, c) + alike(b, d)) / (a.length + b.length) : 1);
/* 지울 줄 하나의 이름과 둘레. 그 줄에 그 이름이 없으면 null */ const PRINTS = new Map();
export const print = (e, base) => {
  if (PRINTS.has(e.ref)) return PRINTS.get(e.ref);
  const f = tree(e.at ?? base).files.get('engine/' + e.file),
    name = cut(e.name).W,
    i = f ? f.W.findIndex((_, j) => f.N[j] === e.line && name.every((w, k) => f.W[j + k] === w)) : -1,
    p = i < 0 ? null : { name, by: round(f.W, i, name.length) };
  PRINTS.set(e.ref, p);
  return p;
};
/* 그 판에서 그 이름이 나오는 데 모두 */ const spots = (T, name) =>
    (T.where.get(name[0]) ?? []).filter(([f, i]) => name.every((w, k) => T.files.get(f).W[i + k] === w)).map(([f, i]) => ({ file: f, line: T.files.get(f).N[i], by: round(T.files.get(f).W, i, name.length) })),
  flat = (by) => by.map((x) => x.join(' ')).join(' @ ');
/* 그 판에서 그 이름과 둘레가 닮은 데. 많이 닮은 것부터 */ export const seen = (T, p) =>
  spots(T, p.name)
    .map((s) => ({ ...s, like: close(p.by, s.by) }))
    .filter((s) => s.like >= SAME)
    .sort((a, b) => b.like - a.like);
export const copies = (T, p) => seen(T, p).filter((s) => s.like >= COPY).length;
export const twins = (p, q) => p.name.join(' ') === q.name.join(' ') && close(p.by, q.by) >= COPY;
/* 그 줄이 아직 있나. 흔한 이름은 닮은 줄이 여럿이라, 기준의 줄과 지금의 줄을 하나씩 짝지어 그 줄의 짝이 남는지 본다. 있으면 { file, line, like } */ export const stays = (T, base, e) => {
  const p = print(e, base),
    A = spots(tree(e.at ?? base), p.name),
    B = spots(T, p.name),
    me = A.find((s) => s.file === 'engine/' + e.file && s.line === e.line),
    took = new Set(),
    pair = (a, ok) => {
      const j = B.findIndex((b, i) => !took.has(i) && ok(b));
      if (j < 0) return null;
      took.add(j);
      return B[j];
    };
  /* 글까지 같은 것부터: 같은 파일, 그다음 딴 파일. 짝이 없는 것끼리만 닮은 만큼으로 잇는다 */ let left = A;
  for (const near of [true, false]) {
    const rest = [];
    for (const a of left) {
      const b = pair(a, (b) => (!near || b.file === a.file) && flat(b.by) === flat(a.by));
      if (!b) rest.push(a);
      else if (a === me) return { ...b, like: 1 };
    }
    left = rest;
  }
  const L = left
    .flatMap((a) => B.map((b, i) => (took.has(i) ? null : { a, b, i, like: close(a.by, b.by), near: a.file === b.file })))
    .filter((x) => x && x.like >= SAME)
    .sort((x, y) => y.like - x.like || y.near - x.near);
  const done = new Set();
  for (const x of L) {
    if (done.has(x.a) || took.has(x.i)) continue;
    if (x.a === me) return { ...x.b, like: x.like };
    done.add(x.a);
    took.add(x.i);
  }
  return null;
};
/* 둘레는 그대로인데 이름 자리에 딴 이름이 든 데. 앞의 판에도 있던 것은 뺀다 */ export const renamed = (T, old, p) => {
  const last = p.by[0].at(-1),
    k = p.name.length,
    num = (w) => /^\d/.test(w);
  for (const [f, i] of T.where.get(last) ?? []) {
    const { W, N } = T.files.get(f),
      now = W.slice(i + 1, i + 1 + k);
    if (now.length < k || now.every((w, j) => w === p.name[j])) continue;
    /* 이름은 이름으로, 숫자는 숫자로 바뀐 것만. 숫자가 물성으로 바뀐 것은 지운 것이다 */ if (!now.every((w, j) => num(w) === num(p.name[j]) && /^[\p{L}\d_$.]/u.test(w))) continue;
    const by = round(W, i + 1, k);
    if (close(p.by, by) < RENAMED) continue;
    if (seen(old, { name: now, by }).some((s) => s.like >= COPY)) continue;
    return { file: f, line: N[i], now: now.join('') };
  }
  return null;
};
/* 둘레를 통째로 다시 쓰면 위의 셋으로는 못 찾는다. 그 이름이 아직 그 파일에 있거나, 기준에는 없던 파일에 새로 생긴 데 */ export const lingers = (T, base, e) => {
  const p = print(e, base),
    had = new Set(spots(tree(e.at ?? base), p.name).map((s) => s.file));
  return spots(T, p.name).filter((s) => s.file === 'engine/' + e.file || !had.has(s.file));
};
const hash = (s) => createHash('sha1').update(s).digest('hex').slice(0, 6);
/* 까닭을 물을 것: 숫자를 적은 대문자 상수, 산 것인지 · 붙박이인지 · 조각이 몇인지 · 사람인지로 거르는 줄. 같은 것은 몇 번 나오는지까지 센다 */ export const asks = (T) => {
  const O = new Map(),
    put = (k, q) => (O.get(k) ?? O.set(k, []).get(k)).push(q);
  for (const [f, { W, N }] of T.files) {
    for (let i = 0; i < W.length; i++) {
      if (LAWS.test(f) && /^[A-Z][A-Z0-9_]*$/.test(W[i]) && W[i + 1] === '=' && W[i + 2] !== '=' && W[i - 1] !== '.') {
        let j = i + 2,
          deep = 0;
        for (; j < W.length && j < i + 40 && (deep || !/^[,;)]$/.test(W[j])); j++) deep += /^[([{]$/.test(W[j]) ? 1 : /^[)\]}]$/.test(W[j]) ? -1 : 0;
        const v = W.slice(i + 2, j).join('');
        /* 숫자와 딴 상수로만 된 것. 이름표(head: 23)와 Math 는 숫자로 친다 */ const bare = v.replace(/[\p{L}\d_$'"]+:/gu, '').replace(/Math\.\w+/g, '').replace(/(^|[^\p{L}\d_$])[A-Z][A-Z0-9_]*/gu, '$1');
        if (/\d/.test(bare) && !/[\p{L}_$]/u.test(bare.replace(/\d[\d_.]*e[+-]?\d+/g, '0'))) put(`${W[i]}=${v}`, { kind: '숫자', key: `${f.slice(7)}:${W[i]}=${v.length > 40 ? hash(v) : v}`, file: f, line: N[i], say: `${W[i]} = ${v.slice(0, 80)}` });
      }
      const body = W[i] === 'bodies' && W[i + 1] === '.' && W[i + 2] === 'of',
        many = W[i] === 'parts' && W[i + 1] === '.' && W[i + 2] === 'length';
      if (!body && !many && W[i] !== 'alive' && W[i] !== 'twig') continue;
      if (W[i + 1] === ':' || (W[i + 1] === '=' && W[i + 2] !== '=')) continue;
      const by = W.slice(Math.max(0, i - 8), i + 12);
      /* 한 글 안에서 거르는 말이 함께 있어야 거르는 줄이다 */ if (!by.some((w) => /^(if|return|continue|filter|some|every|find|\?|&|\||!)$/.test(w))) continue;
      if (body && !by.some((w) => /^(return|continue)$/.test(w))) continue;
      const k = W.slice(Math.max(0, i - 4), i + 6).join(' ');
      put('거름 ' + k, { kind: '거름', key: hash(k), file: f, line: N[i], say: W.slice(Math.max(0, i - 8), i + 10).join(' ') });
    }
  }
  return O;
};
/* 그 판의 물성의 이름: 0-land 의 자료에서 성분(stuff) · 재질(mats) · 물건(kinds)마다 적힌 칸 */ const PROPS = new Map();
export const props = (at) => {
  if (PROPS.has(at)) return PROPS.get(at);
  const list = (at === null ? git('ls-files', '-co', '--exclude-standard', '--', 'engine/0-land') : at === '' ? git('ls-files', '--', 'engine/0-land') : git('ls-tree', '-r', '--name-only', at, '--', 'engine/0-land')).split('\n').filter((p) => p.endsWith('.json')),
    P = new Map();
  for (const [f, s] of texts(at, list)) {
    const o = JSON.parse(s);
    for (const part of ['stuff', 'mats', 'kinds']) for (const [name, row] of Object.entries(o[part] ?? {})) for (const k of Object.keys(row)) P.has(k) || P.set(k, { kind: '물성', key: '물성:' + k, file: f, line: part, say: `${name} 에 적힌 새 물성 ${k}` });
  }
  PROPS.set(at, P);
  return P;
};
export const newProps = (now, ...olds) => [...props(now)].filter(([k]) => !olds.some((at) => props(at).has(k))).map(([, q]) => q);
/* 새 판에서 늘어난 것. 앞의 판이 여럿이면(합침) 어느 쪽에도 없던 만큼 */ export const grown = (now, ...olds) => {
  const A = asks(now),
    B = olds.map(asks),
    O = [];
  for (const [k, Q] of A) O.push(...Q.slice(Math.max(...B.map((b) => b.get(k)?.length ?? 0))));
  return O;
};
const REF = /`([0-3]-[\w-]+\/[\w\/.-]+\.js):(\d+) ([^`@]+?)(?:@([0-9a-f]{7,40}))?`(\(남긴다)?/g;
/* 「파일:줄 이름@커밋」 하나를 읽는다 */ export const parse = (r) => {
  const m = r.replace(/^engine\//, '').match(/^([0-3]-[\w-]+\/[\w\/.-]+\.js):(\d+) ([^`@]+?)(?:@([0-9a-f]{7,40}))?$/);
  return m && { ref: r.replace(/^engine\//, ''), file: m[1], line: +m[2], name: m[3], at: m[4] };
};
/* 문서를 읽는다: 큰 법칙마다 이름 · 문장 · 절의 글 · 지울 줄 · 빠진 칸 */ export const doc = (s) => {
  const laws = new Map(),
    base = s?.match(/^지울 줄의 기준: ([0-9a-f]{7,40})/m)?.[1] ?? null;
  let on = false,
    law = null,
    part = '';
  for (const l of (s ?? '').split('\n')) {
    if (l.startsWith('## ')) (on = /^## \d+\. 법칙마다/.test(l)), (law = null);
    else if (on && l.startsWith('### ')) {
      const m = l.match(/^### (\d+|[ㄱ-ㅎ]) (.+)$/);
      law = m ? { n: m[1], name: m[2].replace(/ \(.*/, ''), body: l, refs: [], keep: [], cases: [], parts: new Set() } : null;
      if (law) {
        if (laws.has(law.n)) throw new Error(`BIG.md 에 큰 법칙 ${law.n} 이 두 번 있다`);
        laws.set(law.n, law);
      }
      part = '';
    } else if (law) {
      law.body += '\n' + l;
      const m = l.match(/^(?:- )?\*\*([^*]+?)[:.]\*\*\s*(.*)$/);
      if (m) (part = m[1]), law.parts.add(part), part === '문장' && (law.say = m[2].trim());
      if (part === '경우' && l.startsWith('  - ')) law.cases.push(l.slice(4).split(':')[0].trim());
      if (part === '지울 것') for (const [, file, line, name, at, keep] of l.matchAll(REF)) (keep ? law.keep : law.refs).push({ ref: `${file}:${line} ${name}${at ? '@' + at : ''}`, file, line: +line, name, at });
    }
  }
  const all = new Map([...laws.values()].flatMap((l) => l.refs).map((e) => [e.ref, e]));
  return { laws, base, all };
};
/* 새 큰 법칙의 절에 빠진 칸 */ export const lacks = (l) =>
  [['문장'], ['읽는 물성', '읽는 것'], ['바꾸는 양'], ['식'], ['지울 것'], ['작은 세계'], ['세상의 값']]
    .filter((P) => !P.some((p) => l.parts.has(p)))
    .map((P) => P[0])
    .concat(l.cases.length < 5 ? [`경우 다섯(지금 ${l.cases.length})`] : [], l.say ? [] : ['문장의 글']);
/* 카드나 none 이 있어야 하는 것: 도는 것 모두. 시험과 글은 아니다 */ export const lawful = (f) => /^mage\/engine\/(?!test\/).*\.(js|json)$/.test(f);
/* 두 판 사이에서 도는 것을 바꾸고도 카드도 none 도 안 적은 커밋 */ export const cardless = (from, at) =>
  git('log', '--no-merges', '--format=%h', from + '..' + at, '--', 'engine')
    .split('\n')
    .filter((h) => {
      const F = h ? git('show', '--name-only', '--format=', h).split('\n') : [];
      return F.some(lawful) && !F.includes('mage/docs/laws.json');
    });
/* ── 카드 ── */
export const SMALL = ['지움', '물성', '경우', '남김', '장면'],
  /* 판정을 받아야 끝나는 작은 카드. 지움 · 물성 · 경우는 고친 쪽의 기록이고, 도구가 세고 법칙이 설 때 함께 깨진다 */ JUDGED = ['남김', '장면'],
  WHOLE = ['섬', '새로'];
/* 카드의 열쇠. 번호는 합칠 때 바뀌므로 번호로 짝짓지 않는다 */ export const key = (o) => o.law ?? [o.big, o.fill, o.at, o.where.join(', ')].join(' ');
export const say = (o, D) => (o.law ? (o.big ? `[${o.big}${o.fill ? ' ' + o.fill : ''}] ` : '') + o.law : `[${o.big} ${D?.laws.get(o.big)?.name ?? '?'} · ${o.fill}] ${o.where.join(', ')}`);
/* 카드가 짚어 지운 줄, 지울 것이 아니라고 판정난 줄 */ export const struck = (L) => {
  const gone = new Map(),
    kept = new Map();
  for (const o of L) {
    /* 안 나왔거나 되돌린 카드의 줄은 도로 남은 것이다 */ if (o.undo || o.rule === '안 나왔다') continue;
    for (const r of o.gone ?? []) gone.set(r, o);
    if (o.rule === '나왔다') for (const r of o.keep ?? []) kept.set(r, o);
  }
  return { gone, kept };
};
export const left = (D, L, n) => {
  const { gone, kept } = struck(L);
  return (n ? (D.laws.get(n)?.refs ?? []) : [...D.all.values()]).filter((e) => !gone.has(e.ref) && !kept.has(e.ref));
};
/* 두 감사를 다 버텼다. 새 큰 법칙은 사용자의 확인까지 */ export const passed = (o) => o.rule === '일반' && o.again === '버팀' && (o.fill !== '새로' || !!o.yes);
/* 이 카드에 더 할 일이 없다 */ export const shut = (o) => {
  if (o.none) return true;
  /* 경우를 본 것은 기록이다. 나온 만큼은 shown 이 센다 */ if (o.fill === '장면') return !!o.rule;
  if (SMALL.includes(o.fill)) return o.rule === '나왔다' || (o.rule === '안 나왔다' ? !!o.undo : !JUDGED.includes(o.fill));
  return passed(o) || ((o.rule === '맞춤' || o.rule === '조각') && !!o.undo);
};
/* 그 큰 법칙의 경우마다 마지막으로 받은 중간 감사. 안 받았으면 null */ export const shown = (D, L, n) => new Map((D.laws.get(n)?.cases ?? []).map((c) => [c, L.findLast((o) => o.big === n && o.fill === '장면' && o.case === c && o.rule) ?? null]));
/* 지운 뒤 두 시간이 넘도록 경우를 다시 안 본 큰 법칙 [{ n, name, h }] */ export const unseen = (D, L, now = Date.now(), H = 2) => {
  const y = new Date(now + 9 * 3600000).getUTCFullYear(),
    t = (s) => {
      const x = Date.parse(`${y}-${s.replace(' ', 'T')}:00+09:00`);
      return x > now + 864e5 ? Date.parse(`${y - 1}-${s.replace(' ', 'T')}:00+09:00`) : x;
    };
  return [...D.laws.values()].flatMap(({ n, name, refs }) => {
    const mine = new Set(refs.map((e) => e.ref)),
      saw = Math.max(0, ...L.filter((o) => o.big === n && o.fill === '장면' && o.rule).map((o) => t(o.at))),
      cut = L.filter((o) => o.gone?.some((r) => mine.has(r)) && t(o.at) > saw).map((o) => t(o.at)),
      h = cut.length ? (now - Math.min(...cut)) / 3600000 : 0;
    return h > H ? [{ n, name, h }] : [];
  });
};
/* 나온 경우의 수 */ export const tally = (D, L) => {
  const S = [...D.laws.keys()].flatMap((n) => [...shown(D, L, n).values()]),
    k = (r) => S.filter((o) => (o?.rule ?? null) === r).length;
  return { all: S.length, came: k('나왔다'), half: k('반만'), no: k('안 나왔다'), none: k(null) };
};
/* 아직 못 서는 까닭. T 를 주면 중간 감사가 남았다고 한 줄이 정말 없어졌는지도 본다 */ export const short = (D, L, n, T) => {
  const O = [],
    E = left(D, L, n),
    C = L.filter((o) => o.big === n && o.fill && o.fill !== '섬' && !shut(o)),
    S = [...shown(D, L, n)],
    no = S.filter(([, o]) => o?.rule !== '나왔다').map(([c]) => c),
    rest = T ? S.flatMap(([, o]) => (o?.rest ?? []).filter((e) => stays(T, D.base, parse(e))).map((e) => e)) : [];
  if (E.length) O.push(`남은 지울 것 ${E.length}`);
  if (no.length) O.push(`안 나온 경우 ${no.join(' · ')}`);
  if (C.length) O.push(`덜 끝난 카드 ${C.map((o) => o.id).join(' ')}`);
  if (rest.length) O.push(`중간 감사가 남았다고 한 거르는 줄 ${rest.join(' · ')}`);
  return O;
};
/* 큰 법칙이 섰다: 지울 것이 없고, 경우가 다 나왔고, 카드가 다 끝났고, 법칙 전체가 감사 둘을 버텼다 */ export const stood = (D, L, n) => !short(D, L, n).length && L.some((o) => o.big === n && o.fill === '섬' && passed(o)) && L.every((o) => o.big !== n || o.fill !== '섬' || shut(o));
/* main 을 막는 것 */ export const owed = (D, L) => {
  const O = [];
  for (const { n, name } of D.laws.values())
    if (!stood(D, L, n)) {
      const mine = L.filter((o) => o.big === n),
        fresh = mine.filter((o) => o.fill && !shut(o)),
        S = [...shown(D, L, n).values()],
        whole = mine.findLast((o) => o.fill === '섬');
      O.push(`큰 법칙 ${n} ${name}: 지울 것 ${left(D, L, n).length} · 나온 경우 ${S.filter((o) => o?.rule === '나왔다').length}/${S.length} · 덜 끝난 새 카드 ${fresh.map((o) => o.id).join(' ') || 0} · 함께 묶일 옛 카드 ${mine.filter((o) => !o.fill && !shut(o)).length} · ${whole ? `섬 카드 ${whole.id} ${whole.rule ?? '판정 앞'}${whole.rule === '일반' && !whole.again ? '(둘째 감사 앞)' : ''}` : '섬 카드 없음'}`);
    }
  for (const o of L) if (!o.none && !D.laws.has(o.big) && !(o.big === '밖' && shut(o))) O.push(`카드 ${o.id}: ${o.big === '밖' ? `큰 법칙 밖의 것이고 ${o.rule ?? '판정 앞'}인데 되돌리지 않았다` : '큰 법칙 번호가 없다(laws.mjs put)'} ${o.law ?? ''}`);
  return O;
};
/* 물은 것에 답이 있나 */ export const answered = (L, k) => L.some((o) => (o.src?.[k]?.length ?? 0) > 5);
/* 새 숫자와 새 물성은 「더하기 앞에 묻는 둘」(LAWS.md)에도 답해야 한다. 답을 적은 그 카드에 */ export const weighed = (L, q) => q.kind === '거름' || L.some((o) => o.src?.[q.key] && o.need);
