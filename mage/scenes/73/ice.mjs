// 검토 73 P: 언 것. 삼킨 얼음의 열, 언 물을 마시고 쏟기. MAGE=<mage 폴더> node scenes/73/ice.mjs [이름]
const root = process.env.MAGE ?? decodeURIComponent(new URL('../..', import.meta.url).pathname).replace(/\/$/, ''), E = root + '/engine/';
const { man, rest, gulp } = await import(E + 'test/kit.js');
const { scene } = await import(E + 'test/kit4.js');
const { steady } = await import(E + 'test/skies.js');
const only = process.argv[2] ?? '', r = (v, d = 1) => (typeof v === 'number' ? Math.round(v * 10 ** d) / 10 ** d : v);
const say = (n, f) => { if (only && !n.startsWith(only)) return; try { console.log(`[${n}]`, f()); } catch (e) { console.log(`[${n}] 선다:`, e.stack.slice(0, 400)); } };
const cold = (s, n, pour) => {
  const w = scene([{ kind: '그릇', at: { p: [0.4, 0, 0.3] } }, { kind: '물', n, at: { in: 0 } }], { people: [man(1, [0, 0, 0], { clad: [{ kind: '옷' }], body: { hunger: 20, thirst: 60, tired: 5, sleepy: 5, gut: 0 } })], plans: { 1: [[...(n && !pour ? [gulp({ p: [0.4, 0.02, 0.3], like: '물' }, n)] : []), rest(1e7)]] }, more: { top: { first: [{}, { s }], sky: steady({ air: { day: 10, night: 10 } }) } } });
  const k = w.k(1); w.run(60); const inside = w.T.gut(k).map((o) => [o.kind, r(o.n, 2), r(o.s.heat), Math.round(o.s.thaw ?? 0)]);
  w.run(1740); const b = w.own.bodies.read.of(k); return `한 분 뒤 배 속 ${JSON.stringify(inside)} → 30분 뒤 배 속 ${JSON.stringify(w.T.gut(k).map((o) => [o.kind, r(o.n, 2), r(o.s.heat), Math.round(o.s.thaw ?? 0)]))} 추위 ${r(b.g.cold)} 목마름 ${r(b.g.thirst)} 한 일 ${JSON.stringify((w.log[1].flatMap((v) => v.did ?? [])).map((d) => [d.do, d.n, d.no]))}`;
};
say('안 마심', () => cold({ heat: 0 }, 0.4, 1));
say('0도 물 0.4kg', () => cold({ heat: 0 }, 0.4));
say('0도 얼음 0.4kg', () => cold({ heat: 0, thaw: -334000 }, 0.4));
say('-20도 얼음 0.4kg', () => cold({ heat: -20, thaw: -334000 }, 0.4));
// 언 물을 쏟으면
say('쏟은 얼음', () => { const w = scene([], { more: { top: { sky: steady({ air: { day: -5, night: -5 } }) } } }); w.bench.sub.submit([['things.gain', { kind: '물', n: 2, s: { heat: -5, thaw: -334000 } }, { p: [0, 0.5, 0] }, '하늘이 내림']], 0); w.run(60); const a = w.T.all().filter((o) => o.kind === '물').map((o) => [r(o.n, 2), r(o.s.heat), o.at.p?.map((v) => r(v, 2))]); return JSON.stringify(a) + ` 어긋난 무게 ${w.even()}`; });
