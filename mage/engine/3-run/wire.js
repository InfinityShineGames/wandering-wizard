import { ACTS, SLOW, REACT } from './laws.js';
import * as sense from '../2-law/sense.js';
// 소유자와 나온 값과 법칙을 잇는다. 법칙마다 needs 에 적은 함수만 담아 건넨다
import { make as time } from '../1-world/1-own/time.js';
import { make as sky } from '../1-world/1-own/sky.js';
import { make as airs } from '../1-world/1-own/airs.js';
import { make as ground } from '../1-world/1-own/ground.js';
import { make as things } from '../1-world/1-own/things.js';
import { make as joins } from '../1-world/1-own/joins.js';
import { make as bodies } from '../1-world/1-own/bodies.js';
import { make as news } from '../1-world/1-own/news.js';
import { make as ledger } from '../1-world/1-own/ledger.js';
import { make as submitter } from '../1-world/3-submit/submit.js';
import { make as solid } from '../1-world/2-from/solid.js';
import { make as restsOf } from '../1-world/2-from/rests.js';
import { make as coversOf } from '../1-world/2-from/covers.js';
import { make as betweenOf } from '../1-world/2-from/between.js';
import { make as lightOf } from '../1-world/2-from/light.js';
import { make as scentsOf } from '../1-world/2-from/scents.js';
import { make as underOf } from '../1-world/2-from/under.js';
import { make as reach } from '../1-world/2-from/reach.js';
import { between } from '../0-kernel/sight.js';
import { bodyShape } from '../0-kernel/body.js';
import { make as firstOf } from '../1-world/2-from/first.js';
import { make as seeOf } from '../1-world/2-from/see.js';
// 묶음마다 제 자리에 불러오는 줄을 더한다
// 말과 사이:
import { make as mufflesOf } from '../1-world/2-from/muffles.js';
import { make as rushesOf } from '../1-world/2-from/rushes.js';
// 힘과 이어짐:
import { make as glideOf } from '../1-world/2-from/glide.js';
import { make as hangsOf } from '../1-world/2-from/hangs.js';
import { make as holdOf } from '../1-world/2-from/hold.js';
import { make as motionOf } from '../1-world/2-from/motion.js';
import { make as currentsOf } from '../1-world/2-from/currents.js';
import { make as halvesOf } from '../1-world/2-from/halves.js';
import { make as bendOf } from '../1-world/2-from/bend.js';
import { make as riseOf } from '../1-world/2-from/rise.js';
import { make as pushesOf } from '../1-world/2-from/pushes.js';
import { make as blows } from '../1-world/1-own/blows.js';
// 물과 불:
import { make as fire } from '../1-world/1-own/fire.js';
import { make as rainOf } from '../1-world/2-from/rain.js';
import { make as banksOf } from '../1-world/2-from/banks.js';
import { make as breezeOf } from '../1-world/2-from/breeze.js';
import { make as cellsOf } from '../1-world/2-from/cells.js';
import { make as cloakOf } from '../1-world/2-from/cloak.js';
import { make as bondsOf } from '../1-world/2-from/bonds.js';
import { make as roomOf } from '../1-world/2-from/room.js';
import { make as mantleOf } from '../1-world/2-from/mantle.js';
import { make as burnOf } from '../1-world/2-from/burn.js';
import { make as floatOf } from '../1-world/2-from/float.js';
// 만들기와 자람:
import { make as growth } from '../1-world/1-own/growth.js';
import { make as turnsOf } from '../1-world/2-from/turns.js';
import { make as worksOf } from '../1-world/2-from/works.js';
import { make as bloodOf } from '../1-world/2-from/blood.js';
import { make as fleshOf } from '../1-world/2-from/flesh.js';
import { make as feelsOf } from '../1-world/2-from/feels.js';
import { make as sunkOf } from '../1-world/2-from/sunk.js';
import { make as edgeOf } from '../1-world/2-from/edge.js';
import { make as faceOf } from '../1-world/2-from/face.js';
import { make as smearsOf } from '../1-world/2-from/smears.js';
import { make as soakOf } from '../1-world/2-from/soak.js';
import { make as fallsOf } from '../1-world/2-from/falls.js';
// 병과 짐승:
const pick = (from, names, who) => {
  const o = {};
  for (const n of names) {
    const [m, f] = n.split('.');
    if (from[m]?.[f] === undefined) throw new Error(`${who}: 없는 함수 ${n}`);
    (o[m] ??= {})[f] = from[m][f];
  }
  return o;
};
export const wire = (land, { seed, strict }) => {
  const J = joins(),
    own = {
      time: time({ seed }),
      sky: sky(land),
      airs: airs(),
      ground: ground(land),
      things: things(land, { of: J.read.of, rev: J.rev }, () => own.sky.read.air(own.time.read.now())),
      joins: J,
      bodies: bodies({ warm: (k) => blood.now(k), flesh: (k) => flesh.now(k) }),
      news: news(),
      ledger: ledger(),
      // 묶음마다 제 자리에 한 줄씩 더한다
      // 말과 사이:
      // 힘과 이어짐:
      blows: blows(),
      // 물과 불:
      fire: fire(),
      // 만들기와 자람:
      growth: growth(),
      // 병과 짐승:
    },
    { truth, known } = land,
    T = own.things.read,
    S = solid({ things: T, ground: own.ground.read, joins: own.joins.read, bodies: own.bodies.read, known });
  S.watch(() => [own.ground.rev('floor'), own.joins.rev()]);
  const amid = betweenOf({ things: T, bodies: own.bodies.read, ground: own.ground.read, kinds: known.kinds, truth, mesh: (k) => cloak.mesh(k), now: own.time.read.now, rev: () => own.things.rev('place'), floor: () => own.ground.rev('floor') }),
    covers = coversOf(amid),
    cells = cellsOf({ ground: own.ground.read, bodies: own.bodies.read, between: amid, pass: (k, fill, thick) => (([p, far]) => (far ? 0 : p))(cloak.airs(T.of(k), fill, thick)) }),
    { rests, on, base, borne, gap, full } = restsOf({ things: T, floors: S.floors, ground: own.ground.read }),
    /* 그것이 묶고 있는 것들. 걸려 있기만 하면 걸린 데 */ knots = (k) => {
      const h = T.of(k)?.at.hung;
      return h === undefined ? [] : [h, ...own.joins.read.of(h).flatMap((j) => (j.by.k === k ? [j.a, j.b] : []))];
    },
    { find, can, pool, earth, palm, skin, mark, above } = reach({ knots, things: T, bodies: own.bodies.read, blocks: S.blocks, time: own.time.read, ground: own.ground.read }),
    rain = rainOf({ things: T, blocks: S.blocks, rev: S.rev, ground: own.ground.read, sky: own.sky.read, truth, known }),
    banks = banksOf({ blocks: S.blocks, rev: S.rev, ground: own.ground.read }),
    filled = (b) => T.form(b.k).parts[b.i]?.fill ?? known.kinds[T.of(b.k).kind].fill ?? 1,
    breeze = breezeOf({ blocks: S.blocks, rev: S.rev, sky: own.sky.read, things: T, time: own.time.read, ground: own.ground.read, pass: (b, th, v) => bonds.through(b.k, filled(b), th, v), fill: filled, alike: (a, b) => filled(a) === filled(b) && cloak.mesh(a.k) === cloak.mesh(b.k) }),
    cloak = cloakOf({ things: T, joins: own.joins.read, bodies: own.bodies.read, known, truth }),
    bonds = bondsOf({ things: T, bodies: own.bodies.read, time: own.time.read, ground: own.ground.read, dug: () => own.ground.rev('floor') + ' ' + own.joins.rev(), cloak, wind: (k) => breeze.on(k).v }),
    /* 공기를 데우고 식히고 미는 것이 바뀐 판: 물건 · 불 · 몸 · 하늘 */ stir = () => `${own.things.rev('place')} ${own.fire.rev()} ${own.bodies.rev()} ${own.sky.rev()}`,
    burn = burnOf({ things: { ...T, rev: () => own.things.rev('place') }, bodies: own.bodies.read, fire: { ...own.fire.read, rev: own.fire.rev }, time: own.time.read, blocks: S.blocks, rev: S.rev, sky: own.sky.read, breeze, ground: own.ground.read, known, truth, inner: { of: (k) => hold.inner(k), spot: (k, c) => hold.spot(k, c) }, cloak, stir, used: (p) => room.holds(p, own.time.read.now())?.used ?? 0 }),
    clear = (a, b) => !between(S.blocks(), a, b),
    room = roomOf({ things: T, bodies: own.bodies.read, sky: own.sky.read, ground: own.ground.read, cells, airs: own.airs.read, blocks: S.blocks, rev: S.rev, breeze, burn, stir, cloak, soil: cloak.earth, known }),
    // 문을 지나는 공기가 스치던 바람에 얹힌다
    door = (p, t, w) => {
      const { u, dir } = room.flows(p, t);
      if (!u) return null;
      const a = [w.dir[0] * w.v + dir[0] * u, w.dir[1] * w.v, w.dir[2] * w.v + dir[1] * u],
        v = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
      return { v, dir: v > 1e-9 ? a.map((x) => x / v) : w.dir };
    },
    light = lightOf({ things: T, time: own.time.read, sky: own.sky.read, covers, between: amid, glowing: burn.glowing }),
    smears = smearsOf({ things: T, truth, known }),
    flesh = fleshOf({ things: T, bodies: own.bodies.read, time: own.time.read, clear, smears, truth, known }),
    sunk = sunkOf({ things: T, bodies: own.bodies.read, ground: own.ground.read, time: own.time.read, known, truth }),
    mantle = mantleOf({ things: T, bodies: own.bodies.read, time: own.time.read, sky: own.sky.read, ground: own.ground.read, covers, breeze, burn, cloak, room, bonds, sunk: sunk.sunk, light, truth, known }),
    blood = bloodOf({ things: T, burn }),
    float = floatOf({ things: T, bodies: own.bodies.read, ground: own.ground.read, sunk }),
    first = firstOf({ things: T, table: known.first ?? [], kinds: known.kinds }),
    see = seeOf({ things: T, ground: own.ground.read, between: amid, walls: S.walls, first, light, fog: own.sky.read.fog }),
    under = underOf({ things: T, bodies: own.bodies.read, ground: own.ground.read, kinds: known.kinds, truth, time: own.time.read }),
    // 이 몸이 그 자세가 되면 차지할 모양
    up = (k, pose, room) => bodyShape(pose, own.bodies.read.of(k).tall, /* 마르고 탄 만큼은 상태에 따로 있다 */ T.form(k).kg, truth.mats[known.kinds[T.of(k).kind].mat].dens, room),
    // 그것에 함께 손을 대고 있는 다른 이의 수
    others = (who, on) => own.bodies.read.all().filter((b) => b.k !== who && b.hands?.on === on).length,
    /* 이어져 있거나, 그것이 무엇을 묶고 있거나 */ tied = (k) => own.joins.read.of(k).length > 0 || knots(k).length > 1,
    hangs = hangsOf({ things: T, growth: own.growth.read, joins: own.joins.read, ground: own.ground.read, kinds: known.kinds, truth, time: own.time.read }),
    hold = holdOf({ things: T, joins: own.joins.read, bodies: own.bodies.read, ground: own.ground.read, kinds: known.kinds, truth, time: own.time.read, hangs }),
    halves = halvesOf({ things: T, joins: own.joins.read, kinds: known.kinds, truth, time: own.time.read, touches: hold.touches, skin: hold.skin }),
    currents = Object.assign(currentsOf({ things: T, ground: own.ground.read, sky: own.sky.read, hold, clear, stream: own.ground.read.run, sunk, breeze, kinds: known.kinds }), {}),
    { bent, loads, built, nicks } = bendOf({ things: T, ground: own.ground.read, joins: own.joins.read, bodies: own.bodies.read, kinds: known.kinds, truth, time: own.time.read, hold, currents }),
    soak = soakOf({ things: T, bodies: own.bodies.read, burn, truth, known }),
    face = faceOf({ things: T, bodies: own.bodies.read, growth: own.growth.read, time: own.time.read, sky: own.sky.read, breeze, bonds, mantle, soak, sunk, room, truth, known }),
    falls = fallsOf({ things: T, bodies: own.bodies.read, soak, time: own.time.read, truth, known }),
    turns = turnsOf({ things: T, truth, known }),
    glide = glideOf({ things: T, bodies: own.bodies.read, ground: own.ground.read, floors: S.floors, clear, grips: hold.grips, hard: (k, p) => (k ? hold.now(k).hard : hold.bed(p).hard), /* 선 몸은 발로 섰다 */ afloat: (k, p) => T.pose(k) !== 'stand' && p[1] <= (float.at(k, p) ?? -Infinity) + 0.2, currents, time: own.time.read }),
    works = worksOf({ things: T, time: own.time.read, turns, bath: sunk.bath, /* 겉의 단단함은 하나다(motion) */ hard: (k) => motion.hard(k), hold, truth, known }),
    rise = riseOf({ things: T, bodies: own.bodies.read, kinds: known.kinds, truth, time: own.time.read, up, glide, grips: hold.grips, burden: hold.burden }),
    pushes = pushesOf({ bodies: own.bodies.read, find, palm, works, glide, rise }),
    motion = motionOf({ things: T, joins: own.joins.read, bodies: own.bodies.read, ground: own.ground.read, kinds: known.kinds, truth, time: own.time.read, hold, currents, pushes, sunk, tied }),
    muffles = mufflesOf({ things: T, blocks: S.blocks, kinds: known.kinds, truth, ground: own.ground.read }),
    // 여러 소유자에서 나오는 값
    from = {
      up,
      under,
      tied,
      others,
      clear,
      walls: S.walls,
      leave: S.leave,
      blocks: S.blocks,
      floors: S.floors,
      covers,
      rests,
      full,
      borne,
      gap,
      on,
      base,
      find,
      can,
      pool,
      first,
      see,
      /* 두 점 사이에 무엇이 있나 */ between: amid,
      /* 어느 쪽에서 얼마나 빛이 오나 */ light,
      scents: scentsOf({ things: T, kinds: known.kinds, truth, time: own.time.read, breeze, between: amid, mouth: see.mouth, fire: own.fire.read, holds: room.holds }),
      // 묶음마다 제 자리에 한 줄씩 더한다. 짓는 데 앞의 값이 필요하면 이 밑에서 from.이름 = … 으로 단다
      // 말과 사이:
      muffles,
      rushes: rushesOf({ ground: own.ground.read, rev: () => own.ground.rev('wet') + own.ground.rev('floor'), seen: S.rev, muffles }),
      // 힘과 이어짐:
      hangs: hangs.of,
      touches: hold.touches,
      group: hold.group,
      frame: hold.frame,
      inner: hold.inner,
      spot: hold.spot,
      cap: hold.cap,
      bound: hold.bound,
      lap: hold.lap,
      strand: hold.strand,
      grips: hold.grips,
      glide,
      spun: hold.spun,
      seat: hold.seat,
      root: hold.root,
      now: hold.now,
      rides: hold.rides,
      soil: hold.earth,
      nicks,
      lift: hold.lift,
      grasp: hold.grasp,
      bearing: hold.bearing,
      heave: hold.heave,
      flex: hold.flex,
      jolt: hold.jolt,
      named: hold.named,
      burden: hold.burden,
      weighs: hold.weighs,
      mass: hold.mass,
      scene: motion.scene,
      together: motion.together,
      flocks: motion.flocks,
      hard: motion.hard,
      sinks: motion.sinks,
      bed: motion.bed,
      rind: motion.rind,
      round: motion.round,
      yields: motion.yields,
      currents,
      bent,
      loads,
      built,
      mark,
      above,
      cut: halves.cut,
      need: halves.need,
      rips: halves.rips,
      earth,
      palm,
      skin,
      pushes,
      rise,
      driven: motion.driven,
      // 물과 불:
      rain,
      banks,
      // 그 점(또는 그 물건의 가운데)의 공기 { v 스치는 빠르기(m/s), v2 같은 가림으로 2m 높이의 바람(마르는 식이 읽는다), dir 스치는 쪽 [x, y, z], gust 몰아칠 때의 빠르기, T 온도(도), has 든 물의 압력(kPa), o2 산소의 몫, room 든 칸(한데면 null) }. k 거기 있는 것, go 그것이 가는 빠르기
      air: (p, x) => {
        const t = own.time.read.now(),
          q = typeof p === 'number' ? T.mid(p, t) : p,
          w = q === p ? breeze.wind(p, x) : breeze.on(p);
        return {
          ...w,
          ...door(q, t, w),
          get T() {
            return room.at(q, t);
          },
          get has() {
            return room.has(q, t);
          },
          get o2() {
            return room.o2(q, t);
          },
          get room() {
            return room.cell(q);
          },
        };
      },
      cells,
      cloak,
      bonds,
      mantle,
      room,
      burn,
      float,
      // 만들기와 자람:
      turns,
      works,
      // 잠긴 조각들(2-from/sunk) · 어느 물에 얼마나 · 그릇에 고인 물 · 그 데에 고인 물 { c, top, dens } · 그 점이 물낯에서 얼마나 깊은가
      sunk: sunk.sunk,
      bath: sunk.bath,
      pond: sunk.pond,
      // 땅의 끝을 넘은 것이 하는 일들
      edge: edgeOf({ things: T, bodies: own.bodies.read, joins: own.joins.read, ground: own.ground.read, time: own.time.read }),
      sea: sunk.pool,
      deep: sunk.deep,
      soak,
      smears,
      face,
      blood,
      flesh,
      /* 그 몸이 지금 느끼는 것 */ feels: feelsOf({ things: T, bodies: own.bodies.read, time: own.time.read }),
      falls,
      // 병과 짐승:
    },
    read = { ...Object.fromEntries(Object.entries(own).map(([k, o]) => [k, o.read])), from };
  delete read.ledger;
  const sub = submitter(own, { strict, air: land.truth.why?.air, rises: (kg, p) => {
      const q = p && cells.seat(p);
      if (q) own.airs.do.steam(q.v.C[0], kg * q.w);
      if (!q || q.w < 1) own.sky.do.rise(kg * (1 - (q?.w ?? 0)));
    } });
  /* 무엇이 바뀌면 부를지. 없는 이름을 적으면 조용히 안 불리므로 여기서 멈춘다 */ const changes = (n) => ['things.place', 'things.state', 'things.load', 'joins', 'ground', 'feel'].includes(n) || ((m, f) => own[m]?.do[f] !== undefined)(...n.split('.'));
  const build = (L, name) => {
    for (const n of L.needs.on ?? []) if (!changes(n)) throw new Error(`${name}: 없는 바뀜 ${n}`);
    const may = new Set(L.needs.submit),
      gate = (ops, by, why) => {
        for (const [f] of ops) if (!may.has(f)) throw new Error(`${name}: needs 에 없는 제출 ${f}`);
        return sub.submit(ops, by, why ?? name);
      };
    return { ...L.make(pick(read, L.needs.read, name), gate, truth, known), needs: L.needs, feet: L.feet };
  };
  const react = REACT.map(([n, L]) => build(L, n));
  return { own, from, sub, acts: Object.fromEntries(Object.entries(ACTS).map(([k, L]) => [k, build(L, k)])), slow: SLOW.map(([n, L]) => build(L, n)), react, sense: build(sense, 'sense'), solid: S };
};
