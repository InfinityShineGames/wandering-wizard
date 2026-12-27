// 15분 검토가 지켜지는지 재는 것. 어기면 시험도 마을도 커밋도 돌지 않는다 (사용자 지시 2026-12-27: 반드시 지켜지게)
//   node tools/pulse.mjs start <번호> <커밋>   검토를 띄웠다
//   node tools/pulse.mjs back <번호>           결과가 왔다
//   node tools/pulse.mjs told <번호>           사용자에게 보고했다
//   node tools/pulse.mjs check                 어겼으면 까닭을 말하고 1로 끝난다
//   node tools/pulse.mjs wait                  다음 검토를 띄울 때가 되면 끝난다
//   node tools/pulse.mjs off "까닭"            일을 쉰다. 다시 start 하면 이어진다
// 이 파일이 만든 기록(run/pulse.json)이 없는 데서는 아무것도 막지 않는다
import fs from 'node:fs';
const F = new URL('../run/pulse.json', import.meta.url),
  EVERY = 15,
  TELL = 3,
  min = (t) => (Date.now() - t) / 60000,
  read = () => (fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, 'utf8')) : null),
  keep = (P) => (fs.mkdirSync(new URL('.', F), { recursive: true }), fs.writeFileSync(F, JSON.stringify(P, null, 1) + '\n'));
export const late = (P = read()) => {
  if (!P || P.off) return null;
  const L = P.reviews,
    last = L.at(-1);
  if (!last || min(last.start) > EVERY) return `${last ? Math.floor(min(last.start)) : '?'}분 동안 검토를 띄우지 않았다. 지금까지의 코드를 고정해 검토를 먼저 띄운다`;
  const mute = L.find((r) => r.back && !r.told && min(r.back) > TELL);
  return mute ? `검토 ${mute.n}의 결과가 온 지 ${Math.floor(min(mute.back))}분인데 보고하지 않았다. 먼저 보고한다` : null;
};
export const gate = () => {
  const why = late();
  if (why) {
    console.error('막힘: ' + why);
    process.exit(9);
  }
};
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const [cmd, n, x] = process.argv.slice(2),
    P = read() ?? { reviews: [] },
    r = P.reviews.find((o) => o.n === +n);
  if (cmd === 'start') (delete P.off, P.reviews.push({ n: +n, at: x, start: Date.now() }), keep(P));
  else if (cmd === 'back' || cmd === 'told') r ? ((r[cmd] = Date.now()), cmd === 'told' && (r.back ??= r.told), keep(P)) : (console.error('그런 검토가 없다'), process.exit(1));
  else if (cmd === 'off') ((P.off = n || '쉼'), keep(P));
  else if (cmd === 'check') gate();
  else if (cmd === 'wait') {
    while (!late() && !(min(read()?.reviews.at(-1)?.start ?? 0) > EVERY - 0.5)) await new Promise((go) => setTimeout(go, 5000));
    console.log(late() ?? '15분이 됐다. 다음 검토를 띄운다');
  } else console.log(JSON.stringify(P.reviews.slice(-4)), late() ?? '지켜지고 있다');
}
