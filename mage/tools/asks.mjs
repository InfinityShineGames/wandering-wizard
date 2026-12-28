// 애매해서 사용자에게 물을 것. 장부는 docs/asks.json. 보고마다 열린 것을 모두 보인다(사용자 지시 2026-12-28 19:47 「감사 돌리고도 애매한거 있음 목록화해서 보고마다 나한테 물어봐. 제안 던질게 나도」)
//   node tools/asks.mjs                                         열린 것
//   node tools/asks.mjs add "<무엇을>" "<장면과 값>" "<내 생각>" "<어디서 나왔나>"
//   node tools/asks.mjs fable <번호> "<Fable의 답>" "<그래서 어떻게>"   사용자에게 묻기 앞에 Fable과 논의해 끝낸 것(사용자 지시 12-28 21:13). 사용자의 말이 아니다
//   node tools/asks.mjs user <번호>                               논의하고도 남아 사용자에게 물을 것
//   node tools/asks.mjs answer <번호> "<사용자의 말 그대로>" "<그래서 어떻게>"
import fs from 'node:fs';
const F = new URL('../docs/asks.json', import.meta.url),
  L = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, 'utf8')) : [],
  [cmd, ...A] = process.argv.slice(2),
  stop = (s) => (console.error(s), process.exit(1)),
  save = () => fs.writeFileSync(F, '[\n' + L.map((o) => JSON.stringify(o)).join(',\n') + '\n]\n'),
  now = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(5, 16).replace('T', ' ');
if (!cmd) {
  const O = L.filter((o) => !o.said && !o.fable),
    n = (f) => L.filter(f).length;
  console.log(`사용자에게 물을 것 ${O.filter((o) => o.ask).length} · 먼저 Fable과 논의할 것 ${O.filter((o) => !o.ask).length} · 사용자가 답한 것 ${n((o) => o.said)} · 논의로 끝낸 것 ${n((o) => o.fable && !o.said)}`);
  for (const o of O.sort((a, b) => (b.ask ?? 0) - (a.ask ?? 0))) console.log(`${o.id}. [${o.ask ? '사용자' : 'Fable'}] ${o.what}\n   장면: ${o.scene}\n   내 생각: ${o.mine}\n   (${o.from})`);
} else if (cmd === 'add') {
  if (A.length < 4 || A.some((x) => x.length < 3)) stop('add "<무엇을>" "<장면과 값>" "<내 생각>" "<어디서 나왔나>"');
  L.push({ id: Math.max(0, ...L.map((o) => o.id)) + 1, what: A[0], scene: A[1], mine: A[2], from: A[3], at: now() });
  save();
  console.log(L.at(-1).id);
} else if (cmd === 'fable' || cmd === 'user') {
  const o = L.find((x) => x.id === +A[0]) ?? stop('그런 물음이 없다');
  if (cmd === 'user') o.ask = 1;
  else if (!A[1] || !A[2]) stop('fable <번호> "<Fable의 답>" "<그래서 어떻게>"');
  else Object.assign(o, { fable: A[1], so: A[2], when: now() });
  save();
} else if (cmd === 'answer') {
  const o = L.find((x) => x.id === +A[0]) ?? stop('그런 물음이 없다');
  if (!A[1] || !A[2]) stop('answer <번호> "<사용자의 말 그대로>" "<그래서 어떻게>"');
  Object.assign(o, { said: A[1], so: A[2], when: now() });
  save();
} else stop('모르는 말: ' + cmd);
