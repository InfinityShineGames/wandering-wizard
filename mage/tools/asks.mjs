// 애매해서 사용자에게 물을 것. 장부는 docs/asks.json. 보고마다 열린 것을 모두 보인다(사용자 지시 2026-12-28 19:47 「감사 돌리고도 애매한거 있음 목록화해서 보고마다 나한테 물어봐. 제안 던질게 나도」)
//   node tools/asks.mjs                                         열린 것
//   node tools/asks.mjs add "<무엇을>" "<장면과 값>" "<내 생각>" "<어디서 나왔나>"
//   node tools/asks.mjs answer <번호> "<사용자의 말 그대로>" "<그래서 어떻게>"
import fs from 'node:fs';
const F = new URL('../docs/asks.json', import.meta.url),
  L = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, 'utf8')) : [],
  [cmd, ...A] = process.argv.slice(2),
  stop = (s) => (console.error(s), process.exit(1)),
  save = () => fs.writeFileSync(F, '[\n' + L.map((o) => JSON.stringify(o)).join(',\n') + '\n]\n'),
  now = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(5, 16).replace('T', ' ');
if (!cmd) {
  const O = L.filter((o) => !o.said);
  console.log(`물어볼 것 ${O.length} · 답 받은 것 ${L.length - O.length}`);
  for (const o of O) console.log(`${o.id}. ${o.what}\n   장면: ${o.scene}\n   내 생각: ${o.mine}\n   (${o.from})`);
} else if (cmd === 'add') {
  if (A.length < 4 || A.some((x) => x.length < 3)) stop('add "<무엇을>" "<장면과 값>" "<내 생각>" "<어디서 나왔나>"');
  L.push({ id: Math.max(0, ...L.map((o) => o.id)) + 1, what: A[0], scene: A[1], mine: A[2], from: A[3], at: now() });
  save();
  console.log(L.at(-1).id);
} else if (cmd === 'answer') {
  const o = L.find((x) => x.id === +A[0]) ?? stop('그런 물음이 없다');
  if (!A[1] || !A[2]) stop('answer <번호> "<사용자의 말 그대로>" "<그래서 어떻게>"');
  Object.assign(o, { said: A[1], so: A[2], when: now() });
  save();
} else stop('모르는 말: ' + cmd);
