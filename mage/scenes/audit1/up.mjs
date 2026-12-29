// 감사 1229a. 일어나는 몸 위에 무엇이든. node up.mjs <묶음 …>
import { live, box, man, body, submit, all, now, B, K } from '../laws/경우/lib.mjs';
const { rest, pose } = await import('../../engine/test/kit.js');
const f2 = (v) => +v.toFixed(2);
const WHO = { 어른: { tall: 1.7, kg: 63, strong: 12 }, 거인: { tall: 3.4, kg: 504, strong: 48 }, 아이: { tall: 1.1, kg: 18, strong: 5 }, 앓는이: { tall: 1.7, kg: 63, strong: 12, sick: 70 } };
const HIGH = { lie: () => 0.281, sit: (h) => 0.52 * h + 0.001, crawl: () => 0.401, kneel: (h) => 0.7 * h + 0.001 };
// things: [{ kind, at, … }], top 얹을 것의 자리는 y 를 몸 위에서 잰다
export const up = ({ who = '어른', from = 'lie', to = 'stand', on, more = [], kinds = {}, truth = {}, S = [], tie, at0 = [0, 0, 0], people = [], plans = {}, pre, sec = 14, key = 1, dir = [0, 1], twice = 1, track, trace } = {}) => {
  const q = { ...WHO[who] }, sick = q.sick; delete q.sick;
  const h = HIGH[from](q.tall), first = [...(on ? [].concat(on).map((o) => ({ kind: o.kind, at: { p: [o.p?.[0] ?? 0, at0[1] + h + (o.p?.[1] ?? 0), o.p?.[2] ?? 0], ...(o.q ? { q: o.q } : {}) } })) : []), ...more];
  const w = live(first, { S, kinds, truth, people: [man(key, at0, { ...q, dir, body: { ...body, ...(sick ? { sick } : {}) }, at: { pose: from } }), ...people], plans: { [key]: [...Array.from({ length: twice + 1 }, () => [rest(2), pose(to)]), [rest(999)]], ...plans } });
  const me = w.k(key);
  tie?.(w); pre?.(w, me);
  const T = track ?? (on ? [].concat(on)[0].kind : more[0]?.kind), L = [], A = all(w, T)[0] ?? null, p0 = A && w.T.at(A.k, 0).p, n0 = all(w, T).length, kg0 = w.T.all().reduce((s, o) => s + (o.at.in === undefined ? w.T.kg(o.k) : w.T.kg(o.k)), 0), j0 = w.own.joins.read.all().length;
  let hi = 0; const see = [];
  for (let i = 0; i < sec; i++) { w.run(1); for (const o of all(w, T)) hi = Math.max(hi, w.T.at(o.k, now(w)).p[1]); if (trace) see.push(`${i + 1}초 ${w.T.pose(me)} ` + all(w, T).map((o) => w.T.at(o.k, now(w)).p.map(f2).join(',')).join(' / ')); }
  if (trace) console.log(see.join('\n'));
  const E = all(w, T), P = E.map((o) => w.T.at(o.k, now(w))), b = w.own.bodies.read.of(me);
  return { 자세: w.T.pose(me), 조각: E.length === n0 ? n0 : `${n0}->${E.length}`, 간데: P[0] && p0 ? P[0].p.map((v, i) => f2(v - p0[i])).join(',') : '', 가장높이: f2(hi), 이음: `${j0}->${w.own.joins.read.all().length}`, 무게차: f2(w.T.all().reduce((s, o) => s + w.T.kg(o.k), 0) - kg0), 상처: Object.fromEntries(Object.entries(b.wounds).map(([a, v]) => [a, Math.round(v)])), 느낌: b.felt.map((x) => x.what + (x.n ? ':' + Math.round(x.n) : '')).join(' '), w };
};
export const say = (n, r) => { const { w, ...x } = r; console.log(n, '|', x.자세, '| 조각', x.조각, '| 간 데', x.간데, '| 높이', x.가장높이, '| 이음', x.이음, '| 무게차', x.무게차, '|', JSON.stringify(x.상처), x.느낌, x.또 ?? ''); };
const nail = (th, firm = 1, kind = '판자', X = 0.9, by = { fit: 1 }) => (w) => { const P = all(w, kind)[0], y = w.T.at(P.k, 0).p[1]; all(w, '말뚝').forEach((m, i) => submit(w, [['joins.tie', { a: P.k, pa: [i ? X : -X, th / 2, 0], b: m.k, pb: [0, y + th / 2, 0], by, firm }]])); };
const POST = { 말뚝: { mat: '나무', parts: [{ rod: [[0, -0.8, 0], [0, 2, 0]], r: 0.06 }] } }, posts = (X = 0.9, n = 2) => [-X, X].slice(0, n).map((x) => ({ kind: '말뚝', at: { p: [x, 0, 0] } }));
const BOARD = (th, x = {}) => ({ 판자: box('나무', [1, th / 2, 0.15], x), ...POST });
const door = { 문짝: { mat: '나무', parts: [{ block: [0, 0.02, 0], h: [0.45, 0.02, 0.95] }] } };
const G = {
  // 1. 얹힌 것 여러 가지
  얹힘: () => {
    for (const who of ['어른', '아이', '거인']) for (const [n, m, h] of [['돌판 12kg', '돌', [0.4, 0.01, 0.15]], ['돌판 30kg', '돌', [0.5, 0.01, 0.3]], ['돌판 60kg', '돌', [0.5, 0.02, 0.3]], ['돌판 300kg', '돌', [0.5, 0.1, 0.3]], ['쇠판 30kg', '쇠', [0.4, 0.004, 0.3]]]) say(`${who} · ${n}`, up({ who, on: { kind: '판', p: [0, 0, 0] }, kinds: { 판: box(m, h) } }));
  },
  자세: () => {
    for (const from of ['lie', 'sit', 'crawl', 'kneel']) for (const [who, kg] of [['어른', 20], ['어른', 60], ['아이', 5], ['아이', 20]]) say(`${who} ${from} · 돌 ${kg}kg`, up({ who, from, on: { kind: '판' }, kinds: { 판: box('돌', [0.25, kg / 2500 / 8 / 0.0625, 0.25]) } }));
    say('어른 누움→앉기 · 돌 20kg', up({ to: 'sit', on: { kind: '판' }, kinds: { 판: box('돌', [0.25, 20 / 2500 / 8 / 0.0625, 0.25]) } }));
    say('어른 누움→앉기 · 돌 60kg', up({ to: 'sit', on: { kind: '판' }, kinds: { 판: box('돌', [0.25, 60 / 2500 / 8 / 0.0625, 0.25]) } }));
    say('어른 누움→엎드리기 · 돌 20kg', up({ to: 'crawl', on: { kind: '판' }, kinds: { 판: box('돌', [0.25, 20 / 2500 / 8 / 0.0625, 0.25]) } }));
  },
  // 못 박은 널: 두께를 잇달아
  두께: () => { for (const [who, L] of [['거인', [0.01, 0.018, 0.02, 0.022, 0.025, 0.03, 0.04]], ['어른', [0.006, 0.009, 0.0105, 0.012, 0.015, 0.02]], ['아이', [0.004, 0.006, 0.0075, 0.01]]]) for (const th of L) say(`${who} · 못 박은 널 ${1000 * th}mm`, up({ who, on: { kind: '판자' }, more: posts(), kinds: BOARD(th), tie: nail(th) })); },
  // 안 적힌 것: 이름 · 번호 · 조각 수 · 재질 같고 이름 다름
  안적힘: () => {
    const two = (th) => ({ 판자: { mat: '나무', parts: [{ block: [-0.5, th / 2, 0], h: [0.5, th / 2, 0.15] }, { block: [0.5, th / 2, 0], h: [0.5, th / 2, 0.15] }] }, ...POST });
    const across = (th) => ({ 판자: { mat: '나무', parts: [{ block: [0, th / 2, -0.075], h: [1, th / 2, 0.075] }, { block: [0, th / 2, 0.075], h: [1, th / 2, 0.075] }] }, ...POST });
    for (const [n, k] of [['한 조각', BOARD(0.02)], ['길이로 둘(1m씩)', two(0.02)], ['너비로 둘', across(0.02)]]) say(`거인 · 못 박은 20mm · ${n}`, up({ who: '거인', on: { kind: '판자' }, more: posts(), kinds: k, tie: nail(0.02) }));
    say('거인 · 번호 77 · 20mm', up({ who: '거인', key: 77, on: { kind: '판자' }, more: posts(), kinds: BOARD(0.02), tie: nail(0.02) }));
    say('거인 · 이름만 침대널 · 20mm', up({ who: '거인', on: { kind: '침대널' }, more: posts(), kinds: { 침대널: BOARD(0.02).판자, ...POST }, tie: nail(0.02, 1, '침대널') }));
    say('거인 · 옆을 보고 누움 · 20mm', up({ who: '거인', dir: [0, -1], on: { kind: '판자' }, more: posts(), kinds: BOARD(0.02), tie: nail(0.02) }));
  },
  // 이음의 세기와 수, 널의 처지
  이음: () => {
    for (const firm of [0.003, 0.01, 0.02, 0.05, 0.1, 0.3]) say(`어른 · 못 세기 ${firm} · 40mm`, up({ on: { kind: '판자' }, more: posts(), kinds: BOARD(0.04), tie: nail(0.04, firm) }));
    say('어른 · 못 하나 · 40mm', up({ on: { kind: '판자' }, more: posts(0.9, 1), kinds: BOARD(0.04), tie: nail(0.04) }));
    say('거인 · 못 하나 · 40mm', up({ who: '거인', on: { kind: '판자' }, more: posts(0.9, 1), kinds: BOARD(0.04), tie: nail(0.04) }));
    for (const [n, s] of [['마름', {}], ['젖음', { wet: 1 }], ['반 벰', { work: { 'cut:0:0': 0 } }], ['반 탐', { burnt: 0.5 }]]) say(`어른 · 못 박은 12mm · ${n}`, up({ on: { kind: '판자' }, more: posts(), kinds: BOARD(0.012), S: [s], tie: nail(0.012) }));
  },
  // 넣은 적 없는 장면
  낯선: () => {
    const bed = { 상자침대: { mat: '나무', parts: [{ block: [0, 0.45, 0], h: [0.5, 0.02, 1] }, ...[[-0.46, -0.95], [0.46, -0.95], [-0.46, 0.95], [0.46, 0.95]].map(([x, z]) => ({ rod: [[x, 0, z], [x, 0.43, z]], r: 0.03 }))] }, 무거운침대: { mat: '돌', parts: [{ block: [0, 0.45, 0], h: [0.5, 0.04, 1] }, ...[[-0.46, -0.95], [0.46, -0.95], [-0.46, 0.95], [0.46, 0.95]].map(([x, z]) => ({ rod: [[x, 0, z], [x, 0.41, z]], r: 0.05 }))] } };
    for (const who of ['어른', '아이', '거인']) say(`${who} · 침대(26kg) 밑`, up({ who, more: [{ kind: '상자침대', at: { p: [0, 0, 0] } }], kinds: bed }));
    say('어른 · 돌침대(400kg) 밑', up({ more: [{ kind: '무거운침대', at: { p: [0, 0, 0] } }], kinds: bed }));
    say('어른 · 침대 밑 · 침대 위에 달걀', ((r) => ({ ...r, 또: '달걀 ' + all(r.w, '달걀').map((o) => r.w.T.at(o.k, now(r.w)).p.map(f2).join(',')).join('|') }))(up({ more: [{ kind: '상자침대', at: { p: [0, 0, 0] } }, { kind: '달걀', at: { p: [0.2, 0.47, 0.3] } }], kinds: bed })));
  },
  굴: () => {
    const cave = (y, mat = '돌', th = 0.2) => ({ 굴: { mat, parts: [{ block: [0, y + th, 0], h: [1.2, th, 1.4] }, { block: [-1.1, y / 2, 0], h: [0.1, y / 2, 1.4] }, { block: [1.1, y / 2, 0], h: [0.1, y / 2, 1.4] }] } });
    for (const y of [0.5, 0.8, 1, 1.2, 1.6, 1.72, 2]) for (const to of ['sit', 'stand']) say(`어른 · 천장 ${y}m 굴 · ${to}`, up({ to, more: [{ kind: '굴', at: { p: [0, 0, 0] } }], kinds: cave(y) }));
    say('거인 · 천장 1.6m 얇은 나무굴 · stand', up({ who: '거인', more: [{ kind: '굴', at: { p: [0, 0, 0] } }], kinds: cave(1.6, '나무', 0.01) }));
  },
  겹침: () => {
    const B2 = (kg, pose0 = 'lie') => man(2, [0, 0.285, 0], { ...(kg === 18 ? { tall: 1.1, kg: 18 } : kg === 5 ? { tall: 0.6, kg: 5 } : { tall: 1.7, kg }), body, dir: [0, 1], at: { pose: pose0 } });
    for (const [who, kg] of [['어른', 5], ['어른', 18], ['어른', 63], ['거인', 18], ['거인', 63]]) { const r = up({ who, people: [B2(kg)], plans: { 2: [[rest(999)]] } }), k = r.w.k(2); say(`${who} 밑 · 위에 ${kg}kg 산 이`, { ...r, 또: `위의 이 ${r.w.T.pose(k)} ${r.w.T.at(k, now(r.w)).p.map(f2).join(',')} 상처 ${JSON.stringify(r.w.own.bodies.read.of(k).wounds)}` }); }
    for (const kg of [18, 63]) { const r = up({ people: [B2(kg)], plans: { 2: [[rest(999)]] }, pre: (w) => submit(w, [['bodies.die', w.k(2), now(w), 'x']]) }), k = r.w.k(2); say(`어른 밑 · 위에 ${kg}kg 숨진 이`, { ...r, 또: `위의 이 ${r.w.T.pose(k)} ${r.w.T.at(k, now(r.w)).p.map(f2).join(',')}` }); }
    say('어른 밑 · 같은 무게 18kg 살 덩이(물건)', up({ on: { kind: '살덩이' }, kinds: { 살덩이: { mat: '살', parts: [{ rod: [[0, 0.14, -0.55], [0, 0.14, 0.55]], r: 0.14, fill: 18 / 67.7 }] } } }));
  },
  몸: () => {
    for (const who of ['어른', '앓는이']) for (const kg of [8, 15, 30]) say(`${who} · 돌 ${kg}kg`, up({ who, on: { kind: '판' }, kinds: { 판: box('돌', [0.25, kg / 2500 / 8 / 0.0625, 0.25]) } }));
    for (const kg of [5, 25, 35]) say(`어른 · 등짐 ${kg}kg + 돌 12kg`, up({ on: { kind: '판' }, kinds: { 판: box('돌', [0.25, 12 / 2500 / 8 / 0.0625, 0.25]), 짐: box('돌', [0.1, kg / 2500 / 8 / 0.02, 0.2]) }, more: [{ kind: '짐', at: { p: [5, 0, 5] } }], pre: (w, me) => { const o = all(w, '짐')[0]; submit(w, [['things.move', o.k, 1, o.at, { back: me }]]); } }));
    for (const kg of [35, 45]) say(`어른 · 등짐 ${kg}kg만`, up({ track: '짐', kinds: { 짐: box('돌', [0.1, kg / 2500 / 8 / 0.02, 0.2]) }, more: [{ kind: '짐', at: { p: [5, 0, 5] } }], pre: (w, me) => { const o = all(w, '짐')[0]; submit(w, [['things.move', o.k, 1, o.at, { back: me }]]); } }));
  },
  // 같은 무게를 하나로, 쌓아서, 나란히
  여럿: () => {
    const kg = (m, w, d) => m / 2500 / 8 / (w * d);
    say('어른 · 돌판 하나 30kg', up({ on: { kind: '판' }, kinds: { 판: box('돌', [0.4, kg(30, 0.4, 0.3), 0.3]) } }));
    const h = kg(3, 0.4, 0.3);
    say('어른 · 3kg 열 장 쌓음', up({ on: Array.from({ length: 10 }, (_, i) => ({ kind: '판', p: [0, i * 2 * h, 0] })), kinds: { 판: box('돌', [0.4, h, 0.3]) } }));
    say('어른 · 10kg 셋 나란히', up({ on: [-0.45, 0, 0.45].map((z) => ({ kind: '판', p: [0, 0, z] })), kinds: { 판: box('돌', [0.4, kg(10, 0.4, 0.2), 0.2]) } }));
    say('어른 · 38kg 하나', up({ on: { kind: '판' }, kinds: { 판: box('돌', [0.4, kg(38, 0.4, 0.3), 0.3]) } }));
    say('어른 · 19kg 둘 나란히', up({ on: [-0.32, 0.32].map((z) => ({ kind: '판', p: [0, 0, z] })), kinds: { 판: box('돌', [0.4, kg(19, 0.4, 0.3), 0.3]) } }));
    say('어른 · 44kg 하나', up({ on: { kind: '판' }, kinds: { 판: box('돌', [0.4, kg(44, 0.4, 0.3), 0.3]) } }));
  },
  그밖: () => {
    // 물 든 통, 문짝(한쪽이 돌쩌귀), 기댄 널, 짚더미
    const pail = { 물통이: { mat: '나무', holds: 30, opens: 1, parts: K.kinds.양동이.parts } };
    for (const L of [0, 5]) { const r = up({ on: { kind: '양동이' }, S: [{}], pre: (w) => L && submit(w, [['things.gain', { kind: '물', n: L }, { in: all(w, '양동이')[0].k }, '처음']]) }); say(`어른 · 양동이 물 ${L}kg`, { ...r, 또: `물 ${all(r.w, '물').map((o) => `${o.n.toFixed(2)}@${o.at.in !== undefined ? '통' : '밖'}`).join(' ')}` }); }
    const hinge = (firm) => (w) => { const P = all(w, '문짝')[0], m = all(w, '말뚝'); m.forEach((x, i) => submit(w, [['joins.tie', { a: P.k, pa: [-0.45, 0.02, i ? 0.7 : -0.7], b: x.k, pb: [0, 0.301, 0], by: { fit: 1 }, firm }]])); };
    const mk = [-0.7, 0.7].map((z) => ({ kind: '말뚝', at: { p: [-0.51, 0, z] } }));
    for (const firm of [1, 0.1, 0.02]) say(`어른 · 한쪽 옆을 박은 문짝(38kg) 세기 ${firm}`, up({ on: { kind: '문짝' }, more: mk, kinds: { ...door, ...POST }, tie: hinge(firm) }));
    say('어른 · 안 박은 문짝', up({ on: { kind: '문짝' }, kinds: door }));
    // 벽에 비스듬히 기댄 널 밑
    const wall = { 돌벽: box('돌', [0.1, 1, 1.5]), 긴널: { mat: '나무', parts: [{ block: [0, 0, 0], h: [0.9, 0.02, 0.6] }] }, 긴돌: { mat: '돌', parts: [{ block: [0, 0, 0], h: [0.9, 0.04, 0.6] }] } }, a = -0.8;
    for (const kind of ['긴널', '긴돌']) for (const x of [0, -0.25]) say(`어른 · 벽에 기댄 ${kind} 밑 (x ${x})`, up({ at0: [x, 0, 0], more: [{ kind, at: { p: [0.02, 0.9 * Math.sin(0.8) + (kind === '긴돌' ? 0.04 : 0.02) * Math.cos(0.8), 0], q: [0, 0, Math.sin(a / 2), Math.cos(a / 2)] } }, { kind: '돌벽', at: { p: [-0.9 * Math.cos(0.8) - 0.1 - (kind === '긴돌' ? 0.035 : 0.02), 0, 0] } }], kinds: wall }));
  },
};
if (process.argv[1].endsWith('/up.mjs')) for (const n of process.argv.slice(2)) { const t = Date.now(); try { G[n](); } catch (e) { console.log(n, '못 돌림', (e.stack ?? String(e)).slice(0, 400)); } console.log(`-- ${n} ${((Date.now() - t) / 1000).toFixed(1)}초`); }
