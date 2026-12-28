// 하루-8: 불 곁에 가만히 선 사람의 옷에 언제 불이 붙고 언제 데나. node scenes/하루8/heat.mjs <가운데 거리,…> [바람] [불 kind] [초]
const R = new URL('../..', import.meta.url).pathname, [DS = '0.8,1.2,2', WIND = '0', KIND = '디딤나무', SEC = '900'] = process.argv.slice(2);
const { home } = await import(R + '/engine/test/home.js'), { man } = await import(R + '/engine/test/kit.js'), { ground } = await import(R + '/engine/test/kit4.js'), { steady } = await import(R + '/engine/test/skies.js'), { load } = await import(R + '/engine/0-land/load.js');
const { known: K, truth: B } = load('brook');
for (const d of DS.split(',').map(Number)) {
  const w = home([man(1, [0, 0, 0], { at: { pose: 'stand' }, clad: [{ kind: '옷' }], body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, cold: 40, gut: 0 } })], [{ kind: KIND, at: { p: [d, 0, 0] } }], { ground: { ...ground(), rain: '개울물' }, start: 6 * 3600, force: { 1: [[{ act: { do: 'rest' }, for: 1e6 }]] }, more: { kinds: Object.fromEntries(['마', '돌', '개울물', '나뭇가지', '디딤나무', '침대', '재', '옷', '흙'].map((k) => [k, K.kinds[k]])), truth: B.kinds, top: { sky: steady({ air: { day: 14, night: 8 }, ...(+WIND ? { wind: +WIND } : {}) }) } } });
  const me = w.k(1), T = w.own.things.read, t0 = w.own.time.read.now(), log = T.all().find((o) => o.kind === KIND).k;
  w.own.fire.do.light({ k: log, t: t0 });
  let lit = null, dead = null, first = null;
  const at = [];
  for (let t = 0; t < +SEC; t += 5) {
    w.run(5);
    const o = T.worn(me)[0], b = w.own.bodies.read.of(me);
    if (lit === null && o && w.own.fire.read.of(o.k)) lit = t + 5;
    const hurt = Object.values(b.wounds ?? {}).reduce((s, v) => s + v, 0);
    if (first === null && hurt > 1) first = t + 5;
    if ([15, 60, 120, 300, 600].includes(t + 5)) at.push(`${t + 5}초 옷 ${Math.round(o ? (o.s.heat ?? 0) : -1)}도 불 ${Math.round((w.own.fire.read.of(log)?.W ?? 0) / 1000)}kW 다침 ${Math.round(hurt)}`);
    if (!b.alive) { dead = t + 5; break; }
  }
  console.log(`가운데 ${d}m(겉 ${(d - 0.34).toFixed(2)}m) 바람 ${WIND}: 옷에 불 ${lit ?? '안 붙음'}${lit ? '초' : ''}, 처음 다침 ${first ?? '없음'}, 숨짐 ${dead ?? '아니다'} | ${at.join(' · ')}`);
}
