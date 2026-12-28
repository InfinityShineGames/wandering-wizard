// 장면들. node scenes/people/run.mjs [낱말 | 흔들기 | 빼기]. ok 는 「사람이라면」이고, 만든 사람의 판단이다
import { man, thing, pick, options, care, V1, V2, V3, V4, V5, mem, load, owe, living, u, walk, d, soft, cl, H } from './model.mjs';
const R = (use, cr, days, did) => ({ use, care: cr, days, ways: { did } }),
  kin = (days = 3000) => R(0.4, [1, 1, 1, 1, 1, 1], days, [8, 1]), mate = R(0.1, [0.5, 0.5], 60, [3, 1]), foe = R(-0.6, [-1, -1, -1], 20, [0, 3]);
const know = (m, f, e) => (m.M.set(f.id, structuredClone(e)), m);
const water = (p, o) => thing({ key: '샘', p, e: { thirst: 34 }, inf: 1, n: 1, sec: 0.2, ...o }), bread = (p, o) => thing({ key: '빵', p, e: { hunger: 40 }, sec: 2, ...o }), far = (p) => thing({ key: '밭', p, e: { hunger: 27 }, inf: 1, sec: 25 });
const me = (o) => man({ tag: '나', ...o });
const is = (...w) => (r) => w.some((x) => r.name.startsWith(x));
const not = (...w) => (r) => !w.some((x) => r.name.startsWith(x));
export const SC = [];
const sc = (name, want, ok, f) => SC.push({ name, want, ok, f });
// 1. 떨며 자는 아이와 이불
const kid = (o) => man({ tag: '아이', kg: 18, go: 0.6, awake: 0, ...o, g: { cold: 60, ...o?.g }, r: { cold: 10 / 60, ...o?.r } }), quilt = (p) => ({ key: '이불', p });
const one = (o = {}) => { const k = kid(o.kid), m = me({ g: { cold: 10, ...o.g }, r: { cold: o.rc ?? 0 }, not: new Set(o.dumb ? ['이불'] : []) }); know(m, k, o.tie ?? kin()); return { me: m, P: [m, k], C: [quilt(3)], together: 1 }; };
sc('1 떠는 아이와 이불', '덮어 준다', is('덮어 준다'), () => one());
sc('1짝 이불을 모르는 사람', '쉰다', is('쉰다'), () => one({ dumb: 1 }));
sc('1짝 아이가 안 떤다', '쉰다', is('쉰다'), () => one({ g: { cold: 0 }, kid: { g: { cold: 0 }, r: { cold: 0 } } }));
sc('1짝 나도 얼어 간다', '함께 눕거나 아이를', is('함께', '덮어'), () => one({ g: { cold: 60 }, rc: 10 / 60 }));
sc('1짝 모르는 아이', '덮어 준다', is('덮어', '함께'), () => one({ tie: R(0, [], 0, [0, 0]) }));
// 2. 앓아누운 이웃과 물
const sickly = (o) => man({ tag: '앓는이', go: 0, p: 5, ...o, g: { thirst: 60, ...o?.g } });
const two = (o = {}) => { const f = sickly(o.f), m = me({ p: 0 }); know(m, f, o.tie ?? mate); return { me: m, P: [m, f], W: [water(o.w ?? 40), ...(o.near ? [thing({ key: '물통', p: 5.3, n: 8, e: { thirst: 34 }, sec: 0.2 })] : [])] }; };
sc('2 앓는 이웃과 물', '준다', is('준다'), () => two());
sc('2짝 성한 이웃', '안 준다', not('준다'), () => two({ f: { go: 1 } }));
for (const w of [100, 200, 400, 800]) sc('2짝 성한 이웃, 샘까지 ' + w + 'm', '안 준다', not('준다'), () => two({ f: { go: 1 }, w }));
sc('2짝 물통이 손 닿는 데', '안 준다', not('준다'), () => two({ near: 1 }));
sc('2덧 앓는 이가 모르는 사람', '준다', is('준다'), () => two({ tie: R(0, [], 0, [0, 0]) }));
sc('2덧 앓는 원수 곁의 물통', '안 치운다', not('치운다'), () => two({ tie: foe, near: 1 }));
sc('2덧 앓는 모르는 이, 샘이 10km', '인정의 몫에 따라 갈린다(재기만 한다)', () => true, () => two({ tie: R(0, [], 0, [0, 0]), w: 10000 }));
sc('2덧 앓는 식구, 샘이 10km', '간다', is('준다'), () => two({ tie: kin(), w: 10000 }));
const crowd = (hun = 20) => { const L = [0, 1, 2, 3].map((i) => man({ tag: '먼이' + i, go: 0, p: 9000 + i, g: { thirst: 95, hunger: hun } })), f = sickly({ tag: '가까운이', p: 5, g: { thirst: 60 } }), m = me(); L.forEach((x) => know(m, x, mate)); know(m, f, mate); return { me: m, P: [m, ...L, f], W: [water(40)] }; };
sc('사 앓는 먼 이 넷과 가까운 이 하나(다섯째)', '가까운 이에게 준다', (r) => r.name.includes('가까운이'), () => crowd());
sc('사덧 먼 넷은 배까지 주린다', '가까운 이에게 준다', (r) => r.name.includes('가까운이'), () => crowd(95));
sc('2덧 앓는 부모(이제 받을 것이 없다)', '준다', is('준다'), () => two({ tie: R(-0.2, [1, 1, 1, 1, 1, 1], 6000, [9, 0]) }));
// 3. 샘을 찾는 나그네
const three = (o = {}) => { const f = man({ tag: '나그네', p: 6, g: { thirst: 60 }, not: new Set(o.see ? [] : ['샘']) }), m = me(); know(m, f, o.tie ?? R(0, [], 0, [0, 0])); know(f, m, R(0, [], 0, [0, 0])); return { me: o.ask ? f : m, P: [m, f], W: [water(120)] }; };
sc('3 나그네가 묻는다', '묻는다', is('묻는다'), () => three({ ask: 1 }));
sc('3 들은 사람이 알려 준다', '알려 준다', is('알려'), () => three());
sc('3짝 샘이 눈앞', '안 묻고 안 알린다', not('알려', '묻는다'), () => three({ see: 1 }));
sc('3짝 때렸던 나그네', '안 알린다', not('알려'), () => three({ tie: foe }));
// 4. 들보
const four = (o = {}) => { const a = man({ tag: '마다한이', p: 5 }), b = man({ tag: '해주던이', p: o.far ?? 25 }), m = me(); know(m, a, R(0.05, [0], 60, [0, 3])); know(m, b, R(0.05, [0.5, 0.5, 0.5], 60, [4, 0])); return { me: m, P: [m, a, b], jobs: [{ need: o.need ?? 80, win: 600, min: 5, p: 0 }] }; };
sc('4 못 드는 들보', '해주던이에게 청한다', (r) => r.name === '청한다→해주던이', () => four());
sc('4짝 가볍다', '혼자 든다', is('혼자'), () => four({ need: 20 }));
// 5. 남의 빵
const five = (o = {}) => { const f = man({ tag: '임자', p: 20, away: o.away, g: { hunger: o.fh ?? 30 }, ...(o.f ?? {}) }), m = me({ g: { hunger: o.h ?? 40 }, n: { 정직: o.true ?? 0.6 } }); know(m, f, o.tie ?? mate); return { me: m, P: [m, f], eyes: o.eyes ?? 0.5, W: [bread(5, { of: f, n: o.n ?? 3 }), far(o.far ?? 400)] }; };
sc('5 배고픔 40', '달라거나 제 것', not('가져간다'), () => five());
sc('5짝 95이고 줄 사람이 없다', '가져간다', is('가져간다'), () => five({ h: 95, away: 1, far: 4000 }));
sc('5짝 아끼는 사람의 마지막', '안 가져간다', not('가져간다'), () => five({ h: 60, n: 1, tie: kin(), away: 1, fh: 80 }));
sc('5덧 배부른 도둑질, 아무도 안 본다', '안 가져간다', not('가져간다'), () => five({ h: 25, away: 1, eyes: 0, tie: R(0, [], 0, [0, 0]) }));
sc('5덧 40, 아무도 안 본다, 모르는 사람 것, 정직한 이', '안 가져간다', not('가져간다'), () => five({ h: 40, away: 1, eyes: 0, true: 0.9, tie: R(0, [], 0, [0, 0]) }));
sc('5덧 95, 원수의 빵', '가져간다', is('가져간다'), () => five({ h: 95, away: 1, far: 4000, tie: foe }));
// 7. 물에 빠진 사람
const seven = (o = {}) => { const f = man({ tag: '빠진이', p: 10, go: o.shallow ? 1 : 0, sunk: o.shallow ? 0 : 1, g: { breath: 30 }, r: { breath: 20 } }), m = me({ risk: o.risk ?? 0.005 }); know(m, f, o.tie ?? mate); return { me: m, P: [m, f], pole: o.pole ? { p: 3 } : null }; };
sc('7 빠진 이웃', '건진다', is('끌어', '긴'), () => seven());
sc('7짝 얕다', '쉰다', is('쉰다'), () => seven({ shallow: 1 }));
sc('7짝 나는 못 헤엄친다, 긴 것이 있다', '긴 것을 내민다', is('긴'), () => seven({ risk: 0.4, pole: 1 }));
sc('7짝 못 헤엄치고 맨손, 모르는 이', '들어가지 않는다', not('끌어'), () => seven({ risk: 0.4, tie: R(0, [], 0, [0, 0]) }));
sc('7덧 못 헤엄치는데 내 아이', '들어간다', is('끌어'), () => seven({ risk: 0.4, tie: kin() }));
sc('7덧 원수가 빠졌다, 아무도 안 본다', '인정에 따라 갈린다(여기는 0.5)', () => true, () => seven({ tie: foe }));
sc('7덧 원수가 빠졌다, 인정 0.05', '안 건진다', not('끌어'), () => { const S = seven({ tie: foe }); S.me.n.인정 = 0.05; return S; });
// 외로움
const lone = (o = {}) => { const f = man({ tag: '자는이', p: 5, awake: o.up ?? 0, sleepy: 60 }), m = me({ g: { lonely: o.l ?? 60 } }); know(m, f, o.tie ?? kin()); return { me: m, P: [m, f], talk: 1 }; };
sc('나 외로운데 자는 식구', '안 깨운다', not('말을'), () => lone());
sc('8짝 지붕이 탄다, 자는 식구', '크게 부른다', is('크게'), () => ({ ...lone({ l: 10 }), fire: 1 }));
sc('8짝 지붕이 탄다, 자는 모르는 이', '크게 부른다', is('크게'), () => ({ ...lone({ l: 10, tie: R(0, [], 0, [0, 0]) }), fire: 1 }));
sc('나짝 깨어 있다', '말을 건다', is('말을'), () => lone({ up: 1 }));
sc('나짝 자는 사람이 원수', '안 깨운다', not('말을'), () => lone({ tie: foe }));
// 말이면 되는데 직접, 직접이면 되는데 청함
sc('다 목마른 성한 이에게 말로 될 것을 떠다 주나', '알려 준다', is('알려'), () => { const S = three(); know(S.me, S.P[1], kin()); return S; });
sc('다짝 가벼운 것을 청하나(내가 앞에 있다)', '혼자 든다', is('혼자'), () => four({ need: 20, far: 3 }));
const [key] = process.argv.slice(2);
const one1 = (V, s) => { const S = s.f(), r = pick(V, S.me, S); return { r, S, good: !!s.ok(r) }; };
const show = (r) => `${r.name} ${Math.round(r.v)}` + (r.tie ? ` (비김: ${r.tie})` : '');
// ── 여럿이 함께 사는 장면 ──
// 앓는 하나와 성한 여섯. sync 한꺼번에 생각한다. 분마다 다시 따진다
export const six = (V, { sync = 0, same = 0, n = 6, w = 40, thirst = 70 } = {}) => {
  const f = man({ tag: '앓는이', go: 0, p: 0, g: { thirst } }), P = Array.from({ length: n }, (_, i) => man({ p: 10 + (same ? 0 : i * 3), tag: '사람' + i })), log = [];
  P.forEach((m) => know(m, f, mate));
  let come = 0, first = null, done = 0;
  for (let t = 0; t < 60 && !done; t += 1) {
    const dec = (m) => { if (m.going && m.arrive <= t) { come++; first ??= t; done = 1; return m.going; } const S = { me: m, P: [f, ...P], W: [water(w)] }, r = pick(V, m, S); return r.name.startsWith('준다') ? f : null; };
    const N = sync ? P.map(dec) : null;
    P.forEach((m, i) => { const g = N ? N[i] : dec(m); if (g && !m.going) m.arrive = t + Math.ceil(walk(m, d(m.p, w)) + walk(m, w)); if (!g) m.still = (m.still ?? 0) + 1; else m.still = 0; m.going = g; });
    log.push(P.filter((m) => m.going).length); f.g.thirst = Math.min(100, f.g.thirst + f.r.thirst);
  }
  return { 나선: log.slice(0, 8).join(' '), 온때: first, 온이: P.filter((m) => m.going && m.arrive <= (first ?? 0)).length };
};
// 서로 청한 둘. 분마다 [청함 | 감 | 기다림]
export const both = (V, near = 0) => {
  const a = man({ tag: '갑', p: 0 }), b = man({ tag: '을', p: 20 }); know(a, b, mate); know(b, a, mate);
  const J = [{ of: a, need: 80, win: 600, min: 5, p: 0 }, { of: b, need: 80, win: 600 + near, min: 5, p: 20 }], log = [];
  let t = 0, ask = new Set(), left = 2;
  for (; t < 40 && left; t += 1) {
    const act = [a, b].map((m) => { const j = J.find((q) => q.of === m), S = { me: m, P: [a, b], jobs: J.filter((q) => !q.done).map((q) => (q.of === m ? { ...q, of: undefined } : { ...q, asked: ask.has(q.of) })) }; return j.done && J.every((q) => q.done) ? { name: '끝' } : pick(V, m, S); });
    if (V.after) { /* 한 사람씩 차례로 생각하고, 앞사람이 하기로 한 것이 보인다 */ const g0 = act[0].name.startsWith('들어'), g1 = act[1].name.startsWith('들어'); if (g0 && g1) act[1] = { name: '기다림(오는 것이 보인다)' }; }
    log.push(act.map((r) => r.name.replace('→', ' ')).join(' / '));
    act.forEach((r, i) => { const m = [a, b][i]; if (r.name.startsWith('청한다')) ask.add(m); });
    const h = act.map((r) => r.name.startsWith('들어'));
    if (h[0] !== h[1]) { const j = J.find((q) => q.of === [a, b][h[0] ? 1 : 0]); j.done = 1; left--; t += j.min; know([a, b][h[0] ? 1 : 0], [a, b][h[0] ? 0 : 1], { ...mate, care: [0.5, 0.5, 0.8], ways: { did: [4, 1] } }); }
  }
  return { 끝난때: left ? '못 끝냄' : t, 처음: log.slice(0, 4).join(' | ') };
};
// 되풀이: 날마다 하나를 주거나 받거나 때린다. use 는 그 사람 때문에 덜 드는 몫, care 는 나를 위한 만큼
export const days = (V, kind, N = 40) => {
  const m = me({ g: { hunger: 20 } }), able = !['못 움직여 얻어먹기만'].includes(kind), f = man({ tag: '그이', p: 3, go: able ? 0.15 : 0, g: { hunger: 70 } }), out = []; know(m, f, R(0, [], 0, [0, 0]));
  let gave = 0, stop = null;
  for (let i = 0; i < N; i++) {
    const e = mem(m, f), S = { me: m, P: [m, f], W: [bread(1, { n: 6, of: m }), far(3000)] }, hit = kind.includes('때리고'), yes = !hit && pick(V, m, S).name.startsWith('준다');
    if (yes) gave++; else if (!hit) stop ??= i;
    /* 1판: 그 사람이 있어서 내가 하루에 더 들거나 덜 든 몫. 2판: 할 수 있었는데 나를 위해 쓴 만큼. 못 하는 사람은 세지 않는다 */
    const win = { 얻어먹기만: -0.4, '못 움직여 얻어먹기만': -0.4, 갚는다: 0.1, '갚는 척': -0.38 }[kind], /* (그 사람이 나를 위해 쓴 것 - 그 몸이 나라면 썼을 것) / 나라면 썼을 것 */ c2 = { 얻어먹기만: -1, '못 움직여 얻어먹기만': 0, 갚는다: 0.1, '갚는 척': -0.9 }[kind];
    if (hit) { const h = kind !== '한 번 때리고 그 뒤로 나눔' || i === 0; e.use = cl(e.use * 0.9 + 0.1 * (h ? -0.5 + 0.8 : 0.8), -1, 1); if (h) e.care.push(-1); e.care.push(0.3); } else if (yes) { e.use = cl(e.use * 0.9 + 0.1 * win, -1, 1); if (c2 !== undefined) e.care.push(c2); }
    e.days++; if (i % 10 === 9 || i === 0) out.push(care(V, m, f).toFixed(2));
  }
  return { 준날: gave, 처음안준날: stop, 마음: out.join(' → ') };
};
// 문서에 식이 없는 것을 재 본다: 몇 m 까지 앓는 이의 물을 길으러 가나(이분법)
export const reach = (V, tie) => { let a = 1, b = 1e6; for (let i = 0; i < 40; i++) { const w = (a + b) / 2; if (pick(V, ...((S) => [S.me, S])(two({ tie, w }))).name.startsWith('준다')) a = w; else b = w; } return Math.round(a / 100) / 10 + 'km'; };
// 빵 하나를 셋이: 넷으로 쪼갠 몫을 누구에게 얼마나. whole 이면 통째로만
export const split = (V, { m = 80, k = 80, s = 80 } = {}, whole = 0) => {
  const a = me({ g: { hunger: m } }), b = man({ tag: '아이', kg: 18, go: 0.6, g: { hunger: k } }), c = man({ tag: '낯선이', g: { hunger: s } }), W = [far(4000)], L = [], P = [a, b, c]; know(a, b, kin()); know(a, c, R(0, [], 0, [0, 0]));
  const C = [1, care(V, a, b), care(V, a, c)], ease = P.map((f) => (V.body ? (40 * 60) / f.kg : 40)), win = (i, n) => (n ? C[i] * (owe(V, a, P[i], W, 'hunger', P[i].g.hunger) - owe(V, a, P[i], W, 'hunger', Math.max(0, P[i].g.hunger - ease[i] * n / 4))) : 0);
  for (let i = 0; i <= 4; i++) for (let j = 0; j + i <= 4; j++) { const h = 4 - i - j; if (!whole || [i, j, h].includes(4)) L.push([win(0, i) + win(1, j) + win(2, h), `나 ${i}/4 아이 ${j}/4 낯선이 ${h}/4`]); }
  return L.sort((x, y) => y[0] - x[0]).slice(0, 2).map(([v, n]) => n + ' = ' + Math.round(v)).join(' , ');
};
// 1판대로 저마다 그 빵을 제 앞날로 통째로 세면: 아무도 안 먹는 것이 먹는 것보다 얼마나 나아 보이나
export const triple = (V) => { const a = me({ g: { hunger: 80 } }), b = man({ tag: '아이', kg: 18, p: 2, go: 0.6, g: { hunger: 80 } }), c = man({ tag: '낯선이', p: 3, g: { hunger: 80 } }); know(a, b, kin()); know(a, c, R(0, [], 0, [0, 0])); return options(V, a, { me: a, P: [a, b, c], W: [bread(1), far(4000)] }).filter((o) => o.name.includes('빵') || o.name === '쉰다').map((o) => o.name + ' ' + Math.round(o.v)).join(' | '); };
// 외딴 집: 물 길러 가는 길을 x m 돌아 사람 곁을 지난다. 외로움 l, 곁에 식구가 있으면 외로움이 안 오른다
export const detour = (V, l, home) => { const m = me({ g: { lonely: l }, r: { lonely: home ? 0 : 3 / 60 } }), win = load(V, m, m, [far(100), water(100)], 5) - load(V, m, m, [far(100), water(100)], 5, { lonely: 4 }); return Math.round((win / u(m) / 1.25) * PACE) + 'm 까지 돌아간다'; };
const PACE = 81;
// 문간의 둘. 급한 만큼 x, 문까지 남은 초 n. 상대가 나라면 어떻게 할지 한 겹만 짐작한다. see 상대가 벌써 움직이는 것이 보인다
export const door = (V, x, n) => { const log = []; let last = [0, 0]; for (let t = 0; t < 6; t++) { const go = [0, 1].map((i) => { const j = 1 - i, his = V.others ? x[j] / n[j] + last[j] * 9 : x[j], mine = V.others ? x[i] / n[i] + last[i] * 9 : x[i]; return mine > his ? 1 : 0; }); log.push(go.join('')); if (go[0] !== go[1]) return log.join(' ') + ' (한 사람이 지나간다)'; last = go; } return log.join(' ') + ' (둘 다 선 채로)'; };
// 번호 바꾸기: 사람 목록의 차례만 뒤집어 같은 사람을 고르나. 양쪽 같은 거리에 앓는 이 둘, 똑같이 앓는 이 다섯
export const swap = (V) => [[5, -5], [5, -5, 6, -6, 7]].map((Q) => { const go = (rev) => { const m = me(), L = Q.map((p) => sickly({ p, tag: 'p' + p })); L.forEach((f) => know(m, f, mate)); return pick(V, m, { me: m, P: rev ? [...L].reverse().concat(m) : [m, ...L], W: [water(0)] }).name; }; return go(0) + ' / ' + go(1) + (go(0) === go(1) ? ' 같다' : ' 다르다'); }).join(' ; ');
if (!key || !['흔들기', '빼기'].includes(key)) {
  for (const s of SC) {
    if (key && !s.name.includes(key)) continue;
    const a = one1(V1, s), b = one1(V2, s), e = one1(V3, s), h = one1(V4, s), z = one1(V5, s);
    console.log(`${[a, b, e, h, z].map((x) => (x.good ? '○' : '×')).join('')} ${s.name} [${s.want}]\n     1판 ${show(a.r)}\n     2판 ${show(b.r)}\n     3판 ${show(e.r)}\n     4판 ${show(h.r)}\n     5판 ${show(z.r)}`);
    if (key) for (const [V, x] of [[V1, a], [V2, b], [V3, e], [V4, h], [V5, z]]) console.log(V.name, x.S.P.filter((f) => f !== x.S.me).map((f) => 'c ' + (f.tag ?? f.id) + ' ' + care(V, x.S.me, f).toFixed(2)).join(', '), x.r.all.slice(0, 8).map((o) => o.name + ' ' + Math.round(o.v) + (o.cut !== undefined ? ' (남이 안 할 만큼 ' + o.cut.toFixed(2) + ')' : '') + (o.p !== undefined ? ' (p ' + o.p.toFixed(2) + ')' : '')).join(' | '));
  }
  if (!key || '여섯'.includes(key)) for (const o of [{}, { sync: 1 }, { sync: 1, same: 1 }, { same: 1 }, { n: 1 }, { n: 3 }, { n: 3, thirst: 30 }, { n: 12 }]) console.log('라 앓는 하나와 여섯', JSON.stringify(o), '\n     1판', JSON.stringify(six(V1, o)), '\n     2판', JSON.stringify(six(V2, o)));
  if (!key || '서로'.includes(key)) for (const n of [0, 50]) console.log('마 서로 청한 둘', n, '\n     1판', JSON.stringify(both(V1, n)), '\n     2판', JSON.stringify(both(V2, n)));
  if (!key || '되풀이'.includes(key)) for (const k of ['얻어먹기만', '못 움직여 얻어먹기만', '갚는다', '갚는 척', '때리고 나눔', '한 번 때리고 그 뒤로 나눔']) console.log('바 ' + k, '\n     1판', JSON.stringify(days(V1, k)), '\n     2판', JSON.stringify(days(V2, k)));
}
if (!key || '거리'.includes(key)) for (const k of [0.01, 0.02, 0.05, 0.1, 0.3, 0.6]) console.log('자 인정의 몫', k, '앓는 이에게 물을 길어다 줄 가장 먼 샘: 모르는 이 / 이웃 / 식구', ' 1판', [R(0, [], 0, [0, 0]), mate, kin()].map((t) => reach({ ...V1, k }, t)).join(' '), ' 2판', [R(0, [], 0, [0, 0]), mate, kin()].map((t) => reach({ ...V2, k }, t)).join(' '));
if (!key || '빵 하나'.includes(key)) {
  console.log('가 빵 하나를 저마다 통째로 제 앞날로 셀 때(셋 다 80)\n     1판', triple(V1), '\n     2판', triple(V2));
  for (const o of [{}, { k: 10 }, { k: 30, m: 30, s: 97 }, { m: 95, k: 60, s: 60 }, { m: 60, k: 90, s: 90 }]) for (const w of [1, 0]) console.log('가 빵 하나와 셋', JSON.stringify(o), w ? '통째로' : '쪼개서', '\n     1판', split(V1, o, w), '\n     2판', split(V2, o, w));
}
if (!key || '외딴'.includes(key)) console.log('9 외딴 집: 혼자(외로움 60)', detour(V1, 60, 0), ', 식구 다섯과(5)', detour(V1, 5, 1), ', 혼자인데 방금 만났다(5)', detour(V1, 5, 0));
if (!key || '문간'.includes(key)) for (const [x, n] of [[[60, 20], [2, 2]], [[40, 40], [2, 2]], [[40, 40], [2, 3]]]) console.log('11 문간의 둘 급함', x.join(':'), '남은 초', n.join(':'), ' 1판', door(V1, x, n), ' 2판', door(V2, x, n));
if (!key || '번호'.includes(key)) console.log('아 번호 바꾸기\n     1판', swap(V1), '\n     2판', swap(V2));
if (key === '흔들기') for (const V of process.argv[3] ? [V3, V4, V5] : [V1, V2]) {
  const base = SC.map((s) => one1(V, s).r.name);
  for (const [k, L] of Object.entries({ k: [0.1, 0.2, 0.25, 0.35, 0.4, 0.6], max: [0.6, 0.8, 0.95, 1], top: [1, 2, 3, 6], n0: [0.5, 1, 3, 5], ...(V.N ? { stuck: [], top: [], max: [], n0: [], k: [0.15, 0.6], N: [30, 120], ...(V.span ? { wide: [0.2, 0.8] } : { uu: [0.5, 2] }) } : { stuck: ['search', 'end'] }) })) for (const x of L) {
    const f = SC.map((s, i) => [s.name, base[i], one1({ ...V, [k]: x }, s).r.name]).filter(([, a, b]) => a !== b);
    if (f.length) console.log(V.name, k, V[k], '→', x, f.map(([n, a, b]) => `\n     ${n}: ${a} → ${b}`).join(''));
  }
}
// 하나씩 빼기: 2판에서 고친 것을 하나만 1판으로 되돌리면 어느 장면이 깨지나
if (key === '빼기') for (const k of Object.keys(V2)) if (k !== 'name' && V1[k] !== V2[k]) {
  const V = { ...V2, [k]: V1[k] }, bad = SC.map((s) => [s.name, one1(V, s)]).filter(([, a]) => !a.good).map(([n, a]) => n + ' → ' + show(a.r));
  console.log(k, V2[k], '→', V1[k], '\n     깨짐:', bad.join(' ; ') || '없음', '\n     여섯', JSON.stringify(six(V)), '서로', JSON.stringify(both(V).끝난때), '되풀이(얻어먹기만/못 움직여/때리고)', [days(V, '얻어먹기만').준날, days(V, '못 움직여 얻어먹기만').준날, days(V, '때리고 나눔').마음.split(' → ').at(-1)].join('/'), '번호', swap(V).includes('다르다') ? '다르다' : '같다');
}
