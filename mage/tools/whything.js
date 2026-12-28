/* ── 물건 하나를 여는 자리. tools/whypage.mjs 가 whypage.html 안에 그대로 넣는다. 성질의 말과 줄은 whyfacts.js(FACTS)에서 온다 ── */
let OBJ = null, SPOTID = null, OPEN = new Set(['now']), TURN = [0.6, 0.42];
const BACK = [], ORDER = new Map(Object.keys(FACTS.WORDS).map((k, i) => [k, i]));
const wasAt = (id, t) => { const L = D.things[id]?.L; if (!L) return null; const i = at(L, t, (x) => x[0]); return i < 0 ? null : L[i][1]; };
const isMe = (id) => id === 'me' || (D.meId !== undefined && +id === D.meId);
/* 그 자리의 땅이 어느 갈래인가 */ const landAt = (x, z) => { const { N, C } = D.matter, c = Math.floor((z + (N * C) / 2) / C) * N + Math.floor((x + (N * C) / 2) / C), L = D.lands[Math.max(0, at(D.lands, T, (q) => q[0]))]; if (!L) return null; let n = 0; for (let i = 0; i < L[2].length; i += 2) { n += L[2][i + 1]; if (c < n) return 'land ' + L[1][L[2][i]]; } return null; };
const landName = (id) => { const [soil, w] = JSON.parse(id.slice(5)); return +w > 0.02 ? '개울' : { 뻘: '뻘', 흙: '맨흙' }[soil] ?? soil; };
const nameOf = (id) => (isMe(id) ? '이 사람' : id === 'sky' ? '하늘과 날씨' : String(id).startsWith('land ') ? landName(id) : (() => { const o = D.things[id], s = wasAt(id, T) ?? o.L.filter(([, q]) => q).at(-1)?.[1] ?? {}; return [...looks(s), o.kind].join(' '); })());
const goneSay = (id) => { const L = D.things[id].L, i = at(L, T, (x) => x[0]); return i < 0 ? `아직 없다. ${hms(L[0][0])}에 생긴다` : `${hms(L[i][0])}에 없어졌다`; };
/* ── 그림: 조각을 크기대로 ── */
const V3 = { add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit: (a) => { const n = Math.hypot(...a) || 1; return a.map((v) => v / n); } };
const spinQ = (q, v) => { const [x, y, z, w] = q, u = [x, y, z], c = V3.cross(u, v), d = V3.cross(u, c); return [0, 1, 2].map((i) => v[i] + 2 * (w * c[i] + d[i])); };
const facesOf = (o) => {
  const F = [];
  if (o.rod) {
    const [a, b] = o.rod, v = V3.unit(V3.add(b, a, -1)), u = V3.unit(V3.cross(v, Math.abs(v[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), w = V3.cross(u, v), n = 16, R = Array.from({ length: n }, (_, i) => { const g = (i / n) * 2 * Math.PI; return V3.add(u.map((x) => x * Math.cos(g)), w, Math.sin(g)); });
    R.forEach((r, i) => { const s = R[(i + 1) % n]; F.push({ n: V3.unit(V3.add(r, s)), P: [V3.add(a, r, o.r), V3.add(a, s, o.r), V3.add(b, s, o.r), V3.add(b, r, o.r)], soft: 1 }); });
    F.push({ n: v.map((x) => -x), P: R.map((r) => V3.add(a, r, o.r)) }, { n: v, P: R.map((r) => V3.add(b, r, o.r)) });
    return F;
  }
  const [c, h, X] = o.plate ? [o.plate, [o.a, o.b, o.th], [o.u, o.v, V3.unit(V3.cross(o.u, o.v))]] : o.block ? [o.block, o.h, [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((v) => (o.q ? spinQ(o.q, v) : v))] : [o.c, o.h, [o.u ?? [1, 0, 0], o.v ?? [0, 1, 0], o.w ?? [0, 0, 1]]];
  for (let i = 0; i < 3; i++) for (const s of [1, -1]) { const [p, q] = [X[(i + 1) % 3], X[(i + 2) % 3]], [a, b] = [h[(i + 1) % 3], h[(i + 2) % 3]], m = V3.add(c, X[i], h[i] * s); F.push({ n: X[i].map((v) => v * s), P: [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([e, f]) => V3.add(V3.add(m, p, a * e), q, b * f)) }); }
  return F;
};
/* 지금의 조각들: 제 모양이 있으면 그것, 없으면 생김새의 것, 흐르는 것은 엔진이 센 무더기 */ const partsOf = (id) => {
  const me = isMe(id), o = D.things[me ? D.meId : id], own = (me ? D.shape : o?.shapes) ?? [], i = at(own, T, (x) => x[0]), kind = me ? '사람' : o?.kind;
  if (i >= 0) return own[i][1];
  const F = D.facts[me ? 'me' : id] ?? {}, B = [];
  for (const n in F) { const m = D.names[n].match(/^things\.(?:form\/boxes|of\/shape)\[(\d+)\]\/(c|h|u|v|w|r|rod\[(\d)\])$/); if (m) { const v = FACTS.at(F[n], T); if (v) m[3] !== undefined ? ((B[m[1]] ??= {}).rod ??= [])[m[3]] = v : ((B[m[1]] ??= {})[m[2]] = v); } }
  const L = B.filter((b) => b && ((b.c && b.h) || (b.rod?.length === 2 && b.r)));
  return L.length ? L : (D.matter.kinds[kind]?.known?.parts ?? []);
};
const paint = (c, id, big) => {
  const [x, w, h] = fit(c), L = partsOf(id); if (!L.length || !w || !h) return;
  const kind = isMe(id) ? '사람' : D.things[id].kind, s = isMe(id) ? {} : (wasAt(id, T) ?? {}), K = D.matter.kinds[kind], [ya, pi] = TURN, [cy, sy, cp, sp] = [Math.cos(ya), Math.sin(ya), Math.cos(pi), Math.sin(pi)], M = D.matter.mats,
    see = ([a, b, d]) => { const X = a * cy + d * sy, Z = -a * sy + d * cy; return [X, -(b * cp - Z * sp), Z * cp + b * sp]; },
    F = L.flatMap((o) => { const hue = K?.truth?.hue && L.length < 2 ? K.truth.hue : (M[o.mat ?? K?.known?.mat]?.hue ?? K?.known?.hue ?? [0.6, 0.6, 0.6]); return facesOf(o).map((f) => ({ ...f, hue })); }).map((f) => ({ ...f, Q: f.P.map(see), k: see(f.n) })).filter((f) => f.k[2] > 0.001).sort((a, b) => a.Q.reduce((s, q) => s + q[2], 0) / a.Q.length - b.Q.reduce((s, q) => s + q[2], 0) / b.Q.length),
    A = F.flatMap((f) => f.Q), lo = [0, 1].map((i) => Math.min(...A.map((q) => q[i]))), hi = [0, 1].map((i) => Math.max(...A.map((q) => q[i])));
  /* 견주어 볼 것: 작은 것 곁에는 달걀, 큰 것 곁에는 어른 */ const wide = Math.max(hi[0] - lo[0], hi[1] - lo[1]), ref = !big ? null : wide < 0.75 ? ['달걀', 0.044, 0.057] : ['어른', 0.42, 1.7], tall = ref ? Math.max(hi[1] - lo[1], ref[2]) : hi[1] - lo[1], all = hi[0] - lo[0] + (ref ? ref[1] + wide * 0.12 : 0), pad = big ? 14 : 3, foot = big ? 24 : 0, m = Math.min((w - 2 * pad) / all, (h - 2 * pad - foot) / tall), ox = (w - all * m) / 2 - lo[0] * m, oy = h - pad - foot - hi[1] * m;
  if (big) { x.fillStyle = 'rgba(0,0,0,.10)'; x.beginPath(); x.ellipse(ox + ((lo[0] + hi[0]) / 2) * m, oy + hi[1] * m - 2, ((hi[0] - lo[0]) / 2) * m * 1.05, Math.max(4, ((hi[0] - lo[0]) / 2) * m * 0.22), 0, 0, 7); x.fill(); }
  const sun = V3.unit([-0.35, 0.8, 0.5]), dark = 1 - 0.75 * Math.min(1, s.burnt ?? 0) - (s.lit ? 0.12 : 0);
  for (const f of F) { const g = (0.62 + 0.45 * Math.max(0, V3.dot(f.n, sun))) * dark; x.fillStyle = `rgb(${f.hue.map((v) => Math.round(Math.min(1, v * g * (s.wet ? 0.88 : 1)) * 255)).join()})`; x.strokeStyle = f.soft ? x.fillStyle : 'rgba(0,0,0,.28)'; x.lineWidth = f.soft ? 1 : 0.8; x.beginPath(); f.Q.forEach((q, i) => (i ? x.lineTo(ox + q[0] * m, oy + q[1] * m) : x.moveTo(ox + q[0] * m, oy + q[1] * m))); x.closePath(); x.fill(); x.stroke(); }
  if (s.lit > 1) { const a = ox + ((lo[0] + hi[0]) / 2) * m, b = oy + lo[1] * m + (hi[1] - lo[1]) * m * 0.25, k = big ? 1.6 : 0.6; for (const [d, z, col] of [[-12, 0.8, '#ff9a3c'], [12, 0.8, '#ff9a3c'], [0, 1.2, '#ffd25e']]) { x.fillStyle = col; x.beginPath(); x.moveTo(a + d * k, b - 26 * k * z); x.quadraticCurveTo(a + d * k + 12 * k * z, b, a + d * k, b + 9 * k * z); x.quadraticCurveTo(a + d * k - 12 * k * z, b, a + d * k, b - 26 * k * z); x.fill(); } }
  if (!big) return;
  const rx = ox + hi[0] * m + wide * 0.12 * m + (ref[1] * m) / 2, by = oy + hi[1] * m; x.strokeStyle = css('--soft'); x.lineWidth = 1.5; x.setLineDash([4, 3]); x.beginPath(); ref[0] === '달걀' ? x.ellipse(rx, by - (ref[2] * m) / 2, (ref[1] * m) / 2, (ref[2] * m) / 2, 0, 0, 7) : (x.arc(rx, by - ref[2] * m * 0.92, ref[2] * m * 0.075, 0, 7), x.roundRect(rx - (ref[1] * m) / 2, by - ref[2] * m * 0.83, ref[1] * m, ref[2] * m * 0.4, 5), x.roundRect(rx - ref[1] * m * 0.32, by - ref[2] * m * 0.43, ref[1] * m * 0.64, ref[2] * m * 0.43, 4)); x.stroke(); x.setLineDash([]);
  x.font = font(13, 500); x.fillStyle = css('--soft'); x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillText(ref[0], Math.min(w - 16, rx), h - 12);
  const u = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1].filter((v) => v * m < w * 0.28).at(-1) ?? 0.01; x.fillRect(12, h - 14, u * m, 2); x.fillRect(12, h - 18, 1.5, 8); x.fillRect(12 + u * m - 1.5, h - 18, 1.5, 8); x.textAlign = 'left'; x.fillText(FACTS.write('m', u), 18 + u * m, h - 12);
};
/* ── 줄 하나 ── */
const link = (v) => { const id = String(v).slice(1), me = isMe(id); return D.things[id] || me ? `<button class="lk" data-obj="${me ? 'me' : id}">${esc(nameOf(me ? 'me' : id))} ▸</button>` : '없다'; };
const val = (r) => (typeof r.v === 'string' && /^#\d+$/.test(r.v) ? link(r.v) : r.u === 'hue' && Array.isArray(r.v) ? `<i class="hue" style="background:${rgb(r.v)}"></i>` : esc(FACTS.write(r.u, r.v)));
/* 여느 것과 견주면. 재질은 이 땅의 재질 모두와, 성분은 성분 모두와, 나머지는 지금 마당에 있는 물건과 */ const peers = (r) => {
  if (typeof r.v !== 'number' || r.v <= 0 || ['b', 'n', 'at', 'at0', 'ember', 'raw', 'p100', '살'].includes(r.u)) return null;
  const M = new Map(), get = (o, p) => p.split('/').reduce((a, k) => a?.[k], o);
  if (r.on && /^(mat|stuff)\//.test(r.n)) { const [head, ...p] = r.n.split('/'); for (const [k, o] of Object.entries(head === 'mat' ? D.matter.mats : D.matter.stuff)) { const v = get(o, p.join('/')); if (typeof v === 'number' && v > 0) M.set(k, v); } }
  else if (r.src === 'live' && !isMe(OBJ) && D.things[OBJ]) { const i = D.names.indexOf(r.n); for (const id in D.facts) { const o = D.things[id]; if (!o || M.has(o.kind) || !D.facts[id][i] || !wasAt(id, T)) continue; const v = FACTS.at(D.facts[id][i], T); if (typeof v === 'number' && v > 0) M.set(o.kind, v); } M.set(D.things[OBJ].kind, r.v); }
  const L = [...M].sort((a, b) => a[1] - b[1]), a = Math.log(L[0]?.[1]), z = Math.log(L.at(-1)?.[1]);
  if (new Set(L.map((q) => q[1].toPrecision(2))).size < 3) return null;
  const mine = r.on && /^(mat|stuff)\//.test(r.n) ? r.on : D.things[OBJ].kind, under = L.filter((q) => q[1] < r.v * 0.97).at(-1), over = L.find((q) => q[1] > r.v * 1.03), same = L.filter((q) => q[0] !== mine && Math.abs(q[1] / r.v - 1) <= 0.03).map((q) => q[0]).slice(0, 2);
  return { X: L.map(([k, v]) => [k, ((Math.log(v) - a) / (z - a)) * 100]), x: ((Math.log(r.v) - a) / (z - a)) * 100, say: [same.length ? `${j(same.join(' · '), '과/와')} 비슷` : '', under && over ? `${under[0]}보다 크고 ${over[0]}보다 작다` : under ? '여기서 가장 크다' : '여기서 가장 작다'].filter(Boolean).join(', ') };
};
const line = (r, plain) => {
  const p = plain ? null : peers(r), f = plain ? '' : FACTS.feel(r.u, r.v), b = r.u === 'r' ? r.v * 100 : r.u === 'p100' ? r.v : null, note = [f, r.why].filter(Boolean).join('. ');
  return `<div class="fact" data-n="${esc(r.n)}${r.on ? '@' + esc(r.on) : ''}"><div class="fr"><span>${r.raw ? `<code>${esc(r.name)}</code>` : esc(r.name)}${r.who ? ` <em>${esc(r.who)}</em>` : ''}${r.src === 'known' ? ' <span class="tag">겉에 보임</span>' : ''}</span><b>${val(r)}</b></div>${b !== null && typeof b === 'number' ? `<div class="bar"><i style="width:${Math.max(0, Math.min(100, b))}%"></i></div>` : ''}${p ? `<div class="strip">${p.X.map(([, x]) => `<s style="left:${x}%"></s>`).join('')}<i style="left:${p.x}%"></i></div><p class="note">${esc(p.say)}</p>` : ''}${note ? `<p class="note">${esc(note)}</p>` : ''}</div>`;
};
const foldUp = (k, title, sum, body, sub) => `<button class="fold ${sub ? 'sub2' : ''}" data-fold="${esc(k)}" aria-expanded="${OPEN.has(k)}"><b>${esc(title)}</b><span>${sum}</span><i>${OPEN.has(k) ? '−' : '+'}</i></button>${OPEN.has(k) ? `<div class="folded">${body()}</div>` : ''}`;
const LISTS = { 'things.form/parts': '조각', 'things.of/shape': '지금 모양의 조각', 'things.form/boxes': '무더기의 모양', 'from.touches': '닿은 것', 'from.bonds.of': '열을 주고받는 것', 'from.mantle.ways': '몸의 열이 나가는 데', 'from.sunk': '잠긴 데', 'joins.of': '이음', 'from.currents': '바람과 물이 미는 것', 'mind/more': '살며 새로 알게 된 물건', 'mind/places': '다니는 데', 'mind/bit': '요사이 삼킨 것', 'bodies.of/did': '아직 마음에 안 전한 한 일', 'bodies.of/felt': '아직 마음에 안 전한 느낌', 'from.floors': '디딜 면' };
/* 한 무리의 줄들. 몇째가 있는 것은 하나씩 묶고, 재질과 성분은 저마다 묶는다 */ const rowsHtml = (g, L) => {
  const one = [], many = new Map(), on = new Map();
  for (const r of L) { const m = r.k.match(/^(.*?)\[\]\//); if (r.on) (on.get(r.on) ?? on.set(r.on, []).get(r.on)).push(r); else if (m && r.no.length) (many.get(m[1]) ?? many.set(m[1], new Map()).get(m[1])).set(r.no[0], [...(many.get(m[1]).get(r.no[0]) ?? []), r]); else one.push(r); }
  /* 앞줄과 값이 같으면 견줌을 거듭하지 않는다 */ return one.map((r, i) => line(r, i && one[i - 1].v === r.v && one[i - 1].u === r.u)).join('') + [...many].map(([k, M]) => foldUp(`${g}|${k}`, `${LISTS[k] ?? k} ${M.size}`, '', () => [...M].map(([i, R]) => `<div class="fact many"><p class="sub">${i + 1}. ${R.map((r) => `<span data-n="${esc(r.n)}">${esc(r.name)} <b>${val(r)}</b></span>`).join(' · ')}</p></div>`).join(''), 1)).join('') + [...on].map(([k, R]) => foldUp(`${g}|${k}`, k, `${R.length}가지`, () => R.map((r) => line(r)).join(''), 1)).join('');
};
const SUMS = { shape: ['things.form/wide', 'things.bulk', 'things.cave/L'], mat: ['things.firm', 'from.now/*/hold', 'truth/rub'], heat: ['fire.of/W', 'from.cloak.of/lead', 'from.air/T'], water: ['things.own', 'from.float.draft', 'things.sips'], food: ['things.meal/kcal', 'things.meal/L', 'things.meal/harm'], now: ['things.kg', 'things.of/s/heat', 'things.of/s/wet', 'things.of/s/sere', 'things.of/s/burnt', 'things.of/s/rot'], place: ['from.covers', 'from.see.lit', 'from.air/T'], body: ['bodies.of/tall', 'bodies.of/age', 'from.lift'], mind: [], land: ['ground.damp', 'from.soil/hard'], sky: ['sky.air', 'sky.wind', 'sky.sun'], seen: ['known/count', 'known/see[]'] };
/* 크게 보일 것 */ const stats = (id, R) => {
  const g = (k) => R.find((r) => r.k === k)?.v, S = [], add = (l, v, n = '', bar) => S.push({ l, v, n, bar }), W = FACTS.write, lo = g('things.form/lo'), hi = g('things.form/hi'), mats = [...new Set([g('known/mat'), ...R.filter((r) => /parts\[\]\/mat$/.test(r.k)).map((r) => r.v)].filter(Boolean))], cm = (v) => (v >= 1 ? v.toFixed(2).replace(/0$/, '') + 'm' : +(v * 100).toPrecision(2) + 'cm');
  if (id === 'sky') { add('기온', W('C', g('sky.air'))); add('바람', W('m/s', g('sky.wind'))); add('볕', W('r', g('sky.sun')), '', g('sky.sun') * 100); add('비', g('sky.rain') ? W('x', g('sky.rain')) : '안 온다'); return S; }
  if (String(id).startsWith('land ')) { add('무엇', landName(id)); const w = g('ground.water'); add(w > 0.02 ? '물 깊이' : '젖은 만큼', w > 0.02 ? W('m', w) : W('r', g('ground.damp')), '', w > 0.02 ? undefined : g('ground.damp') * 100); add('단단함', W('Pa', g('from.soil/hard'))); add('높이', W('m', g('ground.y'))); return S; }
  if (isMe(id)) { add('키', W('m', g('bodies.of/tall'))); add('몸무게', W('kg', g('things.kg'))); add('나이', `${g('bodies.of/age')}살`, W('sex', g('bodies.of/sex'))); add('들 수 있는 무게', W('kg', g('from.lift')), FACTS.feel('kg', g('from.lift'))); add('몸이 내는 열', W('W', g('bodies.of/warm') ?? 0)); add('뱃속', W('L', g('things.fed') ?? 0)); return S; }
  add('재질', mats.join(' · '));
  if (lo && hi) { const d = [0, 1, 2].map((i) => hi[i] - lo[i]); add('크기', D.matter.kinds[D.things[id].kind].known.flows ? W('L', g('things.bulk')) : `${cm(d[0]).slice(-2) === cm(d[2]).slice(-2) ? cm(d[0]).slice(0, -2) : cm(d[0])}×${cm(d[2])}`, D.matter.kinds[D.things[id].kind].known.flows ? '차지하는 부피' : `높이 ${cm(d[1])}`); }
  add('무게', W('kg', g('things.kg') ?? 0), FACTS.feel('kg', g('things.kg')));
  const c = g('things.cave/L'), room = g('things.room'), kcal = g('things.meal/kcal'), n = g('things.of/n') ?? 1, food = kcal > 20 && g('things.mix/food') > 0.2;
  if (c) add('담는 양', W('L', c), `${W('L', Math.max(0, c - room))} 찼다`, (1 - room / c) * 100);
  if (g('fire.of/W')) add('불의 세기', W('W', g('fire.of/W')), FACTS.feel('W', g('fire.of/W')));
  if (food) { add('신선도', W('r', 1 - (g('things.of/s/rot') ?? 0)), `물기 ${W('r', 1 - (g('things.of/s/sere') ?? 0))} 남음`, (1 - (g('things.of/s/rot') ?? 0)) * 100); add('익은 만큼', W('r', g('things.of/s/set') ?? 0), '', (g('things.of/s/set') ?? 0) * 100); add('먹으면', W('kcal', kcal), FACTS.feel('kcal', kcal)); }
  if (g('things.of/s/burnt') > 0.005) add('탄 만큼', W('r', g('things.of/s/burnt')), '', g('things.of/s/burnt') * 100);
  if (g('things.of/s/wet') > 0.02) add('젖은 만큼', W('r', g('things.of/s/wet')), '', g('things.of/s/wet') * 100);
  add('온도', W('C', g('things.of/s/heat') ?? g('from.air/T') ?? 0), g('things.of/s/heat') === undefined ? '둘레와 같다' : '');
  if (S.length < 6) add('물에 놓으면', g('from.float.draft') !== undefined ? '뜬다' : D.matter.kinds[D.things[id].kind].known.flows ? '섞인다' : '가라앉는다', g('from.float.draft') !== undefined ? `${W('m', g('from.float.draft'))} 잠긴다` : '');
  if (n !== 1 && !D.matter.kinds[D.things[id].kind].known.flows) add('남은 양', `${num(n)}개`);
  return S.slice(0, 9);
};
/* 이 사람이 무엇으로 알고 있나 */ const mindOf = (id) => { const L = D.known?.[id]; if (!L || wasAt(id, T)?.gut) return null; const i = at(L, T, (x) => x[0]); if (i < 0) return null; const [t, v, seen] = L[i]; return { t, v, seen: seen && Math.min(seen, T) }; };
const gap2 = (id) => { const s = wasAt(id, T), k = mindOf(id); if (!s || !k) return []; if (!k.v) return ['여기 이것이 있는 줄 모른다']; const a = looks({ ...s, foul: s.foul }), b = looks(k.v.look), L = [...a.filter((x) => !b.includes(x)).map((x) => `${x} 것을 모른다`), ...b.filter((x) => !a.includes(x)).map((x) => `아직 ${x} 줄 안다`)]; if (Math.abs((k.v.n ?? 1) - s.n) > 0.15 * Math.max(0.5, s.n)) L.push(`${num(k.v.n)}${D.matter.kinds[D.things[id].kind].known.flows ? 'kg' : '개'}인 줄 안다`); return L; };
const knows = (id, R) => {
  const k = mindOf(id), s = wasAt(id, T), un = D.matter.kinds[D.things[id].kind].known.flows ? 'kg' : '개';
  if (!k) return '<p class="sub">아직 이 사람이 돌아보기 앞이다.</p>';
  if (!k.v) return `<p>이 사람은 지금 여기 이것이 있는 줄 모른다. 마음에는 번호가 없어, 같은 물건이 0.4m 안에 있다고 여기면 이것으로 쳤다.</p>`;
  const real = [...looks(s ?? {}), D.things[id].kind].join(' '), mine = thing(k.v.kin), base = D.kin[k.v.kin], same = (q) => D.kin[q] && D.kin[q].like === base?.like && looks(D.kin[q].look).join() === looks(base.look).join(), B = D.keys.map((q, i) => [q, i]).filter(([q]) => { const [a, b] = (q.startsWith('l ') ? q.slice(2) : q).split(' '); return 'enuo'.includes(a) && same(b); }), show = B.map(([q, i]) => ({ q, i, s: known(i, T), v: know(i, T) })).filter((o) => o.v && Object.keys(o.v[1]).length);
  return `<div class="two"><div><h3>참으로는</h3><p>${esc(real)}</p><p class="sub">${s ? `${num(s.n)}${un}` : '지금은 없다'}</p></div><div><h3>이 사람은</h3><p>${esc(mine)}</p><p class="sub">${num(k.v.n)}${un} · ${k.seen ? `${span(Math.max(0, T - k.seen))} 앞에 봄` : ''}</p></div></div>${gap2(id).map((x) => `<p><span class="tag bad">어긋남</span> ${esc(x)}</p>`).join('')}
<h3>이것을 어떻게 하면 어떻게 되더라 ${show.length}</h3>${show.map((o) => `<div class="know"><p>${esc(say(o.q))}</p><p class="sub">${o.s}</p><span class="note">${o.v[2].length ? '겪으며 고친 앎' : inborn(o.i, T)}</span></div>`).join('') || '<p class="sub">아직 떠올린 적이 없다</p>'}
<h3>눈으로 알 수 있는 칸</h3>${R.filter((r) => r.src === 'known').map((r) => line(r, 1)).join('')}`;
};
/* 언제 무슨 일이 있었나. 자리와 모습이 바뀐 때에서 */ const story = (id) => {
  const o = D.things[id], un = D.matter.kinds[o.kind].known.flows ? 'kg' : '개', E = [], where = (s) => (!s ? '' : s.hand ? 'hand' : s.worn ? 'worn' : s.gut ? 'gut' : s.in !== undefined ? 'in' : 'p');
  let z = null;
  for (const [t, s] of o.L) {
    const a = where(z), b = where(s), add = (who, say) => E.push({ t, who, say });
    if (!z && s) t > D.t0 + 2 && add('', b === 'gut' ? '한 입 떼어 삼켰다' : b === 'p' && s.broken ? '갈라져 생겼다' : '생겼다');
    else if (z && !s) add('', a === 'gut' ? '다 삭았다' : z.lit ? '다 탔다' : '없어졌다');
    else if (z && s) {
      if (a !== b) add(b === 'hand' || a === 'hand' || b === 'gut' ? '이 사람이' : '', { hand: '쥐었다', worn: '입었다', gut: '삼켰다', in: `${j(D.things[s.in]?.kind ?? '그릇', '에/에')} 담았다`, p: a === 'hand' ? '놓았다' : a === 'in' ? '쏟아졌다' : '내려놓였다' }[b]);
      else if (b === 'p' && Math.hypot(s.p[0] - z.p[0], s.p[2] - z.p[2]) > 0.12) add('', `${num(Math.hypot(s.p[0] - z.p[0], s.p[2] - z.p[2]))}m 옮겨졌다`);
      if ((s.lit ?? 0) > 1 && !((z.lit ?? 0) > 1)) add('', '불이 붙었다'); else if ((z.lit ?? 0) > 1 && !((s.lit ?? 0) > 1)) add('', s.lit ? '불꽃이 꺼지고 숯이 되었다' : '불이 꺼졌다');
      if (s.broken && !z.broken) add('', '조각났다'); if (s.cooked && !z.cooked) add('', '익었다');
      if (Math.abs(s.n - z.n) > 0.04) add(b === 'hand' || un === 'kg' ? '' : '', `${num(Math.abs(s.n - z.n))}${un} ${s.n < z.n ? '줄었다' : '늘었다'}`);
    }
    z = s;
  }
  /* 잇따라 준 것은 한 줄로 */ const L = []; for (const e of E) { const p = L.at(-1), n = e.say.match(/^([\d.]+)(kg|개|m) (줄었다|늘었다|옮겨졌다)$/); if (p && n && p.kind === n[3] && e.t - p.to < 120) { p.sum += +n[1]; p.to = e.t; p.say = `${num(p.sum)}${n[2]} ${n[3]}`; } else L.push({ ...e, to: e.t, kind: n?.[3], sum: n ? +n[1] : 0 }); }
  return L;
};
const MAIN = /^(things\.of\/(s\/|n$)|things\.(kg|room|own)$|fire\.of\/W|from\.cloak\.of\/lead|things\.meal\/kcal|bodies\.of\/(g|wounds|sick|warm|arm\/weak)|from\.(air\/T|see\.lit|burn\.warmth\/q)|sky\.(air|sun|light|wind|rain)|ground\.(damp|water))/;
const trail = (id, R) => {
  const E = isMe(id) || !D.things[id] ? [] : story(id), C = R.filter((r) => r.S && typeof r.v === 'number' && !['at', 'at0', 'n'].includes(r.u) && new Set(r.S.filter((v, i) => i % 2 && typeof v === 'number')).size > 2), row = (r) => { const V = r.S.filter((v, i) => i % 2 && typeof v === 'number'); return `<div class="fact"><div class="fr"><span>${esc(r.name)}${r.who ? ` <em>${esc(r.who)}</em>` : ''}</span><b>${val(r)}</b></div><canvas class="spark" data-w="1" data-s="${D.names.indexOf(r.n)}" aria-hidden="true"></canvas><p class="note">${esc(FACTS.write(r.u, Math.min(...V)))} ~ ${esc(FACTS.write(r.u, Math.max(...V)))}</p></div>`; }, A = C.filter((r) => MAIN.test(r.n)), B = C.filter((r) => !MAIN.test(r.n));
  return `${E.length ? `<h3>언제 무슨 일이 있었나 ${E.length}</h3>${E.map((e) => `<button class="log sec ${e.t <= T && T < e.t + 30 ? 'now' : ''}" data-t="${e.t}"><time>${hms(e.t).slice(0, 8)}</time><span>${e.who ? `<b>${e.who}</b> ` : ''}${esc(e.say)}</span></button>`).join('')}` : isMe(id) ? '<p class="sub">이 사람이 한 일은 일지 칸에 있다.</p>' : '<p class="sub">이날 아무도 만지지 않았고, 자리도 모습도 그대로다.</p>'}
${A.length ? `<h3>시간에 따라</h3>${A.map(row).join('')}` : ''}${B.length ? foldUp('trail|more', `셈에서 나온 값의 자취 ${B.length}`, '', () => B.map(row).join(''), 1) : ''}`;
};
const thingView = (id) => {
  const R = FACTS.rowsOf(D, isMe(id) ? 'me' : id, T).sort((a, b) => (ORDER.get(a.k) ?? 1e4) - (ORDER.get(b.k) ?? 1e4)), real = isMe(id) || D.things[id], gone = D.things[id] && !isMe(id) && !wasAt(id, T), S = R.length ? stats(id, R) : [], N = isMe(id) || !D.things[id] ? [] : gap2(id), kin = R.filter((r) => ['things.of/at/in', 'things.of/at/hand', 'things.of/at/hand[]', 'things.of/at/worn', 'things.of/at/on', 'things.of/at/gut', 'things.in[]', 'things.held[]', 'things.worn[]', 'things.back[]', 'things.on[]', 'things.gut[]'].includes(r.k)), groups = Object.keys(FACTS.GROUPS).map((g) => [g, R.filter((r) => r.g === g)]).filter(([, L]) => L.length), k = !isMe(id) && D.things[id] && mindOf(id);
  return `${real ? '<div class="pic"><canvas id="pic" aria-label="크기대로 그린 모양. 끌면 돌아간다"></canvas></div>' : ''}
${gone ? `<div class="odd"><b>지금은 없다</b><p>${goneSay(id)}.</p></div>` : ''}
<div class="stats">${S.map((s) => `<div><span>${s.l}</span><b>${esc(s.v)}</b>${s.bar !== undefined ? `<div class="bar"><i style="width:${Math.max(0, Math.min(100, s.bar))}%"></i></div>` : ''}${s.n ? `<small>${esc(s.n)}</small>` : ''}</div>`).join('')}${'<div></div>'.repeat((3 - (S.length % 3)) % 3)}</div>
${kin.length ? `<div class="kin">${[...kin.reduce((M, r) => M.set(r.name, [...(M.get(r.name) ?? []), r]), new Map())].map(([n, L]) => `<div><span>${esc(n)}</span>${L.map(val).join('')}</div>`).join('')}</div>` : ''}
${N.length ? `<div class="odd"><b>이 사람이 잘못 알거나 모르는 것</b><p>${N.map(esc).join(' · ')}.</p></div>` : k?.v ? `<p class="note">이 사람은 이것을 「${esc(thing(k.v.kin))}」${j(thing(k.v.kin), '으로/로').slice(thing(k.v.kin).length)} 안다. 참과 어긋난 데가 없다.</p>` : ''}
${isMe(id) || String(id).startsWith('land ') ? '<button class="know go" data-obj="sky"><span class="when">하늘과 날씨 ▸</span></button>' : ''}
<div class="folds">${groups.map(([g, L]) => foldUp(g, FACTS.GROUPS[g], (SUMS[g] ?? []).map((q) => L.find((r) => r.k === q)).filter(Boolean).slice(0, 2).map((r) => `${esc(r.name)} ${esc(FACTS.write(r.u, r.v))}`).join(' · ') || `${L.length}가지`, () => rowsHtml(g, L))).join('')}
${D.things[id] && !isMe(id) ? foldUp('know', '이 사람이 아는 것', N.length ? '<span class="tag bad">어긋남</span>' : '', () => knows(id, R)) : ''}${foldUp('trail', '달라진 자취', '', () => trail(id, R))}</div>
<p class="note" style="margin-top:12px">${hms(T)}의 값 ${R.length}가지. 자료에 적힌 칸과 엔진이 셈해 내는 것을 모두 꺼냈다. 말로 옮기지 못한 칸은 원래 이름 그대로 둔다.</p>`;
};
const sparks = (L) => { for (const c of L.querySelectorAll('canvas[data-s]')) { const S = D.facts[isMe(OBJ) ? 'me' : OBJ][c.dataset.s], [x, w, h] = fit(c), V = S.filter((v, i) => i % 2 && typeof v === 'number'), lo = Math.min(...V), hi = Math.max(...V), X = (t) => ((t - D.t0) / (D.end - D.t0)) * w, Y = (v) => h - 3 - ((v - lo) / (hi - lo || 1)) * (h - 6); x.strokeStyle = css('--line'); x.beginPath(); x.moveTo(0, h - 0.5); x.lineTo(w, h - 0.5); x.stroke(); x.strokeStyle = css('--curve'); x.lineWidth = 2; x.lineJoin = 'round'; x.beginPath(); let on = 0; for (let i = 0; i < S.length; i += 2) { const v = S[i + 1], e = S[i + 2] ?? D.end; if (typeof v !== 'number') { on = 0; continue; } on ? x.lineTo(X(S[i]), Y(v)) : x.moveTo(X(S[i]), Y(v)); x.lineTo(X(e), Y(v)); on = 1; } x.stroke(); x.fillStyle = css('--ink'); x.fillRect(X(T) - 1, 0, 2, h); } };
const openThing = (id, back) => { if (OBJ !== null && !back && OBJ !== id) BACK.push(OBJ); OBJ = id; playing = false; bars(); show(1); $('list').scrollTop = 0; };
const shutThing = () => { OBJ = null; BACK.length = 0; bars(); show(1); $('list').scrollTop = 0; };
/* 한 줄에 그림 하나와 이름과 눈에 띄는 것 */ const pickRow = (id) => { const me = isMe(id), s = me ? null : wasAt(id, T), land = id === 'sky' || String(id).startsWith('land '); const F = land ? null : FACTS.rowsOf(D, me ? 'me' : id, T), g = (k) => F?.find((r) => r.k === k)?.v; return `<button class="pickone" data-obj="${esc(id)}">${land ? `<i class="hue big" style="background:${id === 'sky' ? 'linear-gradient(#7db4d8,#dbe9f0)' : +JSON.parse(id.slice(5))[1] > 0.02 ? 'var(--water)' : rgb(D.matter.mats[D.matter.ground.mat]?.hue)}"></i>` : `<canvas data-w="1" data-pic="${esc(id)}"></canvas>`}<span><b>${esc(nameOf(id))}</b><br><span class="sub">${land ? '' : me ? `${FACTS.write('m', g('bodies.of/tall'))} · ${FACTS.write('kg', g('things.kg'))}` : [FACTS.write('kg', g('things.kg') ?? 0), g('things.meal/kcal') > 20 && g('things.mix/sap') > 0.1 ? `물기 ${FACTS.write('r', 1 - (g('things.of/s/sere') ?? 0))}` : '', g('things.of/s/heat') !== undefined ? FACTS.write('C', g('things.of/s/heat')) : '', s?.p ? `(${s.p[0]}, ${s.p[2]})` : s?.hand ? '손에' : s?.worn ? '입고 있다' : s?.in !== undefined ? `${D.things[s.in]?.kind} 안` : s?.gut ? '뱃속' : ''].filter(Boolean).join(' · ')}</span></span></button>`; };
/* 같은 것이 넷 넘으면 하나로 접어 둔다. 펴면 낱낱이 나온다 */ const MANY = 3, bunch = (L) => { const M = new Map(); for (const id of L) { const k = isMe(id) || !D.things[id] ? id : nameOf(id); (M.get(k) ?? M.set(k, []).get(k)).push(id); } return [...M]; };
const choose = (title, L) => {
  const S = $('sheet-body'), one = (q) => bunch(q).map(([k, I]) => (I.length > MANY ? `<details class="bunch"><summary><canvas data-w="1" data-pic="${esc(I[0])}"></canvas><span><b>${esc(k)} ${I.length}</b><br><span class="sub">펴서 하나씩 고른다</span></span><i>▸</i></summary><div data-ids="${I.map(esc).join('|')}"></div></details>` : I.map(pickRow).join(''))).join('');
  sheet(title, L.map((q) => `${q.h ? `<h3>${esc(q.h)}</h3>` : ''}${one(q.L)}`).join(''));
  const draw = (e) => { for (const c of e.querySelectorAll('canvas[data-pic]')) paint(c, c.dataset.pic, 0); }; draw(S);
  for (const d of S.querySelectorAll('details')) d.addEventListener('toggle', () => { const b = d.querySelector('[data-ids]'); if (d.open && !b.innerHTML) { b.innerHTML = b.dataset.ids.split('|').map(pickRow).join(''); draw(b); } });
};
const everything = () => { const O = world(T), M = new Map(); for (const o of O) (M.get(o.kind) ?? M.set(o.kind, []).get(o.kind)).push(o.id); choose('여기 있는 것 모두', [{ L: ['me', 'sky', landAt(0, 0), landAt((D.see.water[0] + D.see.water[1]) / 2, 0)].filter(Boolean) }, { h: '물건', L: [...M].filter(([k]) => k).flatMap(([, L]) => L) }]); };
/* 누른 데. 손가락 하나 너비 안에 여럿이면 고르게 한다 */ const poke = (a, b) => {
  const H = SPOTS.map((q) => ({ ...q, d: Math.hypot(Math.max(0, Math.abs(q.a - a) - q.w), Math.max(0, Math.abs(q.b - b) - q.d)) })).filter((q) => q.d < 20).sort((p, q) => p.d - q.d), me = Math.hypot(MAP.me[0] - a, MAP.me[1] - b) < 26, land = landAt(MAP.x0 + (a - MAP.ox) / MAP.m, MAP.z0 + (b - MAP.oz) / MAP.m), G = H.length > 1 ? SPOTS.filter((q) => H.some((h) => h.say === q.say && Math.hypot(h.a - q.a, h.b - q.b) < MAP.m * 2)) : H, near = [...new Set([...H, ...G].map((q) => q.id))], L = [...(me ? ['me', ...world(T).filter((o) => o.s.hand || o.s.worn).map((o) => o.id)] : []), ...near];
  if (!L.length) return land && openThing(land); if (L.length === 1) return openThing(L[0]); choose('무엇을 볼까', [{ L }, ...(land ? [{ h: '그 밑', L: [land] }] : [])]);
};
