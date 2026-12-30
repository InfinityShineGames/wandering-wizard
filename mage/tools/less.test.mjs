// 대원칙은 줄어야 들어간다: 문마다 하나씩 일부러 어겨 본다: node --test tools/less.test.mjs
// 임시로 받은 줄기와 만드는 이의 폴더에 지금 도구를 놓고, 시험과 장부만 작은 것으로 바꾼다
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const HERE = fileURLToPath(new URL('..', import.meta.url)),
  SRC = path.dirname(path.resolve(HERE)),
  TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'less-')),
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
  save = (d, m, ...a) => (must(git(d, 'add', '-A', 'mage', 'tools')), /* 만드는 이의 커밋은 카드의 문을 안 거친다(gate.mjs 가 본다). 누가 썼는지는 이때도 적힌다 */ must(git(d, 'commit', '-qm', m, ...(d === X ? ['--no-verify'] : []), ...a)), at(d));
/* 장난감 엔진. n 은 되는 시험, m 은 안 되던 시험, l 은 긴 시험, slow 는 네 땅의 CPU(ms) */ const toy = (o = {}) => `export const n = ${o.n ?? 1};\nexport const m = ${o.m ?? 0};\nexport const l = ${o.l ?? 1};\nexport const slow = ${o.slow ?? 20};\n`,
  head = "import test from 'node:test';\nimport assert from 'node:assert/strict';\nimport * as E from '../2-law/toy.js';\n",
  A = head + "test('하나', () => {\n  assert.equal(E.n, 1);\n});\ntest('안 되던 것', () => {\n  assert.equal(E.m, 0);\n});\n",
  list = (L) => '[\n' + L.map((o) => JSON.stringify(o)).join(',\n') + '\n]\n';
const kst = (h = 0) => new Date(Date.now() + (9 - h) * 3600000).toISOString().slice(0, 16).replace('T', ' '),
  it = (id, o = {}) => ({ id, what: '무엇이 원칙을 어긴다', kind: '대원칙', where: 'x.js:1', why: '검토', state: '열림', owner: 'D', at: kst(1), ...o });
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
  /* 검토하고 보고한 묶음 */ give = (c) => (must(git(T, 'fetch', '-q', X, 'wip-X')), log([{ n: 85, at: c, start: Date.now(), back: Date.now(), told: Date.now() }]), tool(T, 'merge', 'X', c)),
  log = (L) => put(T, 'run/pulse.json', JSON.stringify({ reviews: L })),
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
  put(T, 'docs/fails.json', '[]\n');
  put(T, 'docs/issues.json', list([it('1-1'), it('1-2'), it('1-3'), it('1-4', { kind: '고칠 것', owner: undefined })]));
  put(T, 'docs/lines-ok.json', '[]\n');
  save(T, '장난감', '--no-verify');
  must(git(T, 'push', '-q', '--no-verify', 'origin', 'wip-mind'));
  must(git(X, 'fetch', '-q', 'origin'));
});


/* 엔진을 바꾸고, 하나를 정말 고쳐 딴 이가 확인한 것까지 한 커밋들. fake 로 장부를 비튼다 */ const LED = 'docs/issues.json',
  led = (fn) => edit(X, LED, (s) => list(fn(JSON.parse(s)))),
  touch = () => edit(X, 'engine/2-law/toy.js', (s) => s + '// ' + Math.random() + '\n'),
  settled = (id, o = {}) => led((L) => L.map((q) => (q.id === id ? { ...q, state: '확인됨', fix: { at: at(X), when: kst(), by: 'D' }, ran: { at: at(X), when: kst(), by: 'R', say: '풀림', val: '0번' }, ...o } : q))),
  /* 엔진 커밋 하나 뒤에 fn 을 한 커밋 */ two = (fn, first = touch) => (make(first), fn(), save(X, '장부')),
  FLAG = "export const odd = (o) => (o.kind === '사과' ? 1 : 0);\n";
test('첫 녹색을 적는다', () => {
  passed(tool(T, 'merge', 'here'), /녹색 /);
});
test('가. 열린 대원칙 지적이 줄지 않으면 못 들인다. 새로 적은 만큼 더 고쳐야 한다', () => {
  still(make(touch), /앞 줄기보다 줄지 않았다\(3 → 3\)/, 4);
  still(two(() => (settled('1-1'), led((L) => [...L, it('2-1')]))), /줄지 않았다\(3 → 3, 새로 적힌 것 1\)/, 4);
});
test('도구로 새로 찾은 옛 어긋남은 두 쪽에 다 센다. 앞 줄기에 없던 줄을 옛 것이라 하거나 쪼개 적으면 새로 어긴 것이다', () => {
  const add = (what, where, id = 'reads') => passed(tool(X, 'issues', 'found', id, '2', what, where, '열 번 돌려 열 번 달라짐'));
  /* 하나를 고치고 옛 것 둘을 새로 찾음: 3 → 4 이지만 새로 찾은 둘을 앞에도 더해 5 → 4 */ const c = two(() => (settled('1-1'), add('옛 줄을 짚음', '2-law/toy.js:1'), add('옛 줄을 또 짚음', '2-law/toy.js:2'))),
    see = () => tool(X, 'less', 'origin/wip-mind', 'HEAD');
  passed(see(), /열린 대원칙 지적 5 → 4\(도구로 새로 찾은 옛 것 2/);
  /* 고친 것이 없으면 찾은 것으로는 준 것이 안 된다 */ two(() => add('옛 줄을 짚음', '2-law/toy.js:1'));
  blocked(see(), /줄지 않았다\(4 → 4/);
  /* 같은 줄을 둘로 쪼갠다 */ two(() => (settled('1-1'), add('옛 줄을 짚음', '2-law/toy.js:1'), add('같은 줄을 또 짚음', '2-law/toy.js:1')));
  blocked(see(), /줄지 않았다\(4 → 4, 새로 적힌 것 1/);
  /* 이번에 넣은 줄을 옛 것이라 한다 */ const n = () => read(X, 'engine/2-law/toy.js').split('\n').findIndex((l) => l.includes('export const mine')) + 1;
  two(() => (settled('1-1'), add('새 줄을 옛 것이라 함', '2-law/toy.js:' + n())), () => edit(X, 'engine/2-law/toy.js', (s) => s + 'export const mine = (o) => o + 1;\n'));
  blocked(see(), /줄지 않았다\(3 → 3, 새로 적힌 것 1/);
});
test('라. 등급 바꾸기 · 버리기 · 지우기 · 풀림 없는 확인 · 장부만 바꾼 커밋은 준 것으로 안 친다', () => {
  const one = (o) => two(() => led((L) => L.map((q) => (q.id === '1-1' ? { ...q, ...o } : q))));
  still(one({ kind: '고칠 것' }), /수만 줄인.*1-1\(등급이 바뀌었다: 고칠 것\)[^]*줄지 않았다\(3 → 3\)/, 4);
  still(one({ state: '버림', how: '필요 없다' }), /1-1\(버림이라고만 적었다\)/, 4);
  still(two(() => led((L) => L.filter((q) => q.id !== '1-1').map((q) => (q.id === '1-2' ? { ...q, same: ['1-1'] } : q)))), /* 합치는 도구가 도로 살린다. 줄기에서 지우는 것은 아래에서 본다 */ /줄지 않았다\(3 → 3\)/, 4);
  still(one({ state: '확인됨', fix: { at: 'HEAD', when: kst(), by: 'D' } }), /「ran 풀림」이 없다/, 4);
  still(two(() => settled('1-1', { fix: undefined })), /고친 커밋이 없다/, 4);
  still(two(() => settled('1-1', { ran: { at: 'x', when: kst(), by: 'D', say: '풀림', val: '0번' } })), /스스로 풀림을/, 4);
  still(two(() => {
    led((L) => [...L, it('9-9', { kind: '고칠 것' })]);
    save(X, '장부만');
    settled('1-1');
  }), /장부만 바꾼 커밋이다/, 4);
});
test('나. 갈리는 줄이 늘면 못 들인다. 정당한 줄이라도 쓴 이가 적으면 안 되고, 딴 이가 적으면 된다', () => {
  const c = two(() => settled('1-1'), () => edit(X, 'engine/2-law/toy.js', (s) => s + FLAG));
  still(c, /갈리는 줄이 늘었다: 물건 이름 \d+ → \d+[^]*2-law\/toy\.js/, 4);
  const n = read(X, 'engine/2-law/toy.js').split('\n').findIndex((l) => l.includes("'사과'")) + 1;
  blocked(tool(X, 'less', 'ok', '2-law/toy.js:' + n, '시험에서 정당하다고 적어 본다'), /X가 제가 쓴 줄을 적었다/);
  /* 손으로 적어도 */ const by = (who) => put(X, 'docs/lines-ok.json', list([{ file: '2-law/toy.js', line: FLAG.trim(), why: '시험에서 정당하다고 적어 본다', by: who }]));
  by('X');
  still(save(X, '손으로'), /X가 제가 쓴 줄을 적었다/, 4);
  by('Y');
  still(save(X, '남의 이름으로'), /적은 이는 Y라는데 커밋한 이는 X이다/, 4);
  /* 딴 가지에서 딴 이가 */ must(git(X, 'checkout', '-q', '-B', 'wip-Y', c));
  passed(tool(X, 'less', 'ok', '2-law/toy.js:' + n, '시험에서 정당하다고 적어 본다'), /적음\(Y\)/);
  const y = save(X, '딴 이가 적음');
  must(git(X, 'branch', '-f', 'wip-X', y));
  passed(give(y), /X 합침/);
  passed(git(T, 'push', '-q', 'origin', 'wip-mind'));
  /* 적어 둔 줄의 글이 바뀌면 다시 적어야 한다 */ still(two(() => settled('1-2'), () => edit(X, 'engine/2-law/toy.js', (s) => s.replace("'사과' ? 1", "'사과' ? 2"))), /갈리는 줄이 늘었다: 물건 이름/, 4);
});
test('마. 판단의 갈래가 늘면 못 들인다', () => {
  still(two(() => settled('1-2'), () => put(X, 'engine/2-mind/parts/more.js', 'export const x = 1;\n')), /판단의 갈래.*늘었다: \d+ → \d+\. 새것: more\.js/, 4);
});
test('검토를 띄울 때도 막고, 까닭을 적어도 안 뜬다', () => {
  const c = make(() => (put(X, 'engine/2-mind/parts/more.js', 'export const x = 1;\n'), edit(X, 'engine/2-law/toy.js', (s) => s + FLAG.replace('odd', 'odd2'))));
  must(git(T, 'fetch', '-q', X, 'wip-X'));
  const go = (...a) => tool(T, 'pulse', 'start', '85', c, ...a);
  log([{ n: 84, at: at(T), start: 1, back: 1, told: 1 }]);
  blocked(go('물건 이름 · 표시 · 산 것인지 · 자세가 는 것은 정당하다. 까닭을 길게 적는다'), /줄지 않았다\(2 → 2\)[^]*물건 이름[^]*more\.js/);
  assert.equal(JSON.parse(read(T, 'run/pulse.json')).reviews.length, 1);
});
test('사. 두 판에서 「그대로」면 막는 것이 된다. 맡은 이가 없으면 검토도 합침도 안 된다', () => {
  const two_ = two(() => {
    settled('1-2');
    passed(tool(X, 'issues', 'ran', '1-4', '그대로', '아직 난다', 'R1'));
    passed(tool(X, 'issues', 'ran', '1-4', '그대로', '같은 판에서 또', 'R1'));
    assert.equal(JSON.parse(read(X, LED)).find((q) => q.id === '1-4').stays.length, 1);
    save(X, '한 번');
    passed(tool(X, 'issues', 'ran', '1-4', '그대로', '아직 난다', 'R2'), /두 판에서 그대로다/);
  });
  still(two_, /지적 장부가 늙었다[^]*맡은 이 없는 「막는 것」 1: 1-4/, 4);
  log([{ n: 84, at: at(T), start: 1, back: 1, told: 1 }]);
  put(T, LED, read(X, LED));
  blocked(tool(T, 'pulse', 'start', '85', two_), /맡은 이 없는 「막는 것」 1: 1-4/);
  must(git(T, 'checkout', '-q', '--', 'mage/docs'));
});
test('줄기에 바로 커밋하거나 도구 없이 합쳐 올려도 막힌다', () => {
  const was = at(T),
    back = () => must(git(T, 'reset', '-q', '--hard', was));
  log([{ n: 85, at: was, start: 1, back: 1, told: Date.now() }]);
  edit(T, 'engine/2-law/toy.js', (s) => s + '// 바로\n');
  must(tool(T, 'laws', 'none', '문을 어겨 보느라 고친 것이다. 법칙은 그대로다', '아무 물성도 안 읽는 장난감이다'));
  must(git(T, 'add', '-A', 'mage/engine', 'mage/docs'));
  blocked(git(T, 'commit', '-qm', '바로'), /줄기에 바로 커밋할 수 없다[^]*줄지 않았다\(2 → 2\)/);
  back();
  /* 장부만 */ edit(T, LED, (s) => list(JSON.parse(s).map((q) => (q.id === '1-2' ? { ...q, kind: '고칠 것' } : q))));
  must(git(T, 'add', '-A', 'mage/docs'));
  blocked(git(T, 'commit', '-qm', '등급'), /1-2\(등급이/);
  edit(T, LED, (s) => list(JSON.parse(s).filter((q) => q.id !== '1-3').map((q) => (q.id === '1-2' ? { ...q, kind: '대원칙' } : q))));
  must(git(T, 'add', '-A', 'mage/docs'));
  blocked(git(T, 'commit', '-qm', '지움'), /1-3\(장부에서 사라졌다\)/);
  edit(T, LED, (s) => list([...JSON.parse(s).map((q) => (q.id === '1-2' ? { ...q, kind: '고칠 것' } : q)), it('1-3')]));
  must(git(T, 'add', '-A', 'mage/docs'));
  /* 훅을 비켜 커밋해도 올릴 때 막힌다 */ must(git(T, 'commit', '-q', '--no-verify', '-m', '등급'));
  blocked(git(T, 'push', '-q', 'origin', 'wip-mind'), /1-2\(등급이/);
  blocked(git(T, 'push', '-q', 'origin', 'wip-mind:main', '-f'), /막힘/);
  back();
  const c = make(touch);
  must(git(T, 'fetch', '-q', X, 'wip-X'));
  must(git(T, 'merge', '-q', '--ff-only', c));
  blocked(tool(T, 'merge', 'here'), /줄지 않았다/);
  blocked(git(T, 'push', '-q', 'origin', 'wip-mind'), /줄지 않았다/);
  /* 검토의 기록이 없는 폴더에서 줄기로 */ blocked(git(X, 'push', '-q', 'origin', 'wip-X:wip-mind'), /줄지 않았다/);
  back();
  /* 글만 바꾼 것은 그냥 올라간다 */ put(T, 'docs/글.md', '글\n');
  save(T, '글만');
  passed(git(T, 'push', '-q', 'origin', 'wip-mind'));
});
test('--no-verify 로 줄기에 올린 것은 못 막는다. 다음 합침이 막힌다(녹색이 아니다)', () => {
  const was = at(T);
  edit(T, 'engine/2-law/toy.js', (s) => s + '// 비켜감\n');
  must(git(T, 'commit', '-qa', '--no-verify', '-m', '비켜감'));
  passed(git(T, 'push', '-q', '--no-verify', 'origin', 'wip-mind'));
  still(two(() => settled('1-2')), /녹색이 아니다/, 4);
  must(git(T, 'reset', '-q', '--hard', was));
  must(git(T, 'push', '-q', '-f', '--no-verify', 'origin', 'wip-mind'));
});
test('다. 보고의 줄은 열린 대원칙 지적으로 시작하고, 그것 없이는 보고한 것으로 안 친다', () => {
  passed(tool(T, 'issues', 'line'), /^열린 대원칙 지적 2\(앞보다 /);
  const r = (n, a, more = {}) => ({ n, at: a, start: Date.now() - 1000, back: Date.now(), ...more });
  log([r(84, at(T, 'HEAD~2'), { told: 1 }), r(85, at(T))]);
  const note = (s) => put(T, 'reports/reviews/85.md', `# 검토 85\n${s}\n${'무엇을 보았다. '.repeat(40)}\n## 물어본 것\n없음\n`);
  note('');
  blocked(tool(T, 'pulse', 'told', '85'), /맨 위에 「열린 대원칙 지적 2\(앞보다 -?\d+\)」/);
  const top = tool(T, 'issues', 'line').out.match(/^[^)]*\)/)[0];
  note(top + '\n1-3은 그대로다');
  blocked(tool(T, 'pulse', 'told', '85'), /장부에 없다: 1-3/);
  must(tool(T, 'issues', 'ran', '1-3', '그대로', '아직', 'R85'));
  passed(tool(T, 'pulse', 'told', '85'));
  must(git(T, 'checkout', '-q', '--', 'mage/docs'));
  blocked(tool(T, 'pulse', 'said', '이것저것을 고쳤습니다. 길게'), /보고의 맨 위는/);
  passed(tool(T, 'pulse', 'said', top + '. 이것저것을 고쳤습니다'));
});
