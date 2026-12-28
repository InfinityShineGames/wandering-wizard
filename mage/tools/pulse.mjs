// 검토가 지켜지는지 재는 것: 고침을 합칠 때마다, 늦어도 30분에 한 번(사용자 지시 2026-12-28 09:02 「합칠때와 30분 이걸로 바꾸자」. 그 앞은 15분). 어기면 시험도 마을도 커밋도 돌지 않는다 (사용자 지시 2026-12-27: 반드시 지켜지게)
//   node tools/pulse.mjs start <번호> <커밋> [대원칙]   검토를 띄웠다. 세 번에 한 번은 대원칙 검토다(사용자 지시 2026-12-28). 그 차례에는 「대원칙」을 적어야 받는다
//     새로 들어온 법칙 카드도 뽑아 준다. 검토자와 다른 에이전트에게 감사를 맡기고, 그 판정이 다 나야 다음 검토를 띄울 수 있다(사용자 물음 2026-12-28 19:27)
//   node tools/pulse.mjs back <번호>           결과가 왔다
//   node tools/pulse.mjs told <번호>           사용자에게 보고했다
//   node tools/pulse.mjs check                 어겼으면 까닭을 말하고 1로 끝난다
//   node tools/pulse.mjs wait                  다음 검토를 띄울 때가 되면 끝난다
//   node tools/pulse.mjs off "까닭"            일을 쉰다. 다시 start 하면 이어진다
// 이 파일이 만든 기록(run/pulse.json)이 없는 데서는 아무것도 막지 않는다
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { git, key, say, doc, text, left } from './big.mjs';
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
  /* 그 커밋의 법칙 카드 */ cards = (at) => {
    try {
      return JSON.parse(git('show', at + ':./docs/laws.json'));
    } catch {
      return [];
    }
  },
  /* 앞 검토 뒤에 들어온 법칙 가운데 판정이 없는 것 */ fresh = (from, at) => {
    const had = new Set(cards(from).map(key));
    return cards(at).filter((o) => !o.none && !o.rule && !had.has(key(o))).map(key);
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
  const [cmd, n, x, kind] = process.argv.slice(2),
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
      now = JSON.parse(fs.readFileSync(new URL('../docs/laws.json', F), 'utf8')),
      wait = (last?.laws ?? []).map((l) => now.find((o) => key(o) === l)).filter((o) => o && !o.rule);
    if (wait.length) no(`검토 ${last.n} 때 들어온 법칙의 판정이 안 났다: ${wait.map((o) => o.id).join(', ')}. 감사의 결과를 laws.mjs take 로 받은 뒤에 띄운다`);
    /* 감사의 감사: 두 차례 앞에 들어온 것 가운데 「일반」이라던 것은 딴 에이전트가 다시 깨 봤어야 한다 */ const twice = (P.reviews.at(-2)?.laws ?? []).map((l) => now.find((o) => key(o) === l)).filter((o) => o?.rule === '일반' && !o.again);
    if (twice.length) no(`검토 ${P.reviews.at(-2).n} 때 들어온 「일반」을 둘째 감사가 아직 안 봤다: ${twice.map((o) => o.id).join(', ')}. 첫 감사를 안 한 에이전트에게 맡기고 laws.mjs again 으로 받는다`);
    const laws = last ? fresh(last.at, at) : [],
      quiet = last ? bare(last.at, at) : [];
    delete P.off;
    P.reviews.push({ n: +n, at, start: Date.now(), ...(kind ? { kind } : {}), laws });
    keep(P);
    const mine = laws.map((l) => now.find((o) => key(o) === l)).filter(Boolean),
      D = doc(text(at, 'docs/BIG.md'));
    if (mine.length) console.log(`함께 감사할 새 카드: ${mine.map((o) => o.id).join(',')}\n${mine.map((o) => `  ${o.id}  ${say(o, D)}`).join('\n')}`);
    const odd = mine.filter((o) => !o.big);
    if (odd.length) console.log(`옛 꼴로 들어온 카드: ${odd.map((o) => o.id).join(',')}. laws.mjs put 으로 큰 법칙의 번호를 붙이고 나서 감사에 준다`);
    if (D.base) console.log(`남은 지울 것: ${last ? left(D, cards(last.at)).length + ' → ' : ''}${left(D, cards(at)).length}`);
    if (quiet.length) console.log(`카드 없이 엔진을 바꾼 커밋: ${quiet.join(' ')}. 숨은 법칙이 있는지 감사가 읽고 카드를 쓴다`);
  } else if (cmd === 'back' || cmd === 'told') {
    if (!r) no('그런 검토가 없다');
    const R = new URL(`../reports/reviews/${n}.md`, F);
    if (cmd === 'told' && !(fs.existsSync(R) && fs.statSync(R).size > 200)) no(`reports/reviews/${n}.md 에 결과를 먼저 적는다`);
    /* 애매한 것은 보고마다 사용자에게 묻는다(사용자 지시 2026-12-28 19:47) */ if (cmd === 'told' && +n >= 58 && !fs.readFileSync(R, 'utf8').includes('## 물어본 것')) no(`reports/reviews/${n}.md 에 「## 물어본 것」이 없다. node tools/asks.mjs 의 열린 것을 보고에 넣어 묻고, 무엇을 물었는지 적는다(없으면 「없음」)`);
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
