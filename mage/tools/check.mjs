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
// 시험 파일 하나. 신호로 죽은 것도, 시험이 하나도 없는 것도 통과가 아니다. { ok, n, sec, out }
export const prove = (file, ms) =>
  new Promise((done) => {
    const t = Date.now(),
      /* 시험 속에서 불러도 돌게 한다 */ { NODE_TEST_CONTEXT, NODE_OPTIONS, ...env } = process.env,
      p = spawn(process.execPath, ['--test', '--test-reporter=spec', file], { env, stdio: ['ignore', 'pipe', 'pipe'] }),
      late = ms < Infinity ? setTimeout(() => p.kill('SIGKILL'), ms) : null;
    let out = '';
    p.stdout.on('data', (d) => (out += d));
    p.stderr.on('data', (d) => (out += d));
    p.on('close', (code, cut) => {
      clearTimeout(late);
      const n = (k) => +(new RegExp(`ℹ ${k} (\\d+)`).exec(out)?.[1] ?? 0);
      /* 시험이 하나도 없으면 파일 이름이 시험인 척 통과로 나온다 */ const none = out.split('\n').some((l) => l.startsWith('✔') && l.includes(path.basename(file)));
      done({ ok: code === 0 && n('pass') > 0 && !n('fail') && !n('cancelled') && !none, n: n('pass'), skip: n('skipped') + n('todo'), sec: Math.round((Date.now() - t) / 1000), cut: !!cut, out });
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
      const r = await prove(path.join(T, f + '.test.js'), room * 1000);
      if (proofs()[f] !== was[f]) moved = true;
      else if (r.ok) note(f, { is: was[f], sec: r.sec });
      if (r.ok) console.log(`통과 ${f} ${r.n}${r.skip ? ` (미뤄 둔 것 ${r.skip})` : ''} ${r.sec}초`);
      /* 때가 다 되어 끊은 것은 떨어진 것이 아니다. 걸린 때를 적어 다음에 맨 먼저 띄운다 */ else if (r.cut && r.sec >= room - 1) {
        rest.push(f);
        note(f, { sec: r.sec });
        console.log(`끊음 ${f} ${r.sec}초를 넘긴다`);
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
  console.log(L.length ? `아직 지금 엔진(${engine()})으로 통과 안 한 것 ${L.length}: ${L.join(' ')}` : `모두 통과 ${engine()}`);
  process.exit(bad.length ? 1 : rest.length ? 8 : 0);
}
