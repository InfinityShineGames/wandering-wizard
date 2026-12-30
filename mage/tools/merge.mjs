// 합치는 문. 줄기(wip-mind)에 드는 것은 모두 여기를 지난다(사용자 지시 2026-12-28 23:52. 저장해 이으면 달라지는 고장이 22:36에 합쳐졌는데 한 시간 뒤에 우연히 나왔다)
//   node tools/merge.mjs <이름> <커밋|가지>    줄기 폴더에서. 딴 폴더에서 합쳐 시험하고, 녹색일 때만 줄기를 빨리 감는다. 떨어지면 줄기는 그대로다
//     --sec 165   이만큼(초) 안에 스스로 선다(8). 같은 줄을 다시 부르면 남은 시험부터 잇는다
//   node tools/merge.mjs many <이름[:커밋] …>  여럿을 한꺼번에. 이름만 대면 올라온 가지의 끝. 부딪힌 것은 물리고, 모아서 한 번 시험하고, 떨어진 것은 어느 가지에서 왔는지 가려 그 가지만 빼고 다시 한다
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
// 있던 시험의 단언을 바꾸거나 지웠으면 커밋이나 카드에 「기준: <파일> › <시험> <앞> → <뒤>, <까닭>」이 있어야 한다(tools/bars.mjs). 까닭이 있으면 지나가고 그 목록을 찍는다
// 새 시험이나 바뀐 시험은 고치기 앞의 엔진에서 떨어져야 한다. 하나도 안 떨어지면 막힌다. 본디 되던 것을 지키려는 것이면 그 시험에 「지키는 시험: <까닭>」이라고 적는다
// 장부의 떨어지는 줄은 늘 수 없다. 새로 미룬 시험(yet · skip)은 앞 줄기에 없던 이름일 때만 더할 수 있고 그 수를 말한다
// 긴 시험(long)에서 장부에 없는 것이 떨어지면, 그 가운데 하나라도 고치는 합침만 지나간다. 긴 시험이 장부와 한 번 다 맞기 앞에만 장부에 적어도 된다
// 끝난 값: 0 합침 · 1 떨어짐 · 2 부딪힘 · 3 커밋이 막힘 · 4 막힘 · 8 때가 다 됨 · 9 검토가 밀림
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { gate, seen } from './pulse.mjs';
import { less, began, engine as moved, FROM } from './less.mjs';
import { gate as aged } from './issues.mjs';
import { mend } from './mend.mjs';
import { cardless } from './big.mjs';
import { lands } from './village.mjs';
import { cases, judged, say as bar } from './bars.mjs';
import { book as fallen, match, down, pack, id } from './fails.mjs';
import { HOME, put, hold, held, all, had, seat, lift, names, engine, line } from './run.mjs';
const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url))),
  TOP = path.dirname(ROOT),
  GREEN = path.join(ROOT, 'run/green.json'),
  /* 줄기 폴더마다 하나 */ WORK = path.join(HOME, '../mage-merge-' + path.basename(TOP)),
  /* CPU 20초 안팎을 넘는 시험(2026-12-29 PC에서 잼). 합칠 때마다 돌리지 않고 줄기에서 묶어 돌린다 */ LONG = ['again', 'fuzz', 'life', 'village', 'twin', 'guard', 'turn', 'grow', 'break', 'cold', 'spoil', 'scenes4', 'nature', 'flip', 'value', 'marks'],
  /* 긴 파일 가운데 합칠 때마다 꼭 볼 것(「파일#이름의 무늬」) */ ALWAYS = ['guard#^S7'],
  HOURS = 2,
  MERGES = 10,
  SLOW = 1.5;
/* 문마다 그것을 일부러 어겨 보는 시험과, 그 시험이 보는 도구들 */ const DOORS = {
  'merge.test.mjs': ['merge.mjs', 'run.mjs', 'fails.mjs', 'mend.mjs', 'events.mjs', 'bars.mjs', 'merge.test.mjs', 'hooks/'],
  'less.test.mjs': ['less.mjs', 'less.test.mjs', 'merge.mjs', 'pulse.mjs', 'issues.mjs', 'count.mjs', 'hooks/'],
  'reach.test.mjs': ['reach.mjs', 'reach.test.mjs', 'count.mjs'],
  'gate.mjs': ['laws.mjs', 'big.mjs', 'count.mjs', 'gate.mjs'],
  'watch.test.mjs': ['pulse.mjs', 'issues.mjs', 'asks.mjs', 'life.mjs', 'shown.mjs', 'crew.mjs', 'revive.mjs', 'long.mjs', 'longs.mjs', 'watch.test.mjs'],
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
    const L = at(TOP, 'ls-tree', '-r', '--full-tree', c, '--', 'mage/tools/', 'tools/hooks/').out.split('\n').map((l) => l.split(/[ \t]+/).slice(2));
    return Object.fromEntries(Object.entries(DOORS).map(([d, F]) => [d, createHash('md5').update(L.filter(([, f]) => F.some((x) => f?.startsWith(x === 'hooks/' ? 'tools/hooks/' : 'mage/tools/' + x))).join('\n')).digest('hex').slice(0, 12)]));
  },
  tried = (d, s) => path.join(HOME, `door-${d}-${s}.json`),
  /* from 뒤로 고쳤는데 아직 안 어겨 본 문 */ shut = (c, from) => {
    const A = doors(from),
      B = doors(c),
      O = Object.keys(B).filter((d) => B[d] !== A[d] && !fs.existsSync(tried(d, B[d])));
    return O.length ? `문을 고쳤는데 하나씩 어겨 본 적이 없다(${O.map((d) => `${d} ${B[d]}`).join(' · ')}). 고친 폴더에서 node tools/merge.mjs doors` : null;
  };
/* 긴 시험이 한 번도 장부와 다 맞은 적이 없나. 그때까지는 안 되던 것을 장부에 적어 풀 수 있다 */ const young = () => !book().long?.clean;
const must = (root) => [...names(root).filter((n) => !LONG.includes(n)), ...ALWAYS],
  far = (root) => LONG.filter((n) => names(root).includes(n));
/* 네 땅을 세우고 15분 사는 CPU(초). 같은 엔진은 한 번만 재고 가장 작았던 값을 둔다. again 이면 새로 재어 이번 값을 돌려준다 */ const cost = async (root, again) => {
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
    if (!O.bad) put(F, Object.fromEntries(Object.entries(O).map(([k, v]) => [k, Math.min(v, was?.[k] ?? v)])));
    return O;
  } finally {
    free();
  }
};
// ── 새 시험
const quote = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
/* 자리를 안 쓰고 폴더째 잇는다(파일은 하나, 이름만 둘). 링크로 이으면 그 안의 ../ 가 딴 데를 가리킨다 */ const link = (from, to) => execFileSync('cp', ['-al', from, to]);
/* 앞 엔진에 새 시험을 얹은 폴더 */ const mixed = (root, base) => {
  const d = path.join(HOME, `base-${engine(base).engine}-${engine(root).kit}-${process.pid}`, 'mage');
  fs.rmSync(d, { recursive: true, force: true });
  fs.mkdirSync(d, { recursive: true });
  for (const f of ['engine', 'tools']) fs.cpSync(path.join(base, f), path.join(d, f), { recursive: true });
  /* 새 시험이 부르는 엔진 밖의 것 */ for (const f of ['sky', 'scenes']) if (fs.existsSync(path.join(root, f))) link(path.join(root, f), path.join(d, f));
  fs.rmSync(d + '/engine/test', { recursive: true, force: true });
  fs.cpSync(root + '/engine/test', d + '/engine/test', { recursive: true });
  return d;
};
/* told 는 기준이 바뀐 까닭이 적힌 시험들. 그 까닭은 검토가 본다 */ const newer = async (root, base, told) => {
  const src = (r, f) => (fs.existsSync(`${r}/engine/test/${f}.test.js`) ? fs.readFileSync(`${r}/engine/test/${f}.test.js`, 'utf8') : ''),
    C = names(root).flatMap((f) => {
      const A = cases(src(base, f));
      return [...cases(src(root, f))].filter(([n, c]) => A.get(n)?.text.trim() !== c.text.trim()).map(([n, c]) => ({ f, n, ...c, keeps: /지키는 시험: *\S.{4,}/.test(c.text) || told.has(`${f} › ${n}`) }));
    });
  if (!C.length) return { bad: [], C };
  const d = mixed(root, base);
  process.on('exit', () => fs.rmSync(path.dirname(d), { recursive: true, force: true }));
  const R = await all([...new Set(C.map((c) => c.f))].map((f) => `${f}#^(아직: )?(${C.filter((c) => c.f === f).map((c) => c.like).join('|')})$`), { root: d, sec: left(), first: cmd !== 'ready', tell: console.error });
  if (R.some((r) => !r.end)) return { bad: [], C, wait: true };
  const D = Object.assign({}, ...R.map(down)),
    lost = R.filter((r) => r.crash).map((r) => r.name.split('#')[0]),
    fell = Object.keys(D).length,
    free = C.filter((c) => !c.keeps);
  if (lost.length) console.log(`  앞 엔진에 없는 것을 불러 새 시험을 못 재는 파일: ${lost.join(' ')}`);
  return { D, C, bad: fell || !free.length ? [] : [`빈 시험: 새로 넣거나 바꾼 시험이 고치기 앞의 엔진에서도 모두 된다. 무엇을 잡는 시험인지 다시 본다. 되던 것을 지키려는 것이면 그 시험에 「지키는 시험: <까닭>」이라 적는다\n${free.slice(0, 6).map((c) => `      ${c.f} › ${c.n}`).join('\n')}`] };
};
/* 엔진 하나와 그 장부들. 커밋이면 꺼내 둔 폴더, 아니면 지금 이 폴더 */ const show = (c, f) => ((r) => (r.status === 0 ? JSON.parse(r.stdout) : []))(spawnSync('git', ['show', `${c}:mage/docs/${f}`], { cwd: TOP, encoding: 'utf8', maxBuffer: 1 << 28, env: clean })),
  side = (c) => (c ? { sha: c, root: old(c), falls: show(c, 'fails.json'), issues: show(c, 'issues.json') } : { sha: 'HEAD', root: ROOT, falls: fallen(path.join(ROOT, 'docs/fails.json')), issues: read(path.join(ROOT, 'docs/issues.json'), []) });
const slower = (was, now) => Object.keys(now).filter((k) => typeof now[k] === 'number' && was[k] && now[k] > was[k] * SLOW && now[k] - was[k] > 1);
/* 네 땅의 CPU. 붐비는 기계에서는 같은 엔진도 두 배까지 흔들린다. 넘으면 둘을 같은 때에 번갈아 두 번씩 새로 재어 작은 쪽끼리 비교한다 */ const pace = async (a, b) => {
  let was = await cost(a),
    now = await cost(b);
  if (!was || !now) return { wait: true };
  if (!now.bad && !was.bad && slower(was, now).length) {
    const L = [];
    for (const d of [a, b, a, b]) L.push(await cost(d, true));
    if (L.some((o) => !o)) return { wait: true };
    const least = (x, y) => Object.fromEntries(Object.keys(x).map((k) => [k, Math.min(x[k], y[k])]));
    (was = least(L[0], L[2])), (now = least(L[1], L[3]));
  }
  return { was, now, bad: now.bad ? [{ land: '*', say: `네 땅이 서지 못한다: ${now.bad}` }] : was.bad ? [] : slower(was, now).map((k) => ({ land: k, say: `느려짐: ${k} 15분에 CPU ${was[k]}초 → ${now[k]}초` })) };
};
/* 85번 검토를 지나는 묶음부터 대원칙은 줄어야 들어간다. 엔진이 그대로인 것은 수만 줄이는 것과 느는 것만 막는다 */ const lean = (was, now, n = 0) => {
  const last = read(path.join(ROOT, 'run/pulse.json'), { reviews: [] }).reviews.at(-1)?.n ?? 0;
  if (Math.max(n, last) < FROM && !began(was)) return;
  const R = less(was, now, { only: !moved(was, now) });
  if (R.why.length) no('막힘: 대원칙은 줄어야 들어간다. 줄기는 그대로다\n' + R.why.map((s) => '  ' + s).join('\n'));
  const G = aged(show(now, 'issues.json'), read(path.join(ROOT, 'run/pulse.json'), {}).old);
  if (G.why.length) no('막힘: 지적 장부가 늙었다. 줄기는 그대로다\n' + G.why.map((s) => '  ' + s).join('\n'));
};
const fell = (L) => L.filter((o) => (o.how ?? (o.test.includes(' › 아직: ') ? '아직' : '떨어짐')) === '떨어짐').length,
  alone = (k) => (k.endsWith(' › 파일이 넘어짐') ? k.split(' › ')[0] : `${k.split(' › ')[0]}#^(아직: )?${quote(k.slice(k.indexOf(' › ') + 3).replace(/^아직: /, ''))}$`);
/* now 의 엔진을 앞 줄기 was 의 엔진과 비교해 잰다. steps 는 그 사이의 걸음 [누구, 앞, 뒤]. { bad [{ say, who?, test?, land? }], wait 때가 다 됨, cpu, back 이제 되는 줄 } */ const prove = async (now, was, steps) => {
  const R = await all(must(now.root), { root: now.root, sec: left(), first: cmd !== 'ready', tell: console.error, each: (r) => (!r.was || !r.ok) && console.log('  ' + line(r).replace(/\n/g, '\n  ')) }),
    M = match(R.filter((r) => r.end), now.falls, now.issues),
    bad = [...M.odd.map(([k, how]) => ({ test: k, say: `${how}: ${k}  장부(docs/fails.json)에 없다` })), ...M.gone.map((o) => ({ test: o.test, say: `안 되던 시험이 없어졌다: ${o.test}  이름을 바꿨으면 장부도 고친다` }))];
  let wait = R.some((r) => !r.end),
    fresh = 0;
  const loose = [];
  for (const [who, a, b] of steps) {
    const tell = (say) => bad.push({ who, say }),
      same = (o) => a?.falls.some((q) => JSON.stringify(q) === JSON.stringify(o)),
      door = a && shut(b.sha, a.sha);
    if (door) tell(door);
    for (const o of match([], b.falls, b.issues).bare) if (!same(o)) tell(`장부의 줄에 맡은 이 · 언제부터 · 있는 지적 번호가 다 있어야 한다: ${o.test}`);
    if (!a) continue;
    /* 커밋의 문을 비켜 온 것. 뒤에 쓴 카드가 그 커밋을 짚으면 된다 */ const bare = cardless(a.sha, b.sha).filter((h) => !JSON.stringify(show(b.sha, 'laws.json')).includes(h));
    if (bare.length) tell(`카드도 none 도 없이 엔진을 바꾼 커밋: ${bare.join(' ')}. 카드나 laws.mjs none 에 그 번호를 적어 까닭을 남긴다`);
    const told = new Set();
    /* 있던 시험의 단언을 바꾸거나 지웠으면 까닭이 있어야 한다 */ for (const x of judged(a.sha, b.sha)) {
      if (x.why) loose.push({ who, why: x.why, say: bar(x) }), told.add(`${x.f} › ${x.n}`);
      else tell(`있던 시험의 기준이 바뀌었는데 까닭이 없다: ${bar(x)}\n      커밋 메시지에 적는다(이미 커밋했으면 git commit --allow-empty): 기준: ${x.f} › ${x.n.slice(0, 20)} <앞> → <뒤>, <까닭>`);
    }
    const N = await newer(b.root, a.root, told);
    fresh += N.C.length;
    if (N.wait) wait = true;
    for (const say of N.bad) tell(say);
    /* 장부의 줄은 앞 줄기에서도 안 되던 것만 새로 적을 수 있다. 되던 것을 떨어뜨리고 적어 두면 막는다 */ const had0 = new Set(a.falls.map((o) => o.test)),
      /* 긴 시험을 처음 끝까지 돌려 보고서야 안 줄. 늘어난 것으로 치지 않는다. 한 번 되던 긴 시험이 떨어지기 시작한 것은 적어서 넘길 수 없다 */ late = [];
    for (const o of b.falls.filter((o) => !had0.has(o.test))) {
      const f = o.test.split(' › ')[0],
        A = had(f, was.root);
      if (LONG.includes(f) && young() && (!A || down(A)[o.test])) {
        late.push(o);
        continue;
      }
      if (N.D?.[o.test]) continue;
      tell(`앞 줄기에서는 되던 것을 장부에 적었다: ${o.test}  고친다${LONG.includes(f) ? '(긴 시험이 떨어지기 시작했으면 적어서 넘기지 않는다)' : ''}`);
    }
    if (fell(b.falls) - fell(late) > fell(a.falls)) tell(`장부의 떨어지는 시험이 ${fell(a.falls)} → ${fell(b.falls) - fell(late)}로 늘었다. 늘릴 수 없다. 고친다`);
    if (late.length) console.log(`  ${who}: 처음 돌려 본 긴 시험에서 안 되던 것 ${late.length}을 장부에 적음`);
    if (b.falls.length > a.falls.length) console.log(`  ${who}: 장부가 ${a.falls.length} → ${b.falls.length}. 새로 미룬 시험의 수를 보고에 적는다`);
  }
  if (wait || left() < 5) return { bad, wait: true };
  const P = await pace(was.root, now.root);
  if (P.wait) return { bad, wait: true };
  return { bad: [...bad, ...P.bad], cpu: P.now, was: P.was, back: M.back, fresh, loose, tests: R.reduce((n, r) => n + r.pass.length, 0) };
};
/* 여럿을 모아 떨어진 것이 어느 걸음에서 왔나. 반씩 갈라 찾는다 */ const blame = async (b, was, steps) => {
  if (steps.length === 1) return steps[0][0];
  const hit = async (s) => {
    if (b.land) return (await pace(was.root, s.root)).bad?.some((x) => x.land === b.land || x.land === '*');
    const [r] = await all([alone(b.test)], { root: s.root, sec: left(), first: true, tell: console.error });
    if (!r.end) no('때가 다 됐다. 같은 줄을 한 번 더', 8);
    const seen = [...r.pass, ...r.fail, ...r.todo, ...r.skip].some((t) => id(r.name, t.name) === b.test),
      noted = s.falls.some((o) => o.test === b.test);
    return down(r)[b.test] ? !noted : noted && !seen;
  };
  let lo = 0,
    hi = steps.length - 1;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    (await hit(steps[m][2])) ? (hi = m) : (lo = m + 1);
  }
  return steps[lo][0];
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
/* 저절로 풀 수 있는 부딪힘을 푼다: 카드와 지적은 제 도구의 join, 땅의 자료와 딴 장부는 이름으로 맞춰(mend.mjs). 카드와 지적은 깃이 말없이 합쳐도 번호가 겹칠 수 있어 늘 맞춘다 */ const soothe = (W, to) => {
  const call = (...a) => spawnSync(process.execPath, a, { cwd: W + '/mage', encoding: 'utf8', env: { ...clean, ...(to ? { MERGE_TO: to } : {}) } }),
    U = new Set(rub(W));
  if (!at(W, 'rev-parse', '-q', '--verify', 'MERGE_HEAD').ok) return;
  const j = call('tools/laws.mjs', 'join');
  if (j.status === 0) at(W, 'add', '--', 'mage/docs/laws.json');
  else console.log('카드를 못 합쳤다: ' + j.stderr.slice(0, 300));
  const moved = j.stdout.split('\n').filter((l) => /^카드 \d+ → /.test(l));
  if (moved.length) console.log('  ' + moved.join('\n  '));
  for (const f of U)
    if (/^mage\/(engine\/0-land|docs)\/.*\.json$/.test(f) && !/\/(laws|issues|asks|life)\.json$/.test(f)) {
      const S = [1, 2, 3].map((n) => ((r) => (r.status === 0 ? r.stdout : null))(spawnSync('git', ['show', `:${n}:${f}`], { cwd: W, encoding: 'utf8', maxBuffer: 1 << 28, env: clean }))),
        o = S[1] !== null && S[2] !== null ? mend(...S) : null;
      if (o === null) continue;
      fs.writeFileSync(path.join(W, f), o);
      at(W, 'add', '--', f);
      console.log(`  저절로 풂: ${f}`);
    }
  const i = call('tools/issues.mjs', 'join');
  if (i.status !== 0) return void console.log('지적을 못 합쳤다: ' + i.stderr.slice(0, 300));
  /* 번호가 겹쳐 가지의 지적을 옮겼으면 가지가 장부에 적은 번호도 따라간다 */ const F = W + '/mage/docs/fails.json',
    ours = new Set(show(at(W, 'rev-parse', to ? 'HEAD' : 'MERGE_HEAD').out, 'fails.json').map((o) => o.test)),
    away = new Map([...i.stdout.matchAll(/^docs\/issues\.json: .*가지의 (\S+) 를 (\S+) 로 옮김$/gm)].map((m) => [m[1], m[2]]));
  if (away.size && !rub(W).includes('mage/docs/fails.json')) {
    fs.writeFileSync(F, pack(fallen(F).map((o) => (!ours.has(o.test) && away.has(o.issue) ? { ...o, issue: away.get(o.issue) } : o))));
    at(W, 'add', '--', 'mage/docs/fails.json');
  }
};
/* 그 커밋의 mage 를 꺼내 둔 폴더. 시험이 엔진 밖의 것(옛 땅 자료 sky, 장면 scenes)도 부르므로 글과 보고만 뺀다. 24MB 짜리 sky 는 한 번만 꺼내 두고 이어 쓴다 */ const old = (sha) => {
  const id = (f) => at(TOP, 'rev-parse', sha + ':' + f).out,
    d = path.join(HOME, `base-${tree(sha).slice(0, 12)}-${createHash('md5').update(['mage/tools', 'mage/scenes', 'mage/sky'].map(id).join()).digest('hex').slice(0, 8)}`),
    m = d + '/mage',
    sky = path.join(HOME, 'base-sky-' + id('mage/sky').slice(0, 12));
  const pull = (to, L) => {
    const part = `${to}.${process.pid}`;
    fs.rmSync(part, { recursive: true, force: true });
    fs.mkdirSync(part, { recursive: true });
    execFileSync('sh', ['-c', 'c=$1; d=$2; shift 2; git archive "$c" "$@" | tar -x -C "$d"', 'sh', sha, part, ...L], { cwd: TOP, env: clean });
    return part;
  };
  if (!fs.existsSync(sky)) fs.renameSync(pull(sky, ['mage/sky']), sky);
  if (!fs.existsSync(d)) {
    const part = pull(d, at(TOP, 'ls-tree', '--name-only', '-z', sha, 'mage/').out.split('\0').filter((f) => f && !/^mage\/(sky|docs|reports|audit|tests)$/.test(f)));
    link(sky + '/mage/sky', part + '/mage/sky');
    fs.renameSync(part, d);
  }
  fs.utimesSync(sky, new Date(), new Date());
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
      /* 도구를 안 거치고 줄기에 온 것도 여기서 다시 잰다. 원격에 없던 이름이면 줄기와 비교한다 */ const last = !zero(its) && at(TOP, 'cat-file', '-e', its).ok ? its : at(TOP, 'rev-parse', '-q', '--verify', 'refs/remotes/origin/wip-mind').out;
      if (last) lean(last, mine);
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
  /* 깃을 기다리는 때가 거의 다라 심을 안 쓴다(십 분에 1분). 줄을 안 선다 */ for (const d of todo) {
    const code = await new Promise((done) => spawn(process.execPath, [...(d.endsWith('.test.mjs') ? ['--test', '--test-reporter=dot'] : []), 'tools/' + d], { cwd: ROOT, stdio: 'inherit', env: { ...clean, MAGE_SEAT: '1' } }).on('close', done));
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
    B = side(base),
    N = side(null);
  if (door) no(door + '\n올리지 않는다', 1);
  const r = await prove(N, B, [[at(TOP, 'branch', '--show-current').out, B, N]]);
  for (const b of r.bad) console.log(b.say);
  for (const o of r.back ?? []) console.log(`이제 된다: ${o.test}  node tools/fails.mjs drop "${o.test}"`);
  console.log(r.bad.length ? '올리지 않는다' : r.wait ? '때가 다 됐다. 같은 줄을 한 번 더' : `됐다. 시험 ${r.tests}, 네 땅의 CPU ${JSON.stringify(r.cpu)}`);
  process.exit(r.bad.length ? 1 : r.wait ? 8 : 0);
} else if (cmd === 'here') {
  gate();
  trunk();
  if (at(TOP, 'status', '--porcelain', '--untracked-files=no', '--', 'mage/engine', 'mage/docs/fails.json').out) no('커밋 안 한 엔진이나 장부가 있다');
  const sha = at(TOP, 'rev-parse', 'HEAD').out,
    last = Object.keys(book().green).at(-1),
    N = side(sha),
    B = last ? side(last) : null;
  if (last) lean(last, sha);
  const r = await prove(N, B ?? N, [['줄기', B, N]]);
  for (const b of r.bad) console.log(b.say);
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
  put(GREEN, { ...book(), long: { t: Date.now(), sha: sha.slice(0, 7), merges: 0, bad, clean: bad.length ? book().long?.clean : sha.slice(0, 7) } });
  console.log(bad.length ? `장부에 없이 안 되거나 없어진 시험 ${bad.length}. 이 가운데 하나라도 고치는 합침만 지나간다(${b}).${young() ? ' 아직 장부와 다 맞은 적이 없어, 맡은 이와 지적 번호를 달아 장부에 적는 합침도 된다.' : ''}\n \n  ${bad.join('\n  ')}` : '오래 걸리는 시험에 장부에 없는 떨어짐이 없다');
  process.exit(bad.length ? 1 : 0);
} else if (cmd && what) {
  gate();
  const b = trunk(),
    head = at(TOP, 'rev-parse', 'HEAD').out,
    many = cmd === 'many',
    out = [];
  if (many) at(TOP, 'fetch', '-q', 'origin');
  /* 이름만 대면 올라온 그 가지의 끝 */ let list = (many ? A.slice(1) : [`${cmd}:${what}`]).map((x) => {
    const [n, c = `origin/wip-${n}`] = x.split(':'),
      r = at(TOP, 'rev-parse', '--short', c + '^{commit}');
    if (!r.ok) no('그런 커밋이 없다: ' + c);
    return { n, c: r.out };
  });
  for (const o of list) if (at(TOP, 'merge-base', '--is-ancestor', o.c, 'HEAD').ok) (o.in = true), console.log(`${o.n} ${o.c} 는 벌써 줄기에 있다`);
  list = list.filter((o) => !o.in);
  if (!list.length) process.exit(0);
  /* 묶음마다 검토 한 번(사용자 지시 2026-12-29 13:20) */ const raw = list.filter((o) => seen(o.c) === null);
  if (raw.length) no(`막힘: 검토하고 보고한 엔진이 아니다: ${raw.map((o) => `${o.n} ${o.c}`).join(' · ')}. node tools/pulse.mjs start <번호> <커밋> 으로 검토를 띄운다`);
  const S = stuck();
  if (S.length) no('막힘:\n' + S.map((s) => '  ' + s).join('\n'));
  if (!green('HEAD')) no('막힘: 지금 줄기의 엔진이 녹색이 아니다. 무엇이 떨어뜨렸는지 가릴 수 없다. node tools/merge.mjs here');
  const LOCK = path.join(HOME, 'merging'),
    who = held(LOCK);
  if (who) no(`${who.what} 을(를) 합치는 중이다`);
  process.on('exit', hold(LOCK, { what: list.map((o) => o.n).join(' ') }));
  const back = (o, say, code) => {
    out.push({ ...o, code });
    console.log(`${o.n} ${say}`);
  };
  /* 차례로 합친다. 부딪히거나 커밋이 막힌 것은 물리고 다음으로 간다. 돌려주는 것은 든 것과 그때마다의 커밋 */ const gather = (L) => {
    const W = desk(head),
      K = [];
    for (const o of L) {
      if (at(W, 'merge-base', '--is-ancestor', o.c, 'HEAD').ok) {
        console.log(`${o.n} ${o.c} 는 앞의 것에 벌써 들어 있다`);
        continue;
      }
      const m = at(W, 'merge-base', 'HEAD', o.c).out;
      at(W, 'merge', '--no-ff', '--no-commit', o.c);
      soothe(W, b);
      const U = rub(W);
      if (U.length) {
        back(o, `부딪힘. ${K.length ? '먼저 든 ' + K.map((k) => k.n).join(' ') + ' 와(과) 부딪혔을 수도 있다. ' : ''}줄기는 그대로다. ${o.n} 에게 돌려준다: git fetch && git merge origin/${b}\n${U.map((f) => `  ${f}  줄기에서 고친 것: ${at(W, 'log', '--no-merges', '--format=%h %s', `${m}..HEAD`, '--', f).out.split('\n').slice(0, 3).join(' | ') || '?'}`).join('\n')}`, 2);
        at(W, 'merge', '--abort');
        continue;
      }
      const k = at(W, 'commit', '-qm', `wip-${o.n}(${o.c})를 합침`);
      if (!k.ok) {
        back(o, `커밋이 막힘. 줄기는 그대로다\n${k.out}`, 3);
        desk(K.at(-1)?.sha ?? head);
        continue;
      }
      K.push({ ...o, sha: at(W, 'rev-parse', 'HEAD').out });
    }
    return K;
  };
  let K = gather(list),
    r = null;
  /* 오래 걸리는 시험 앞에 먼저 본다. 물린 것이 있으면 끝에서 다시 본다 */ if (K.length) lean(head, K.at(-1).sha);
  const was = side(head);
  for (;;) {
    if (!K.length) {
      console.log('합친 것이 없다. 줄기는 그대로다');
      process.exit(many ? 1 : out[0].code);
    }
    if (many) console.log(`모음: ${K.map((k) => k.n).join(' ')}`);
    const end = K.at(-1).sha,
      same = tree(end) === tree(head) && falls(end) === falls(head),
      /* 엔진도 장부도 그대로면 돌릴 것이 없다. 문을 고쳤나만 본다 */ steps = K.map((k, i) => [k.n, i ? side(K[i - 1].sha) : was, side(k.sha)]);
    r = same ? { bad: steps.flatMap(([who, a, z]) => ((say) => (say ? [{ who, say }] : []))(shut(z.sha, a.sha))), cpu: green(head).cpu, tests: 0 } : await prove(side(end), was, steps);
    if (!r.bad.length) {
      if (r.wait) no('때가 다 됐다. 같은 줄을 한 번 더', 8);
      break;
    }
    if (r.wait && many) no('때가 다 됐다. 같은 줄을 한 번 더', 8);
    const fault = new Map(),
      /* 오래 걸리는 것은 맨 뒤에. 딴 것으로 벌써 가려졌으면 다음 바퀴에 다시 본다 */ Q = r.bad.sort((x, y) => (x.test?.startsWith('guard') || x.land ? 1 : 0) - (y.test?.startsWith('guard') || y.land ? 1 : 0));
    for (const x of Q) {
      if (!x.who && fault.size && (x.land || x.test.startsWith('guard'))) continue;
      const n = x.who ?? (await blame(x, was, steps));
      fault.set(n, [...(fault.get(n) ?? []), x.say]);
    }
    for (const [n, L] of fault) back(K.find((k) => k.n === n), `떨어짐. 줄기는 그대로다. ${n} 에게 돌려준다(합쳐 본 것은 ${K.find((k) => k.n === n).sha.slice(0, 7)}):\n  ${L.join('\n  ')}`, 1);
    K = gather(K.filter((k) => !fault.has(k.n)));
  }
  const W = WORK,
    sha = K.at(-1).sha;
  /* 긴 시험이 떨어져 있으면 그것을 하나라도 고치는 합침만 지나간다 */ const owe = book().long?.bad ?? [];
  let still = [];
  if (owe.length) {
    const Q = await all([...new Set(owe.map(alone))], { root: W + '/mage', sec: left(), first: true, tell: console.error });
    if (Q.some((q) => !q.end)) no('때가 다 됐다. 같은 줄을 한 번 더', 8);
    const D = Object.assign({}, ...Q.map(down)),
      ran = new Set(Q.flatMap((q) => [...q.pass, ...q.fail, ...q.todo, ...q.skip].map((t) => id(q.name, t.name)))),
      has = new Set(fallen(W + '/mage/docs/fails.json').map((o) => o.test));
    /* 처음 돌려 본 때의 것은 맡은 이와 지적 번호를 달아 장부에 적으면 된다 */ still = owe.filter((k) => (D[k] && !(young() && has.has(k))) || (has.has(k) && !ran.has(k)));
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
  lean(head, end);
  const go = at(TOP, 'merge', '--ff-only', end);
  if (!go.ok) no(`녹색이지만 줄기를 못 옮겼다. 그사이 줄기가 움직였거나 고친 것이 겹친다. 다시 부른다\n${go.out}`);
  const n = K.filter((k, i) => tree(k.sha) !== tree(i ? K[i - 1].sha : head)).length,
    B = book(),
    names = K.map((k) => k.n).join(' ');
  note(end, { by: names, cpu: r.cpu, tests: r.tests, ...(r.loose?.length ? { bars: r.loose } : {}) });
  if (B.long && n) put(GREEN, { ...book(), long: { ...B.long, merges: B.long.merges + n, bad: still, ...(owe.length && !still.length ? { clean: end.slice(0, 7) } : {}) } });
  console.log(`${names} 합침 ${end.slice(0, 7)}. 시험 ${r.tests || '같은 엔진'}${r.was ? `, 네 땅의 CPU ${JSON.stringify(r.was)} → ${JSON.stringify(r.cpu)}` : ''}. 올린다: git push origin ${b}`);
  if (r.loose?.length) console.log(`기준이 바뀐 시험 ${r.loose.length}. 검토하는 이에게 넘긴다(다음 검토의 센 수에도 든다):\n${r.loose.map((x) => `  ${x.who} 「${x.why}」\n    ${x.say}`).join('\n')}`);
  if (out.length) console.log(`물린 것: ${out.map((o) => `${o.n}(${{ 1: '떨어짐', 2: '부딪힘', 3: '커밋이 막힘' }[o.code]})`).join(' · ')}. 까닭은 위에 있다`);
  process.exit(out.length ? 1 : 0);
} else no('merge.mjs <이름> <커밋> | many <이름[:커밋] …> | here | long | sync | ready | doors | why | live | push');
