// 검토가 지켜지는지 재는 것: 줄기에 넣을 묶음마다 한 번(사용자 지시 2026-12-29 13:20 「한묶음으로 돌리자.」. 그 앞은 30분마다). 검토해 보고까지 한 엔진이 아니면 줄기에 못 든다(merge.mjs 가 seen 으로 묻는다). 온 결과를 보고하지 않으면 시험도 마을도 커밋도 돌지 않는다
//   node tools/pulse.mjs start <번호> <커밋> [대원칙] ["<늘어난 까닭>"]   검토를 띄웠다. 세 번에 한 번은 대원칙 검토다(사용자 지시 2026-12-28). 그 차례에는 「대원칙」을 적어야 받는다
//     예외 줄 · 코드 속 숫자 · 「잠정」 · 「지울 것」의 수를 앞 검토의 커밋과 비교한다(tools/count.mjs). 늘었으면 어디가 늘었는지 보이고 막는다
//     정당하게 늘었으면 끝에 까닭을 적는다. 는 무리의 이름이 까닭에 다 들어 있어야 하고, 그 까닭은 검토 기록에도 있어야 told 가 된다
//     67번부터는 그 커밋의 하루(tools/life.mjs)도 본다. 재어 둔 것이 있으면 앞 검토와 비교해 나빠진 것을 똑같이 막고, 없으면 뒤에서 재기 시작하고 띄워 준다. 그때는 told 가 막는다
//     67번부터는 지적 장부(docs/issues.json)가 늙었는지도 본다: 맡은 이 없는 「막는 것」, 여섯 시간 넘게 다시 안 돌린 「막는 것」, 고쳤다고 적고 여섯 시간 넘게 딴 이가 안 본 것이 열 넘음
//     법칙의 감사는 여기 묶지 않는다. 경우가 돌 때(laws.mjs case)와 큰 법칙이 설 때(laws.mjs stand) 한다(사용자 지시 2026-12-28 21:29)
//     87번부터는 그 커밋의 엔진으로 네 땅을 처음부터 두 시간씩 살린 기록(tools/long.mjs)이 없으면 안 뜬다. 까닭을 적어 넘기는 길이 없다
//     85번부터는 열린 「대원칙」 지적이 앞 줄기보다 줄어야 뜬다. 갈리는 줄 넷과 판단의 갈래가 늘어도 안 뜬다. 여기에는 까닭을 적어 넘기는 길이 없다(tools/less.mjs)
//   node tools/pulse.mjs back <번호>           결과가 왔다
//   node tools/pulse.mjs told <번호>           사용자에게 보고했다. 검토 기록에 「## 물어본 것」 「## 센 수」, 67번부터는 「## 하루」 「## Fable에게 물은 것」이 있어야 한다
//     하루가 달라졌는데 사용자가 보는 하루 보기를 두 시간 넘게 새로 안 올렸으면 막는다(tools/shown.mjs)
//     하루를 아직 재는 중이면 보고는 받아 주되 빚으로 남는다. 다 되면 「## 하루」를 적고 told 를 다시 부른다. 갚기 앞에는 다음 검토가 안 뜬다
//   node tools/pulse.mjs refused <번호> "<무엇이 막나>"  넣으면 안 된다는 답이었다. 그 판은 줄기에 못 든다
//   node tools/pulse.mjs said "<첫 줄>"        사용자에게 중간 보고를 했다. 30분이 넘게 안 하면 wait 가 안 기다려 주고, 45분이 넘으면 줄기의 커밋과 합침이 막힌다
//   node tools/pulse.mjs wait <초>            도는 것을 기다린다. 30분이 되면 끊고 보고하게 한다
//   node tools/pulse.mjs check                 어겼으면 까닭을 말하고 1로 끝난다
//   node tools/pulse.mjs off "까닭"            일을 쉰다. 다시 start 하면 이어진다
// 이 파일이 만든 기록(run/pulse.json)이 없는 데서는 아무것도 막지 않는다
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { git, cardless } from './big.mjs';
import { compare, grew, table } from './count.mjs';
import * as life from './life.mjs';
import * as issues from './issues.mjs';
import { less, engine, head, FROM, FOUR } from './less.mjs';
import { stale } from './shown.mjs';
import { rescue } from './revive.mjs';
import * as long from './longs.mjs';
const F = new URL('../run/pulse.json', import.meta.url),
  ASKS = new URL('../docs/asks.json', import.meta.url),
  TELL = 3,
  /* 이만큼마다 한 번은 바뀐 코드가 아니라 엔진 전체를 대원칙으로 본다 */ ROOT = 3,
  /* 이 번호부터 하루와 Fable에게 물은 것을 본다. 그 앞의 기록에는 그 절이 없다 */ NEW = 67,
  /* 이 번호부터 네 땅을 처음부터 두 시간씩 살린 기록을 본다. 짧은 시험과 하루를 다 지난 묶음이 세 번 거기서 섰다(12-29 · 12-30) */ LONG = 87,
  /* 하루가 이만큼(분) 안 나오면 기다리지 않고 막는다 */ OWE = 90,
  min = (t) => (Date.now() - t) / 60000,
  read = () => (fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, 'utf8')) : null),
  keep = (P) => (fs.mkdirSync(new URL('.', F), { recursive: true }), fs.writeFileSync(F, JSON.stringify(P, null, 1) + '\n'));
/* 검토 글의 한 절 */ const part = (T, name) => T.match(new RegExp(`^${name}[^\\n]*\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, 'm'))?.[1].trim() ?? null,
  /* 그 검토의 하루를 그 앞 검토의 잣대와 비교한다. 아직 안 쟀으면 null */ lived = (P, n, at) => {
    const rec = life.find(at);
    return rec && { rec, A: life.against(P.reviews.filter((o) => o.n < n && o.life?.ref).at(-1)?.life.ref, life.flat(rec)) };
  },
  /* 나빠진 것 가운데 까닭에 이름이 안 든 것. 마당의 이름은 안 적어도 된다 */ unsaid = (up, why) => [...new Set(up.map((x) => x.g.split(' · ')[1]))].filter((g) => !why.includes(g)),
  /* 세계가 선 것과 도구가 죽은 것을 갈라 말한다 */ worse = (up, rec) => [up.map((x) => `  ${x.g} ${x.was} → ${x.now}`).join('\n'), up.some((x) => x.g.endsWith('세계가 멈춤')) ? rescue(rec) : '', ...life.unread(rec).map(([y, m]) => `하루를 못 쟀다(${y}): ${m.broke}\n  세계가 선 것이 아니라 재는 도구가 죽었다. 도구(tools/why*.mjs · facts.mjs)를 고쳐 커밋하면 같은 엔진이라도 다시 잰다`)].filter(Boolean).join('\n'),
  /* 재는 것이 끝나야 닫히는 검토들. 그것을 재는 중이면 딴 판을 재려고 끊지 않는다 */ needs = (P) => P.reviews.filter((o) => o.life && !o.life.ref).map((o) => o.life.key);
export const late = (P = read()) => {
  if (!P || P.off) return null;
  const L = P.reviews;
  /* 앞의 검토는 결과를 받아 보고까지 마쳐야 다음 것이 제 몫을 한 것이다 */ const lost = L.slice(0, -1).find((r) => !r.told);
  if (lost) return `검토 ${lost.n}의 결과를 보고하지 않은 채 다음 검토를 띄웠다. 받아서 보고하거나, 끊겼으면 그렇다고 보고하고 told 를 적는다`;
  /* 중간 보고가 끊겼다 */ if (P.said && min(P.said.t) > 45) return `중간 보고를 한 지 ${Math.floor(min(P.said.t))}분이다. 먼저 보고하고 pulse.mjs said 로 적는다`;
  const mute = L.find((r) => r.back && !r.told && min(r.back) > TELL);
  return mute ? `검토 ${mute.n}의 결과가 온 지 ${Math.floor(min(mute.back))}분인데 보고하지 않았다. 먼저 보고한다` : null;
};
/* 그 커밋의 엔진(시험은 빼고)을 검토해 보고까지 했나. 했으면 그 검토의 번호 */ export const seen = (c, P = read()) => (P ? (P.reviews.filter((o) => o.told && !o.refused && !git('diff', '--name-only', o.at, c, '--', 'engine', ':(exclude)engine/test').length).at(-1)?.n ?? null) : 0);
/* 다음 보고를 해야 하는 때 */ const quiet = (P) => (P?.said?.t ?? Date.now()) + 30 * 60000;
export const gate = () => {
  const why = late();
  if (why) {
    console.error('막힘: ' + why);
    process.exit(9);
  }
};
const dayTable = (P, n, day) => {
  const was = P.reviews.filter((o) => o.n < n && o.life).at(-1);
  return life.table(day.rec, was && life.book().find((o) => o.key === was.life.key && o.yards), day.A);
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
      /* 줄기의 엔진을 다 담은 것이어야 한다. 줄기보다 앞선 묶음도 된다 */ if (git('log', '--oneline', at + '..HEAD', '--', 'engine').length) throw 0;
    } catch {
      no('줄기의 엔진을 다 담은 커밋을 적는다. 옛 커밋은 검토한 것이 아니다');
    }
    if (+n >= LONG) {
      const L = long.lacks(at);
      if (L.length) no(`막힘: 이 엔진으로 진짜 땅을 처음부터 ${long.NEED}시간 살린 기록이 없다: ${L.join(' · ')}. node tools/long.mjs 모두 ${long.NEED} --new (딴 기계에서 살렸으면 그 기록을 long.mjs put)`);
      for (const l of long.idle(at)) console.log(`알림: ${l}의 사람들은 두 시간 내내 쉬기만 했다. 서지 않았다는 것 말고는 잰 것이 없다`);
    }
    const last = P.reviews.at(-1),
      R = last ? compare(last.at, at) : [],
      hard = +n >= FROM,
      up = grew(R).filter((r) => !hard || !FOUR.includes(r.g)),
      quiet = last ? cardless(last.at, at) : [];
    if (up.length) {
      const lost = up.filter((r) => !why.includes(r.g));
      for (const r of up) console.error(`${r.g} ${r.was} → ${r.now}\n${r.more.slice(0, 12).map((q) => `  ${q.at}  ${q.say}`).join('\n')}${r.more.length > 12 ? `\n  … 모두 ${r.more.length}. node tools/count.mjs ${last.at} ${at}` : ''}`);
      if (lost.length || why.length < 15) no(`막힘: 앞 검토(${last.at})보다 늘었다: ${up.map((r) => r.g).join(' · ')}. 줄이고 다시 띄운다. 정당하게 늘었으면 끝에 까닭을 적는다(는 무리의 이름을 다 넣어서)`);
    }
    if (hard) {
      /* 앞 줄기와 비교한다. 이미 들인 것을 다시 보는 검토면 앞 검토와 */ const from = engine('HEAD', at) || !last ? 'HEAD' : last.at,
        L = less(from, at);
      if (L.why.length) no('막힘: 대원칙은 줄어야 들어간다\n' + L.why.map((s) => '  ' + s).join('\n'));
    }
    let D = null,
      day = null;
    if (+n >= NEW) {
      /* 장부가 늙었으면 검토할 것이 무엇인지도 모른다. 처음 켤 때 이미 늙어 있던 것은 봐주고(P.old) 거기서 줄기만 한다 */ const G = issues.gate(issues.ledger(), P.old);
      if (G.why.length) no('막힘: 지적 장부(docs/issues.json)가 늙었다\n' + G.why.map((s) => '  ' + s).join('\n'));
      P.old = G.base;
      const owe = P.reviews.find((o) => o.life?.owed);
      if (owe && life.find(owe.at)) no(`막힘: 검토 ${owe.n}의 하루가 나왔다. node tools/life.mjs table ${owe.n} 이 준 것을 reports/reviews/${owe.n}.md 에 옮기고 told ${owe.n} 을 다시 부른다`);
      if (owe && min(owe.start) > OWE) no(`막힘: 검토 ${owe.n}의 하루가 ${Math.floor(min(owe.start))}분째 안 나온다. node tools/life.mjs 로 어디서 멈췄는지 본다`);
      day = lived(P, +n, at);
      if (day?.A.up.length) {
        console.error(`사람이 사는 하루가 앞 검토보다 나빠졌다. 어디서 그런지는 node tools/life.mjs bad ${at}\n${worse(day.A.up, day.rec)}`);
        const lost = unsaid(day.A.up, why);
        if (lost.length || why.length < 15) no(`막힘: ${lost.join(' · ') || '까닭이 짧다'}. 고치고 다시 띄운다. 까닭을 알면 끝에 적는다(나빠진 것의 이름을 다 넣어서)`);
      }
      D = { key: life.keyOf(at), ...(day ? { ref: day.A.ref } : {}) };
    }
    delete P.off;
    P.reviews.push({ n: +n, at, start: Date.now(), ...(kind ? { kind } : {}), ...(D ? { life: D } : {}), ...(last ? { sums: Object.fromEntries(R.map((r) => [r.g, [r.was, r.now]])), lines: ['나온 경우', '기준이 바뀐 시험'] } : {}), ...(up.length || day?.A.up.length ? { why } : {}) });
    keep(P);
    if (last) console.log(`검토 기록(reports/reviews/${n}.md)에 옮겨 적는다:\n\n${table(R, up.length ? why : '')}`);
    if (day) console.log('\n' + dayTable(P, +n, day));
    else if (D) console.log(`\n${life.ahead(at, needs(P))}. 검토하는 이에게 끝나면 읽으라고 하고, 다 되면 node tools/life.mjs table ${n} 을 옮겨 적는다`);
    if (D) console.log(`\n검토하는 이에게 다시 돌려 볼 것도 맡긴다(node tools/issues.mjs due). 처음부터 늙어 있던 것이 아직 막는 것 ${P.old.cold.length}, 고침 ${P.old.unseen.length}`);
    if (quiet.length) console.log(`카드 없이 엔진을 바꾼 커밋: ${quiet.join(' ')}. 무엇을 바꿨는지 읽고 카드를 쓴다`);
  } else if (cmd === 'back' || cmd === 'told') {
    if (!r) no('그런 검토가 없다');
    const R = new URL(`../reports/reviews/${n}.md`, F);
    if (cmd === 'told' && !(fs.existsSync(R) && fs.statSync(R).size > 200)) no(`reports/reviews/${n}.md 에 결과를 먼저 적는다`);
    /* 애매한 것은 보고마다 사용자에게 묻는다(사용자 지시 2026-12-28 19:47) */ if (cmd === 'told' && +n >= 58 && !fs.readFileSync(R, 'utf8').includes('## 물어본 것')) no(`reports/reviews/${n}.md 에 「## 물어본 것」이 없다. node tools/asks.mjs 의 열린 것을 보고에 넣어 묻고, 무엇을 물었는지 적는다(없으면 「없음」)`);
    if (cmd === 'told' && +n >= FROM) {
      const T = fs.readFileSync(R, 'utf8'),
        L = issues.ledger(),
        was = issues.before(P.reviews, +n),
        top = was && head(was, L, 'HEAD');
      if (top && !T.includes(top)) no(`reports/reviews/${n}.md 와 보고의 맨 위에 「${top}」를 적는다`);
      /* 검토가 「그대로다」라고 적은 지적은 장부에도 있어야 두 번째에 막는 것이 된다 */ const names = new Set(T.split('\n').filter((l) => l.includes('그대로다')).flatMap((l) => l.match(/[\p{L}\p{N}]+-[\p{L}\p{N}]+/gu) ?? []).map((w) => (L.some((o) => o.id === w) ? w : w.replace(/(은|는|이|가|도|을|를|의|만)$/, '')))),
        lost = L.filter((o) => o.state === '열림' && names.has(o.id) && !o.stays?.some((s) => s.at === r.at || Date.parse(s.when.replace(' ', 'T') + ':59+09:00') >= r.start));
      if (lost.length) no(`「그대로다」라고 적은 지적이 장부에 없다: ${lost.map((o) => o.id).join(' ')}. node tools/issues.mjs ran <번호> 그대로 "<값>"`);
    }
    /* 센 수와 늘어난 까닭은 기록에 남긴다 */ if (cmd === 'told' && r.sums) {
      const T = fs.readFileSync(R, 'utf8');
      if (!T.includes('## 센 수')) no(`reports/reviews/${n}.md 에 「## 센 수」가 없다. start 가 준 것을 옮겨 적는다`);
      const miss = (r.lines ?? []).filter((l) => !new RegExp(`${l}: \\d`).test(part(T, '## 센 수') ?? ''));
      if (miss.length) no(`reports/reviews/${n}.md 의 「## 센 수」에 「${miss.join('」 「')}」 줄이 없다. start 가 준 것을 그대로 옮긴다`);
      if (r.why && !T.includes(r.why)) no(`reports/reviews/${n}.md 에 늘어난 까닭이 없다: ${r.why}`);
    }
    if (cmd === 'told' && r.life) {
      const T = fs.readFileSync(R, 'utf8'),
        S = part(T, '## 하루'),
        F = part(T, '## Fable에게 물은 것'),
        day = lived(P, r.n, r.at),
        asks = JSON.parse(fs.readFileSync(ASKS, 'utf8'));
      /* Fable과 논의한 것이 장부에 안 남았다(12-28 22:55) */ if (F === null) no(`reports/reviews/${n}.md 에 「## Fable에게 물은 것」이 없다. node tools/asks.mjs 에 적은 번호를 옮긴다(없으면 「없음」)`);
      if (!F.startsWith('없음') && !(F.match(/\d+/g) ?? []).some((q) => asks.find((o) => o.id === +q)?.fable)) no(`Fable에게 물은 것이 장부에 없다. node tools/asks.mjs add 와 fable 로 적고 그 번호를 reports/reviews/${n}.md 에 적는다`);
      if (day) {
        if (!S) no(`reports/reviews/${n}.md 에 「## 하루」가 없다. node tools/life.mjs table ${n} 이 준 것을 옮겨 적는다`);
        if (!S.includes(day.rec.at) || Object.values(day.rec.yards).some((m) => !S.includes(life.mark(m)))) no(`reports/reviews/${n}.md 의 「## 하루」가 이 판(${day.rec.at})의 것이 아니다. node tools/life.mjs table ${n}`);
        const why = S.match(/나빠진 까닭: *(.*)/)?.[1] ?? '',
          lost = unsaid(day.A.up, why + (r.why ?? ''));
        if (day.A.up.length && (lost.length || (why + (r.why ?? '')).length < 15)) no(`하루가 나빠졌는데 까닭이 없다. 「## 하루」 끝에 「나빠진 까닭: 」으로 이름을 다 넣어 적는다: ${lost.join(' · ')}\n${worse(day.A.up, day.rec)}`);
        const old = stale(r.at);
        if (old) no('막힘: ' + old);
        r.life = { key: r.life.key, ref: day.A.ref };
      } else if (life.coming(r.life.key)) {
        r.life.owed = 1;
        console.log(`하루는 아직 재는 중이다. 보고는 받는다. 다 되면 「## 하루」를 적고 told ${n} 을 다시 부른다. 그 앞에는 다음 검토가 안 뜬다`);
      } else no(`${life.fell() ? life.fell() + '\n' : ''}${r.at}의 하루를 재던 것이 끊겼다. node tools/life.mjs ahead ${r.at} 로 잇고 다시 부른다`);
    }
    r[cmd] ??= Date.now();
    if (cmd === 'told') r.back ??= r.told;
    keep(P);
    if (cmd === 'told' && r.life) console.log(issues.brief(issues.ledger(), new Date(r.start + 9 * 3600000).toISOString().slice(0, 16).replace('T', ' '), Date.now(), issues.before(P.reviews, +n)));
  }
  else if (cmd === 'refused') {
    /* 넣으면 안 된다는 답을 받은 판. 보고했어도 줄기에 못 들고, 버린 판의 하루는 마저 안 잰다 */ const o = P.reviews.find((r) => r.n === +n);
    if (!o?.told || !(x?.length > 10)) no('보고한 검토의 번호와, 무엇이 막는지 적는다: refused <번호> "<까닭>"');
    o.refused = x;
    if (o.life?.owed) delete o.life;
    keep(P);
  } else if (cmd === 'off') n?.length > 5 ? ((P.off = n), keep(P)) : no('왜 쉬는지 적는다');
  else if (cmd === 'said' && (P.reviews.at(-1)?.n ?? 0) >= FROM && !/^열린 대원칙 지적 \d+/.test(n ?? '')) no('보고의 맨 위는 「열린 대원칙 지적 몇 개(앞보다 몇)」이다. node tools/issues.mjs line 이 준다');
  else if (cmd === 'said') n?.length > 10 ? ((P.said = { t: Date.now(), n }), keep(P)) : no('사용자에게 보낸 보고의 첫 줄을 적는다');
  else if (cmd === 'wait') {
    /* 기다리는 동안에도 30분마다 보고한다(사용자 지시 2026-12-27 「30분쯤마다 마일스톤 찍고 보고해」, 12-29 18:02 「왜이렇게 중간보고가 줄었지?」) */ const left = quiet(P) - Date.now();
    if (left <= 0) no('보고한 지 30분이 넘었다. 사용자에게 먼저 보고하고 pulse.mjs said "<첫 줄>" 로 적는다');
    await new Promise((f) => setTimeout(f, Math.min(+n * 1000, left)));
    console.log(`다음 보고까지 ${Math.max(0, Math.round((quiet(P) - Date.now()) / 60000))}분`);
  } else if (cmd === 'check') gate();
  else console.log(JSON.stringify(P.reviews.slice(-4)), late() ?? '지켜지고 있다');
}
