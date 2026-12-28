// 합치는 문. 줄기(wip-mind)에 드는 것은 모두 여기를 지난다(사용자 지시 2026-12-28 23:52. 저장해 이으면 달라지는 고장이 22:36에 합쳐졌는데 한 시간 뒤에 우연히 나왔다)
//   node tools/merge.mjs <이름> <커밋|가지>    줄기 폴더에서. 딴 폴더에서 합쳐 시험하고, 녹색일 때만 줄기를 빨리 감는다. 떨어지면 줄기는 그대로다
//     --sec 165   이만큼(초) 안에 스스로 선다(8). 같은 줄을 다시 부르면 남은 시험부터 잇는다
//   node tools/merge.mjs here                  합치지 않고 지금 줄기를 시험해 녹색으로 적는다(줄기에서 바로 고친 것)
//   node tools/merge.mjs long [--sec 165]      오래 걸리는 시험을 줄기에서 돌린다. 두 시간이나 합침 열 번이 지나면 다음 합침이 막힌다
//   node tools/merge.mjs ready [--sec 165]     만드는 이가 올리기 앞에 제 가지에서. 줄기를 받은 가지면 합친 것과 엔진이 같아, 여기서 된 것은 합칠 때 다시 안 돈다
//   node tools/merge.mjs why                   지금 합침을 막는 것
//   node tools/merge.mjs push                  올리는 문(pre-push 가 부른다)
// 꼭 되어야 하는 것: 짧은 시험 모두 · 저장해 이어도 같은가(guard 의 S7) · 네 땅을 세워 15분 사는 CPU 가 앞 줄기의 1.5배 안
// 끝난 값: 0 합침 · 1 떨어짐 · 2 부딪힘 · 3 커밋이 막힘 · 4 막힘 · 8 때가 다 됨 · 9 검토가 밀림
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { gate } from './pulse.mjs';
import { git } from './big.mjs';
import { HOME, put, hold, held, all, one, had, seat, names, engine, line } from './run.mjs';
const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url))),
  TOP = path.dirname(ROOT),
  GREEN = path.join(ROOT, 'run/green.json'),
  WORK = path.join(HOME, '../mage-merge'),
  /* CPU 30초를 넘는 시험. 합칠 때마다 돌리지 않고 줄기에서 묶어 돌린다(잰 것은 docs/MERGE.md) */ LONG = [],
  /* 긴 파일 가운데 합칠 때마다 꼭 볼 것 */ ALWAYS = ['guard#^S7'],
  HOURS = 2,
  MERGES = 10,
  SLOW = 1.5;
const clean = (() => {
    const { GIT_DIR, GIT_WORK_TREE, GIT_PREFIX, GIT_INDEX_FILE, ...env } = process.env;
    return env;
  })(),
  at = (dir, ...a) => {
    const r = spawnSync('git', a, { cwd: dir, encoding: 'utf8', maxBuffer: 1 << 28, env: { ...clean, MERGE_TO: 'wip-mind' } });
    return { ok: r.status === 0, out: (r.stdout + r.stderr).trim() };
  },
  no = (s, code = 4) => (console.error(s), process.exit(code)),
  read = (f, d) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : d),
  book = () => read(GREEN, { green: {} }),
  tree = (c, dir = TOP) => at(dir, 'rev-parse', c + ':mage/engine').out,
  A = process.argv.slice(2),
  take = (k) => {
    const i = A.indexOf(k);
    return i < 0 ? undefined : A.splice(i, 2)[1];
  },
  sec = +(take('--sec') ?? Infinity),
  born = Date.now(),
  left = () => sec - (Date.now() - born) / 1000,
  [cmd, what] = A;
/* 엔진이 같은 녹색 */ const green = (t) => Object.values(book().green).find((g) => g.tree === t);
const must = (root) => [...names(root).filter((n) => !LONG.includes(n)), ...ALWAYS];
/* 네 땅을 세우고 15분 사는 CPU(초). 같은 엔진은 한 번만 잰다 */ const cost = async (root, again) => {
  const F = path.join(HOME, `cost-${engine(root).engine}.json`),
    was = read(F, null);
  if (was && !again) return was;
  const free = await seat('네 땅의 CPU', console.error, true);
  try {
    const src = `import { load, LAND_NAMES } from ${JSON.stringify('file://' + root + '/engine/0-land/load.js')}; import { build } from ${JSON.stringify('file://' + root + '/engine/3-run/build.js')}; const O = {}; for (const n of LAND_NAMES) { const c = process.cpuUsage().user; build(load(n)).run(900); O[n] = Math.round((process.cpuUsage().user - c) / 1e4) / 100; } console.log(JSON.stringify(O));`,
      r = await new Promise((done) => {
        const p = spawn(process.execPath, ['--input-type=module', '-e', src], { stdio: ['ignore', 'pipe', 'pipe'] }),
          t = setTimeout(() => p.kill('SIGKILL'), Math.max(5000, Math.min(left(), 1e6) * 1000));
        let stdout = '',
          stderr = '';
        p.stdout.on('data', (d) => (stdout += d));
        p.stderr.on('data', (d) => (stderr += d));
        p.on('close', (status, signal) => (clearTimeout(t), done({ status, signal, stdout, stderr })));
      });
    if (r.signal) return null;
    const last = r.stdout.trim().split('\n').at(-1),
      O = r.status === 0 && last?.startsWith('{') ? JSON.parse(last) : { bad: (r.stderr.match(/^.*Error.*$/m) ?? [r.stderr.slice(-300)])[0] };
    if (!O.bad) for (const k in was ?? {}) O[k] = Math.min(O[k], was[k]);
    if (!O.bad) put(F, O);
    return O;
  } finally {
    free();
  }
};
/* 그 폴더의 엔진을 앞 줄기의 엔진과 비교해 잰다. { bad [글], wait 때가 다 됨, cpu } */ const prove = async (root, base) => {
  const R = await all(must(root), { root, sec: left(), first: cmd !== 'ready', tell: console.error, each: (r) => (!r.was || !r.ok) && console.log('  ' + line(r).replace(/\n/g, '\n  ')) }),
    bad = [],
    fell = R.filter((r) => r.end && !r.ok);
  for (const r of fell) for (const t of r.fail.length ? r.fail : [{ name: r.crash }]) bad.push(`떨어짐: ${r.name} › ${t.name}`);
  const wait = R.some((r) => !r.end) || left() < 5;
  if (wait) return { bad, wait: true };
  let was = await cost(base),
    now = await cost(root);
  if (!was || !now) return { bad, wait: true };
  if (now.bad) bad.push(`네 땅이 서지 못한다: ${now.bad}`);
  else if (!was.bad) {
    const over = () => Object.keys(now).filter((k) => was[k] && now[k] > was[k] * SLOW && now[k] - was[k] > 1);
    /* 붐비는 기계에서는 들쭉날쭉하다. 넘으면 둘 다 한 번 더 재어 작은 쪽을 쓴다 */ if (over().length) (was = (await cost(base, true)) ?? was), (now = (await cost(root, true)) ?? now);
    for (const k of over()) bad.push(`느려짐: ${k} 15분에 CPU ${was[k]}초 → ${now[k]}초`);
  }
  return { bad, cpu: now, was, tests: R.reduce((n, r) => n + r.pass.length, 0) };
};
const note = (sha, o) => {
  const B = book();
  B.green[sha] = { tree: tree(sha), at: new Date(Date.now() + 9 * 3600000).toISOString().slice(5, 16).replace('T', ' '), ...o };
  put(GREEN, B);
};
/* 지금 합침을 막는 것 */ const stuck = () => {
  const B = book(),
    O = [];
  if (LONG.length) {
    const h = B.long ? (Date.now() - B.long.t) / 3600000 : Infinity,
      n = B.long?.merges ?? Infinity;
    if (!B.long) O.push('오래 걸리는 시험을 줄기에서 한 번도 안 돌렸다. node tools/merge.mjs long');
    else if (h > HOURS || n >= MERGES) O.push(`오래 걸리는 시험이 묵었다(${h.toFixed(1)}시간, 합침 ${n}번). node tools/merge.mjs long`);
    if (B.long?.bad?.length) O.push(`오래 걸리는 시험이 떨어져 있다: ${B.long.bad.join(' · ')}`);
  }
  return O;
};
const trunk = () => {
  const b = at(TOP, 'branch', '--show-current').out;
  if (!['wip-mind', 'main'].includes(b)) no(`줄기 폴더에서 부른다(지금 가지는 ${b || '없음'})`);
  return b;
};
/* 합쳐 볼 폴더. 한 번에 하나만 쓴다 */ const desk = (sha) => {
  if (!fs.existsSync(WORK + '/.git')) {
    at(TOP, 'worktree', 'prune');
    const r = at(TOP, 'worktree', 'add', '--detach', '--force', WORK, sha);
    if (!r.ok) no(r.out);
  }
  at(WORK, 'merge', '--abort');
  for (const a of [['checkout', '-q', '--force', '--detach', sha], ['clean', '-fdq']]) {
    const r = at(WORK, ...a);
    if (!r.ok) no(r.out);
  }
  return WORK;
};
/* 앞 줄기의 엔진만 꺼내 둔 폴더 */ const old = (sha) => {
  const d = path.join(HOME, 'base-' + tree(sha).slice(0, 12)),
    m = d + '/mage';
  if (!fs.existsSync(m + '/engine/3-run/build.js')) {
    fs.mkdirSync(d, { recursive: true });
    execFileSync('sh', ['-c', `git archive ${sha} mage/engine mage/tools | tar -x -C "${d}"`], { cwd: TOP, env: clean });
  }
  /* 이틀 묵은 것은 치운다 */ for (const f of fs.readdirSync(HOME)) if (f.startsWith('base-') && HOME + '/' + f !== d && Date.now() - fs.statSync(HOME + '/' + f).mtimeMs > 2 * 864e5) fs.rmSync(HOME + '/' + f, { recursive: true, force: true });
  return m;
};
if (cmd === 'push') {
  const zero = (s) => /^0+$/.test(s ?? '0');
  for (const l of fs.readFileSync(0, 'utf8').split('\n')) {
    const [, mine, to, its] = l.split(' ');
    if (!to || zero(mine)) continue;
    if (to === 'refs/heads/wip-mind' || to === 'refs/heads/main') {
      const t = tree(mine);
      if (!zero(its) && at(TOP, 'cat-file', '-e', its).ok && tree(its) === t) continue;
      if (!green(t)) no(`막힘: 그 엔진(${mine.slice(0, 7)})은 합치는 문을 안 지났다. 줄기 폴더에서 node tools/merge.mjs <이름> <커밋>, 바로 고친 것이면 node tools/merge.mjs here`);
    } else if (to.startsWith('refs/heads/wip-')) {
      const now = at(TOP, 'ls-remote', 'origin', 'refs/heads/wip-mind').out.split(/\s/)[0] || at(TOP, 'rev-parse', 'origin/wip-mind').out;
      if (!at(TOP, 'merge-base', '--is-ancestor', now, mine).ok) no(`막힘: 지금 줄기(${now.slice(0, 7)})가 이 가지에 없다. git fetch && git merge origin/wip-mind 하고 시험을 다시 돌린 뒤 올린다(node tools/merge.mjs ready)`);
    }
  }
} else if (cmd === 'why') {
  const S = stuck(),
    g = green(tree('HEAD'));
  console.log(g ? `지금 줄기는 녹색이다(${g.at} ${g.by})` : '지금 줄기의 엔진은 녹색이 아니다. node tools/merge.mjs here');
  console.log(S.length ? '합침을 막는 것:\n' + S.map((s) => '  ' + s).join('\n') : '합칠 수 있다');
  process.exit(S.length || !g ? 1 : 0);
} else if (cmd === 'ready') {
  const base = at(TOP, 'merge-base', 'HEAD', 'origin/wip-mind').out;
  if (at(TOP, 'rev-parse', 'origin/wip-mind').out !== base) console.log('지금 줄기를 안 받은 가지다. 합치면 엔진이 달라져 시험을 다시 돈다. git fetch && git merge origin/wip-mind');
  const r = await prove(ROOT, old(base));
  for (const s of r.bad) console.log(s);
  console.log(r.bad.length ? '올리지 않는다' : r.wait ? '때가 다 됐다. 같은 줄을 한 번 더' : `됐다. 시험 ${r.tests}, 네 땅의 CPU ${JSON.stringify(r.cpu)}`);
  process.exit(r.bad.length ? 1 : r.wait ? 8 : 0);
} else if (cmd === 'here') {
  gate();
  trunk();
  if (at(TOP, 'status', '--porcelain', '--untracked-files=no', '--', 'mage/engine').out) no('커밋 안 한 엔진이 있다');
  const sha = at(TOP, 'rev-parse', 'HEAD').out,
    last = Object.keys(book().green).at(-1),
    r = await prove(ROOT, last ? old(last) : ROOT);
  for (const s of r.bad) console.log(s);
  if (r.bad.length) no('녹색이 아니다', 1);
  if (r.wait) no('때가 다 됐다. 같은 줄을 한 번 더', 8);
  note(sha, { by: '줄기', cpu: r.cpu, tests: r.tests });
  console.log(`녹색 ${sha.slice(0, 7)} 시험 ${r.tests}`);
} else if (cmd === 'long') {
  const sha = at(TOP, 'rev-parse', 'HEAD').out,
    b = trunk(),
    R = await all(LONG, { root: ROOT, sec: left(), tell: console.error, each: (r) => console.log(line(r)) }),
    bad = R.filter((r) => r.end && !r.ok).flatMap((r) => (r.fail.length ? r.fail : [{ name: r.crash }]).map((t) => `${r.name} › ${t.name}`));
  if (R.some((r) => !r.end)) no('때가 다 됐다. 같은 줄을 한 번 더', 8);
  put(GREEN, { ...book(), long: { t: Date.now(), sha: sha.slice(0, 7), merges: 0, bad } });
  console.log(bad.length ? `떨어진 것 ${bad.length}. 고치거나 맡길 때까지 다음 합침이 막힌다(${b})` : '오래 걸리는 시험이 모두 됐다');
  process.exit(bad.length ? 1 : 0);
} else if (cmd && what) {
  gate();
  const b = trunk(),
    head = at(TOP, 'rev-parse', 'HEAD').out,
    c = at(TOP, 'rev-parse', '--short', what + '^{commit}');
  if (!c.ok) no('그런 커밋이 없다: ' + what);
  if (at(TOP, 'merge-base', '--is-ancestor', c.out, 'HEAD').ok) no(`${c.out} 는 벌써 줄기에 있다`, 0);
  const S = stuck();
  if (S.length) no('막힘:\n' + S.map((s) => '  ' + s).join('\n'));
  if (!green(tree('HEAD'))) no('막힘: 지금 줄기의 엔진이 녹색이 아니다. 무엇이 떨어뜨렸는지 가릴 수 없다. node tools/merge.mjs here');
  const LOCK = path.join(HOME, 'merging'),
    who = held(LOCK);
  if (who) no(`${who.what} 을(를) 합치는 중이다`);
  process.on('exit', hold(LOCK, { what: cmd }));
  const W = desk(head);
  at(W, 'merge', '--no-ff', '--no-commit', c.out);
  const U = () => at(W, 'diff', '--name-only', '--diff-filter=U').out.split('\n').filter(Boolean);
  if (U().includes('mage/docs/laws.json')) {
    const j = spawnSync(process.execPath, ['tools/laws.mjs', 'join'], { cwd: W + '/mage', encoding: 'utf8', env: { ...clean, MERGE_TO: b } });
    if (j.status !== 0) no('카드를 못 합쳤다: ' + j.stderr, 2);
  }
  if (U().length) {
    const m = at(W, 'merge-base', head, c.out).out;
    console.log(`${cmd} 부딪힘. 줄기는 그대로다. ${cmd} 에게 돌려준다: git fetch && git merge origin/${b}`);
    for (const f of U()) console.log(`  ${f}  줄기에서 고친 것: ${at(W, 'log', '--no-merges', '--format=%h %s', `${m}..${head}`, '--', f).out.split('\n').slice(0, 3).join(' | ') || '?'}`);
    at(W, 'merge', '--abort');
    process.exit(2);
  }
  const k = at(W, 'commit', '-qm', `wip-${cmd}(${c.out})를 합침`);
  if (!k.ok) no(`${cmd} 커밋이 막힘. 줄기는 그대로다\n${k.out}`, 3);
  const sha = at(W, 'rev-parse', 'HEAD').out,
    same = tree(sha) === tree(head),
    r = same ? { bad: [], cpu: green(tree(head)).cpu, tests: 0 } : await prove(W + '/mage', old(head));
  if (r.bad.length) {
    console.log(`${cmd} 떨어짐. 줄기는 그대로다. ${cmd} 에게 돌려준다(합쳐 본 것은 ${sha.slice(0, 7)}):`);
    for (const s of r.bad) console.log('  ' + s);
    process.exit(1);
  }
  if (r.wait) no('때가 다 됐다. 같은 줄을 한 번 더', 8);
  const go = at(TOP, 'merge', '--ff-only', sha);
  if (!go.ok) no(`녹색이지만 줄기를 못 옮겼다. 그사이 줄기가 움직였거나 고친 것이 겹친다. 다시 부른다\n${go.out}`);
  note(sha, { by: cmd, cpu: r.cpu, tests: r.tests });
  const B = book();
  if (B.long && !same) put(GREEN, { ...B, long: { ...B.long, merges: B.long.merges + 1 } });
  console.log(`${cmd} 합침 ${sha.slice(0, 7)}. 시험 ${r.tests || '같은 엔진'}${r.was ? `, 네 땅의 CPU ${JSON.stringify(r.was)} → ${JSON.stringify(r.cpu)}` : ''}. 올린다: git push origin ${b}`);
} else no('merge.mjs <이름> <커밋> | here | long | ready | why | push');
