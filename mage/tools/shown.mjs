// 사용자가 보는 것(하루 보기 · 게임)마다 지금 올라가 있는 판과 그것을 구운 커밋. 장부는 docs/shown.json
//   node tools/shown.mjs                                      올라가 있는 것과 그 뒤로 엔진이 얼마나 달라졌나
//   node tools/shown.mjs up <이름> <판> <구운 파일이나 커밋>      올린 다음에 적는다. 판은 올린 도구가 돌려준 것이다. 파일을 대면 구운 커밋을 그 속에서 읽는다
// 올리기 앞에 「새로 짰다」고 말해 사용자가 「갱신이 안된것같은데?」라고 했다(12-28). 올린 판이 여기 적히기 앞에는 새로 됐다고 말하지 않는다
// 하루의 결과가 달라졌는데 두 시간 넘게 새로 안 올렸으면 pulse.mjs told 가 막는다. 올릴 것은 node tools/life.mjs page 가 재어 둔 하루로 바로 굽는다
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { git } from './big.mjs';
import { find, flat, keyOf } from './life.mjs';
const F = new URL('../docs/shown.json', import.meta.url),
  /* 이만큼(시간) 넘게 묵으면 새로 올린다 */ OLD = 2,
  DAY = '하루 보기',
  read = () => (fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, 'utf8')) : []),
  hours = (when, now) => (now - Date.parse(when.replace(' ', 'T') + ':00+09:00')) / 3600000,
  stamp = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 16).replace('T', ' ');
/* 사용자가 보는 하루가 그 커밋의 하루와 다른 채로 묵었으면 그 까닭 */ export const stale = (at, now = Date.now()) => {
  const s = read().find((o) => o.name === DAY),
    day = find(at);
  if (!s || !day || hours(s.when, now) <= OLD || keyOf(s.at) === day.key) return null;
  const was = find(s.at);
  if (was && JSON.stringify([flat(was), Object.values(was.yards).map((m) => m.picks)]) === JSON.stringify([flat(day), Object.values(day.yards).map((m) => m.picks)])) return null;
  return `사용자가 보는 「${DAY}」는 ${s.when}에 올린 것(${s.at})이고 그 뒤로 하루가 달라졌다. node tools/life.mjs page <나올.html> 로 구워 올리고 node tools/shown.mjs up "${DAY}" <판> <나올.html> 로 적는다`;
};
if (fs.existsSync(process.argv[1] ?? '') && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const [cmd, name, version, from] = process.argv.slice(2),
    stop = (s) => (console.error(s), process.exit(1)),
    L = read();
  if (!cmd)
    for (const o of L) {
      const n = o.at ? git('log', '--oneline', '--no-merges', `${o.at}..HEAD`, '--', 'engine').split('\n').filter(Boolean).length : null;
      console.log(`${o.name}: 판 ${o.version} · ${o.when}에 올림(${Math.round(hours(o.when, Date.now()))}시간 앞) · 구운 커밋 ${o.at || '모름'}${n === null ? '' : ` · 그 뒤로 엔진을 바꾼 커밋 ${n}`}`);
      if (o.name === DAY && stale('HEAD')) console.log('  ' + stale('HEAD'));
    }
  else if (cmd === 'up') {
    if (!from) stop('up <이름> <판> <구운 파일이나 커밋>');
    const o = L.find((x) => x.name === name),
      /* 하루 보기에는 구운 하루마다 커밋이 적혀 있다. 맨 앞의 것이 지금 것이다 */ said = fs.existsSync(from) ? (fs.readFileSync(from, 'utf8').match(/"at":"([0-9a-f]{7,})\b/)?.[1] ?? stop(`${from} 속에 구운 커밋이 없다. 커밋을 적는다`)) : from;
    if (o?.version === version) stop(`막힘: 판 ${version} 은 ${o.when}에 이미 적은 것이다. 정말 새로 올라갔는지 본다`);
    let at;
    try {
      at = git('rev-parse', '--short', said + '^{commit}');
    } catch {
      stop('그런 커밋이 없다: ' + said);
    }
    const now = { name, version, at, when: stamp() };
    fs.writeFileSync(F, '[\n' + [...L.filter((x) => x.name !== name), now].map((x) => JSON.stringify(x)).join(',\n') + '\n]\n');
    console.log(`${name}: 판 ${version}, 구운 커밋 ${at}${o ? ` (앞 판 ${o.version}, ${o.at || '모름'})` : ''}. 이제 새로 됐다고 말해도 된다`);
  } else stop('쓰는 법: shown.mjs · shown.mjs up <이름> <판> <구운 파일이나 커밋>');
}
