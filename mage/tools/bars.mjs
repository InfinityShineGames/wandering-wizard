// 시험의 기준이 낮아졌나. 있던 시험의 단언(ok.… · assert.… · 그것을 부르는 것)이 바뀌거나 지워진 데를 찾고, 까닭이 적혀 있는지 본다
// 12-29에 바닥 하나가 3분의 1에서 50분의 1로 낮아져 시험이 지나갔는데 합치는 문은 몰랐다
//   node tools/bars.mjs <앞 커밋> [뒤 커밋]     바뀐 데와 적힌 까닭
// 까닭은 그 고침의 커밋 메시지에 시험마다 한 줄. 이미 커밋했으면 빈 커밋(git commit --allow-empty)에 적는다. 카드에 적어도 된다
//   기준: <파일> › <시험의 이름 앞머리> <앞> → <뒤>, <까닭>
// 못 찾는 것: 장면의 처음 값이나 표에 적힌 수를 바꾼 것. 이름 붙은 숫자(const NEAR = 0.1)는 단언에 쓰였으면 찾는다
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const DIR = fileURLToPath(new URL('../..', import.meta.url)),
  git = (...a) => execFileSync('git', a, { cwd: DIR, encoding: 'utf8', maxBuffer: 1 << 28 });
const quote = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
/* 시험 파일의 글에서 시험마다의 { like 이름의 무늬, text 그 글 } */ export const cases = (src) => {
  const M = [...(src ?? '').matchAll(/^( *)(?:test|yet)\(\s*(`(?:\\.|[^`\\])*`|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*")/gm)];
  return new Map(
    M.map((m, i) => {
      const name = m[2].slice(1, -1).replace(/\\(['"`\\])/g, '$1'),
        /* 바로 위의 주석 한 줄까지 그 시험의 글로 친다 */ up = src.lastIndexOf('\n', m.index - 2) + 1,
        from = /^\s*(\/\/|\/\*)/.test(src.slice(up, m.index)) ? up : m.index;
      return [name, { like: name.split(/\$\{[^}]*\}/).map(quote).join('.*'), text: src.slice(from, M[i + 1]?.index ?? src.length), from }];
    }),
  );
};
/* 그 글의 단언 줄들. 거기 쓰인 이름 붙은 숫자는 값까지 */ const claims = (text, src) => {
  const help = [...src.matchAll(/\bconst (\w+) = \([^\n]*?\) =>[^\n]*\b(?:ok|assert)\.\w+\(/g)].map((m) => m[1]),
    nums = new Map([...src.matchAll(/\b([A-Za-z]\w+) = (-?[\d.]+(?:e-?\d+)?(?: ?[*/] ?[\d.]+)*)\s*[,;]/g)].map((m) => [m[1], m[2]])),
    like = new RegExp(`\\b(?:ok|assert)\\.\\w+\\(${help.length ? `|(?<!const )\\b(?:${help.join('|')})\\(` : ''}`);
  return text
    .split('\n')
    .map((l) => l.replace(/\/\*.*?\*\//g, '').replace(/(^|\s)\/\/.*$/, '').trim())
    .filter((l) => like.test(l))
    .map((l) => l + [...new Set(l.match(/\b[A-Za-z_]\w*\b/g))].filter((w) => nums.has(w)).map((w) => ` [${w} = ${nums.get(w)}]`).join(''));
};
/* 파일마다 시험마다의 단언. 시험 밖의 것은 「머리」 */ const all = (T) =>
  Object.entries(T).flatMap(([f, src]) => {
    const C = [...cases(src)],
      first = Math.min(...C.map(([, c]) => c.from), src.length);
    return [{ f, n: '머리', L: claims(src.slice(0, first), src) }, ...C.map(([n, c]) => ({ f, n, L: claims(c.text, src) }))];
  });
/* 앞의 글들과 뒤의 글들({ 파일: 글 })에서 없어진 단언이 있는 시험 [{ f, n, was 없어진 줄, now 새로 생긴 줄, gone 시험째 없어졌나 }] */ export const bars = (A, B) => {
  const P = all(A),
    Q = all(B),
    less = (L, M) => {
      const R = [...M];
      return L.filter((l) => {
        const i = R.indexOf(l);
        return i < 0 || !R.splice(i, 1);
      });
    },
    /* 뒤에 새로 생긴 시험의 단언. 이름을 바꾸거나 딴 시험으로 옮긴 것을 가린다 */ fresh = Q.filter((q) => !P.some((p) => p.n === q.n && (p.f === q.f || q.n !== '머리'))).flatMap((q) => q.L);
  return P.flatMap((p) => {
    const q = Q.find((x) => x.f === p.f && x.n === p.n) ?? (p.n === '머리' ? null : Q.find((x) => x.n === p.n));
    const was = less(less(p.L, q?.L ?? []), fresh);
    return was.length ? [{ f: p.f, n: p.n, was, now: q ? less(q.L, p.L) : [], gone: !q }] : [];
  });
};
/* 두 커밋에서 달라진 시험 파일들의 글 [앞, 뒤] */ const changed = (a, b) => {
  const F = git('diff', '--name-only', '--no-renames', '-z', a, b, '--', 'mage/engine/test/').split('\0').filter((f) => f.endsWith('.js')),
    of = (c) => {
      const has = new Set(F.length ? git('ls-tree', '-r', '-z', '--name-only', c, '--', ...F).split('\0') : []);
      return Object.fromEntries(F.filter((f) => has.has(f)).map((f) => [f.slice(17, -3).replace(/\.test$/, ''), git('show', `${c}:${f}`)]));
    };
  return [of(a), of(b)];
};
/* 두 커밋 사이에 적힌 까닭의 줄들. 커밋 메시지와 새 카드에서 */ export const notes = (a, b) => {
  const cards = (c) => {
      try {
        return JSON.parse(git('show', `${c}:mage/docs/laws.json`));
      } catch {
        return [];
      }
    },
    had = new Set(cards(a).map((o) => JSON.stringify(o)));
  return [...git('log', '--no-merges', '--format=%B', `${a}..${b}`).split('\n'), ...cards(b).filter((o) => !had.has(JSON.stringify(o))).flatMap((o) => Object.values(o).flat().filter((v) => typeof v === 'string').flatMap((v) => v.split('\n')))].map((l) => l.trim().replace(/^- /, '')).filter((l) => l.startsWith('기준:'));
};
/* 바뀐 시험마다 까닭을 잇는다. why 가 없으면 안 적힌 것 */ export const judged = (a, b) => {
  const X = bars(...changed(a, b)),
    N = X.length ? notes(a, b) : [];
  return X.map((x) => {
    const key = x.n.slice(0, 6),
      line = N.find((l) => new RegExp(`^기준: *${quote(x.f)} › `).test(l) && l.includes('› ' + key) && /→.*[,，] *\S.{7,}$/.test(l));
    /* 가지끼리 서로의 커밋을 받아 두므로, 그 줄을 바꾼 커밋이 누구의 것인지 함께 말한다 */ const by = line ? null : git('log', '--no-merges', '-1', '--format=%h %s', '-S' + x.was[0].replace(/ \[\w+ = [^\]]*\]/g, ''), `${a}..${b}`, '--', 'mage/engine/test/').trim();
    return { ...x, by, why: line?.replace(/^기준: */, '') ?? null };
  });
};
export const say = (x) => `${x.f} › ${x.n.slice(0, 60)}${x.gone ? ' (시험째 없어짐)' : ''}\n${x.was.slice(0, 4).map((l) => `      - ${l.slice(0, 170)}`).join('\n')}${x.was.length > 4 ? `\n      … 없어진 줄 모두 ${x.was.length}` : ''}${x.now.length ? '\n' + x.now.slice(0, 4).map((l) => `      + ${l.slice(0, 170)}`).join('\n') : ''}${x.by ? `\n      바꾼 커밋 ${x.by.slice(0, 90)}` : ''}`;
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const [a, b = 'HEAD'] = process.argv.slice(2);
  if (!a) {
    console.error('bars.mjs <앞 커밋> [뒤 커밋]');
    process.exit(4);
  }
  const J = judged(a, b);
  for (const x of J) console.log(`${x.why ? '적힘  ' + x.why : '까닭 없음'}\n    ${say(x)}`);
  console.log(`기준이 바뀐 시험 ${J.length}, 까닭이 없는 것 ${J.filter((x) => !x.why).length}`);
  process.exit(J.some((x) => !x.why) ? 1 : 0);
}
