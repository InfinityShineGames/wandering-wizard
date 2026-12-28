// 뽑은 하루를 들여다보는 화면 하나로 굽는다. node tools/whypage.mjs <나올.html> <하루.json>[=이름] [<하루.json>=이름 …]
// 자료는 tools/why.mjs 가 뽑고, 화면의 틀은 tools/whypage.html, 셈은 whyday.js · whyfacts.js · whything.js 다. 파일 하나로 돌고 바깥을 부르지 않는다
// 첫째가 지금 판이고 맨 뒤가 견줄 옛 판이다. 셈은 여기서 다 해 두고, 성질과 딴 하루는 처음 볼 때 푼다: 여는 데 오래 걸리지 않게
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { open, SUMS, THING, WORDS } from './whyread.mjs';
const /* 늦게 푸는 것 */ LATER = ['facts', 'names', 'known', 'lands', 'matter'];
// days [[파일, 이름], …], was 앞 판이 몇째인가(없으면 견주지 않는다) → { page 글, days, run, said 앞 판과 견준 말 }
export const bake = (files, was) => {
  const { days, run } = open(files),
    said = was === undefined ? null : run(`versus(DAYS[0], DAYS[${was}])`),
    /* 맨 뒤의 같은 마당 같은 때의 하루와 아침을 견준다 */ old = days.findLastIndex((d) => d.yard === days[0].yard && d.t0 === days[0].t0),
    dawn = run(`deaths([DAYS[0]].concat(DAYS.slice(1)).map((d, i) => (i ? { ...d, body: d.body.filter((b) => b[4] !== 2) } : d))) + ${old ? `dawns(DAYS, 0, ${old})` : "''"}`),
    news = said ? `<h2>앞 판과 견주면</h2><p>${said.join(' ')}</p>` : '',
    put = (id, o) => `<script type="application/json" id="${id}">${JSON.stringify(o).replaceAll('<', '\\u003c')}</script>`,
    /* 눌러 담은 것 */ pack = (id, o) => `<script type="text/plain" id="${id}">${zlib.gzipSync(JSON.stringify(o), { level: 9 }).toString('base64')}</script>`,
    core = (d) => ({ ...Object.fromEntries(Object.entries(d).filter(([k]) => !LATER.includes(k))), picks: d.picks.map(({ less, ...p }) => p) }),
    /* 끼우는 글에 든 $ 가 뜻을 갖지 않게 함수로 넣는다 */ fill = (s, k, v) => {
      if (!s.includes(k)) throw new Error('틀에 없는 자리 ' + k);
      return s.replace(k, () => v);
    },
    heads = days.map((d) => ({ name: d.name, about: d.about, brief: d.brief, old: d.odds?.length ? 1 : 0, facts: d.facts ? 1 : 0 }));
  let page = fs.readFileSync(new URL('./whypage.html', import.meta.url), 'utf8');
  page = fill(page, '/*머리*/null', JSON.stringify(heads).replaceAll('<', '\\u003c'));
  page = fill(page, '/*첫말*/null', JSON.stringify(news + dawn).replaceAll('<', '\\u003c'));
  page = fill(page, '/*말*/', WORDS());
  page = fill(page, '/*셈*/', SUMS());
  page = fill(page, '/*물건*/', THING());
  page = fill(page, '<!--첫 하루-->', put('day0', core(days[0])));
  page = fill(page, '<!--나머지-->', days.map((d, i) => (i ? pack('day' + i, core(d)) : '') + (d.facts ? pack('facts' + i, Object.fromEntries(LATER.map((k) => [k, d[k]]))) : '')).join('\n'));
  return { page, days, run, said };
};
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [out, ...files] = process.argv.slice(2);
  if (!out || !files.length) throw new Error('node tools/whypage.mjs <나올.html> <하루.json>[=이름] …');
  const { page, days } = bake(files.map((f) => f.split('=')));
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, page);
  console.log(`${out} · ${Math.round(page.length / 1024)}KB · 하루 ${days.length}개`);
}
