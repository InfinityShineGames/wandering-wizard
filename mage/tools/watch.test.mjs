// 검토 · 장부 · 만드는 이를 살피는 문을 일부러 어겨 본다: node --test tools/watch.test.mjs
// 진짜 기록(run/pulse.json)과 장부는 건드리지 않는다. 임시로 받은 곳에서 어긴다. 엔진은 돌리지 않는다
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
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
after(() => fs.rmSync(TMP, { recursive: true, force: true }));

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
