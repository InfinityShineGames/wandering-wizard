// 물음 38의 알맹이 셈: 한 모금에 앓음 b 로 아는 이(참은 tr)가 모금마다 어떻게 고치나. credit 만 부르고 묶음을 닫는 법만 바꿔 본다
//   node scenes/L/kern.mjs [엔진이 든 mage 폴더]
//   span 한 시간이면 닫는다(앞 판) · amb 한 시간이 지나도 내다본 것이 느낀 칸 밖인데 놀랄 만큼은 아니면 더 쌓는다(지금) · felt 느낀 칸이 바뀌거나 놀랄 때만 닫는다(안 씀: 아무 일 없던 것이 겪은 것으로 안 적힌다)
// 버린 것 둘: 느낀 칸 밖으로 벗어난 만큼만 어긋난 것으로 치기(held)와 지금 얼마쯤인 줄 여기는 값을 다음 묶음으로 넘기기(at). 앞 판보다 낫지 않았다(9로 앎 90분 사이 다섯 모금 8.09 → 8.22)
const M = process.argv[2] ?? new URL('../..', import.meta.url).pathname;
const { credit } = await import(M + '/engine/2-mind/credit.js'), { feel, DULL } = await import(M + '/engine/0-kernel/gist.js');
const SPAN = 1;
const run = (rule, b0, tr, gapH, sips, idle = [0, 0], held = 30) => {
  let b = b0, n, one = 1, sick = 0, start = 0, x = 0, t0 = 0;
  const out = [];
  for (let i = 1; i <= sips; i++) {
    const tt = i * gapH + Math.min(gapH, 1.01) * 0.999;
    sick = Math.min(100, sick + tr);
    x += 1;
    const now = feel(sick),
      c = credit([{ key: 'e', x, b: { sick: b }, one, ...(n === undefined ? { held, n: {} } : { n: { sick: n } }) }], { sick: start }, { sick: now }, { h: tt - t0, idle: { sick: idle }, doubt: 0.6 }),
      fits = Math.abs(start + b * x - now) <= DULL,
      close = c.shock || (rule === 'felt' ? tt - t0 >= SPAN && now !== feel(start) : rule === 'amb' ? tt - t0 >= SPAN && fits : tt - t0 >= SPAN);
    if (close) {
      for (const [, , v] of c.know) b = v;
      [n, one, start, x, t0] = [c.seen.e.n.sick, c.seen.e.one, now, 0, tt];
    }
    out.push(b);
  }
  return out;
};
const f = (v) => v.toFixed(2);
for (const [b0, tr] of [[9, 0], [3, 0], [9, 9], [0, 9], [0, 3], [5, 3]])
  for (const gap of [1 / 6, 1.5]) {
    console.log(`앎 ${b0} 참 ${tr} 사이 ${gap < 1 ? '10분' : '90분'}`);
    for (const rule of ['span', 'amb', 'felt']) ((o) => console.log('   ', rule.padEnd(5), '5모금', f(o[4]), '· 20모금', f(o[19])))(run(rule, b0, tr, gap, 20));
  }
