// 새 엔진의 짧은 시험(engine/test/*.test.js)을 여러 줄로 나눠 돌리고, 통과한 것마다 그때의 지문을 run/tests.json 에 적는다. 모두 지금 엔진으로 통과해야 마을을 처음부터 돌릴 수 있다 (사용자 지시 2026-12-27)
//   node tools/check.mjs [이름 …] [--lines 4] [--sec 165] [--again]
//     이름이 없으면 모두. 이미 지금 엔진으로 통과한 것은 건너뛴다(--again 이면 그것도 다시)
//     --lines 몇 줄로 나눌까(본디 2, 사용자의 PC 는 4)   --sec 이만큼(초) 안에 끝날 것만 띄우고 선다(8). 같은 줄을 다시 부르면 남은 것을 한다
//   끝난 값: 0 시킨 것이 모두 통과 · 1 떨어진 것이 있다 · 5 도는 동안 엔진이나 시험이 바뀌었다 · 8 아직 남았다
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { TESTS, engine, proofs, put, unproved } from './village.mjs';
import { gate, main } from './pulse.mjs';
const T = path.resolve(fileURLToPath(new URL('../engine/test', import.meta.url)));
const exact = (s) => '/^' + s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&') + '$/';
/* 시험 하나가 끝날 때마다 그 이름을 바로 적는다. 보고 글은 파일이 다 끝나야 나올 때가 많아서 끊기면 아무것도 안 남는다 */ const EACH = 'data:text/javascript,' + encodeURIComponent("import { afterEach } from 'node:test'; import fs from 'node:fs'; afterEach((t) => t.passed && fs.writeSync(3, JSON.stringify(t.name) + '\\n'));");
// 시험 파일 하나. 신호로 죽은 것도, 시험이 하나도 없는 것도 통과가 아니다. skip 앞서 통과해서 건너뛸 시험의 이름. { ok, n, sec, cut 끊겼나, done 통과한 이름, out }
export const prove = (file, ms = Infinity, skip = [], tell) =>
  new Promise((done) => {
    const t = Date.now(),
      /* 시험 속에서 불러도 돌게 한다 */ { NODE_TEST_CONTEXT, NODE_OPTIONS, ...env } = process.env,
      p = spawn(process.execPath, [...skip.map((s) => '--test-skip-pattern=' + exact(s)), '--import=' + EACH, '--test-reporter=spec', file], { env, stdio: ['ignore', 'pipe', 'pipe', 'pipe'] }),
      late = ms < Infinity ? setTimeout(() => p.kill('SIGKILL'), ms) : null;
    let out = '',
      each = '';
    const names = () => [...skip, ...each.split('\n').slice(0, -1).map((l) => JSON.parse(l))];
    p.stdio[3].on('data', (d) => ((each += d), tell?.(names())));
    p.stdout.on('data', (d) => (out += d));
    p.stderr.on('data', (d) => (out += d));
    p.on('close', (code, cut) => {
      clearTimeout(late);
      const n = (k) => +(new RegExp(`ℹ ${k} (\\d+)`).exec(out)?.[1] ?? 0);
      done({ ok: code === 0 && n('tests') + skip.length > 0 && !n('fail') && !n('cancelled'), done: names(), n: n('pass'), skip: n('skipped') + n('todo'), sec: Math.round((Date.now() - t) / 1000), cut: !!cut, out });
    });
  });
if (main(import.meta.url)) await go(process.argv.slice(2));
async function go(A) {
  gate();
  const take = (k, no) => {
      const i = A.indexOf(k);
      return i < 0 ? no : +A.splice(i, 2)[1];
    },
    lines = take('--lines', 2),
    sec = take('--sec', Infinity),
    ai = A.indexOf('--again'),
    again = ai >= 0 && A.splice(ai, 1).length,
    born = Date.now(),
    was = proofs(),
    odd = A.filter((f) => !was[f]);
  if (odd.length || !(lines > 0) || !(sec > 0)) {
    console.error('막힘: 그런 시험이 없다 ' + odd.join(' '));
    process.exit(4);
  }
  const had = () => (fs.existsSync(TESTS) ? (JSON.parse(fs.readFileSync(TESTS, 'utf8')).files ?? {}) : {}),
    note = (f, o) => put(TESTS, JSON.stringify({ files: { ...had(), [f]: o } }, null, 1) + '\n'),
    left = new Set(unproved()),
    long = had(),
    /* 오래 걸리던 것부터. 한 번도 안 돌린 것은 얼마나 걸릴지 모르니 맨 앞이다 */ Q = (A.length ? A : Object.keys(was)).filter((f) => again || left.has(f)).sort((a, b) => (long[b]?.sec ?? 1e9) - (long[a]?.sec ?? 1e9)),
    bad = [],
    rest = [];
  let moved = false;
  const line = async () => {
    for (let f; (f = Q.shift()); ) {
      const room = sec - (Date.now() - born) / 1000;
      /* 맨 처음에 띄우는 것은 끊길 만큼 길어도 해 본다. 붐비지 않으면 될 수도 있다 */ if (room < sec - 3 && room < (long[f]?.sec ?? 5) * 1.2) {
        rest.push(f);
        continue;
      }
      const half = !again && long[f]?.part === was[f] ? long[f].done : [],
        /* 이 도구까지 갑자기 죽어도 남게, 시험이 하나 끝날 때마다 적는다 */ r = await prove(path.join(T, f + '.test.js'), room * 1000, half, (done) => note(f, { ...(long[f]?.sec ? { sec: long[f].sec } : {}), part: was[f], done }));
      if (proofs()[f] !== was[f]) moved = true;
      else if (r.ok) note(f, { is: was[f], sec: Math.max(r.sec, long[f]?.part === was[f] ? long[f].sec : 0), ...(r.skip ? { skip: r.skip } : {}) });
      if (r.ok) console.log(`통과 ${f} ${r.n + half.length}${half.length ? `(앞서 ${half.length})` : ''}${r.skip ? ` 미뤄 둔 것 ${r.skip}` : ''} ${r.sec}초`);
      /* 때가 다 되어 끊은 것은 떨어진 것이 아니다. 통과한 시험까지 적어 두고 다음에 나머지를 맨 먼저 한다 */ else if (r.cut && r.sec >= room - 2) {
        rest.push(f);
        if (!moved) note(f, { sec: r.sec, part: was[f], done: r.done });
        console.log(`끊음 ${f} ${r.sec}초. 여기까지 ${r.done.length}개 통과`);
      } else {
        bad.push(f);
        console.log(`✖ ${f} ${r.sec}초\n` + (r.out.split('failing tests:')[1] ?? r.out.slice(-1500)).split('\n').filter((l) => /^✖|Error|^ +at .*engine/.test(l)).slice(0, 14).join('\n'));
      }
    }
  };
  await Promise.all(Array.from({ length: lines }, line));
  if (moved) {
    console.log('도는 동안 엔진이나 시험이 바뀌었다. 다시 돌린다');
    process.exit(5);
  }
  const L = unproved();
  if (bad.length) console.log('안 됨: ' + bad.join(' '));
  /* 「서지 않음」으로 미뤄 둔 것은 떨어진 것이 아니지만 통과한 것도 아니다. 늘 따로 말한다 */ const skip = Object.entries(had()).reduce((n, [f, o]) => n + (o.is === was[f] ? (o.skip ?? 0) : 0), 0);
  if (skip) console.log(`미뤄 둔 시험 ${skip}`);
  console.log(L.length ? `아직 지금 엔진(${engine()})으로 통과 안 한 것 ${L.length}: ${L.join(' ')}` : `모두 통과 ${engine()}`);
  process.exit(bad.length ? 1 : rest.length ? 8 : 0);
}
