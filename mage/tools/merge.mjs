// 합치는 문. 줄기(wip-mind)에 드는 것은 모두 여기를 지난다(사용자 지시 2026-12-28 23:52. 저장해 이으면 달라지는 고장이 22:36에 합쳐졌는데 한 시간 뒤에 우연히 나왔다)
//   node tools/merge.mjs <이름> <커밋|가지>    줄기 폴더에서. 딴 폴더에서 합쳐 시험하고, 녹색일 때만 줄기를 빨리 감는다. 떨어지면 줄기는 그대로다
//     --sec 165   이만큼(초) 안에 스스로 선다(8). 같은 줄을 다시 부르면 남은 시험부터 잇는다
//   node tools/merge.mjs here                  합치지 않고 지금 줄기를 시험해 녹색으로 적는다(줄기에서 바로 고친 것)
//   node tools/merge.mjs long [--sec 165]      오래 걸리는 시험을 줄기에서 돌린다. 두 시간이나 합침 열 번이 지나면 다음 합침이 막힌다
//   node tools/merge.mjs ready [--sec 165]     만드는 이가 올리기 앞에 제 가지에서. 줄기를 받은 가지면 합친 것과 엔진이 같아, 여기서 된 것은 합칠 때 다시 안 돈다
//   node tools/merge.mjs sync                  만드는 이가 제 가지에서. 줄기를 받아 합친다. 카드(laws.json)와 땅의 자료 · 장부의 부딪힘은 저절로 푼다
//   node tools/merge.mjs doors                 문(이 파일 · laws · pulse · 훅 …)을 고친 이가. 고친 문을 하나씩 일부러 어겨 보는 시험을 돌려 적어 둔다. 안 적힌 문은 합치지도 줄기에 올리지도 못한다
//   node tools/merge.mjs why                   지금 합침을 막는 것
//   node tools/merge.mjs live [커밋]            네 땅의 CPU 만 잰다
//   node tools/merge.mjs push                  올리는 문(pre-push 가 부른다)
// 꼭 되어야 하는 것: 짧은 시험 모두 · 저장해 이어도 같은가(guard 의 S7. 더 짧게 줄이면 12-28의 고장을 못 잡는다) · 네 땅을 세워 15분 사는 CPU 가 앞 줄기의 1.5배 안
// 떨어진 것은 장부(docs/fails.json, tools/fails.mjs)와 맞춘다. 장부에 없는 것이 떨어지면 막히고, 되기 시작한 줄은 합칠 때 지워진다
// 새 시험이나 바뀐 시험은 고치기 앞의 엔진에서 떨어져야 한다. 하나도 안 떨어지면 막힌다. 본디 되던 것을 지키려는 것이면 그 시험에 「지키는 시험: <까닭>」이라고 적는다
// 장부의 떨어지는 줄은 늘 수 없다. 새로 미룬 시험(yet · skip)은 앞 줄기에 없던 이름일 때만 더할 수 있고 그 수를 말한다
// 긴 시험(long)에서 장부에 없는 것이 떨어지면, 그 가운데 하나라도 고치는 합침만 지나간다
// 끝난 값: 0 합침 · 1 떨어짐 · 2 부딪힘 · 3 커밋이 막힘 · 4 막힘 · 8 때가 다 됨 · 9 검토가 밀림
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { gate } from './pulse.mjs';
import { mend } from './mend.mjs';
import { lands } from './village.mjs';
import { book as fallen, match, down, pack, id } from './fails.mjs';
import { HOME, put, hold, held, all, had, seat, lift, names, engine, line } from './run.mjs';
const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url))),
  TOP = path.dirname(ROOT),
  GREEN = path.join(ROOT, 'run/green.json'),
  /* 줄기 폴더마다 하나 */ WORK = path.join(HOME, '../mage-merge-' + path.basename(TOP)),
  /* CPU 20초 안팎을 넘는 시험(2026-12-29 PC에서 잼). 합칠 때마다 돌리지 않고 줄기에서 묶어 돌린다 */ LONG = ['again', 'fuzz', 'life', 'village', 'twin', 'guard', 'turn', 'grow', 'break', 'cold', 'spoil', 'scenes4', 'nature', 'flip', 'value'],
  /* 긴 파일 가운데 합칠 때마다 꼭 볼 것(「파일#이름의 무늬」) */ ALWAYS = ['guard#^S7'],
  HOURS = 2,
  MERGES = 10,
  SLOW = 1.5;
/* 문마다 그것을 일부러 어겨 보는 시험과, 그 시험이 보는 도구들 */ const DOORS = {
  'merge.test.mjs': ['merge.mjs', 'run.mjs', 'fails.mjs', 'mend.mjs', 'events.mjs', 'merge.test.mjs', 'hooks/'],
  'gate.mjs': ['laws.mjs', 'big.mjs', 'count.mjs', 'gate.mjs'],
  'watch.test.mjs': ['pulse.mjs', 'issues.mjs', 'asks.mjs', 'life.mjs', 'shown.mjs', 'crew.mjs', 'revive.mjs', 'watch.test.mjs'],
};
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
  /* 떨어지는 시험의 장부도 녹색의 일부다. 장부만 고쳐도 다시 맞춘다(시험한 것은 그대로 산다) */ falls = (c) => ((r) => (r.ok ? r.out : ''))(at(TOP, 'rev-parse', '-q', '--verify', c + ':mage/docs/fails.json')),
  A = process.argv.slice(2),
  take = (k) => {
    const i = A.indexOf(k);
    return i < 0 ? undefined : A.splice(i, 2)[1];
  },
  sec = +(take('--sec') ?? Infinity),
  born = Date.now(),
  left = () => sec - (Date.now() - born) / 1000,
  [cmd, what] = A;
/* 그 커밋과 엔진도 장부도 같은 녹색 */ const green = (c) => Object.entries(book().green).find(([s, g]) => g.tree === tree(c) && (g.falls ?? falls(s)) === falls(c))?.[1];
/* 그 커밋의 문마다의 지문 */ const doors = (c) => {
    const L = at(TOP, 'ls-tree', '-r', c, '--', 'mage/tools/').out.split('\n').map((l) => l.split(/[ \t]+/).slice(2));
    return Object.fromEntries(Object.entries(DOORS).map(([d, F]) => [d, createHash('md5').update(L.filter(([, f]) => F.some((x) => f?.startsWith('mage/tools/' + x))).join('\n')).digest('hex').slice(0, 12)]));
  },
  tried = (d, s) => path.join(HOME, `door-${d}-${s}.json`),
  /* from 뒤로 고쳤는데 아직 안 어겨 본 문 */ shut = (c, from) => {
    const A = doors(from),
      B = doors(c),
      O = Object.keys(B).filter((d) => B[d] !== A[d] && !fs.existsSync(tried(d, B[d])));
    return O.length ? `문을 고쳤는데 하나씩 어겨 본 적이 없다(${O.map((d) => `${d} ${B[d]}`).join(' · ')}). 고친 폴더에서 node tools/merge.mjs doors` : null;
  };
const must = (root) => [...names(root).filter((n) => !LONG.includes(n)), ...ALWAYS],
  far = (root) => LONG.filter((n) => names(root).includes(n));
/* 네 땅을 세우고 15분 사는 CPU(초)와. 같은 엔진은 한 번만 잰다 */ const cost = async (root, again) => {
  const F = path.join(HOME, `cost-${engine(root).engine}.json`),
    was = read(F, null);
  if (was && !again) return was;
  const free = await seat('네 땅의 CPU', console.error, true);
  try {
    const src = `import { pick } from ${JSON.stringify('file://' + root + '/tools/village.mjs')}; import { build } from ${JSON.stringify('file://' + root + '/engine/3-run/build.js')}; const O = {}; for (const n of ${JSON.stringify(await lands())}) { const { land } = await pick(n), c = process.cpuUsage().user; build(land).run(900); O[n] = Math.round((process.cpuUsage().user - c) / 1e4) / 100; } console.log(JSON.stringify(O));`,
      r = await new Promise((done) => {
        const p = spawn(process.execPath, ['--input-type=module', '-e', src], { stdio: ['ignore', 'pipe', 'pipe'] }),
          t = (lift(p.pid), setTimeout)(() => p.kill('SIGKILL'), Math.max(5000, Math.min(left(), 1e6) * 1000));
        let stdout = '',
          stderr = '';
        p.stdout.on('data', (d) => (stdout += d));
        p.stderr.on('data', (d) => (stderr += d));
        p.on('close', (status, signal) => (clearTimeout(t), done({ status, signal, stdout, stderr })));
      });
    if (r.signal) return null;
    const last = r.stdout.trim().split('\n').at(-1),
      O = r.status === 0 && last?.startsWith('{') ? JSON.parse(last) : { bad: (r.stderr.match(/^.*Error.*$/m) ?? [r.stderr.slice(-300)])[0] };
    if (!O.bad) for (const k in was ?? {}) if (typeof O[k] === 'number') O[k] = Math.min(O[k], was[k]);
    if (!O.bad) put(F, O);
    return O;
  } finally {
    free();
  }
};
// ── 새 시험
const quote = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
/* 시험 파일의 글에서 시험마다의 { like 이름의 무늬, text 그 글 } */ const cases = (src) => {
  const M = [...(src ?? '').matchAll(/^( *)(?:test|yet)\(\s*(`(?:\\.|[^`\\])*`|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*")/gm)];
  return new Map(
    M.map((m, i) => {
      const name = m[2].slice(1, -1).replace(/\\(['"`\\])/g, '$1'),
        /* 바로 위의 주석 한 줄까지 그 시험의 글로 친다 */ up = src.lastIndexOf('\n', m.index - 2) + 1,
        from = /^\s*(\/\/|\/\*)/.test(src.slice(up, m.index)) ? up : m.index;
      return [name, { like: name.split(/\$\{[^}]*\}/).map(quote).join('.*'), text: src.slice(from, M[i + 1]?.index ?? src.length) }];
    }),
  );
};
/* 앞 엔진에 새 시험을 얹은 폴더 */ const mixed = (root, base) => {
  const d = path.join(HOME, 'base-' + engine(base).engine + '-' + engine(root).kit, 'mage');
  fs.rmSync(d, { recursive: true, force: true });
  fs.mkdirSync(d, { recursive: true });
  for (const f of ['engine', 'tools']) fs.cpSync(path.join(base, f), path.join(d, f), { recursive: true });
  fs.rmSync(d + '/engine/test', { recursive: true, force: true });
  fs.cpSync(root + '/engine/test', d + '/engine/test', { recursive: true });
  return d;
};
const newer = async (root, base) => {
  const src = (r, f) => (fs.existsSync(`${r}/engine/test/${f}.test.js`) ? fs.readFileSync(`${r}/engine/test/${f}.test.js`, 'utf8') : ''),
    C = names(root).flatMap((f) => {
      const A = cases(src(base, f));
      return [...cases(src(root, f))].filter(([n, c]) => A.get(n)?.text.trim() !== c.text.trim()).map(([n, c]) => ({ f, n, ...c, keeps: /지키는 시험: *\S.{4,}/.test(c.text) }));
    });
  if (!C.length) return { bad: [], C };
  const d = mixed(root, base),
    R = await all([...new Set(C.map((c) => c.f))].map((f) => `${f}#^(아직: )?(${C.filter((c) => c.f === f).map((c) => c.like).join('|')})$`), { root: d, sec: left(), first: cmd !== 'ready', tell: console.error });
  if (R.some((r) => !r.end)) return { bad: [], C, wait: true };
  const D = Object.assign({}, ...R.map(down)),
    lost = R.filter((r) => r.crash).map((r) => r.name.split('#')[0]),
    fell = Object.keys(D).length,
    free = C.filter((c) => !c.keeps);
  if (lost.length) console.log(`  앞 엔진에 없는 것을 불러 새 시험을 못 재는 파일: ${lost.join(' ')}`);
  return { D, C, bad: fell || !free.length ? [] : [`빈 시험: 새로 넣거나 바꾼 시험이 고치기 앞의 엔진에서도 모두 된다. 무엇을 잡는 시험인지 다시 본다. 되던 것을 지키려는 것이면 그 시험에 「지키는 시험: <까닭>」이라 적는다\n${free.slice(0, 6).map((c) => `      ${c.f} › ${c.n}`).join('\n')}`] };
};
/* 그 폴더의 엔진을 앞 줄기의 엔진과 비교해 잰다. { bad [글], wait 때가 다 됨, cpu, back 이제 되는 줄 } */ const prove = async (root, base, was0) => {
  const R = await all(must(root), { root, sec: left(), first: cmd !== 'ready', tell: console.error, each: (r) => (!r.was || !r.ok) && console.log('  ' + line(r).replace(/\n/g, '\n  ')) }),
    L = fallen(path.join(root, 'docs/fails.json')),
    I = read(path.join(root, 'docs/issues.json'), []),
    M = match(R.filter((r) => r.end), L, I),
    bad = [],
    N = was0 ? await newer(root, base) : { bad: [], C: [], D: {} };
  for (const [k, how] of M.odd) bad.push(`${how}: ${k}  장부(docs/fails.json)에 없다`);
  for (const o of M.bare) bad.push(`장부의 줄에 맡은 이 · 언제부터 · 있는 지적 번호가 다 있어야 한다: ${o.test}`);
  for (const o of M.gone) bad.push(`안 되던 시험이 없어졌다: ${o.test}  이름을 바꿨으면 장부도 고친다`);
  bad.push(...N.bad);
  if (was0) {
    /* 장부의 줄은 앞 줄기에서도 안 되던 것만 새로 적을 수 있다. 되던 것을 떨어뜨리고 적어 두면 막는다 */ const had0 = new Set(was0.map((o) => o.test));
    for (const o of L.filter((o) => !had0.has(o.test))) {
      const f = o.test.split(' › ')[0],
        A = had(f, base);
      if (N.D?.[o.test] || (A && down(A)[o.test]) || (LONG.includes(f) && !A)) continue;
      bad.push(`앞 줄기에서는 되던 것을 장부에 적었다: ${o.test}  고친다`);
    }
    const fell = (L) => L.filter((o) => (o.how ?? (o.test.includes(' › 아직: ') ? '아직' : '떨어짐')) === '떨어짐').length;
    if (fell(L) > fell(was0)) bad.push(`장부의 떨어지는 시험이 ${fell(was0)} → ${fell(L)}로 늘었다. 늘릴 수 없다. 고친다`);
    if (L.length > was0.length) console.log(`  장부가 ${was0.length} → ${L.length}. 새로 미룬 시험의 수를 보고에 적는다`);
  }
  if (R.some((r) => !r.end) || N.wait || left() < 5) return { bad, wait: true };
  let was = await cost(base),
    now = await cost(root);
  if (!was || !now) return { bad, wait: true };
  if (now.bad) bad.push(`네 땅이 서지 못한다: ${now.bad}`);
  if (!now.bad && !was.bad) {
    const over = () => Object.keys(now).filter((k) => typeof now[k] === 'number' && was[k] && now[k] > was[k] * SLOW && now[k] - was[k] > 1);
    /* 붐비는 기계에서는 들쭉날쭉하다. 넘으면 둘 다 한 번 더 재어 작은 쪽을 쓴다 */ if (over().length) (was = (await cost(base, true)) ?? was), (now = (await cost(root, true)) ?? now);
    for (const k of over()) bad.push(`느려짐: ${k} 15분에 CPU ${was[k]}초 → ${now[k]}초`);
  }
  return { bad, cpu: now, was, back: M.back, fresh: N.C.length, tests: R.reduce((n, r) => n + r.pass.length, 0) };
};
const note = (sha, o) => {
  const B = book();
  B.green[sha] = { tree: tree(sha), falls: falls(sha), at: new Date(Date.now() + 9 * 3600000).toISOString().slice(5, 16).replace('T', ' '), ...o };
  put(GREEN, B);
};
/* 지금 합침을 막는 것 */ const stuck = () => {
  const B = book(),
    O = [];
  if (LONG.length) {
    const h = B.long ? (Date.now() - B.long.t) / 3600000 : Infinity,
      n = B.long?.merges ?? Infinity;
    if (B.long && (h > HOURS || n >= MERGES)) O.push(`오래 걸리는 시험이 묵었다(${h.toFixed(1)}시간, 합침 ${n}번). node tools/merge.mjs long`);
    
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
const rub = (W) => at(W, 'diff', '--name-only', '--diff-filter=U').out.split('\n').filter(Boolean);
/* 저절로 풀 수 있는 부딪힘을 푼다: 카드와 지적은 제 도구의 join, 땅의 자료와 딴 장부는 이름으로 맞춰(mend.mjs) */ const soothe = (W, to) => {
  const call = (...a) => spawnSync(process.execPath, a, { cwd: W + '/mage', encoding: 'utf8', env: { ...clean, ...(to ? { MERGE_TO: to } : {}) } });
  for (const f of rub(W)) {
    if (f === 'mage/docs/laws.json') {
      const j = call('tools/laws.mjs', 'join');
      if (j.status !== 0) no('카드를 못 합쳤다: ' + j.stderr, 2);
      const moved = j.stdout.split('\n').filter((l) => /^카드 \d+ → /.test(l));
      if (moved.length) console.log(moved.join('\n'));
    } else if (/^mage\/(engine\/0-land|docs)\/.*\.json$/.test(f)) {
      const S = [1, 2, 3].map((n) => ((r) => (r.status === 0 ? r.stdout : null))(spawnSync('git', ['show', `:${n}:${f}`], { cwd: W, encoding: 'utf8', maxBuffer: 1 << 28, env: clean }))),
        o = S[1] !== null && S[2] !== null ? mend(...S) : null;
      if (o !== null) fs.writeFileSync(path.join(W, f), o);
      else if (f !== 'mage/docs/issues.json' || call('tools/issues.mjs', 'join').status !== 0) continue;
      at(W, 'add', '--', f);
      console.log(`저절로 풂: ${f}`);
    }
  }
};
/* 앞 줄기의 엔진만 꺼내 둔 폴더 */ const old = (sha) => {
  const d = path.join(HOME, 'base-' + tree(sha).slice(0, 12)),
    m = d + '/mage';
  if (!fs.existsSync(m + '/engine/3-run/build.js')) {
    fs.mkdirSync(d, { recursive: true });
    execFileSync('sh', ['-c', `git archive ${sha} mage/engine mage/tools $(git ls-tree --name-only ${sha} mage/docs/fails.json) | tar -x -C "${d}"`], { cwd: TOP, env: clean });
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
      const why = !zero(its) && at(TOP, 'cat-file', '-e', its).ok && shut(mine, its);
      if (why) no('막힘: ' + why);
      if (!zero(its) && at(TOP, 'cat-file', '-e', its).ok && tree(its) === tree(mine) && falls(its) === falls(mine)) continue;
      if (!green(mine)) no(`막힘: 그 엔진과 장부(${mine.slice(0, 7)})은 합치는 문을 안 지났다. 줄기 폴더에서 node tools/merge.mjs <이름> <커밋>, 바로 고친 것이면 node tools/merge.mjs here`);
    } else if (to.startsWith('refs/heads/wip-')) {
      const now = at(TOP, 'ls-remote', 'origin', 'refs/heads/wip-mind').out.split(/\s/)[0] || at(TOP, 'rev-parse', 'origin/wip-mind').out;
      if (!at(TOP, 'merge-base', '--is-ancestor', now, mine).ok) no(`막힘: 지금 줄기(${now.slice(0, 7)})가 이 가지에 없다. git fetch && git merge origin/wip-mind 하고 시험을 다시 돌린 뒤 올린다(node tools/merge.mjs ready)`);
    }
  }
} else if (cmd === 'doors') {
  if (at(TOP, 'status', '--porcelain', '--untracked-files=no', '--', 'mage/tools').out) no('커밋 안 한 도구가 있다. 커밋한 것을 어겨 본다');
  const N = doors('HEAD'),
    todo = Object.keys(N).filter((d) => (what ? d === what : !fs.existsSync(tried(d, N[d]))));
  let bad = 0;
  for (const d of todo) {
    const free = await seat(`문 어겨 보기 ${d}`, console.error, false, true),
      code = await new Promise((done) => spawn(process.execPath, [...(d.endsWith('.test.mjs') ? ['--test', '--test-reporter=dot'] : []), 'tools/' + d], { cwd: ROOT, stdio: 'inherit', env: { ...clean, MAGE_SEAT: '1' } }).on('close', done));
    free();
    if (code === 0) put(tried(d, N[d]), { at: Date.now(), sha: at(TOP, 'rev-parse', '--short', 'HEAD').out });
    else bad++;
    console.log(`${d} ${code === 0 ? '모두 맞음' : '어긋남'}`);
  }
  if (!todo.length) console.log('모두 어겨 본 문이다');
  process.exit(bad ? 1 : 0);
} else if (cmd === 'live') {
  const o = await cost(what ? old(at(TOP, 'rev-parse', what).out) : ROOT, true);
  console.log(JSON.stringify(o));
  process.exit(!o ? 8 : o.bad ? 1 : 0);
} else if (cmd === 'why') {
  const S = stuck(),
    g = green('HEAD');
  console.log(g ? `지금 줄기는 녹색이다(${g.at} ${g.by})` : '지금 줄기의 엔진은 녹색이 아니다. node tools/merge.mjs here');
  if (book().long?.bad?.length) console.log(`긴 시험이 떨어져 있다. 이 가운데 하나라도 고치는 합침만 지나간다:\n  ${book().long.bad.join('\n  ')}`);
  console.log(S.length ? '합침을 막는 것:\n' + S.map((s) => '  ' + s).join('\n') : '합칠 수 있다');
  process.exit(S.length || !g || book().long?.bad?.length ? 1 : 0);
} else if (cmd === 'sync') {
  if (at(TOP, 'status', '--porcelain', '--untracked-files=no').out) no('커밋 안 한 것이 있다. 먼저 커밋한다');
  const f = at(TOP, 'fetch', '-q', 'origin');
  if (!f.ok) no(f.out);
  if (at(TOP, 'merge-base', '--is-ancestor', 'origin/wip-mind', 'HEAD').ok) no('벌써 지금 줄기를 받은 가지다', 0);
  at(TOP, 'merge', '--no-commit', '--no-ff', 'origin/wip-mind');
  soothe(TOP);
  const U = rub(TOP);
  if (U.length) no(`손으로 풀 것: ${U.join(' ')}\n고쳐 git add 하고 git commit --no-edit`, 2);
  const k = at(TOP, 'commit', '-q', '--no-edit');
  if (!k.ok) no('커밋이 막힘\n' + k.out, 3);
  console.log(`줄기를 받았다 ${at(TOP, 'log', '--oneline', '-1').out}\n다음: node tools/merge.mjs ready`);
} else if (cmd === 'ready') {
  const base = at(TOP, 'merge-base', 'HEAD', 'origin/wip-mind').out;
  if (at(TOP, 'rev-parse', 'origin/wip-mind').out !== base) console.log('지금 줄기를 안 받은 가지다. 합치면 엔진이 달라져 시험을 다시 돈다. git fetch && git merge origin/wip-mind');
  const door = shut('HEAD', base),
    B = old(base);
  if (door) no(door + '\n올리지 않는다', 1);
  const r = await prove(ROOT, B, fallen(path.join(B, 'docs/fails.json')));
  for (const s of r.bad) console.log(s);
  for (const o of r.back ?? []) console.log(`이제 된다: ${o.test}  node tools/fails.mjs drop "${o.test}"`);
  console.log(r.bad.length ? '올리지 않는다' : r.wait ? '때가 다 됐다. 같은 줄을 한 번 더' : `됐다. 시험 ${r.tests}, 네 땅의 CPU ${JSON.stringify(r.cpu)}`);
  process.exit(r.bad.length ? 1 : r.wait ? 8 : 0);
} else if (cmd === 'here') {
  gate();
  trunk();
  if (at(TOP, 'status', '--porcelain', '--untracked-files=no', '--', 'mage/engine', 'mage/docs/fails.json').out) no('커밋 안 한 엔진이나 장부가 있다');
  const sha = at(TOP, 'rev-parse', 'HEAD').out,
    last = Object.keys(book().green).at(-1),
    B = last ? old(last) : ROOT,
    r = await prove(ROOT, B, last ? fallen(path.join(B, 'docs/fails.json')) : null);
  for (const s of r.bad) console.log(s);
  if (r.bad.length) no('녹색이 아니다', 1);
  if (r.wait) no('때가 다 됐다. 같은 줄을 한 번 더', 8);
  note(sha, { by: '줄기', cpu: r.cpu, tests: r.tests });
  /* 처음 녹색이 된 때부터 긴 시험의 시계가 간다 */ if (!book().long) put(GREEN, { ...book(), long: { t: Date.now(), sha: '아직', merges: 0, bad: [] } });
  console.log(`녹색 ${sha.slice(0, 7)} 시험 ${r.tests}`);
} else if (cmd === 'long') {
  const sha = at(TOP, 'rev-parse', 'HEAD').out,
    b = trunk(),
    R = await all(far(ROOT), { root: ROOT, sec: left(), tell: console.error, each: (r) => console.log(line(r)) }),
    M = match(R.filter((r) => r.end), fallen(path.join(ROOT, 'docs/fails.json')), read(path.join(ROOT, 'docs/issues.json'), [])),
    bad = [...M.odd.map(([k]) => k), ...M.gone.map((o) => o.test)];
  if (R.some((r) => !r.end)) no('때가 다 됐다. 같은 줄을 한 번 더', 8);
  for (const o of M.back) console.log(`이제 된다. 장부에서 지운다: node tools/fails.mjs drop "${o.test}"`);
  put(GREEN, { ...book(), long: { t: Date.now(), sha: sha.slice(0, 7), merges: 0, bad } });
  console.log(bad.length ? `장부에 없이 안 되거나 없어진 시험 ${bad.length}. 이 가운데 하나라도 고치는 합침만 지나간다(${b}):\n  ${bad.join('\n  ')}` : '오래 걸리는 시험에 장부에 없는 떨어짐이 없다');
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
  if (!green('HEAD')) no('막힘: 지금 줄기의 엔진이 녹색이 아니다. 무엇이 떨어뜨렸는지 가릴 수 없다. node tools/merge.mjs here');
  const LOCK = path.join(HOME, 'merging'),
    who = held(LOCK);
  if (who) no(`${who.what} 을(를) 합치는 중이다`);
  process.on('exit', hold(LOCK, { what: cmd }));
  const W = desk(head);
  at(W, 'merge', '--no-ff', '--no-commit', c.out);
  const U = () => rub(W);
  soothe(W, b);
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
    same = tree(sha) === tree(head) && falls(sha) === falls(head),
    was0 = fallen(path.join(ROOT, 'docs/fails.json')),
    door = shut(sha, head),
    r = door ? { bad: [door] } : same ? { bad: [], cpu: green(head).cpu, tests: 0 } : await prove(W + '/mage', old(head), was0);
  if (r.bad.length) {
    console.log(`${cmd} 떨어짐. 줄기는 그대로다. ${cmd} 에게 돌려준다(합쳐 본 것은 ${sha.slice(0, 7)}):`);
    for (const s of r.bad) console.log('  ' + s);
    process.exit(1);
  }
  if (r.wait) no('때가 다 됐다. 같은 줄을 한 번 더', 8);
  /* 긴 시험이 떨어져 있으면 그것을 하나라도 고치는 합침만 지나간다 */ const owe = book().long?.bad ?? [];
  let still = [];
  if (owe.length) {
    const Q = await all([...new Set(owe.map((k) => (k.endsWith(' › 파일이 넘어짐') ? k.split(' › ')[0] : `${k.split(' › ')[0]}#^(아직: )?${quote(k.slice(k.indexOf(' › ') + 3).replace(/^아직: /, ''))}$`)))], { root: W + '/mage', sec: left(), first: true, tell: console.error });
    if (Q.some((q) => !q.end)) no('때가 다 됐다. 같은 줄을 한 번 더', 8);
    const D = Object.assign({}, ...Q.map(down)),
      ran = new Set(Q.flatMap((q) => [...q.pass, ...q.fail, ...q.todo, ...q.skip].map((t) => id(q.name, t.name)))),
      has = new Set(fallen(W + '/mage/docs/fails.json').map((o) => o.test));
    still = owe.filter((k) => D[k] || (has.has(k) && !ran.has(k)));
    if (still.length === owe.length) no(`막힘: 긴 시험이 떨어져 있는데 이 합침은 하나도 안 고친다. 줄기는 그대로다\n  ${owe.join('\n  ')}`);
    console.log(`긴 시험의 떨어짐 ${owe.length} → ${still.length}`);
  }
  /* 되기 시작한 것은 장부에서 지운다. 엔진은 그대로라 시험한 것이 그대로 산다 */ let end = sha;
  if (r.back?.length) {
    const F = W + '/mage/docs/fails.json',
      gone = new Set(r.back.map((o) => o.test));
    fs.writeFileSync(F, pack(fallen(F).filter((o) => !gone.has(o.test))));
    at(W, 'add', 'mage/docs/fails.json');
    const q = at(W, 'commit', '-q', '--amend', '--no-edit');
    if (!q.ok) no(q.out, 3);
    end = at(W, 'rev-parse', 'HEAD').out;
    console.log(`이제 되는 시험을 장부에서 지움: ${[...gone].join(' · ')}`);
  }
  const go = at(TOP, 'merge', '--ff-only', end);
  if (!go.ok) no(`녹색이지만 줄기를 못 옮겼다. 그사이 줄기가 움직였거나 고친 것이 겹친다. 다시 부른다\n${go.out}`);
  note(end, { by: cmd, cpu: r.cpu, tests: r.tests });
  const B = book();
  if (B.long && !same) put(GREEN, { ...B, long: { ...B.long, merges: B.long.merges + 1, bad: still } });
  console.log(`${cmd} 합침 ${end.slice(0, 7)}. 시험 ${r.tests || '같은 엔진'}${r.was ? `, 네 땅의 CPU ${JSON.stringify(r.was)} → ${JSON.stringify(r.cpu)}` : ''}. 올린다: git push origin ${b}`);
} else no('merge.mjs <이름> <커밋> | here | long | sync | ready | doors | why | live | push');
