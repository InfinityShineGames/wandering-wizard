// 물건 하나에 대해 엔진과 자료가 말할 수 있는 것을 모두 꺼낸다. 하루 보기(tools/why.mjs)가 쓴다
// 자료의 칸(생김새 · 재질 · 성분)과 상태의 칸은 있는 그대로 훑는다. 목록이 없으므로 새 칸은 저절로 나온다
// 엔진이 셈해 내는 것은 읽는 함수마다 READS 에 한 줄이다: 어떻게 묻는지(함수)이거나, 왜 물건 하나의 성질이 아닌지(글). 어느 쪽도 아니면 tests/facts.test.js 가 떨어진다
const /* 여러 물건을 견주거나 길과 눈을 재는 셈 */ PAIR = '둘 이상을 견주거나 점과 점 사이를 재는 셈이라 물건 하나의 성질이 아니다',
  /* 힘을 주어야 나오는 것 */ DEED = '어떤 몸짓이나 힘을 주어야 나오는 값이다',
  BOOK = '붙들어 둔 셈과 바뀐 차례를 적는 장부다',
  FIXED = '모든 물건에 같은 수 하나다',
  ALL = '온 세계를 늘어놓는 것이다',
  SAME = (s) => `${s}에 이미 있는 것을 다시 센 값이다`;
/* 땅의 한 점에서 묻는 것은 land 가, 하늘에서 묻는 것은 heaven 이 부른다 */ const LAND = '땅의 한 점에서 묻는다(land)',
  SKY = '하늘에서 묻는다(heaven)';
const WAYS = ['cut', 'split', 'press', 'rub'];
const tried = (f) => {
  const L = Object.fromEntries(WAYS.map((w) => [w, f(w)]).filter(([, v]) => v));
  return Object.keys(L).length ? L : undefined;
};
const turn = (m) => m && { into: m.r.into ?? m.r.gives ?? m.r.to, of: m.r.of, work: m.r.work, heat: m.heat };
/* 조각마다 묻는 것은 이름과 재질이 같은 조각이면 한 번만 */ const each = (x, f) => {
  const M = {};
  x.parts.forEach((q, i) => {
    const n = [q.name ?? '몸', q.mat].filter(Boolean).join(' · ');
    if (!(n in M)) M[n] = f(i);
  });
  return Object.values(M).some((v) => v !== undefined && v !== null) ? M : undefined;
};
// k 번호, x { T things, F from, own, t, p 자리, o 물건, b 몸, f 모양, parts 조각들 }
export const READS = {
  /* ── 물건 ── */
  'things.room': (k, x) => (x.T.cave(k) ? x.T.room(k) : undefined),
  'things.bulk': (k, x) => x.T.bulk(k, x.o.n),
  'things.cave': (k, x) => x.T.cave(k) ?? undefined,
  'things.thin': (k, x) => x.T.thin(k),
  'things.open': (k, x) => x.T.open(k),
  'things.dry': (k, x) => x.T.dry(k),
  'things.mix': (k, x) => (({ rows, ...m }) => m)(x.T.mix(x.o) ?? {}),
  'things.made': (k, x) => x.T.made(x.o),
  'things.grain': (k, x) => x.T.grain(k),
  'things.binds': (k, x) => x.T.binds(k),
  'things.bears': (k, x) => x.T.bears(k),
  'things.unit': (k, x) => x.T.unit(k),
  'things.apart': DEED,
  'things.span': (k, x) => x.T.span(k),
  'things.soaked': (k, x) => x.T.soaked(k) || undefined,
  'things.warmth': (k, x) => x.T.warmth(k),
  'things.mixed': DEED,
  'things.stands': (k, x) => x.T.stands(k) || undefined,
  'things.firm': (k, x) => x.T.firm(k),
  'things.own': (k, x) => x.T.own(k),
  'things.leaves': (k, x) => x.T.leaves(k),
  'things.spare': (k, x) => x.T.spare(k) || undefined,
  'things.visc': (k, x) => x.T.visc(k),
  'things.fluid': (k, x) => x.T.fluid(k) || undefined,
  'things.thaws': '한 줄로 안 되는 목록이다. 녹은 만큼은 상태(thaw)로, 녹는 온도는 성분(stuff/melts)으로 보인다',
  'things.lost': (k, x) => x.T.lost(k),
  'things.damp': (k, x) => x.T.damp(k),
  'things.holds': (k, x) => x.T.holds(k),
  'things.meal': (k, x) => x.T.meal(x.o),
  'things.sips': (k, x) => x.T.sips(k),
  'things.of': (k, x) => (({ k: _, kind, ...o }) => o)(x.o),
  'things.all': ALL,
  'things.hot': ALL,
  'things.in': (k, x) => refs(x.T.in(k)),
  'things.gut': (k, x) => refs(x.T.gut(k)),
  'things.lump': (k, x) => x.T.lump(k, 1),
  'things.fed': (k, x) => (x.b ? x.T.fed(k) : undefined),
  'things.held': (k, x) => refs(x.T.held(k)),
  'things.worn': (k, x) => refs(x.T.worn(k)),
  'things.back': (k, x) => refs(x.T.back(k)),
  'things.kept': SAME('things.in · held · worn · back · on · gut'),
  'things.at': (k, x) => x.T.at(k, x.t),
  'things.mid': SAME('things.at 과 모양의 가운데'),
  'things.seat': PAIR,
  'things.on': (k, x) => refs(x.T.on(k)),
  'things.pose': (k, x) => x.T.pose(k) ?? undefined,
  'things.still': (k, x) => x.T.still(k),
  'things.lies': (k, x) => x.T.lies(k),
  'things.near': PAIR,
  'things.boxes': SAME('things.form 과 things.at'),
  'things.form': (k, x) => (({ boxes, parts, ...f }) => ({ ...f, parts: x.o.shape ? undefined : parts, boxes: f.flows ? boxes : undefined }))(x.f),
  'things.formOf': SAME('things.form'),
  'things.kg': (k, x) => x.T.kg(k),
  'things.weighs': SAME('things.kg'),
  'things.load': (k, x) => x.T.load(k),
  'things.total': ALL,
  'things.ways': BOOK,
  'things.vol': (k, x) => x.T.vol(x.o.kind, x.o.n),
  'things.since': BOOK,
  'things.end': BOOK,
  'things.last': BOOK,
  'things.moved': BOOK,
  /* ── 이음 · 몸 · 불 · 자라는 것 ── */
  'joins.of': (k, x) => list(x.own.joins.read.of(k).map((j) => ({ ...j, cap: x.F.cap(j), ...(j.by.k === undefined ? {} : { snaps: x.F.bound(j).snaps }) }))),
  'joins.all': ALL,
  'joins.get': SAME('joins.of'),
  'joins.was': BOOK,
  'bodies.of': (k, x) => x.b && (({ k: _, ...b }) => b)(x.b),
  'bodies.all': ALL,
  'bodies.meat': SAME('bodies.of'),
  'fire.of': (k, x) => ((f) => f && (({ k: _, ...q }) => q)(f))(x.own.fire.read.of(k)),
  'fire.all': ALL,
  'growth.of': (k, x) => x.own.growth.read.of(k) ?? undefined,
  'growth.get': SAME('growth.of'),
  'growth.all': ALL,
  'growth.size': ALL,
  'blows.all': ALL,
  'news.due': ALL,
  'news.next': ALL,
  'news.hums': ALL,
  /* ── 닿음과 받침 ── */
  'from.up': DEED,
  'from.under.at': DEED,
  'from.under.of': (k, x) => (x.b && x.o.shape?.[0].pose !== 'stand' ? (x.F.under.of(k) ?? undefined) : undefined),
  'from.rise.plan': DEED,
  'from.rise.lifts': DEED,
  'from.together': DEED,
  'from.hangs': (k, x) => ((h) => h && { N: h.N })(x.still ? x.F.hangs(k) : null) ?? undefined,
  'from.rise.pressed': DEED,
  'from.rise.slides': DEED,
  'from.rise.pushes': DEED,
  'from.tied': (k, x) => x.F.tied(k),
  'from.others': PAIR,
  'from.clear': PAIR,
  'from.grips': PAIR,
  'from.glide.slips': (k, x) => (x.b && x.still ? x.F.glide.slips(k) : undefined),
  'from.glide.to': DEED,
  'from.glide.bears': DEED,
  'from.glide.walks': DEED,
  'from.glide.foot': (k, x) => (x.b && x.still ? x.F.glide.foot(k)?.mu : undefined),
  'from.glide.gains': SAME('from.glide.braces 와 things.load'),
  'from.glide.braces': (k, x) => ((v) => (Number.isFinite(v) ? v : undefined))(x.b && x.still ? x.F.glide.braces(k) : NaN),
  'from.walls': ALL,
  'from.leave': PAIR,
  'from.blocks': ALL,
  'from.floors': LAND,
  'from.covers': (k, x) => x.F.covers(x.p),
  'from.rests': (k, x) => (x.still ? list([...new Set(x.F.rests(k).map((q) => q.k))].map((j) => (j ? ref(j) : '땅'))) : undefined),
  'from.full': PAIR,
  'from.borne': (k, x) => (x.still ? x.F.borne(k) : undefined),
  'from.rides': (k, x) => (x.o.at.on !== undefined ? x.F.rides(k) : undefined),
  'from.gap': PAIR,
  'from.on': SAME('things.on'),
  'from.base': PAIR,
  'from.find': DEED,
  'from.can': PAIR,
  'from.pool': PAIR,
  'from.first.of': BOOK,
  'from.first.table': BOOK,
  'from.first.now': BOOK,
  'from.first.near': BOOK,
  'from.first.rest': BOOK,
  'from.touches': (k, x) => (x.still ? list([...x.F.touches(k).reduce((M, q) => (!M.has(q.k) || M.get(q.k).d < q.d ? M.set(q.k, q) : M), new Map()).values()].map((q) => ({ k: q.k ? ref(q.k) : '땅', d: q.d, n: q.n }))) : undefined),
  'from.group': PAIR,
  'from.frame': PAIR,
  'from.inner': (k, x) => (({ c, thin }) => ({ c, thin }))(x.F.inner(k)),
  'from.spot': PAIR,
  'from.cap': SAME('joins.of 의 cap'),
  'from.bound': SAME('joins.of 의 cap 과 snaps(넘으면 끊기나)'),
  'from.lap': PAIR,
  'from.strand': (k, x) => (x.f.flows ? undefined : (x.F.strand(k) ?? undefined)),
  'from.spun': (k, x) => x.F.spun(k) ?? undefined,
  'from.seat': PAIR,
  'from.root': (k, x) => (x.still ? x.F.root(k) : undefined),
  'from.heave': (k, x) => (x.o.at.hand ? (x.F.heave(k) ?? undefined) : undefined),
  'from.mass': (k, x) => x.F.mass(k),
  'from.named': BOOK,
  'from.scene': DEED,
  'from.flocks': PAIR,
  'from.flex': DEED,
  'from.jolt': DEED,
  /* ── 세기 ── */
  'from.now': (k, x) => each(x, (i) => x.F.now(k, i)),
  'from.hard': (k, x) => each(x, (i) => x.F.hard(k, i)),
  'from.rind': (k, x) => each(x, (i) => x.F.rind(k, i) ?? undefined),
  'from.round': (k, x) => each(x, (i) => x.F.round(k, i)),
  'from.need': (k, x) => (x.f.flows ? undefined : each(x, (i) => x.F.need(k, i))),
  'from.rips': (k, x) => (x.f.flows ? undefined : each(x, (i) => x.F.rips(k, i) ?? undefined)),
  'from.nicks': (k, x) => list(x.F.nicks(k)),
  'from.built': (k, x) => some(x.F.built(k)),
  'from.sinks': DEED,
  'from.yields': DEED,
  'from.bent': DEED,
  'from.loads': DEED,
  'from.cut': DEED,
  /* ── 사람의 힘 ── */
  'from.lift': (k, x) => (x.b ? x.F.lift(k) : undefined),
  'from.grasp': (k, x) => (x.b ? x.F.grasp(k) : undefined),
  'from.bearing': (k, x) => (x.b ? x.F.bearing(k) : undefined),
  'from.weighs': (k, x) => (x.still ? x.F.weighs(k) : undefined),
  'from.burden': (k, x) => (x.b && x.still ? some(x.F.burden(k)) : undefined),
  'from.palm': PAIR,
  'from.skin': PAIR,
  'from.pushes': (k, x) => list(x.F.pushes(k)),
  'from.driven': DEED,
  'from.earth': DEED,
  'from.mark': SAME('things.at'),
  'from.above': SAME('things.form'),
  /* ── 물 ── */
  'from.sunk': (k, x) => list(x.F.sunk(k)),
  'from.bath': (k, x) => x.F.bath(k) ?? undefined,
  'from.sea': LAND,
  'from.pond': PAIR,
  'from.edge.end': FIXED,
  'from.edge.keep': LAND,
  'from.edge.off': DEED,
  'from.deep': (k, x) => x.F.deep(x.p),
  'from.soak.leaks': (k, x) => x.F.soak.leaks(k),
  'from.soak.takes': (k, x) => x.F.soak.takes(k, 60),
  'from.float.draft': (k, x) => x.F.float.draft(k) ?? undefined,
  'from.float.hull': (k, x) => (x.f.flows ? undefined : x.F.float.hull(k)),
  'from.float.under': (k, x) => (x.b ? x.F.float.under(k, x.t) : undefined),
  'from.float.works': (k, x) => (x.b ? x.F.float.works(k) : undefined),
  'from.float.swims': (k, x) => (x.b ? x.F.float.swims(k) : undefined),
  /* 맹물(1000kg/㎥)에서 */ 'from.float.sinks': (k, x) => (x.f.flows ? undefined : x.F.float.sinks(k, 1000) || undefined),
  'from.float.at': PAIR,
  'from.falls.faces': SAME('things.form'),
  'from.falls.meet': DEED,
  'from.rain.map': ALL,
  'from.rain.drips': (k, x) => x.F.rain.drips(k),
  'from.rain.at': (k, x) => x.F.rain.at(x.p),
  'from.currents': (k, x) => list(x.F.currents(k).map(([p, f, sea]) => ({ f, sea }))),
  'from.banks': ALL,
  /* ── 바람과 공기 ── */
  'from.air': (k, x) => x.F.air(k),
  'from.room.at': SAME('from.air 의 T'),
  'from.room.air': PAIR,
  'from.room.cell': (k, x) => some(x.F.room.cell(x.p)),
  'from.room.has': SAME('from.air 의 has'),
  'from.room.o2': SAME('from.air 의 o2'),
  'from.room.boils': SAME('from.room.drafts 와 칸의 부피'),
  'from.room.pushes': SAME('from.room.drafts 와 칸의 부피'),
  'from.room.facing': SAME('from.air 의 T'),
  'from.room.rims': SAME('from.cells.rims'),
  'from.room.fills': SAME('from.room.drafts 와 칸의 부피'),
  'from.room.keeps': SAME('from.room.cell'),
  'from.room.flows': SAME('from.air 의 v 와 T'),
  /* 산소와 김은 from.air 가 말한다 */ 'from.room.holds': (k, x) => x.F.room.holds(x.p, x.t)?.smells,
  'from.room.warms': ALL,
  'from.room.drafts': ALL,
  'airs.all': ALL,
  'airs.of': SAME('from.room.holds'),
  'airs.up': ALL,
  'airs.rising': SAME('airs.up'),
  'from.cells.all': ALL,
  'from.cells.rims': (k, x) => x.F.cells?.rims?.(k),
  'from.cells.of': SAME('from.room.cell'),
  'from.cells.seat': SAME('from.room.cell'),
  'from.cells.named': SAME('from.room.cell'),
  'from.cells.roofed': LAND,
  'from.cells.mouth': LAND,
  'from.cells.size': LAND,
  'from.cells.rev': BOOK,
  /* ── 냄새 ── */
  'from.scents.vent': SAME('things.at'),
  /* ── 열 ── */
  'from.cloak.of': (k, x) => x.F.cloak.of(x.o),
  'from.cloak.mesh': (k, x) => x.F.cloak.mesh(k),
  'from.cloak.halves': (k, x) => x.F.cloak.halves(k),
  'from.cloak.airs': PAIR,
  'from.cloak.around': PAIR,
  'from.cloak.gather': PAIR,
  'from.cloak.layers': SAME('things.worn'),
  'from.cloak.HANG': FIXED,
  'from.cloak.LAYER': FIXED,
  'from.cloak.earth.lead': FIXED,
  'from.cloak.earth.c': FIXED,
  'from.cloak.earth.dens': FIXED,
  'from.cloak.soil': FIXED,
  'from.bonds.of': (k, x) => list(x.F.bonds.of(k).map((q) => ({ k: q.k ? ref(q.k) : '땅', S: q.S, R: q.R }))),
  'from.bonds.mates': (k, x) => list(x.F.bonds.mates(k).map((q) => ({ k: ref(q.k), C: q.C }))),
  'from.bonds.earth': (k, x) => x.F.bonds.earth(k),
  'from.smears.of': (k, x) => list(x.F.smears.of(k).map((o) => ref(o.k))),
  'from.smears.on': (k, x) => x.F.smears.on(k),
  'from.smears.area': (k, x) => x.F.smears.area(k),
  'from.smears.film': DEED,
  'from.smears.felt': (k, x) => (x.b ? x.F.smears.felt(k) : undefined),
  'from.smears.PASTE': '모든 것에 같은 수 하나다',
  'from.smears.washed': DEED,
  'from.smears.off': DEED,
  'from.bonds.skin': (k, x) => x.F.bonds.skin(k),
  'from.bonds.sees': (k, x) => (x.still ? list(x.F.bonds.sees(k).map((j) => ref(j))) : undefined),
  'from.bonds.faces': PAIR,
  'from.bonds.drafts': (k, x) => (x.still ? x.F.bonds.drafts(k) : undefined),
  'from.bonds.view': BOOK,
  'from.bonds.through': PAIR,
  'from.bonds.bare': (k, x) => x.F.bonds.bare(k),
  'from.bonds.half': (k, x) => x.F.bonds.half(k),
  'from.bonds.far': (k, x) => x.F.bonds.far(k),
  'from.bonds.share': PAIR,
  'from.bonds.gap': PAIR,
  'from.bonds.through': PAIR,
  'from.grips': PAIR,
  'from.bonds.SHINE': FIXED,
  'from.mantle.earth': (k, x) => x.F.mantle.earth(),
  'from.mantle.around': SAME('from.face.face'),
  'from.mantle.glow': (k, x) => x.F.mantle.glow([x.p[0], x.p[1] + 0.05, x.p[2]]),
  'from.mantle.skin': (k, x) => (x.still ? x.F.mantle.skin(k) : undefined),
  'from.mantle.split': SAME('from.mantle.spot'),
  'from.mantle.held': SAME('from.mantle.skin'),
  'from.mantle.lit': SAME('from.mantle.skin'),
  'from.mantle.spot': (k, x) => (x.b || !x.still ? undefined : ((s) => (s.S ? s : undefined))(x.F.mantle.spot(k))),
  'from.mantle.ways': (k, x) => (x.b?.alive && x.still ? list(x.F.mantle.ways(k).map((q) => ({ ...q, k: q.k ? ref(q.k) : '바깥' }))) : undefined),
  'from.blood.now': (k, x) => (x.b ? x.F.blood.now(k) : undefined),
  'from.flesh.lives': FIXED,
  'from.flesh.voids': DEED,
  'from.flesh.ready': DEED,
  'from.flesh.now': (k, x) => (x.b ? x.F.flesh.now(k) : undefined),
  'from.feels.of': (k, x) => (x.b?.alive ? x.F.feels.of(k) : undefined),
  'from.feels.stir': (k, x) => (x.b?.alive ? x.F.feels.stir(k) : undefined),
  'from.feels.up': (k, x) => (x.b?.alive ? x.F.feels.up(k) : undefined),
  'from.feels.belly': (k, x) => (x.b?.alive ? x.F.feels.belly(k) : undefined),
  'from.mantle.EARTH': FIXED,
  'from.mantle.WATER': FIXED,
  'from.face.face': (k, x) => x.F.face.face(k),
  'from.face.land': LAND,
  'from.face.water': (k, x) => x.F.face.water(k) ?? undefined,
  'from.face.leaves': (k, x) => x.F.face.leaves(k, 3600) || undefined,
  'from.face.dries': LAND,
  /* ── 불 ── */
  'from.burn.rind': (k, x) => x.F.burn.rind(k),
  'from.burn.power': (k, x) => x.F.burn.power(x.o) || undefined,
  'from.burn.fuel': (k, x) => x.F.burn.fuel(x.o),
  'from.burn.strength': (k, x) => ((f) => f && (({ p, ...q }) => q)(x.F.burn.strength(f)))(x.own.fire.read.of(k)),
  'from.burn.flare': (k, x) => ((f) => f && x.F.burn.flare(f))(x.own.fire.read.of(k)),
  'from.burn.fires': SAME('from.burn.strength'),
  'from.burn.hots': ALL,
  'from.burn.warmth': (k, x) => (x.still ? (({ q, T, by }) => ({ q, T, by: by && ref(by.k ?? by) }))(x.F.burn.warmth(x.p, 0.15, k)) : undefined),
  'from.burn.gives': PAIR,
  'from.burn.flare': SAME('fire.of 의 on 과 things.of 의 heat'),
  'from.burn.hottest': PAIR,
  'from.burn.quench': DEED,
  'from.burn.shows': (k, x) => x.F.burn.shows(k),
  'from.burn.glowing': ALL,
  /* ── 무엇이 되나 ── */
  'from.turns.match': (k, x) => some({ ...(((m) => (m ? { heat: turn(m) } : {}))(x.F.turns.match(k)) ?? {}), ...(tried((w) => turn(x.F.turns.match(k, w))) ?? {}) }),
  'from.turns.left': (k, x) => tried((w) => ((l) => l && { J: l.J, all: l.all })(x.F.turns.left(k, w))),
  'from.turns.into': DEED,
  'from.turns.clings': (k, x) => x.F.turns.clings(k) || undefined,
  'from.works.contact': DEED,
  'from.works.foot': DEED,
  'from.works.turned': DEED,
  'from.works.meets': DEED,
  'from.works.mashes': DEED,
  'from.works.loose': (k, x) => ((l) => l && (({ sea, ...q }) => ({ ...q, ...(sea ? { sea: ref(sea.k) } : {}) }))(l))(x.F.works.loose(k)) ?? undefined,
  'from.works.twists': DEED,
  'from.works.braid': DEED,
  'from.works.spends': DEED,
  /* ── 눈과 귀 ── */
  'from.see.N': FIXED,
  'from.see.lit': (k, x) => x.F.see.lit(x.p, x.t),
  'from.see.at': PAIR,
  'from.see.broad': (k, x) => x.F.see.broad(k),
  'from.light.lux': (k, x) => x.F.light.lux(x.p),
  'from.light.here': (k, x) => x.F.light.here(x.p, [k]),
  'from.light.stamp': BOOK,
  'from.light.shade': (k, x) => x.F.light.shade(x.p, k),
  'from.light.shine': (k, x) => x.F.light.shine(k) || undefined,
  'from.light.lamps': ALL,
  'from.see.floor': PAIR,
  'from.see.spot': PAIR,
  'from.see.cell': (k, x) => x.F.see.cell(k, x.t),
  'from.see.still': PAIR,
  'from.see.sees': PAIR,
  'from.see.shown': PAIR,
  'from.see.mouth': PAIR,
  'from.see.into': PAIR,
  'from.see.falls': PAIR,
  'from.see.tile': '물건이 아니라 바닥 칸을 묻는 것이다',
  'from.between': PAIR,
  'from.muffles': PAIR,
  /* ── 냄새 ── */
  'from.scents.of': (k, x) => some(x.F.scents.of(k)),
  'from.scents.to': PAIR,
  'from.scents.at': PAIR,
  'from.rushes.list': ALL,
  'from.rushes.hears': PAIR,
  /* ── 땅 ── */
  'from.soil': LAND,
  'from.bed': LAND,
};
const ref = (k) => ({ ref: k }),
  refs = (L) => list(L.map((o) => ref(o.k))),
  list = (L) => (L.length ? L : undefined),
  some = (o) => (o && Object.values(o).some((v) => v !== undefined && v !== null) ? o : undefined);
// 땅의 한 점에서 묻는 것. ground 의 읽는 것 가운데 여기 없는 것은 GROUND 에 까닭이 있다
export const LANDS = {
  'from.floors': (x, z, q) => q.F.floors(x, z).map((s) => ({ y: s.y, k: s.k ? ref(s.k) : '땅' })),
  'from.sea': (x, z, q) => q.F.sea(x, z) ?? undefined,
  'from.light.now': (x, z, q) => (({ to, sun, sky }) => ({ to, sun, sky }))(q.F.light.now()),
  'from.light.on': (x, z, q) => q.F.light.on([x, q.y + 0.05, z], [0, 1, 0]),
  'from.light.outside': (x, z, q) => q.F.light.outside(),
  'from.soil': (x, z, q) => q.F.soil([x, q.y, z]),
  'from.bed': (x, z, q) => ((b) => ({ ...b, kind: undefined, name: b.kind }))(q.F.bed([x, q.y, z], q.g.water(x, z) > 0 ? 1 : 0)),
  'from.face.land': (x, z, q) => q.F.face.land([x, q.y, z]),
  'from.face.dries': (x, z, q) => q.F.face.dries([x, q.y, z]),
  'ground.y': (x, z, q) => q.g.y(x, z),
  'ground.water': (x, z, q) => q.g.water(x, z),
  'ground.low': (x, z, q) => q.g.low(q.c),
  'ground.depth': '땅의 물 깊이는 ground.water 와 같다',
  'ground.damp': (x, z, q) => q.g.damp(q.c),
  'ground.moist': (x, z, q) => q.g.moist(x, z),
  'ground.runny': (x, z, q) => q.g.runny(q.c),
  'ground.level': (x, z, q) => q.g.level(x, z) ?? undefined,
  'ground.under': '덮은 물의 깊이는 ground.water, 물낯은 ground.level 이다. 어느 칸의 물인지는 셈에만 쓴다',
  'ground.run': (x, z, q) => q.g.run(x, z),
  'ground.pool': (x, z, q) => q.g.pool(q.c) ?? undefined,
  'ground.soil': (x, z, q) => q.g.soil(x, z),
  'ground.dug': (x, z, q) => q.g.dug(q.c),
  'ground.fed': (x, z, q) => q.g.fed(x, z),
  'ground.dens': (x, z, q) => q.g.dens,
  'ground.tilt': (x, z, q) => q.g.tilt(),
  'ground.flows': (x, z, q) => q.g.flows(),
  'ground.wide': (x, z, q) => q.g.wide(),
  'ground.N': FIXED,
  'ground.C': FIXED,
  'ground.half': FIXED,
  'ground.path.N': FIXED,
  'ground.path.C': FIXED,
  'ground.path.way': ALL,
  'ground.path.wall': ALL,
  'ground.cellOf': PAIR,
  'ground.midOf': PAIR,
  'ground.differs': ALL,
  'ground.rushes': ALL,
  'ground.total': ALL,
  'ground.since': BOOK,
  'ground.end': BOOK,
};
export const SKIES = {
  'sky.sun': (s, t) => s.sun(t),
  'sky.air': (s, t) => s.air(t),
  'sky.dew': (s, t) => s.dew(t),
  'sky.rain': (s) => s.rain(),
  'sky.wind': (s) => s.wind(),
  'sky.blows': (s) => s.blows(),
  'sky.fog': (s) => s.fog(),
  'sky.veil': (s) => s.veil(),
  'sky.plan': (s) => ((p) => (p && typeof p === 'object' && !Array.isArray(p) ? p : undefined))(s.plan()),
  'sky.up': (s) => s.up(),
};
const OWN = ['things', 'joins', 'bodies', 'fire', 'growth', 'blows', 'news', 'ground', 'sky', 'airs'];
// 엔진이 읽게 내놓은 것의 이름 모두. 엔진에서 그대로 훑는다
export const names = (w) => {
  const L = [],
    walk = (o, p) => {
      for (const k of Object.keys(o)) {
        const v = o[k];
        if (v && typeof v === 'object' && !Array.isArray(v) && !ArrayBuffer.isView(v) && !(v instanceof Map)) walk(v, p + k + '.');
        else L.push(p + k);
      }
    };
  walk(w.bench.from, 'from.');
  for (const k of OWN) walk(w.own[k].read, k + '.');
  return L;
};
// 아직 어떻게 묻는지도 왜 안 묻는지도 안 적힌 것
export const unsorted = (w) => names(w).filter((n) => !(n in READS) && !(n in LANDS) && !(n in SKIES));
// 못 물은 것 { 이름: 까닭 }. 물음이 던지면 여기 남는다
export const make = (w) => {
  const T = w.T,
    F = w.bench.from,
    own = w.own,
    now = own.time.read.now,
    fails = {},
    ask = (n, f) => {
      try {
        return f();
      } catch (e) {
        fails[n] ??= String(e.message).slice(0, 120);
        return undefined;
      }
    },
    run = (S, ...a) => Object.fromEntries(Object.entries(S).flatMap(([n, f]) => (typeof f === 'function' ? ((v) => (v === undefined ? [] : [[n, v]]))(ask(n, () => f(...a))) : [])));
  return {
    fails,
    /* 물건이나 몸 하나 */ thing: (k) => {
      const o = T.of(k),
        t = now(),
        f = T.form(k),
        /* 뱃속의 것은 그 몸이 있는 데에 있다 */ x = { T, F, own, t, o, f, b: own.bodies.read.of(k), p: T.at(k, t).p, still: T.still(k), parts: f.parts?.length ? f.parts : [{}] };
      return run(READS, k, x);
    },
    land: (a, z) => {
      const g = own.ground.read;
      return run(LANDS, a, z, { F, g, c: g.cellOf(a, z), y: g.y(a, z) });
    },
    heaven: () => run(SKIES, own.sky.read, now()),
  };
};
// 여러 겹의 값을 한 겹의 [이름, 값]들로 편다. 짧은 수의 줄(점, 방향, 크기)은 하나로 둔다
export const leaves = (o, p = '', L = []) => {
  if (o === undefined || o === null || typeof o === 'function') return L;
  if (typeof o !== 'object') L.push([p, o]);
  else if (o.ref !== undefined) L.push([p, o]);
  else if (ArrayBuffer.isView(o)) return L;
  else if (Array.isArray(o) && o.length && o.length < 5 && o.every((v) => typeof v === 'number')) L.push([p, o]);
  else if (Array.isArray(o)) o.forEach((v, i) => leaves(v, p + '[' + i + ']', L));
  else for (const k of Object.keys(o)) leaves(o[k], p ? p + '/' + k : k, L);
  return L;
};

// 하루 동안 성질을 적는 이. 달라진 때만 [때, 값, 때, 값, …]으로 적는다. 수는 백에 하나 넘게 달라졌을 때만
// id 번호를 작은 수로, me 그 사람, kinOf 닮은 것의 번호를 풀어 적는 이, mind 마음의 값, kinds 여태 나온 생김새
export const recorder = (w, { id, me, kinOf = () => {}, mind, kinds, old }) => {
  const Q = make(w),
    now = w.own.time.read.now,
    names = new Map(old?.names.map((n, i) => [n, i])),
    { facts, known, lands } = old ?? { facts: {}, known: {}, lands: [] },
    r2 = (v) => Math.round(v * 100) / 100,
    four = (v) => (typeof v === 'number' ? (Number.isFinite(v) ? (Math.abs(v) < 1e-9 ? 0 : +v.toPrecision(4)) : v > 0 ? '끝없음' : null) : Array.isArray(v) ? v.map((x) => (Number.isFinite(x) ? (Math.abs(x) >= 1 ? +x.toFixed(3) : +x.toPrecision(3)) : '끝없음')) : v?.ref !== undefined ? '#' + id(v.ref) : typeof v === 'boolean' ? +v : v),
    nameOf = (n) => names.get(n) ?? names.set(n, names.size).get(n),
    /* 물건을 가리키는 번호는 엔진이 수로 준 것도 이름으로 바꾼다 */ point = (v) => (typeof v === 'number' && v > 1e9 && w.T.of(v) ? ref(v) : Array.isArray(v) && v.length === 1 && v[0] > 1e9 && w.T.of(v[0]) ? ref(v[0]) : v),
    jot = (who, t, L) => {
      const F = (facts[who] ??= {}),
        has = new Set();
      for (const [n, x] of L) {
        const i = nameOf(n),
          v = four(point(x)),
          S = (F[i] ??= []),
          z = S.at(-1);
        has.add(String(i));
        if (typeof v === 'number' && typeof z === 'number' ? Math.abs(v - z) > 0.01 * Math.max(Math.abs(z), 1e-6) || (v === 0) !== (z === 0) : JSON.stringify(v) !== JSON.stringify(z)) S.push(t, v);
      }
      for (const i in F) if (!has.has(i) && F[i].at(-1) !== null) F[i].push(t, null);
    },
    /* 물건마다 마지막으로 적은 때와 그때의 물건 */ jotted = new Map();
  /* 어떻게 묻는지 안 적힌 것이 있어도 하루는 뽑는다(하루를 재는 도구들이 이것을 쓴다). 막는 것은 facts.test.js 와 daypage.mjs 다 */ const left = unsorted(w);
  if (left.length) console.error(`tools/facts.mjs 에 아직 안 적힌 엔진의 읽는 것: ${left.join(' · ')}`);
  // 이 사람이 있는 줄 아는 것 모두: 처음부터 알던 것, 살며 본 것, 지닌 것
  const believed = (m, C) => {
    const one = (o, x) => ({ like: o.like, n: o.n ?? 1, look: o.look ?? o, ...x }),
      L = [
        ...C.first.flatMap((o) => (o.p && m.on[o.i] === 1 ? [one({ like: o.kind, n: m.look[o.i]?.n, look: m.look[o.i] ?? {} }, { p: o.p, t: m.when[o.i] })] : [])),
        ...m.more.filter((o) => o.n > 0 && o.p).map((o) => one(o, { p: o.p, t: o.t })),
        ...m.self.hands.map((o, i) => one(o, { hand: i, t: m.t })),
        ...(m.self.worn ?? []).map((o) => one(o, { worn: 1, t: m.t })),
      ];
    return [...L, ...L.flatMap((h, i) => (h.look.in ?? []).map((c) => one(c, { in: i, t: h.t })))].map((o) => ({ ...o, kin: C.lore.kin({ like: o.like, n: o.n, look: o.look }).i }));
  };
  /* 마음에 지닌 것 가운데 이 사람이 어떤 사람인지. 겪어 쌓은 큰 표(know · seen …)는 앎 칸에서 따로 본다 */ const self = (m) => Object.fromEntries(Object.entries(m).filter(([n, v]) => !['self', 't', 'doing', 'why', 'next', 'when', 'on', 'gone', 'fails', 'trace', 'tried', 'ep', 'felt'].includes(n) && v !== null && JSON.stringify(v).length < 700));
  let mapped = null;
  /* 땅에 고인 것 */ const pools = new Set();
  return {
    fails: Q.fails,
    // 참 물건마다 이 사람이 무엇으로 알고 있나 [때, 앎이나 null, 마지막으로 본 때]. 번호는 마음에 없으므로 같은 것이 가까이(0.4m) 있으면 그것으로 친다
    match: (m, C) => {
      const t = now(),
        L = believed(m, C),
        used = new Set(),
        at = new Map(),
        take = (k, f) => {
          const c = L.map((b, i) => ({ i, d: used.has(i) || b.like !== w.T.of(k).kind ? Infinity : f(b) })).sort((a, b) => a.d - b.d)[0];
          if (c && c.d < 0.4) (used.add(c.i), at.set(k, c.i));
        },
        all = w.T.all().filter((o) => o.k !== me && o.at.gut === undefined);
      for (const o of all)
        if (o.at.hand) take(o.k, (b) => (b.hand !== undefined ? 0 : 9));
        else if (o.at.worn !== undefined) take(o.k, (b) => (b.worn ? 0 : 9));
        else if (o.at.in === undefined) ((p) => take(o.k, (b) => (b.p ? Math.hypot(b.p[0] - p[0], b.p[2] - p[2]) : 9)))(w.T.at(o.k, t).p);
      for (const o of all) if (o.at.in !== undefined) take(o.k, (b) => (b.in !== undefined && b.in === at.get(o.at.in) ? 0 : 9));
      for (const o of all) {
        const b = L[at.get(o.k)],
          v = b ? { kin: b.kin, n: r2(b.n), look: Object.fromEntries(Object.entries(b.look).filter(([f]) => !['like', 'in', 'n', 'p', 'q', 'shape', 't'].includes(f))) } : null,
          S = (known[id(o.k)] ??= []),
          z = S.at(-1);
        if (b) kinOf(C, b.kin);
        /* 다시 보기만 한 것은 마지막으로 본 때만 고친다 */ if (!z || JSON.stringify(z[1]) !== JSON.stringify(v)) S.push([t, v, b?.t]);
        else if (v) z[2] = b.t;
      }
    },
    // 달라진 것만. all 이면 모두
    survey: (all) => {
      const t = now();
      for (const o of w.T.all()) {
        const z = jotted.get(o.k),
          own = o.k === me;
        if (!(all || !z || (z.o !== o && t - z.t >= (own ? 60 : 20)))) continue;
        jotted.set(o.k, { o, t });
        jot(own ? 'me' : id(o.k), t, leaves({ ...Q.thing(o.k), ...(own && mind ? { mind: self(mind()) } : {}) }));
      }
      if (!all) return;
      for (const [k] of jotted) if (!w.T.of(k)) jotted.delete(k);
      jot('sky', t, leaves(Q.heaven()));
      /* 땅은 성질이 같은 칸끼리 한 갈래다. 갈래마다 하나만 적는다 */ const g = w.own.ground.read,
        cells = [],
        M = new Map();
      for (let c = 0; c < g.N * g.N; c++) {
        const [x, z] = g.midOf(c),
          key = JSON.stringify([g.soil(x, z), g.water(x, z).toFixed(1), g.damp(c).toFixed(1), g.dug(c).toFixed(2), g.y(x, z).toFixed(1)]);
        if (!M.has(key)) M.set(key, [x, z]);
        cells.push(key);
      }
      for (const [key, [x, z]] of M) {
        const L = Q.land(x, z);
        if (L['ground.pool']) pools.add(L['ground.pool'].kind);
        jot('land ' + key, t, leaves(L));
      }
      const K = [...M.keys()],
        runs = cells.reduce((L, key) => ((i) => (L.at(-2) === i ? (L[L.length - 1]++, L) : (L.push(i, 1), L)))(K.indexOf(key)), []),
        j = JSON.stringify([K, runs]);
      if (mapped !== j) lands.push([t, K, runs]);
      mapped = j;
    },
    save: () => ({ names: [...names.keys()], facts, known, lands }),
    // 화면에 넘기는 것. matter 는 있는 그대로의 자료다: 나온 물건의 생김새와 이 땅의 재질과 성분과 변하는 법
    data: () => {
      const { known: A, truth: B } = w.land,
        g = w.own.ground.read;
      return {
        meId: id(me),
        ...(left.length ? { left } : {}),
        names: [...names.keys()],
        facts,
        known,
        lands,
        matter: {
          N: g.N,
          C: g.C,
          kinds: Object.fromEntries([...new Set([...kinds(), ...pools, A.body])].map((k) => [k, { known: A.kinds[k], truth: B.kinds?.[k] ?? {}, turns: (B.turns ?? []).filter((q) => q.of?.[k]) }])),
          mats: B.mats,
          stuff: B.stuff,
          ground: Object.fromEntries(Object.entries(B.ground).filter(([, v]) => JSON.stringify(v).length < 4000)),
          sky: B.sky,
        },
      };
    },
  };
};
