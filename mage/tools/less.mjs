// 대원칙은 줄어야 들어간다(사용자 지시 2026-12-30 08:29 「규약과 검사로 확실하게 지켜지게 보장해」). 감사가 찾은 것을 적고만 넘겨 83개까지 쌓였다
// 검토를 띄울 때(pulse.mjs start), 합칠 때(merge.mjs), 줄기에 바로 커밋하거나 올릴 때(훅) 이 파일 하나가 앞 줄기와 새 판을 비교한다. 까닭을 적어 넘기는 길은 없다
//   node tools/less.mjs [앞] [뒤]                 막는 것과 수. 안 적으면 origin/wip-mind 와 지금 커밋
//   node tools/less.mjs lines [커밋]              갈리는 줄(물건 이름 · 표시 · 산 것인지 · 자세) 가운데 정당하다고 안 적힌 것 모두
//   node tools/less.mjs ok <파일:줄> "<까닭>"       그 줄은 정당하다. 물성이나 제 몸짓의 결과만 읽을 때다. 줄을 쓴 이는 못 적는다. 줄의 글이 바뀌면 다시 적어야 한다
// 새로 찾은 것과 새로 어긴 것을 가른다: 도구(reads · flipall · size · reach)가 짚은 줄이 앞 줄기에도 그대로 있었으면 앞의 수에도 더한다(issues.mjs found)
// 준 것으로 치는 것: 앞에 열려 있던 「대원칙」 지적이 「확인됨」이고, 딴 이가 돌려 본 「풀림」과 고친 커밋이 있다. 등급을 바꾸거나 묶거나 버리거나 지운 것은 남은 것으로 센다
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { git, text } from './big.mjs';
import { bare, count } from './count.mjs';
export const /* 이 번호의 검토를 지나는 묶음부터 */ FROM = 85,
  FOUR = ['물건 이름', '표시', '산 것인지', '자세'];
const OK = 'docs/lines-ok.json',
  LEDGER = 'docs/issues.json',
  KIND = '대원칙',
  key = (q) => q.file + '\t' + q.line,
  read = (at, f) => JSON.parse(text(at, f) ?? '[]'),
  can = (...a) => {
    try {
      return git(...a);
    } catch {
      return null;
    }
  },
  open = (o) => o.kind === KIND && (o.state === '열림' || o.state === '고침'),
  few = (L, n = 8) => L.slice(0, n).join(' · ') + (L.length > n ? ` … 모두 ${L.length}` : '');
export const /* 부르는 이. 가지의 이름에서 */ me = () => {
    const b = git('rev-parse', '--abbrev-ref', 'HEAD');
    return ['wip-mind', 'main'].includes(b) ? '메인' : b.startsWith('wip-') ? b.slice(4) : path.basename(git('rev-parse', '--show-toplevel')).replace(/^wt/, '');
  },
  /* 앞 줄기에 이 규약이 벌써 들었나. 검토의 기록이 없는 폴더에서 올릴 때도 막으려고 본다 */ began = (at) => text(at, OK) !== null;

/* 고친 커밋이 정말 있고 그 판에 들었고 장부 말고 다른 것을 바꿨나 */ const mended = (c, at) => {
  if (!c || can('rev-parse', '-q', '--verify', c + '^{commit}') === null) return '고친 커밋이 없다';
  if (can('merge-base', '--is-ancestor', c, at || 'HEAD') === null) return `고친 커밋 ${c}가 이 판에 없다`;
  const F = (can('diff', '--name-only', c + '^1', c) ?? '').split('\n').filter((f) => f && !/docs\/(issues|lines-ok)\.json$/.test(f));
  return F.length ? null : `${c}는 장부만 바꾼 커밋이다`;
};
const same = (a, b) => !!a && !!b && a.split(' · ').some((x) => b.split(' · ').includes(x));
/* 자로 새로 찾은 옛 어긋남인가: 도구가 짚은 줄이 모두 앞 줄기에도 그 글로 있었고, 앞 장부가 벌써 짚은 줄이 아니다 */ export const TOOLS = ['reads', 'flipall', 'size', 'reach'];
const ancient = (o, base, had) => {
  if (!base || !TOOLS.includes(o.old?.tool) || !o.old.at?.length) return false;
  return o.old.at.every((q) => !had.has(key(q)) && (text(base, 'engine/' + q.file) ?? '').split('\n').some((l) => bare(l).trim() === q.line));
};
/* 앞의 장부와 뒤의 장부. { was 앞에 열린 수, now 남은 수, faked 수만 준 것 [번호, 까닭], more 새로 적힌 것, old 그 가운데 앞 줄기에도 있던 것을 도구로 새로 찾은 것 }. base 앞 줄기. old 는 앞에 열린 수에도 더한다: 숨기지 않고 적은 것이 막히지 않게, 그러나 그것으로 수가 준 것이 되지는 않게 */ export const fell = (A, B, at, base) => {
  const was = A.filter(open),
    M = new Map(B.map((o) => [o.id, o])),
    had = new Set(was.map((o) => o.id)),
    faked = [];
  let left = 0;
  for (const o of was) {
    const n = M.get(o.id),
      why = !n ? '장부에서 사라졌다' : n.kind !== KIND ? `등급이 바뀌었다: ${n.kind}` : open(n) ? '' : n.state !== '확인됨' ? `${n.state}이라고만 적었다` : n.ran?.say !== '풀림' ? '「ran 풀림」이 없다' : same(n.ran.by, n.fix?.by) ? '고친 이가 스스로 풀림을 적었다' : mended(n.fix?.at, at);
    if (why === null) continue;
    left++;
    if (why) faked.push([o.id, why]);
  }
  const fresh = B.filter((o) => open(o) && !had.has(o.id)),
    lines = new Set(A.flatMap((o) => (o.old?.at ?? []).map(key))),
    old = [];
  for (const o of fresh)
    if (!A.some((x) => x.id === o.id) && ancient(o, base, lines)) {
      old.push(o.id);
      /* 같은 줄을 여럿으로 쪼개 적어 앞의 수를 불리지 못한다 */ for (const q of o.old.at) lines.add(key(q));
    }
  return { was: was.length + old.length, now: left + fresh.length, faked, more: fresh.map((o) => o.id).filter((n) => !old.includes(n)), old };
};

/* 줄을 쓴 이. 훅이 커밋마다 「Wip: 가지」를 적는다. 그 앞의 커밋은 어느 가지의 줄기에 바로 놓였는지로 가린다 */ const WHO = new Map(),
  BLAME = new Map();
let CHAINS;
const writer = (c) => {
  if (WHO.has(c)) return WHO.get(c);
  const t = git('show', '-s', '--format=%B', c).match(/^Wip: (\S+)$/m)?.[1];
  CHAINS ??= (can('for-each-ref', '--format=%(refname)', 'refs/remotes/origin/wip-*') ?? '').split('\n').filter((r) => r && !/\/wip-(mind|many\d*)$/.test(r)).map((r) => [r.replace(/.*\/wip-/, ''), new Set(git('rev-list', '--first-parent', '-n', '400', r).split('\n'))]);
  const W = t ? [t] : CHAINS.filter(([, S]) => S.has(c)).map(([n]) => n);
  WHO.set(c, W);
  return W;
};
/* 그 판의 그 파일에서 그 글을 마지막으로 쓴 커밋들 */ const blame = (at, file, hit) => {
  const k = at + ' ' + file;
  if (!BLAME.has(k)) BLAME.set(k, (can('blame', '--line-porcelain', ...(at ? [at] : []), '--', file) ?? '').split(/\n(?=[0-9a-f]{40} \d+ \d+)/).map((s) => [s.slice(0, 40), s.slice(s.indexOf('\n\t') + 2)]));
  return BLAME.get(k).filter(([, l]) => hit(l)).map(([c]) => c);
};
/* 새로 적은 정당한 줄이 받을 만한가. 아니면 까닭 */ const unfit = (q, at) => {
  if (!(q.why?.trim().length >= 8)) return '까닭이 짧다';
  if (!q.by) return '적은 이가 없다';
  const E = blame(at, OK, (l) => l.includes(JSON.stringify(q.line)) && l.includes(JSON.stringify(q.file)));
  if (E.length && E.some((c) => !/^0+$/.test(c) && !writer(c).includes(q.by))) return `적은 이는 ${q.by}라는데 커밋한 이는 ${[...new Set(E.flatMap(writer))].join(' · ') || '모름'}이다`;
  const L = blame(at, 'engine/' + q.file, (l) => bare(l).trim() === q.line);
  if (!L.length) return '그런 줄이 없다';
  for (const c of L) {
    if (/^0+$/.test(c)) return '아직 커밋 안 한 줄이다. 줄을 쓴 이가 적는 셈이다';
    const W = writer(c);
    /* 이름을 남기는 훅이 없던 때의 줄은 이 규약 앞의 것이다 */ if (!W.length && !git('ls-tree', '--full-tree', '--name-only', c, 'tools/hooks/prepare-commit-msg')) continue;
    if (!W.length) return `누가 쓴 줄인지 모른다(${c.slice(0, 8)})`;
    if (W.length === 1 && W[0] === q.by) return `${q.by}가 제가 쓴 줄을 적었다(${c.slice(0, 8)})`;
  }
  return null;
};
/* 그 판의 갈리는 줄 가운데 정당하다고 안 적힌 것. 같은 글이 여럿이면 적힌 수만큼만 뺀다 */ export const bad = (at, list) => {
  const T = count(at, list),
    N = new Map();
  for (const q of list) N.set(key(q), Math.max(N.get(key(q)) ?? 0, q.n ?? 1));
  return Object.fromEntries(FOUR.map((g) => {
    const had = new Map(N);
    return [g, T[g].filter((q) => {
      const k = q.at.replace(/:\d+$/, '') + '\t' + q.all,
        n = had.get(k) ?? 0;
      had.set(k, n - 1);
      return n <= 0;
    })];
  }));
};
const parts = (at) => (at === null ? git('ls-files', '-co', '--exclude-standard', '--', 'engine/2-mind/parts') : at === '' ? git('ls-files', '--', 'engine/2-mind/parts') : git('ls-tree', '-r', '--name-only', at, '--', 'engine/2-mind/parts')).split('\n').filter(Boolean);
/* 앞 줄기 was 에서 새 판 now 로. now 가 '' 이면 커밋에 올린 것. only 면 엔진이 그대로라 줄지 않아도 되고 수만 줄이는 것과 느는 것만 막는다. { why 막는 까닭들, was, now, lines } */ export const less = (was, now, { only = false } = {}) => {
  const why = [],
    I = fell(read(was, LEDGER), read(now, LEDGER), now, was);
  if (I.faked.length) why.push(`수만 줄인 「대원칙」 지적 ${I.faked.length}: ${few(I.faked.map(([n, s]) => `${n}(${s})`))}. 「ran 풀림」과 고친 커밋이 있어야 준 것이다`);
  if (!only && I.was && I.now >= I.was) why.push(`열린 「대원칙」 지적이 앞 줄기보다 줄지 않았다(${I.was} → ${I.now}${I.more.length ? `, 새로 적힌 것 ${I.more.length}` : ''}${I.old.length ? `, 도구로 새로 찾은 옛 것 ${I.old.length}은 두 쪽에 다 셌다` : ''}). 하나라도 더 고친다`);
  const O0 = read(was, OK),
    K0 = new Set(O0.map(key)),
    O1 = read(now, OK),
    odd = O1.filter((q) => !K0.has(key(q))).map((q) => [q, unfit(q, now)]).filter(([, s]) => s),
    no = new Set(odd.map(([q]) => q)),
    fit = O1.filter((q) => !no.has(q));
  if (odd.length) why.push(`정당한 줄의 목록(${OK})에 못 받는 것 ${odd.length}:\n${odd.slice(0, 8).map(([q, s]) => `    ${s}: ${q.file}  ${q.line.slice(0, 90)}`).join('\n')}`);
  const A = bad(was, [...O0, ...fit]),
    B = bad(now, fit),
    lines = Object.fromEntries(FOUR.map((g) => [g, [A[g].length, B[g].length]]));
  for (const g of FOUR)
    if (B[g].length > A[g].length) {
      const had = new Set(A[g].map((q) => q.say));
      why.push(`갈리는 줄이 늘었다: ${g} ${A[g].length} → ${B[g].length}. 까닭을 적어 넘길 수 없다\n${B[g].filter((q) => !had.has(q.say)).slice(0, 8).map((q) => `    ${q.at}  ${q.say.slice(0, 120)}`).join('\n')}`);
    }
  const P = parts(was),
    Q = parts(now);
  if (Q.length > P.length) why.push(`판단의 갈래(engine/2-mind/parts/)가 늘었다: ${P.length} → ${Q.length}. 새것: ${few(Q.filter((f) => !P.includes(f)).map((f) => path.basename(f)))}. 더하지 않는다`);
  return { why, was: I.was, now: I.now, old: I.old, more: I.more, lines };
};
/* 보고의 첫머리 */ export const head = (was, L, at) => {
  const I = fell(read(was, LEDGER), L, at, was),
    d = I.now - I.was;
  return `열린 대원칙 지적 ${I.now}(앞보다 ${d > 0 ? '+' : ''}${d})${I.old.length ? `, 도구로 새로 찾은 옛 것 ${I.old.length}` : ''}`;
};
export const engine = (a, b) => !!git('diff', '--name-only', ...(b === '' ? ['--cached', a] : [a, b]), '--', 'engine', ':(exclude)engine/test');

if (process.argv[1] && fs.existsSync(process.argv[1]) && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const [a, b, c] = process.argv.slice(2),
    stop = (s) => (console.error(s), process.exit(1));
  if (a === 'commit') {
    /* pre-commit. 줄기에 바로 커밋하는 길 */ if (!['wip-mind', 'main'].includes(git('rev-parse', '--abbrev-ref', 'HEAD'))) process.exit(0);
    const P = new URL('../run/pulse.json', import.meta.url),
      n = fs.existsSync(P) ? JSON.parse(fs.readFileSync(P, 'utf8')).reviews.at(-1)?.n ?? 0 : 0;
    if (n < FROM && !began('HEAD')) process.exit(0);
    const R = less('HEAD', '', { only: !engine('HEAD', '') });
    if (R.why.length) stop('막힘: 줄기에 바로 커밋할 수 없다\n' + R.why.map((s) => '  ' + s).join('\n'));
  } else if (a === 'lines') {
    const B = bad(b ?? null, read(b ?? null, OK)),
      T = count(b ?? null);
    for (const g of FOUR) {
      console.log(`\n${g} ${T[g].length}, 그 가운데 정당하다고 적힌 것을 뺀 것 ${B[g].length}`);
      for (const q of B[g]) console.log(`  ${q.at}  ${q.say}`);
    }
  } else if (a === 'ok') {
    const [file, n] = (b ?? '').split(/:(?=\d+$)/),
      T = count(null),
      q = FOUR.flatMap((g) => T[g]).find((x) => x.at === `${file}:${n}`);
    if (!q) stop('갈리는 줄로 안 세는 줄이다: ' + b);
    const L = read(null, OK),
      e = { file, line: q.all, why: c ?? '', by: me() },
      s = unfit(e, null);
    if (s) stop('막힘: ' + s);
    if (L.some((x) => key(x) === key(e))) stop('벌써 적혀 있다');
    L.push(e);
    fs.writeFileSync(new URL('../' + OK, import.meta.url), '[\n' + L.map((o) => JSON.stringify(o)).join(',\n') + '\n]\n');
    console.log(`적음(${e.by}): ${b}`);
  } else {
    const was = a ?? 'origin/wip-mind',
      R = less(was, b ?? 'HEAD');
    console.log(`열린 대원칙 지적 ${R.was} → ${R.now}(도구로 새로 찾은 옛 것 ${R.old.length}은 두 쪽에 다 셈, 새로 적힌 것 ${R.more.length})\n갈리는 줄(정당한 것 뺌) ${FOUR.map((g) => `${g} ${R.lines[g].join(' → ')}`).join(' · ')}`);
    if (R.why.length) stop('막힘:\n' + R.why.map((s) => '  ' + s).join('\n'));
    console.log('들일 수 있다');
  }
}
