// 검토 70: 볼일. 배 속이 이만큼 찼을 때 언제 보나. 아무것도 없는데 헛되이 본 뒤에는
// node scenes/70/full.mjs [엔진이 든 mage 폴더]
const R = process.argv[2] ?? new URL('../..', import.meta.url).pathname;
const { yard, g, know } = await import(R + '/scenes/tmp/kit.mjs');
for (const gut of [15, 40, 70, 95]) for (const thirst of [0]) {
  const t0 = Date.now(), w = yard({ H: 1.5, h: 9, who: { body: { hunger: 2, thirst, tired: 1, sleepy: 10, gut } } });
  const D = w.did(1), i = D.findIndex((x) => x.do === 'part');
  const drops = D.filter((x) => x.do === 'part').length, sec = D.slice(0, Math.max(0, i)).reduce((s, x) => s + (x.sec ?? 0), 0);
  console.log(`배 속 ${gut}: 볼일 ${drops}번${i >= 0 ? `, 처음은 ${Math.round(sec / 60)}분 뒤` : ''} · 끝 느낌 full ${g(w).full} thirst ${g(w).thirst} · ${Math.round((Date.now() - t0) / 1000)}초 걸림`);
}
