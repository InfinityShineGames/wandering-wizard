// 줄기가 바뀔 때마다 하루 보기를 새로 굽는다. 한 줄이다: node tools/daypage.mjs
//   지금 받아 둔 엔진으로 사람 하나를 26시간 살리고(끊기면 같은 줄을 다시 부른다. 적어 둔 데서 잇는다), 앞 판과 견준 말을 붙여 굽고, 브라우저로 잰다
//   잘못이 하나라도 있으면 앞 화면을 덮지 않고 1로 끝난다. 엔진이 그대로면 다시 살리지 않고 굽기만 한다
// node tools/daypage.mjs again   엔진이 그대로여도 다시 살린다
// node tools/daypage.mjs list    여태 구운 판
// 나오는 것은 out/index.html 하나다. 자료는 out/자료/<커밋>.json, 판의 장부는 out/자료/판.json 이고 깃에 넣지 않는다. 「고치기 전」은 out/자료/고치기-전.json 이 있으면 맨 뒤에 붙는다
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { bake } from './whypage.mjs';
import { check } from './whycheck.mjs';
import { unsorted } from './facts.mjs';
import { keyOf } from './whyread.mjs';
import { yard } from '../scenes/tmp/kit.mjs';
const HOME = fileURLToPath(new URL('../', import.meta.url)),
  ROOM = path.join(HOME, 'out/자료'),
  BOOK = path.join(ROOM, '판.json'),
  OUT = path.join(HOME, 'out/index.html'),
  BEFORE = path.join(ROOM, '고치기-전.json'),
  YARD = '날마만 있는 마당',
  HOURS = 26,
  git = (...a) => execFileSync('git', a, { cwd: HOME, encoding: 'utf8' }).trim(),
  read = () => (fs.existsSync(BOOK) ? JSON.parse(fs.readFileSync(BOOK, 'utf8')) : []),
  how = process.argv[2];
if (how && !['again', 'list'].includes(how)) throw new Error('node tools/daypage.mjs [again | list]');
const book = read();
if (how === 'list') {
  for (const b of book) console.log(`${b.at} · ${b.commit} · ${b.said?.[0] ?? '첫 판'}`);
  process.exit(0);
}
/* 커밋 안 된 엔진으로 구우면 어느 판인지 모른다 */ const dirty = git('status', '--porcelain', '--', 'engine', 'scenes/tmp/kit.mjs').split('\n').filter((l) => l && !/\.test\.js$|\.md$/.test(l));
if (dirty.length) throw new Error('커밋 안 된 엔진 파일이 있다. 먼저 커밋한다:\n' + dirty.join('\n'));
/* 새로 생긴 읽는 것이 화면에서 빠지지 않게, 살리기 앞에 먼저 본다 */ const left = unsorted(yard({ n: 1, H: 0, h: 6 }));
if (left.length) {
  console.error(`엔진에 새로 생긴 읽는 것이 화면에 없다: ${left.join(' · ')}\ntools/facts.mjs 의 READS 에 어떻게 묻는지, 아니면 왜 물건 하나의 성질이 아닌지를 한 줄씩 적는다`);
  process.exit(1);
}
const commit = git('rev-parse', '--short', 'HEAD'),
  key = keyOf(),
  same = how === 'again' ? null : book.find((b) => b.key === key && fs.existsSync(path.join(ROOM, b.file))),
  file = same?.file ?? `${commit}.json`,
  full = path.join(ROOM, file);
fs.mkdirSync(ROOM, { recursive: true });
if (same) console.log(`엔진이 ${same.commit}과 같다. 살리지 않고 굽기만 한다`);
else {
  /* 다 산 표시. 없으면 새로 살리거나 적어 둔 데서 잇는다 */ const done = full + '.다';
  if (how === 'again') for (const f of [full, full + '.save', done]) fs.rmSync(f, { force: true });
  if (!fs.existsSync(done)) {
    console.log(`${commit}의 엔진으로 ${HOURS}시간을 살린다`);
    const q = spawnSync(process.execPath, [path.join(HOME, 'tools/why.mjs'), String(HOURS), '6', full, YARD], { cwd: HOME, stdio: ['ignore', 'inherit', 'inherit'] });
    if (q.status !== 0) throw new Error(`하루를 다 못 살렸다(${q.signal ?? q.status}). 같은 줄을 다시 부르면 잇는다`);
    fs.writeFileSync(done, '');
    fs.rmSync(full + '.save', { force: true });
  }
}
const prev = book.filter((b) => b.key !== key && fs.existsSync(path.join(ROOM, b.file))).at(-1),
  days = [[full, `고친 뒤(${commit})`], ...(prev ? [[path.join(ROOM, prev.file), `앞 판(${prev.commit})`]] : []), ...(fs.existsSync(BEFORE) ? [[BEFORE, '고치기 전']] : [])],
  { page, said } = bake(days, prev ? 1 : undefined),
  draft = OUT.replace(/\.html$/, '.새것.html');
fs.writeFileSync(draft, page);
const o = await check(draft);
console.log(`${Math.round(page.length / 1024)}KB · 하루 ${days.length}개 · 누른 것 ${o.seen}번 · 성질 ${o.rows}줄 · 여는 데 ${o.ready}ms · 잘못 ${o.bad.length}`);
if (o.bad.length) {
  for (const s of o.bad.slice(0, 30)) console.log('  ' + s);
  console.log(`앞 화면은 그대로 두었다. 새것은 ${draft}`);
  process.exit(1);
}
fs.renameSync(draft, OUT);
const at = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 16).replace('T', ' ');
fs.writeFileSync(BOOK, JSON.stringify([...book.filter((b) => b.key !== key), { at, commit, key, file, said }], null, 1));
console.log(`\n${OUT}\n엔진 ${commit}${prev ? `, 앞 판 ${prev.commit}` : ''}\n${said ? said.join('\n') : '견줄 앞 판이 없다'}`);
