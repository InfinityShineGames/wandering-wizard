// 검토가 지켜지는지 재는 것: 고침을 합칠 때마다, 늦어도 30분에 한 번(사용자 지시 2026-12-28 09:02 「합칠때와 30분 이걸로 바꾸자」. 그 앞은 15분). 어기면 시험도 마을도 커밋도 돌지 않는다 (사용자 지시 2026-12-27: 반드시 지켜지게)
//   node tools/pulse.mjs start <번호> <커밋> [대원칙] ["<늘어난 까닭>"]   검토를 띄웠다. 세 번에 한 번은 대원칙 검토다(사용자 지시 2026-12-28). 그 차례에는 「대원칙」을 적어야 받는다
//     예외 줄 · 코드 속 숫자 · 「잠정」 · 「지울 것」의 수를 앞 검토의 커밋과 비교한다(tools/count.mjs). 늘었으면 어디가 늘었는지 보이고 막는다
//     정당하게 늘었으면 끝에 까닭을 적는다. 는 무리의 이름이 까닭에 다 들어 있어야 하고, 그 까닭은 검토 기록에도 있어야 told 가 된다
//     법칙의 감사는 여기 묶지 않는다. 경우가 돌 때(laws.mjs case)와 큰 법칙이 설 때(laws.mjs stand) 한다(사용자 지시 2026-12-28 21:29)
//   node tools/pulse.mjs back <번호>           결과가 왔다
//   node tools/pulse.mjs told <번호>           사용자에게 보고했다
//   node tools/pulse.mjs check                 어겼으면 까닭을 말하고 1로 끝난다
//   node tools/pulse.mjs wait                  다음 검토를 띄울 때가 되면 끝난다
//   node tools/pulse.mjs off "까닭"            일을 쉰다. 다시 start 하면 이어진다
// 이 파일이 만든 기록(run/pulse.json)이 없는 데서는 아무것도 막지 않는다
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { git } from './big.mjs';
import { compare, grew, table } from './count.mjs';
const F = new URL('../run/pulse.json', import.meta.url),
  EVERY = 30,
  TELL = 3,
  /* 합치고 이만큼 안에 띄운다(분). 이어 합치는 것을 한 번에 보게 한다 */ JOIN = 5,
  /* 이만큼마다 한 번은 바뀐 코드가 아니라 엔진 전체를 대원칙으로 본다 */ ROOT = 3,
  min = (t) => (Date.now() - t) / 60000,
  /* 그 커밋 뒤에 엔진을 바꾼 합침 가운데 가장 오래된 것의 때 */ joined = (at) => {
    try {
      const L = git('log', '--merges', '--first-parent', '--format=%ct', at + '..HEAD').split('\n').filter(Boolean);
      return L.length && git('diff', '--name-only', at, 'HEAD', '--', 'engine').length ? +L.at(-1) * 1000 : null;
    } catch {
      return null;
    }
  },
  /* 엔진을 바꾸면서 카드도 none 도 적지 않은 커밋 */ bare = (from, at) =>
    git('log', '--no-merges', '--format=%h', from + '..' + at, '--', 'engine').split('\n').filter((h) => h && !git('show', '--name-only', '--format=', h).split('\n').includes('mage/docs/laws.json')),
  read = () => (fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, 'utf8')) : null),
  keep = (P) => (fs.mkdirSync(new URL('.', F), { recursive: true }), fs.writeFileSync(F, JSON.stringify(P, null, 1) + '\n'));
export const late = (P = read()) => {
  if (!P || P.off) return null;
  const L = P.reviews,
    last = L.at(-1);
  if (!last || min(last.start) > EVERY) return `${last ? Math.floor(min(last.start)) : '?'}분 동안 검토를 띄우지 않았다. 지금까지의 코드를 고정해 검토를 먼저 띄운다`;
  /* 앞의 검토는 결과를 받아 보고까지 마쳐야 다음 것이 제 몫을 한 것이다 */ const lost = L.slice(0, -1).find((r) => !r.told);
  if (lost) return `검토 ${lost.n}의 결과를 보고하지 않은 채 다음 검토를 띄웠다. 받아서 보고하거나, 끊겼으면 그렇다고 보고하고 told 를 적는다`;
  /* 합친 것은 곧 본다. 앞의 검토가 도는 동안이면 그것이 끝난 뒤에 */ const m = last.told ? joined(last.at) : null;
  if (m && min(Math.max(m, last.told)) > JOIN) return `합친 지 ${Math.floor(min(m))}분인데 그것을 검토에 넣지 않았다. 검토를 먼저 띄운다`;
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
export const main = (u) => !!process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(u));
if (main(import.meta.url)) {
  const [cmd, n, x, ...more] = process.argv.slice(2),
    kind = more.find((s) => s === '대원칙'),
    why = more.find((s) => s !== '대원칙') ?? '',
    P = read() ?? { reviews: [] },
    r = P.reviews.find((o) => o.n === +n);
  const no = (why) => {
      console.error(why);
      process.exit(1);
    };
  if (cmd === 'start') {
    if (+n !== (P.reviews.at(-1)?.n ?? 0) + 1) no(`다음 번호는 ${(P.reviews.at(-1)?.n ?? 0) + 1}이다`);
    if ((+n % ROOT === 0) !== (kind === '대원칙')) no(+n % ROOT === 0 ? `${n}번은 대원칙 검토 차례다. docs/PRINCIPLE.md의 물음을 새 에이전트에게 맡기고 끝에 「대원칙」을 적는다` : `${n}번은 보통 검토 차례다`);
    let at;
    try {
      at = git('rev-parse', '--short', x + '^{commit}');
      git('merge-base', '--is-ancestor', at, 'HEAD');
      /* 지난 검토 뒤에 엔진이 바뀌었으면 그 바뀐 것을 담은 커밋이어야 한다 */ if (git('log', '--oneline', at + '..HEAD', '--', 'engine').length) throw 0;
    } catch {
      no('엔진이 지금과 같은 커밋을 적는다. 옛 커밋은 검토한 것이 아니다');
    }
    const last = P.reviews.at(-1),
      R = last ? compare(last.at, at) : [],
      up = grew(R),
      quiet = last ? bare(last.at, at) : [];
    if (up.length) {
      const lost = up.filter((r) => !why.includes(r.g));
      for (const r of up) console.error(`${r.g} ${r.was} → ${r.now}\n${r.more.slice(0, 12).map((q) => `  ${q.at}  ${q.say}`).join('\n')}${r.more.length > 12 ? `\n  … 모두 ${r.more.length}. node tools/count.mjs ${last.at} ${at}` : ''}`);
      if (lost.length || why.length < 15) no(`막힘: 앞 검토(${last.at})보다 늘었다: ${up.map((r) => r.g).join(' · ')}. 줄이고 다시 띄운다. 정당하게 늘었으면 끝에 까닭을 적는다(는 무리의 이름을 다 넣어서)`);
    }
    delete P.off;
    P.reviews.push({ n: +n, at, start: Date.now(), ...(kind ? { kind } : {}), ...(last ? { sums: Object.fromEntries(R.map((r) => [r.g, [r.was, r.now]])) } : {}), ...(up.length ? { why } : {}) });
    keep(P);
    if (last) console.log(`검토 기록(reports/reviews/${n}.md)에 옮겨 적는다:\n\n${table(R, up.length ? why : '')}`);
    if (quiet.length) console.log(`카드 없이 엔진을 바꾼 커밋: ${quiet.join(' ')}. 무엇을 바꿨는지 읽고 카드를 쓴다`);
  } else if (cmd === 'back' || cmd === 'told') {
    if (!r) no('그런 검토가 없다');
    const R = new URL(`../reports/reviews/${n}.md`, F);
    if (cmd === 'told' && !(fs.existsSync(R) && fs.statSync(R).size > 200)) no(`reports/reviews/${n}.md 에 결과를 먼저 적는다`);
    /* 애매한 것은 보고마다 사용자에게 묻는다(사용자 지시 2026-12-28 19:47) */ if (cmd === 'told' && +n >= 58 && !fs.readFileSync(R, 'utf8').includes('## 물어본 것')) no(`reports/reviews/${n}.md 에 「## 물어본 것」이 없다. node tools/asks.mjs 의 열린 것을 보고에 넣어 묻고, 무엇을 물었는지 적는다(없으면 「없음」)`);
    /* 센 수와 늘어난 까닭은 기록에 남긴다 */ if (cmd === 'told' && r.sums) {
      const T = fs.readFileSync(R, 'utf8');
      if (!T.includes('## 센 수')) no(`reports/reviews/${n}.md 에 「## 센 수」가 없다. start 가 준 것을 옮겨 적는다`);
      if (r.why && !T.includes(r.why)) no(`reports/reviews/${n}.md 에 늘어난 까닭이 없다: ${r.why}`);
    }
    r[cmd] = Date.now();
    if (cmd === 'told') r.back ??= r.told;
    keep(P);
  }
  else if (cmd === 'off') n?.length > 5 ? ((P.off = n), keep(P)) : no('왜 쉬는지 적는다');
  else if (cmd === 'check') gate();
  else if (cmd === 'wait') {
    while (!late() && !(min(read()?.reviews.at(-1)?.start ?? 0) > EVERY - 0.5)) await new Promise((go) => setTimeout(go, 5000));
    console.log(late() ?? `${EVERY}분이 됐다. 다음 검토를 띄운다`);
  } else console.log(JSON.stringify(P.reviews.slice(-4)), late() ?? '지켜지고 있다');
}
