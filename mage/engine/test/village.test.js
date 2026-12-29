// 마을 돌리는 법(CLAUDE.md 「저장 슬롯으로 돌린다」)을 하나씩 일부러 어겨 본다. 땅은 한 사람이 빵과 물 곁에 사는 작은 것이고, 탈은 가짜(fake.js)가 낸다
import test from 'node:test';
import ok from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { build } from '../3-run/build.js';
import { proofs } from '../../tools/village.mjs';
import { prove } from '../../tools/check.mjs';
import { inner, land, man, tub } from './kit.js';
import { more } from './tools.js';
import { steady } from './skies.js';
const root = fileURLToPath(new URL('../..', import.meta.url)),
  tool = root + 'tools/village.mjs',
  box = fs.mkdtempSync(path.join(os.tmpdir(), 'village-')),
  HOUR = 3600,
  DAY = 24 * HOUR,
  /* 세계가 서는 때 */ START = 36000;
test.after(() => fs.rmSync(box, { recursive: true, force: true }));
// 땅 하나를 파일로. fake 는 fake.js 에 적힌 대로
const lay = (name, fake = {}, p = [0, 0, 0], to = box) => {
  const L = land(
    [
      { kind: '빵', n: 40, at: { p: [-0.4, 0, 0.3] } },
      { kind: '큰 통', at: { p: [0.6, 0, 0.6] } },
      { kind: '물', n: 40, at: { in: 1 } },
      ...(/묶|들/.test(fake.how) ? [{ kind: '띠', at: { p: [0.4, 0, 0.1] } }] : []),
      ...(/묶/.test(fake.how) ? [{ kind: '장대', at: { p: [0, 0, 0.5] } }, { kind: '장대', at: { p: [0, 0.08, 0.5], q: [0, 0.7071, 0, 0.7071] } }] : []),
    ],
    {},
    /* 맨몸으로 한낮 볕에 서면 땀으로 목이 타 하루 종일 물만 마신다. 이 시험은 마을 도구의 것이라 흐리고 따뜻한 데에 둔다 */ { ...more, top: { ...more.top, sky: steady({ cover: 1, wind: 0, air: { day: 26, night: 26 } }) }, kinds: { ...more.kinds, '큰 통': { mat: '나무', holds: 50, opens: 1, parts: tub([0.2, 0.2, 0.2], 0.01) } }, truth: { ...more.truth, 빵: inner(1.2288, 3200, 0.3) } },
  );
  Object.assign(L.known, { fake, faces: [{ name: '가' }] });
  L.truth.people = [man(1, p, { face: 0 })];
  const f = path.join(to, name + '.json');
  fs.writeFileSync(f, JSON.stringify(L));
  return f;
};
const env = (dir) => ({ ...process.env, VILLAGE: path.join(box, dir), NODE_OPTIONS: '--import=' + new URL('./fake.js', import.meta.url) }),
  at =
    (dir) =>
    (...a) => {
      const r = spawnSync(process.execPath, [tool, ...a.map(String)], { env: env(dir), encoding: 'utf8' });
      return { code: r.status, out: r.stdout + r.stderr };
    },
  go = at('run'),
  dirOf = (id, dir = 'run') => path.join(box, dir, id),
  state = (id, dir) => JSON.parse(fs.readFileSync(path.join(dirOf(id, dir), 'state.json'), 'utf8')),
  slots = (id, dir) => fs.readdirSync(dirOf(id, dir)).filter((f) => f.endsWith('.gz')).map((f) => +f.slice(1, -3)),
  world = (id, t, dir) => JSON.stringify(JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(dirOf(id, dir), `t${String(t).padStart(7, '0')}.gz`)))).w),
  // 돌리다가 그 저장이 생기는 대로 갑자기 죽인다
  born = async (id, t, dir) => {
    for (const late = Date.now() + 120000; Date.now() < late && !fs.existsSync(path.join(dirOf(id, dir), `t${String(t).padStart(7, '0')}.gz`)); ) await new Promise((r) => setTimeout(r, 5));
  },
  die = async (id, t, dir, ...a) => {
    const p = spawn(process.execPath, [tool, 'run', ...a.map(String)], { env: env(dir) }),
      end = new Promise((r) => p.on('close', (code, by) => r(by ?? code)));
    await Promise.race([born(id, t, dir), end]);
    p.kill('SIGKILL');
    ok.equal(await end, 'SIGKILL', '죽이기 앞에 끝났다');
  },
  hours = (n) => Array.from({ length: n + 1 }, (_, i) => i * 60),
  stops = (r, code, why) => {
    ok.match(r.out, why);
    ok.equal(r.code, code, r.out);
  };
test('끝까지 안 가 본 마을은 final 이 안 된다. 돌리면 한 시간마다 저장이 남고, 끊어서 돌려도 죽었다 이어도 글자까지 같다', async () => {
  const f = lay('산다');
  stops(go('final', f, 1, 1), 4, /run 이 먼저/);
  stops(go('run', f, 1, 1), 0, /끝까지 무사히/);
  ok.deepEqual(slots('산다-1-1'), hours(24));
  /* 짝: 살다가 갑자기 죽은 것 셋, 때가 다 되어 스스로 선 것 하나 */ for (const h of [1, 7, 15]) await die('산다-1-1', h * 60, 'cut', f, 1, 1);
  stops(at('cut')('run', f, 1, 1, '--sec', 0.2), 8, /저장하고 선다/);
  stops(at('cut')('run', f, 1, 1), 0, /끝까지 무사히/);
  ok.deepEqual(slots('산다-1-1', 'cut'), hours(24));
  for (const t of hours(24)) ok.equal(world('산다-1-1', t, 'cut'), world('산다-1-1', t), t + '분');
});
test('두 창에서 같은 마을을 돌리면 나중에 온 쪽만 남는다', async () => {
  const f = lay('두 창'),
    p = spawn(process.execPath, [tool, 'run', f, '1', '1'], { env: env('run') });
  const out = new Promise((r) => p.on('close', r));
  await Promise.race([born('두 창-1-1', 60, 'run'), out]);
  stops(go('run', f, 1, 1), 0, /끝까지 무사히/);
  ok.equal(await out, 10);
});
test('탈이 나면 선다. 안 가르고, 안 고치고, 처음부터는 다시 못 돌린다. 고치면 이틀 앞에서 이어 그때를 하루 넘겨야 풀린다', () => {
  const f = lay('멈춤', { crash: START + 2.2 * DAY }),
    A = [f, 1, 3],
    id = '멈춤-1-3',
    sort = () => stops(go('kind', ...A, '땅', '이 땅의 자료에 고장이 적혀 있다'), 0, /땅 잘못/);
  stops(go('run', ...A), 3, /2일 4시.* 탈: 엔진이 멈춤: Error: 가짜 고장/);
  ok.equal(slots(id).at(-1), 52 * 60, '선 때의 저장이 남는다');
  stops(go('see', ...A), 0, /3120분, 2일 4시/);
  stops(go('final', ...A), 4, /탈이 났다/);
  stops(go('run', ...A), 4, /먼저 가른다/);
  stops(go('kind', ...A, '몰라', '근거가 있기는 한데 모르겠다'), 4, /엔진 아니면 땅/);
  stops(go('kind', ...A, '땅', '그냥'), 4, /근거를 적는다/);
  stops(go('ok', ...A, '세계에 그것이 없어서 그렇다고 우긴다'), 4, /없어서 그런 것일 수 없다/);
  sort();
  stops(go('run', ...A), 4, /엔진이 그대로/);
  stops(go('run', ...A, '--at', 0), 4, /엔진이 그대로/);
  /* 날수만 바꿔 새로 시작하는 것도 처음부터다 */ stops(go('run', f, 1, 5), 4, /그것을 먼저 푼다/);
  /* 덜 고쳤다: 그때는 넘겼지만 하루를 못 넘겼다 */ lay('멈춤', { crash: START + 2.6 * DAY });
  stops(go('run', ...A), 3, /0일 4시부터/);
  ok.equal(state(id).reached, 4 * 60);
  ok.ok(state(id).trouble && !state(id).trouble.kind);
  sort();
  /* 까닭이 더 앞에 있다: 고치지 않았어도 더 앞에서는 이을 수 있다. 그보다 뒤에서는 안 된다 */ stops(go('run', ...A, '--at', 0.2), 4, /엔진이 그대로/);
  stops(go('run', ...A, '--at', 0.1), 3, /0일 2시부터/);
  sort();
  lay('멈춤');
  /* 이어 도는 길이 끊겨도 마저 간다 */ stops(go('run', ...A, '--sec', 0.3), 8, /0일 14시부터/);
  ok.ok(state(id).trouble, '아직 안 풀렸다');
  /* 끝에 가까이 난 탈도 하루를 넘겨 본다 */ stops(go('run', ...A), 0, /0일 14시.*부터[^]*3일 15시 넘어섰다: 2일 14시[^]*끝까지 무사히/);
  ok.equal(state(id).trouble, null);
});
test('처음부터 끝까지는 끝까지 가 본 마을만, 짧은 시험이 모두 지금 엔진으로 통과한 뒤에 한 번이다', () => {
  const f = lay('마침'),
    A = [f, 1, 1],
    id = '마침-1-1',
    F = proofs(),
    prove = (o) => fs.writeFileSync(path.join(box, 'run', 'tests.json'), JSON.stringify({ files: Object.fromEntries(Object.entries(o).map(([k, is]) => [k, { is }])) })),
    [one, ...rest] = Object.keys(F);
  stops(go('run', ...A), 0, /끝까지 무사히/);
  const past = world(id, 1440);
  stops(go('final', ...A), 4, /짧은 시험이/);
  prove({ ...F, [one]: '옛 지문' });
  stops(go('final', ...A), 4, new RegExp(`1: ${one}`));
  prove(Object.fromEntries(rest.map((k) => [k, F[k]])));
  stops(go('final', ...A), 4, new RegExp(`1: ${one}`));
  prove(F);
  stops(go('final', ...A, '--at', 0.5), 4, /처음부터다/);
  /* 하다가 끊기면 같은 엔진일 때만 거기서 잇는다 */ stops(go('final', ...A, '--sec', 0.3), 8, /final .* 0일 0시부터/);
  ok.ok(!/0일 0시부터/.test(go('final', ...A, '--sec', 0.3).out));
  fs.appendFileSync(f, '\n');
  stops(go('final', ...A), 0, /0일 0시부터[^]*처음부터 끝까지/);
  ok.deepEqual(slots(id), hours(24));
  ok.equal(world(id, 1440), past);
  stops(go('final', ...A), 4, /이미 마쳤다/);
});
test('저장에서 이은 세계가 갈라지면 그날로 선다. 지나갈 수 없다', () => {
  const A = [lay('갈라짐', { leak: 1 }), 1, 1];
  stops(go('run', ...A), 3, /0일 3시 탈: 저장에서 이은 세계가 줄곧 산 세계와 갈라졌다: \.own\.bodies\.0\.g\.sore/);
  stops(go('ok', ...A, '한 칸쯤 다른 것은 괜찮다고 우긴다'), 4, /없어서 그런 것일 수 없다/);
});
test('그 확인을 하다가 끊겼으면 다음에 와서 마저 한다', () => {
  const A = [lay('못 본 갈라짐'), 1, 1],
    id = '못 본 갈라짐-1-1',
    file = (t) => path.join(dirOf(id), `t${String(t).padStart(7, '0')}.gz`);
  stops(go('run', ...A), 0, /끝까지 무사히/);
  /* 한 시의 저장까지만 있고 확인한 적은 없는데, 열두 시의 저장이 틀렸다 */ for (const t of slots(id)) if (t > 180) fs.unlinkSync(file(t));
  const { same, ...S } = state(id),
    o = JSON.parse(zlib.gunzipSync(fs.readFileSync(file(120))));
  ok.equal(same, 180);
  fs.writeFileSync(path.join(dirOf(id), 'state.json'), JSON.stringify(S));
  o.w.own.bodies[0].g.sore++;
  fs.writeFileSync(file(120), zlib.gzipSync(JSON.stringify(o)));
  stops(go('run', ...A), 3, /0일 3시 탈: 저장에서 이은 세계가/);
});
for (const [name, fake, days, why, p] of [
  ['숨짐', {}, 14, /가 숨졌다/, [0, 40, 0]],
  ['굶주림', { how: '굶기' }, 2, /가 굶주린다/],
  ['목마름', { how: '목만' }, 2, /가 목마르다/],
  ['거듭 고름', { how: '헛돎' }, 1, /같은 일을 거듭 고른다/],
  ['거듭 안 됨', { how: '헛손' }, 1, /안 되는 것을 거듭한다: gulp/],
  ['들었다 놓기', { how: '들었다놓기' }, 1, /들었다 놓았다 되풀이: 띠/],
  ['묶었다 풀기', { how: '묶었다풀기' }, 1, /묶었다 풀었다 되풀이/],
])
  test(`탈: ${name}`, () => {
    const A = [lay(name, fake, p), 1, days];
    stops(go('run', ...A), 3, why);
    const { trouble: T } = state(`${name}-1-${days}`);
    if (/굶|목/.test(name)) ok.equal(T.t - T.since, 18 * 60, '열여덟 시간째에 선다');
    if (name !== '숨짐') return;
    /* 까닭을 적으면 지나간다. 숨진 이는 다시 살아나지 않으므로 거듭 세우지 않는다 */ stops(go('ok', ...A, '짧게'), 4, /적는다/);
    ok.equal(go('ok', ...A, '받쳐 줄 것이 세계에 없어서 떨어졌다').code, 0);
    stops(go('run', ...A), 0, /끝까지 무사히/);
    /* 최근 열이틀은 시간마다, 그 앞은 하루에 하나씩 남는다 */ ok.deepEqual(slots('숨짐-1-14'), [0, 1440, ...hours(12 * 24).map((t) => t + 2880)]);
  });
test('열여덟 시간은 끊었다 이어도 이어서 센다', async () => {
  const A = [lay('끊은 굶주림', { how: '굶기' }), 1, 2],
    id = '끊은 굶주림-1-2';
  await die(id, 20 * 60, 'run', ...A);
  stops(go('run', ...A), 3, /가 굶주린다/);
  const T = state(id).trouble;
  ok.ok(T.since < 20 * 60, '장면이 틀렸다: 끊은 때에는 아직 배고프지 않았다');
  ok.equal(T.t - T.since, 18 * 60);
  /* 다른 도구는 그 저장을 열어 거기서부터 본다. 저장이 없는 때는 못 연다 */ const see = (at) => spawnSync(process.execPath, [root + 'tools/loops.mjs', id + '@' + at, '1'], { env: env('run'), encoding: 'utf8' });
  ok.match(see(1200).stdout, /1시간 .* 사람 1/);
  ok.match(see(-1).stderr, /저장이 없다/);
});
test('온 땅을 하루 넘게 저장 없이 살리면 멈춘다. 이름 없는 작은 땅과 저장하는 도구는 아니다', () => {
  /* 사람이 없으면 훨씬 빨리 산다 */ const L = JSON.parse(fs.readFileSync(lay('온 땅'), 'utf8')),
    _ = (L.truth.people = []),
    named = { ...L, known: { ...L.known, name: '온 땅' } },
    w = build(named);
  w.run(13 * HOUR);
  w.run(13 * HOUR);
  ok.throws(() => w.run(60), /village\.mjs/);
  build(L).run(27 * HOUR);
  build(named, { slots: 1 }).run(27 * HOUR);
});
test('하루 넘게 돌리는 길은 tools/village.mjs 하나다', () => {
  const T = fs.readdirSync(root + 'tools').filter((f) => f.endsWith('.mjs')).map((f) => [f, fs.readFileSync(root + 'tools/' + f, 'utf8')]);
  ok.deepEqual(T.filter(([, s]) => /slots: 1/.test(s)).map(([f]) => f), ['village.mjs']);
  /* 온 땅을 살리는 도구는 땅을 village 의 pick 으로만 꺼낸다 */ ok.deepEqual(T.filter(([, s]) => /0-land\/load\.js/.test(s) && /3-run\/build\.js/.test(s)).map(([f]) => f), ['village.mjs']);
});
test('떨어진 시험도, 죽은 시험도, 아무것도 안 잰 파일도 통과로 치지 않는다', async () => {
  const run = async (s) => {
    const f = path.join(box, 'x.test.mjs');
    fs.writeFileSync(f, `import test from 'node:test';\n${s}`);
    return (await prove(f)).ok;
  };
  ok.equal(await run("test('된다', () => {});"), true);
  ok.equal(await run("test('된다', () => {}); test('안 된다', () => { throw new Error('안 됨'); });"), false);
  ok.equal(await run("test('된다', () => {}); test('죽는다', () => process.kill(process.pid, 'SIGKILL'));"), false);
  ok.equal(await run(''), false);
  /* 짝: 까닭을 적고 미뤄 둔 것만 있는 파일은 떨어진 것이 아니다. 몇인지는 따로 센다 */ ok.equal(await run("test('아직', { skip: '서지 않음' }, () => {});"), true);
  /* 오래 걸려 끊긴 파일은 통과한 것까지 적어 두고 나머지만 다시 한다. 떨어진 것은 다시 해도 떨어진다 */ const f = path.join(box, 'long.test.mjs');
  fs.writeFileSync(f, "import test from 'node:test';\ntest('하나 (1.5배) [가/나]', () => {}); test('둘', () => { for (const e = Date.now() + 9000; Date.now() < e; ); }); test('셋', () => { throw new Error('안 됨'); });");
  const cut = await prove(f, 4000);
  ok.deepEqual([cut.ok, cut.cut, cut.done], [false, true, ['하나 (1.5배) [가/나]']]);
  const left = await prove(f, 20000, [...cut.done, '둘']);
  ok.deepEqual([left.ok, left.cut, left.done.length], [false, false, 2]);
  ok.equal((await prove(f, 20000, [...left.done, '셋'])).ok, true);
});
