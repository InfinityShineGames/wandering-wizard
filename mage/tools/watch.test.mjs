// 검토 · 장부 · 만드는 이를 살피는 문을 일부러 어겨 본다: node --test tools/watch.test.mjs
// 진짜 기록(run/pulse.json)과 장부는 건드리지 않는다. 임시로 받은 곳에서 어긴다. 엔진은 돌리지 않는다
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { look, quiet } from './crew.mjs';
const SRC = fileURLToPath(new URL('../..', import.meta.url)),
  TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'watch-')),
  { GIT_DIR, GIT_WORK_TREE, GIT_PREFIX, GIT_INDEX_FILE, NODE_TEST_CONTEXT, NODE_OPTIONS, ...ENV } = process.env,
  env = { ...ENV, GIT_AUTHOR_NAME: 'watch', GIT_AUTHOR_EMAIL: 'watch@localhost', GIT_COMMITTER_NAME: 'watch', GIT_COMMITTER_EMAIL: 'watch@localhost' },
  run = (cwd, cmd, ...a) => {
    const r = spawnSync(cmd, a, { cwd, encoding: 'utf8', env });
    return { ok: r.status === 0, out: (r.stdout ?? '') + (r.stderr ?? '') };
  },
  must = (r) => (assert.ok(r.ok, r.out), r.out.trim()),
  MIN = 60000;
after(() => process.env.KEEP || fs.rmSync(TMP, { recursive: true, force: true }));

/* 작은 저장소 하나: 줄기와 만드는 이의 가지 */ const small = (name) => {
  const dir = path.join(TMP, name);
  fs.mkdirSync(dir);
  const git = (...a) => must(run(dir, 'git', ...a));
  git('init', '-q', '-b', 'trunk');
  fs.writeFileSync(dir + '/a.js', '1\n');
  git('add', '-A');
  git('commit', '-qm', '처음');
  git('checkout', '-qb', 'wip-X');
  return { dir, git, q: { name: 'X', work: '무엇', dir, branch: 'wip-X' }, old: (f, m, now) => fs.utimesSync(path.join(dir, f), (now - m * MIN) / 1000, (now - m * MIN) / 1000) };
};
test('만드는 이: 갓 고친 것은 조용하지 않고, 30분 넘게 아무것도 안 바뀌면 조용하다', () => {
  const { dir, q } = small('still'),
    now = Date.now();
  fs.writeFileSync(dir + '/a.js', '2\n');
  assert.equal(quiet(look(q, 'trunk', [], now)), null);
  assert.match(quiet(look(q, 'trunk', [], now + 31 * MIN)), /째 고친 파일이 없다/);
});
test('만드는 이: 줄곧 고치고 있어도 커밋 안 된 것이 60분 묵으면 말한다', () => {
  const { dir, q, old } = small('stale'),
    now = Date.now();
  fs.writeFileSync(dir + '/a.js', '2\n');
  fs.writeFileSync(dir + '/b.js', '새것\n');
  old('b.js', 0, now);
  assert.equal(quiet(look(q, 'trunk', [], now)), null);
  const t = now + 61 * MIN;
  old('a.js', 1, t);
  const r = look(q, 'trunk', [], t);
  assert.equal(r.dirty, 2);
  assert.equal(quiet(r), '커밋 안 된 것이 61분 묵었다');
});
test('만드는 이: 커밋을 하고도 안 넣은 새 파일은 두고 간 것으로 따로 센다', () => {
  const { dir, q, git, old } = small('left'),
    now = Date.now();
  fs.writeFileSync(dir + '/적어 둔 것.txt', 'x\n');
  old('적어 둔 것.txt', 90, now);
  fs.writeFileSync(dir + '/a.js', '2\n');
  git('commit', '-qam', '둘');
  const r = look(q, 'trunk', [], now + 1000);
  assert.deepEqual([r.dirty, r.left, r.ahead, r.local, r.behind], [0, 1, 1, 1, 0]);
  assert.equal(quiet(r), null);
});
test('만드는 이: 폴더가 없거나 딴 가지에 있으면 그렇다고 말하고, 맡은 지적을 센다', () => {
  const { q, git } = small('off');
  git('checkout', '-q', 'trunk');
  const I = [
    { state: '열림', kind: '막는 것', owner: 'X' },
    { state: '열림', kind: '고칠 것', how: '맡김: Y · X' },
    { state: '확인됨', kind: '막는 것', owner: 'X' },
  ];
  const r = look(q, 'trunk', I);
  assert.deepEqual([r.off, r.open, r.block], ['trunk', 2, 1]);
  assert.match(quiet(look({ ...q, dir: TMP + '/없다' }, 'trunk')), /폴더가 없다/);
});

/* ── 검토의 문 ── 이 폴더의 도구를 임시로 받은 곳에 놓고, 하루를 뽑는 도구만 가짜로 바꾼다 */
const HERE = fileURLToPath(new URL('..', import.meta.url)),
  R = TMP + '/w',
  M = R + '/mage';
const put = (f, s) => (fs.mkdirSync(path.dirname(M + '/' + f), { recursive: true }), fs.writeFileSync(M + '/' + f, typeof s === 'string' ? s : JSON.stringify(s, null, 1) + '\n')),
  get = (f) => JSON.parse(fs.readFileSync(M + '/' + f, 'utf8')),
  git = (...a) => must(run(R, 'git', ...a)),
  tool = (name, ...a) => run(M, 'node', `tools/${name}.mjs`, ...a),
  save = (m = 'x') => (git('add', '-A'), git('commit', '-q', '--no-verify', '-m', m), git('rev-parse', '--short', 'HEAD')),
  /* 엔진이 달라진 새 판 */ next = () => (fs.appendFileSync(M + '/engine/2-mind/bent.js', '\n// ' + Math.random() + '\n'), save('엔진')),
  blocked = (q, say) => (assert.equal(q.ok, false, '막혀야 한다: ' + q.out), assert.match(q.out, say)),
  passed = (q, say = /./) => (assert.ok(q.ok, q.out), assert.match(q.out + ' ', say));
/* 하루 하나. 겪은 것 셋: 물 마신 자리를 「목마른 데」로 배움(사용자가 찾은 것) · 바르게 배움 · 아무 일 없는데 끝까지 간다고 배움 */ const raw = (o = {}) => ({
  yard: '시험', mem: '', start: 6, H: 24, t0: 21600, end: 108000, at: '', see: { water: [5, 7, -2, 2], half: 8 }, nature: {}, kinds: { 개울물: { flows: 1 }, 침대: {} }, skies: [], odd: 0, keeps: [], acts: [], things: {},
  body: [[21600, 0, 0, 'stand', 0, 0], ...(o.dead ? [[21600 + o.dead * 3600, 0, 0, 'lie', 2, 0]] : [])],
  feel: Array.from({ length: 24 }, (_, i) => [21600 + i * 3600, 20, 20, 10, 10, i < (o.cold ?? 0) ? 95 : 10, 0, 0, 0, 1, 0, 0]),
  kin: { 0: { like: '개울물', look: {}, sure: 1 }, 1: { like: '침대', look: {}, sure: 1 } }, beliefs: {},
  picks: Array.from({ length: 24 }, (_, i) => ({ t: 21600 + i * 3600, by: [], g: { thirst: 60, sore: 0 }, pose: 'stand', p: [0, 0, 0], hands: [], what: 'thirst', key: { try: 'e 0' }, acts: [], more: 0, L: [{ what: 'thirst', key: { try: 'e 0' }, D: 1, sum: 5, mine: 1, n: 0.5, by: [['e 0', 1]], t: 5, to: { thirst: 5, sore: i < (o.odd ?? 0) ? 100 : 0 }, still: { thirst: i < (o.odd ?? 0) ? 61 : 80, sore: 0 }, share: { thirst: 100, sore: 0 }, gain: 100, luck: 0, toil: 0 }, { what: 'rest', key: {}, D: 1, sum: 9, by: [], to: {}, still: {} }] })),
  learned: [
    ...(o.wrong ? [{ t: 22000, from: 21900, g: { thirst: [60, 0, 5] }, know: [['n 0 0.4', 'thirst', 0, 40]], did: [] }] : []),
    { t: 23000, from: 22900, g: { thirst: [60, 0, 5] }, know: [['e 0', 'thirst', -80, -70], ['n 0 0.4', 'thirst', 0, -9]], did: [] },
    ...(o.none ? [{ t: 24000, from: 23900, g: { cold: [10, 10, 10.2] }, know: [['n 1 0.4', 'cold', 0, 300]], did: [] }] : []),
  ],
  ...(o.broke ? { broke: { t: 21600 + o.broke * 3600, why: '거절' }, end: 21600 + o.broke * 3600 } : {}),
});
const ready = () => {
  if (fs.existsSync(R)) return;
  must(run(TMP, 'git', 'clone', '-q', '--shared', '--no-checkout', SRC, R));
  git('checkout', '-q', '-B', 'wip-mind', run(SRC, 'git', 'rev-parse', 'HEAD').out.trim());
  for (const d of ['tools', 'docs']) fs.cpSync(HERE + d, `${M}/${d}`, { recursive: true });
  put('docs/life.json', '[]\n');
  /* 진짜 장부에 적힌 때가 두 시간을 넘기면 떨어지던 것 */ put('docs/shown.json', '[]\n');
  /* 하루를 뽑는 데 걸리는 척한다 */ put('tools/why.mjs', `import fs from 'node:fs';\nconst Q = JSON.parse(fs.readFileSync(process.env.FAKE_DAY));\nawait new Promise((go) => setTimeout(go, Q.ms ?? 0));\nif (Q.die) throw new Error('엔진이 죽음');
const [H, , raw] = process.argv.slice(2), had = fs.existsSync(raw + '.save');
Q.day.end = Q.day.t0 + H * 3600;
/* 엔진의 글에 「선다」가 있으면 아홉 시간에 선다. poison 이면 망가진 세계라 어느 엔진에서든 선다 */ if (/선다/.test(fs.readFileSync('engine/2-mind/bent.js', 'utf8')) || (had && Q.poison)) {
  Q.day.broke = { t: Q.day.t0 + 9 * 3600, why: '거절: things.move' };
  Q.day.end = Q.day.broke.t;
  fs.writeFileSync(raw + '.save', '서기 앞');
} else if (had && Q.early) Q.day.end = Q.day.t0 + 3 * 3600;
fs.writeFileSync(raw, JSON.stringify(Q.day));
`);
  save('도구');
};
env.FAKE_DAY = TMP + '/day.json';
/* 진짜 줄에 서지 않게 줄을 따로 둔다 */ env.MAGE_RUNS = TMP + '/runs';
delete env.MAGE_SEAT;
const day = (o, q = {}) => fs.writeFileSync(env.FAKE_DAY, JSON.stringify({ day: raw(o), ...q })),
  log = (L) => put('run/pulse.json', { reviews: L }),
  done = (n, at, more = {}) => ({ n, at, start: Date.now(), back: Date.now(), told: Date.now(), ...more }),
  /* 늘어난 수는 여기서 보는 것이 아니다 */ go = (n, ...why) => tool('pulse', 'start', String(n), 'HEAD', ...(n % 3 ? [] : ['대원칙']), ...why),
  note = (n, more) => put(`reports/reviews/${n}.md`, `# 검토 ${n}\n${'무엇을 보았다. '.repeat(40)}\n\n## 물어본 것\n없음\n\n## 센 수\n\n- 나온 경우: 1/92\n- 기준이 바뀐 시험: 0\n${more}`),
  FABLE = '\n\n## Fable에게 물은 것\n없음\n';

test('하루: 화면의 셈으로 이상한 고름을, 정말과 거꾸로 배운 것을 센다', async () => {
  ready();
  const { measure } = await import('./life.mjs'),
    f = TMP + '/raw.json',
    of = (o) => (fs.writeFileSync(f, JSON.stringify(raw(o))), measure(f));
  const good = of({}),
    bad = of({ wrong: 1, none: 1, odd: 5, cold: 3 });
  assert.deepEqual([good.lived, good.strange, good.wrong, good.over], [24, 0, 0, {}]);
  assert.deepEqual([bad.strange, bad.wrong, bad.over], [5, 2, { 추위: 3 }]);
  assert.match(bad.say.join('\n'), /목마름 정말은 60 → 5인데 「개울물에서 0.4m 떨어져 있으면」을 0에서 40으로/);
  const dead = of({ dead: 7.5 });
  assert.equal(dead.lived, 7.5);
  assert.match(dead.dead, /마지막에 고른 것/);
  assert.match(of({ broke: 9 }).broke, /^9시간 거절/);
});
test('하루: 우연만큼은 넘기고, 조금씩 나빠지는 것은 쌓이면 걸린다', async () => {
  const { against } = await import('./life.mjs'),
    g = '날마만 있는 마당 · 이상한 고름 몫';
  let ref = { [g]: 2 },
    at = 0;
  for (const v of [4, 5, 6, 7]) {
    const A = against(ref, { [g]: v });
    ref = A.ref;
    if (A.up.length) at ||= v;
  }
  assert.equal(at, 7);
  assert.equal(against({ [g]: 9 }, { [g]: 1 }).ref[g], 1);
});
test('하루: 재어 둔 것이 없으면 뒤에서 재기 시작하고, 그것을 적기 앞에는 검토가 닫히지 않는다', () => {
  ready();
  const a = next();
  day({}, { ms: 4000 });
  log([done(66, a)]);
  passed(go(67), /뒤에서 재기 시작했다/);
  note(67, FABLE);
  passed(tool('pulse', 'told', '67'), /아직 재는 중/);
  assert.equal(get('run/pulse.json').reviews.at(-1).life.owed, 1);
  must(tool('life', 'wait', '120'));
  blocked(go(68), /검토 67의 하루가 나왔다/);
  blocked(tool('pulse', 'told', '67'), /「## 하루」가 없다/);
  note(67, '\n\n## 하루\n좋았다' + FABLE);
  blocked(tool('pulse', 'told', '67'), /이 판\(.*\)의 것이 아니다/);
  note(67, '\n\n' + must(tool('life', 'table', '67')) + FABLE);
  passed(tool('pulse', 'told', '67'));
  const P = get('run/pulse.json').reviews.at(-1);
  assert.ok(P.life.ref && !P.life.owed);
  assert.equal(get('docs/life.json').length, 1);
});
test('하루: 앞 검토보다 나빠졌으면 까닭 없이는 안 뜨고, 까닭은 기록에도 있어야 한다', () => {
  ready();
  next();
  day({ odd: 12, wrong: 1, none: 1 });
  must(tool('life', 'run'));
  blocked(go(68), /이상한 고름 몫 0 → 50/);
  blocked(go(68, '어쩔 수 없다고 본다. 다음에 고친다'), /막힘: 이상한 고름 몫/);
  const why = '이상한 고름 몫과 거꾸로 배운 것이 는 것은 시험이 일부러 넣은 것이다';
  passed(go(68, why), /## 하루/);
  note(68, '\n\n' + must(tool('life', 'table', '68')) + FABLE);
  blocked(tool('pulse', 'told', '68'), /늘어난 까닭이 없다/);
  note(68, '\n\n' + must(tool('life', 'table', '68')) + `\n나빠진 까닭: ${why}` + FABLE);
  passed(tool('pulse', 'told', '68'));
  /* 같은 만큼이면 그대로 뜬다 */ next();
  must(tool('life', 'run'));
  passed(go(69), /나빠진 것: 없음/);
});
test('하루: 뽑는 도구가 죽으면 못 잰 것으로 적고 까닭을 묻되, 앞의 잣대를 잃지 않고 도구를 고치면 다시 잰다', () => {
  ready();
  const at = next(),
    ref = { '날마만 있는 마당 · 못 산 시간': 2 };
  day({}, { die: 1 });
  passed(tool('life', 'run'), /하루를 못 쟀다. 뽑다 죽었다: Error: 엔진이 죽음/);
  day({});
  passed(tool('life', 'ahead'), /이미 쟀다/);
  book([]);
  log([done(69, at, { life: { key: 'x', ref } })]);
  blocked(go(70), /막힘: 하루를 못 잼/);
  passed(go(70, '하루를 못 잼: 시험이 일부러 죽인 것이다'));
  assert.equal(get('run/pulse.json').reviews.at(-1).life.ref['날마만 있는 마당 · 못 산 시간'], 2);
  /* 엔진은 같고 도구만 고쳤다 */ fs.appendFileSync(M + '/tools/why.mjs', '// 고침\n');
  save('도구를 고침');
  passed(tool('life', 'run'), /24시간 살았다/);
  passed(tool('life'), /24시간 살았다/);
});
test('하루: 숨지거나 세계가 멈추면 걸린다', () => {
  ready();
  next();
  day({});
  must(tool('life', 'run'));
  log([done(68, git('rev-parse', '--short', 'HEAD'), { life: { key: 'x' } })]);
  passed(go(69));
  day({ dead: 6 });
  next();
  passed(tool('life', 'run'), /6시간 살았다/);
  log([...get('run/pulse.json').reviews.slice(0, -1), { ...get('run/pulse.json').reviews.at(-1), told: Date.now() }]);
  blocked(go(70), /못 산 시간 0 → 18/);
});
test('하루: 글만 바뀐 커밋은 다시 재지 않고, 재던 것이 끊기면 닫히지 않는다', async () => {
  ready();
  const L = get('docs/life.json').length;
  put('docs/글.md', 'x\n');
  save();
  passed(tool('life', 'ahead'), /이미 쟀다/);
  assert.equal(get('docs/life.json').length, L);
  const a = next();
  day({}, { ms: 60000 });
  log([done(69, a, { life: { key: 'x', ref: {} } })]);
  passed(go(70), /재기 시작했다/);
  process.kill(-get('run/life/now.json').pid);
  await new Promise((go) => setTimeout(go, 500));
  note(70, FABLE);
  blocked(tool('pulse', 'told', '70'), /끊겼다/);
});
test('Fable에게 물은 것은 장부의 번호로만 적는다', () => {
  ready();
  const a = git('rev-parse', '--short', 'HEAD');
  day({});
  must(tool('life', 'run'));
  log([done(69, a, { life: { key: 'x', ref: {} } })]);
  passed(go(70));
  const T = '\n\n' + must(tool('life', 'table', '70'));
  note(70, T);
  blocked(tool('pulse', 'told', '70'), /「## Fable에게 물은 것」이 없다/);
  note(70, T + '\n\n## Fable에게 물은 것\n배우는 법칙을 물었다\n');
  blocked(tool('pulse', 'told', '70'), /장부에 없다/);
  note(70, T + '\n\n## Fable에게 물은 것\n12번\n');
  passed(tool('pulse', 'told', '70'));
});

/* ── 지적 장부 ── */
const book = (L) => put('docs/issues.json', '[\n' + L.map((o) => JSON.stringify(o)).join(',\n') + '\n]\n'),
  kst = (h = 0) => new Date(Date.now() + (9 - h) * 3600000).toISOString().slice(0, 16).replace('T', ' '),
  it = (id, o = {}) => ({ id, what: '무엇이 잘못되었다', kind: '막는 것', where: 'x.js:1', why: '검토', state: '열림', owner: 'L', at: kst(1), ...o }),
  one = (id) => get('docs/issues.json').find((o) => o.id === id);
test('장부: 고친 이와 맡은 이는 스스로 확인됨을 못 적고, 딴 이가 돌려 본 값이 있어야 한다', () => {
  ready();
  const at = git('rev-parse', '--short', 'HEAD');
  book([it('66-1'), it('66-2', { owner: undefined })]);
  blocked(tool('issues', 'set', '66-1', '확인됨', '다 됐다'), /ran 66-1/);
  blocked(tool('issues', 'fix', '66-1', '없는커밋'), /그런 커밋이 없다/);
  passed(tool('issues', 'fix', '66-1', at));
  assert.deepEqual([one('66-1').state, one('66-1').fix.by, one('66-1').fix.at], ['고침', 'L', at]);
  blocked(tool('issues', 'ran', '66-1', '풀림', '안 난다', 'L'), /고치지 않은 이가/);
  blocked(tool('issues', 'ran', '66-1', '풀림'), /돌려서 나온 값/);
  passed(tool('issues', 'ran', '66-1', '그대로', '아직 48번', 'R67'), /→ 열림/);
  passed(tool('issues', 'ran', '66-1', '풀림', '0번', 'R67'), /→ 확인됨/);
  assert.equal(one('66-1').ran.val, '0번');
  passed(tool('issues', 'add', '66', '막는 것', '물이 거꾸로 흐른다', 'flow.js:3', '검토 66'), /다음 검토가 안 뜬다/);
  assert.ok(one('66-3') && !one('66-3').owner);
  blocked(tool('issues', 'give', '66-3', '아무개'), /그런 이가 없다/);
  passed(tool('issues', 'give', '66-3', 'D'));
  passed(tool('issues', 'line'), /막는 것 2, 그 가운데 새것 \d, 오늘 풀린 것 1/);
});
test('87번부터는 네 땅을 그 엔진으로 처음부터 두 시간씩 살린 기록이 없으면 검토가 안 뜬다', () => {
  ready();
  const at = git('rev-parse', '--short', 'HEAD'),
    key = must(run(M, process.execPath, '-e', "import('./tools/whyread.mjs').then((m) => console.log(m.keyOf('HEAD')))")).trim(),
    rec = (L, hours = 2, k = key) => put(`run/long/${k}.json`, Object.fromEntries(L.map((n) => [n, { hours, 몸짓: n === 'sky' ? 0 : 9 }]))),
    start = (n) => (log([done(n - 1, at)]), go(n)),
    all = ['sky', 'river', 'hill', 'brook'],
    miss = /처음부터 2시간 살린 기록이 없다/;
  assert.ok(!miss.test(start(86).out));
  blocked(start(87), /기록이 없다: sky · river · hill · brook/);
  rec(all.slice(0, 3));
  blocked(start(87), /기록이 없다: brook\./);
  /* 한 시간만 산 것도, 딴 엔진으로 산 것도 기록이 아니다 */ rec(all, 1);
  blocked(start(87), miss);
  fs.rmSync(`${M}/run/long/${key}.json`);
  rec(all, 2, '0123456789');
  blocked(start(88), miss);
  rec(all);
  const r = start(87);
  assert.ok(!miss.test(r.out), r.out);
  assert.match(r.out, /sky의 사람들은 두 시간 내내 쉬기만 했다/);
});
test('장부가 늙으면 검토가 안 뜬다: 맡은 이 없음 · 안 돌려 봄 · 확인 안 된 고침 · 손으로 고침', () => {
  ready();
  const at = git('rev-parse', '--short', 'HEAD'),
    fixed = (n, h) => Array.from({ length: n }, (_, i) => it('고침-' + (i + 1), { state: '고침', fix: { at, when: kst(h), by: 'L' } })),
    start = (L, old = { cold: [], unseen: [] }) => (book(L), log([done(69, at, { life: { key: 'x', ref: {} } })]), put('run/pulse.json', { reviews: get('run/pulse.json').reviews, ...(old ? { old } : {}) }), go(70));
  day({});
  must(tool('life', 'run'));
  blocked(start([it('66-1', { owner: undefined })]), /맡은 이 없는 「막는 것」 1: 66-1/);
  blocked(start([it('66-1', { at: kst(9) })]), /다시 안 돌린 「막는 것」 1: 66-1/);
  passed(start([it('66-1', { at: kst(9), ran: { at, when: kst(2), by: 'R67', say: '그대로', val: '그대로다' } })]));
  /* 장면이 낡아 서지 못한 것은 돌려 본 것이 아니다 */ blocked(start([it('66-1', { at: kst(9), ran: { at, when: kst(2), by: 'R67', say: '못 돌림', val: 'TypeError' } })]), /다시 안 돌린/);
  passed(start([it('66-1', { at: kst(9), kind: '고칠 것' })]));
  blocked(start(fixed(11, 7)), /「고침」인 채로 6시간 넘은 것 11/);
  passed(start(fixed(10, 7)));
  passed(start(fixed(11, 5)));
  blocked(start([it('66-1', { state: '확인됨' })]), /다시 돌린 것이 없다/);
  blocked(start([it('66-1', { state: '확인됨', fix: { at, when: kst(2), by: 'L' }, ran: { at, when: kst(1), by: 'L', say: '풀림', val: '됨' } })]), /스스로 확인했다/);
  /* 처음 켤 때 늙어 있던 것은 봐주되, 새로 늙은 것은 막는다 */ passed(start([it('33-1', { at: kst(20) }), it('33-2', { at: kst(20) })], null), /처음부터 늙어 있던 것이 아직 막는 것 2/);
  const old = get('run/pulse.json').old;
  assert.deepEqual(old.cold, ['33-1', '33-2']);
  blocked(start([it('33-1', { at: kst(20) }), it('66-1', { at: kst(7) })], old), /막는 것」 1: 66-1/);
  passed(start([it('33-1', { at: kst(20) })], old), /막는 것 1,/);
  assert.deepEqual(get('run/pulse.json').old.cold, ['33-1']);
});
test('장부: 두 가지가 함께 고쳐 부딪혀도 join이 다 살린다', () => {
  ready();
  const asks = get('docs/asks.json'),
    id = Math.max(...asks.map((o) => o.id)) + 1;
  book([it('66-1'), it('66-2'), it('66-3'), it('66-4')]);
  save('장부');
  git('checkout', '-q', '-b', 'wip-L');
  must(tool('issues', 'fix', '66-1', 'HEAD'));
  must(tool('issues', 'add', '67', '고칠 것', '가지에서 찾은 것이다', 'a.js:1', 'L'));
  must(tool('asks', 'add', '가지의 물음', '어떤 장면', '내 생각은', '어디서'));
  /* 줄기에서 확인한 것을 가지에서는 못 돌렸다 */ must(tool('issues', 'ran', '66-4', '못돌림', 'TypeError', 'R67'));
  /* 옛 도구를 쓰는 가지에서 들어온 줄 */ book([...get('docs/issues.json').map((o) => (o.id === '66-3' ? { ...o, owner: undefined, at: 'const x = 1', how: '반만 고침' } : o))]);
  save('가지');
  git('checkout', '-q', 'wip-mind');
  must(tool('issues', 'ran', '66-2', '풀림', '안 난다', 'R67'));
  must(tool('issues', 'ran', '66-4', '풀림', '정말 돌려 봄', 'R67'));
  must(tool('issues', 'add', '67', '막는 것', '줄기에서 찾은 것이다', 'b.js:1', '검토 67', 'E'));
  must(tool('asks', 'add', '줄기의 물음', '어떤 장면', '내 생각은', '어디서'));
  save('줄기');
  assert.equal(run(R, 'git', 'merge', 'wip-L').ok, false);
  blocked(tool('issues'), /부딪힌 채다/);
  passed(tool('issues', 'join'), /67-1 를 67-2 로 옮김/);
  must(run(R, 'git', 'commit', '-q', '--no-verify', '-m', '합침'));
  assert.deepEqual([one('66-1').state, one('66-2').state, one('67-1').what, one('67-2').what], ['고침', '확인됨', '줄기에서 찾은 것이다', '가지에서 찾은 것이다']);
  assert.deepEqual([one('66-4').state, one('66-4').ran.say], ['확인됨', '풀림']);
  assert.deepEqual([one('66-3').owner, one('66-3').how, one('66-3').at], ['L', '반만 고침', kst(1).slice(0, 13) === one('66-3').at.slice(0, 13) ? one('66-3').at : '적은 때가 바뀌었다']);
  const Q = get('docs/asks.json');
  assert.deepEqual([Q.find((o) => o.id === id).what, Q.find((o) => o.id === id + 1).what], ['줄기의 물음', '가지의 물음']);
});

test('올린 것: 하루가 달라졌는데 두 시간 넘게 안 올렸으면 보고가 막히고, 올린 판을 적으면 풀린다', () => {
  ready();
  const was = git('rev-parse', '--short', 'HEAD');
  day({});
  must(tool('life', 'run'));
  const now = next();
  day({ cold: 1 });
  must(tool('life', 'run'));
  book([]);
  const told = (h, at = was) => {
    put('docs/shown.json', [{ name: '하루 보기', version: 'v1', at, when: kst(h) }]);
    log([done(69, now, { life: { key: 'x', ref: {} } }), { n: 70, at: now, start: Date.now(), life: { key: 'x' } }]);
    note(70, '\n\n' + must(tool('life', 'table', '70')) + FABLE);
    return tool('pulse', 'told', '70');
  };
  passed(told(1));
  passed(told(3, now));
  blocked(told(3), /「하루 보기」는 .*에 올린 것/);
  must(tool('life', 'page', 'out/하루.html', 'HEAD', was));
  blocked(tool('shown', 'up', '하루 보기', 'v1', 'out/하루.html'), /이미 적은 것/);
  passed(tool('shown', 'up', '하루 보기', 'v2', 'out/하루.html'), new RegExp(`구운 커밋 ${now}`));
  passed(tool('pulse', 'told', '70'));
});

test('되살리기: 세계가 새로 서면 문이 명령을 찍어 주고, 이등분이 그 걸음을 찾고, 옮긴 장면으로 고침을 확인한다', () => {
  ready();
  book([]);
  const bent = fs.readFileSync(M + '/engine/2-mind/bent.js', 'utf8'),
    step = (s, m) => (fs.appendFileSync(M + '/engine/2-mind/bent.js', s), save(m));
  day({});
  const good = step('\n// 하나\n', '멀쩡한 걸음');
  must(tool('life', 'run'));
  step('// 둘\n', '딴 걸음');
  const at = step('// 선다\n', '세계를 세우는 걸음'),
    bad = step('// 셋\n', '그 뒤의 걸음');
  must(tool('life', 'run'));
  log([done(69, good, { life: { key: 'x', ref: {} } })]);
  const q = go(70);
  blocked(q, /세계가 섰다\(날마만 있는 마당\)/);
  assert.match(q.out, new RegExp(`revive.mjs bisect ${good} ${bad}`));
  assert.doesNotMatch(q.out, /도구가 죽었다/);
  passed(tool('revive', 'bisect', good, bad), new RegExp(`서기 바로 앞의 세계로 가른다[\\s\\S]*이 걸음부터 선다: ${at} 세계를 세우는 걸음`));
  passed(tool('revive', 'carry', bad), /scenes\/stop\//);
  const scene = `scenes/stop/${bad}-0.save`;
  blocked(tool('revive', 'again', scene), /또 선다/);
  put('engine/2-mind/bent.js', bent);
  passed(tool('revive', 'again', scene), /넘겼다/);
  /* 섰던 때에 닿기 앞에 숨졌으면 고쳐진 것이 아니다 */ day({}, { early: 1 });
  blocked(tool('revive', 'again', scene), /모른다: 섰던 때/);
  /* 서기 앞의 세계가 이미 망가져 있으면 판마다 처음부터 살린다 */ git('checkout', '-q', '--', 'mage/engine');
  fs.rmSync(`${M}/run/life`, { recursive: true, force: true });
  must(tool('life', 'run'));
  day({}, { poison: 1 });
  passed(tool('revive', 'bisect', good, bad), new RegExp(`처음부터 살린다[\\s\\S]*이 걸음부터 선다: ${at}`));
});

/* ── 줄 ── */
test('줄: 바로 띄운 시험도 자리를 받아야 돌고, 엔진이 쉼 없이 세는 동안에도 자리를 쥐고 있고, 끝나면 내놓는다', { skip: !fs.existsSync('/home/claude') }, async () => {
  /* 시험이 아닌 것은 자리 하나까지만 앉으므로(run.mjs) 시험의 이름으로 띄운다 */ const f = TMP + '/one.test.mjs',
    LINE = JSON.stringify('file://' + HERE + 'engine/test/line.js'),
    runs = TMP + '/runs2',
    seats = () => (fs.existsSync(runs) ? fs.readdirSync(runs).filter((x) => x.startsWith('seat-')) : []),
    go = (ms, more = {}) => {
      const p = spawn(process.execPath, [f, String(ms)], { env: { ...env, MAGE_RUNS: runs, ...more } });
      let out = '';
      p.stdout.on('data', (d) => (out += d));
      p.stderr.on('data', (d) => (out += d));
      return { p, out: () => out, end: new Promise((done) => p.on('close', done)) };
    },
    nap = (ms) => new Promise((done) => setTimeout(done, ms)),
    until = async (ok) => {
      for (let i = 0; i < 200 && !ok(); i++) await nap(100);
      assert.ok(ok());
    };
  /* 돌기 시작하면 말하고, 숨 돌릴 틈 없이 센다 */ fs.writeFileSync(f, `import ${LINE};\nimport { writeSync } from 'node:fs';\nwriteSync(1, '돈다 ' + process.env.MAGE_SEAT + '\\n');\nfor (const t = Date.now(); Date.now() - t < +process.argv[2]; );\n`);
  const lines = (await import('./run.mjs')) && Math.max(2, os.availableParallelism()),
    A = Array.from({ length: lines }, () => go(9000));
  await until(() => A.every((a) => a.out().includes('돈다 1')));
  assert.equal(seats().length, lines);
  const late = go(1);
  await nap(6000);
  assert.ok(!late.out().includes('돈다'), '자리가 없는데 돌았다');
  assert.match(late.out(), /줄을 선다/);
  for (const s of seats()) assert.ok(Date.now() - fs.statSync(`${runs}/${s}`).mtimeMs < 5000, '세는 동안 자리를 놓쳤다');
  /* 이미 자리를 받은 것은 그냥 간다 */ const free = go(1, { MAGE_SEAT: '1' });
  await free.end;
  assert.match(free.out(), /돈다/);
  await Promise.all([...A.map((a) => a.end), late.end]);
  assert.match(late.out(), /돈다/);
  assert.equal(seats().length, 0);
});
test('줄: 모든 시험이 줄을 부르는 파일에 닿는다', () => {
  const T = path.join(HERE, 'engine/test'),
    reach = (p, seen = new Set()) => {
      if (seen.has(p) || !fs.existsSync(p)) return seen;
      seen.add(p);
      for (const m of fs.readFileSync(p, 'utf8').matchAll(/^(?:import|export)[^'\n]*'(\.[^']+)'/gm)) reach(path.resolve(path.dirname(p), m[1]), seen);
      return seen;
    };
  assert.deepEqual(fs.readdirSync(T).filter((x) => x.endsWith('.test.js') && !reach(path.join(T, x)).has(path.join(T, 'line.js'))), [], "맨 위에 import './line.js'; 를 넣는다");
});
test('묶음마다 검토 한 번: 보고까지 한 엔진만 줄기에 든다. 시각으로는 안 막힌다', () => {
  ready();
  const a = next(),
    ask = (c) => {
      const r = spawnSync(process.execPath, ['--input-type=module', '-e', `import { seen, late } from './tools/pulse.mjs'; console.log(seen('${c}'), late())`], { cwd: M, env, encoding: 'utf8' });
      assert.equal(r.status, 0, r.stderr);
      return r.stdout.trim();
    };
  log([{ n: 1, at: a, start: Date.now() - 9e7 }]);
  assert.equal(ask(a), 'null null');
  log([{ ...done(1, a), start: Date.now() - 9e7 }]);
  assert.equal(ask(a), '1 null');
  /* 넣으면 안 된다는 답이면 보고했어도 못 든다 */ assert.equal(spawnSync(process.execPath, ['tools/pulse.mjs', 'refused', '1', '하루가 열한 배 느리다'], { cwd: M, env, encoding: 'utf8' }).status, 0);
  assert.equal(ask(a), 'null null');
  assert.equal(ask(next()), 'null null');
});
test('중간 보고: 30분이 넘으면 안 기다려 주고 45분이 넘으면 막힌다. 적으면 풀린다', () => {
  ready();
  const a = next(),
    F = M + '/run/pulse.json',
    set = (m) => fs.writeFileSync(F, JSON.stringify({ ...JSON.parse(fs.readFileSync(F, 'utf8')), said: { t: Date.now() - m * 60000, n: '앞의 보고' } })),
    ask = (...x) => spawnSync(process.execPath, ['tools/pulse.mjs', ...x], { cwd: M, env, encoding: 'utf8' });
  log([done(1, a)]);
  set(31);
  assert.notEqual(ask('wait', '1').status, 0);
  assert.equal(ask('check').status, 0);
  set(46);
  assert.match(ask('check').stderr, /중간 보고를 한 지 46분/);
  assert.equal(ask('said', '되는 것과 남은 것을 보고함').status, 0);
  assert.equal(ask('check').status, 0);
  assert.equal(ask('wait', '1').status, 0);
});
