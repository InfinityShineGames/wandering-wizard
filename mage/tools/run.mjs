// 시험을 돌리는 길. 엔진과 시험의 지문이 같으면 앞의 결과를 그대로 주고, 이 기계에서 한꺼번에 도는 것은 코어의 수까지다(사용자 지시 2026-12-28 23:52: 다 같이 같은 시험을 돌려 기계가 막혀 「모름」이 다섯 번 넘게 나왔다)
//   node tools/run.mjs <시험 …>              engine/test 의 이름. 「guard#S7」이면 이름에 S7 이 든 것만. 안 적으면 모두
//     --sec 165   이만큼(초) 안에 스스로 선다(8). 같은 줄을 다시 부르면 남은 시험부터 잇는다
//     --again     앞의 결과가 있어도 다시    --root <폴더의 mage>  그 폴더의 엔진으로
//   node tools/run.mjs -- <명령 …>            시험이 아닌 것(장면, 하루 뽑기)도 같은 줄에 선다
//     바로 띄운 시험과 장면도(node engine/test/x.test.js) 이 기계에서는 스스로 이 줄에 선다(engine/test/line.js)
//   node tools/run.mjs who                    지금 도는 것과 줄 선 것
// PC 에서: git pull 한 뒤 같은 줄을 거듭 부른다. 명령 하나가 179초까지이고, 명령이 끝나면 뒤에 둔 것도 죽는다
//   node tools/run.mjs --sec 165 --carry <시험 …>      8로 끝나면 같은 줄을 한 번 더. 끝난 시험마다 「@@」로 시작하는 짧은 줄이 나온다
//   node tools/run.mjs take '<@@ 줄들>'                그 줄을 이곳에 넣는다. 엔진과 시험의 지문이 이곳과 같을 때만 받는다(--root 도 된다)
// 끝난 값: 0 모두 됨 · 1 떨어진 것이 있다 · 8 때가 다 되어 섬(모름이지 떨어진 것이 아니다)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
export const HOME = process.env.MAGE_RUNS ?? path.join(process.platform === 'linux' && fs.existsSync('/home/claude') ? '/home/claude' : os.homedir(), '.cache', 'mage-runs');
const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url))),
  EVENTS = fileURLToPath(new URL('./events.mjs', import.meta.url)),
  /* 한꺼번에 도는 수 */ LINES = Math.max(2, os.availableParallelism()),
  nap = (ms) => new Promise((go) => setTimeout(go, ms)),
  /* 살아 있나는 그 파일을 얼마 앞에 만졌나로 본다. PC 는 명령마다 프로세스 번호가 따로 매겨져 번호로는 못 가린다 */ BEAT = 3000,
  DEAD = 30000,
  fresh = (f) => Date.now() - (fs.statSync(f, { throwIfNoEntry: false })?.mtimeMs ?? 0) < DEAD,
  read = (f) => {
    try {
      return JSON.parse(fs.readFileSync(f, 'utf8'));
    } catch {
      return null;
    }
  };
/* 쥐고 있는 동안 줄곧 만진다. 돌려주는 것을 부르면 놓는다 */ export const hold = (f, o) => {
  const me = `${process.pid}-${process.hrtime.bigint()}`;
  fs.writeFileSync(f, JSON.stringify({ ...o, me, at: Date.now() }), { flag: 'wx' });
  const t = setInterval(() => {
    try {
      read(f)?.me === me ? fs.utimesSync(f, new Date(), new Date()) : clearInterval(t);
    } catch {}
  }, BEAT);
  t.unref();
  return () => {
    clearInterval(t);
    if (read(f)?.me === me) fs.rmSync(f, { force: true });
  };
};
/* 딴 이가 쥐고 있으면 그것을, 죽은 것이면 치우고 null */ export const held = (f) => {
  if (!fs.existsSync(f)) return null;
  if (fresh(f)) return read(f) ?? { what: '?', at: Date.now() };
  fs.rmSync(f, { force: true });
  return null;
};
/* 쓰다 끊겨도 반만 적힌 것이 남지 않게 한다 */ export const put = (f, o) => {
  const part = `${f}.${process.pid}-${process.hrtime.bigint()}`;
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(part, JSON.stringify(o));
  fs.renameSync(part, f);
};
// ── 줄
const tickets = () => fs.readdirSync(HOME).filter((f) => f.startsWith('wait-') && held(`${HOME}/${f}`)).sort();
/* 시험이 아닌 명령(-- 뒤에 적은 것)은 십 분 넘게도 돈다. 12-29에 그런 것 둘이 자리를 다 차지해 시험 열이 8분을 기다렸다. 자리 하나는 늘 시험에 비워 두고, 줄에서도 십 분 늦게 온 것으로 친다 */ const LATE = 600000,
  slow = (f) => /^wait-\d+-c-/.test(f),
  full = () => Array.from({ length: LINES }, (_, i) => held(`${HOME}/seat-${i}`)).filter((o) => o?.slow).length >= LINES - 1;
/* 자리 하나를 얻는다. 먼저 온 것부터. 돌려주는 것을 부르면 자리를 내놓는다 */ /* behind 를 주면 그 표 바로 뒤에 선다 */ export const seat = async (what, tell = () => {}, first = false, long = /^(하루 |바로 띄움 (?!.*\.test\.))/.test(what), behind = null) => {
  fs.mkdirSync(HOME, { recursive: true });
  /* 합치는 문은 앞에 선다 */ const turn = behind ? String(+behind.match(/^wait-(\d+)/)[1] + 1).padStart(16, '0') : `${first ? 0 : 1}${String(Date.now() + (long ? LATE : 0)).padStart(15, '0')}`,
    mine = `wait-${turn}-${long ? 'c' : 't'}-${process.pid}-${process.hrtime.bigint()}`,
    leave = hold(`${HOME}/${mine}`, { what });
  try {
    for (let n = 0; ; n++) {
      /* 못 앉는 명령은 건너뛰고 맨 앞인가 */ if (tickets().find((f) => !slow(f) || !full()) === mine)
        for (let i = 0; i < LINES; i++) {
          const f = `${HOME}/seat-${i}`;
          if (held(f)) continue;
          try {
            return hold(f, { what, slow: long });
          } catch {}
        }
      if (n === 3) tell(`줄을 선다: ${what} (앞에 ${tickets().indexOf(mine)})`);
      await nap(500);
    }
  } finally {
    leave();
  }
};
/* 십 분 넘게 도는 하나(하루 재기)가 자리를 나눠 쓴다. every 마다 줄에 선 명령 after 개를 먼저 보내고 잇는다. 그동안 그 프로세스는 그 자리에 멈춰 있다. 돌려주는 것을 부르면 자리를 놓는다
   12-29에 하루 재기가 명령의 자리 하나를 10분 넘게 쥐어, 검토하는 이의 짧은 장면 열둘이 그 뒤에 섰다 */ export const share = (pid, what, free, { every = 180000, after = 3, on = () => {} } = {}) => {
  let mine = free,
    done = false;
  const t = setInterval(async () => {
    const L = mine ? tickets().filter(slow) : [];
    if (!L.length || done) return;
    const give = mine;
    mine = null;
    try {
      process.kill(pid, 'SIGSTOP');
    } catch {
      return void (mine = give);
    }
    on(true);
    give();
    const got = await seat(what, () => {}, false, true, L[Math.min(after, L.length) - 1]);
    if (done) return got();
    mine = got;
    on(false);
    try {
      process.kill(pid, 'SIGCONT');
    } catch {}
  }, every);
  return () => {
    done = true;
    clearInterval(t);
    mine?.();
  };
};
// ── 지문
const walk = (d) => (fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(path.join(d, f.name)) : [path.join(d, f.name)])) : []),
  md5 = (L) => L.reduce((h, x) => h.update(x), createHash('md5')).digest('hex').slice(0, 16),
  ENGINES = new Map();
/* 도는 데 드는 것의 지문. 시험과 글은 뺀다 */ export const engine = (root = ROOT) => {
  if (!ENGINES.has(root)) {
    const at = path.join(root, 'engine'),
      F = walk(at).sort(),
      mark = (L) => md5(L.flatMap((f) => [path.relative(at, f), fs.readFileSync(f)]));
    ENGINES.set(root, { engine: mark(F.filter((f) => !/^test\//.test(path.relative(at, f)) && !f.endsWith('.md'))), kit: mark(F.filter((f) => /^test\//.test(path.relative(at, f)) && !f.endsWith('.test.js'))) });
  }
  return ENGINES.get(root);
};
export const names = (root = ROOT) => fs.readdirSync(path.join(root, 'engine/test')).filter((f) => f.endsWith('.test.js')).map((f) => f.slice(0, -8));
/* 시험 하나의 지문: 엔진 · 함께 쓰는 것 · 그 시험. 도구를 부르는 시험은 도구도 */ export const stamp = (name, root = ROOT) => {
  const [f, like = ''] = name.split('#'),
    src = fs.readFileSync(path.join(root, 'engine/test', f + '.test.js'), 'utf8'),
    E = engine(root),
    T = /\/tools\//.test(src) ? walk(path.join(root, 'tools')).sort().map((x) => fs.readFileSync(x)) : [];
  return md5([process.version, E.engine, E.kit, src, like, ...T]);
};
/* 시험의 이름을 이으면 파일 이름이 넘친다(255바이트). 긴 것은 앞만 두고 지문으로 가른다 */ const short = (s) => (Buffer.byteLength(s) > 150 ? [...s].slice(0, 40).join('') + '-' + md5([s]) : s),
  file = (name, root) => `${HOME}/${short(name.replace(/[^\w#가-힣-]/g, '_'))}-${stamp(name, root)}.json`,
  exact = (s) => '/^' + s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&') + '$/';
const sum = (r) => {
  const T = Object.values(r.T);
  return { ...r, ok: r.end && !T.some((t) => !t.ok && !t.todo) && T.length > 0 && !r.crash, fail: T.filter((t) => !t.ok && !t.todo), todo: T.filter((t) => t.todo), skip: T.filter((t) => t.skip), pass: T.filter((t) => t.ok && !t.todo && !t.skip) };
};
/* 앞서 끝까지 돈 결과. 없으면 null */ export const had = (name, root = ROOT) => ((r) => (r?.end ? sum(r) : null))(read(file(name, root)));
/* 합치는 문이 돌리는 것은 붐비는 기계에서도 먼저 끝나게 한다. 못 올리는 기계면 그냥 둔다 */ export const lift = (pid) => {
  try {
    os.setPriority(pid, -12);
  } catch {}
};
/* 시험 하나를 돌린다. { name, end 끝까지 갔나, ok, pass, fail, todo, skip, cpu 초, was 앞의 것인가 } */ export const one = async (name, { root = ROOT, sec = Infinity, again = false, first = false, tell = () => {}, env = {} } = {}) => {
  const born = Date.now(),
    F = file(name, root),
    left = () => sec * 1000 - (Date.now() - born);
  if (!again) {
    const r = had(name, root);
    if (r) return { ...r, was: true };
  }
  const free = await seat(name, tell, first);
  try {
    /* 줄을 선 사이에 딴 이가 돌렸을 수 있다 */ let r = again ? null : read(F);
    if (r?.end) return { ...sum(r), was: true };
    /* 딴 이가 지금 돌리고 있으면 그것을 기다린다 */ while (!again && r?.beat && Date.now() - r.beat < DEAD) {
      if (left() < 0) return sum({ ...r, end: false });
      await nap(1000);
      r = read(F);
      if (r?.end) return { ...sum(r), was: true };
    }
    const [f, like] = name.split('#'),
      R = { name, T: Object.fromEntries(Object.entries(r?.T ?? {}).filter(([, t]) => t.ok)), cpu: r?.cpu ?? 0, from: root, at: Date.now(), beat: Date.now() },
      base = R.cpu,
      skip = Object.values(R.T).filter((t) => t.deep === 0).map((t) => '--test-skip-pattern=' + exact(t.name)),
      { NODE_TEST_CONTEXT, NODE_OPTIONS, ...env0 } = process.env,
      p = spawn(process.execPath, [...skip, ...(like ? ['--test-name-pattern=' + like] : []), '--test-reporter=' + EVENTS, path.join(root, 'engine/test', f + '.test.js')], { cwd: root, /* 자리를 받고 띄운 것이라는 표. 시험이 스스로 줄을 서지 않게 한다(engine/test/line.js) */ env: { ...env0, ...env, MAGE_SEAT: '1' }, stdio: ['ignore', 'pipe', 'pipe'] });
    if (first) lift(p.pid);
    let buf = '',
      err = '',
      cut = false;
    const late = left() < Infinity ? setTimeout(() => ((cut = true), p.kill('SIGKILL')), Math.max(1000, left())) : null,
      beat = setInterval(() => put(F, { ...R, beat: Date.now() }), 8000);
    p.stdout.on('data', (d) => {
      buf += d;
      const L = buf.split('\n');
      buf = L.pop();
      for (const l of L) {
        let e;
        try {
          e = JSON.parse(l);
        } catch {
          continue;
        }
        const { cpu, ...t } = e;
        R.cpu = base + cpu / 1000;
        /* 고른 무늬에 안 맞아 건너뛴 것과 앞서 된 것은 적지 않는다 */ if (t.skip && (R.T[t.name] || (like && !new RegExp(like).test(t.name)))) continue;
        R.T[t.name] = t;
      }
      put(F, { ...R, beat: Date.now() });
    });
    p.stderr.on('data', (d) => (err = (err + d).slice(-4000)));
    const [code, sig] = await new Promise((go) => p.on('close', (...a) => go(a)));
    clearTimeout(late);
    clearInterval(beat);
    delete R.beat;
    /* 신호로 죽은 것은 떨어진 것도 된 것도 아니다. 시험이 하나도 안 나온 채 넘어진 것은 떨어진 것이다 */ R.end = !cut && !sig;
    if (R.end && code !== 0 && !Object.values(R.T).some((t) => !t.ok && !t.todo)) R.crash = err.split('\n').filter((l) => /Error|error/.test(l)).slice(0, 3).join(' ') || `끝난 값 ${code}`;
    R.sec = Math.round((Date.now() - born) / 1000);
    put(F, R);
    return sum(R);
  } finally {
    free();
  }
};
/* 여럿을 줄이 비는 대로 */ export const all = async (L, o = {}) => {
  const born = Date.now(),
    Q = [...L],
    out = [],
    sec = o.sec ?? Infinity;
  await Promise.all(
    Array.from({ length: Math.min(LINES, L.length) }, async () => {
      for (let n; (n = Q.shift()); ) {
        const room = sec - (Date.now() - born) / 1000;
        if (room < 3) {
          out.push({ name: n, end: false, ok: false, pass: [], fail: [], todo: [], skip: [], cpu: 0 });
          continue;
        }
        const r = await one(n, { ...o, sec: room });
        out.push(r);
        o.each?.(r);
      }
    }),
  );
  return out;
};
/* 딴 기계로 옮기는 줄. 됐는지와 떨어진 것의 이름만 */ export const carry = (r, root = ROOT) => '@@' + JSON.stringify({ n: r.name, s: stamp(r.name, root), p: r.pass.length, c: Math.round(r.cpu * 10) / 10, y: r.pass.filter((t) => t.name.startsWith('아직: ')).map((t) => t.name), ...(r.fail.length ? { f: r.fail.map((t) => [t.name, t.why?.slice(0, 160)]) } : {}), ...(r.todo.length ? { t: r.todo.map((t) => [t.name, t.ok ? 1 : 0]) } : {}), ...(r.skip.length ? { k: r.skip.map((t) => t.name) } : {}), ...(r.crash ? { x: r.crash } : {}) });
export const receive = (l, root = ROOT) => {
  const o = JSON.parse(l.slice(2));
  if (stamp(o.n, root) !== o.s) return `${o.n}: 지금 이 엔진의 것이 아니다`;
  if (!o.y && /\byet\(/.test(fs.readFileSync(`${root}/engine/test/${o.n.split('#')[0]}.test.js`, 'utf8'))) return `${o.n}: 「아직」인 시험의 이름이 없는 옛 줄이다`;
  const T = {},
    add = (t) => (T[t.name] = { deep: 0, ok: true, ms: 0, ...t });
  for (let i = 1; i <= o.p - (o.y?.length ?? 0); i++) add({ name: `딴 기계에서 된 것 ${i}` });
  for (const name of o.y ?? []) add({ name });
  for (const [name, why] of o.f ?? []) add({ name, why: why ?? '', ok: false });
  for (const [name, ok] of o.t ?? []) add({ name, todo: 1, ok: !!ok });
  for (const name of o.k ?? []) add({ name, skip: 1 });
  put(file(o.n, root), { name: o.n, T, cpu: o.c, from: '딴 기계', at: Date.now(), end: true, ...(o.x ? { crash: o.x } : {}) });
  return null;
};
export const line = (r) => `${r.ok ? '됨' : !r.end ? '모름(때가 다 됨)' : '떨어짐'} ${r.name} ${r.pass.length}${r.todo.length ? ` · 아직 ${r.todo.length}` : ''}${r.skip.length ? ` · 건너뜀 ${r.skip.length}` : ''}${r.cpu ? ` · CPU ${r.cpu.toFixed(0)}초` : ''}${r.was ? ' (앞서 돌린 것)' : ''}${r.fail.map((t) => `\n  ✖ ${t.name}: ${t.why.split('\n')[0].slice(0, 200)}`).join('')}${r.crash ? `\n  넘어짐: ${r.crash}` : ''}`;
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const A = process.argv.slice(2),
    take = (k) => {
      const i = A.indexOf(k);
      return i < 0 ? undefined : A.splice(i, 2)[1];
    };
  if (A[0] === 'who') {
    fs.mkdirSync(HOME, { recursive: true });
    const say = (o) => `${o.what} (${Math.round((Date.now() - o.at) / 1000)}초)`;
    for (const f of fs.readdirSync(HOME).filter((f) => f.startsWith('seat-'))) {
      const o = held(`${HOME}/${f}`);
      if (o) console.log('돈다  ' + say(o));
    }
    for (const f of tickets()) console.log('줄   ' + say(read(`${HOME}/${f}`) ?? { what: '?', at: Date.now() }));
    process.exit(0);
  }
  if (A[0] === '--') {
    const free = await seat(A.slice(1).join(' ').slice(0, 80), console.error, false, true),
      p = spawn(A[1], A.slice(2), { stdio: 'inherit', env: { ...process.env, MAGE_SEAT: '1' } });
    for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => p.kill(s));
    const code = await new Promise((go) => p.on('close', (c, s) => go(c ?? (s ? 130 : 1))));
    free();
    process.exit(code);
  }
  if (A[0] === 'take') {
    const root = path.resolve(take('--root') ?? ROOT);
    let n = 0;
    for (const l of (A[1] ?? fs.readFileSync(0, 'utf8')).split('\n').map((x) => x.trim()).filter((x) => x.startsWith('@@'))) {
      const bad = receive(l, root);
      bad ? console.error(bad) : n++;
    }
    console.log(`받음 ${n}`);
    process.exit(n ? 0 : 1);
  }
  const ci = A.indexOf('--carry'),
    send = ci >= 0 && !!A.splice(ci, 1),
    i = A.indexOf('--again'),
    again = i >= 0 && !!A.splice(i, 1),
    sec = +(take('--sec') ?? Infinity),
    root = path.resolve(take('--root') ?? ROOT),
    N = names(root),
    odd = A.filter((n) => !N.includes(n.split('#')[0]));
  if (odd.length || Number.isNaN(sec)) {
    console.error('그런 시험이 없다: ' + odd.join(' '));
    process.exit(4);
  }
  const R = await all(A.length ? A : N, { root, sec, again, tell: console.error, each: (r) => (r.end || !send) && console.log(send ? carry(r, root) : line(r)) });
  const rest = R.filter((r) => !r.end).map((r) => r.name);
  if (rest.length) console.log(`아직 ${rest.length}: ${rest.join(' ')}\n같은 줄을 한 번 더 부른다`);
  process.exit(R.some((r) => r.end && !r.ok) ? 1 : R.some((r) => !r.end) ? 8 : 0);
}
