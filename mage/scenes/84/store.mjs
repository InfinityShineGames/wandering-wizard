// 검토 84의 2. 발치에 마 셋, 19m 밖 집에 마 n. 배고픔마다 두 시간에 한 일. ROOT=<딴 폴더>면 그 판의 엔진
import fs from 'node:fs';
const R = process.env.ROOT ?? new URL('../../', import.meta.url).pathname, I = (f) => import(R + '/' + f);
const { laid } = await I('engine/test/lives.js'), { home } = await I('engine/test/home.js'), { man } = await I('engine/test/kit.js'), { ground } = await I('engine/test/kit4.js'), { load } = await I('engine/0-land/load.js'), { compared } = await I('engine/2-mind/think.js');
const { known: K, truth: B } = load('brook'), RAW = JSON.parse(fs.readFileSync(R + '/engine/test/lived.json'));
const S = [6, 6], FAR = [-7.5, 0, -7.5];
for (const hunger of [20, 40, 60, 80]) for (const n of [1, 6, 24]) {
  const F = laid([{ kind: '나무 시렁', at: { p: [6, 0, 6] } }, ...Array.from({ length: n }, (_, i) => ({ kind: '마', at: { p: [S[0] + 0.6 - (i % 6) * 0.25, 0, S[1] + 0.6 + Math.floor(i / 6) * 0.2] } })), ...[0, 1, 2].map((i) => ({ kind: '마', at: { p: [FAR[0] + 0.8, 0, FAR[2] + 0.4 + i * 0.4] } }))]);
  const w = home([man(1, FAR, { body: { hunger, thirst: 0, tired: 0, sleepy: 0, cold: 0, gut: 0 } })], F.F, { ground: ground(), start: 12 * 3600, more: { kinds: Object.fromEntries(['마', '익은 마', '개울물', '나무 시렁', '돌', '흙', '옷', '재', '나뭇가지', '뒷거름', '오줌'].filter((k) => K.kinds[k]).map((k) => [k, K.kinds[k]])), truth: B.kinds, top: { ...F.top, dung: '뒷거름', urine: '오줌' }, known: { lived: RAW } } }), m = w.mind(1);
  m.on.forEach((_, i) => ((m.on[i] = 1), (m.look[i] = { n: 1, t: m.t })));
  m.den = { p: [6, 0, 6], t: m.t };
  let at = null, where, did = [], cpu = process.cpuUsage().user;
  for (let k = 0; k < 120; k++) { w.run(60); const D = w.did(1); if (at === null && D.some((d) => d.do === 'gulp' && d.n > 0)) (at = k + 1), (where = Math.hypot(w.at(1)[0] - 6, w.at(1)[2] - 6) < 4 ? '집' : '발치'); did.push(w.mind(1).doing?.what); }
  console.log('배고픔', hunger, '집의 마', n, '| 처음 먹은 분', at, where ?? '', '| 두 시간 뒤 배고픔', Math.round(w.mind(1).self.g.hunger), '남은 마', w.T.all().filter((o) => o.kind === '마' && !o.gone).length, '셈', Math.round((process.cpuUsage().user - cpu) / 1e5) / 10 + '초');
}
process.exit(0);
