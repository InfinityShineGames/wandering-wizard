// 지적 장부. 검토마다 흩어진 지적을 하나로 센다. 장부는 docs/issues.json(지적 하나에 한 줄)
//   node tools/issues.mjs                          몇 개 남았나, 열린 것을 종류마다 한 줄씩
//   node tools/issues.mjs check [번호]             적어 둔 명령을 다시 돌려 본다. 하나에 60초까지. 번호가 없으면 열림과 고침을 차례로
//   node tools/issues.mjs where                    합치며 밀린 줄 번호를 그 줄의 글(at)로 다시 찾아 적는다. 못 찾은 것은 이름을 댄다
//                                                  명령이 부르는 장면은 scenes/<검토 번호>/에 있다. 여기 없는 장면을 적으면 새로 받은 곳에서 안 돈다
//   node tools/issues.mjs set <번호> <상태> "<까닭>"  상태는 열림 · 고침 · 확인됨(다시 돌려 안 나는 것을 봄) · 버림
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const F = new URL('../docs/issues.json', import.meta.url),
  L = JSON.parse(fs.readFileSync(F, 'utf8')),
  STATES = ['열림', '고침', '확인됨', '버림'],
  /* 셋째까지는 검토의 갈래. 넷째는 사용자의 말(12-28 「이럴수도 있지. 물론 아닌데?」)에서: 사람이 잘못 알거나 고쳐 알 길을 막는 데 */ KINDS = ['막는 것', '고칠 것', '대원칙', '바르게만 배우도록 막는 것'],
  [cmd, id, state, ...why] = process.argv.slice(2),
  /* 앞 검토의 번호로 불러도 묶인 그 지적을 찾는다 */ find = (n) => L.find((o) => o.id === n) ?? L.find((o) => o.same?.includes(n)),
  stop = (s) => (console.error(s), process.exit(1)),
  save = () => fs.writeFileSync(F, '[\n' + L.map((o) => JSON.stringify(o)).join(',\n') + '\n]\n'),
  line = (o) => `  ${o.id}  ${o.what}${o.same ? ` [거듭 ${o.same.length + 1}번]` : ''}${o.how ? ` (${o.how})` : ''}`;
if (!cmd) {
  const n = (s) => L.filter((o) => o.state === s).length,
    /* 문서의 글만 고치고 코드에는 아직 없는 것 */ paper = L.filter((o) => o.state === '고침' && o.how?.startsWith('글에만')).length;
  console.log(`모두 ${L.length} · ` + STATES.map((s) => `${s} ${n(s)}${s === '고침' && paper ? `(글에만 ${paper})` : ''}`).join(' · '));
  for (const k of KINDS) {
    const A = L.filter((o) => o.state === '열림' && o.kind === k);
    console.log(`\n열린 ${k} ${A.length}`);
    for (const o of A) console.log(line(o));
  }
} else if (cmd === 'check') {
  const A = id ? [find(id) ?? stop('그런 지적이 없다: ' + id)] : L.filter((o) => o.state === '열림' || o.state === '고침'),
    /* 한 장면이 여러 지적을 함께 보이면 한 번만 돌린다 */ by = new Map();
  for (const o of A) if (o.check) (by.get(o.check) ?? by.set(o.check, []).get(o.check)).push(o);
  if (!by.size) stop('다시 돌려 볼 명령이 적혀 있지 않다');
  for (const [c, O] of by) {
    for (const o of O) console.log(`${o.id} [${o.state}] ${o.what}`);
    const t = Date.now(),
      r = spawnSync(c, { shell: true, cwd: fileURLToPath(new URL('..', import.meta.url)), encoding: 'utf8', timeout: 60000, killSignal: 'SIGKILL', maxBuffer: 1 << 28 });
    console.log((r.stdout + r.stderr).split('\n').filter(Boolean).slice(0, 40).map((s) => '    ' + s.slice(0, 260)).join('\n'));
    console.log(`  → ${r.error ? '60초 안에 안 끝남' : '끝 값 ' + r.status} · ${Math.round((Date.now() - t) / 1000)}초 · ${c}\n`);
  }
} else if (cmd === 'set') {
  const o = find(id) ?? stop('그런 지적이 없다: ' + id);
  if (!STATES.includes(state)) stop('상태는 ' + STATES.join(' · '));
  if (!why.length) stop('까닭을 적는다');
  Object.assign(o, { state, how: why.join(' ') });
  save();
  console.log(line(o), '→', state);
} else if (cmd === 'where') {
  let moved = 0;
  for (const o of L.filter((x) => x.at)) {
    const [f, n] = o.where.split(/:(?=\d+$)/),
      at = new URL('../' + f, import.meta.url),
      T = fs.existsSync(at) ? fs.readFileSync(at, 'utf8').split('\n') : [],
      /* 같은 글이 여럿이면 앞의 자리에 가까운 것 */ hit = T.map((l, i) => (l.includes(o.at) ? i + 1 : 0)).filter(Boolean).sort((a, b) => Math.abs(a - n) - Math.abs(b - n))[0];
    if (!hit) o.state !== '확인됨' && o.state !== '버림' && console.log(`  ${o.id} [${o.state}] ${T.length ? '그 글이 없다' : '파일이 없다'}: ${f} · ${o.at}`);
    else if (hit !== +n) (o.where = `${f}:${hit}`), moved++;
  }
  save();
  console.log(`줄 번호를 고친 것 ${moved}`);
} else stop('쓰는 법: issues.mjs · issues.mjs check [번호] · issues.mjs set <번호> <상태> "<까닭>" · issues.mjs where');
