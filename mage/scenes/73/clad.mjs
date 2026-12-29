// 검토 73 L: 입은 것과 탓. MAGE=<mage 폴더> node scenes/73/clad.mjs [이름]
const root = process.env.MAGE ?? decodeURIComponent(new URL('../..', import.meta.url).pathname).replace(/\/$/, ''), E = root + '/engine/';
const { man } = await import(E + 'test/kit.js');
const { ground } = await import(E + 'test/kit4.js');
const { home } = await import(E + 'test/home.js');
const { steady } = await import(E + 'test/skies.js');
const { load } = await import(E + '0-land/load.js');
const fs = await import('node:fs');
const { known: K, truth: B } = load('brook'), RAW = fs.readFileSync(E + 'test/lived.json');
const only = process.argv[2] ?? '', r = (v, d = 1) => (typeof v === 'number' ? Math.round(v * 10 ** d) / 10 ** d : v);
const say = (n, f) => { if (only && !n.startsWith(only)) return; const t0 = Date.now(); try { console.log(`[${n}]`, f(), `(${((Date.now() - t0) / 1000).toFixed(1)}초)`); } catch (e) { console.log(`[${n}] 선다:`, e.stack.slice(0, 400)); } };
const sits = ({ sky = {}, first = [], clad = ['옷'], back = [], body = {}, h = 12, lit = [], mut = () => {}, pose = 'stand', nature = {}, does } = {}) => {
  const lived = JSON.parse(RAW); mut(lived);
  const w = home([man(1, [0, 0, 0], { at: { pose }, clad: clad.map((kind) => ({ kind })), nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5, ...nature }, body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0, ...body } })], first, { ground: { ...ground(), rain: '개울물' }, start: h * 3600, force: does ? { 1: [does] } : {}, more: { kinds: { ...Object.fromEntries(['마', '돌', '개울물', '나뭇가지', '디딤나무', '재', '옷', '흙'].map((k) => [k, K.kinds[k]])), 도롱이: { ...K.kinds.옷, mat: '마른풀' }, 이상한것: { mat: '돌', parts: [{ block: [0, 0.1, 0], h: [0.1, 0.1, 0.1] }] } }, truth: { ...B.kinds, 도롱이: B.kinds.옷 }, known: { lived }, top: { sky: steady(sky) } } });
  for (const kind of lit) for (const q of w.T.all().filter((q) => q.kind === kind)) w.own.fire.do.light({ k: q.k, t: w.own.time.read.now() });
  return w;
};
const state = (w) => { const b = w.own.bodies.read.of(w.k(1)); return `입은 것 ${w.T.worn(w.k(1)).map((o) => o.kind + (w.own.fire.read.of(o.k) ? '(불)' : '')).join('·') || '없음'} 상처 ${JSON.stringify(Object.fromEntries(Object.entries(b.wounds).map(([k, v]) => [k, r(v)])))}${b.alive ? '' : ' 숨짐'} 추위 ${r(b.g.cold)} 더위 ${r(b.g.heat)} | ${w.did(1).map((d) => d.do + (d.how ? ':' + d.how : '') + (d.act.pose ? ':' + d.act.pose : '') + (d.no ? '(안됨)' : '')).slice(0, 14).join(' ')}`; };
const look = JSON.parse(RAW).look, lits = look.flatMap((q, i) => (q.like === '옷' && q.lit ? [i] : []));
const tame = (l) => { for (const x of l.body) if (lits.includes(x.b)) { x.l = x.l.filter((q) => !['hurt', 'sick'].includes(q.what)); delete x.dead; } };
const blank = (l) => { l.body = l.body.filter((x) => !(lits.includes(x.b) && (x.worn || x.gap === 0))); };
// 숨은 「불붙으면 벗는다」가 있나: 앎만 바꾼다
say('벗기 앎 그대로', () => { const w = sits({ lit: ['옷'] }); w.run(120); return state(w); });
say('벗기 안 다친다고 앎', () => { const w = sits({ lit: ['옷'], mut: tame }); w.run(40); const a = state(w); w.run(80); return a + ' || ' + state(w); });
say('벗기 겪은 줄이 없음', () => { const w = sits({ lit: ['옷'], mut: blank }); w.run(40); const a = state(w); w.run(80); return a + ' || ' + state(w); });
say('벗기 처음 보는 도롱이', () => { const w = sits({ clad: ['도롱이'], lit: ['도롱이'] }); w.run(120); return state(w); });
say('벗기 둘 가운데 하나만 탐', () => { const w = sits({ clad: ['옷', '도롱이'], lit: ['도롱이'] }); w.run(60); return state(w); });
say('벗기 추운 밤', () => { const w = sits({ lit: ['옷'], h: 23, sky: { air: { day: -5, night: -12 } }, body: { cold: 60 } }); w.run(120); return state(w); });
// 거꾸로: 더운 낮. 맨몸 곁의 옷 · 입은 사람
say('더운 낮 맨몸', () => { const w = sits({ clad: [], first: [{ kind: '옷', at: { p: [1.2, 0, 0.5] } }], sky: { air: { day: 38, night: 30 } }, h: 13, body: { heat: 40 } }); w.run(900); return state(w); });
say('더운 낮 입은 이', () => { const w = sits({ sky: { air: { day: 38, night: 30 } }, h: 13 }); w.run(1800); return state(w); });
// 탓: 아는 불에 데면서 곁에 처음 보는 것이 있다. 그것을 불만큼 무서워하게 되나
for (const odd of [0, 1]) say('탓 ' + (odd ? '곁에 처음 보는 돌' : '불만'), () => { const w = sits({ h: 12, first: [{ kind: '나뭇가지', at: { p: [0.5, 0, 0.4] } }, ...(odd ? [{ kind: '이상한것', at: { p: [-0.9, 0, 0.3] } }] : [])], lit: ['나뭇가지'], does: [{ act: { do: 'pose', pose: 'sit', at: [0.5, 0.16, 0.4] } }, { act: { do: 'rest' }, for: 15 }] }); w.run(120); const k = w.mind(1).know, L = Object.entries(k).filter(([, v]) => Math.abs(v.hurt ?? 0) > 1).map(([q, v]) => `${q}: ${r(v.hurt)}`); return `${state(w)} || 다침을 그 탓으로 ${L.join(', ')}`; });

// 벗은 때와 다친 때를 두 초마다. 앎만 바꾼 짝 셋 · 둘 겹쳐 입은 이
for (const [n, o] of [['앎 그대로', {}], ['안 다친다고 앎', { mut: tame }], ['겪은 줄 없음', { mut: blank }], ['추운 밤', { h: 23, sky: { air: { day: -5, night: -12 } }, body: { cold: 60 } }], ['옷과 도롱이 가운데 도롱이가 탐', { clad: ['옷', '도롱이'], lit: ['도롱이'] }], ['도롱이와 옷 가운데 옷이 탐', { clad: ['도롱이', '옷'], lit: ['옷'] }]]) say('때 ' + n, () => { const w = sits({ lit: ['옷'], ...o }), b = () => w.own.bodies.read.of(w.k(1)), L = []; let was = ''; for (let t = 2; t <= 240; t += 2) { w.run(2); const W = w.T.worn(w.k(1)), hot = W.filter((x) => w.own.fire.read.of(x.k)), z = `입은 ${W.length}(타는 ${hot.length}${hot[0] ? ' ' + Math.round(hot[0].s.heat / 100) * 100 + '도' : ''}) 상처 ${Math.round(Object.values(b().wounds).reduce((s, v) => s + v, 0) / 10) * 10}`; if (z !== was) L.push(`${t}초 ${z}`); was = z; } return L.slice(0, 16).join(' → ') + (b().alive ? '' : ' 숨짐') + ' | ' + w.did(1).map((d) => d.do + (d.how ? ':' + d.how : '') + (d.act.pose ? ':' + d.act.pose : '')).slice(0, 10).join(' '); });

