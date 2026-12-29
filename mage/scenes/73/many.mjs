// 검토 73 P: 조각 수. 막대 열을 한 더미(n 10)로 두나 낱낱(n 1 열)으로 두나 불의 세기가 같나. 그리고 못 타는 것이 섞인 몫을 조금씩 바꾸면 끊긴 데가 있나
const root = process.env.MAGE ?? decodeURIComponent(new URL('../..', import.meta.url).pathname).replace(/\/$/, ''), E = root + '/engine/';
const { yard, live } = await import(E + 'test/yard.js');
const r = (v, d = 2) => Math.round(v * 10 ** d) / 10 ** d, KINDS = { 막대: [{ mat: '나무', parts: [{ rod: [[0, 0.03, -0.2], [0, 0.03, 0.2]], r: 0.03 }] }, { rub: 0.6 }] };
for (const ash of [0, 0.2, 0.4, 0.55, 0.59, 0.61, 0.7, 0.9, 0.97, 0.99, 0.999]) {
  const w = live(yard('brook', { kinds: KINDS, air: { day: 20, night: 20, rain: 0 }, first: [{ kind: '막대', at: { p: [0, 0, 0] }, of: { 나무질: 1 - ash, 광물: ash } }] }), { plans: {} }), b = w.all('막대')[0], kg = w.T.kg(b.k);
  w.own.things.do.turn(b.k, { heat: 600 }); w.own.fire.do.light({ k: b.k, t: w.own.time.read.now(), W: 0 });
  let J = 0, m = 0, top = 0; for (; m < 600; m++) { w.run(60); const f = w.bench.from.burn.fires()[0]; if (!f) break; J += f.W * 60; top = Math.max(top, f.W); }
  const o = w.all('막대')[0]; console.log(`광물 ${ash}: ${m}분 가장 셀 때 ${Math.round(top)}W 낸 열/든 열 ${r(J / (kg * w.T.mix({ kind: '막대', s: {}, of: { 나무질: 1 - ash, 광물: ash } }).heat))} 남음 ${o ? r(w.T.kg(o.k)) + 'kg 탄 몫 ' + r(o.s.burnt ?? 0) : '-'} 재 ${r(w.all('재').reduce((s, q) => s + w.T.kg(q.k), 0), 3)}`);
}
