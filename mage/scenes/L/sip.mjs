// 물음 38: 물 한 모금(0.1kg)에 앓음 9(· 3)라고 잘못 아는 이가 다섯 · 스무 모금 뒤에 어떻게 아나. 바르게 아는 이는 그대로인가
//   node scenes/L/sip.mjs [엔진이 든 mage 폴더] [사이(분) …]
// 12-29 a47f44c9(앞) → 닫는 조건을 바꾼 뒤: 90분 사이 9로 앎 5모금 9.0 → 5.6 · 20모금 9.0 → 2.8, 3으로 앎 3.0 · 3.0 → 3.0 · 2.6, 바르게 앎 0.0 그대로. 10분 사이는 앞뒤가 같다(9로 앎 11모금 2.9, 22모금 1.7 → 1.8)
// 손에 든 물이 한 시간에 앓음 61을 준다는 앎(처음 기억의 닿기 줄)이 함께 탓을 받으면 모금의 앎만 볼 수 없어, 그 줄의 앓음은 지우고 본다
import fs from 'node:fs';

const M = process.argv[2] ?? new URL('../..', import.meta.url).pathname,
  GAPS = process.argv.slice(3).map(Number);
const { home } = await import(M + '/engine/test/home.js'), { man } = await import(M + '/engine/test/kit.js'), { ground } = await import(M + '/engine/test/kit4.js'), { load } = await import(M + '/engine/0-land/load.js'), { steady } = await import(M + '/engine/test/skies.js');
const RAW = fs.readFileSync(M + '/engine/test/lived.json'),
  { known: K, truth: B } = load('brook'),
  n = 0.1;
for (const gapMin of GAPS.length ? GAPS : [10, 90])
  for (const [nm, per] of [['9로 앎', 9], ['3으로 앎', 3], ['바르게 앎', 0]]) {
    const lived = JSON.parse(RAW),
      water = (r) => lived.look[r.b]?.like === '개울물';
    for (const r of lived.body) {
      if (r.do === 'gulp' && water(r)) {
        r.l = r.l.filter((x) => x.what !== 'sick');
        r.late = r.late.filter((x) => x.what !== 'sick');
        if (per) r.l.push({ what: 'sick', rate: (per / n) * r.n, for: 3600 });
      }
      if (r.gap === 0 && water(r)) for (const k of ['l', 'late']) if (r[k]) r[k] = r[k].filter((x) => x.what !== 'sick');
    }
    /* 쥐고 있으면 반 시간쯤에 손에서 놓치므로 모금마다 쥐었다 놓는다 */ const grip = { act: { do: 'join', how: 'grip', what: { p: [0.5, 0, 0], like: '양동이' }, n: 1 } },
      gulp = [grip, { act: { do: 'gulp', what: { hand: 0, in: '개울물' }, n } }, { act: { do: 'join', how: 'lay', what: { hand: 0 }, to: { p: [0.5, 0, 0] } } }, { act: { do: 'rest' }, for: gapMin * 60 - 10 }];
    const w = home([man(1, [0, 0, 0], { at: { pose: 'sit' }, clad: [{ kind: '옷' }], nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5 }, body: { hunger: 5, thirst: 70, tired: 5, sleepy: 5, gut: 0 } })], [{ kind: '양동이', at: { p: [0.5, 0, 0] } }, { kind: '개울물', n: 3, at: { in: 0 } }], { ground: { ...ground(), rain: '개울물' }, start: 9 * 3600, force: { 1: [...Array.from({ length: 20 }, () => gulp), [{ act: { do: 'rest' }, for: 7200 }]] }, more: { kinds: K.kinds, truth: B.kinds, known: { lived }, top: { sky: steady({ air: { day: 22, night: 20 } }) } } });
    const out = [],
      sips = () => w.did(1).filter((d) => d.do === 'gulp' && d.n > 0).length,
      tries = () => w.did(1).filter((d) => d.do === 'gulp').length,
      knows = () => ((e) => (e.length ? e.map(([, v]) => (v.sick * n).toFixed(1)).join('/') : '그대로'))(Object.entries(w.mind(1).know).filter(([q, v]) => q.startsWith('e ') && v.sick !== undefined));
    for (const k of [5, 20]) {
      for (let t = 0; sips() < k && tries() < 20 && t < 40 * 3600; t += 60) w.run(60);
      /* 마지막 모금을 돌아볼 때까지 */ w.run(4000);
      out.push(`${sips()}모금 뒤 ${knows()}`);
    }
    console.log(nm, '| 사이', gapMin + '분 |', out.join(' · '), '| 참 앓음', w.own.bodies.read.of(w.k(1)).sick.toFixed(1));
  }
