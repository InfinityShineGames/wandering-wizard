// 합치는 문 · 줄 · 올리는 문을 하나씩 일부러 어겨 본다: node --test tools/merge.test.mjs
// 임시로 받은 줄기 폴더와 만드는 이의 폴더에 지금 도구를 놓고, 엔진의 시험만 작은 장난감으로 바꾼다. 줄도 따로 둔다
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const HERE = fileURLToPath(new URL('..', import.meta.url)),
  SRC = path.dirname(path.resolve(HERE)),
  TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'merge-')),
  T = TMP + '/t',
  X = TMP + '/x',
  G = { GIT_EDITOR: 'true', GIT_AUTHOR_NAME: 'gate', GIT_AUTHOR_EMAIL: 'gate@localhost', GIT_COMMITTER_NAME: 'gate', GIT_COMMITTER_EMAIL: 'gate@localhost' },
  env = { ...process.env, ...G, MAGE_RUNS: TMP + '/runs' };
for (const k of ['MAGE_SEAT', 'NODE_TEST_CONTEXT', 'GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_PREFIX']) delete env[k];
after(() => fs.rmSync(TMP, { recursive: true, force: true }));
const run = (cwd, cmd, a, more = {}) => {
    const r = spawnSync(cmd, a, { cwd, encoding: 'utf8', env: { ...env, ...more }, maxBuffer: 1 << 28 });
    return { ok: r.status === 0, code: r.status, out: (r.stdout ?? '') + (r.stderr ?? '') };
  },
  must = (r) => (assert.ok(r.ok, r.out), r.out.trim()),
  git = (d, ...a) => run(d, 'git', a),
  tool = (d, name, ...a) => run(d + '/mage', process.execPath, [`tools/${name}.mjs`, ...a]),
  read = (d, f) => fs.readFileSync(`${d}/mage/${f}`, 'utf8'),
  put = (d, f, s) => (fs.mkdirSync(path.dirname(`${d}/mage/${f}`), { recursive: true }), fs.writeFileSync(`${d}/mage/${f}`, s)),
  edit = (d, f, fn) => put(d, f, fn(read(d, f))),
  blocked = (r, say, code) => (assert.equal(r.ok, false, '막혀야 한다\n' + r.out), assert.match(r.out, say), code && assert.equal(r.code, code, r.out)),
  passed = (r, say = /./) => (assert.ok(r.ok, r.out), assert.match(r.out + ' ', say)),
  at = (d, c = 'HEAD') => must(git(d, 'rev-parse', c)),
  save = (d, m, ...a) => (must(git(d, 'add', '-A', 'mage', 'tools')), must(git(d, 'commit', '-qm', m, ...a)), at(d));
/* 장난감 엔진. n 은 되는 시험, m 은 안 되던 시험, l 은 긴 시험, slow 는 네 땅의 CPU(ms) */ const toy = (o = {}) => `export const n = ${o.n ?? 1};\nexport const m = ${o.m ?? 0};\nexport const l = ${o.l ?? 1};\nexport const slow = ${o.slow ?? 20};\n`,
  head = "import test from 'node:test';\nimport assert from 'node:assert/strict';\nimport * as E from '../2-law/toy.js';\n",
  A = head + "test('하나', () => {\n  assert.equal(E.n, 1);\n});\ntest('안 되던 것', () => {\n  assert.equal(E.m, 1);\n});\n",
  known = { test: 'a › 안 되던 것', how: '떨어짐', since: '12-28', who: 'X', issue: '시험-1' },
  list = (L) => '[\n' + L.map((o) => JSON.stringify(o)).join(',\n') + '\n]\n';
const green = () => JSON.parse(read(T, 'run/green.json')),
  setLong = (o) => put(T, 'run/green.json', JSON.stringify({ ...green(), long: { ...green().long, ...o } }));
/* 만드는 이가 지금 줄기에서 고쳐 올린다. 돌려주는 것은 그 커밋 */ const make = (fn, { card = true, from = 'origin/wip-mind' } = {}) => {
    must(git(X, 'fetch', '-q', 'origin'));
    git(X, 'merge', '--abort');
    must(git(X, 'checkout', '-qf', '-B', 'wip-X', from));
    fn();
    if (card) must(tool(X, 'laws', 'none', '문을 어겨 보느라 고친 것이다. 법칙은 그대로다', '아무 물성도 안 읽는 장난감이다'));
    return save(X, '고침');
  },
  give = (c) => (must(git(T, 'fetch', '-q', X, 'wip-X')), tool(T, 'merge', 'X', c)),
  /* 여기서는 합침이 많다. 긴 시험의 시계는 그것을 보는 시험에서만 돌린다 */ up = () => (setLong({ merges: 0 }), must(git(T, 'push', '-q', 'origin', 'wip-mind'))),
  /* 줄기가 그대로인지 함께 본다 */ still = (c, say, code) => {
    const was = at(T);
    blocked(give(c), say, code);
    assert.equal(at(T), was, '줄기가 움직였다');
  };
before(() => {
  must(run(TMP, 'git', ['init', '-q', '--bare', TMP + '/o.git']));
  for (const d of [T, X]) {
    must(run(TMP, 'git', ['clone', '-q', '--shared', '--no-checkout', SRC, d]));
    must(git(d, 'remote', 'set-url', 'origin', TMP + '/o.git'));
    must(git(d, 'config', 'core.hooksPath', 'tools/hooks'));
  }
  must(git(T, 'checkout', '-q', '-B', 'wip-mind', must(run(SRC, 'git', ['rev-parse', 'HEAD']))));
  for (const d of ['tools', 'docs']) fs.cpSync(HERE + d, `${T}/mage/${d}`, { recursive: true });
  fs.cpSync(SRC + '/tools/hooks', T + '/tools/hooks', { recursive: true });
  fs.rmSync(T + '/mage/engine/test', { recursive: true });
  put(T, 'engine/2-law/toy.js', toy());
  put(T, 'engine/3-run/build.js', "import { slow } from '../2-law/toy.js';\nexport const build = () => ({\n  run() {\n    const end = process.cpuUsage().user + slow * 1000;\n    while (process.cpuUsage().user < end);\n  },\n});\n");
  put(T, 'engine/test/a.test.js', A);
  put(T, 'engine/test/guard.test.js', head + "test('S7. 저장해 이어도 같다', () => {\n  assert.ok(E.n);\n});\n");
  put(T, 'engine/test/turn.test.js', head + "test('긴 것', () => {\n  assert.equal(E.l, 1);\n});\n");
  /* 엔진 밖의 것을 부르는 시험도 있다. 꺼내 둔 폴더에 그것이 없으면 거짓으로 떨어진다(12-29에 land 와 facts 가 그랬다) */ put(T, 'engine/test/out.test.js', head + "import { existsSync } from 'node:fs';\ntest('옛 땅 자료와 장면이 곁에 있다', () => {\n  assert.ok(['../../sky/lands/sky.js', '../../scenes/tmp/kit.mjs', '../../sim.js'].every((f) => existsSync(new URL(f, import.meta.url))) && E.n !== 77);\n});\n");
  put(T, 'docs/fails.json', list([known]));
  /* 대원칙이 줄었나는 less.test.mjs 가 본다. 여기는 그 규약 앞의 줄기다 */ fs.rmSync(T + '/mage/docs/lines-ok.json', { force: true });
  save(T, '장난감', '--no-verify');
  must(git(T, 'push', '-q', '--no-verify', 'origin', 'wip-mind'));
  must(git(X, 'fetch', '-q', 'origin'));
});

test('녹색을 적기 앞에는 합칠 수도 올릴 수도 없다. here 가 첫 녹색을 적는다', () => {
  const c = make(() => put(X, 'engine/2-law/toy.js', toy() + '// 하나\n'));
  still(c, /녹색이 아니다/);
  passed(tool(T, 'merge', 'here'), /녹색 /);
  passed(give(c), /X 합침/);
  passed(git(T, 'push', '-q', 'origin', 'wip-mind'));
});
test('되던 시험을 떨어뜨린 것은 물린다. 장부에 적어도 안 된다', () => {
  still(make(() => put(X, 'engine/2-law/toy.js', toy({ n: 2 }))), /떨어짐: a › 하나.*장부/, 1);
  still(make(() => (put(X, 'engine/2-law/toy.js', toy({ n: 2 })), put(X, 'docs/fails.json', list([known, { ...known, test: 'a › 하나' }])))), /되던 것을 장부에 적었다: a › 하나[^]*1 → 2로 늘었다/, 1);
});
test('장부의 줄에는 맡은 이와 있는 지적 번호가 있어야 하고, 되기 시작한 줄은 합칠 때 지워진다', () => {
  still(make(() => put(X, 'docs/fails.json', list([{ ...known, who: '' }]))), /맡은 이/, 1);
  still(make(() => put(X, 'docs/fails.json', list([{ ...known, issue: '없는-1' }]))), /지적 번호/, 1);
  still(make(() => put(X, 'docs/fails.json', list([])), { card: false }), /떨어짐: a › 안 되던 것/, 1);
  passed(give(make(() => put(X, 'engine/2-law/toy.js', toy({ m: 1 })))), /장부에서 지움: a › 안 되던 것/);
  assert.deepEqual(JSON.parse(read(T, 'docs/fails.json')), []);
  up();
});
test('고치기 앞에서도 되는 새 시험은 막는다. 지키는 시험이라고 까닭을 적으면 지나간다', () => {
  const more = (note, n) => A + `${note}test('새것', () => {\n  assert.equal(E.n, ${n});\n});\n`;
  still(make(() => put(X, 'engine/test/a.test.js', more('', 1)), { card: false }), /빈 시험[^]*a › 새것/, 1);
  passed(give(make(() => put(X, 'engine/test/a.test.js', more('/* 지키는 시험: n 이 하나인 것을 딴 고침이 건드리지 않게 */ ', 1)), { card: false })), /X 합침/);
  up();
  /* 고치기 앞에서 떨어지는 시험은 그냥 지나간다 */ passed(give(make(() => (put(X, 'engine/2-law/toy.js', toy({ m: 1 }) + 'export const k = 3;\n'), edit(X, 'engine/test/a.test.js', (s) => s + "test('더한 것', () => {\n  assert.equal(E.k, 3);\n});\n")))), /X 합침/);
  up();
});
test('있던 시험의 기준을 낮추거나 지우면 까닭이 있어야 하고, 있으면 그 목록을 찍는다', () => {
  const test1 = (fn) => edit(X, 'engine/test/a.test.js', fn),
    low = (s) => s.replace('assert.equal(E.n, 1);', 'assert.ok(E.n > 0);');
  still(make(() => test1(low), { card: false }), /기준이 바뀌었는데 까닭이 없다: a › 하나[^]*- assert\.equal\(E\.n, 1\)[^]*\+ assert\.ok\(E\.n > 0\)[^]*바꾼 커밋 \w+ 고침/, 1);
  still(make(() => test1((s) => s.replace(/test\('하나'[^]*?\n\}\);\n/, '')), { card: false }), /기준이 바뀌었는데[^]*시험째 없어짐/, 1);
  /* 까닭이 짧거나 딴 시험의 것이면 아니다 */ make(() => test1(low), { card: false });
  must(git(X, 'commit', '-q', '--allow-empty', '-m', '기준: a › 안 되던 것 1 → 0, 딴 시험의 까닭을 적었다'));
  still(at(X), /기준이 바뀌었는데 까닭이 없다: a › 하나/, 1);
  must(git(X, 'commit', '-q', '--allow-empty', '-m', '더 적음\n\n기준: a › 하나 1과 같다 → 0보다 크다, 문을 어겨 보느라 낮춘 것이다'));
  passed(give(at(X)), /기준이 바뀐 시험 1[^]*X 「a › 하나 1과 같다/);
  assert.equal(Object.values(green().green).at(-1).bars.length, 1);
  up();
  /* 이름만 바꾼 것과 단언을 더한 것은 그냥 지나간다. 이름 붙은 숫자를 낮춘 것은 걸린다 */ passed(give(make(() => (put(X, 'engine/2-law/r.js', 'export const r = 4;\n'), test1((s) => s.replace("test('하나'", "test('하나와 넷'").replace("import * as E from '../2-law/toy.js';", "import * as E from '../2-law/toy.js';\nimport { r } from '../2-law/r.js';\nconst FLOOR = 3;").replace('assert.ok(E.n > 0);', 'assert.ok(E.n > 0);\n  assert.ok(r > FLOOR);'))))), /X 합침/);
  up();
  still(make(() => test1((s) => s.replace('FLOOR = 3', 'FLOOR = 1')), { card: false }), /기준이 바뀌었는데 까닭이 없다: a › 하나와 넷[^]*FLOOR = 3/, 1);
});
test('네 땅이 1.5배 넘게 느려지면 물린다', () => {
  still(make(() => edit(X, 'engine/2-law/toy.js', (s) => s.replace('slow = 20', 'slow = 1300'))), /느려짐: sky/, 1);
  still(make(() => edit(X, 'engine/3-run/build.js', (s) => s.replace('run() {', 'run() {\n    throw new Error("못 선다");'))), /네 땅이 서지 못한다: .*못 선다/, 1);
});
test('같은 줄을 고쳤으면 부딪힘이라 하고 줄기를 그대로 둔다. 장부의 부딪힘은 저절로 풀린다', () => {
  const add = (d, id) => {
    const L = JSON.parse(read(d, 'docs/issues.json'));
    put(d, 'docs/issues.json', list([...L, { ...L[0], id }]));
  };
  const a = make(() => (edit(X, 'engine/2-law/toy.js', (s) => s + '// 가\n'), add(X, '가-1')));
  passed(give(make(() => (edit(X, 'engine/2-law/toy.js', (s) => '// 나\n' + s), add(X, '나-1')))), /X 합침/);
  must(git(X, 'checkout', '-qf', '-B', 'wip-X', a));
  passed(give(a), /X 합침/);
  const I = JSON.parse(read(T, 'docs/issues.json')).map((o) => o.id);
  assert.ok(I.includes('가-1') && I.includes('나-1'));
  up();
  const b = make(() => edit(X, 'engine/2-law/toy.js', (s) => s.replace('n = 1', 'n = 1 + 0')));
  passed(give(make(() => edit(X, 'engine/2-law/toy.js', (s) => s.replace('n = 1', 'n = 2 - 1')))), /X 합침/);
  must(git(X, 'checkout', '-qf', '-B', 'wip-X', b));
  still(b, /부딪힘[^]*toy\.js/, 2);
  up();
});
test('여럿을 한꺼번에: 부딪힌 것 · 카드 없는 것 · 떨어뜨린 것 · 빈 시험만 물리고 나머지는 든다', () => {
  const toys = (fn) => edit(X, 'engine/2-law/toy.js', fn),
    keep = (n, c) => must(git(X, 'branch', '-f', 'wip-' + n, c)),
    /* 떨어진 데가 있는 여섯. 저마다 딴 줄을 고친다 */ L = {
      A: make(() => put(X, 'engine/2-law/a1.js', 'export const a = 1;\n')),
      B: make(() => toys((s) => s.replace(/n = [^;]+/, 'n = 5'))),
      C: make(() => put(X, 'engine/2-law/a1.js', 'export const a = 2;\n')),
      D: (() => {
        const c = make(() => {}, { card: true });
        put(X, 'engine/2-law/d1.js', 'export const d = 1;\n');
        must(git(X, 'add', '-A', 'mage'));
        must(git(X, 'commit', '-q', '--no-verify', '-m', '카드 없이'));
        put(X, 'docs/laws.json', must(git(X, 'show', 'origin/wip-mind:mage/docs/laws.json')) + '\n');
        must(git(X, 'add', '-A', 'mage'));
        must(git(X, 'commit', '-q', '--no-verify', '-m', '카드를 뺌'));
        return c && at(X);
      })(),
      E: make(() => (put(X, 'engine/2-law/e1.js', 'export const e = 1;\n'), put(X, 'engine/test/e.test.js', "import test from 'node:test';\nimport assert from 'node:assert/strict';\nimport fs from 'node:fs';\ntest('새 파일이 있다', () => {\n  assert.ok(fs.existsSync(new URL('../2-law/e1.js', import.meta.url)));\n});\n"))),
      F: make(() => put(X, 'engine/test/f.test.js', head + "test('늘 되는 것', () => {\n  assert.ok(E.n);\n});\n"), { card: false }),
    };
  for (const [n, c] of Object.entries(L)) keep(n + '0', c), must(git(T, 'fetch', '-q', X, 'wip-' + n + '0'));
  const r = tool(T, 'merge', 'many', ...Object.entries(L).map(([n, c]) => n + ':' + c));
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /C 부딪힘[^]*a1\.js/);
  assert.match(r.out, /D 떨어짐[^]*카드도 none 도 없이 엔진을 바꾼 커밋: \w+/);
  assert.match(r.out, /B 떨어짐[^]*a › 새것/);
  assert.match(r.out, /F 떨어짐[^]*빈 시험[^]*늘 되는 것/);
  assert.match(r.out, /\nA E 합침/);
  assert.match(r.out, /물린 것: C\(부딪힘\)( · [BDF]\(떨어짐\)){3}/);
  assert.match(read(T, 'engine/2-law/toy.js'), /n = (?!5)/);
  assert.ok(fs.existsSync(T + '/mage/engine/2-law/e1.js') && !fs.existsSync(T + '/mage/engine/test/f.test.js'));
  up();
});
test('하나씩은 되는데 모으면 떨어지는 둘은 뒤에 든 것을 물린다', () => {
  passed(give(make(() => (put(X, 'engine/2-law/p.js', 'export const p = 1;\n'), put(X, 'engine/2-law/q.js', 'export const q = 1;\n'), put(X, 'engine/test/pq.test.js', "import test from 'node:test';\nimport assert from 'node:assert/strict';\nimport { p } from '../2-law/p.js';\nimport { q } from '../2-law/q.js';\ntest('둘을 더해 셋을 안 넘는다', () => {\n  assert.ok(p + q <= 3);\n});\n")))), /X 합침/);
  up();
  const go = (n, f) => {
    const c = make(() => edit(X, `engine/2-law/${f}.js`, (s) => s.replace('= 1', '= 2')));
    must(git(X, 'branch', '-f', 'wip-' + n, c));
    must(git(T, 'fetch', '-q', X, 'wip-' + n));
    return n + ':' + c;
  };
  const r = tool(T, 'merge', 'many', go('P', 'p'), go('Q', 'q'));
  assert.match(r.out, /Q 떨어짐[^]*둘을 더해 셋을 안 넘는다[^]*\nP 합침/);
  up();
});
test('긴 시험이 묵으면 다음 합침이 막히고, 장부에 없는 것이 떨어지면 그것을 고치는 합침만 지나간다', () => {
  /* 한 번도 안 돌려 본 긴 시험의 줄은 적을 수 있다. 정말은 되는 것이면 long 이 지우라고 한다 */ setLong({ clean: undefined, bad: [] });
  passed(give(make(() => put(X, 'docs/fails.json', list([{ ...known, test: 'turn › 긴 것' }])), { card: false })), /처음 돌려 본 긴 시험에서 안 되던 것 1/);
  up();
  passed(tool(T, 'merge', 'long'), /이제 된다\. 장부에서 지운다: node tools\/fails\.mjs drop "turn › 긴 것"/);
  passed(give(make(() => put(X, 'docs/fails.json', list([])), { card: false })), /X 합침/);
  up();
  const c = make(() => edit(X, 'engine/2-law/toy.js', (s) => s + '// 다\n'));
  setLong({ t: Date.now() - 3 * 3600000 });
  still(c, /묵었다\(3\.0시간/);
  setLong({ t: Date.now(), merges: 10 });
  still(c, /합침 10번/);
  passed(tool(T, 'merge', 'long'), /장부에 없는 떨어짐이 없다/);
  /* 긴 시험은 합칠 때 안 돌아 새 고장이 그냥 들어온다. long 이 잡는다 */ passed(give(make(() => edit(X, 'engine/2-law/toy.js', (s) => s.replace('l = 1', 'l = 2')))), /X 합침/);
  up();
  blocked(tool(T, 'merge', 'long'), /turn › 긴 것/);
  still(make(() => edit(X, 'engine/2-law/toy.js', (s) => s + '// 라\n')), /하나도 안 고친다[^]*turn › 긴 것/);
  /* 되던 긴 시험이 떨어지기 시작한 것은 적어서 넘길 수 없다. 처음 돌려 본 때의 것은 적으면 된다 */ const jot = make(() => put(X, 'docs/fails.json', list([{ ...known, test: 'turn › 긴 것' }])), { card: false });
  still(jot, /되던 것을 장부에 적었다: turn › 긴 것/);
  {
    const was = [at(T), green()];
    setLong({ clean: undefined });
    passed(give(jot), /긴 시험의 떨어짐 1 → 0[^]*X 합침/);
    must(git(T, 'reset', '-q', '--hard', was[0]));
    put(T, 'run/green.json', JSON.stringify(was[1]));
  }
  passed(give(make(() => edit(X, 'engine/2-law/toy.js', (s) => s.replace('l = 2', 'l = 1')))), /긴 시험의 떨어짐 1 → 0[^]*X 합침/);
  assert.deepEqual(green().long.bad, []);
  up();
});
test('녹색이 아닌 엔진이나 장부는 줄기에 못 올린다', () => {
  const was = at(T);
  edit(T, 'engine/2-law/toy.js', (s) => s + '// 바로 고침\n');
  must(tool(T, 'laws', 'none', '문을 어겨 보느라 고친 것이다. 법칙은 그대로다', '아무 물성도 안 읽는 장난감이다'));
  save(T, '바로 고침');
  blocked(git(T, 'push', '-q', 'origin', 'wip-mind'), /합치는 문을 안 지났다/);
  blocked(git(T, 'push', '-q', 'origin', 'HEAD:main'), /./);
  passed(tool(T, 'merge', 'here'), /녹색/);
  passed(git(T, 'push', '-q', 'origin', 'wip-mind'));
  put(T, 'docs/fails.json', list([known]));
  save(T, '장부만');
  blocked(git(T, 'push', '-q', 'origin', 'wip-mind'), /합치는 문을 안 지났다/);
  blocked(tool(T, 'merge', 'here'), /되던 것을 장부에 적었다/);
  must(git(T, 'reset', '-q', '--hard', 'HEAD~1'));
  put(T, 'docs/글.md', '글만 바꾼 것은 그냥 올라간다\n');
  save(T, '글만');
  passed(git(T, 'push', '-q', 'origin', 'wip-mind'));
  assert.notEqual(at(T), was);
});
test('문을 고쳤으면 하나씩 어겨 본 뒤에만 합치고 올린다. 문이 아닌 도구는 그냥 지나간다', () => {
  const c = make(() => edit(X, 'tools/laws.mjs', (s) => s + '\n// 고침\n'), { card: false });
  still(c, /어겨 본 적이 없다\(gate\.mjs \w+\)/, 1);
  blocked(tool(X, 'merge', 'ready'), /어겨 본 적이 없다/);
  /* 어겨 봤다고 적힌 셈 치고 */ const s = give(c).out.match(/gate\.mjs (\w+)/)[1];
  fs.writeFileSync(`${TMP}/runs/door-gate.mjs-${s}.json`, '{}');
  passed(give(c), /X 합침/);
  up();
  edit(T, 'tools/run.mjs', (s) => s + '\n// 고침\n');
  save(T, '줄기에서 바로 고친 문');
  blocked(git(T, 'push', '-q', 'origin', 'wip-mind'), /어겨 본 적이 없다\(merge\.test\.mjs/);
  must(git(T, 'reset', '-q', '--hard', 'HEAD~1'));
  passed(give(make(() => edit(X, 'tools/day.mjs', (s) => s + '\n// 고침\n'), { card: false })), /X 합침/);
  up();
});
test('지금 줄기를 안 받은 가지는 못 올린다. sync 로 받으면 올라간다', () => {
  make(() => edit(X, 'engine/2-law/toy.js', (s) => s + '// 묵은 것\n'), { from: 'origin/wip-mind~1' });
  blocked(git(X, 'push', '-q', '-f', 'origin', 'wip-X'), /지금 줄기\(\w+\)가 이 가지에 없다/);
  passed(tool(X, 'merge', 'sync'), /줄기를 받았다/);
  passed(tool(X, 'merge', 'ready'), /됐다\. 시험/);
  passed(git(X, 'push', '-q', '-f', 'origin', 'wip-X'));
});
test('이름이 긴 시험을 더해도 죽지 않는다', () => {
  const long = '아주 긴 이름의 시험이다. '.repeat(12);
  passed(give(make(() => (put(X, 'engine/2-law/w.js', 'export const w = 1;\n'), put(X, 'engine/test/w.test.js', `import test from 'node:test';\nimport { w } from '../2-law/w.js';\nfor (const i of [1]) w + i;\n${[1, 2, 3].map((i) => `test('${long}${i}', () => {});\n`).join('')}`)))), /X 합침/);
  up();
});
test('같은 엔진의 같은 시험은 앞의 결과를 쓰고, 엔진이 바뀌면 다시 돈다', () => {
  passed(tool(T, 'run', 'a'));
  passed(tool(T, 'run', 'a'), /앞서 돌린 것/);
  edit(T, 'engine/2-law/toy.js', (s) => s + '// 바뀜\n');
  assert.doesNotMatch(tool(T, 'run', 'a').out, /앞서 돌린 것/);
  must(git(T, 'checkout', '-q', '--', 'mage/engine'));
  /* 딴 기계의 줄은 지문이 같을 때만 받는다 */ const l = tool(T, 'run', '--carry', 'a').out.split('\n').find((s) => s.startsWith('@@'));
  passed(tool(X, 'run', 'take', '--root', T + '/mage', l), /받음 1/);
  blocked(tool(T, 'run', 'take', l.replace(/"s":"\w+"/, '"s":"0"')), /지금 이 엔진의 것이 아니다/);
});
test('한꺼번에 둘까지다. 오래 도는 명령이 자리를 다 차지하지 못해 시험이 기다리지 않는다', async () => {
  const go = (...a) => new Promise((done) => spawn(process.execPath, ['tools/run.mjs', ...a], { cwd: T + '/mage', env, stdio: 'ignore' }).on('close', done)),
    nap = (ms) => new Promise((f) => setTimeout(f, ms)),
    L = [go('--', 'sleep', '9'), go('--', 'sleep', '9')];
  await nap(2500);
  L.push(go('--again', 'a'));
  let most = 0,
    sat = false;
  for (let i = 0; i < 12; i++) {
    const on = tool(T, 'run', 'who').out.split('\n').filter((s) => s.startsWith('돈다'));
    most = Math.max(most, on.length);
    assert.ok(on.filter((s) => s.includes('sleep')).length <= Math.max(1, os.availableParallelism() - 1), on.join('\n'));
    await nap(300);
  }
  const t = Date.now();
  await L[2];
  sat = Date.now() - t < 9000;
  await Promise.all(L);
  assert.ok(most <= Math.max(2, os.availableParallelism()), String(most));
  assert.ok(sat, '시험이 명령이 끝나기를 기다렸다');
});
test('하루 재기는 줄이 길면 양보하고 멈췄다가 잇는다', async () => {
  const f = TMP + '/day.mjs',
    RUN = JSON.stringify('file://' + T + '/mage/tools/run.mjs');
  fs.writeFileSync(f, `import { seat, share } from ${RUN};
import { spawn } from 'node:child_process';
const free = await seat('하루 시험', () => {}, true),
  p = spawn(process.execPath, ['-e', 'let n = 0; const t = setInterval(() => { console.log("센다 " + Date.now()); if (++n === 60) clearInterval(t); }, 100)'], { stdio: ['ignore', 'inherit', 'inherit'] }),
  leave = share(p.pid, '하루 시험', free, { every: 1500, after: 2, on: (s) => console.log((s ? '멈춤 ' : '이음 ') + Date.now()) });
p.on('close', () => (leave(), console.log('끝 ' + Date.now()), process.exit(0)));
`);
  const go = (a) => new Promise((done) => {
      let out = '';
      const p = spawn(process.execPath, a, { cwd: T + '/mage', env });
      p.stdout.on('data', (d) => (out += d));
      p.on('close', () => done({ out, at: Date.now() }));
    }),
    day = go([f]);
  await new Promise((r) => setTimeout(r, 700));
  const L = await Promise.all([day, ...[1, 2, 3, 4].map(() => go(['tools/run.mjs', '--', 'sleep', '1']))]),
    [d, ...Q] = L,
    end = +d.out.match(/끝 (\d+)/)?.[1];
  assert.ok(Q.filter((q) => q.at < end).length >= 2, '짧은 것이 하루가 끝나기를 기다렸다\n' + d.out.replace(/센다.*\n/g, ''));
  assert.equal(d.out.match(/센다/g).length, 60, '멈췄다 이은 하루가 덜 셌다');
  /* 멈춘 동안에는 안 센다 */ const [a, b] = [+d.out.match(/멈춤 (\d+)/)[1], +d.out.match(/이음 (\d+)/)[1]];
  assert.ok(b - a > 900 && ![...d.out.matchAll(/센다 (\d+)/g)].some((m) => +m[1] > a + 50 && +m[1] < b - 50), '자리를 내놓고도 셌다');
});
