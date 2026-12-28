// 떨어지는 시험의 장부. 지금 떨어지거나 미뤄 둔 시험은 모두 docs/fails.json 에 이름 · 언제부터 · 맡은 이 · 지적 번호가 있어야 한다(사용자 지시 2026-12-28 23:52)
// again · talk · life 몇이 며칠째 떨어지는데 저마다 「제 탓 아님」이라 적고 지나갔다. 여기 없는 것이 떨어지면 합치는 문(merge.mjs)이 막는다. 되기 시작하면 합칠 때 그 줄이 지워진다
//   node tools/fails.mjs                                       남은 것. 맡은 이마다
//   node tools/fails.mjs add "<파일 › 시험의 이름>" <맡은 이> <지적 번호>   앞 줄기에서도 떨어지던 것만 문이 받아 준다. 새로 떨어뜨린 것은 적어도 막힌다
//   node tools/fails.mjs drop "<파일 › 시험의 이름>"              이제 되는 것
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const F = new URL('../docs/fails.json', import.meta.url);
export const pack = (L) => '[\n' + L.map((o) => JSON.stringify(o)).join(',\n') + '\n]\n';
export const book = (f = F) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : []);
export const id = (file, name) => `${file.split('#')[0]} › ${name}`;
/* 시험 하나를 돌린 결과(run.mjs)에서 아직 안 되는 것. { 이름: 떨어짐 · 미룸 · 아직 } */ export const down = (r) => {
  const O = {};
  for (const t of r.fail) O[id(r.name, t.name)] = '떨어짐';
  for (const t of r.todo) O[id(r.name, t.name)] = '미룸';
  for (const t of r.skip) O[id(r.name, t.name)] = '미룸';
  for (const t of r.pass) if (t.name.startsWith('아직: ')) O[id(r.name, t.name)] = '아직';
  if (r.crash) O[id(r.name, '파일이 넘어짐')] = '떨어짐';
  return O;
};
/* 끝까지 돈 결과들을 장부와 맞춘다. { odd 장부에 없는데 안 되는 것 [이름, 어떻게], back 이제 되는 줄, gone 그 시험이 없어진 줄, bare 맡은 이나 번호가 빈 줄 } */ export const match = (R, L, issues) => {
  const D = Object.assign({}, ...R.map(down)),
    ran = new Set(R.filter((r) => !r.name.includes('#')).map((r) => r.name)),
    seen = new Set(R.flatMap((r) => [...r.pass, ...r.fail, ...r.todo, ...r.skip].map((t) => id(r.name, t.name)))),
    /* 딴 기계에서 받은 결과에는 된 것의 이름이 없다 */ far = new Set(R.filter((r) => r.from === '딴 기계').map((r) => r.name)),
    has = new Set(L.map((o) => o.test)),
    mine = L.filter((o) => ran.has(o.test.split(' › ')[0]) && !D[o.test]);
  return {
    odd: Object.entries(D).filter(([k]) => !has.has(k)),
    back: mine.filter((o) => seen.has(o.test) || far.has(o.test.split(' › ')[0])),
    gone: mine.filter((o) => !seen.has(o.test) && !far.has(o.test.split(' › ')[0])),
    bare: L.filter((o) => !o.who || !o.since || !o.issue || (issues && !issues.some((x) => x.id === o.issue || x.same?.includes(o.issue)))),
  };
};
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const [cmd, test, who, issue] = process.argv.slice(2),
    L = book(),
    no = (s) => (console.error(s), process.exit(1)),
    save = (L) => fs.writeFileSync(F, pack(L));
  if (!cmd) {
    const W = [...new Set(L.map((o) => o.who))].sort();
    console.log(`안 되는 시험 ${L.length}`);
    for (const w of W) console.log(`${w}\n${L.filter((o) => o.who === w).map((o) => `  ${o.test}  (${o.how ?? '떨어짐'}, ${o.since}부터, ${o.issue})`).join('\n')}`);
  } else if (cmd === 'add') {
    const I = JSON.parse(fs.readFileSync(new URL('../docs/issues.json', import.meta.url), 'utf8'));
    if (!test?.includes(' › ') || !who || !issue) no('add "<파일 › 시험의 이름>" <맡은 이> <지적 번호>');
    if (!I.some((x) => x.id === issue || x.same?.includes(issue))) no(`장부(docs/issues.json)에 ${issue} 가 없다. 지적부터 적는다`);
    if (L.some((o) => o.test === test)) no('벌써 있다');
    save([...L, { test, how: test.includes(' › 아직: ') ? '아직' : '떨어짐', since: new Date(Date.now() + 9 * 3600000).toISOString().slice(5, 16).replace('T', ' '), who, issue }]);
  } else if (cmd === 'drop') {
    if (!L.some((o) => o.test === test)) no('그런 줄이 없다');
    save(L.filter((o) => o.test !== test));
  } else no('fails.mjs | add | drop');
}
