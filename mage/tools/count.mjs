// 정의(적힌 것만 읽고, 적힌 것은 다 읽는다)를 깨기 쉬운 줄을 무리마다 센다. 30분마다 pulse.mjs start 가 앞 검토의 커밋과 비교해, 늘었으면 막는다(사용자 지시 2026-12-28 21:29)
//   node tools/count.mjs [커밋]              그 판의 수. 안 적으면 지금 폴더
//   node tools/count.mjs <앞> <뒤>           무리마다 앞 → 뒤와, 는 줄
//   node tools/count.mjs [커밋] "<무리>"      그 무리의 줄을 모두 보인다
// 물건 이름 · 표시 · 산 것인지 · 자세는 글자에 더해, 그것을 읽어 답을 내는 함수를 불러 가르는 줄까지 센다(reach.mjs). 함수로 모아도 안 준다
// 나머지는 글자로 세는 것이라 정당한 줄도 섞인다. 늘었나 줄었나를 비교하는 자이지 판정이 아니다. 주석은 뺀다(「잠정」만 주석에서 센다)
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { sources, tree, asks, doc, text, left, tally, unseen } from './big.mjs';
import { judged, say } from './bars.mjs';
import { reach } from './reach.mjs';
export const bare = (l) => l.replace(/\/\*.*?\*\//g, '').replace(/^\s*\/\/.*$/, '').replace(/^\s*\*.*$/, '').replace(/\s\/\/ .*$/, ''),
  /* 비교하는 수 가운데 계산의 찌꺼기(1e-3 밑)와 0 · 1 은 뺀다 */ sharp = (l) => [...l.matchAll(/(?:<=?|>=?)\s*-?(\d+(?:\.\d+)?(?:e-?\d+)?)\b/g)].some((m) => +m[1] > 1e-3 && +m[1] !== 1),
  G = {
    '산 것인지': (l) => /bodies\.of\([^)]*\)\)?\s*(&&|\|\||\?|\)|;|=>)|!bodies\.of\(|\.alive\b|\bflesh\s*\?/.test(l),
    표시: (l) => /\.flows\b|\.soft\b|\.drapes\b|\.opens\b|\.mill\b|\.dull\b|\.ply\b|\.twig\b/.test(l),
    물인지: (l) => /\.boils\b|boils\(/.test(l),
    '물건 이름': (l) => /truth\.kinds|\.kind\s*===|kind\s*===|\.like\s*===/.test(l),
    자세: (l) => /===?\s*'(lie|sit|stand|crawl|kneel)'|'(lie|sit|stand|crawl|kneel)'\s*:|\['stand'/.test(l),
    '조각 수': (l) => /parts\[0\]|boxes\[0\]|parts\.length|boxes\.length|boxes\([^)]*\)\[0\]|shape\?\.\[0\]|shape\[0\]/.test(l),
    나이: (l) => /\.age\b|\.sex\b/.test(l),
    '맨 숫자': sharp,
    '이름 붙은 숫자': (l) => /(?:<=?|>=?)\s*-?[A-Z][A-Z]{2,}\b/.test(l),
  };
export const GROUPS = [...Object.keys(G), '상수', '잠정', '지울 것'];
const HAD = new Map();
/* 그 판에 정당하다고 적힌 줄 */ export const okOf = (at) => JSON.parse(text(at, 'docs/lines-ok.json') ?? '[]');
/* 엔진의 글 S 에서 무리마다의 줄 [{ at 파일:줄, say }]. list 는 정당한 줄: 빼지는 않으나 거기서 읽은 답은 안 따라간다 */ export const split = (S, list = []) => {
  const T = Object.fromEntries(GROUPS.map((g) => [g, []]));
  for (const [f, s] of S)
    if (/^engine\/[0-2]-/.test(f))
      s.split('\n').forEach((raw, i) => {
        const l = bare(raw),
          q = { at: `${f.slice(7)}:${i + 1}`, say: l.trim().slice(0, 170), all: l.trim() };
        for (const g in G) if (G[g](l)) T[g].push(q);
        if (raw.includes('잠정')) T['잠정'].push({ ...q, say: raw.trim().slice(0, 170) });
      });
  const ROWS = new Map([...S].map(([f, s]) => [f, s.split('\n').map((l) => bare(l).trim())])),
    fine = new Set(list.map((q) => q.file + '\t' + q.line)),
    R = reach(S, (f, n) => fine.has(f.slice(7) + '\t' + ROWS.get(f)[n - 1]));
  for (const g in R) {
    const had = new Set(T[g].map((q) => q.at));
    for (const [f, L] of R[g].lines)
      if (/^engine\/[0-2]-/.test(f))
        for (const [n, by] of L) {
          const l = ROWS.get(f)[n - 1],
            q = `${f.slice(7)}:${n}`,
            who = by.filter(Boolean);
          if (!had.has(q)) T[g].push({ at: q, say: (who.length ? `[${who.join(' · ')}] ` : '') + l.slice(0, 170), all: l });
        }
    T[g] = T[g].filter((q) => !R[g].drop.has('engine/' + q.at)).sort((a, b) => (a.at < b.at ? -1 : 1));
  }
  return T;
};
/* 그 판의 무리마다의 줄. 「지울 것」은 기준이 적힌 문서가 있을 때만 */ export const count = (at, list = okOf(at)) => {
  const id = JSON.stringify([at, list.map((q) => [q.file, q.line])]);
  if (HAD.has(id)) return HAD.get(id);
  const T = split(sources(at), list);
  for (const Q of asks(tree(at)).values()) for (const q of Q) if (q.kind === '숫자') T['상수'].push({ at: `${q.file.slice(7)}:${q.line}`, say: q.say });
  const D = doc(text(at, 'docs/BIG.md'));
  T['지울 것'] = D.base ? left(D, JSON.parse(text(at, 'docs/laws.json') ?? '[]')).map((e) => ({ at: e.ref, say: '' })) : null;
  HAD.set(id, T);
  return T;
};
/* 앞 판에서 뒤 판으로 무리마다 { g, was, now, more 새로 생긴 줄 } */ export const compare = (a, b) => {
  const list = [...okOf(a), ...okOf(b)],
    A = count(a, list),
    B = count(b, list);
  const R = GROUPS.map((g) => {
    if (!A[g] || !B[g]) return { g, was: A[g]?.length ?? null, now: B[g]?.length ?? null, more: [] };
    const had = new Map();
    for (const q of A[g]) had.set(q.say || q.at, (had.get(q.say || q.at) ?? 0) + 1);
    const more = B[g].filter((q) => {
      const n = had.get(q.say || q.at) ?? 0;
      had.set(q.say || q.at, n - 1);
      return n <= 0;
    });
    return { g, was: A[g].length, now: B[g].length, more };
  });
  return Object.assign(R, { from: a, at: b });
};
/* 앞 판에서 뒤 판 사이에 있던 시험의 기준을 바꾼 것. 검토하는 이가 까닭이 맞는지 본다 */ const lowered = (R) => {
  if (!R.from) return [];
  const J = judged(R.from, R.at ?? 'HEAD');
  return [`- 기준이 바뀐 시험: ${J.length}${J.length ? '. 까닭이 맞는지 본다' : ''}`, ...J.map((x) => `  - ${x.why ?? '**까닭 없음**'}: ${say(x).replace(/\n\s*/g, ' ')}`)];
};
export const grew = (R) => R.filter((r) => r.was !== null && r.now !== null && r.now > r.was);
/* 큰 법칙의 경우가 몇이나 나왔고, 지운 뒤 오래 다시 안 본 법칙이 무엇인가. 막지는 않되 검토 보고에 꼭 든다 */ export const seen = () => {
  const D = doc(text(null, 'docs/BIG.md')),
    L = JSON.parse(text(null, 'docs/laws.json') ?? '[]'),
    t = tally(D, L),
    U = unseen(D, L);
  return [`- 나온 경우: ${t.came}/${t.all} (반만 ${t.half} · 안 나옴 ${t.no} · 안 본 것 ${t.none})`, `- 지운 뒤 두 시간 넘게 경우를 다시 안 본 큰 법칙: ${U.map((u) => `${u.n} ${u.name}(${u.h.toFixed(0)}시간)`).join(' · ') || '없음'}`];
};
/* 검토 기록에 옮겨 적을 글 */ export const table = (R, why) => ['## 센 수', '', ...R.map((r) => `- ${r.g}: ${r.was ?? '못 셈'} → ${r.now ?? '못 셈'}${r.was !== null && r.now !== null && r.now !== r.was ? ` (${r.now > r.was ? '+' : ''}${r.now - r.was})` : ''}`), ...seen(), ...lowered(R), ...(why ? ['', `늘어난 까닭: ${why}`] : [])].join('\n');
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const A = process.argv.slice(2),
    show = GROUPS.find((g) => A.includes(g)),
    [a, b] = A.filter((x) => x !== show);
  if (show) for (const q of count(a ?? null)[show] ?? []) console.log(`${q.at}  ${q.say}`);
  else if (b) {
    const R = compare(a, b);
    console.log(table(R));
    for (const r of grew(R)) console.log(`\n${r.g} 이(가) 는 줄:\n` + r.more.map((q) => `  ${q.at}  ${q.say}`).join('\n'));
  } else for (const [g, L] of Object.entries(count(a ?? null))) console.log(`${g} ${L?.length ?? '못 셈'}`);
}
