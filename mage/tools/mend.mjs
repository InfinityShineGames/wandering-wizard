// 줄마다 하나씩 적힌 JSON 을 셋을 보고 합친다. 땅의 자료(truth.json 따위)와 장부(issues · asks · fails)는 곁줄이 바뀌기만 해도 git 이 부딪혔다고 한다. 여기서는 이름으로 맞춘다
// 같은 칸을 두 쪽이 다르게 고쳤거나, 차례가 뜻을 갖는 목록을 두 쪽이 다 고쳤으면 null 을 준다. 그것은 사람이 본다
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b),
  plain = (o) => o && typeof o === 'object' && !Array.isArray(o);
class Clash extends Error {}
/* 값 셋을 합친다 */ const value = (b, x, y) => {
  if (same(x, y) || same(b, y)) return x;
  if (same(b, x)) return y;
  if (!plain(x) || !plain(y)) throw new Clash();
  const o = {};
  for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) {
    const v = value(b?.[k], x[k], y[k]);
    if (v !== undefined) o[k] = v;
  }
  return o;
};
// ── 줄마다 { 번호, … } 인 목록
const list = (s) => {
  const L = JSON.parse(s);
  return Array.isArray(L) && '[\n' + L.map((o) => JSON.stringify(o)).join(',\n') + '\n]\n' === s ? L : null;
};
const lists = (B, X, Y) => {
  const id = (o) => o.id ?? o.test,
    of = (L, k) => L.find((o) => id(o) === k),
    out = [];
  for (const x of X) {
    const y = of(Y, id(x)),
      b = of(B, id(x));
    if (y) out.push(value(b, x, y));
    else if (!b || !same(b, x)) out.push(x);
  }
  for (const y of Y) if (!of(X, id(y)) && !(of(B, id(y)) && same(of(B, id(y)), y))) out.push(y);
  return '[\n' + out.map((o) => JSON.stringify(o)).join(',\n') + '\n]\n';
};
// ── 두 칸씩 들여 쓴 나무. 이름 있는 줄만 가른다. 목록은 통째로 하나다
const tree = (s) => {
  const L = s.replace(/\n$/, '').split('\n');
  let i = 0;
  const node = () => {
    const l = L[i++],
      m = l.match(/^( *)"((?:\\.|[^"\\])*)": ?(.*)$/),
      t = l.replace(/,$/, '');
    if (!m && i > 1) throw new Clash();
    if (!/[{[]$/.test(t)) return { key: m[2], text: t };
    const pad = m?.[1] ?? '',
      end = pad + '}';
    /* 이름 하나에 중괄호 하나로 열린 것만 속을 가른다. 목록과 섞어 적은 것은 통째로 하나다 */ if (m && m[3].replace(/,$/, '') !== '{') {
      const from = i;
      while (!(L[i].startsWith(pad) && /^[\]}]/.test(L[i].slice(pad.length)))) i++;
      const last = L[i++].replace(/,$/, '');
      return { key: m[2], text: [t, ...L.slice(from, i - 1), last].join('\n') };
    }
    const kids = [];
    while (L[i].replace(/,$/, '') !== end) kids.push(node());
    i++;
    return { key: m?.[2] ?? '', head: t, kids, end };
  };
  const T = node();
  if (i !== L.length || show(T) + '\n' !== s) throw new Clash();
  return T;
};
const show = (n) => (n.kids ? [n.head, ...n.kids.map((k, i) => show(k) + (i < n.kids.length - 1 ? ',' : '')), n.end].join('\n') : n.text);
const nodes = (b, x, y) => {
  const sx = x && show(x),
    sy = y && show(y),
    sb = b && show(b);
  if (sx === sy || sb === sy) return x;
  if (sb === sx) return y;
  if (!x || !y) throw new Clash();
  if (x.kids && y.kids && x.head === y.head) {
    const of = (n, k) => n?.kids?.find((c) => c.key === k),
      kids = [];
    for (const c of x.kids) {
      const r = nodes(of(b, c.key), c, of(y, c.key));
      if (r) kids.push(r);
    }
    /* 저쪽에서 새로 든 것은 저쪽에서 앞에 있던 것의 뒤에 */ y.kids.forEach((c, i) => {
      if (of(x, c.key)) return;
      const r = nodes(of(b, c.key), undefined, c);
      if (!r) return;
      const at = kids.findIndex((k) => k.key === y.kids[i - 1]?.key);
      kids.splice(at < 0 && i ? kids.length : at + 1, 0, r);
    });
    return { ...x, kids };
  }
  /* 한 줄에 적힌 것 하나를 둘이 고쳤으면 그 속의 칸마다 */ const cut = (n) => {
      const m = n?.text?.match(/^( *"(?:\\.|[^"\\])*": ?)(\{.*\})$/);
      return m && [m[1], JSON.parse(m[2])];
    },
    [B, X, Y] = [cut(b), cut(x), cut(y)];
  if (!X || !Y) throw new Clash();
  return { key: x.key, text: X[0] + JSON.stringify(value(B?.[1], X[1], Y[1])) };
};
export const mend = (b, x, y) => {
  try {
    const [B, X, Y] = [b, x, y].map((s) => (s === null ? null : s.startsWith('[\n{') ? list(s) : tree(s)));
    if (!X || !Y) return null;
    const out = Array.isArray(X) ? lists(B ?? [], X, Y) : show(nodes(B, X, Y)) + '\n';
    JSON.parse(out);
    return out;
  } catch (e) {
    if (e instanceof Clash || e instanceof SyntaxError || e instanceof TypeError) return null;
    throw e;
  }
};
