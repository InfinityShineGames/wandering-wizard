// 법칙의 문을 일부러 어겨 본다. 임시로 받은 곳에서 규칙마다 한 번씩 어기고, 막혀야 할 것이 막히고 지나가야 할 것이 지나가는지 잰다
//   node tools/gate.mjs        지금 커밋된 도구로 돌린다. 하나라도 어긋나면 1로 끝난다
// 엔진을 돌리지 않는다. 고치는 줄은 「지울 것」 가운데 아직 그대로 있는 상수에서 고른다
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
const SRC = fileURLToPath(new URL('../..', import.meta.url)),
  TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-')),
  R = TMP + '/w',
  M = R + '/mage',
  run = (cmd, a, cwd = R, input) => {
    const r = spawnSync(cmd, a, { cwd, encoding: 'utf8', input, env: { ...process.env, GIT_EDITOR: 'true', GIT_AUTHOR_NAME: 'gate', GIT_AUTHOR_EMAIL: 'gate@localhost', GIT_COMMITTER_NAME: 'gate', GIT_COMMITTER_EMAIL: 'gate@localhost' } });
    return { ok: r.status === 0, out: (r.stdout ?? '') + (r.stderr ?? '') };
  },
  git = (...a) => run('git', a),
  must = (r) => {
    if (!r.ok) throw new Error(r.out);
    return r.out.trim();
  },
  /* 열 배와 십분의 일을 돌리는 시험. 그것이 없는 카드를 막는지는 따로 본다 */ PAIR = 'gate#까닭을 바꾸면',
  bareLaws = (...a) => run('node', ['tools/laws.mjs', ...a], M),
  laws = (...a) => bareLaws(...a, ...(a[0] === 'add' && ['지움', '물성', '경우'].includes(a[2]) ? ['--pair', PAIR] : [])),
  pulse = (...a) => run('node', ['tools/pulse.mjs', ...a], M),
  save = (m = 'x') => (must(git('add', '-A')), git('commit', '-qm', m)),
  read = (f) => fs.readFileSync(M + '/' + f, 'utf8'),
  write = (f, s) => fs.writeFileSync(M + '/' + f, s),
  edit = (f, fn) => write(f, fn(read(f))),
  cards = () => JSON.parse(read('docs/laws.json')),
  put = (L) => write('docs/laws.json', '[\n' + L.map((o) => JSON.stringify(o)).join(',\n') + '\n]\n'),
  line = (f, n, fn) =>
    edit(f, (s) => {
      const T = s.split('\n'),
        v = fn(T[n - 1]);
      v === null ? T.splice(n - 1, 1) : (T[n - 1] = v);
      return T.join('\n');
    }),
  /* 고친 이가 스스로 깨 본 장면 둘 */ broke = (id = cards().at(-1).id) => must(laws('broke', String(id), '줄의 무게를 두 배로 → 당김 10 → 20', '그대로: 이름만 바꾼 줄 → 당김 10 → 10')),
  note = (id, two = '') => (fs.mkdirSync(M + '/docs/laws', { recursive: true }), write(`docs/laws/${id}${two}.md`, '짐작과 돌린 결과. '.repeat(40)));
const res = [];
let from = '';
const seen = (what, r, want, say) => {
    const ok = r.ok === want && (!say || r.out.includes(say));
    res.push(ok);
    console.log(`${ok ? '맞음' : '어긋남'}  ${what} → ${r.ok ? '지나감' : '막힘'}${ok ? '' : `\n${r.out.slice(0, 1500)}`}`);
  },
  block = (what, r, say) => seen(what, r, false, say),
  pass = (what, r, say) => seen(what, r, true, say),
  fresh = (at = from) => {
    git('merge', '--abort');
    must(git('checkout', '-qf', '-B', 'work', at));
    must(git('clean', '-fdq'));
  };
try {
  must(run('git', ['clone', '-q', '--shared', SRC, R], TMP));
  must(git('config', 'core.hooksPath', 'tools/hooks'));
  /* 카드가 댈 시험 */ write('engine/test/gate.test.js', "import test from 'node:test';\ntest('까닭을 바꾸면 달라진다', () => [10, 0.1].map((x) => x));\ntest('한쪽만 바꾼다', () => [10].map((x) => x));\n");
  must(git('add', '-A'));
  must(git('commit', '-q', '--no-verify', '-m', '시험 하나'));
  from = must(git('rev-parse', 'HEAD'));
  fresh();
  const B = await import(pathToFileURL(M + '/tools/big.mjs')),
    D = B.doc(read('docs/BIG.md')),
    T = B.tree(null),
    /* 제 줄에 홀로 있는 상수 */ E = B.left(D, cards())
      .filter((e) => /^[A-Z]{3,}$/.test(e.name) && e.file.startsWith('2-law/'))
      .map((e) => ({ e, s: B.stays(T, D.base, e), n: [...D.laws.values()].find((l) => l.refs.some((x) => x.ref === e.ref)).n }))
      .filter(({ e, s }) => s?.like === 1 && B.copies(T, B.print(e, D.base)) === 1 && /^\s*(const )?([^=]*\*\/ )?[A-Z]+ = [\d.]+[,;]$/.test(read(s.file).split('\n')[s.line - 1])),
    [a, b, c] = E.filter(({ s }, i) => E.findIndex((x) => x.s.file === s.file) === i),
    N = D.all.size,
    now = () => +laws('big').out.match(/모두 남음 (\d+)/)[1],
    was = now(),
    other = 'engine/2-law/tug.js';
  if (!c) throw new Error('고를 상수가 모자란다');

  console.log('\n카드');
  edit(other, (s) => s + '\n// 바꿈\n');
  block('카드 없이 엔진을 바꾼다', save(), '카드가 없다');
  block('옛 꼴로 문장을 적는다', laws('add', '세계', '새 법칙 한 문장', '2-law/tug.js:SEC', '장면'));
  block('없는 번호로 적는다', laws('add', '99', '경우', '2-law/tug.js:SEC', '장면'), '없다');
  block('없는 파일을 적는다', laws('add', a.n, '경우', '2-law/none.js:SEC', '장면'), '파일');
  put([...cards(), { id: 9001, kind: '세계', law: '손으로 적은 옛 꼴', where: ['x'], scene: 'y', at: '12-28 23:00' }]);
  block('큰 법칙 번호가 없는 카드를 손으로 적는다', save(), '번호나 무엇을');
  put([...cards().slice(0, -1), { id: 9001, big: '밖', fill: '경우', where: ['x'], scene: 'y', at: '12-28 23:00' }]);
  block('「큰 법칙 밖」이라고 손으로 적는다', save(), '밖');
  put([...cards().slice(0, -1), { id: 9001, big: a.n, fill: '지움', where: ['x'], scene: 'y', at: '12-28 23:00' }]);
  block('「지움」인데 지운 줄이 없다', save(), '안 줄었다');
  put(cards().slice(0, -2));
  block('카드를 지운다', save(), '사라졌다');
  fresh();
  edit(other, (s) => s + '\n// 바꿈\n');
  const one = (...p) => bareLaws('add', a.n, '경우', '2-law/tug.js:SEC', '장면', ...p);
  block('까닭의 크기를 바꾼 시험을 안 댄다', one(), '십분의 일');
  block('없는 시험을 댄다', one('--pair', 'gate#없는 시험이다'), '시작하는 시험이 없다');
  block('없는 파일을 댄다', one('--pair', 'nowhere#까닭을 바꾸면'), '없다');
  block('열 배만 돌리는 시험을 댄다', one('--pair', 'gate#한쪽만 바꾼다'), '다 돌리지 않는다');
  line(other, 1, (s) => s + ' // 엔진을 바꿈');
  block('엔진을 바꾸고 무엇을 읽는지 없이 none 을 적는다', bareLaws('none', '빠르기만 고친 것이다'), '무엇을 읽');
  fresh();
  edit(other, (s) => s + '\n// 바꿈\n');
  must(laws('add', a.n, '경우', '2-law/tug.js:SEC', '가릴 장면'));
  block('스스로 깨 본 장면을 안 적는다', save(), '스스로 깨 본 것이 없다');
  {
    const id = String(cards().at(-1).id);
    block('깨 본 장면을 하나만 적는다', laws('broke', id, '줄의 무게를 두 배로 → 당김 10 → 20'), '둘 이상');
    block('안 달라져야 하는 장면 없이 적는다', laws('broke', id, '줄의 무게를 두 배로 → 당김 10 → 20', '줄을 세 배로 → 당김 10 → 30'), '그대로');
    block('돌린 값 없이 적는다', laws('broke', id, '줄의 무게를 두 배로 하면 더 당긴다', '그대로: 이름만 바꾸면 그대로다'), '돌린 값');
  }
  broke();
  pass('큰 법칙의 경우를 채웠다고 적는다', save());
  for (const [f, fn] of [['engine/3-run/build.js', (s) => s + '\n// 바꿈\n'], ['engine/0-land/matter.json', (s) => s.trimEnd() + '\n\n']]) {
    fresh();
    edit(f, fn);
    block(`${f.slice(7)} 을(를) 카드 없이 바꾼다`, save(), '카드가 없다');
  }
  fresh();
  edit('engine/test/yard.js', (s) => s + '\n// 바꿈\n');
  pass('시험만 바꾼 것은 카드 없이 지나간다', save());

  console.log('\n지울 것의 수');
  fresh();
  block('줄을 그대로 두고 지웠다고 한다', laws('add', a.n, '지움', a.e.ref, '장면'), '아직');
  const full = read(a.s.file).split('\n')[a.s.line - 1],
    /* 정한 줄도 쓰는 데도 함께 없앤다 */ cut = () => (line(a.s.file, a.s.line, () => null), edit(a.s.file, (s) => s.replace(new RegExp('\\b' + a.e.name + '\\b', 'g'), 'from.gate')));
  line(a.s.file, a.s.line, () => null);
  block('정한 줄만 지우고 쓰는 데는 둔 채 지웠다고 한다', laws('add', a.n, '지움', a.e.ref, '장면'), '아직');
  fresh();
  cut();
  pass('줄이 안 보여도 카드가 없으면 수는 그대로다', { ok: now() === was, out: `${was} ${now()}` });
  edit(other, (s) => s + '\n' + read(a.s.file).split('\n').slice(a.s.line - 3, a.s.line - 1).join('\n') + '\n' + full + '\n' + read(a.s.file).split('\n').slice(a.s.line - 1, a.s.line + 2).join('\n'));
  block('딴 파일로 옮기고 지웠다고 한다', laws('add', a.n, '지움', a.e.ref, '장면'), '아직 있다');
  fresh();
  /* 둘레까지 다시 쓰며 새 파일로 */ cut();
  write('engine/2-law/fresh.js', `export const ${a.e.name} = 1;\n`);
  block('새 파일에 다시 쓰고 지웠다고 한다', laws('add', a.n, '지움', a.e.ref, '장면'), 'fresh.js');
  fresh();
  line(a.s.file, a.s.line, (l) => l.replace(a.e.name, a.e.name + 'X'));
  block('이름만 바꾸고 지웠다고 한다', laws('add', a.n, '지움', a.e.ref, '장면'));
  fresh();
  line(a.s.file, a.s.line, (l) => l.replace(/= [\d.]+/, '= 77'));
  block('숫자만 바꾸고 지웠다고 한다', laws('add', a.n, '지움', a.e.ref, '장면'), a.s.file);
  fresh();
  edit('docs/BIG.md', (s) => s.split('`' + a.e.ref + '`').join('그 줄'));
  block('문서에서 지울 줄을 지운다', save(), '문서에서 사라졌다');
  fresh();
  edit('docs/BIG.md', (s) => s.split('`' + a.e.ref + '`').join('`' + a.e.ref + '`(남긴다)'));
  block('문서의 지울 줄에 (남긴다)를 붙인다', save(), '문서에서 사라졌다');
  fresh();
  edit('docs/BIG.md', (s) => s.replace(/^지울 줄의 기준: .*$/m, '지울 줄의 기준: ' + from.slice(0, 7)));
  block('기준 커밋을 바꾼다', save(), '기준');
  fresh();
  edit('docs/BIG.md', (s) => s.replace('`' + a.e.ref + '`', '`' + a.e.ref + '` · `2-law/tug.js:1 NOTHERE`'));
  block('없는 줄을 지울 것에 더한다', save(), '이름이 없다');
  fresh();
  /* 베낀다: 그 줄과 둘레를 딴 파일에 */ {
    const S = read(a.s.file).split('\n');
    edit(other, (s) => s + '\n' + S.slice(a.s.line - 4, a.s.line + 3).join('\n') + '\n');
    must(laws('none', '베껴 본다. 문을 어겨 보는 것', '아무 물성도 안 읽는다. 문을 어겨 보는 것'));
  }
  block('지울 줄을 딴 데에 베낀다', save(), '늘었다');
  fresh();
  cut();
  pass('정말 지우고 적는다', laws('add', a.n, '지움', a.e.ref, '장면'));
  const mine = cards().at(-1).id,
    did = save();
  pass(`그 커밋(남은 것 ${was} → ${was - 1})`, { ok: did.ok && now() === was - 1, out: did.out + now() });
  const gone = must(git('rev-parse', 'HEAD'));
  line(a.s.file, a.s.line, (l) => full + '\n' + l);
  must(laws('none', '되살려 본다. 문을 어겨 보는 것', '아무 물성도 안 읽는다. 문을 어겨 보는 것'));
  block('지운 줄을 되살린다', save(), '아직');
  fresh(gone);
  block('같은 줄을 두 번 지웠다고 한다', laws('add', a.n, '지움', a.e.ref, '장면'), '벌써');

  console.log('\n숫자와 거르는 줄');
  for (const [what, l, kind] of [
    ['새 대문자 상수', 'const GATEWAY = 0.37;', '숫자'],
    ['alive 로 거르는 줄', 'export const g1 = (b) => { if (!b.alive) return null; };', '거름'],
    ['twig 로 거르는 줄', 'export const g2 = (t) => { for (const x of t) if (x.twig) continue; };', '거름'],
    ['parts.length 로 거르는 줄', 'export const g3 = (o) => (o.parts.length > 1 ? 0 : 1);', '거름'],
    ['사람인지로 거르는 줄', 'export const g4 = (w, k) => { if (!w.bodies.of(k)) return 0; };', '거름'],
  ]) {
    fresh();
    edit(other, (s) => s + '\n' + l + '\n');
    must(laws('add', a.n, '경우', '2-law/tug.js:SEC', '장면'));
    broke();
    block(what, save(), '없다');
    const id = String(cards().at(-1).id);
    for (const q of laws('ask').out.trim().split('\n')) must(laws('src', id, q.split('  ')[1], '잠정. 문을 어겨 보는 것'));
    if (kind === '숫자') {
      block(`${what}에 온 데만 적고 「묻는 둘」에 답을 안 한다`, save(), '묻는 둘');
      must(laws('need', id, '넣은 엔진에서는 아이가 깨고 뺀 엔진에서는 안 깬다', '3', '0'));
      block('더한 수를 적게 적는다', save(), '더한 수를');
      must(laws('need', id, '넣은 엔진에서는 아이가 깨고 뺀 엔진에서는 안 깬다', '3', '1'));
    }
    pass(`${what}에 온 데나 까닭을 적는다`, save());
  }

  fresh();
  edit('engine/0-land/matter.json', (s) => {
    const o = JSON.parse(s);
    Object.values(o.mats)[0].gateway = 1;
    return JSON.stringify(o, null, 1);
  });
  must(laws('add', a.n, '물성', '0-land/matter.json:gateway', '장면'));
  broke();
  block('새 물성을 온 데 없이 넣는다', save(), '새 물성');
  must(laws('src', String(cards().at(-1).id), '물성:gateway', '잠정. 문을 어겨 보는 것'));
  block('새 물성에 「묻는 둘」의 답이 없다', save(), '묻는 둘');
  must(laws('need', String(cards().at(-1).id), '넣은 엔진에서는 아이가 깨고 뺀 엔진에서는 안 깬다', '2', '1'));
  pass('새 물성에 온 데와 둘의 답을 적는다', save());

  console.log('\n판정');
  fresh(gone);
  note(mine);
  block('작은 카드에 일반을 준다', laws('rule', mine, '일반', '까닭'), '나왔다');
  fs.rmSync(`${M}/docs/laws/${mine}.md`);
  block('감사의 글 없이 판정한다', laws('rule', mine, '나왔다', '까닭'), '감사의 글');
  note(mine);
  must(laws('rule', mine, '안 나왔다', '옮겼을 뿐이다'));
  pass('안 나왔다면 지운 수가 도로 는다', { ok: now() === was, out: String(now()) });
  must(laws('rule', mine, '나왔다', '돌려서 나왔다'));
  pass('나왔다면 준 채로 남는다', { ok: now() === was - 1, out: String(now()) });
  must(laws('add', b.n, '남김', b.e.ref, '지울 것이 아니었다'));
  pass('「남김」은 판정 앞에는 수를 안 줄인다', { ok: now() === was - 1, out: String(now()) });
  console.log('\n경우 하나와 큰 법칙');
  {
    /* 벌써 감사를 기다리는 경우는 빼고 고른다 */ const cs = D.laws.get(a.n).cases.filter((c) => !cards().some((o) => o.big === a.n && o.case === c && !o.rule));
    block('없는 경우의 감사를 부친다', laws('case', a.n, '없는 경우'), '경우는 이것이다');
    const one = laws('case', a.n, cs[0], '가릴 장면').out.trim();
    block('같은 경우를 두 번 부친다', laws('case', a.n, cs[0]), '벌써');
    const card = laws('card', one).out;
    pass('감사에게 주는 카드에 그 경우와 큰 법칙의 절이 있고 장면이 없다', { ok: card.includes(cs[0]) && card.includes('**문장.**') && !card.includes('"scene"'), out: card.slice(0, 300) });
    note(one);
    block('남은 거르는 줄을 안 적고 판정한다', laws('rule', one, '나왔다', '돌려서 나왔다'), '남은 거르는 줄');
    block('없는 줄을 남은 줄이라 적는다', laws('rule', one, '나왔다', '돌려서 나왔다', '2-law/tug.js:1 NOTHERE'), '이름이 없다');
    must(laws('rule', one, '나왔다', '돌려서 나왔다', `${b.e.file}:${b.s.line} ${b.e.name}`));
    pass('경우 하나가 나왔다고 적힌다', { ok: laws('big', a.n).out.includes(`「${cs[0]}」 — 나왔다`), out: laws('big', a.n).out.slice(0, 300) });
  }
  block('지울 것과 안 나온 경우가 남은 큰 법칙을 세운다', laws('stand', a.n), '못 선다');
  put([...cards(), { id: 9300, big: a.n, fill: '섬', where: ['docs/BIG.md:' + a.n], at: '12-28 23:59' }]);
  block('손으로 「섬」이라 적고 커밋한다', save(), '못 선다');

  console.log('\n새 큰 법칙');
  fresh();
  const sect = (cases) => `### 15 시험\n\n**문장.** 문을 어겨 보는 법칙이다.\n\n- **읽는 물성:** 무게.\n- **바꾸는 양:** 자리.\n- **식:** a = b.\n- **지울 것:** 없다.\n- **경우:**\n${'  - 하나.\n'.repeat(cases)}- **작은 세계:** 하나.\n- **세상의 값:** 하나.\n\n`,
    grow = (n) => edit('docs/BIG.md', (s) => s.replace(/(^## \d+\. 법칙마다[^]*?)(^## )/m, (_, a, b) => a + sect(n) + b));
  grow(5);
  block('새 절만 쓰고 커밋한다', save(), '문을 안 지났다');
  fresh();
  grow(3);
  block('경우가 셋뿐인 절을 올린다', laws('new', '15', '있는 법칙 어디에도 안 드는 까닭'), '경우 다섯');
  fresh();
  grow(5);
  must(laws('new', '15', '있는 법칙 어디에도 안 드는 까닭'));
  pass('새 절을 문에 올리고 커밋한다', save());
  block('문을 안 지난 새 법칙으로 카드를 쓴다', laws('add', '15', '경우', '2-law/tug.js:SEC', '장면'), '확인');
  const big = String(cards().at(-1).id);
  note(big);
  must(laws('rule', big, '일반', '여섯을 지났다'));
  block('둘째 감사 앞에 카드를 쓴다', laws('add', '15', '경우', '2-law/tug.js:SEC', '장면'), '확인');
  note(big, '-둘째');
  must(laws('again', big, '버팀', '못 깼다'));
  block('사용자의 확인 앞에 카드를 쓴다', laws('add', '15', '경우', '2-law/tug.js:SEC', '장면'), '확인');
  must(laws('yes', big, '응 좋아. 넣어'));
  pass('다 지난 새 법칙으로 카드를 쓴다', laws('add', '15', '경우', '2-law/tug.js:SEC', '장면'));

  console.log('\n합치기');
  /* 두 가지가 같은 번호로 카드를 쓰고, 저쪽은 옛 꼴이다 */ fresh(gone);
  must(git('branch', '-f', 'trunk', 'HEAD'));
  must(git('checkout', '-qfB', 'side', from));
  must(git('config', 'core.hooksPath', '/dev/null'));
  put([...cards(), { id: mine, kind: '세계', law: '저쪽 가지가 옛 꼴로 쓴 카드', where: ['2-law/tug.js:SEC'], scene: '장면', at: '12-28 23:10' }]);
  note(mine);
  edit(other, (s) => s + '\n// 저쪽\n');
  must(save('저쪽'));
  must(git('config', 'core.hooksPath', 'tools/hooks'));
  must(git('checkout', '-qf', 'side'));
  const hit = git('merge', '--no-edit', 'trunk');
  pass('두 쪽의 카드가 부딪힌다', { ok: !hit.ok, out: hit.out });
  must(git('checkout', '--ours', 'mage/docs/laws.json'));
  block('한쪽의 카드만 골라 합친다', save('합침'), '사라졌다');
  pass('join 으로 둘 다 살린다', laws('join'));
  pass('그 합침을 커밋한다', save('합침'), '번호가 없는 카드');
  {
    const L = cards(),
      o = L.find((x) => x.law === '저쪽 가지가 옛 꼴로 쓴 카드');
    pass('번호가 안 겹치고 지운 수와 감사의 글이 따라온다', { ok: new Set(L.map((x) => x.id)).size === L.length && now() === was - 1 && o.id !== mine && fs.existsSync(`${M}/docs/laws/${o.id}.md`), out: `${o?.id} ${now()}` });
    pass('옛 꼴 카드에 번호를 붙인다', laws('put', String(o.id), a.n, '경우'));
  }
  must(save('번호'));
  const joined = must(git('rev-parse', 'HEAD'));
  /* 합치면서 지울 줄을 되살린다 */ fresh(from);
  edit(other, (s) => s + '\n// 이쪽\n');
  must(laws('none', '합쳐 볼 가지. 문을 어겨 보는 것', '아무 물성도 안 읽는다. 문을 어겨 보는 것'));
  must(save('이쪽'));
  git('merge', '--no-commit', '--no-ff', joined);
  must(laws('join'));
  write(other, read(other).replace(/^(<{7}|={7}|>{7}).*$/gm, ''));
  line(a.s.file, a.s.line, (l) => full + '\n' + l);
  block('합치면서 지운 줄을 되살린다', save('합침'), '아직');

  console.log('\nmain');
  fresh(gone);
  edit(other, (s) => s + '\n// 바꿈\n');
  must(laws('add', a.n, '경우', '2-law/tug.js:SEC', '장면'));
  must(run('git', ['init', '-q', '--bare', TMP + '/up.git'], TMP));
  must(git('checkout', '-qf', 'work'));
  must(git('remote', 'add', 'up', TMP + '/up.git'));
  must(git('push', '-q', '--no-verify', 'up', from + ':refs/heads/main'));
  {
    /* 올리는 문의 법칙 쪽만 본다. 합치는 문은 merge.test.mjs 가 어겨 본다 */ const mine = must(git('rev-parse', 'HEAD')),
      ask = () => spawnSync('node', ['tools/laws.mjs', 'push'], { cwd: M, encoding: 'utf8', input: `refs/heads/work ${mine} refs/heads/main ${from}\n` }),
      as = (r) => ({ ok: r.status === 0, out: (r.stdout ?? '') + (r.stderr ?? '') }),
      told = (at) => ({ n: 999, at, start: Date.now(), back: Date.now(), told: Date.now() });
    fs.mkdirSync(M + '/run', { recursive: true });
    write('run/pulse.json', JSON.stringify({ reviews: [told(from)] }));
    block('검토해 보고하지 않은 엔진을 main 에 올린다', as(ask()), '보고까지 한 것이 아니다');
    write('run/pulse.json', JSON.stringify({ reviews: [told(mine)] }));
    const r = as(ask());
    pass('검토해 보고한 엔진은 덜 선 큰 법칙이 있어도 올라가고, 덜 끝난 것을 보인다', { ok: r.ok && r.out.includes('덜 끝난 것'), out: r.out });
    fs.rmSync(M + '/run/pulse.json');
  }
  pass('다른 가지에는 올라간다', git('push', '-q', 'up', 'HEAD:refs/heads/work'));
  {
    /* 한 법칙이 다 서면 거기 묶인 옛 카드가 함께 끝나는지, 하나라도 남으면 아닌지. 문서와 지금 카드로 셈만 한다 */ const n = a.n,
      L = cards().filter((o) => !o.fill),
      all = { id: 1, big: n, fill: '지움', where: [], at: '', rule: '나왔다', gone: D.laws.get(n).refs.map((e) => e.ref) },
      whole = { id: 2, big: n, fill: '섬', where: [], at: '', rule: '일반', again: '버팀' },
      S = D.laws.get(n).cases.map((c, i) => ({ id: 10 + i, big: n, fill: '장면', case: c, where: [], at: '', rule: '나왔다', rest: [] })),
      up = (X, C = S) => B.stood(D, [...L, ...C, ...X], n);
    pass('다 지우고 감사 둘을 버티면 선다', { ok: up([all, whole]) && !B.owed(D, [...L, ...S, all, whole]).some((s) => s.startsWith(`큰 법칙 ${n} `)), out: '' });
    pass('한 줄이라도 남으면 안 선다', { ok: !up([{ ...all, gone: all.gone.slice(1) }, whole]), out: '' });
    pass('둘째 감사가 없으면 안 선다', { ok: !up([all, { ...whole, again: undefined }]), out: '' });
    pass('경우 하나를 안 봤거나 안 나왔으면 안 선다', { ok: !up([all, whole], S.slice(1)) && !up([all, whole], [{ ...S[0], rule: '안 나왔다', undo: 'x' }, ...S.slice(1)]), out: '' });
    pass('판정을 기다리는 남김이 있으면 안 선다', { ok: !up([all, whole, { id: 3, big: n, fill: '남김', keep: [], where: [], at: '' }]), out: '' });
    pass('중간 감사가 남았다고 한 줄이 그대로면 못 세운다', { ok: B.short(D, [...L, all, { ...S[0], rest: [`${b.e.file}:${b.e.line} ${b.e.name}@${D.base}`] }, ...S.slice(1)], n, T).some((x) => x.includes(b.e.name)), out: '' });
    pass('큰 법칙 밖의 카드는 따로 막는다', { ok: B.owed(D, L).some((s) => s.startsWith('카드 34')), out: '' });
  }

  console.log('\n감사 폴더');
  fresh(from);
  {
    const one = laws('case', a.n, D.laws.get(a.n).cases.find((c) => !cards().some((o) => o.big === a.n && o.case === c && !o.rule)), '가릴 장면').out.trim(),
      dir = TMP + '/a/mage';
    fs.mkdirSync(dir + '/tools', { recursive: true });
    must(laws('blind', dir, one));
    const q = JSON.parse(fs.readFileSync(dir + '/docs/laws.json', 'utf8'));
    fs.writeFileSync(`${dir}/docs/laws/${one}.md`, '돌린 결과. '.repeat(60));
    fs.writeFileSync(dir + '/docs/laws.json', JSON.stringify([{ ...q[0], rule: '나왔다', why: '돌려서 나왔다', ruled: '12-28 23:59', rest: [] }]));
    /* 맡긴 사이에 번호가 바뀌었다 */ put(cards().map((o) => (o.id === +one ? { ...o, id: 9100 } : o)));
    must(laws('take', dir));
    const o = cards().find((x) => x.id === 9100);
    pass('장면을 가려 주고, 번호가 바뀌어도 제 카드에 판정을 받는다', { ok: !q[0].scene && o.rule === '나왔다' && !cards().some((x) => x.id === +one) && fs.existsSync(M + '/docs/laws/9100.md'), out: JSON.stringify(o) });
  }

  console.log('\n30분마다 세기');
  fresh(from);
  const go = (n, ...x) => pulse('start', String(n), 'HEAD', ...(n % 3 ? [] : ['대원칙']), ...x),
    /* 세는 것만 보려고 커밋의 문은 비켜 둔다 */ by = (fn) => (fn(), must(git('add', '-A')), must(git('commit', '-q', '--no-verify', '-m', 'x')));
  must(go(1));
  by(() => must(laws('add', a.n, '경우', '2-law/tug.js:SEC', '장면')));
  pass('판정 안 난 카드가 있어도 다음 검토는 뜨고, 센 수를 준다', go(2), '## 센 수');
  let n = 3;
  for (const [g, l] of [
    ['산 것인지', 'export const h1 = (b) => (b.alive ? 1 : 0);'],
    ['물건 이름', "export const h2 = (o) => (o.kind === '통' ? 1 : 0);"],
    ['조각 수', 'export const h3 = (o) => o.parts.length;'],
    ['표시', 'export const h4 = (o) => o.soft;'],
    ['맨 숫자', 'export const h5 = (x) => x > 0.37;'],
    ['상수', 'const GATEWAY = 0.37;'],
    ['잠정', '/* 잠정 */'],
  ]) {
    by(() => edit(other, (s) => s + '\n' + l + '\n'));
    block(`${g} 이(가) 늘었는데 검토를 띄운다`, go(n), other.slice(7));
    if (g === '산 것인지') {
      block('무리의 이름을 안 적은 까닭을 댄다', go(n, '새 물성을 읽느라 줄이 늘었다. 어쩔 수 없다'), '늘었다');
      const why = '산 것인지: 새 물성을 읽느라 한 줄이 늘었다';
      pass('까닭을 적으면 뜬다', go(n, why), why);
      const F = `reports/reviews/${n}.md`,
        base = '검토. '.repeat(60) + '\n## 물어본 것\n없음\n';
      /* 물어본 것은 58번부터 묻는다. 여기서는 센 수만 본다 */ write(F, base);
      block('기록에 센 수를 안 옮기고 보고한다', pulse('told', String(n)), '센 수');
      write(F, base + '\n## 센 수\n- 지울 것: 1 → 1\n');
      block('기록에 나온 경우와 기준이 바뀐 시험의 줄을 안 옮기고 보고한다', pulse('told', String(n)), '「나온 경우」 「기준이 바뀐 시험」');
      const both = '- 나온 경우: 1/92\n- 기준이 바뀐 시험: 0\n';
      write(F, base + `\n## 센 수\n${both}`);
      block('기록에 까닭을 안 옮기고 보고한다', pulse('told', String(n)), '까닭');
      write(F, base + `\n## 센 수\n${both}늘어난 까닭: ${why}\n`);
      pass('둘을 옮기면 보고가 받아진다', pulse('told', String(n)));
      fs.rmSync(`${M}/${F}`);
    } else must(go(n, `${g}: 문을 어겨 보느라 한 줄이 늘었다`));
    n++;
  }
  by(() => edit('docs/BIG.md', (s) => s.replace('`' + a.e.ref + '`', '`' + a.e.ref + '` · `2-law/tug.js:6 const`')));
  block('지울 것이 늘었는데 검토를 띄운다', go(n), '지울 것');
  must(go(n++, '지울 것: 문을 어겨 보느라 새로 찾은 줄'));
  by(() => edit(other, (s) => s.split('\nexport const h1')[0] + '\n'));
  pass('줄었으면 그냥 뜬다', go(n), '(-');
  /* 옛 꼴의 기록(문장이 적힌 검토)도 그대로 이어진다 */ {
    const P = JSON.parse(read('run/pulse.json')),
      t = Date.now();
    P.reviews = [{ n: 61, at: from.slice(0, 7), start: t, back: t, told: t, laws: ['옛 꼴의 문장'] }];
    write('run/pulse.json', JSON.stringify(P));
    pass('옛 꼴의 기록 뒤에도 뜬다', pulse('start', '62', 'HEAD', '표시 · 맨 숫자 · 상수 · 잠정 · 지울 것 · 산 것인지 · 물건 이름 · 조각 수: 시험'));
  }
} catch (e) {
  console.error('끊김', e);
  res.push(false);
} finally {
  fs.rmSync(TMP, { recursive: true, force: true });
}
const bad = res.filter((x) => !x).length;
console.log(`\n${res.length}가지 가운데 맞음 ${res.length - bad} · 어긋남 ${bad}`);
process.exit(bad ? 1 : 0);
