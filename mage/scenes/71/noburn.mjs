// 검토 71 P: 탈 것이 없는데 붙는 재질인 것이 진짜 길(곁의 불)로 붙나, 붙으면 꺼지나. MAGE=<P 의 mage 폴더> node scenes/71/noburn.mjs [분]
const root = process.env.MAGE ?? decodeURIComponent(new URL('../..', import.meta.url).pathname).replace(/\/$/, ''), E = root + '/engine/';
const { scene } = await import(E + 'test/kit4.js');
const kinds = { 돌가루토막: { mat: '나무', parts: [{ block: [0, 0.05, 0], h: [0.05, 0.05, 0.1] }] }, 밀랍덩이: { mat: '밀랍', parts: [{ block: [0, 0.05, 0], h: [0.05, 0.05, 0.05] }] } };
for (const [kind, of] of [['돌가루토막', { 광물: 1 }], ['돌가루토막', { 광물: 0.99, 셀룰로스: 0.01 }], ['밀랍덩이', { 밀랍: 1 }]]) {
  const w = scene([{ kind: '가지', at: { p: [0, 0, 0] } }, { kind: '가지', at: { p: [0.2, 0, 0] } }, { kind, at: { p: [0.1, 0.17, 0] } }], { sky: '맑음', light: [['가지', 0], ['가지', 1]], more: { kinds, truth: { [kind]: { of } } } }), L = [];
  for (const m of [5, 30, 120, 600, 1200]) { const t = m * 60 - (w.t0 ?? 0); w.run(t - (w.was ?? 0)); w.was = t; const o = w.find(kind); L.push(`${m}분 ${o ? `${w.T.kg(o.k).toFixed(2)}kg ${Math.round(o.s.heat ?? -1)}도 ${w.own.fire.read.of(o.k) ? '붙어 있음' : ''}` : '없음'}`); }
  console.log(kind, JSON.stringify(of), L.join(' | '), '불', w.fires().length);
}
