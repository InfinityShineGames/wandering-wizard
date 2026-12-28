// 만드는 이들이 살아 있나 본다. 누가 있는지는 docs/crew.json(이름 · 맡은 일 · 폴더 · 가지)에 적는다. 새로 띄우거나 내리면 그 줄을 고친다
//   node tools/crew.mjs                 이마다 마지막으로 고친 때 · 커밋 안 된 것 · 줄기보다 뒤진 만큼 · 안 합쳐진 커밋 · 열린 지적
//   node tools/crew.mjs quiet           조용한 이만. 하나라도 있으면 1로 끝난다
//   node tools/crew.mjs wait [초]       새로 올라온 가지 · 나온 검토 글 · 새로 조용해진 이가 생길 때까지 기다린다(안 적으면 540초). 앞에 말한 것은 다시 말하지 않는다
// 조용하다: 30분 넘게 아무 파일도 안 바뀌었거나, 커밋 안 된 것이 60분 묵었다. 12-28 22:35에 작업 프로세스가 다시 켜지며 모두 멈췄는데 한참 뒤에야 알았다
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { late, main } from './pulse.mjs';
const HOME = new URL('../', import.meta.url),
  LIST = new URL('docs/crew.json', HOME),
  SEEN = new URL('run/crew.json', HOME);
export const STILL = 30,
  STALE = 60;
const { GIT_DIR, GIT_WORK_TREE, GIT_PREFIX, GIT_INDEX_FILE, ...env } = process.env;
const git = (dir, ...a) => execFileSync('git', a, { cwd: dir, env, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] }).trimEnd(),
  maybe = (f, no = null) => {
    try {
      return f();
    } catch {
      return no;
    }
  },
  json = (u, no) => (fs.existsSync(u) ? JSON.parse(fs.readFileSync(u, 'utf8')) : no);
/* 그 지적을 맡은 이들. 옛것은 맡은 이가 글 속에만 있다 */ const owners = (o) => o.owner ?? o.how?.match(/맡김: ([A-Z](?: · [A-Z])*)/)?.[1] ?? '';
/* 한 사람의 지금. 못 읽으면 no 에 까닭 */ export const look = (q, trunk, issues = [], now = Date.now()) => {
  const min = (t) => Math.max(0, Math.round((now - t) / 60000)),
    open = issues.filter((o) => o.state === '열림' && owners(o).split(' · ').includes(q.name)),
    base = { ...q, open: open.length, block: open.filter((o) => o.kind === '막는 것').length };
  if (!fs.existsSync(q.dir)) return { ...base, no: '폴더가 없다: ' + q.dir };
  try {
    const top = git(q.dir, 'rev-parse', '--show-toplevel'),
      /* 이름이 바뀐 것은 앞 이름이 뒤따르므로 그것은 건너뛴다 */ L = git(q.dir, 'status', '--porcelain', '-z', '--untracked-files=all').split('\0').filter((s) => /^[ MADRCUT?!]{2} /.test(s)),
      F = L.map((s) => ({ extra: s.startsWith('??'), t: maybe(() => fs.statSync(path.join(top, s.slice(3))).mtimeMs) })),
      /* 이 폴더에서 한 걸음들: 커밋 · 합침 · 받음 */ steps = maybe(() => git(q.dir, 'log', '-g', '-40', '--date=unix', '--format=%gd %gs', 'HEAD'), '').split('\n').map((s) => [+(s.match(/\{(\d+)\}/)?.[1] ?? 0) * 1000, s]),
      /* 만든 뒤에 커밋을 하고도 안 넣은 새 파일은 두고 간 것이다. 잃을 일감으로 치지 않는다 */ put = steps.find(([, s]) => / commit/.test(s))?.[0] ?? 0,
      left = F.filter((f) => f.extra && f.t && f.t < put),
      mine = F.filter((f) => !left.includes(f)),
      when = mine.map((f) => f.t).filter(Boolean),
      on = git(q.dir, 'rev-parse', '--abbrev-ref', 'HEAD'),
      n = (...a) => +(maybe(() => git(q.dir, 'rev-list', '--count', ...a), 0) ?? 0);
    return {
      ...base,
      last: min(Math.max(steps[0]?.[0] ?? 0, ...when)),
      dirty: mine.length,
      left: left.length,
      old: when.length ? min(Math.min(...when)) : 0,
      joining: fs.existsSync(maybe(() => path.resolve(q.dir, git(q.dir, 'rev-parse', '--git-path', 'MERGE_HEAD')), '/없음')),
      behind: n('HEAD..' + trunk),
      ahead: n('--no-merges', trunk + '..HEAD'),
      /* 제 폴더에만 있고 아직 안 올린 것 */ local: maybe(() => git(q.dir, 'rev-parse', '--verify', '-q', 'origin/' + q.branch)) ? n('--no-merges', 'origin/' + q.branch + '..HEAD', '^' + trunk) : n('--no-merges', trunk + '..HEAD'),
      ...(on !== q.branch ? { off: on } : {}),
    };
  } catch (e) {
    return { ...base, no: String(e.stderr || e.message).trim().split('\n')[0] };
  }
};
/* 조용하면 그 까닭 */ export const quiet = (r) =>
  r.no ??
  ([r.last >= STILL ? `${span(r.last)}째 고친 파일이 없다${r.dirty || r.ahead ? '' : '(남은 것 없이 다 합쳐짐. 끝났으면 다음 일을 준다)'}` : '', r.dirty && r.old >= STALE ? `커밋 안 된 것이 ${span(r.old)} 묵었다` : ''].filter(Boolean).join(' · ') || null);
const span = (m) => (m < 100 ? `${m}분` : `${(m / 60).toFixed(1)}시간`);
const line = (r) =>
  `${r.name}  ${r.work}\n   ` +
  (r.no ??
    [
      `고친 지 ${span(r.last)}`,
      r.dirty ? `커밋 안 된 것 ${r.dirty}(묵은 것 ${span(r.old)})${r.joining ? ' 합치는 중' : ''}` : '커밋 안 된 것 없음',
      ...(r.left ? [`두고 간 것 ${r.left}`] : []),
      `줄기보다 ${r.behind} 뒤`,
      `안 합쳐진 커밋 ${r.ahead}${r.local ? `(안 올린 것 ${r.local})` : ''}`,
      `열린 지적 ${r.open}${r.block ? `(막는 것 ${r.block})` : ''}`,
      ...(r.off ? [`딴 가지에 있다: ${r.off}`] : []),
    ].join(' · ')) +
  (quiet(r) ? `\n   조용하다: ${quiet(r)}` : '');
export const all = () => {
  const C = json(LIST, null);
  if (!C) throw new Error('docs/crew.json 이 없다');
  const issues = json(new URL('docs/issues.json', HOME), []);
  return { C, R: C.crew.map((q) => look(q, C.trunk, issues)) };
};
/* 지금 볼 것: 가지마다 줄기에 안 든 머리, 아직 보고 안 한 검토의 글, 조용한 이. 열쇠가 앞에 본 것과 다르면 새것이다 */ const news = ({ C, R }) => {
  const N = {},
    here = path.resolve(HOME.pathname);
  for (const b of git(here, 'for-each-ref', '--format=%(refname:short) %(objectname:short)', 'refs/remotes/origin').split('\n')) {
    const [name, at] = b.split(' '),
      n = name.replace('origin/', '');
    if (!n.startsWith('wip-') || n === C.trunk || C.skip?.includes(n)) continue;
    const more = +git(here, 'rev-list', '--count', '--no-merges', `${C.trunk}..${name}`);
    if (more) N[`가지 ${n} ${at}`] = `올라온 가지 ${n} · 안 합쳐진 커밋 ${more} · ${git(here, 'log', '-1', '--no-merges', '--format=%h %s', name).slice(0, 90)}`;
  }
  const P = json(new URL('run/pulse.json', HOME), null),
    dir = path.dirname(C.reviews),
    /* 도는 검토의 글만. 쓰는 중일 수 있으니 반 분 묵은 것부터 */ on = (P?.reviews ?? []).filter((r) => !r.back && !r.told).map((r) => r.n);
  for (const d of maybe(() => fs.readdirSync(dir), []).filter((x) => new RegExp(`^${path.basename(C.reviews)}\\d+$`).test(x))) {
    const at = path.join(dir, d, 'mage/docs/rounds');
    for (const f of maybe(() => fs.readdirSync(at), [])) {
      const t = on.includes(parseInt(f, 10)) ? fs.statSync(path.join(at, f)).mtimeMs : 0;
      if (t && Date.now() - t > 30000) N[`글 ${path.join(at, f)}`] = `나온 검토 글 ${path.join(at, f)}`;
    }
  }
  for (const r of R) if (quiet(r)) N[`조용 ${r.name}`] = `조용하다 ${r.name}: ${quiet(r)}`;
  return N;
};
if (main(import.meta.url)) {
  const [cmd, sec] = process.argv.slice(2);
  if (!cmd || cmd === 'quiet') {
    const { R } = all(),
      Q = R.filter(quiet);
    for (const r of cmd ? Q : R) console.log(line(r));
    /* 하나둘이 아니라 거의 다 조용하면 저마다의 일이 아니다 */ if (Q.length > R.length / 2) console.log(`${R.length} 가운데 ${Q.length}이 함께 조용하다. 작업 프로세스가 다시 켜졌는지부터 본다`);
    else if (!Q.length) console.log('조용한 이 없음');
    process.exit(cmd && Q.length ? 1 : 0);
  } else if (cmd === 'wait') {
    const end = Date.now() + (+(sec ?? 540) || 540) * 1000,
      here = path.resolve(HOME.pathname);
    for (;;) {
      maybe(() => git(here, 'fetch', '-q', 'origin'));
      const A = all(),
        N = news(A),
        had = json(SEEN, {}),
        fresh = Object.keys(N).filter((k) => !had[k]);
      /* 지나간 것은 잊는다. 다시 조용해지면 다시 말한다 */ fs.mkdirSync(new URL('.', SEEN), { recursive: true });
      fs.writeFileSync(SEEN, JSON.stringify(N, null, 1) + '\n');
      if (fresh.length) {
        for (const k of fresh) console.log(N[k]);
        if (A.R.filter(quiet).length > A.R.length / 2) console.log('거의 다 함께 조용하다. 작업 프로세스가 다시 켜졌는지부터 본다');
        break;
      }
      if (Date.now() + 20000 > end) {
        console.log('달라진 것 없음');
        break;
      }
      await new Promise((go) => setTimeout(go, 20000));
    }
    const why = late();
    if (why) console.log('막힘: ' + why);
  } else {
    console.error('쓰는 법: crew.mjs · crew.mjs quiet · crew.mjs wait [초]');
    process.exit(1);
  }
}
