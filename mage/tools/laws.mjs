// 법칙 카드. 「빠져 있던 법칙」을 넣을 때마다 한 장을 쓰고, 합치기 앞에 처음 보는 감사가 판정한다(사용자 지시 2026-12-28 15:41: 그 법칙이 일반론적인 것인지, 정답을 박거나 행동을 이끄는 것인지)
// 판정하는 법은 docs/LAWS.md, 카드는 docs/laws.json, 감사의 글은 docs/laws/<번호>.md
//   node tools/laws.mjs                                   남은 것
//   node tools/laws.mjs add 세계|몸|마음 "<법칙 한 문장>" "<파일:이름, …>" "<고치려던 장면>"   카드를 쓴다
//   node tools/laws.mjs none "<까닭>"                      법칙이 달라지지 않는 고침(빠르기 · 정리 · 멈춤). 이것도 감사가 골라 본다
//   node tools/laws.mjs again <번호> 버팀|맞춤|조각 "<까닭>"  감사의 감사. 일반이라던 것을 딴 에이전트가 다시 깬다
//   node tools/laws.mjs card <번호>                        감사에게 줄 카드. 고치려던 장면은 가린다
//   node tools/laws.mjs blind <폴더의 mage> <번호,번호 …>   감사가 일할 폴더에 이 도구와 LAWS.md 와 장면을 지운 카드를 놓는다
//   node tools/laws.mjs take <폴더의 mage>                그 폴더의 판정과 글을 가져온다
//   node tools/laws.mjs rule <번호> 일반|맞춤|조각 "<까닭>"   판정. docs/laws/<번호>.md 가 있어야 받는다
//   node tools/laws.mjs undo <번호> "<어떻게>"              맞춤을 되돌렸거나 조각을 묶었다
//   node tools/laws.mjs check                              main 에 엔진을 바꾸는 커밋을 하려 할 때. 카드가 없거나 판정이 안 끝났으면 1로 끝난다
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const F = new URL('../docs/laws.json', import.meta.url),
  L = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, 'utf8')) : [],
  KINDS = ['세계', '몸', '마음'],
  RULES = ['일반', '맞춤', '조각'],
  [cmd, ...A] = process.argv.slice(2),
  stop = (s) => (console.error(s), process.exit(1)),
  keep = () => fs.writeFileSync(F, '[\n' + L.map((o) => JSON.stringify(o)).join(',\n') + '\n]\n'),
  git = (...a) => execFileSync('git', a, { cwd: new URL('..', F), encoding: 'utf8' }).trim(),
  now = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(5, 16).replace('T', ' '),
  find = (n) => L.find((o) => o.id === +n) ?? stop('그런 카드가 없다: ' + n),
  /* 아직 합치면 안 되는 것 */ open = () => L.filter((o) => (!o.none && !o.rule) || (o.rule === '일반' && !o.again) || ((o.rule === '맞춤' || o.rule === '조각') && !o.undo)),
  next = () => Math.max(0, ...L.map((o) => o.id)) + 1;
if (!cmd) {
  const n = (f) => L.filter(f).length;
  console.log(`모두 ${L.length} · 일반 ${n((o) => o.rule === '일반')} · 맞춤 ${n((o) => o.rule === '맞춤')} · 조각 ${n((o) => o.rule === '조각')} · 판정 앞 ${n((o) => !o.none && !o.rule)} · 법칙 없는 고침 ${n((o) => o.none)}`);
  for (const o of open()) console.log(`  ${o.id}  [${o.rule ?? '판정 앞'}] ${o.law}${o.why2 ?? o.why ? ' — ' + (o.why2 ?? o.why) : ''}`);
} else if (cmd === 'add') {
  const [kind, law, where, scene] = A;
  if (!KINDS.includes(kind) || !law || !where || !scene) stop('add 세계|몸|마음 "<법칙>" "<파일:이름>" "<고치려던 장면>"');
  L.push({ id: next(), kind, law, where: where.split(/,\s*/), scene, at: now() });
  keep();
  console.log(L.at(-1).id);
} else if (cmd === 'none') {
  if (!(A[0]?.length > 5)) stop('무엇을 왜 고쳤는지 적는다');
  L.push({ id: next(), none: 1, law: A[0], at: now() });
  keep();
} else if (cmd === 'card') {
  const { scene, why, ...o } = find(A[0]);
  console.log(JSON.stringify(o, null, 1));
} else if (cmd === 'blind') {
  const [dir, ids] = A,
    W = ids.split(',').map((n) => (({ scene, why, rule, ruled, undo, again, why2, twice, first, ...o }) => o)(find(n)));
  fs.mkdirSync(dir + '/docs/laws', { recursive: true });
  for (const f of ['tools/laws.mjs', 'docs/LAWS.md', 'docs/PRINCIPLE.md']) fs.copyFileSync(new URL('../' + f, import.meta.url), dir + '/' + f);
  fs.writeFileSync(dir + '/docs/laws.json', '[\n' + W.map((o) => JSON.stringify(o)).join(',\n') + '\n]\n');
} else if (cmd === 'take') {
  const D = JSON.parse(fs.readFileSync(A[0] + '/docs/laws.json', 'utf8'));
  for (const q of D) {
    if (!q.rule) continue;
    let o = L.find((x) => x.id === q.id && x.law === q.law);
    /* 전수 조사에서 감사가 새로 쓴 카드 */ if (!o) L.push((o = { ...q, id: next() }));
    const from = `${A[0]}/docs/laws/${q.id}.md`;
    if (fs.existsSync(from)) fs.copyFileSync(from, new URL(`../docs/laws/${o.id}.md`, import.meta.url));
    const two = `${A[0]}/docs/laws/${q.id}-둘째.md`;
    if (fs.existsSync(two)) fs.copyFileSync(two, new URL(`../docs/laws/${o.id}-둘째.md`, import.meta.url));
    Object.assign(o, { rule: q.rule, why: q.why, ruled: q.ruled, ...(q.again ? { again: q.again, why2: q.why2, twice: q.twice, ...(q.first ? { first: q.first } : {}) } : {}) });
    console.log(o.id, o.rule, o.law);
  }
  keep();
} else if (cmd === 'rule') {
  const o = find(A[0]),
    f = new URL(`../docs/laws/${o.id}.md`, import.meta.url);
  if (!RULES.includes(A[1]) || !A[2]) stop('rule <번호> 일반|맞춤|조각 "<까닭>"');
  if (!(fs.existsSync(f) && fs.statSync(f).size > 300)) stop(`docs/laws/${o.id}.md 에 감사의 글(먼저 적은 짐작과 돌린 결과)을 남긴다`);
  Object.assign(o, { rule: A[1], why: A[2], ruled: now() });
  delete o.undo;
  keep();
} else if (cmd === 'again') {
  // 감사의 감사: 「일반」이라던 것을 딴 에이전트가 다시 깬다. 버티면 확정, 뚫리면 판정을 바꾼다
  const o = find(A[0]),
    f = new URL(`../docs/laws/${o.id}-둘째.md`, import.meta.url);
  if (o.rule !== '일반') stop('일반이라고 판정된 것만 다시 본다');
  if (!['버팀', '맞춤', '조각'].includes(A[1]) || !A[2]) stop('again <번호> 버팀|맞춤|조각 "<까닭>"');
  if (!(fs.existsSync(f) && fs.statSync(f).size > 200)) stop(`docs/laws/${o.id}-둘째.md 에 바꿔 본 낱말과 돌린 결과를 남긴다`);
  Object.assign(o, { again: A[1], ...(A[1] === '버팀' ? {} : { rule: A[1], first: '일반' }), why2: A[2], twice: now() });
  keep();
} else if (cmd === 'undo') {
  const o = find(A[0]);
  if (!A[1]) stop('어떻게 했는지 적는다');
  o.undo = A[1];
  keep();
} else if (cmd === 'check') {
  const D = git('diff', '--cached', '--name-only').split('\n'),
    law = D.filter((f) => /^mage\/engine\/(0-kernel|1-world|2-law|2-mind)\/.*\.js$/.test(f));
  if (!law.length) process.exit(0);
  /* 일하는 가지: 합침이 아니면 카드나 none 이 같은 커밋에 있어야 한다. 판정은 30분 검토가 받는다 */ if (git('rev-parse', '--abbrev-ref', 'HEAD') !== 'main') {
    if (!fs.existsSync(git('rev-parse', '--path-format=absolute', '--git-path', 'MERGE_HEAD')) && !D.includes('mage/docs/laws.json')) stop(`막힘: 엔진을 바꾸는데 법칙 카드가 없다(${law.slice(0, 3).join(', ')} …). tools/laws.mjs add 나 none 으로 적고 docs/laws.json 을 함께 넣는다`);
    process.exit(0);
  }
  if (!D.includes('mage/docs/laws.json')) stop(`막힘: 엔진을 바꾸는데 법칙 카드가 없다(${law.slice(0, 3).join(', ')} …). tools/laws.mjs add 나 none 으로 적는다`);
  const O = open();
  if (O.length) stop('막힘: 판정이 안 끝났거나 되돌리지 않은 법칙이 있다\n' + O.map((o) => `  ${o.id}  [${o.rule ?? '판정 앞'}] ${o.law}`).join('\n'));
} else stop('모르는 말: ' + cmd);
