// 하루 하나를 읽는 셈: 고른 것을 말로 옮기고, 까닭을 좇고, 이상한 고름을 짚고, 하루를 한 줄로 줄인다. 화면(whypage.html)과 도구(whyread.mjs · daypage.mjs · life.mjs)가 함께 쓴다
// 문서도 그림도 안 건드린다. 고른 하루는 D, 때는 T 에 놓고 부른다
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/* ── 말 ── */
const NAME = { hunger: '배고픔', thirst: '목마름', sleepy: '졸림', tired: '지침', cold: '추위', full: '볼일', sore: '배김', dirt: '때', breath: '숨참', sick: '앓음', hurt: '다침', wet: '젖음', dread: '불안' },
  MEAN = { hunger: '배가 고픈 만큼', thirst: '목이 마른 만큼', sleepy: '졸린 만큼', tired: '몸이 지친 만큼', cold: '추운 만큼', full: '볼일이 급한 만큼', sore: '눌리거나 한 자세로 있어 배기는 만큼', dirt: '몸에 때가 낀 만큼', sick: '앓는 만큼', hurt: '다친 만큼' },
  FEELS = ['hunger', 'thirst', 'sleepy', 'tired', 'cold', 'full', 'sore', 'dirt'],
  POSE = { stand: '서 있다', sit: '앉아 있다', lie: '누워 있다', kneel: '꿇고 있다', crawl: '기고 있다' },
  DO = { stand: '선다', sit: '앉는다', lie: '눕는다', kneel: '꿇는다' },
  HARD = 70, WIDE = 10;
const last = (w) => { const c = w.charCodeAt(w.length - 1) - 44032; return c >= 0 && c < 11172 ? c % 28 : 0; },
  j = (w, pair) => { const [a, b] = pair.split('/'), n = last(w.replace(/[)\s]+$/, '')); return w + (n && !(a === '으로' && n === 8) ? a : b); };
const num = (v) => { if (v === undefined || v === null) return ''; if (v < 0) return '−' + num(-v); const a = v; return a >= 1e4 ? (v / 1e4).toFixed(a >= 1e5 ? 0 : 1).replace(/\.0$/, '') + '만' : a >= 100 ? String(Math.round(v)) : a >= 10 ? v.toFixed(0) : a >= 1 ? v.toFixed(1).replace(/\.0$/, '') : a < 0.005 ? '0' : v.toFixed(2).replace(/0$/, ''); },
  sign = (v) => (v > 0 ? '+' : '') + num(v);
const hm = (t) => { const m = Math.floor(t / 60); return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); },
  hms = (t) => hm(t) + ':' + String(Math.floor(t % 60)).padStart(2, '0'),
  span = (s) => (s < 60 ? Math.round(s) + '초' : s < 5400 ? Math.round(s / 60) + '분' : (s / 3600).toFixed(1).replace('.0', '') + '시간');
const looks = (l) => [l.broken ? '조각난' : '', l.lit >= 2 ? '불붙은' : l.lit === 1 ? '숯이 된' : l.burnt ? '그을린' : '', l.foul ? '상한' : '', l.cooked && !l.burnt ? '익은' : '', l.wet ? '젖은' : '', l.thin >= 0.5 ? '바싹 마른' : l.thin ? '쪼그라든' : '', l.toast ? '구수한' : '', l.steam ? '김 나는' : ''].filter(Boolean).slice(0, 2);
/* ── 고른 하루 ── */
let D, T;
const thing = (i, plain) => { const k = D.kin[i]; if (!k) return '무엇'; return [k.sure < 0.999 && !plain ? '낯선 모습의' : '', ...looks(k.look), k.like].filter(Boolean).join(' '); },
  flows = (i) => !!D.kinds[D.kin[i]?.like]?.flows, drink = (i) => (D.kinds[D.kin[i]?.like]?.mat === '물' ? '마' : '삼'),
  key = (n) => D.keys[n],
  sky = (n) => { const s = D.skies?.[n]; return s ? [s.rain > 0.3 ? '비 오는' : '', s.wind > 4.5 ? '바람 센' : '', s.light < 0.15 ? '밤' : s.light < 0.65 ? '어스름' : s.sun > 0.5 ? '맑은 낮' : '흐린 낮'].filter(Boolean).join(' ') : ''; };
// 앎의 열쇠를 말로
const say = (k) => {
  const late = k.startsWith('l '), [a, b, c] = (late ? k.slice(2) : k).split(' '),
    s = a === 'd' ? `${thing(b)} ${c.split('@')[1]}m 속에 ${{ sit: '앉아', lie: '누워' }[c.split('@')[0]] ?? '서'} 있으면` : a === 'e' ? `${thing(b)} ${flows(b) ? `1kg을 ${drink(b) === '마' ? '마시면' : '삼키면'}` : '하나를 먹으면'}` : a === 'n' ? (c === '0' ? `${thing(b)}에 닿아 있으면` : `${j(thing(b), '에서/에서')} ${c}m 떨어져 있으면`) : a === 'c' ? `${j(thing(b), '을/를')} 입고 있으면` : a === 'u' ? `${j(thing(b), '을/를')} 깔고 누우면` : a === 'o' ? `${j(thing(b), '을/를')} 덮고 누우면` : a === 'p' ? `${{ stand: '그냥 서 있으면', sit: '그냥 앉아 있으면', lie: '그냥 누워 있으면', go: '걸으면' }[b] ?? b} (${sky(c)})` : a === 'x' ? `${j(NAME[b] ?? b, '이/가')} 끝까지 가면` : a === 's' ? '볼일을 보면' : a === 'w' ? '힘을 쓰면' : k;
  return late ? s.replace(/면( |$)/, '면 나중에$1') : s;
}, per = (k) => (/^(e|s) /.test(k) ? '한 번에' : '한 시간에');
const cap = (v) => Math.max(0, Math.min(100, v)), press = (x) => (x <= 0 ? 0 : x >= 100 ? 100 : (x * x * x) / 1e4), R0 = Math.round, isare = (g) => j(NAME[g] ?? g, '이/가');
/* 불편의 크기. 느낌이 100까지 간 채로 그만큼 견디는 것과 같다 */ const worth = (v) => { if (v === undefined || v === null) return ''; const s = Math.abs(v) * 0.6, t = s < 0.01 ? '없음' : s < 1 ? '거의 없음' : s < 60 ? `${R0(s)}초어치` : s < 5400 ? `${R0(s / 60)}분어치` : s < 172800 ? `${num(s / 3600)}시간어치` : `${R0(s / 86400)}일어치`; return v < 0 && s >= 1 ? `외려 ${t} 덜` : t; };
/* 한 시간에 v 씩 달라진다는 믿음. 한 시간이 안 되어 끝까지 가는 것이면 얼마 만인지로 */ const pace = (g, v) => (Math.abs(v) <= 100 ? `한 시간에 ${NAME[g] ?? g} ${sign(v)}` : `${isare(g)} ${span(360000 / Math.abs(v))} 만에 ${v > 0 ? '끝까지 찬다' : '다 풀린다'}`);
const restOf = (p) => p.L?.find((c) => c.what === 'rest'), late = (c) => (c.t >= 1.5 ? span(c.t * 60) + ' 뒤' : '하고 나면'), guess = (c) => c.luck > 0 && c.luck > (c.gain ?? 0) * 0.5;
/* 느낌마다 a 지금 · s 여기 그대로 있으면 · z 이것을 하면 · up 그래서 덜 견디는 불편(엔진이 센 것을 느낌마다 가른 것). 많이 가르는 것부터 */ const effect = (c, p) => { if (!c.still || !c.to) return []; const L = Object.keys(NAME).map((g) => ({ g, a: p.g[g] ?? 0, s: c.still[g] ?? 0, z: c.to[g] ?? 0, up: c.share?.[g] ?? 0 })), top = Math.max(1.7, ...L.map((o) => Math.abs(o.up) * 0.05)); return L.filter((o) => Math.abs(o.s - o.z) >= 1 || Math.abs(o.up) >= top).sort((x, y) => Math.abs(y.up) - Math.abs(x.up) || Math.abs(y.s - y.z) - Math.abs(x.s - x.z)); };
const chief = (c, p) => effect(c, p).filter((o) => o.up > 0).sort((x, y) => y.up - x.up)[0];
const ro = (n) => n + ('036'.includes(String(n).at(-1)) ? '으로' : '로');
/* 무엇 때문인가를 짧게. 엔진이 붙인 이름이 아니라 내다본 수에서 나온다 */ const aim = (c, p) => {
  const k = c.key ?? {};
  if (k.place !== undefined || k.edge) return `${j(NAME[c.what] ?? c.what, '을/를')} 푸는 길을 찾으러`;
  if (c.what === 'for') return '앞날에 쓰려고';
  if (c.what === 'rest' || c.what === '쉼') return '';
  if (guess(c)) return '어떨지 몰라서 해 보려고';
  const o = chief(c, p);
  if (!o) return c.still ? '그대로 있는 것과 거의 같음' : c.what === 'odd' ? '몰라서 해 보려고' : NAME[c.what] ? NAME[c.what] + ' 때문에' : `「${c.what}」 때문에`;
  return o.z <= o.a - 1 ? `${NAME[o.g]} ${R0(o.a)}에서 ${ro(R0(o.z))}` : o.s - o.z >= 1 ? `${isare(o.g)} 덜 늘게(${R0(o.s)} 대신 ${R0(o.z)})` : `앞으로 ${j(NAME[o.g], '을/를')} 덜 견디려고`;
};
/* 왜 골랐나를 한두 문장으로 */ const because = (c, p) => {
  const k = c.key ?? {}, o = chief(c, p), bad = effect(c, p).filter((q) => q.up < 0 && (q.z - q.s >= 5 || -q.up > (o?.up ?? 0) * 0.2)).sort((x, y) => x.up - y.up)[0];
  if (k.place !== undefined || k.edge) return `${j(NAME[c.what] ?? c.what, '을/를')} 풀 마땅한 길을 몰라 찾으러 나선다.${c.seek ? ` ${span(c.seek * 60)}쯤 찾아야 나올 줄 안다.` : ''}`;
  if (c.what === 'for') return `지금 느낌이 아니라 앞날 때문이다. 해 두면 앞으로 사는 동안 견딜 불편이 ${worth(c.win)} 줄 줄 안다.`;
  if (c.what === '쉼') return '할 만한 것이 다 막혀서 쉰다.';
  const tail = bad ? ` 대신 ${isare(bad.g)} ${R0(bad.s) === R0(bad.z) ? '좀 더 가는' : `${R0(bad.s)} 아닌 ${R0(bad.z)}까지 가는`} 것은 참는다.` : '';
  if (guess(c)) return `어떨지 모르는 것이라 해 본다. 훨씬 나을 수도, 나쁠 수도 있다고 본다.${o && o.z <= o.a - 3 ? ` 닮은 것에 비춰 ${isare(o.g)} ${R0(o.a)}에서 ${R0(o.z)}쯤 될 줄 안다.` : ''} 해 보는 값을 ${worth(c.luck)}로 쳤다.`;
  if (c.part) return `겪은 앎으로 내다본 것이 아니라, 따로 지은 갈래(「${c.what}」)가 매긴 값으로 골랐다.`;
  if (!c.still) return '';
  if (!o) return `이것을 해도 그대로 있는 것과 거의 같을 줄 안다.${tail}`;
  if (o.z <= o.a - 1) return `${isare(o.g)} ${R0(o.a)}에서 ${R0(o.z)}까지 풀릴 줄 알아서.${tail}`;
  if (o.s - o.z < 1) return `그 뒤로 ${j(NAME[o.g], '을/를')} 덜 견디게 될 줄 알아서.${tail}`;
  const two = effect(c, p).filter((q) => q.g !== o.g && q.s - q.z >= 1 && q.z > q.a - 1 && q.up >= o.up * 0.3).slice(0, 1), L = [o, ...two];
  return `여기 그대로 있으면 ${L.map((q) => `${isare(q.g)} ${R0(q.a)}에서 ${R0(q.s)}까지`).join(', ')} 갈 줄 알아서. 이것을 해도 ${o.z > o.a + 1 ? '늘지만' : ''} ${L.map((q) => (two.length ? NAME[q.g] + ' ' : '') + R0(q.z)).join(', ')}에 그칠 줄 안다.${tail}`.replace('이것을 해도  ', '이것을 하면 ');
};
// 할 일 하나를 말로. c { what, key, by, n, kin }, p 그때
const act = (c, p) => {
  const k = c.key ?? {}, K = (c.kin ?? []).map((i) => thing(i)), by = (c.by ?? []).map(([n]) => key(n)), first = (a) => by.find((q) => q.startsWith(a + ' '))?.split(' ')[1];
  if (k.place !== undefined) return '아는 데로 풀 것을 찾으러 간다';
  if (k.edge) return '안 가 본 데를 둘러보러 간다';
  if (k.self) return '볼일을 본다';
  if (c.what === 'for') {
    if (k.on && K.length > 2) return `${j(K[0], '을/를')} ${K[1]}에 대어 ${j(K[2], '으로/로')} 만든다`;
    if (k.on && K.length) return `${j(K[0], '으로/로')} ${j(K[1], '을/를')} 덮는다`;
    if (k.on) return '무엇을 무엇에 댄다';
    if (k.off) return K.length ? `${j(K[0], '을/를')} ${K[1]}에서 치운다` : '위에 얹힌 것을 치운다';
    if (k.near) return `${j(K[0] ?? k.near, '을/를')} 사는 데로 가져온다`;
  }
  const t = typeof k.try === 'string' ? k.try.split(' ') : null;
  if (k.pose) {
    const under = first('u'), over = first('o'), near = by.filter((q) => q.startsWith('n ')).map((q) => q.split(' ')).filter((q) => D.kin[q[1]] && D.kin[q[1]].like !== '옷' && +q[2] <= 0.8 && q[1] !== under).sort((a, b) => a[2] - b[2])[0],
      d = c.at && p ? Math.hypot(c.at[0] - p.p[0], c.at[2] - p.p[2]) : 0;
    return [K.length > 2 ? `${j(K[0], '을/를')} ${K[1]}에 댄 뒤` : '', k.at && d > 0.6 ? `${Math.round(d)}m 옆` : '그 자리', over ? `${j(thing(over), '을/를')} 덮고` : '', under ? (flows(under) ? `${thing(under)}에 들어가` : `${thing(under)} 위에`) : near ? `${thing(near[1])} 곁에` : over ? '' : '에', k.until ? '다음 일까지' : '', t ? { stand: '서 본다', sit: '앉아 본다', lie: '누워 본다' }[k.pose] : DO[k.pose]].filter(Boolean).join(' ').replace('옆 에', '옆에').replace('자리 에', '자리에').replace(/^그 자리 (.+(위에|곁에|덮고|들어가))/, '$1');
  }
  if (t) { const n = c.n ? (flows(t[1]) ? `${c.n}kg ` : `${c.n}개 `) : ''; return `${j(thing(t[1]), '을/를')} ${n}${flows(t[1]) ? (drink(t[1]) === '마' ? '마셔 본다' : '삼켜 본다') : '먹어 본다'}`; }
  const e = first('e');
  if (e !== undefined) return `${K.length > 2 ? `${j(K[0], '을/를')} ${K[1]}에 대었다가 ` : ''}${k.hand !== undefined ? '든 ' : ''}${j(thing(e), '을/를')} ${c.n ? (flows(e) ? `${c.n}kg ` : `${c.n}개 `) : ''}${flows(e) ? (drink(e) === '마' ? '마신다' : '삼킨다') : '먹는다'}`;
  if (c.what === 'rest') return '쉬며 기다린다';
  if (c.what === '쉼') return '할 수 있는 것이 없어 쉰다';
  /* 사는 일이 아닌 딴 갈래에서 온 것은 고른 몸짓으로 적는다 */ const V = { go: '걸어가', stand: '선다', sit: '앉는다', lie: '눕는다', rest: '쉰다', grip: '쥔다', lay: '놓는다', gulp: '삼킨다', drop: '내려놓는다', force: '힘을 쓴다' }, L = c.mine || c.what === p?.what ? (p?.acts ?? []).map((a) => V[a.do === 'pose' ? a.pose : a.do]).filter(Boolean).slice(0, 3) : [];
  return L.length ? L.join(', ').replace('걸어가, ', '걸어가 ') : `「${c.what}」 때문에 하는 일`;
};
const mine = (p) => p.L?.find((c) => c.mine) ?? { what: p.what, key: p.key }, title = (p) => (p.title ??= act(mine(p), p));
const WHY = { done: '하던 것이 끝나서', life: '느낌이 내다본 것과 달라 놀랐거나 돌아볼 때가 되어', when: '내다본 때가 되어', again: '접어 둔 일이 떠올라서', stuck: '막혀서', soon: '누가 다가와서', lips: '들은 말이 있어서', learn: '갑자기 앓게 되어', talk: '들은 말이 있어서', swim: '물 때문에', care: '돌볼 일이 있어' };
const did = (a) => {
  if (a.felt) return { hot: '뜨거움을 느낌', pain: '아픔을 느낌', heavy: '무거움을 느낌', water: '물에 닿음', blocked: '앞이 막힘', pull: '당겨짐', near: '무엇이 스침' }[a.felt] ?? a.felt;
  const w = a.like === 'hand' ? '든 것' : a.like, s = { go: '걸어감', rest: '쉼', pose: { stand: '일어섬', sit: '앉음', lie: '누움' }[a.pose] ?? '자세를 바꿈', grip: `${w} 쥐기`, lay: `${w} 놓기`, gulp: `${w} ${a.n ?? ''} 삼키기`, drop: w ? '든 것을 내려놓음' : '볼일을 봄', force: '힘을 씀' }[a.do] ?? a.do;
  return s + (a.do === 'rest' || a.do === 'go' ? ' ' + span(a.sec) : '') + (a.no || (a.do === 'grip' && !a.got && !a.cut) ? ' — 안 됨' : a.cut ? ' (하다 그만둠)' : '');
}, failed = (a) => !!(a.no || (a.do === 'grip' && !a.got && !a.cut));
const at = (L, t, f = (x) => x.t) => { let a = 0, b = L.length; while (a < b) { const m = (a + b) >> 1; f(L[m]) <= t ? (a = m + 1) : (b = m); } return a - 1; };
const know = (n, t) => { const L = D.beliefs[n]; return L ? L[Math.max(0, at(L, t, (x) => x[0]))] : null; };
/* 고른 것 하나에 대해: 내다본 것과 정말 */
const result = (i) => {
  const p = D.picks[i], q = D.picks[i + 1], c = mine(p), t1 = q?.t ?? D.end;
  if (p.res) return p.res;
  const g1 = q ? q.g : (() => { const f = D.feel.at(-1), o = {}; FEELS.forEach((g, k) => (o[g] = f[k + 1])); return { ...p.g, ...o }; })(),
    pred = {}, told = c.n !== undefined || c.key?.self || !!c.to;
  /* 있는 것은 고를 때 내다본 끝(to)까지 고르게 간다고 보고 지난 만큼만, 삼키는 것은 그 자리에서 달라질 줄 알던 만큼만 */ if (c.n !== undefined || c.key?.self) for (const [n, x] of c.by ?? []) { const e = know(n, p.t)?.[1] ?? {}; for (const g in e) pred[g] = (pred[g] ?? 0) + e[g] * x; }
  else if (c.to) for (const g in c.to) pred[g] = (c.to[g] - (p.g[g] ?? 0)) * Math.min(1, (t1 - p.t) / 60 / Math.max(0.1, c.t));
  const L = Object.keys(NAME).filter((g) => p.g[g] !== undefined).map((g) => { const a = p.g[g], z = g1[g] ?? a, y = pred[g] === undefined ? (told ? a : null) : Math.max(0, Math.min(100, a + pred[g])); return { g, a, z, y, off: y === null ? 0 : Math.abs(z - y) }; })
    .filter((o) => Math.abs(o.z - o.a) >= 2 || (o.y !== null && Math.abs(o.y - o.a) >= 2) || o.g === c.what).sort((a, b) => (b.g === c.what) - (a.g === c.what) || b.off - a.off || Math.abs(b.z - b.a) - Math.abs(a.z - a.a));
  const acts = D.acts.slice(at(D.acts, p.t) + 1, at(D.acts, t1) + 1);
  return (p.res = { t1, L, acts, off: Math.max(0, ...L.map((o) => o.off)), bad: acts.some(failed) });
};
const learned = (a, b) => D.learned.slice(at(D.learned, a) + 1, at(D.learned, b) + 1);
/* ── 까닭 ── */
// 앎마다 언제 고쳤나 [{ t, g, a, b }]
let MOM = {};
const moments = () => { MOM = {}; for (const o of D.learned) for (const [k, g, a, b] of o.know) (MOM[k] ??= []).push({ t: o.t, g: D.G[g], a, b }); };
const moment = (n, t, seen) => { const L = (MOM[n] ?? []).filter((o) => o.t <= t); if (!L.length) return null; const M = L.filter((o) => seen?.has(o.g)); return (M.length ? M : L).reduce((a, b) => (Math.abs(b.b - b.a) >= Math.abs(a.b - a.a) ? b : a)).t; };
const spotName = (q, t) => { const [x0, x1, z0, z1] = D.see.water, dx = Math.max(x0 - q[0], 0, q[0] - x1), dz = Math.max(z0 - q[1], 0, q[1] - z1); if (Math.hypot(dx, dz) < 1) return '개울가'; const o = world(t).filter((o) => o.s.p).map((o) => ({ k: o.kind, d: Math.hypot(o.s.p[0] - q[0], o.s.p[2] - q[1]) })).sort((a, b) => a.d - b.d)[0]; return o && o.d < 1.5 ? `${o.k} 곁` : '빈터'; };
// 자리 탓: 까닭 모르게 달라진 것을 그 자리 탓으로 여기는 것. 엔진에서 지워졌고, 고치기 전의 자료에만 있다 { 느낌: { p 어디, v 한 시간에, r 미치는 데, at 언제부터, why [앞, 내다본 것, 정말, 초] } }
const blames = (t) => (D.odds?.length ? (D.odds[at(D.odds, t, (x) => x[0])]?.[1] ?? {}) : {});
const blameSay = (g, q, t) => `「${spotName(q.p, t)}에 있으면 ${isare(g)} ${Math.abs(q.v) <= 100 ? `한 시간에 ${num(q.v)} 는다` : `${span(360000 / q.v)} 만에 끝까지 찬다`}」`;
const blameWhy = (g, q) => { if (!q.why) return ''; const [a, y, z, sec] = q.why; return `${span(sec)} 동안 ${isare(g)} ${R0(a)}에서 ${num(y)}까지 갈 줄 알았는데 정말은 ${R0(z)}${'2459'.includes(String(R0(z)).at(-1)) ? '여서' : '이어서'}, 어긋난 만큼을 자리 탓으로 돌렸다.${y < -1 ? ' 0 아래로 내다본 것이라 어긋난 만큼이 부풀었다.' : ''}`; };
const blameLines = (c, p) => {
  const R = restOf(p), B = blames(p.t), t = (c.t ?? 0) / 60, L = effect(c, p).slice(0, 4);
  return L.flatMap(({ g }) => { const q = B[g], here = R?.odd?.[g] ?? 0, there = c.odd ? (c.odd[g] ?? 0) : here; if (!q || Math.max(here, there) * t < 2) return [];
    return [`<button class="know go" data-t="${q.at - 0.4}" data-see="learn"><p><b>자리 탓</b> ${esc(blameSay(g, q, p.t))}고 여긴다.${c.odd && here > there * 1.5 ? ` 멀어지면 덜하다고 본다(여기서는 ${esc(short(here))}, 고른 데서는 ${esc(short(there))}).` : ''}</p><p class="sub">${esc(blameWhy(g, q))}</p><span class="when">${hms(q.at)}에 그렇게 여기게 됐다 ▸</span></button>`]; });
}, short = (v) => (Math.abs(v) <= 100 ? `한 시간에 ${num(Math.abs(v))}` : `${span(360000 / Math.abs(v))} 만에 끝까지`);
const LATE = 3;
// 고른 것과 「그대로 있으면」을 가른 앎들. 둘에 똑같이 드는 앎은 가르지 않으므로 뺀다
const basis = (c, p) => {
  const seen = new Set(effect(c, p).slice(0, 4).map((o) => o.g)), h = (c.t ?? 0) / 60, once = c.n !== undefined || !!c.key?.self, own = new Map(c.by ?? []), here = new Map(once || !c.still ? [] : (restOf(p)?.by ?? [])), M = new Map();
  const add = (n, x, side) => { const k = key(n), id = side + (k.startsWith('p ') ? 'p ' + k.split(' ')[1] : k), ln = D.keys.indexOf('l ' + k), b = know(n, p.t)?.[1] ?? {}, l = ln >= 0 ? (know(ln, p.t)?.[1] ?? {}) : {}, e = M.get(id) ?? M.set(id, { n, side, keys: [], e: {}, top: 0 }).get(id); if (x > e.top) { e.n = n; e.top = x; } e.keys.push(n, ...(ln >= 0 ? [ln] : [])); for (const g of new Set([...Object.keys(b), ...Object.keys(l)])) e.e[g] = (e.e[g] ?? 0) + ((b[g] ?? 0) + (l[g] ?? 0) * LATE) * x * (/^(e|s) /.test(k) ? 1 : h); };
  for (const [n, x] of own) if (Math.abs((here.get(n) ?? 0) - x) > 0.05) add(n, x, 'c'); for (const [n, x] of here) if (Math.abs((own.get(n) ?? 0) - x) > 0.05) add(n, x, 'h');
  return [...M.values()].map((q) => { const L = Object.entries(q.e).filter(([g]) => seen.has(g)).map(([g, v]) => ({ g, a: p.g[g] ?? 0, z: cap((p.g[g] ?? 0) + v), v })).filter((o) => Math.abs(o.z - o.a) >= 1).sort((a, b) => Math.abs(b.z - b.a) - Math.abs(a.z - a.a)); return { ...q, L, big: Math.max(0, ...L.map((o) => Math.abs(o.z - o.a))) }; }).filter((q) => q.big).sort((a, b) => b.big - a.big);
};
const basisLine = (q, c, p) => { const v = know(q.n, p.t), mine = q.keys.some((n) => know(n, p.t)?.[2].length), seen = new Set(q.L.map((o) => o.g)), t = mine ? q.keys.map((n) => moment(n, p.t, seen)).filter(Boolean).sort((a, b) => b - a)[0] : null, once = /^(e|s) /.test(key(q.n));
  const body = `<p>${q.side === 'h' ? '여기서 ' : ''}${esc(say(key(q.n)))}: ${once ? '' : `${span(c.t * 60)} 동안 `}${q.L.slice(0, 3).map((o) => `${NAME[o.g]} ${R0(o.a)} → ${R0(o.z)}`).join(' · ')}</p>`;
  return t ? `<button class="know go" data-t="${t - 0.4}" data-see="learn">${body}<span class="when">${hms(t)}에 겪고 고쳤다 ▸</span></button>` : `<div class="know">${body}<span class="note">${mine ? '겪으며 고쳤다' : v?.[3] ? `태어날 때부터 앎(${v[3] === 1 ? '한 번' : v[3] + '번'} 겪은 것)` : '겪은 적 없음. 가장 닮은 것에 비춰 어림'}</span></div>`; };
const lineOf = (c) => (c.line && c.kin?.length > 1 ? `<div class="know"><p>${esc(j(thing(c.kin[0]), '을/를'))} ${esc(thing(c.kin[1]))}에 대면 ${c.kin[2] !== undefined ? `${!(c.line.at >= 1) ? '곧' : num(c.line.at) + '분 뒤'} ${esc(j(thing(c.kin[2]), '이/가'))} 된다` : '더 오래간다'}</p><span class="note">${c.line.held ? '태어날 때부터 앎' : '겪어서 앎'}${c.line.n ? `. 해 봤는데 안 된 적 ${c.line.n}번` : ''}</span></div>` : '');
const reasons = (c, p) => { const B = blameLines(c, p), L = basis(c, p); return B.slice(0, 3).join('') + (B.length > 3 ? `<p class="note">자리 탓이 ${B.length - 3}개 더 있다. 앎 칸에 모두 있다</p>` : '') + L.slice(0, 4).map((q) => basisLine(q, c, p)).join('') + (L.length > 4 ? `<p class="note">이 밖에 작은 앎 ${L.length - 4}개가 더 들었다</p>` : '') + lineOf(c); };
// 화면이 스스로 짚는 이상한 고름. 엔진이 매긴 것이 아니다
const FAST = 100;
const strange = (p) => {
  const c = mine(p), o = chief(c, p), S = [], R = restOf(p), E = effect(c, p), k = c.key ?? {};
  if (Object.values(D.things).some((q) => { const n = at(q.L, p.t, (x) => x[0]); return n >= 0 && q.L[n][1]?.worn && q.L[n][1].lit; })) S.push('입은 것에 불이 붙었는데 딴 일을 골랐다');
  const hot = Object.values(D.things).find((q) => [p.t, p.t + 10].every((t) => { const s = q.L[at(q.L, t, (x) => x[0])]?.[1]; return s?.hand && s.lit >= 2; })); if (hot) S.push(`불붙은 ${j(hot.kind, '을/를')} 손에 쥔 채 놓지 않고 이것을 골랐다`);
  if (c.what !== 'for' && !guess(c) && k.place === undefined && !k.edge) {
    if (o && (R?.odd?.[o.g] ?? 0) >= FAST && o.s - o.a >= 5) S.push(`${blameSay(o.g, blames(p.t)[o.g] ?? { p: [p.p[0], p.p[2]], v: R.odd[o.g] }, p.t)}고 여겨서 골랐다. 그럴 리 없는 빠르기다`);
    else { const q = o && basis(c, p).find((q) => !/^(e|s) /.test(key(q.n)) && q.keys.some((n) => Math.abs(know(n, p.t)?.[1][o.g] ?? 0) >= FAST)); if (q) S.push(`「${say(key(q.n))} ${isare(o.g)} 한 시간도 안 되어 끝까지 달라진다」고 여겨서 골랐다. 그럴 리 없는 빠르기다`); }
    const worse = c.still && E.reduce((s, q) => s + press(q.s) - press(q.z), 0) < -3 && E.filter((q) => q.z - q.s >= 5).sort((a, b) => press(b.z) - press(b.s) - press(a.z) + press(a.s))[0];
    if (worse && o) S.push(`${isare(worse.g)} ${R0(worse.s)} 아닌 ${R0(worse.z)}까지 갈 줄 알면서 ${o.s - o.z >= 1 ? `${j(NAME[o.g], '을/를')} ${R0(o.s)} 아닌 ${ro(R0(o.z))} 하려고` : `그 뒤로 ${j(NAME[o.g], '을/를')} 덜 견디려고`} 골랐다. 값을 매기는 셈이 이상해 보인다`);
    else if (c.still && !o && E.some((q) => q.z - q.s >= 5)) S.push(`나아질 줄 아는 느낌이 없고, ${isare(E.find((q) => q.z - q.s >= 5).g)} 늘 줄 알면서 골랐다`);
  }
  /* 느낌 하나가 100까지 간 채로 하루를 견디는 것보다 큰 값이면 셈이 터진 것이다 */ const burst = E.filter((q) => Math.abs(q.up) > 144000).sort((a, b) => Math.abs(b.up) - Math.abs(a.up))[0]; p.burst = burst ? 1 : undefined; if (burst) S.push(`${NAME[burst.g]} 하나를 ${worth(Math.abs(burst.up))} ${burst.up > 0 ? '덜' : '더'} 견딘다고 쳤다. 값을 매기는 셈이 이상해 보인다`);
  if (p.less) S.push(`「${act(p.less, p)}」부터 하는 것이 ${worth(c.sum - p.less.sum)} 덜 견디는데 이것을 골랐다`);
  return S;
};
/* ── 이상한 때 ── */
const CATS = [['되풀이', '지난 한 시간에 같은 일을 다섯 번 넘게 골랐다'], ['안 됨', '하려던 몸짓이 되지 않았다'], ['심함', '어느 느낌이 70을 넘었거나, 입은 것에 불이 붙었거나, 숨졌다'], ['어긋남', '내다본 느낌과 정말 느낌이 10 넘게 다르다'], ['이상함', '고른 까닭이 말이 안 되어 보인다. 화면이 스스로 짚은 것이라 틀릴 수도 있다']];
const find = () => {
  const o = { 되풀이: [], '안 됨': [], 심함: [], 어긋남: [], 이상함: [] }, seen = {};
  let run = -1e9;
  D.picks.forEach((p, i) => {
    const s = title(p).replace(/[\d.]+(m|kg|개)/g, ''), L = (seen[s] ??= []);
    L.push(p.t); while (L[0] < p.t - 3600) L.shift();
    p.many = L.length;
    if (L.length > 5) { if (p.t - run > 1800) o.되풀이.push({ t: p.t, say: `「${title(p)}」 한 시간에 ${L.length}번째` }); run = p.t; }
    const r = result(i);
    if (r.bad) o['안 됨'].push({ t: p.t, say: r.acts.filter(failed).map(did)[0] });
    if (r.off >= WIDE) o.어긋남.push({ t: p.t, say: `${NAME[r.L.reduce((a, b) => (b.off > a.off ? b : a)).g]}: ${Math.round(r.off)}만큼 어긋남` });
    if (p.L) { const c = mine(p), best = p.L.reduce((a, b) => (b.sum !== undefined && b.sum < a.sum ? b : a), c); if (best !== c && best.sum < c.sum - 1.7) p.less = best; }
    p.strange = strange(p); if (p.strange.length) o.이상함.push({ t: p.t, say: p.strange[0] });
  });
  const up = {};
  for (const f of D.feel) FEELS.forEach((g, k) => { if (f[k + 1] >= HARD && !up[g]) { up[g] = 1; o.심함.push({ t: f[0], say: `${NAME[g]} ${f[k + 1]}` }); } if (f[k + 1] < HARD - 15) up[g] = 0; });
  for (const q of Object.values(D.things)) { const n = q.L.find(([, s]) => s?.worn && s.lit); if (n) o.심함.push({ t: n[0], say: `${q.kind}에 불이 붙었다` }); }
  const dead = D.body.find((b) => b[4] === 2); if (dead) o.심함.push({ t: dead[0], say: '숨졌다' });
  o.심함.sort((a, b) => a.t - b.t);
  return o;
};
/* ── 하루를 줄인 것 ── */
const world = (t) => Object.entries(D.things).map(([id, o]) => { const i = at(o.L, t, (x) => x[0]); return { id, kind: o.kind, s: i < 0 ? null : o.L[i][1] }; }).filter((o) => o.s);
const where = (t) => { const i = Math.max(0, at(D.body, t, (b) => b[0])), a = D.body[i], b = D.body[i + 1]; if (!b || b[0] - a[0] > 12) return a; const k = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))); return [t, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3], a[4], a[5]]; };
const sampled = (t) => { const i = Math.max(0, at(D.feel, t, (f) => f[0])), a = D.feel[i], b = D.feel[i + 1]; if (!b) return a; const k = (t - a[0]) / (b[0] - a[0]); return a.map((v, n) => v + (b[n] - v) * k); };
/* 하루를 한 줄로 */ const total = () => { const ate = {}, did = { lie: 0, sit: 0, stand: 0 }; let slept = 0, far = 0, dead = null; for (const a of D.acts) if (a.do === 'gulp' && a.n > 0) { const w = a.like === 'hand' ? '든 것' : a.like; ate[w] = (ate[w] ?? 0) + a.n; } D.body.forEach((b, i) => { const e = D.body[i + 1]?.[0] ?? D.end, n = e - b[0]; if (b[4] === 2) dead ??= b[0]; if (dead) return; if (b[4] === 1) slept += n; did[b[3]] = (did[b[3]] ?? 0) + n; if (i) far += Math.hypot(b[1] - D.body[i - 1][1], b[2] - D.body[i - 1][2]); }); return `${D.broke ? `${hm(D.broke.t)}에 엔진이 고장으로 멈춰 거기까지만 있다 · ` : ''}${dead ? `${hm(dead)}에 숨졌다 · ` : ''}잔 때 ${slept ? span(slept) : '없음'} · 누움 ${span(did.lie)} · 앉음 ${span(did.sit)} · 삼킨 것 ${Object.entries(ate).map(([k, n]) => `${k} ${num(n)}${D.kinds[k]?.flows ? 'kg' : '개'}`).join(', ') || '없음'} · 걸은 길 ${num(far)}m`; };
/* 고른 때마다의 느낌도 하루 곡선에 넣는다. 띄엄띄엄 잰 것 사이를 이으면 그때의 느낌과 어긋난다 */ const fill = () => { if (D.full) return; const L = D.picks.map((p) => { const f = sampled(p.t); return [p.t, ...FEELS.map((g) => p.g[g] ?? 0), f[9], p.g.sick ?? 0, p.g.hurt ?? 0]; }); const dead = D.body.find((b) => b[4] === 2)?.[0]; /* 숨진 몸은 느끼지 않는다. 숨진 뒤에 잰 것은 곡선에 넣지 않는다 */ D.feel = [...D.feel, ...L].sort((a, b) => a[0] - b[0]).filter((f) => !(f[0] > dead)); D.dead = dead; D.full = 1; };
const rows = () => { const P = D.picks, S = P.map((p) => title(p).replace(/[\d.]+(m|kg|개)/g, '')), R = []; for (let i = 0; i < P.length; ) { let best = { q: 1, times: 1 }; for (const q of [1, 2, 3]) { let n = 1; while (i + (n + 1) * q <= P.length && Array.from({ length: q }, (_, k) => S[i + n * q + k] === S[i + k]).every(Boolean)) n++; if (n >= 3 && n * q > best.q * best.times) best = { q, times: n }; } R.push({ i, ...best, len: best.q * best.times }); i += best.q * best.times; } return R; };
/* 같은 마당 같은 때에 시작한 두 하루의 아침 30분을 견준다. 말은 모두 그 자료의 고름에서 나온다. 첫째가 고친 뒤, 둘째가 고치기 전이다 */ const DAWN = 1800;
const morning = () => {
  const end = D.t0 + DAWN, P = D.picks.filter((p) => p.t < end), [x0, x1, z0, z1] = D.see.water; let by = 0, down = 0, drink = 0;
  D.body.forEach((b, i) => { const n = Math.min(end, D.body[i + 1]?.[0] ?? D.end) - b[0]; if (b[0] >= end || n <= 0) return; if (Math.hypot(Math.max(x0 - b[1], 0, b[1] - x1), Math.max(z0 - b[2], 0, b[2] - z1)) < 2) by += n; if (b[3] === 'lie') down += n; });
  for (const a of D.acts) if (a.t <= end && a.do === 'gulp' && a.n > 0 && D.kinds[a.like]?.mat === '물') drink += a.n;
  return { P: P.map((p) => ({ t: p.t, say: title(p), why: because(mine(p), p), bad: p.strange[0], stay: p.key?.pose })), by, down, drink, odd: P.filter((p) => p.strange.length).length };
};
/* 숨졌으면 어떻게 숨졌나. 불붙은 것을 쥔 때와 그때의 고름, 입은 것에 불이 옮은 때를 자료에서 뽑는다 */ const held = (d) => Object.values(d.things).flatMap((o) => { const L = []; let a = null; o.L.forEach(([t, q]) => { const on = q?.hand && q.lit >= 2; if (on && a === null) a = t; if (!on && a !== null) { L.push({ kind: o.kind, a, b: t }); a = null; } }); if (a !== null) L.push({ kind: o.kind, a, b: d.end }); return L; }).sort((p, q) => p.a - q.a);
const deaths = (days) => days.map((d, n) => {
  const dead = d.body.find((b) => b[4] === 2)?.[0]; if (!dead) return '';
  D = d; fill(); moments(); const H = held(d).filter((h) => h.a < dead), lit = Object.values(d.things).flatMap((o) => o.L.filter(([t, q]) => q?.worn && q.lit && t <= dead).slice(0, 1).map(([t]) => ({ kind: o.kind, t }))).sort((a, b) => a.t - b.t)[0], hurt = (t) => R0(D.feel.reduce((a, f) => (f[0] <= t ? f : a), D.feel[0])[11] ?? 0), pick = (t) => D.picks.reduce((a, p) => (p.t <= t ? p : a), D.picks[0]),
    say = H.map((h, i) => { const p = pick(h.a); return `${hms(p.t)}에 「${esc(title(p))}」를 골라 ${hms(h.a)}에 그것을 ${i ? '다시 ' : ''}쥐었다. ${h.b < dead && h.b - h.a > 10 ? `${span(h.b - h.a)} 동안 놓지 않아 다친 정도가 ${hurt(h.a)}에서 ${hurt(h.b)}이 되었다.` : ''}`; }),
    past = days.filter((o) => o !== d && o.yard === d.yard).flatMap((o) => { const L = held(o); return L.length ? [`${esc(o.name)}에도 ${hms(L[0].a)}에 불붙은 ${esc(j(L[0].kind, '을/를'))} 쥐고 ${span(L[0].b - L[0].a)} 동안 놓지 않았다. ${o.body.some((b) => b[4] === 2) ? '' : '그때는 숨지지 않았다.'}`] : []; });
  return `<h2>${esc(d.name)}에는 ${hm(dead)}에 숨졌다</h2><p>${say.join(' ')}${lit ? ` ${hms(lit.t)}에 입은 ${esc(lit.kind)}에 불이 붙었고` : ''} ${hms(dead)}에 숨졌다.${past.length ? ' ' + past.join(' ') : ''}</p><button class="know go" data-day="${n}" data-t="${pick(H[0]?.a ?? dead).t}"><span class="when">${H.length ? '처음 쥔 고름을' : '마지막 고름을'} 본다 ▸</span></button>`;
}).join('');
const dawns = (days, i, j) => {
  if (!days[j] || i === j || days[i].yard !== days[j].yard || days[i].t0 !== days[j].t0) return '';
  const [now, was] = [i, j].map((n) => { D = days[n]; fill(); moments(); find(); return morning(); }), one = (m, k, n) => {
    const B = m.P.filter((p) => p.bad && p.t >= m.P[k].t), F = B.find((p) => p.stay) ?? B[0] ?? m.P[k], R = [...new Set(m.P.slice(m.P.indexOf(F) + 1).map((p) => p.say.replace(/^\d+m 옆 /, '')))].filter((x) => x !== F.say).slice(0, 3);
    return `<p><b>${esc(days[n].name)}</b>에는 ${hms(F.t)}에 「${esc(F.say)}」. ${esc(F.why)}${F.bad ? ` 화면이 이상하다고 짚은 까닭: ${esc(F.bad)}.` : ''}${R.length ? ` 이어서 ${R.map((x) => `「${esc(x)}」`).join(', ')}.` : ''} 30분 가운데 개울가에 있던 때 ${m.by < 30 ? '거의 없음' : span(m.by)}, 누워 있던 때 ${m.down < 30 ? '거의 없음' : span(m.down)}, 마신 물 ${num(m.drink)}kg, 이상한 고름 ${m.odd ? m.odd + '번' : '없음'}.</p><button class="know go" data-day="${n}" data-t="${F.t}"><span class="when">그 고름을 본다 ▸</span></button>`; };
  let k = 0; while (k < now.P.length && k < was.P.length && now.P[k].say === was.P[k].say) k++;
  if (k >= now.P.length || k >= was.P.length) return '';
  return `<h2>아침 30분이 이렇게 달라졌다</h2><p class="note">같은 마당, 같은 사람, 같은 때에 시작했다. ${k ? `둘 다 ${hms(now.P[0].t)}에 「${esc(now.P[0].say)}」${k > 1 ? `까지 ${k}번을 똑같이 고르고` : '부터 하고'}, 그다음에 갈린다.` : '첫 고름부터 갈린다.'}</p>${one(was, k, j)}${one(now, k, i)}`;
};
const brief = (d) => { const was = D; D = d; const s = total(); D = was; return s; };
const about = (d) => `${span(d.end - d.t0)} · 고른 것 ${d.picks.length}번 · ${d.mem ? `처음 기억: ${esc(d.mem)}` : '처음 기억: 엔진에 있는 것'} · 엔진 ${esc(d.at)}`;
/* 하루를 수로. 심한 때는 느낌마다 90을 넘긴 시간 */ const HARSH = 90;
/* till 까지만. 산 동안이 다른 두 하루를 견줄 때 같은 동안만 센다 */ const sums = (till = Infinity) => {
  const P = D.picks.filter((p) => p.t < till), o = { lived: 0, dead: null, slept: 0, lie: 0, sit: 0, far: 0, over: {}, food: {}, broke: D.broke && D.broke.t < till ? D.broke.t : null, picks: P.length, strange: P.filter((p) => p.strange?.length).length, again: P.filter((p) => p.many > 5).length, no: D.acts.filter((a) => a.t < till && failed(a)).length };
  D.body.forEach((b, i) => { const n = Math.min(till, D.body[i + 1]?.[0] ?? D.end) - b[0]; if (n <= 0) return; if (b[4] === 2) o.dead ??= b[0]; if (o.dead) return; if (b[4] === 1) o.slept += n; if (b[3] === 'lie') o.lie += n; if (b[3] === 'sit') o.sit += n; if (i) o.far += Math.hypot(b[1] - D.body[i - 1][1], b[2] - D.body[i - 1][2]); });
  const end = Math.min(till, o.dead ?? D.end); o.lived = end - D.t0;
  D.feel.forEach((f, i) => { const n = Math.min(end, D.feel[i + 1]?.[0] ?? end) - f[0]; if (n > 0) [...FEELS.map((g, k) => [g, f[k + 1]]), ['sick', f[10] ?? 0], ['hurt', f[11] ?? 0]].forEach(([g, v]) => { if (v >= HARSH) o.over[g] = (o.over[g] ?? 0) + n; }); });
  for (const a of D.acts) if (a.t < till && a.do === 'gulp' && a.n > 0) { const w = a.like === 'hand' ? '든 것' : a.like; o.food[w] = (o.food[w] ?? 0) + a.n; }
  return o;
};
/* 앞 판과 견준 말. A 지금, B 앞 판의 하루. 끝은 저마다 적고, 나머지는 둘 다 산 동안만 견준다. 달라진 것만 적는다 */ const versus = (A, B) => {
  const was = D, of = (d, t) => ((D = d), sums(t)), a = of(A), b = of(B), same = Math.min(a.lived, b.lived), x = of(A, A.t0 + same), y = of(B, B.t0 + same), h = (s) => (s < 60 ? '없음' : span(s)), n = (v) => (v ? v + '번' : '없음'), S = [], fate = (o) => (o.dead ? `${span(o.lived)}을 살고 ${hm(o.dead)}에 숨졌다` : o.broke ? `${span(o.lived)}을 살고 ${hm(o.broke)}에 엔진이 고장으로 멈췄다` : `${span(o.lived)}을 끝까지 살았다`);
  S.push(`이 판은 ${fate(a)}. 앞 판은 ${fate(b)}.`);
  if (Math.abs(a.lived - b.lived) > 1800) S.push(`둘 다 산 첫 ${span(same)}만 견주면:`);
  const two = (say, p, q, f, least) => { if (Math.abs(p - q) >= least) S.push(`${say} ${f(q)} → ${f(p)}.`); };
  if (x.slept < 60 && y.slept < 60) S.push('둘 다 한 번도 안 잤다.'); else two('잔 때', x.slept, y.slept, h, 600);
  two('누운 때', x.lie, y.lie, h, 3600); two('이상한 고름', x.strange, y.strange, n, 1); two('같은 일을 되풀이한 고름', x.again, y.again, n, 3); two('안 된 몸짓', x.no, y.no, n, 5);
  for (const g of new Set([...Object.keys(x.over), ...Object.keys(y.over)])) two(`${isare(g)} 90을 넘긴 때`, x.over[g] ?? 0, y.over[g] ?? 0, h, 1200);
  for (const k of new Set([...Object.keys(x.food), ...Object.keys(y.food)])) { const [p, q, u] = [x.food[k] ?? 0, y.food[k] ?? 0, A.kinds[k]?.flows ? 'kg' : '개']; if (Math.abs(p - q) > 0.35 * Math.max(1, p, q)) S.push(`삼킨 ${k} ${num(q)}${u} → ${num(p)}${u}.`); }
  D = was; return S.length > 1 + (S[1]?.endsWith(':') ? 1 : 0) ? S : [...S, '달라진 것이 거의 없다.'];
};
/* 구울 때 한 번 세어 두는 것. 화면은 이것을 받아 바로 뜬다 */ const ready = () => { fill(); moments(); const found = find(); return { found, rows: rows(), total: total(), sum: sums() }; };
